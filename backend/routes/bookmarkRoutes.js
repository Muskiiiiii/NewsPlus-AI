import { Router } from 'express';
import {
  createBookmark,
  deleteBookmark,
  getBookmarks,
} from '../controllers/bookmarkController.js';
import { requireUserUuid } from '../middleware/userValidator.js';

const router = Router();

router.use(requireUserUuid);
router.get('/', getBookmarks);
router.post('/', createBookmark);
router.delete('/:articleId', deleteBookmark);

export default router;
