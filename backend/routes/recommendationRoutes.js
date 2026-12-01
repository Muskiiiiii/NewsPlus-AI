import { Router } from 'express';
import { fetchRecommendations } from '../controllers/recommendationController.js';
import { optionalUserUuid } from '../middleware/userValidator.js';

const router = Router();

router.get('/', optionalUserUuid, fetchRecommendations);

export default router;
