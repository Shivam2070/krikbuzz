import { Router } from 'express';
import mongoose from 'mongoose';
import webpush from 'web-push';
import { requireAuth } from '../middleware/auth.js';
import { events } from '../simulator/runner.js';

const Subscription = mongoose.model('Subscription', new mongoose.Schema({
  endpoint: { type: String, unique: true }, keys: Object, userId: String,
}));

const router = Router();

router.get('/key', (req, res) => {
  const key = process.env.VAPID_PUBLIC_KEY;
  if (!key) return res.status(503).json({ error: 'Alerts are not set up' });
  res.json({ key });
});

router.post('/subscribe', requireAuth, async (req, res) => {
  const { endpoint, keys } = req.body ?? {};
  if (typeof endpoint !== 'string' || !endpoint.startsWith('https://') || !keys?.p256dh || !keys?.auth) {
    return res.status(400).json({ error: 'Invalid subscription' });
  }
  await Subscription.updateOne({ endpoint }, { keys, userId: req.user.id }, { upsert: true });
  res.status(201).json({ ok: true });
});

router.post('/unsubscribe', requireAuth, async (req, res) => {
  await Subscription.deleteOne({ endpoint: String(req.body?.endpoint), userId: req.user.id });
  res.json({ ok: true });
});

events.on('ball', async (b) => {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = process.env;
  if (!b.wicket || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) return;

  try {
    webpush.setVapidDetails('https://krikbuzz-7408.onrender.com', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
    const payload = JSON.stringify({
      title: `WICKET! ${b.batter} is out`,
      body: `${b.battingTeam} ${b.score.runs}/${b.score.wickets} (${b.score.overs} ov)`,
    });
    const subs = await Subscription.find().lean();
    await Promise.all(subs.map(({ endpoint, keys }) =>
      webpush.sendNotification({ endpoint, keys }, payload, { TTL: 60 }).catch((err) => {
        if (err.statusCode === 404 || err.statusCode === 410) return Subscription.deleteOne({ endpoint });
        console.error('Push:', err.statusCode || err.message);
      })
    ));
  } catch (err) {
    console.error('Push:', err.message);
  }
});

export default router;