# Krikbuzz Live

Real-time cricket match centre. Live: https://krikbuzz-7408.onrender.com

**Stack:** React, Express, ws, MongoDB Atlas, Gemini.

## Run locally
1. In `server/.env` set `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
2. `cd server && npm install && node src/seedAdmin.js && npm run dev`
3. `cd client && npm install && npm run dev`

## Tests
- `npm test` in `server` runs unit tests. Set `BASE_URL` to add contract tests.
- `node scripts/loadTest.js <ws-url>` checks 50 clients and replay.

## Design
**Reconnect:** every ball has an increasing `seq`. A client reconnects with its last `seq`. The server buffers new balls, sends missed ones from the database, then the buffer, skipping duplicates.

**No invented stats:** code calculates every number for "Ask the match". Gemini only helps identify the question type. AI commentary containing digits is rejected.

**Commentary:** Gemini writes a pool of lines for each ball result, refreshed every 6 hours. Each ball gets one at once, filled with its batter and bowler. Lines are reused, to stay within free limits. A plain line is used if Gemini is unavailable.

**Predictions:** an over locks before its first ball is saved. A unique database index blocks duplicates. API over numbers start at 1.

**Innings summary:** when an innings ends, code calculates three facts and Gemini rewords them when fans are connected. A rewrite that changes a name or number is rejected.

**Voice Ask:** uses the browser's speech recognition and reads the answer aloud. Browser support varies.

**Wicket alerts:** logged-in fans can subscribe to Web Push. The server sends a notification on each wicket and removes expired subscriptions.

**Offline scorecard:** a service worker caches the app, and the latest balls are saved in the browser. The app can be installed on a phone.

**Scaling (G1):** with `REDIS_URL` set, one primary creates balls and publishes them through Redis pub/sub. Followers (`SIMULATOR=off`) forward them to their own fans. Chat rate limits are counted per server.

## Limits and scaling
- One server instance. Running two against one database is not supported.
- If Gemini is down, chat moderation falls back to a small word list.
- At 100,000 fans the single WebSocket process would likely fail first. Next step: several socket servers fed by Redis pub/sub, with one separate simulator.

