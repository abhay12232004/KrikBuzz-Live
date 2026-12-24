import crypto from 'node:crypto';
import { WsTicket } from '../models/WsTicket.js';
import { WS_TICKET_TTL_MS } from '../config/constants.js';

function hashTicket(ticket) {
  return crypto.createHash('sha256').update(ticket).digest('hex');
}

export async function issueWsTicket(userId) {
  const ticket = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + WS_TICKET_TTL_MS);
  await WsTicket.create({
    _id: hashTicket(ticket),
    userId,
    expiresAt
  });
  return { ticket, expiresIn: Math.floor(WS_TICKET_TTL_MS / 1000) };
}

export async function consumeWsTicket(ticket) {
  if (typeof ticket !== 'string' || ticket.length < 16) return null;
  const doc = await WsTicket.findOneAndDelete({ _id: hashTicket(ticket) }).lean();
  if (!doc) return null;
  if (!doc.expiresAt || new Date(doc.expiresAt).getTime() < Date.now()) {
    return null;
  }
  return String(doc.userId);
}
