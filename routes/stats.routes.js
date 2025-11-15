import { Router } from 'express';
import { getStats } from '../controllers/stats.controller.js';

const router = Router();

/**
 * GET /stats
 * Reporting endpoint - returns aggregated statistics
 */
router.get('/stats', getStats);

export default router;

