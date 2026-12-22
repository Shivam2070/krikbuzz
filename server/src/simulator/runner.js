import { EventEmitter } from 'node:events';
import Ball from '../models/Ball.js';
import { newState, playBall, randomOutcome } from './engine.js';

export const events = new EventEmitter();
let seq = 0;
let state = newState();
let queue = Promise.resolve();

async function saveNextBall() {
  const result = playBall(state, randomOutcome());
  const doc = await Ball.create({ ...result.ball, matchId: 'demo', seq: seq + 1, state: result.state });
  seq = doc.seq;
  state = result.state;
  // keep storage small on the free tier
  if (seq % 500 === 0) await Ball.deleteMany({ matchId: 'demo', cycle: { $lt: state.cycle - 20 } });
  events.emit('ball', doc.toObject());
  return doc;
}

// one ball at a time, even if the timer and an admin call together
export function bowlNext() {
  const job = queue.then(saveNextBall);
  queue = job.catch(() => {});
  return job;
}

export async function startSimulator() {
  const last = await Ball.findOne({ matchId: 'demo' }).sort({ seq: -1 }).lean();
  if (last) ({ seq, state } = last);

  const tick = async () => {
    try {
      await bowlNext();
    } catch (err) {
      console.error('Simulator:', err.message);
    }
    setTimeout(tick, 2500);
  };
  tick();
}