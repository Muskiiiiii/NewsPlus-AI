import { getArticleById, getNewsFeed } from '../services/newsService.js';
import { createHttpError } from '../middleware/errorHandler.js';

export async function fetchNews(req, res, next) {
  try {
    const {
      category = 'all',
      page = '1',
      limit = '9',
      search = '',
    } = req.query;

    const result = await getNewsFeed({
      category,
      page: Number(page),
      limit: Number(limit),
      search,
    });

    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

export async function fetchNewsById(req, res, next) {
  try {
    const { id } = req.params;
    const article = getArticleById(id);

    if (!article) {
      return next(createHttpError(404, 'Article not found in cache or feed.'));
    }

    res.json({
      success: true,
      article,
    });
  } catch (err) {
    next(err);
  }
}
