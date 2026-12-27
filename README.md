# Krikbuzz Live
Real-time cricket match centre.
**Live:** https://krikbuzz-7408.onrender.com

## Test logins
| Role | Email | Password |
|---|---|---|
| Fan | fan@test.com | fan12345 |
| Admin | admin@krikbuzz.com | KrikDemo2026 |

## Setup
1. Copy `server/.env.example` to `server/.env` and fill it in.
2. `cd server && npm install && node src/seedAdmin.js && npm run dev`
3. In another terminal: `cd client && npm install && npm run dev`

Tests: `npm test` in `server` (set `BASE_URL` for contract tests). Load test: `node scripts/loadTest.js <ws-url>`.

## Feature status
| Feature | Status |
|---|---|
| M1 Auth and roles | Done |
| M2 Live feed and scorecard | Done |
| M3 Realtime and replay | Done |
| M4 Predictions and leaderboard | Done |
| M5 Chat, rate limit, moderation | Done |
| M6 AI commentary and Ask | Done. Commentary reuses AI-written lines; Ask covers common questions |
| M7 Mobile UI and accessibility basics | Done |
| G1 Redis scaling | Tested locally with two servers; live runs one |
| G2 Innings summary | Done |
| Bonus: wicket push, offline PWA, voice Ask | Done |

## AI usage log
- **Claude (AI assistant):** used to generate some backend code, draft docs and debug.
- **My work:** set up frontend and some backend and integrated the project, ran and tested each feature, reported bugs, configured MongoDB and Render, deployed it, and chose changes such as the tab layout and free AI approach.
- **Gemini (inside the app):** commentary, question classification, moderation and innings highlights.