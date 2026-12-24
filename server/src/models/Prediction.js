import mongoose from 'mongoose';
import { BUCKETS } from '../config/constants.js';

const { Schema } = mongoose;

const predictionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    matchId: String,
    cycle: Number,
    innings: Number,
    over: Number,
    bucket: { type: String, enum: BUCKETS, required: true },
    status: { type: String, enum: ['pending', 'scored', 'void'], default: 'pending' },
    points: { type: Number, default: 0 },
    exact: { type: Boolean, default: false },
    scoredAt: Date
  },
  { timestamps: true }
);

predictionSchema.index({ userId: 1, matchId: 1, cycle: 1, innings: 1, over: 1 }, { unique: true });
predictionSchema.index({ matchId: 1, cycle: 1, innings: 1, over: 1, status: 1 });
predictionSchema.index({ userId: 1, createdAt: -1 });

export const Prediction = mongoose.model('Prediction', predictionSchema);
