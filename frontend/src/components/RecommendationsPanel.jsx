import { Bookmark, ChevronRight, History, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatRelativeTime, getCategoryLabel } from '../utils/formatters.js';

export function RecommendationsPanel({ onOpenArticle, onNavigate }) {
  const {
    recommendations,
    recSummaryReason,
    recLoading,
    bookmarks,
    history,
  } = useApp();

  // Compute user's top engaged category for activity overview
  const categoryCounts = history.reduce((acc, item) => {
    const cat = item.category || 'global';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});
  const topCategoryEntry = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0];

  return (
    <aside className="hidden w-80 shrink-0 xl:block">
      <div className="sticky top-20 space-y-5">
        {/* Reading Activity Overview */}
        <section className="rounded-2xl border p-4 np-surface shadow-xs">
          <h2 className="mb-3 text-sm font-bold tracking-tight">Reading Activity</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="flex flex-col rounded-xl border np-border np-surface-muted p-3 text-left transition hover:border-indigo-400"
            >
              <span className="flex items-center gap-1.5 text-xs np-text-secondary">
                <History className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                Articles Read
              </span>
              <span className="mt-1 text-xl font-extrabold">{history.length}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('bookmarks')}
              className="flex flex-col rounded-xl border np-border np-surface-muted p-3 text-left transition hover:border-indigo-400"
            >
              <span className="flex items-center gap-1.5 text-xs np-text-secondary">
                <Bookmark className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" />
                Bookmarks
              </span>
              <span className="mt-1 text-xl font-extrabold">{bookmarks.length}</span>
            </button>
          </div>
          {topCategoryEntry && (
            <p className="mt-3 text-xs np-text-secondary">
              Top interest:{' '}
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                {getCategoryLabel(topCategoryEntry[0])}
              </span>{' '}
              ({topCategoryEntry[1]} read)
            </p>
          )}
        </section>

        {/* Personalized Recommendations Widget */}
        <section className="rounded-2xl border p-4 np-surface shadow-xs">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-600 dark:text-violet-400" aria-hidden="true" />
              <h2 className="text-sm font-bold tracking-tight">For You</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('for-you')}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              See all
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {recSummaryReason && (
            <p className="mb-3 rounded-xl px-2.5 py-2 text-xs leading-relaxed text-violet-800 dark:text-violet-200" style={{ backgroundColor: 'var(--np-ai-soft)' }}>
              {recSummaryReason}
            </p>
          )}

          {recLoading && recommendations.length === 0 ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-xl np-skeleton" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {recommendations.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenArticle(item)}
                  className="block w-full rounded-xl border np-border p-3 text-left transition hover:border-violet-400/60 hover:bg-violet-500/5"
                >
                  <div className="mb-1 flex items-center justify-between gap-2 text-[11px] np-text-secondary">
                    <span className="font-semibold text-violet-600 dark:text-violet-400">
                      {getCategoryLabel(item.category)}
                    </span>
                    <span>{formatRelativeTime(item.publishedAt)}</span>
                  </div>
                  <h3 className="line-clamp-2 text-xs font-bold leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-1 truncate text-[11px] np-text-secondary">
                    {item.recommendationReason}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
}
