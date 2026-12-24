import { moderateMessage } from '../services/ai/moderation.js';
import { createAndBroadcastMessage, getRecentMessages } from '../services/chatService.js';

export async function listChatMessages(req, res) {
  const messages = await getRecentMessages(req.match._id, 50);
  return res.status(200).json({ messages });
}

export async function postChatMessage(req, res) {
  const { text } = req.validatedBody;
  // Order: auth -> validate -> rate limit -> moderate -> store -> broadcast
  await moderateMessage(text);
  const message = await createAndBroadcastMessage({
    matchId: req.match._id,
    user: req.user,
    text
  });
  return res.status(201).json({ message });
}
