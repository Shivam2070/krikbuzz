import { WebSocketServer, WebSocket } from 'ws';
import Ball from '../models/Ball.js';
import { events } from '../simulator/runner.js';

const clients = new Set();

const toMessage = ({ _id, __v, state, updatedAt, ...ball }) => ({
  type: 'ball', seq: ball.seq, data: JSON.stringify({ type: 'ball', ...ball }),
});

function send(client, msg) {
  if (msg.seq <= client.lastSent || client.ws.readyState !== WebSocket.OPEN) return;
  client.ws.send(msg.data);
  client.lastSent = msg.seq;
}

events.on('ball', (ball) => {
  const msg = toMessage(ball); // built once, sent to everyone
  for (const client of clients) {
    if (client.ready) send(client, msg);
    else client.buffer.push(msg);
  }
});

export const viewerCount = () => clients.size;

events.on('commentary', (line) => {
  const data = JSON.stringify({ type: 'commentary', ...line });
  for (const { ws } of clients) {
    if (ws.readyState === WebSocket.OPEN) ws.send(data);
  }
});

export function attachWs(server) {
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 1024 });

  wss.on('connection', async (ws, req) => {
    const params = new URL(req.url, 'http://localhost').searchParams;
    const since = params.has('since') ? Number(params.get('since')) : null;
    if (params.get('matchId') !== 'demo' || (since !== null && !(Number.isInteger(since) && since >= 0))) {
      return ws.close(1008, 'Bad matchId or since');
    }

    // join first, so no ball is missed while we read the database
    const client = { ws, ready: false, buffer: [], lastSent: since ?? 0 };
    clients.add(client);
    ws.isAlive = true;
    ws.on('pong', () => (ws.isAlive = true));
    ws.on('error', () => {});
    ws.on('close', () => clients.delete(client));

    try {
      if (since !== null) {
        const missed = await Ball.find({ matchId: 'demo', seq: { $gt: since } }).sort({ seq: 1 }).lean();
        missed.forEach((ball) => send(client, toMessage(ball)));
      }
      client.buffer.forEach((msg) => send(client, msg));
      client.buffer = [];
      client.ready = true;
    } catch (err) {
      console.error('Replay:', err.message);
      ws.close(1011, 'Replay failed');
    }
  });

  // remove dead connections
  setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) { ws.terminate(); continue; }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30000);
}