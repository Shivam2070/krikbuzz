import { EventEmitter } from 'node:events';
import Ball from '../models/Ball.js';
import { newState, playBall, randomOutcome } from './engine.js';
import { templateLine } from '../ai/templates.js';

export const events = new EventEmitter();
let seq = 0;
let state = newState();
let queue = Promise.resolve();
let bowling = null; // the latest over that has started

export const isSimulator = () => process.env.SIMULATOR !== 'off';
export const followOver = (ball) => { bowling = ball; };
export const follow = (ball) => { ({ seq, state } = ball); bowling = ball; };

export function openOver() {
  const { cycle, innings } = state;
  if (!bowling || bowling.cycle !== cycle || bowling.innings !== innings) {
    return { cycle, innings, over: 1 };
  }
  if (bowling.over < 20) return { cycle, innings, over: bowling.over + 1 };
  return innings === 1 ? { cycle, innings: 2, over: 1 } : { cycle: cycle + 1, innings: 1, over: 1 };
}

async function saveNextBall() {
  const result = playBall(state, randomOutcome());
  bowling = result.ball;
  events.emit('bowling', result.ball);
  const doc = await Ball.create({
    ...result.ball,
    commentary: templateLine(result.ball),
    matchId: 'demo',
    seq: seq + 1,
    state: result.state,
  });
  seq = doc.seq;
  state = result.state;
  if (seq % 500 === 0) await Ball.deleteMany({ matchId: 'demo', cycle: { $lt: state.cycle - 20 } });
  events.emit('ball', doc.toObject());
  return doc;
}

// one ball at a time, even if the timer and an admin call together
export function bowlNext() {
  if (!isSimulator()) {
    return Promise.reject(Object.assign(new Error('Use the primary server'), { status: 409 }));
  }
  const job = queue.then(saveNextBall);
  queue = job.catch(() => {});
  return job;
}

// continue from the newest ball in the database
async function loadLast() {
  const last = await Ball.findOne({ matchId: 'demo' }).sort({ seq: -1 }).lean();
  if (last) {
    ({ seq, state } = last);
    bowling = last;
  }
}

export async function startSimulator() {
  await loadLast();
  if (!isSimulator()) return;

  const tick = async () => {
    try {
      await bowlNext();
    } catch (err) {
      console.error('Simulator:', err.message);
      if (err.code === 11000) await loadLast().catch(() => {});
    }
    setTimeout(tick, 2500);
  };
  tick();
}