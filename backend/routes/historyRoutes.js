import { Router } from 'express';
import {
  createHistoryEntry,
  deleteAllHistory,
  deleteHistoryEntry,
  getHistory,
} from '../controllers/historyController.js';
import { requireUserUuid } from '../middleware/userValidator.js';

const router = Router();

router.use(requireUserUuid);
router.get('/', getHistory);
router.post('/', createHistoryEntry);
router.delete('/:articleId', deleteHistoryEntry);
router.delete('/', deleteAllHistory);

export default router;
