import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  { matchId: String, userId: mongoose.Schema.Types.ObjectId, name: String, text: String },
  { timestamps: true }
);
schema.index({ matchId: 1, createdAt: -1 });

export default mongoose.model('Message', schema);