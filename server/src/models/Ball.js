import mongoose from 'mongoose';

const ballSchema = new mongoose.Schema(
  {
    matchId: String, seq: Number, cycle: Number, innings: Number,
    over: Number, ball: Number, battingTeam: String, batter: String, bowler: String,
    runs: Number, extras: Number, extraType: String, wicket: Boolean,
    score: Object,
    commentary: String,
    state: Object, // used to resume after a restart
  },
  { timestamps: true }
);

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });

export default mongoose.model('Ball', ballSchema);