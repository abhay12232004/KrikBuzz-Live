import mongoose from 'mongoose';

const { Schema } = mongoose;

const commentaryCacheSchema = new Schema(
  {
    _id: String,
    text: String
  },
  { timestamps: true }
);

export const CommentaryCache = mongoose.model('CommentaryCache', commentaryCacheSchema);
