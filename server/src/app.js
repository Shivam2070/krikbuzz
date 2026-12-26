import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import matchRoutes from './routes/matches.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pushRoutes from './routes/push.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/push', pushRoutes);

// serve the built React app
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
app.use(express.static(dist));

app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Server error' : 'Bad request' });
});

export default app;