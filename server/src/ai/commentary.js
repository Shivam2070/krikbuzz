import Ball from '../models/Ball.js';
import { events } from '../simulator/runner.js';
import { viewerCount } from '../ws/hub.js';
import { askGemini } from './gemini.js';
import { resultText } from './templates.js';

const pending = [];

// not awaited by the simulator, so the live feed is never blocked
events.on('ball', async (b) => {
  pending.push(b);
  const overDone = b.ball === 6 && !b.extraType;
  const inningsDone = b.state.cycle !== b.cycle || b.state.innings !== b.innings;
  if (!overDone && !inningsDone) return;

  const batch = pending.splice(0);
  if (!viewerCount()) return;

  try {
    const facts = batch.map((x) => ({ batter: x.batter, bowler: x.bowler, result: resultText(x) }));
    const reply = await askGemini(
      'You are a cricket commentator. For each ball in the JSON array write one short lively line using only those facts. No digits or statistics. Never mention earlier balls, milestones, records or match situation. Return only a JSON array of strings, same order and length.',
      JSON.stringify(facts),
      { maxTokens: 800, timeout: 8000 }
    );
    const lines = JSON.parse(reply.replace(/```json|```/g, '').trim());
    if (!Array.isArray(lines) || lines.length !== batch.length) return;

    for (const [i, text] of lines.entries()) {
      if (typeof text !== 'string' || /\d/.test(text)) continue; // keep the template
      await Ball.updateOne({ _id: batch[i]._id }, { commentary: text });
      events.emit('commentary', { ballSeq: batch[i].seq, text });
    }
  } catch (err) {
    console.error('Commentary:', err.message);
  }
});