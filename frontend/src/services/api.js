import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const USER_ID_KEY = 'newspulse_anonymous_user_uuid';

function createUuidV4() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getAnonymousUserId() {
  try {
    let existing = localStorage.getItem(USER_ID_KEY);
    if (!existing) {
      existing = createUuidV4();
      localStorage.setItem(USER_ID_KEY, existing);
    }
    return existing;
  } catch {
    return createUuidV4();
  }
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
});

apiClient.interceptors.request.use((config) => {
  config.headers['x-user-id'] = getAnonymousUserId();
  return config;
});

export async function fetchHealth() {
  const { data } = await apiClient.get('/health');
  return data;
}

export async function fetchNews({ category = 'all', page = 1, limit = 9, search = '' }) {
  const { data } = await apiClient.get('/news', {
    params: { category, page, limit, search },
  });
  return data;
}

export async function fetchBookmarks() {
  const { data } = await apiClient.get('/bookmarks');
  return data;
}

export async function addBookmarkApi(article) {
  const { data } = await apiClient.post('/bookmarks', { article });
  return data;
}

export async function removeBookmarkApi(articleId) {
  const { data } = await apiClient.delete(`/bookmarks/${encodeURIComponent(articleId)}`);
  return data;
}

export async function fetchHistory() {
  const { data } = await apiClient.get('/history');
  return data;
}

export async function recordHistoryApi(article) {
  const { data } = await apiClient.post('/history', { article });
  return data;
}

export async function removeHistoryItemApi(articleId) {
  const { data } = await apiClient.delete(`/history/${encodeURIComponent(articleId)}`);
  return data;
}

export async function clearHistoryApi() {
  const { data } = await apiClient.delete('/history');
  return data;
}

export async function summarizeArticleApi(article) {
  const { data } = await apiClient.post('/ai/summarize', {
    articleId: article.id || article.articleId,
    article,
  });
  return data;
}

export async function askArticleAiApi(article, question) {
  const { data } = await apiClient.post('/ai/chat', {
    articleId: article.id || article.articleId,
    article,
    question,
  });
  return data;
}

export async function fetchRecommendationsApi(limit = 6) {
  const { data } = await apiClient.get('/recommendations', { params: { limit } });
  return data;
}
