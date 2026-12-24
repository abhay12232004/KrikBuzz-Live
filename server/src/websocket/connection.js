import { consumeWsTicket } from './tickets.js';
import { sendJson } from './replay.js';

export function attachConnectionHandlers(client, onClose) {
  const { ws } = client;

  ws.isAlive = true;
  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', async (data) => {
    let msg;
    try {
      msg = JSON.parse(String(data));
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'ping') {
      sendJson(ws, { type: 'pong' });
      return;
    }

    if (msg.type === 'auth' && typeof msg.ticket === 'string') {
      try {
        const userId = await consumeWsTicket(msg.ticket);
        if (userId) {
          client.userId = userId;
          sendJson(ws, { type: 'auth_ok' });
        }
      } catch {
        // Ignore invalid ticket
      }
    }
  });

  ws.on('close', () => onClose(client));
  ws.on('error', () => onClose(client));
}
