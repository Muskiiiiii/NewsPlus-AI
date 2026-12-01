import axios from 'axios';
import { env } from '../config/env.js';
import { DEMO_ARTICLES } from '../data/demoArticles.js';
import {
  cleanArticleText,
  generateStableArticleId,
  normalizeCategory,
} from '../utils/articleUtils.js';

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const feedCache = new Map();
const articleIndex = new Map();

// Seed article lookup index with demo articles
for (const article of DEMO_ARTICLES) {
  articleIndex.set(article.id, article);
}

const NEWSAPI_CATEGORY_MAP = {
  all: 'general',
  tech: 'technology',
  finance: 'business',
  global: 'general',
  sports: 'sports',
};

const GNEWS_CATEGORY_MAP = {
  all: 'general',
  tech: 'technology',
  finance: 'business',
  global: 'world',
  sports: 'sports',
};

/**
 * Normalizes an article from NewsAPI or GNews into the unified NewsPulse AI model.
 */
export function normalizeExternalArticle(rawArticle, category = 'global', provider = 'newsapi') {
  const title = cleanArticleText(rawArticle?.title || '');
  if (!title || title === '[Removed]') return null;

  const url = (rawArticle?.url || '').trim();
  const sourceName =
    provider === 'gnews'
      ? rawArticle?.source?.name || 'GNews Source'
      : rawArticle?.source?.name || 'News Source';

  const description = cleanArticleText(rawArticle?.description || '');
  const content = cleanArticleText(rawArticle?.content || '');
  const imageUrl =
    provider === 'gnews'
      ? (rawArticle?.image || '').trim()
      : (rawArticle?.urlToImage || '').trim();

  const normalized = {
    id: generateStableArticleId(url, title, sourceName),
    title,
    description: description || 'Summary excerpt unavailable from the publisher feed. Open the article to read more.',
    content,
    imageUrl,
    source: sourceName,
    author: cleanArticleText(rawArticle?.author || '') || sourceName,
    category: normalizeCategory(category),
    publishedAt: rawArticle?.publishedAt || new Date().toISOString(),
    url,
    isDemo: false,
  };

  articleIndex.set(normalized.id, normalized);
  return normalized;
}

/**
 * Deduplicates articles by stable ID while preserving order.
 */
function deduplicateArticles(articles) {
  const seen = new Set();
  const unique = [];
  for (const article of articles) {
    if (!article || !article.id || seen.has(article.id)) continue;
    seen.add(article.id);
    unique.push(article);
  }
  return unique;
}

/**
 * Fetches live articles from NewsAPI or GNews. Returns null if key missing or provider fails.
 */
async function fetchFromExternalProvider({ category, page, limit, search }) {
  if (!env.newsApiKey) {
    return { ok: false, reason: 'missing_api_key' };
  }

  const normalizedCategory = normalizeCategory(category);
  const provider = env.newsProvider === 'gnews' ? 'gnews' : 'newsapi';

  try {
    if (provider === 'gnews') {
      const gnewsCategory = GNEWS_CATEGORY_MAP[normalizedCategory] || 'general';
      const endpoint = search
        ? 'https://gnews.io/api/v4/search'
        : 'https://gnews.io/api/v4/top-headlines';

      const params = {
        apikey: env.newsApiKey,
        lang: 'en',
        max: Math.min(limit, 10),
        page,
        ...(search ? { q: search } : { category: gnewsCategory }),
      };

      const { data } = await axios.get(endpoint, { params, timeout: 8000 });
      const rawList = Array.isArray(data?.articles) ? data.articles : [];
      const normalized = deduplicateArticles(
        rawList.map((item) => normalizeExternalArticle(item, normalizedCategory === 'all' ? 'global' : normalizedCategory, 'gnews'))
      );

      return {
        ok: true,
        provider: 'gnews',
        articles: normalized,
        rawCount: rawList.length,
        total: Number(data?.totalArticles) || normalized.length,
      };
    }

    // Default: NewsAPI
    const newsApiCategory = NEWSAPI_CATEGORY_MAP[normalizedCategory] || 'general';
    const endpoint = search
      ? 'https://newsapi.org/v2/everything'
      : 'https://newsapi.org/v2/top-headlines';

    const params = search
      ? {
          apiKey: env.newsApiKey,
          q: search,
          language: 'en',
          sortBy: 'publishedAt',
          pageSize: limit,
          page,
        }
      : {
          apiKey: env.newsApiKey,
          category: newsApiCategory,
          country: 'us',
          pageSize: limit,
          page,
        };

    const { data } = await axios.get(endpoint, { params, timeout: 8000 });
    const rawList = Array.isArray(data?.articles) ? data.articles : [];
    const normalized = deduplicateArticles(
      rawList.map((item) => normalizeExternalArticle(item, normalizedCategory === 'all' ? 'global' : normalizedCategory, 'newsapi'))
    );

    return {
      ok: true,
      provider: 'newsapi',
      articles: normalized,
      rawCount: rawList.length,
      total: Number(data?.totalResults) || normalized.length,
    };
  } catch (err) {
    const status = err.response?.status;
    const apiMessage = err.response?.data?.message || err.message;
    console.warn(`[NewsService] External provider error (${provider}, status=${status || 'network'}): ${apiMessage}`);
    return {
      ok: false,
      reason: status === 429 ? 'rate_limited' : 'provider_error',
      message: apiMessage,
    };
  }
}

