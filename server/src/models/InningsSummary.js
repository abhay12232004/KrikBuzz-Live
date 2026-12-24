import mongoose from 'mongoose';

const { Schema } = mongoose;

const inningsSummarySchema = new Schema(
  {
    matchId: String,
    cycle: Number,
    innings: Number,
    highlights: {
      type: [String],
      validate: (v) => Array.isArray(v) && v.length === 3
    },
    source: { type: String, enum: ['ai', 'template'] }
  },
  { timestamps: true }
);

inningsSummarySchema.index({ matchId: 1, cycle: 1, innings: 1 }, { unique: true });

export const InningsSummary = mongoose.model('InningsSummary', inningsSummarySchema);
