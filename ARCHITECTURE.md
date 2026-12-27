# Architecture

```mermaid
flowchart LR
  C[React client] <-->|REST and WebSocket| S[Express + ws]
  SIM[Ball simulator] --> S
  S <--> DB[(MongoDB Atlas)]
  S --> AI[Gemini]
  S -.optional.-> R[(Redis pub/sub)]
  R -.-> F[Follower server]
```

## Flow and reconnect
Each ball is saved with an increasing `seq`, then sent to all fans. A reconnecting client sends its last `seq`; the server buffers new balls, replays missed ones, then sends the buffer without duplicates.

## Data model
| Collection | Main fields |
|---|---|
| users | name, email (unique), passwordHash, role |
| balls | matchId + seq (unique), innings, over, ball, batter, bowler, runs, extras, wicket, score, commentary, state |
| predictions | userId, cycle, innings, over, bucket, points (one per user per over) |
| messages | matchId, userId, name, text |
| summaries | cycle, innings, team, highlights |
| subscriptions | endpoint, keys, userId |
| pools | AI commentary lines |

## Trade-offs
- Reused commentary lines save free quota but are not written fresh per ball.
- Code calculates all stats, so answers are reliable but limited to common questions.
- In-memory rate limits are simple but counted per server.
- One service hosts app and API: easy to deploy, but scales together.
- Old demo balls are deleted to save storage.

## At 100,000 fans
One WebSocket server fails first. Run followers behind a load balancer with Redis pub/sub and one simulator.