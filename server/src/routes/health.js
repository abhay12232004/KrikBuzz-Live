import { Router } from 'express';

const router = Router();

// Liveness probe for Render/uptime monitors; intentionally avoids any database call.
router.get('/', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

export default router;
