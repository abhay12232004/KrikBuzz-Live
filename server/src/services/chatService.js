import { ChatMessage } from '../models/ChatMessage.js';
import { serializeChatMessage } from '../utils/serialize.js';
import { publish } from './eventBus.js';

export async function createAndBroadcastMessage({ matchId, user, text }) {
  const doc = await ChatMessage.create({
    matchId,
    userId: user._id,
    name: user.name,
    text
  });
  const message = serializeChatMessage(doc);
  await publish(matchId, { type: 'chat', message });
  return message;
}

export async function getRecentMessages(matchId, limit = 50) {
  const docs = await ChatMessage.find({ matchId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
  return docs.reverse().map(serializeChatMessage);
}
