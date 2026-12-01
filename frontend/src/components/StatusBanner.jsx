import { AlertTriangle, Database, Info } from 'lucide-react';

export function StatusBanner({ isDemoNews, demoNotice, storageMode }) {
  if (!isDemoNews && storageMode === 'mongodb') return null;

  return (
    <div className="space-y-2">
      {isDemoNews && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <span className="font-semibold">Demo News Mode:</span>{' '}
            {demoNotice ||
              'Displaying curated sample editorial articles rather than verified live news. Add NEWS_API_KEY in backend/.env for live headlines.'}
          </div>
        </div>
      )}

      {storageMode !== 'mongodb' && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-orange-500/30 bg-orange-500/10 px-3.5 py-2.5 text-xs text-orange-800 dark:text-orange-200"
        >
          <Database className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <span className="font-semibold">Temporary In-Memory Storage:</span> MongoDB is not
            currently connected. Bookmarks and reading history work for this session only and are{' '}
            <strong>not permanently persisted</strong> across server restarts.
          </div>
        </div>
      )}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 sm:flex-row sm:items-center dark:text-rose-200"
    >
      <div className="flex items-center gap-2.5">
        <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700"
        >
          Try Again
        </button>
      )}
    </div>
  );
}
