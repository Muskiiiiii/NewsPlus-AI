import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import { createApp } from '../server.js';
import { connectDatabase } from '../config/db.js';
import mongoose from 'mongoose';

let server;
let baseUrl;
const testUserId = crypto.randomUUID();

test.before(async () => {
  await connectDatabase();
  const app = createApp();
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}/api`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (mongoose.connection.readyState === 1) {
    await mongoose.disconnect();
  }
});

async function request(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('GET /api/health returns service and db status', async () => {
  const { status, data } = await request('/health');
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.equal(data.status, 'ok');
  assert.ok(['mongodb', 'memory-demo'].includes(data.db.mode));
});

test('GET /api/news supports pagination, category filtering, search, and single lookup', async () => {
  const page1 = await request('/news?category=all&page=1&limit=9');
  assert.equal(page1.status, 200);
  assert.ok(page1.data.articles.length >= 1 && page1.data.articles.length <= 9);
  assert.equal(page1.data.pagination.hasMore, true);

  const page2 = await request('/news?category=all&page=2&limit=9');
  assert.equal(page2.status, 200);
  assert.ok(page2.data.articles.length >= 1 && page2.data.articles.length <= 9);

  const ids1 = new Set(page1.data.articles.map((a) => a.id));
  for (const a of page2.data.articles) {
    assert.ok(!ids1.has(a.id), `Duplicate article ${a.id} across pages`);
  }

  const tech = await request('/news?category=tech&page=1&limit=9');
  assert.equal(tech.status, 200);
  assert.ok(tech.data.articles.every((a) => a.category === 'tech'));

  const searched = await request('/news?category=all&search=battery');
  assert.equal(searched.status, 200);
  assert.ok(searched.data.articles.length >= 1);

  const single = await request(`/news/${page1.data.articles[0].id}`);
  assert.equal(single.status, 200);
  assert.equal(single.data.article.id, page1.data.articles[0].id);
});

test('Bookmarks and History enforce UUID validation, prevent duplicates, and persist per user', async () => {
  const bad = await request('/bookmarks');
  assert.equal(bad.status, 400);

  const newsRes = await request('/news?category=tech&page=1&limit=2');
  const article = newsRes.data.articles[0];

  const created = await request('/bookmarks', {
    method: 'POST',
    headers: { 'x-user-id': testUserId },
    body: JSON.stringify({ article }),
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.alreadyBookmarked, false);

  const duplicate = await request('/bookmarks', {
    method: 'POST',
    headers: { 'x-user-id': testUserId },
    body: JSON.stringify({ article }),
  });
  assert.equal(duplicate.status, 200);
  assert.equal(duplicate.data.alreadyBookmarked, true);

  const list = await request('/bookmarks', {
    headers: { 'x-user-id': testUserId },
  });
  assert.equal(list.status, 200);
  assert.equal(list.data.bookmarks.length, 1);

  const h1 = await request('/history', {
    method: 'POST',
    headers: { 'x-user-id': testUserId },
    body: JSON.stringify({ article }),
  });
  assert.equal(h1.status, 201);

  // Recording same article again updates readAt without creating duplicate
  const h2 = await request('/history', {
    method: 'POST',
    headers: { 'x-user-id': testUserId },
    body: JSON.stringify({ article }),
  });
  assert.equal(h2.status, 201);

  const histList = await request('/history', {
    headers: { 'x-user-id': testUserId },
  });
  assert.equal(histList.status, 200);
  assert.equal(histList.data.history.length, 1);

  // Recommendations reflect Tech preference
  const recs = await request('/recommendations', {
    headers: { 'x-user-id': testUserId },
  });
  assert.equal(recs.status, 200);
  assert.equal(recs.data.hasPersonalizedHistory, true);
  assert.ok(recs.data.summaryReason.includes('Tech'));

  // Cleanup
  await request(`/bookmarks/${article.id}`, {
    method: 'DELETE',
    headers: { 'x-user-id': testUserId },
  });
  await request(`/history/${article.id}`, {
    method: 'DELETE',
    headers: { 'x-user-id': testUserId },
  });
  await request('/history', {
    method: 'DELETE',
    headers: { 'x-user-id': testUserId },
  });
});

test('POST /api/ai/summarize simulates 600-1000ms latency, returns 3 bullets, and caches', async () => {
  const newsRes = await request('/news?category=finance&page=1&limit=1');
  const article = newsRes.data.articles[0];

  const t0 = Date.now();
  const first = await request('/ai/summarize', {
    method: 'POST',
    body: JSON.stringify({ articleId: article.id, article }),
  });
  const elapsed = Date.now() - t0;

  assert.equal(first.status, 200);
  assert.equal(first.data.bullets.length, 3);
  assert.equal(first.data.cached, false);
  assert.equal(first.data.isSimulated, true);
  assert.ok(elapsed >= 580, `Expected simulated delay >= 580ms, got ${elapsed}ms`);

  const second = await request('/ai/summarize', {
    method: 'POST',
    body: JSON.stringify({ articleId: article.id, article }),
  });
  assert.equal(second.status, 200);
  assert.equal(second.data.cached, true);
  assert.deepEqual(second.data.bullets, first.data.bullets);
});

test('POST /api/ai/chat answers grounded questions and refuses out-of-scope questions', async () => {
  const newsRes = await request('/news?category=sports&page=1&limit=1');
  const article = newsRes.data.articles[0];

  const onTopic = await request('/ai/chat', {
    method: 'POST',
    body: JSON.stringify({
      articleId: article.id,
      article,
      question: 'What is this article about?',
    }),
  });
  assert.equal(onTopic.status, 200);
  assert.equal(onTopic.data.insufficientInformation, false);
  assert.ok(onTopic.data.answer.length > 20);

  const offTopic = await request('/ai/chat', {
    method: 'POST',
    body: JSON.stringify({
      articleId: article.id,
      article,
      question: 'What is the secret password to NASA headquarters?',
    }),
  });
  assert.equal(offTopic.status, 200);
  assert.equal(offTopic.data.insufficientInformation, true);
});
