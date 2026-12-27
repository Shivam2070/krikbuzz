import 'dotenv/config';
import http from 'node:http';
import mongoose from 'mongoose';
import { startSimulator } from './simulator/runner.js';
import { attachWs } from './ws/hub.js';
import { loadPool } from './ai/templates.js';
import { startBus } from './realtime/bus.js';

const PORT = process.env.PORT || 4000;

// Imported after dotenv so app.js can read the env variables
const { default: app } = await import('./app.js');

const server = http.createServer(app);
attachWs(server);

try {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');
  startBus();
  if (process.env.SIMULATOR !== 'off') loadPool(); // no await
  await startSimulator();
  server.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));
} catch (err) {
  console.error('Startup failed:', err.message);
  process.exit(1);
}