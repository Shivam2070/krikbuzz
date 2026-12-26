import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bucketFor, pointsFor } from '../src/predictions/scoring.js';
import { allowRate } from '../src/chat/guard.js';
import { answerFor } from '../src/ai/ask.js';

test('prediction scoring', () => {
  assert.equal(bucketFor(5), '0-5');
  assert.equal(bucketFor(6), '6-10');
  assert.equal(bucketFor(11), '11+');
  assert.equal(pointsFor('6-10', '6-10'), 10);
  assert.equal(pointsFor('0-5', '6-10'), 3);
  assert.equal(pointsFor('0-5', '11+'), 0);
});

test('only 5 messages in 10 seconds', () => {
  for (let i = 0; i < 5; i++) assert.equal(allowRate('u1', 1000), true);
  assert.equal(allowRate('u1', 2000), false);
  assert.equal(allowRate('u1', 11001), true);
});

test('ask answers only from ball data', () => {
  const balls = [
    { batter: 'Arjun', bowler: 'Neel', runs: 4, wicket: false },
    { batter: 'Kabir', bowler: 'Neel', runs: 1, wicket: false },
  ];
  balls.forEach((b) => (b.score = { runs: 5, wickets: 0, overs: '0.2', runRate: 15 }));

  assert.equal(answerFor('top_scorer', balls, ''), 'Top scorer: Arjun with 4 runs.');
  assert.match(answerFor('unknown', balls, 'who will win?'), /can't answer/);
});