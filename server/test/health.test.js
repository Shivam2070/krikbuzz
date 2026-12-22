import { test } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';

test('GET /api/health returns ok', async () => {
  const server = app.listen(0);
  const res = await fetch(`http://localhost:${server.address().port}/api/health`);
  assert.deepEqual(await res.json(), { status: 'ok' });
  server.close();
});