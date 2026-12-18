"""Standalone VECR trial and race boards. Run behind an HTTPS reverse proxy."""
import hashlib
import json
import os
import re
import sqlite3
import time
from contextlib import closing
from pathlib import Path

MODEL_COUNT = 24
TRACK_LENGTHS = (960, 1920, 2400, 1920, 960, 1200, 1440, 960, 960, 960, 960, 960, 960, 1440, 960, 960,
                 1440, 1440, 960, 960, 960, 960, 960, 1440, 1440, 960, 960, 1440, 960, 960, 1920, 3120)
DEFAULT_DB = Path.home() / ".vecr" / "times.sqlite3"
NICK = re.compile(r"[A-Za-z0-9_-]{2,16}")
KEY = re.compile(r"Bearer ([0-9a-f]{64})")


def database():
    path = Path(os.getenv("VECR_DB", DEFAULT_DB))
    path.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(path, timeout=4)
    db.executescript("""
        CREATE TABLE IF NOT EXISTS times (
            track INTEGER, pilot TEXT, nickname TEXT, model INTEGER,
            ms INTEGER, recorded INTEGER, PRIMARY KEY(track, pilot)
        );
        CREATE INDEX IF NOT EXISTS fastest ON times(track, ms, recorded);
        CREATE TABLE IF NOT EXISTS limits (client TEXT PRIMARY KEY, window INTEGER, hits INTEGER);
    """)
    return db


def valid(data, track, laps=1):
    if not isinstance(data, dict) or set(data) != {"nickname", "ms", "model"}:
        return False
    ms, model, nick = data["ms"], data["model"], data["nickname"]
    return (isinstance(nick, str) and NICK.fullmatch(nick)
            and type(model) is int and 0 <= model < MODEL_COUNT
            and type(ms) is int and TRACK_LENGTHS[track] * laps * 25 <= ms <= 1_800_000)


def allowed(db, address):
    window = int(time.time()) // 60
    client = hashlib.sha256(f"{window}/{address}".encode()).hexdigest()
    with db:
        db.execute("DELETE FROM limits WHERE window < ?", (window,))
        db.execute("""INSERT INTO limits VALUES (?, ?, 1)
                      ON CONFLICT(client) DO UPDATE SET hits=hits+1""", (client, window))
        return db.execute("SELECT hits FROM limits WHERE client=?", (client,)).fetchone()[0] <= 20


def application(env, start):
    origin = env.get("HTTP_ORIGIN")
    origins = os.getenv("VECR_ORIGINS", "https://vecr.lol").split(",")
    headers = [("Content-Type", "application/json"), ("Cache-Control", "no-store"),
               ("Vary", "Origin"), ("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS"),
               ("Access-Control-Allow-Headers", "Authorization, Content-Type")]

    def reply(status, value):
        start(status, headers)
        return [json.dumps(value).encode()]

    if origin:
        if origin not in origins:
            return reply("403 Forbidden", {"error": "Origin not allowed"})
        headers.append(("Access-Control-Allow-Origin", origin))
    match = re.fullmatch(r"/v1/(trials|races)/([0-9]|[12][0-9]|3[01])", env["PATH_INFO"])
    if not match:
        return reply("404 Not Found", {"error": "Unknown circuit"})
    race = match[1] == "races"
    circuit = int(match[2])
    # Preserve both original boards, including archived Null Circuit results.
    # New trials use 32–46 and new races use 48–62.
    track = circuit + (16 if race else 0) + (16 if circuit >= 16 else 0)
    method = env["REQUEST_METHOD"]
    if method == "OPTIONS":
        return reply("200 OK", {})
    if method not in {"GET", "POST", "DELETE"}:
        return reply("405 Method Not Allowed", {})
    try:
        with closing(database()) as db:
            if method != "GET":
                token = KEY.fullmatch(env.get("HTTP_AUTHORIZATION", ""))
                if not token:
                    return reply("401 Unauthorized", {})
                if not allowed(db, env.get("REMOTE_ADDR", "")):
                    return reply("429 Too Many Requests", {})
                pilot = hashlib.sha256(token[1].encode()).hexdigest()
                if method == "DELETE":
                    with db:
                        db.execute("DELETE FROM times WHERE track=? AND pilot=?", (track, pilot))
                else:
                    length = int(env.get("CONTENT_LENGTH") or "0")
                    if not 0 < length <= 512 or env.get("CONTENT_TYPE") != "application/json":
                        return reply("400 Bad Request", {})
                    data = json.loads(env["wsgi.input"].read(length))
                    if not valid(data, circuit, 3 if race else 1):
                        return reply("400 Bad Request", {"error": "Invalid time"})
                    with db:
                        db.execute("""INSERT INTO times VALUES (?, ?, ?, ?, ?, ?)
                            ON CONFLICT(track,pilot) DO UPDATE SET
                            nickname=excluded.nickname, model=excluded.model,
                            ms=excluded.ms, recorded=excluded.recorded
                            WHERE excluded.ms<times.ms""",
                                   (track, pilot, data["nickname"], data["model"],
                                    data["ms"], time.time_ns()))
            rows = db.execute("""SELECT nickname, model, ms FROM times WHERE track=?
                                ORDER BY ms, recorded LIMIT ?""", (track, 5 if race else 10))
            return reply("200 OK", {"scores": [dict(nickname=n, model=m, ms=t) for n, m, t in rows]})
    except (ValueError, UnicodeError):
        return reply("400 Bad Request", {})
    except (OSError, sqlite3.Error):
        return reply("503 Service Unavailable", {})


if __name__ == "__main__":
    from wsgiref.simple_server import make_server
    with make_server("127.0.0.1", 8765, application) as server:
        server.serve_forever()
