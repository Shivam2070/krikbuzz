import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';

const { MONGO_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters) in .env');
  process.exit(1);
}

await mongoose.connect(MONGO_URI);
await User.findOneAndUpdate(
  { email: ADMIN_EMAIL.toLowerCase() },
  { name: 'Admin', role: 'admin', passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10) },
  { upsert: true }
);
console.log('Admin is ready');
await mongoose.disconnect();