import crypto from 'node:crypto';

export const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and',
  'any', 'are', 'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below',
  'between', 'both', 'but', 'by', 'can', 'could', 'did', 'do', 'does', 'doing',
  'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have',
  'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how',
  'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'just', 'me', 'more',
  'most', 'my', 'myself', 'no', 'nor', 'not', 'now', 'of', 'off', 'on', 'once',
  'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same',
  'she', 'should', 'so', 'some', 'such', 'than', 'that', 'the', 'their', 'theirs',
  'them', 'themselves', 'then', 'there', 'these', 'they', 'this', 'those', 'through',
  'to', 'too', 'under', 'until', 'up', 'very', 'was', 'we', 'were', 'what', 'when',
  'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'would', 'you',
  'your', 'yours', 'yourself', 'yourselves', 'said', 'says', 'also', 'new', 'one',
  'two', 'may', 'might', 'much', 'many', 'well', 'even', 'still', 'back', 'get',
]);

/**
 * Generates a deterministic URL-safe article ID from the canonical URL or title+source.
 */
export function generateStableArticleId(url, title = '', source = '') {
  const seed = (url && url.trim()) ? url.trim().toLowerCase() : `${title.trim().toLowerCase()}::${source.trim().toLowerCase()}`;
  const hash = crypto.createHash('sha256').update(seed).digest('hex').slice(0, 16);
  return `np-${hash}`;
}

/**
 * Cleans NewsAPI truncation markers, HTML tags, and extra whitespace.
 */
export function cleanArticleText(text = '') {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/<[^>]*>/g, ' ')
    .replace(/\[\+\d+\s+chars\]/gi, '')
    .replace(/\u2026/g, '...')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Splits cleaned prose into readable sentences while avoiding breaking on common abbreviations.
 */
export function splitIntoSentences(text = '') {
  const cleaned = cleanArticleText(text);
  if (!cleaned) return [];

  const protectedText = cleaned
    .replace(/\b(Mr|Mrs|Ms|Dr|Prof|Inc|Ltd|Corp|U\.S|U\.K|vs|e\.g|i\.e)\./gi, '$1<DOT>')
    .replace(/(\d)\.(\d)/g, '$1<DOT>$2');

  const rawSentences = protectedText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/<DOT>/g, '.').trim())
    .filter(
      (s) =>
        s.length > 12 &&
        !/,\.\.\.$/.test(s) &&
        !(s.endsWith('...') && s.length < 35)
    );

  return rawSentences;
}

/**
 * Tokenizes text into normalized non-stopword terms.
 */
export function tokenizeWords(text = '') {
  return cleanArticleText(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

/**
 * Normalizes category labels to the app's canonical categories:
 * all | tech | finance | global | sports
 */
export function normalizeCategory(category = 'all') {
  const value = String(category || 'all').trim().toLowerCase();
  if (value === 'all' || value === 'all news') return 'all';
  if (value === 'tech' || value === 'technology') return 'tech';
  if (value === 'finance' || value === 'business' || value === 'economy' || value === 'markets') return 'finance';
  if (value === 'global' || value === 'world' || value === 'general') return 'global';
  if (value === 'sports' || value === 'sport') return 'sports';
  return 'global';
}
