import mongoose from 'mongoose';

const { Schema } = mongoose;

const predictionWindowSchema = new Schema(
  {
    matchId: String,
    cycle: Number,
    innings: Number,
    over: Number,
    status: {
      type: String,
      enum: ['open', 'locked', 'complete', 'evaluated', 'void'],
      default: 'open'
    },
    entries: { type: Number, default: 0 },
    runs: Number,
    bucket: String
  },
  { timestamps: true }
);

predictionWindowSchema.index({ matchId: 1, cycle: 1, innings: 1, over: 1 }, { unique: true });
predictionWindowSchema.index({ matchId: 1, status: 1, cycle: -1, innings: -1, over: 1 });
predictionWindowSchema.index({ status: 1 });

export const PredictionWindow = mongoose.model('PredictionWindow', predictionWindowSchema);
