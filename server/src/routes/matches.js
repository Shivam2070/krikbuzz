import { Router } from 'express';
import Ball from '../models/Ball.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { TEAMS } from '../simulator/engine.js';
import { bowlNext } from '../simulator/runner.js';

const router = Router();
const HIDDEN = '-_id -state -__v -updatedAt';

router.get('/', async (req, res) => {
  const last = await Ball.findOne({ matchId: 'demo' }).sort({ seq: -1 }).lean();
  res.json({
    matches: [{ id: 'demo', teams: TEAMS.map((t) => t.name), status: 'live', score: last?.score ?? null }],
  });
});

router.param('id', (req, res, next, id) => {
  if (id !== 'demo') return res.status(404).json({ error: 'Match not found' });
  next();
});

router.get('/:id/balls', async (req, res) => {
  const since = Number(req.query.since ?? 0);
  if (!Number.isInteger(since) || since < 0) {
    return res.status(400).json({ error: 'since must be 0 or more' });
  }
  const balls = await Ball.find({ matchId: 'demo', seq: { $gt: since } })
    .sort({ seq: 1 }).select(HIDDEN).lean();
  res.json({ balls });
});

router.post('/:id/simulate', requireAuth, requireRole('admin'), async (req, res) => {
  const { _id, state, __v, ...ball } = (await bowlNext()).toObject();
  res.status(201).json({ ball });
});

export default router;