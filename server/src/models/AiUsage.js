import mongoose from 'mongoose';

const { Schema } = mongoose;

const aiUsageSchema = new Schema({
  _id: String,
  calls: { type: Number, default: 0 }
});

export const AiUsage = mongoose.model('AiUsage', aiUsageSchema);
