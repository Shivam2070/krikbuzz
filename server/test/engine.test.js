import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newState, playBall } from '../src/simulator/engine.js';

test('wides do not count as legal balls', () => {
  const { ball } = playBall(newState(), { extra: 'wide' });
  assert.equal(ball.score.runs, 1);
  assert.equal(ball.score.overs, '0.0');
});

test('six legal balls make one over', () => {
  let state = newState();
  let ball;
  for (let i = 0; i < 6; i++) ({ ball, state } = playBall(state, { runs: 1 }));
  assert.equal(ball.score.overs, '1.0');
  assert.equal(ball.score.runRate, 6);
});