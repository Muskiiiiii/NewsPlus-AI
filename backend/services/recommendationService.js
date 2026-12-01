import { getCandidateArticlePool } from './newsService.js';
import { listBookmarks, listHistory } from './persistenceService.js';
import { normalizeCategory } from '../utils/articleUtils.js';

const CATEGORY_LABELS = {
  tech: 'Tech',
  finance: 'Finance',
  global: 'Global',
  sports: 'Sports',
};

/**
 * Pure recommendation scoring function for unit testability and clean separation.
 * - History reads contribute weight 1 (+ slight recency bonus for recent reads).
 * - Bookmarked articles contribute higher weight 3.
 * - Candidates are scored by (categoryPreference * 10) + recencyScore.
 * - Excludes already-read articles where possible.
 */
export function computeRecommendations({
  candidates = [],
  bookmarks = [],
  history = [],
  limit = 6,
}) {
  const categoryScores = {
    tech: 0,
    finance: 0,
    global: 0,
    sports: 0,
  };

  const readIds = new Set();
  const bookmarkedIds = new Set();

  history.forEach((item, index) => {
    const id = item.articleId || item.id;
    if (id) readIds.add(id);
    const cat = normalizeCategory(item.category);
    if (cat !== 'all' && categoryScores[cat] !== undefined) {
      const recencyBoost = index < 5 ? 0.5 : 0;
      categoryScores[cat] += 1 + recencyBoost;
    }
  });

  bookmarks.forEach((item) => {
    const id = item.articleId || item.id;
    if (id) bookmarkedIds.add(id);
    const cat = normalizeCategory(item.category);
    if (cat !== 'all' && categoryScores[cat] !== undefined) {
      categoryScores[cat] += 3;
    }
  });

  const sortedPrefs = Object.entries(categoryScores)
    .filter(([, score]) => score > 0)
    .sort((a, b) => b[1] - a[1]);

  const hasUserSignal = sortedPrefs.length > 0;
  const nowMs = Date.now();

  // Prefer unread & unbookmarked articles; fallback to full pool if user read everything
  let pool = candidates.filter((article) => !readIds.has(article.id));
  if (pool.length < limit) {
    const remaining = candidates.filter((article) => readIds.has(article.id));
    pool = [...pool, ...remaining];
  }

  const scored = pool.map((article) => {
    const cat = normalizeCategory(article.category);
    const prefScore = categoryScores[cat] || 0;
    const ageHours = Math.max(
      0,
      (nowMs - new Date(article.publishedAt || nowMs).getTime()) / (1000 * 60 * 60)
    );
    const recencyScore = Math.max(0, 10 - ageHours / 12);
    const unreadBonus = readIds.has(article.id) ? 0 : 4;
    const notBookmarkedBonus = bookmarkedIds.has(article.id) ? 0 : 1;

    const totalScore = prefScore * 10 + recencyScore + unreadBonus + notBookmarkedBonus;

    let reason = 'Trending across top editorial headlines';
    if (hasUserSignal && prefScore > 0) {
      const label = CATEGORY_LABELS[cat] || 'News';
      const hasBookmarkInCat = bookmarks.some((b) => normalizeCategory(b.category) === cat);
      reason = hasBookmarkInCat
        ? `Recommended based on your ${label} bookmarks & reading activity`
        : `Recommended because you frequently read ${label} news`;
    }

    return {
      article,
      score: totalScore,
      reason,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  const selected = scored.slice(0, limit).map((item) => ({
    ...item.article,
    recommendationReason: item.reason,
    recommendationScore: Number(item.score.toFixed(2)),
  }));

  let summaryReason = 'Showing trending and recent stories across all categories.';
  if (hasUserSignal) {
    const topCategory = CATEGORY_LABELS[sortedPrefs[0][0]] || 'Tech';
    summaryReason = `Recommended because you frequently engage with ${topCategory} news.`;
  }

  return {
    recommendations: selected,
    summaryReason,
    categoryScores,
    hasPersonalizedHistory: hasUserSignal,
  };
}

export async function getPersonalizedRecommendations(userId, limit = 6) {
  const candidates = getCandidateArticlePool();

  if (!userId) {
    return computeRecommendations({ candidates, bookmarks: [], history: [], limit });
  }

  const [{ bookmarks }, { history }] = await Promise.all([
    listBookmarks(userId),
    listHistory(userId),
  ]);

  return computeRecommendations({
    candidates,
    bookmarks,
    history,
    limit,
  });
}
