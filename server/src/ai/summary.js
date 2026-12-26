import Ball from '../models/Ball.js';
import Summary from '../models/Summary.js';
import { events } from '../simulator/runner.js';
import { viewerCount } from '../ws/hub.js';
import { TEAMS } from '../simulator/engine.js';
import { askGemini } from './gemini.js';

function best(balls, key, value) {
  const totals = {};
  for (const b of balls) totals[b[key]] = (totals[b[key]] || 0) + value(b);
  return Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
}

export function buildHighlights(balls) {
  const { score, battingTeam } = balls.at(-1);
  const [batter, runs] = best(balls, 'batter', (b) => b.runs);
  const [bowler, wickets] = best(balls, 'bowler', (b) => (b.wicket ? 1 : 0));
  const [over, overRuns] = best(balls, 'over', (b) => b.runs + b.extras);
  return [
    `${battingTeam} finished on ${score.runs}/${score.wickets} in ${score.overs} overs.`,
    `${batter} top scored with ${runs} runs.`,
    wickets
      ? `${bowler} took the most wickets: ${wickets}.`
      : `The biggest over was over ${over}, with ${overRuns} runs.`,
  ];
}

const NAMES = TEAMS.flatMap((t) => [t.name, ...t.players]);
const factsIn = (text) =>
  [...(text.match(/\d+(\.\d+)?/g) || []), ...NAMES.filter((n) => text.includes(n))].sort().join('|');

// same numbers and names, line by line
export const sameFacts = (facts, lines) =>
  Array.isArray(lines) && lines.length === facts.length &&
  lines.every((line, i) => typeof line === 'string' && factsIn(line) === factsIn(facts[i]));

events.on('ball', async (b) => {
  if (b.state.cycle === b.cycle && b.state.innings === b.innings) return; // innings still going

  try {
    const key = { matchId: b.matchId, cycle: b.cycle, innings: b.innings };
    const balls = await Ball.find(key).sort({ seq: 1 }).lean();
    let highlights = buildHighlights(balls);

    if (viewerCount()) {
      try {
        const reply = await askGemini(
          'Rewrite each cricket fact as one lively highlight. Keep every name and number exactly, in digits, and add no new facts. Return only a JSON array of 3 strings in the same order.',
          JSON.stringify(highlights),
          { maxTokens: 800, timeout: 10000 }
        );
        const lines = JSON.parse(reply.replace(/```json|```/g, '').trim());
        if (sameFacts(highlights, lines)) highlights = lines;
      } catch (err) {
        console.error('Summary:', err.message); // keep the plain facts
      }
    }

    await Summary.updateOne(key, { team: b.battingTeam, highlights }, { upsert: true });
  } catch (err) {
    console.error('Summary:', err.message);
  }
});