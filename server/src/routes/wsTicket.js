import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { issueWsTicket } from '../websocket/tickets.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = await issueWsTicket(req.user._id);
    return res.status(200).json(data);
  })
);

export default router;
