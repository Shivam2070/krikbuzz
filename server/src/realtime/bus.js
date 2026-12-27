import { EventEmitter } from 'node:events';
import { randomUUID } from 'node:crypto';
import Redis from 'ioredis';
import { events, isSimulator, follow, followOver } from '../simulator/runner.js';

export const bus = new EventEmitter();
const CHANNEL = 'krikbuzz';
const me = randomUUID();
let pub;

// deliver to our own fans directly, then tell the other servers
for (const type of ['bowling', 'ball', 'chat']) {
  events.on(type, (data) => {
    bus.emit(type, data);
    pub?.publish(CHANNEL, JSON.stringify({ from: me, type, data })).catch((err) =>
      console.error('Redis:', err.message));
  });
}

export function startBus() {
  if (!process.env.REDIS_URL) return;
  pub = new Redis(process.env.REDIS_URL);
  const sub = new Redis(process.env.REDIS_URL);
  pub.on('error', (err) => console.error('Redis:', err.message));
  sub.on('error', (err) => console.error('Redis:', err.message));

  sub.subscribe(CHANNEL);
  sub.on('message', (_, raw) => {
    const { from, type, data } = JSON.parse(raw);
    if (from !== me) bus.emit(type, data);
  });

  if (!isSimulator()) {
    bus.on('bowling', followOver);
    bus.on('ball', follow);
  }
  console.log(`Redis connected (${isSimulator() ? 'primary' : 'follower'})`);
}