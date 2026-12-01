import { isDatabaseConnected } from '../config/db.js';
import { Bookmark } from '../models/Bookmark.js';
import { History } from '../models/History.js';
import { registerArticlesInIndex } from './newsService.js';
import { cleanArticleText, generateStableArticleId, normalizeCategory } from '../utils/articleUtils.js';

// Temporary in-memory fallback stores used ONLY when MongoDB is disconnected
const memoryBookmarks = new Map(); // userId -> Map<articleId, record>
const memoryHistory = new Map(); // userId -> Map<articleId, record>

function normalizeUserArticlePayload(raw = {}) {
  const title = cleanArticleText(raw.title || '');
  const source = cleanArticleText(raw.source || 'Unknown Source') || 'Unknown Source';
  const url = (raw.url || '').trim();
  const articleId = (raw.articleId || raw.id || '').trim() || generateStableArticleId(url, title, source);

  const normalized = {
    articleId,
    id: articleId,
    title: title || 'Untitled Article',
    description: cleanArticleText(raw.description || ''),
    content: cleanArticleText(raw.content || ''),
    imageUrl: (raw.imageUrl || '').trim(),
    source,
    author: cleanArticleText(raw.author || source) || source,
    category: normalizeCategory(raw.category || 'global'),
    publishedAt: raw.publishedAt || new Date().toISOString(),
    url,
    isDemo: Boolean(raw.isDemo),
  };

  registerArticlesInIndex([normalized]);
  return normalized;
}

function getOrCreateUserMap(store, userId) {
  if (!store.has(userId)) {
    store.set(userId, new Map());
  }
  return store.get(userId);
}

// ================= BOOKMARKS =================

export async function listBookmarks(userId) {
  if (isDatabaseConnected()) {
    const items = await Bookmark.find({ userId }).sort({ createdAt: -1 }).lean();
    return {
      bookmarks: items.map((doc) => ({ ...doc, id: doc.articleId })),
      storageMode: 'mongodb',
    };
  }

  const userMap = getOrCreateUserMap(memoryBookmarks, userId);
  const items = Array.from(userMap.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  return {
    bookmarks: items,
    storageMode: 'memory-demo',
  };
}

export async function addBookmark(userId, rawArticle) {
  const article = normalizeUserArticlePayload(rawArticle);

  if (isDatabaseConnected()) {
    const existing = await Bookmark.findOne({ userId, articleId: article.articleId }).lean();
    if (existing) {
      return {
        bookmark: { ...existing, id: existing.articleId },
        alreadyBookmarked: true,
        storageMode: 'mongodb',
      };
    }

    const created = await Bookmark.create({
      userId,
      articleId: article.articleId,
      title: article.title,
      description: article.description,
      content: article.content,
      imageUrl: article.imageUrl,
      source: article.source,
      author: article.author,
      category: article.category,
      publishedAt: article.publishedAt,
      url: article.url,
      isDemo: article.isDemo,
    });

    const obj = created.toObject();
    return {
      bookmark: { ...obj, id: obj.articleId },
      alreadyBookmarked: false,
      storageMode: 'mongodb',
    };
  }

  const userMap = getOrCreateUserMap(memoryBookmarks, userId);
  if (userMap.has(article.articleId)) {
    return {
      bookmark: userMap.get(article.articleId),
      alreadyBookmarked: true,
      storageMode: 'memory-demo',
    };
  }

  const record = {
    ...article,
    userId,
    createdAt: new Date().toISOString(),
  };
  userMap.set(article.articleId, record);

  return {
    bookmark: record,
    alreadyBookmarked: false,
    storageMode: 'memory-demo',
  };
}

export async function removeBookmark(userId, articleId) {
  if (isDatabaseConnected()) {
    const deleted = await Bookmark.findOneAndDelete({ userId, articleId }).lean();
    return {
      removed: Boolean(deleted),
      articleId,
      storageMode: 'mongodb',
    };
  }

  const userMap = getOrCreateUserMap(memoryBookmarks, userId);
  const removed = userMap.delete(articleId);
  return {
    removed,
    articleId,
    storageMode: 'memory-demo',
  };
}

// ================= READING HISTORY =================

export async function listHistory(userId) {
  if (isDatabaseConnected()) {
    const items = await History.find({ userId }).sort({ readAt: -1 }).lean();
    return {
      history: items.map((doc) => ({ ...doc, id: doc.articleId })),
      storageMode: 'mongodb',
    };
  }

  const userMap = getOrCreateUserMap(memoryHistory, userId);
  const items = Array.from(userMap.values()).sort(
    (a, b) => new Date(b.readAt).getTime() - new Date(a.readAt).getTime()
  );
  return {
    history: items,
    storageMode: 'memory-demo',
  };
}

export async function recordHistory(userId, rawArticle) {
  const article = normalizeUserArticlePayload(rawArticle);
  const readAt = new Date();

  if (isDatabaseConnected()) {
    const updated = await History.findOneAndUpdate(
      { userId, articleId: article.articleId },
      {
        $set: {
          title: article.title,
          description: article.description,
          content: article.content,
          imageUrl: article.imageUrl,
          source: article.source,
          author: article.author,
          category: article.category,
          publishedAt: article.publishedAt,
          url: article.url,
          isDemo: article.isDemo,
          readAt,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    return {
      entry: { ...updated, id: updated.articleId },
      storageMode: 'mongodb',
    };
  }

  const userMap = getOrCreateUserMap(memoryHistory, userId);
  const record = {
    ...article,
    userId,
    readAt: readAt.toISOString(),
  };
  userMap.set(article.articleId, record);

  return {
    entry: record,
    storageMode: 'memory-demo',
  };
}

export async function removeHistoryItem(userId, articleId) {
  if (isDatabaseConnected()) {
    const deleted = await History.findOneAndDelete({ userId, articleId }).lean();
    return {
      removed: Boolean(deleted),
      articleId,
      storageMode: 'mongodb',
    };
  }

  const userMap = getOrCreateUserMap(memoryHistory, userId);
  const removed = userMap.delete(articleId);
  return {
    removed,
    articleId,
    storageMode: 'memory-demo',
  };
}

export async function clearHistory(userId) {
  if (isDatabaseConnected()) {
    const result = await History.deleteMany({ userId });
    return {
      deletedCount: result.deletedCount || 0,
      storageMode: 'mongodb',
    };
  }

  const userMap = getOrCreateUserMap(memoryHistory, userId);
  const deletedCount = userMap.size;
  userMap.clear();
  return {
    deletedCount,
    storageMode: 'memory-demo',
  };
}
