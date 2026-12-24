import mongoose from 'mongoose';

const { Schema } = mongoose;

const chatMessageSchema = new Schema(
  {
    matchId: String,
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    name: String,
    text: { type: String, maxlength: 280 }
  },
  { timestamps: true }
);

chatMessageSchema.index({ matchId: 1, createdAt: -1 });

export const ChatMessage = mongoose.model('ChatMessage', chatMessageSchema);
