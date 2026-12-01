import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeExternalArticle } from '../services/newsService.js';
import { generateExtractiveSummary } from '../services/summarizerService.js';
import { generateGroundedChatResponse } from '../services/chatService.js';
import { computeRecommendations } from '../services/recommendationService.js';
import { generateStableArticleId } from '../utils/articleUtils.js';

test('generateStableArticleId produces deterministic IDs for identical URLs', () => {
  const id1 = generateStableArticleId('https://example.com/news/1', 'Title A', 'Source');
  const id2 = generateStableArticleId('https://example.com/news/1', 'Title B', 'Source');
  const id3 = generateStableArticleId('https://example.com/news/2', 'Title A', 'Source');

  assert.equal(id1, id2);
  assert.notEqual(id1, id3);
  assert.ok(id1.startsWith('np-'));
});

test('normalizeExternalArticle maps NewsAPI payload cleanly and strips truncation markers', () => {
  const raw = {
    title: 'Quantum Chips Reach Milestone',
    description: 'Engineers announced a new cryogenic controller.',
    content: 'Engineers built a scalable cryogenic chip controller for error correction. [+1420 chars]',
    url: 'https://example.com/quantum-chips',
    urlToImage: 'https://example.com/img.jpg',
    source: { name: 'Tech Daily' },
    author: 'Jane Doe',
    publishedAt: '2026-12-01T10:00:00Z',
  };

  const normalized = normalizeExternalArticle(raw, 'technology', 'newsapi');
  assert.equal(normalized.category, 'tech');
  assert.equal(normalized.source, 'Tech Daily');
  assert.equal(normalized.imageUrl, 'https://example.com/img.jpg');
  assert.equal(normalized.isDemo, false);
  assert.ok(!normalized.content.includes('[+1420 chars]'));
});

test('generateExtractiveSummary returns exactly 3 non-redundant bullet points', () => {
  const sample = {
    title: 'Edge Computing Nodes Bring Real-Time Vision to Factories',
    description:
      'Manufacturers are deploying edge AI boxes beside conveyor belts to detect micro-fractures in real time.',
    content:
      'Processing camera feeds on the factory floor keeps latency under 12 milliseconds so faulty parts are rejected instantly. Plant supervisors say avoiding continuous cloud video streaming saves thousands of dollars monthly. Local caching also ensures inspection pipelines keep operating when internet links drop during severe storms. Systems integrators now bundle pre-trained templates that technicians calibrate with fifty sample parts.',
  };

  const result = generateExtractiveSummary(sample);
  assert.equal(result.insufficientContent, false);
  assert.equal(result.bullets.length, 3);
  assert.equal(new Set(result.bullets).size, 3);
});

test('generateExtractiveSummary avoids fabricating facts when content is insufficient', () => {
  const sparse = {
    title: 'Breaking Update',
    description: 'Short note.',
    content: '',
  };

  const result = generateExtractiveSummary(sparse);
  assert.equal(result.insufficientContent, true);
  assert.equal(result.bullets.length, 3);
  assert.ok(result.bullets.some((b) => b.toLowerCase().includes('insufficient')));
});

test('generateGroundedChatResponse refuses when question is outside article text', () => {
  const article = {
    title: 'Coastal Cities Expand Sponge Parks',
    description: 'Planners build permeable wetlands to absorb monsoon stormwater.',
    content: 'Engineers excavated sunken retention basins that lowered street flooding by 35 percent.',
    source: 'World Urban Monitor',
    author: 'Ananya Deshmukh',
    category: 'global',
  };

  const onTopic = generateGroundedChatResponse(article, 'How much did street flooding drop?');
  assert.equal(onTopic.insufficientInformation, false);
  assert.ok(onTopic.answer.includes('35 percent'));

  const offTopic = generateGroundedChatResponse(article, 'What was the exact stock price of Apple yesterday?');
  assert.equal(offTopic.insufficientInformation, true);
  assert.ok(offTopic.answer.toLowerCase().includes('does not contain enough information'));
});

test('computeRecommendations prioritizes bookmarked and frequently read categories and excludes read items', () => {
  const now = new Date().toISOString();
  const candidates = [
    { id: 't1', category: 'tech', publishedAt: now, title: 'Tech 1' },
    { id: 't2', category: 'tech', publishedAt: now, title: 'Tech 2' },
    { id: 's1', category: 'sports', publishedAt: now, title: 'Sports 1' },
    { id: 'f1', category: 'finance', publishedAt: now, title: 'Finance 1' },
  ];

  const bookmarks = [{ articleId: 'b-tech', category: 'tech' }];
  const history = [
    { articleId: 't1', category: 'tech' },
    { articleId: 'h-tech', category: 'tech' },
  ];

  const { recommendations, hasPersonalizedHistory, summaryReason } = computeRecommendations({
    candidates,
    bookmarks,
    history,
    limit: 3,
  });

  assert.equal(hasPersonalizedHistory, true);
  assert.ok(summaryReason.includes('Tech'));
  // t1 was already read so t2 should rank first ahead of s1/f1 and t1
  assert.equal(recommendations[0].id, 't2');
});
