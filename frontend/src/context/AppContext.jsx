import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  addBookmarkApi,
  clearHistoryApi,
  fetchBookmarks,
  fetchHealth,
  fetchHistory,
  fetchRecommendationsApi,
  getAnonymousUserId,
  recordHistoryApi,
  removeBookmarkApi,
  removeHistoryItemApi,
  summarizeArticleApi,
} from '../services/api.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [userId] = useState(() => getAnonymousUserId());
  const [bookmarks, setBookmarks] = useState([]);
  const [history, setHistory] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [recSummaryReason, setRecSummaryReason] = useState('');
  const [recLoading, setRecLoading] = useState(false);

  const [health, setHealth] = useState(null);
  const [storageMode, setStorageMode] = useState('mongodb');
  const [toasts, setToasts] = useState([]);

  // Cached AI summaries keyed by articleId
  const [summaries, setSummaries] = useState({});
  const [summarizingIds, setSummarizingIds] = useState({});
  const [expandedSummaries, setExpandedSummaries] = useState({});

  const addToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshRecommendations = useCallback(async () => {
    setRecLoading(true);
    try {
      const data = await fetchRecommendationsApi(6);
      setRecommendations(data.recommendations || []);
      setRecSummaryReason(data.summaryReason || '');
    } catch {
      // Non-fatal; feed still functions
    } finally {
      setRecLoading(false);
    }
  }, []);

  const refreshUserData = useCallback(async () => {
    try {
      const [bmRes, histRes, healthRes] = await Promise.all([
        fetchBookmarks(),
        fetchHistory(),
        fetchHealth().catch(() => null),
      ]);
      setBookmarks(bmRes.bookmarks || []);
      setHistory(histRes.history || []);
      if (bmRes.storageMode) setStorageMode(bmRes.storageMode);
      if (healthRes) {
        setHealth(healthRes);
        if (healthRes.db?.mode) setStorageMode(healthRes.db.mode);
      }
    } catch (err) {
      addToast(err.response?.data?.error || 'Could not reach backend services.', 'error');
    }
  }, [addToast]);

  useEffect(() => {
    refreshUserData();
    refreshRecommendations();
  }, [refreshUserData, refreshRecommendations]);

  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.map((b) => b.articleId || b.id)),
    [bookmarks]
  );

  const toggleBookmark = useCallback(
    async (article) => {
      const articleId = article.id || article.articleId;
      const isBookmarked = bookmarkedIds.has(articleId);

      try {
        if (isBookmarked) {
          const res = await removeBookmarkApi(articleId);
          setBookmarks((prev) => prev.filter((b) => (b.articleId || b.id) !== articleId));
          if (res.storageMode) setStorageMode(res.storageMode);
          addToast('Removed from bookmarks.', 'info');
        } else {
          const res = await addBookmarkApi(article);
          if (!res.alreadyBookmarked && res.bookmark) {
            setBookmarks((prev) => [res.bookmark, ...prev]);
          }
          if (res.storageMode) setStorageMode(res.storageMode);
          addToast('Article bookmarked.', 'success');
        }
        refreshRecommendations();
      } catch (err) {
        addToast(err.response?.data?.error || 'Failed to update bookmark.', 'error');
      }
    },
    [bookmarkedIds, addToast, refreshRecommendations]
  );

  const recordReading = useCallback(
    async (article, { silent = true } = {}) => {
      try {
        const res = await recordHistoryApi(article);
        if (res.entry) {
          const entryId = res.entry.articleId || res.entry.id;
          setHistory((prev) => [res.entry, ...prev.filter((h) => (h.articleId || h.id) !== entryId)]);
        }
        if (res.storageMode) setStorageMode(res.storageMode);
        if (!silent) {
          addToast('Added to reading history.', 'success');
        }
        refreshRecommendations();
      } catch (err) {
        if (!silent) {
          addToast(err.response?.data?.error || 'Failed to record reading history.', 'error');
        }
      }
    },
    [addToast, refreshRecommendations]
  );

  const removeHistoryItem = useCallback(
    async (articleId) => {
      try {
        await removeHistoryItemApi(articleId);
        setHistory((prev) => prev.filter((h) => (h.articleId || h.id) !== articleId));
        addToast('Removed item from reading history.', 'info');
        refreshRecommendations();
      } catch (err) {
        addToast(err.response?.data?.error || 'Failed to remove history item.', 'error');
      }
    },
    [addToast, refreshRecommendations]
  );

  const clearAllHistory = useCallback(async () => {
    try {
      await clearHistoryApi();
      setHistory([]);
      addToast('Reading history cleared.', 'info');
      refreshRecommendations();
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to clear reading history.', 'error');
    }
  }, [addToast, refreshRecommendations]);

  const summarizeArticle = useCallback(
    async (article) => {
      const articleId = article.id || article.articleId;
      if (summaries[articleId]) {
        setExpandedSummaries((prev) => ({ ...prev, [articleId]: true }));
        return summaries[articleId];
      }

      setSummarizingIds((prev) => ({ ...prev, [articleId]: true }));
      try {
        const result = await summarizeArticleApi(article);
        setSummaries((prev) => ({ ...prev, [articleId]: result }));
        setExpandedSummaries((prev) => ({ ...prev, [articleId]: true }));
        return result;
      } catch (err) {
        addToast(err.response?.data?.error || 'AI summarization failed.', 'error');
        return null;
      } finally {
        setSummarizingIds((prev) => ({ ...prev, [articleId]: false }));
      }
    },
    [summaries, addToast]
  );

  const collapseSummary = useCallback((articleId) => {
    setExpandedSummaries((prev) => ({ ...prev, [articleId]: false }));
  }, []);

  const expandSummary = useCallback((articleId) => {
    setExpandedSummaries((prev) => ({ ...prev, [articleId]: true }));
  }, []);

  const value = {
    userId,
    bookmarks,
    bookmarkedIds,
    history,
    recommendations,
    recSummaryReason,
    recLoading,
    health,
    storageMode,
    toasts,
    summaries,
    summarizingIds,
    expandedSummaries,
    addToast,
    dismissToast,
    toggleBookmark,
    recordReading,
    removeHistoryItem,
    clearAllHistory,
    summarizeArticle,
    collapseSummary,
    expandSummary,
    refreshRecommendations,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
