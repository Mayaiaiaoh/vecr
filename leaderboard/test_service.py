import io
import json
import os
import tempfile
import unittest
from unittest.mock import patch

from service import application


class Board(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        env = patch.dict(os.environ, VECR_DB=directory.name + "/board.db", VECR_ORIGINS="https://vecr.lol")
        env.start()
        self.addCleanup(env.stop)

    def call(self, method="GET", track=8, pilot=1, ms=41000, name="Pilot", code=200, model=8, **overrides):
        body = json.dumps({"nickname": name, "ms": ms, "model": model}).encode()
        request = dict(REQUEST_METHOD=method, PATH_INFO=f"/v1/trials/{track}",
                       HTTP_ORIGIN="https://vecr.lol", HTTP_AUTHORIZATION=f"Bearer {pilot:064x}",
                       CONTENT_TYPE="application/json", CONTENT_LENGTH=str(len(body)))
        request["wsgi.input"] = io.BytesIO(body)
        request.update(overrides)
        headers = []
        result = application(request, lambda status, h: headers.extend([status, dict(h)]))
        self.assertEqual(int(headers[0][:3]), code)
        if code == 200:
            self.assertEqual(headers[1]["Access-Control-Allow-Origin"], "https://vecr.lol")
        return json.loads(b"".join(result)).get("scores")

    def test_improvements_and_delete(self):
        self.call("OPTIONS")
        self.call("POST")
        self.assertEqual(self.call("POST", ms=42000)[0]["ms"], 41000)
        self.assertEqual(self.call("POST", ms=40000)[0]["ms"], 40000)
        self.assertEqual(self.call(track=11), [])
        self.assertEqual(len(self.call("DELETE", pilot=2)), 1)
        self.assertEqual(self.call("DELETE"), [])

    def test_race_top_five(self):
        board = {"PATH_INFO": "/v1/races/15"}
        self.call("POST", track=15)
        self.call("POST", code=400, **board)
        for i in range(7):
            self.call("POST", pilot=i, ms=144000-i, **board)
        rows = self.call("POST", pilot=6, ms=155000, **board)
        self.assertEqual([row["ms"] for row in rows], list(range(143994, 143999)))
        self.assertEqual(self.call(PATH_INFO="/v1/races/0"), [])
        self.assertEqual(self.call("DELETE", pilot=6, **board)[0]["ms"], 143995)
        self.assertEqual(self.call(track=15)[0]["ms"], 41000)

    def test_top_ten(self):
        for i in range(14):
            self.call("POST", pilot=i, ms=39000-i)
        rows = self.call()
        self.assertEqual([r["ms"] for r in rows], list(range(38987, 38997)))
        self.assertEqual(set(rows[0]), {"nickname", "ms", "model"})

    def test_extended_calendar(self):
        self.call("POST", track=16)
        self.assertEqual(self.call(PATH_INFO="/v1/races/0"), [])
        self.call("POST", track=30, ms=73000)
        self.call("POST", PATH_INFO="/v1/races/30", ms=201000)
        self.assertEqual(self.call(track=30)[0]["ms"], 73000)
        self.assertEqual(self.call(PATH_INFO="/v1/races/30")[0]["ms"], 201000)
        self.assertEqual(self.call(PATH_INFO="/v1/races/14"), [])

    def test_new_vehicles(self):
        for route, ms in (("trials", 41000), ("races", 144000)):
            for model in range(15, 24):
                rows = self.call("POST", model=model, ms=ms-model, PATH_INFO=f"/v1/{route}/8")
                self.assertEqual(rows[0]["model"], model)

    def test_invalid_models(self):
        for model in (-1, 24, True, "19"):
            self.call("POST", model=model, code=400)

    def test_limits(self):
        for track in range(12, 16):
            self.call("POST", track=track)
        self.call("POST", track=31, ms=145000)
        self.assertEqual(self.call(track=31)[0]["ms"], 145000)
        self.call("GET", track=32, code=404)
        self.call("GET", HTTP_ORIGIN="https://example.org", code=403)
        self.call("POST", HTTP_AUTHORIZATION="", code=401)
        self.call("POST", ms=50, code=400)
        self.call("POST", ms=True, code=400)
        self.call("POST", name="<script>", code=400)
        self.call("POST", CONTENT_LENGTH="600", code=400)
        self.assertEqual(self.call(), [])
        with patch("service.time.time", return_value=1234567890):
            for i in range(20):
                self.call("POST", REMOTE_ADDR="second")
            self.call("POST", REMOTE_ADDR="second", code=429)


if __name__ == "__main__":
    unittest.main()
