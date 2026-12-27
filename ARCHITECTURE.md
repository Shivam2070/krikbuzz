# Architecture

Krikbuzz Live is a real-time cricket match centre.

React client -> Express API + WebSocket hub -> MongoDB Atlas. Gemini is used for AI. One Render service serves the app and the API.

## Ball flow
The simulator creates a ball about every 2.5 seconds for the `demo` match, saves it with an increasing `seq`, then the WebSocket hub sends it to every connected fan.

## Reconnect
The client sends the last `seq` it received. The server buffers new balls, replays the missed ones from the database, then sends the buffer without duplicates.

## Predictions
An over locks before its first ball is saved. A unique database index blocks a second prediction for the same over. Right bucket: 10 points. Next bucket: 3 points.

## Data
Users, balls, predictions, chat messages, innings summaries, push subscriptions and the commentary pool.

## AI
- **Ask the match:** code calculates all numbers. Gemini only helps identify the question.
- **Commentary:** a reusable AI-written pool of lines, filled with player names. A plain line is used if none is available.
- **Innings summary:** code writes the facts. A rewrite that changes names or numbers is rejected.
- **Moderation:** a word list plus Gemini. The word list still works if Gemini is down.

## Scaling
With `REDIS_URL` set, a primary publishes balls and chat through Redis pub/sub, and followers (`SIMULATOR=off`) forward them to their fans. Tested locally with two servers. The live link runs one server.

## Limits
- Chat rate limits are counted per server.
- At 100,000 fans, WebSocket connections on one server would be the first bottleneck.
