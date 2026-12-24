import mongoose from 'mongoose';

const { Schema } = mongoose;

const simulatorLeaseSchema = new Schema({
  _id: String,
  owner: String,
  expiresAt: Date
});

export const SimulatorLease = mongoose.model('SimulatorLease', simulatorLeaseSchema);
