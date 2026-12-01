import { summarizeArticle } from '../services/summarizerService.js';
import { answerArticleQuestion } from '../services/chatService.js';
import { getArticleById } from '../services/newsService.js';
import { createHttpError } from '../middleware/errorHandler.js';

export async function postSummarize(req, res, next) {
  try {
    const payload = req.body?.article || req.body || {};
    const articleId = payload.articleId || payload.id;

    if (!articleId && !payload.title && !payload.description && !payload.content) {
      return next(
        createHttpError(400, 'Provide articleId or article text fields (title, description, content).')
      );
    }

    const result = await summarizeArticle(payload);
    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

export async function postChat(req, res, next) {
  try {
    const { articleId, question, article: bodyArticle } = req.body || {};
    if (!question || !String(question).trim()) {
      return next(createHttpError(400, 'Question text is required.'));
    }

    const cachedArticle = articleId ? getArticleById(articleId) : null;
    const article = {
      ...(cachedArticle || {}),
      ...(bodyArticle || {}),
    };

    if (!article.title && !article.description && !article.content) {
      return next(
        createHttpError(400, 'Article context (or valid articleId) is required to answer questions.')
      );
    }

    const result = await answerArticleQuestion({ article, question });
    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}