/**
 * Filters and paginates the built-in realistic demo dataset.
 */
function queryDemoArticles({ category = 'all', page = 1, limit = 9, search = '' }) {
  const normalizedCategory = normalizeCategory(category);
  const query = search.trim().toLowerCase();

  const filtered = DEMO_ARTICLES.filter((article) => {
    const matchesCategory = normalizedCategory === 'all' || article.category === normalizedCategory;
    if (!matchesCategory) return false;
    if (!query) return true;
    const haystack = `${article.title} ${article.description} ${article.content} ${article.source} ${article.category}`.toLowerCase();
    return haystack.includes(query);
  });

  const sorted = [...filtered].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const articles = sorted.slice(start, start + limit);

  return {
    articles,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: start + articles.length < total,
    },
  };
}

/**
 * Main paginated news retrieval service with caching and graceful demo fallback.
 */
export async function getNewsFeed({ category = 'all', page = 1, limit = 9, search = '' }) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(30, Math.max(1, Number(limit) || 9));
  const normalizedCategory = normalizeCategory(category);
  const cleanSearch = String(search || '').trim();
  const cacheKey = `${env.newsProvider}:${normalizedCategory}:${safePage}:${safeLimit}:${cleanSearch.toLowerCase()}`;

  const cached = feedCache.get(cacheKey);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return { ...cached.payload, meta: { ...cached.payload.meta, cached: true } };
  }

  const liveResult = await fetchFromExternalProvider({
    category: normalizedCategory,
    page: safePage,
    limit: safeLimit,
    search: cleanSearch,
  });

  if (liveResult.ok) {
    const cappedTotal =
      liveResult.provider === 'newsapi' ? Math.min(liveResult.total, 100) : liveResult.total;
    const totalPages = Math.max(1, Math.ceil(cappedTotal / safeLimit));
    const receivedCount = liveResult.rawCount ?? liveResult.articles.length;
    const payload = {
      articles: liveResult.articles,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: cappedTotal,
        totalPages,
        hasMore: receivedCount >= safeLimit && safePage < totalPages,
      },
      meta: {
        isDemoData: false,
        sourceMode: 'live',
        provider: liveResult.provider,
        cached: false,
        notice: null,
      },
    };
    feedCache.set(cacheKey, { cachedAt: Date.now(), payload });
    return payload;
  }

  const demoData = queryDemoArticles({
    category: normalizedCategory,
    page: safePage,
    limit: safeLimit,
    search: cleanSearch,
  });

  const notice =
    liveResult.reason === 'missing_api_key'
      ? 'Demo Mode: Showing curated sample editorial articles because NEWS_API_KEY is not configured.'
      : liveResult.reason === 'rate_limited'
      ? 'Demo Mode: Live news API rate limit reached. Showing sample editorial articles.'
      : 'Demo Mode: Live news provider unavailable. Showing sample editorial articles.';

  const payload = {
    ...demoData,
    meta: {
      isDemoData: true,
      sourceMode: 'demo',
      provider: 'sample-dataset',
      fallbackReason: liveResult.reason,
      cached: false,
      notice,
    },
  };

  feedCache.set(cacheKey, { cachedAt: Date.now(), payload });
  return payload;
}

export function getArticleById(articleId) {
  return articleIndex.get(articleId) || null;
}

export function registerArticlesInIndex(articles = []) {
  for (const article of articles) {
    if (article?.id) {
      articleIndex.set(article.id, article);
    }
  }
}

export function getCandidateArticlePool() {
  return deduplicateArticles(Array.from(articleIndex.values()));
}
