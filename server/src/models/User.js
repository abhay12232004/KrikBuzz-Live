import mongoose from 'mongoose';

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['fan', 'admin'], default: 'fan' },
    stats: {
      totalPredictions: { type: Number, default: 0 },
      exactCorrect: { type: Number, default: 0 },
      totalPoints: { type: Number, default: 0 }
    },
    achievements: [{ _id: false, code: String, unlockedAt: Date }]
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);
