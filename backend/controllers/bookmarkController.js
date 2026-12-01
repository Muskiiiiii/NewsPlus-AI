import {
  addBookmark,
  listBookmarks,
  removeBookmark,
} from '../services/persistenceService.js';
import { createHttpError } from '../middleware/errorHandler.js';

export async function getBookmarks(req, res, next) {
  try {
    const result = await listBookmarks(req.userId);
    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

export async function createBookmark(req, res, next) {
  try {
    const payload = req.body?.article || req.body;
    if (!payload || (!payload.title && !payload.articleId && !payload.id)) {
      return next(createHttpError(400, 'Article payload with id or title is required.'));
    }

    const result = await addBookmark(req.userId, payload);
    res.status(result.alreadyBookmarked ? 200 : 201).json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteBookmark(req, res, next) {
  try {
    const { articleId } = req.params;
    if (!articleId) {
      return next(createHttpError(400, 'articleId parameter is required.'));
    }

    const result = await removeBookmark(req.userId, articleId);
    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}
