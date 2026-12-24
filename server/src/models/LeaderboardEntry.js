import mongoose from 'mongoose';

const { Schema } = mongoose;

const leaderboardEntrySchema = new Schema({
  matchId: String,
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  name: String,
  points: { type: Number, default: 0 },
  exactCorrect: { type: Number, default: 0 },
  lastPointsAt: Date
});

leaderboardEntrySchema.index({ matchId: 1, userId: 1 }, { unique: true });
leaderboardEntrySchema.index({ matchId: 1, points: -1, exactCorrect: -1, lastPointsAt: 1 });

export const LeaderboardEntry = mongoose.model('LeaderboardEntry', leaderboardEntrySchema);
