import WebSocket from 'ws';

const url = `${process.argv[2] || 'ws://localhost:4000'}/ws?matchId=demo`;
const seen = new Map(); // seq -> arrival times

const sockets = Array.from({ length: 50 }, () => {
  const ws = new WebSocket(url);
    ws.on('message', (raw) => {
    const { type, seq } = JSON.parse(raw);
    if (type !== 'ball') return;
    if (!seen.has(seq)) seen.set(seq, []);
    seen.get(seq).push(Date.now());
  });
  return ws;
});

setTimeout(() => {
  const balls = [...seen.values()].slice(1, -1);
  const complete = balls.filter((t) => t.length === 50).length;
  const spread = Math.max(0, ...balls.map((t) => Math.max(...t) - Math.min(...t)));
  console.log(`${complete}/${balls.length} balls reached all 50 clients, max spread ${spread} ms`);
  sockets.forEach((ws) => ws.close());

  // replay check
  const last = Math.max(...seen.keys());
  const got = [];
  const ws = new WebSocket(`${url}&since=${last - 10}`);
    ws.on('message', (raw) => {
    const { type, seq } = JSON.parse(raw);
    if (type === 'ball') got.push(seq);
  });
  setTimeout(() => {
    const ok = got[0] === last - 9 && got.every((s, i) => i === 0 || s === got[i - 1] + 1);
    console.log(`Replay ${ok ? 'OK' : 'FAILED'}: ${got.length} balls in order`);
    ws.close();
  }, 3000);
}, 20000);