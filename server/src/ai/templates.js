import { askGemini } from './gemini.js';
import Pool from '../models/Pool.js';

export function resultText(b) {
  if (b.wicket) return 'WICKET';
  if (b.extraType) return b.extraType;
  return ['no run', 'one run', 'two runs', 'three runs', 'FOUR', '', 'SIX'][b.runs];
}

const KINDS = ['no run', 'one run', 'two runs', 'three runs', 'FOUR', 'SIX', 'WICKET', 'wide', 'noball'];
let pool = {}; // result -> AI-written lines

let lastLine = '';

export function templateLine(b) {
  const lines = pool[resultText(b)];
  // plain line is the backup if Gemini is unavailable
  if (!lines?.length) return `${b.bowler} to ${b.batter}: ${resultText(b)}.`;
  const fresh = lines.filter((l) => l !== lastLine);
  const choices = fresh.length ? fresh : lines;
  lastLine = choices[Math.floor(Math.random() * choices.length)];
  return lastLine.replaceAll('{batter}', b.batter).replaceAll('{bowler}', b.bowler);
}

export async function loadPool() {
  let wait = 6 * 60 * 60 * 1000;
  try {
    // use the lines saved last time, even if Gemini is down now
    const saved = await Pool.findById('commentary').lean();
    if (saved) pool = saved.lines;

    const reply = await askGemini(
      `You are a cricket commentator. Return only JSON: an object with the keys ${KINDS.join(', ')}. Each value is an array of 8 short lively lines for that ball result. Use {batter} and {bowler} as name placeholders. Every line must contain both {batter} and {bowler}. No digits, milestones, match situation, shot direction, fielders or method of dismissal.`,
      'Write the lines.',
      { maxTokens: 4000, timeout: 30000 }
    );
    const data = JSON.parse(reply.replace(/```json|```/g, '').trim());
    for (const kind of KINDS) {
      const lines = (data[kind] || []).filter((l) =>
        typeof l === 'string' && !/\d/.test(l) &&
        l.includes('{batter}') && l.includes('{bowler}') &&
        !/field|gap|drive|driven|pull|sweep|edge|tickle|tap|outfield|boundary rope/i.test(l));
      if (lines.length) pool[kind] = lines;
    }
    await Pool.updateOne({ _id: 'commentary' }, { lines: pool }, { upsert: true });
    console.log(`Commentary pool: ${Object.values(pool).flat().length} lines`);
  } catch (err) {
    console.error('Commentary:', err.message);
    wait = 2 * 60 * 1000; // try again soon
  }
  setTimeout(loadPool, wait);
}