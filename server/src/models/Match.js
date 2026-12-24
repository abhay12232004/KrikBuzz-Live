import mongoose from 'mongoose';

const { Schema } = mongoose;

const inningsSchema = new Schema(
  {
    number: Number,
    battingTeam: String,
    bowlingTeam: String,
    runs: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    legalBalls: { type: Number, default: 0 },
    target: { type: Number, default: null },
    strikerId: String,
    nonStrikerId: String,
    bowlerId: String,
    previousBowlerId: { type: String, default: null },
    nextBatterIndex: Number,
    freeHit: { type: Boolean, default: false },
    batters: { type: Schema.Types.Mixed, default: {} },
    bowlers: { type: Schema.Types.Mixed, default: {} },
    completed: { type: Boolean, default: false }
  },
  { _id: false, minimize: false }
);

const matchSchema = new Schema(
  {
    _id: String,
    title: String,
    teams: [{ _id: false, code: String, name: String }],
    oversPerInnings: Number,
    cycle: { type: Number, default: 1 },
    innings: inningsSchema,
    firstInningsRuns: { type: Number, default: null },
    lastSeq: { type: Number, default: 0 },
    simulator: {
      status: { type: String, enum: ['running', 'stopped'], default: 'running' }
    }
  },
  { timestamps: true }
);

export const Match = mongoose.model('Match', matchSchema);
