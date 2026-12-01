import { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ChevronUp,
  Clock,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import {
  CATEGORY_META,
  FALLBACK_ARTICLE_IMAGE,
  formatRelativeTime,
  getCategoryLabel,
} from '../utils/formatters.js';

export function ArticleCard({ article, onOpenArticle }) {
  const {
    bookmarkedIds,
    toggleBookmark,
    summaries,
    summarizingIds,
    expandedSummaries,
    summarizeArticle,
    collapseSummary,
    expandSummary,
  } = useApp();

  const [imgSrc, setImgSrc] = useState(article.imageUrl || FALLBACK_ARTICLE_IMAGE);
  const articleId = article.id || article.articleId;
  const isBookmarked = bookmarkedIds.has(articleId);
  const isSummarizing = Boolean(summarizingIds[articleId]);
  const summaryData = summaries[articleId];
  const isSummaryExpanded = Boolean(expandedSummaries[articleId] && summaryData);

  const catKey = String(article.category || 'global').toLowerCase();
  const badgeClass =
    CATEGORY_META[catKey]?.badgeClass || CATEGORY_META.global.badgeClass;

  const handleSummarizeClick = () => {
    if (isSummaryExpanded) {
      collapseSummary(articleId);
    } else if (summaryData) {
      expandSummary(articleId);
    } else {
      summarizeArticle(article);
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border np-surface shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-indigo-400/50 hover:shadow-md">
      {/* Thumbnail */}
      <button
        type="button"
        onClick={() => onOpenArticle(article)}
        className="relative aspect-video w-full overflow-hidden bg-slate-900/10 text-left focus-visible:outline-2 focus-visible:outline-indigo-500"
        aria-label={`Read ${article.title}`}
      >
        <img
          src={imgSrc}
          alt={article.title}
          loading="lazy"
          onError={() => {
            if (imgSrc !== FALLBACK_ARTICLE_IMAGE) {
              setImgSrc(FALLBACK_ARTICLE_IMAGE);
            }
          }}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
        <span
          className={`absolute top-3 left-3 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${badgeClass}`}
        >
          {getCategoryLabel(article.category)}
        </span>
        {article.isDemo && (
          <span className="absolute top-3 right-3 rounded-full bg-slate-900/75 px-2 py-0.5 text-[10px] font-medium text-amber-300 backdrop-blur-sm">
            Sample
          </span>
        )}
      </button>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex items-center justify-between gap-2 text-xs np-text-secondary">
          <span className="truncate font-semibold text-indigo-700 dark:text-indigo-300">
            {article.source || 'Unknown Source'}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <time dateTime={article.publishedAt}>
              {formatRelativeTime(article.publishedAt)}
            </time>
          </span>
        </div>

        <h3 className="mb-2 line-clamp-2 text-base font-bold leading-snug tracking-tight">
          <button
            type="button"
            onClick={() => onOpenArticle(article)}
            className="text-left transition hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            {article.title}
          </button>
        </h3>

        {/* Inline AI Summary OR Original Description */}
        {isSummarizing ? (
          <div
            role="status"
            className="mb-4 flex flex-1 flex-col justify-center gap-2 rounded-xl border p-3"
            style={{
              backgroundColor: 'var(--np-ai-soft)',
              borderColor: 'var(--np-ai-border)',
            }}
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-700 dark:text-violet-300">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>AI is summarizing...</span>
            </div>
            <div className="space-y-1.5">
              <div className="h-3 w-full rounded np-skeleton" />
              <div className="h-3 w-5/6 rounded np-skeleton" />
              <div className="h-3 w-4/5 rounded np-skeleton" />
            </div>
          </div>
        ) : isSummaryExpanded ? (
          <div
            className="mb-4 flex-1 rounded-xl border p-3"
            style={{
              backgroundColor: 'var(--np-ai-soft)',
              borderColor: 'var(--np-ai-border)',
            }}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-700 dark:text-violet-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Simulated AI Summary
              </span>
              <button
                type="button"
                onClick={() => collapseSummary(articleId)}
                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-violet-700 hover:underline dark:text-violet-300"
              >
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                Collapse
              </button>
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed">
              {summaryData.bullets.slice(0, 3).map((bullet, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-600 dark:bg-violet-400" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mb-4 line-clamp-3 flex-1 text-sm leading-relaxed np-text-secondary">
            {article.description || 'Open this article to inspect the available briefing.'}
          </p>
        )}

        {/* Card Action Footer */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t pt-3 np-border">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSummarizeClick}
              disabled={isSummarizing}
              aria-expanded={isSummaryExpanded}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                isSummaryExpanded
                  ? 'border-violet-500/40 bg-violet-600 text-white hover:bg-violet-700'
                  : 'border-violet-500/30 bg-violet-500/10 text-violet-700 hover:bg-violet-500/20 dark:text-violet-300'
              } disabled:opacity-60`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isSummarizing
                  ? 'Summarizing...'
                  : isSummaryExpanded
                  ? 'Collapse'
                  : 'Summarize'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => toggleBookmark(article)}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark article'}
              aria-pressed={isBookmarked}
              title={isBookmarked ? 'Remove bookmark' : 'Save bookmark'}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                isBookmarked
                  ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                  : 'np-border np-text-secondary hover:border-indigo-400 hover:text-indigo-600'
              }`}
            >
              <Bookmark
                className="h-4 w-4"
                fill={isBookmarked ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenArticle(article)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f2744] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Read</span>
          </button>
        </div>
      </div>
    </article>
  );
}
