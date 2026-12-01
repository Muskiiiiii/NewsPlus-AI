import {
  cleanArticleText,
  generateStableArticleId,
  splitIntoSentences,
  tokenizeWords,
} from '../utils/articleUtils.js';
import { getArticleById } from './newsService.js';

const summaryCache = new Map();

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function jaccardSimilarity(tokensA, tokensB) {
  if (!tokensA.length || !tokensB.length) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Pure extractive summarization algorithm (deterministic, no external LLM):
 * 1. Cleans text and collects available sentences (body + description + headline fallback).
 * 2. Computes keyword frequency scores across non-stopwords.
 * 3. Ranks sentences using TF density + title keyword overlap + lead-sentence bonus.
 * 4. Applies redundancy reduction (Jaccard similarity < 0.55) to choose 3 concise bullets.
 * 5. Explicitly reports insufficient content without fabricating facts.
 */
export function generateExtractiveSummary(articleInput = {}) {
  const title = cleanArticleText(articleInput.title || '');
  const description = cleanArticleText(articleInput.description || '');
  const content = cleanArticleText(articleInput.content || '');

  const combinedBody = [description, content].filter(Boolean).join(' ');
  const bodyWords = tokenizeWords(combinedBody);
  const titleTokens = new Set(tokenizeWords(title));

  // Split candidate sentences from content & description
  const contentSentences = splitIntoSentences(content);
  const descSentences = splitIntoSentences(description);
  const allSentences = [];
  const seenNormalized = new Set();

  for (const sentence of [...descSentences, ...contentSentences]) {
    const key = sentence.toLowerCase();
    if (!seenNormalized.has(key)) {
      seenNormalized.add(key);
      allSentences.push(sentence);
    }
  }

  // Insufficient content guard: never fabricate missing facts
  if (allSentences.length < 2 || bodyWords.length < 18) {
    const fallbackHeadline = title || 'Headline unavailable.';
    const availableExcerpt = allSentences[0] || description || content;
    const bullets = [
      availableExcerpt
        ? `Available excerpt: ${availableExcerpt}`
        : `Reported headline: ${fallbackHeadline}`,
      'Insufficient full-article text was provided by the upstream news feed to extract three distinct body points.',
      'Open the full story via "Read Original Article" for complete reporting and context.',
    ];

    return {
      bullets,
      insufficientContent: true,
      algorithm: 'extractive-tfidf-redundancy-filter',
    };
  }

  // Keyword frequency map
  const freqMap = new Map();
  for (const token of bodyWords) {
    freqMap.set(token, (freqMap.get(token) || 0) + 1);
  }
  const maxFreq = Math.max(...freqMap.values(), 1);

  const scored = allSentences.map((sentence, index) => {
    const tokens = tokenizeWords(sentence);
    if (!tokens.length) {
      return { sentence, index, tokens, score: 0 };
    }

    const tfScore =
      tokens.reduce((acc, tok) => acc + (freqMap.get(tok) || 0) / maxFreq, 0) /
      Math.sqrt(tokens.length);

    let titleOverlap = 0;
    for (const tok of tokens) {
      if (titleTokens.has(tok)) titleOverlap += 1;
    }
    const titleScore = titleTokens.size > 0 ? titleOverlap / titleTokens.size : 0;
    const positionBoost = index === 0 ? 0.25 : index === 1 ? 0.15 : 0;

    return {
      sentence,
      index,
      tokens,
      score: tfScore + titleScore * 0.4 + positionBoost,
    };
  });

  const ranked = [...scored].sort((a, b) => b.score - a.score);
  const selected = [];

  for (const candidate of ranked) {
    if (selected.length >= 3) break;
    const isRedundant = selected.some(
      (picked) => jaccardSimilarity(candidate.tokens, picked.tokens) > 0.55
    );
    if (!isRedundant) {
      selected.push(candidate);
    }
  }

  // If redundancy filter was too strict and fewer than 3 picked, fill remaining by score
  if (selected.length < 3) {
    for (const candidate of ranked) {
      if (selected.length >= 3) break;
      if (!selected.includes(candidate)) {
        selected.push(candidate);
      }
    }
  }

  // Restore original narrative order & keep bullets concise
  const orderedBullets = selected
    .sort((a, b) => a.index - b.index)
    .slice(0, 3)
    .map((item) => {
      const s = item.sentence.trim();
      return s.length > 210 ? `${s.slice(0, 207).trimEnd()}...` : s;
    });

  while (orderedBullets.length < 3) {
    orderedBullets.push(
      'Additional reporting details are available in the original publisher article.'
    );
  }

  return {
    bullets: orderedBullets,
    insufficientContent: false,
    algorithm: 'extractive-tfidf-redundancy-filter',
  };
}

/**
 * Simulates an AI summarization request with 600–1000ms latency and caches results.
 */
export async function summarizeArticle(articleInput = {}, options = {}) {
  const { skipDelay = false } = options;
  const cachedArticle = articleInput.articleId ? getArticleById(articleInput.articleId) : null;
  const merged = {
    ...(cachedArticle || {}),
    ...articleInput,
  };

  const articleId =
    merged.articleId ||
    merged.id ||
    generateStableArticleId(merged.url || '', merged.title || '', merged.source || '');

  const cacheHit = summaryCache.get(articleId);
  if (cacheHit) {
    return {
      articleId,
      ...cacheHit,
      cached: true,
      isSimulated: true,
      disclaimer: 'Simulated AI summary generated via backend extractive engine (not a live LLM).',
    };
  }

  if (!skipDelay) {
    const delayMs = 650 + Math.floor(Math.random() * 300); // 650-950ms
    await sleep(delayMs);
  }

  const summaryResult = generateExtractiveSummary(merged);
  summaryCache.set(articleId, summaryResult);

  return {
    articleId,
    ...summaryResult,
    cached: false,
    isSimulated: true,
    disclaimer: 'Simulated AI summary generated via backend extractive engine (not a live LLM).',
  };
}
