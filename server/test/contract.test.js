import { test } from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';

const BASE = process.env.BASE_URL;
const skip = !BASE && 'set BASE_URL to run';

const call = async (path, { body, token } = {}) => {
  const res = await fetch(BASE + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
};

test('health, auth and roles', { skip }, async () => {
  assert.deepEqual((await call('/api/health')).data, { status: 'ok' });

  const user = { name: 'Tester', email: `t${Date.now()}@test.com`, password: 'secret123' };
  const { status, data } = await call('/api/auth/signup', { body: user });
  assert.equal(status, 201);
  assert.equal(data.user.role, 'fan');

  const match = '/api/matches/demo';
  assert.equal((await call(`${match}/chat`, { body: { text: 'hi' } })).status, 401);
  assert.equal((await call(`${match}/simulate`, { body: {}, token: data.token })).status, 403);
  const bad = { innings: 1, over: 1, bucket: '99' };
  assert.equal((await call(`${match}/predictions`, { body: bad, token: data.token })).status, 400);
});

test('balls replay in order', { skip }, async () => {
  const { data } = await call('/api/matches');
  const since = Math.max(0, data.matches[0].lastSeq - 5);
  const { balls } = (await call(`/api/matches/demo/balls?since=${since}`)).data;
  assert.ok(balls.length > 0);
  assert.ok(balls.every((b, i) => b.seq === since + i + 1));
});

test('websocket sends balls after since', { skip }, async () => {
  const { data } = await call('/api/matches');
  const since = data.matches[0].lastSeq;
  const ws = new WebSocket(`${BASE.replace(/^http/, 'ws')}/ws?matchId=demo&since=${since}`);
  const first = await new Promise((resolve, reject) => {
    ws.on('message', (raw) => {
      const msg = JSON.parse(raw);
      if (msg.type === 'ball') resolve(msg);
    });
    ws.on('error', reject);
  });
  ws.close();
  assert.equal(first.seq, since + 1);
});