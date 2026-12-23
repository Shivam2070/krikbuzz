import { Router } from 'express';
import Ball from '../models/Ball.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { TEAMS } from '../simulator/engine.js';
import { bowlNext, openOver } from '../simulator/runner.js';
import Prediction from '../models/Prediction.js';
import { BUCKETS } from '../predictions/scoring.js';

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

router.get('/:id/predictions/open', (req, res) => {
  const { innings, over } = openOver();
  res.json({ innings, over });
});

router.post('/:id/predictions', requireAuth, async (req, res) => {
  const { innings, over, bucket } = req.body ?? {};
  if (![1, 2].includes(innings) || !Number.isInteger(over) || !BUCKETS.includes(bucket)) {
    return res.status(400).json({ error: 'Send innings, over and a valid bucket' });
  }
  const open = openOver();
  if (innings !== open.innings || over !== open.over) {
    return res.status(409).json({ error: 'Predictions are closed for this over' });
  }
  try {
    const prediction = await Prediction.create({
      userId: req.user.id, matchId: 'demo', cycle: open.cycle, innings, over, bucket,
    });
    res.status(201).json({ prediction });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'You already predicted this over' });
    }
    throw err;
  }
});

router.get('/:id/leaderboard', async (req, res) => {
  const rows = await Prediction.aggregate([
    { $match: { matchId: 'demo', points: { $ne: null } } },
    { $group: { _id: '$userId', points: { $sum: '$points' } } },
    { $sort: { points: -1, _id: 1 } },
    { $limit: 20 },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
  ]);
  res.json({
    leaderboard: rows.map((r, i) => ({
      rank: i + 1, userId: r._id, name: r.user[0]?.name ?? 'Fan', points: r.points,
    })),
  });
});

export default router;