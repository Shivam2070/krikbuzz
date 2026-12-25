import { EventEmitter } from 'node:events';
import Ball from '../models/Ball.js';
import { newState, playBall, randomOutcome } from './engine.js';
import { templateLine } from '../ai/templates.js';

export const events = new EventEmitter();
let seq = 0;
let state = newState();
let queue = Promise.resolve();

let bowling = null; // the latest over that has started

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
  const doc = await Ball.create({ ...result.ball, commentary: templateLine(result.ball), matchId: 'demo', seq: seq + 1, state: result.state });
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
  queue = job.catch(() => { });
  return job;
}

export async function startSimulator() {
  const last = await Ball.findOne({ matchId: 'demo' }).sort({ seq: -1 }).lean();
  if (last) {
    ({ seq, state } = last);
    bowling = last;
  }

  const tick = async () => {
    try {
      await bowlNext();
    } catch (err) {
      console.error('Simulator:', err.message);
    }
    setTimeout(tick, 2500);
  };
  tick();
  
export async function startSimulator() {
  // continue from the newest ball in the database
  const loadLast = async () => {
    const last = await Ball.findOne({ matchId: 'demo' }).sort({ seq: -1 }).lean();
    if (last) {
      ({ seq, state } = last);
      bowling = last;
    }
  };
  await loadLast();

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