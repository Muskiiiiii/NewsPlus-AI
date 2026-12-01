import { Router } from 'express';
import { fetchNews, fetchNewsById } from '../controllers/newsController.js';

const router = Router();

router.get('/', fetchNews);
router.get('/:id', fetchNewsById);

export default router;
