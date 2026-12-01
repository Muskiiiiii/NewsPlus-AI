import { Router } from 'express';
import { postChat, postSummarize } from '../controllers/aiController.js';

const router = Router();

router.post('/summarize', postSummarize);
router.post('/chat', postChat);

export default router;
