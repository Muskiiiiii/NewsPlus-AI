import { getPersonalizedRecommendations } from '../services/recommendationService.js';

export async function fetchRecommendations(req, res, next) {
  try {
    const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 6));
    const result = await getPersonalizedRecommendations(req.userId, limit);
    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}
