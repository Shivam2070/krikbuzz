import Ball from '../models/Ball.js';
import Prediction from '../models/Prediction.js';
import { events } from '../simulator/runner.js';

export const BUCKETS = ['0-5', '6-10', '11+'];
export const bucketFor = (runs) => (runs <= 5 ? '0-5' : runs <= 10 ? '6-10' : '11+');
export const pointsFor = (guess, actual) =>
  [10, 3, 0][Math.abs(BUCKETS.indexOf(guess) - BUCKETS.indexOf(actual))];

events.on('ball', async ({ matchId, cycle, innings, over, ball, extraType, state }) => {
  const overDone = ball === 6 && !extraType;
  const inningsDone = state.cycle !== cycle || state.innings !== innings;
  if (!overDone && !inningsDone) return;

  try {
    const key = { matchId, cycle, innings, over };
    const balls = await Ball.find(key).lean();
    const actual = bucketFor(balls.reduce((sum, b) => sum + b.runs + b.extras, 0));
    await Promise.all(
      BUCKETS.map((bucket) =>
        Prediction.updateMany({ ...key, bucket, points: null }, { points: pointsFor(bucket, actual) })
      )
    );
  } catch (err) {
    console.error('Scoring:', err.message);
  }
});