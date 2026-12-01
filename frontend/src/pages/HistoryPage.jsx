import { BookOpen, Clock, History, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { StatusBanner } from '../components/StatusBanner.jsx';
import {
  FALLBACK_ARTICLE_IMAGE,
  formatRelativeTime,
  getCategoryLabel,
} from '../utils/formatters.js';

export function HistoryPage({ onOpenArticle, onExploreDiscover }) {
  const { history, removeHistoryItem, clearAllHistory, storageMode } = useApp();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-5 np-surface">
        <div>
          <h1 className="text-lg font-extrabold tracking-tight">Reading History</h1>
          <p className="mt-1 text-sm np-text-secondary">
            Sorted by most recently read ({history.length}{' '}
            {history.length === 1 ? 'entry' : 'entries'}).
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={clearAllHistory}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-600 hover:text-white dark:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      <StatusBanner isDemoNews={false} storageMode={storageMode} />

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border np-border np-surface px-6 py-16 text-center">
          <History className="mb-3 h-10 w-10 text-indigo-500/70" aria-hidden="true" />
          <h2 className="text-base font-bold">Your reading history is empty</h2>
          <p className="mt-1 max-w-md text-sm np-text-secondary">
            Articles you open in distraction-free reading mode will appear here automatically.
          </p>
          <button
            type="button"
            onClick={onExploreDiscover}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            Start Reading
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((item) => {
            const id = item.articleId || item.id;
            return (
              <div
                key={id}
                className="flex flex-col gap-3 rounded-2xl border np-surface p-3.5 shadow-xs transition hover:border-indigo-400/50 sm:flex-row sm:items-center"
              >
                <img
                  src={item.imageUrl || FALLBACK_ARTICLE_IMAGE}
                  alt={item.title}
                  onError={(e) => {
                    if (e.currentTarget.src !== FALLBACK_ARTICLE_IMAGE) {
                      e.currentTarget.src = FALLBACK_ARTICLE_IMAGE;
                    }
                  }}
                  className="h-24 w-full shrink-0 rounded-xl object-cover sm:h-20 sm:w-36"
                />

                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-xs np-text-secondary">
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {getCategoryLabel(item.category)}
                    </span>
                    <span>•</span>
                    <span>{item.source}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      Read {formatRelativeTime(item.readAt)}
                    </span>
                  </div>
                  <h3 className="line-clamp-2 text-sm font-bold leading-snug">
                    {item.title}
                  </h3>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(item)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f2744] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 dark:bg-indigo-600"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeHistoryItem(id)}
                    aria-label={`Remove ${item.title} from history`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border np-border np-text-secondary transition hover:border-rose-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
