import { Router } from 'express';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';
import { BUCKETS, CHAT_MAX_LENGTH, ASK_MAX_LENGTH } from '../config/constants.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { optionalAuth } from '../middleware/optionalAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { loadMatch, loadMatchExists } from '../middleware/loadMatch.js';
import { chatRateLimit } from '../middleware/chatRateLimit.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  listMatches,
  getMatchDetail,
  getBallsSince,
  getBallsBefore,
  getSummaries
} from '../controllers/matchController.js';
import {
  createPrediction,
  getMyPredictions,
  listLeaderboard
} from '../controllers/predictionController.js';
import { listChatMessages, postChatMessage } from '../controllers/chatController.js';
import { askMatch } from '../controllers/askController.js';
import { simulateMatch, getAdminStatus } from '../controllers/adminController.js';

const router = Router();

const askLimiter = rateLimit({
  windowMs: 60_000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many questions. Try again in a minute.',
      details: []
    }
  }
});

const predictionSchema = z.object({
  innings: z.number().int().min(1).max(2),
  over: z.number().int().min(1),
  bucket: z.enum(BUCKETS)
});

const chatSchema = z.object({
  text: z.string().trim().min(1, 'Message cannot be empty').max(CHAT_MAX_LENGTH, `Message must be at most ${CHAT_MAX_LENGTH} characters`)
});

const askSchema = z.object({
  question: z.string().trim().min(1, 'Question cannot be empty').max(ASK_MAX_LENGTH, `Question must be at most ${ASK_MAX_LENGTH} characters`)
});

const simulateSchema = z
  .object({
    action: z.enum(['start', 'stop', 'ball', 'reset']).default('start')
  })
  .optional()
  .default({ action: 'start' });

router.get('/', asyncHandler(listMatches));
router.get('/:id', loadMatch, asyncHandler(getMatchDetail));
router.get('/:id/balls', loadMatch, asyncHandler(getBallsSince));
router.get('/:id/balls/before', loadMatch, asyncHandler(getBallsBefore));
router.get('/:id/summaries', loadMatchExists, asyncHandler(getSummaries));

router.post(
  '/:id/predictions',
  requireAuth,
  loadMatchExists,
  validate(predictionSchema),
  asyncHandler(createPrediction)
);
router.get('/:id/predictions/me', requireAuth, loadMatchExists, asyncHandler(getMyPredictions));
router.get('/:id/leaderboard', optionalAuth, loadMatchExists, asyncHandler(listLeaderboard));

router.get('/:id/chat', loadMatchExists, asyncHandler(listChatMessages));
router.post(
  '/:id/chat',
  requireAuth,
  loadMatchExists,
  validate(chatSchema),
  chatRateLimit,
  asyncHandler(postChatMessage)
);

router.post(
  '/:id/ask',
  askLimiter,
  loadMatch,
  validate(askSchema),
  asyncHandler(askMatch)
);

router.post(
  '/:id/simulate',
  requireAuth,
  requireRole('admin'),
  loadMatch,
  validate(simulateSchema),
  asyncHandler(simulateMatch)
);

router.get(
  '/:id/admin-status',
  requireAuth,
  requireRole('admin'),
  loadMatch,
  asyncHandler(getAdminStatus)
);

export default router;
