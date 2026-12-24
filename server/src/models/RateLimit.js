import mongoose from 'mongoose';

const { Schema } = mongoose;

const rateLimitSchema = new Schema({
  _id: String,
  hits: [Date],
  allowed: Boolean,
  updatedAt: Date
});

rateLimitSchema.index({ updatedAt: 1 }, { expireAfterSeconds: 60 });

export const RateLimit = mongoose.model('RateLimit', rateLimitSchema);
