import mongoose from 'mongoose';

const { Schema } = mongoose;

const wsTicketSchema = new Schema({
  _id: String,
  userId: Schema.Types.ObjectId,
  expiresAt: Date
});

wsTicketSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const WsTicket = mongoose.model('WsTicket', wsTicketSchema);
