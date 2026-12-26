import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  { matchId: String, cycle: Number, innings: Number, team: String, highlights: [String] },
  { timestamps: true }
);
schema.index({ matchId: 1, createdAt: -1 });

export default mongoose.model('Summary', schema);