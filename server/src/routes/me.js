import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getMe, getMyAchievements } from '../controllers/meController.js';

const router = Router();

router.get('/', requireAuth, asyncHandler(getMe));
router.get('/achievements', requireAuth, asyncHandler(getMyAchievements));

export default router;
