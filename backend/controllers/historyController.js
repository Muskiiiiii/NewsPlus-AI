import {
  clearHistory,
  listHistory,
  recordHistory,
  removeHistoryItem,
} from '../services/persistenceService.js';
import { createHttpError } from '../middleware/errorHandler.js';

export async function getHistory(req, res, next) {
  try {
    const result = await listHistory(req.userId);
    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

export async function createHistoryEntry(req, res, next) {
  try {
    const payload = req.body?.article || req.body;
    if (!payload || (!payload.title && !payload.articleId && !payload.id)) {
      return next(createHttpError(400, 'Article payload with id or title is required.'));
    }

    const result = await recordHistory(req.userId, payload);
    res.status(201).json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteHistoryEntry(req, res, next) {
  try {
    const { articleId } = req.params;
    if (!articleId) {
      return next(createHttpError(400, 'articleId parameter is required.'));
    }

    const result = await removeHistoryItem(req.userId, articleId);
    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteAllHistory(req, res, next) {
  try {
    const result = await clearHistory(req.userId);
    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}
