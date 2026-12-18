# VECR race and time trial service

This standalone Python WSGI application is disabled in the game by default. With an empty `boardOrigin` the leaderboard button shows this browser’s best time for each circuit and makes no network requests.

## Local testing

Run from the VECR directory with Python 3.10 or newer. The tests use a temporary SQLite database.

```sh
python3 -B -m unittest discover -s leaderboard -v
python3 -B leaderboard/service.py
```

The development server listens on http://127.0.0.1:8765. By default the database lives under the service account’s home directory at `.vecr/times.sqlite3`. Keep the database outside the public website.

## Hosting later

Use a WSGI server with `service:application` from this directory behind HTTPS. Provide a persistent writable file path in `VECR_DB`. Set `VECR_ORIGINS` to the comma-separated allowed browser origins without trailing slashes. The default is `https://vecr.lol`. Configure the proxy to forward the real client address to WSGI’s REMOTE_ADDR through a trusted proxy configuration for rate limiting. Avoid logging Authorization headers. Set `boardOrigin` in the game to the HTTPS service origin without a trailing slash once it is ready.

## API and limitations

Each circuit has a separate `/v1/trials/{id}` board for IDs 0–31. IDs 1 and 4 retain archived Polar Rift and Null Circuit results. ID 31 belongs to Falmouth Riviera. GET returns the ten quickest trial times. The separate `/v1/races/{id}` endpoint uses the same format for three-lap races and returns the five quickest times per circuit across classes. When configured, Race modes → Race top 5 lets the player publish their best with a nickname, or remove it. These standings are all-time. POST takes JSON with nickname (2–16 ASCII letters, digits, underscores or hyphens), model (0–14) and ms (integer time from green). DELETE removes the current pilot’s time on this circuit. Both writes use a per-browser random 256-bit bearer token encoded as 64 lowercase hex digits. Only a digest is stored in SQLite. The client retains its token locally. Clearing site data loses control of old submissions. Nicknames are public and may be duplicated. Ghost frames stay on the device.

The server retains only improvements per pilot and circuit, checks basic plausibility and limits write attempts to 20 per address per minute. These are self-reported community times. A modified client can submit fabricated runs or create additional identities. Competitive verification would require server-side simulation or comparable validation before awarding prizes.
