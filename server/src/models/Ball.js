import mongoose from 'mongoose';
import { env } from '../config/env.js';

const { Schema } = mongoose;

const wicketSchema = new Schema(
  {
    type: { type: String },
    playerOutId: String,
    playerOutName: String
  },
  { _id: false }
);

const ballSchema = new Schema(
  {
    matchId: { type: String, required: true },
    seq: { type: Number, required: true },
    cycle: Number,
    innings: Number,
    over: Number,
    label: String,
    isLegal: Boolean,
    isFreeHit: Boolean,
    strikerId: String,
    strikerName: String,
    nonStrikerId: String,
    bowlerId: String,
    bowlerName: String,
    runs: { bat: Number, extras: Number, total: Number },
    extraType: { type: String, enum: ['wide', 'noball', 'bye', 'legbye', null], default: null },
    wicket: { type: wicketSchema, default: null },
    scoreAfter: Schema.Types.Mixed,
    commentary: {
      status: { type: String, enum: ['pending', 'ready'], default: 'pending' },
      text: { type: String, default: null },
      source: { type: String, enum: ['ai', 'cache', 'template', null], default: null },
      attempts: { type: Number, default: 0 }
    }
  },
  { timestamps: true }
);

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });
ballSchema.index({ matchId: 1, cycle: 1, innings: 1, over: 1 });
ballSchema.index({ 'commentary.status': 1, createdAt: 1 });
ballSchema.index({ createdAt: 1 }, { expireAfterSeconds: env.ballRetentionDays * 24 * 60 * 60 });

export const Ball = mongoose.model('Ball', ballSchema);
