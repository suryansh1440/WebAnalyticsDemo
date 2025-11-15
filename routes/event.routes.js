import { Router } from 'express';
import { ingestEvent } from '../controllers/event.controller.js';

const router = Router();

router.post('/event', ingestEvent);

export default router;
