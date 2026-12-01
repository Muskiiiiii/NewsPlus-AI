import { Bookmark } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { ArticleCard } from '../components/ArticleCard.jsx';
import { StatusBanner } from '../components/StatusBanner.jsx';

export function BookmarksPage({ onOpenArticle, onExploreDiscover }) {
  const { bookmarks, storageMode } = useApp();

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 rounded-2xl border p-5 np-surface">
        <div>
          <h1 className="text-lg font-extrabold tracking-tight">Saved Bookmarks</h1>
          <p className="mt-1 text-sm np-text-secondary">
            {bookmarks.length} saved {bookmarks.length === 1 ? 'article' : 'articles'} for your
            anonymous session.
          </p>
        </div>
      </div>

      <StatusBanner isDemoNews={false} storageMode={storageMode} />

      {bookmarks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border np-border np-surface px-6 py-16 text-center">
          <Bookmark className="mb-3 h-10 w-10 text-indigo-500/70" aria-hidden="true" />
          <h2 className="text-base font-bold">No bookmarks yet</h2>
          <p className="mt-1 max-w-md text-sm np-text-secondary">
            Save articles from the feed or reading modal to access them quickly here.
          </p>
          <button
            type="button"
            onClick={onExploreDiscover}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            Browse Discover Feed
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {bookmarks.map((article) => (
            <ArticleCard
              key={article.articleId || article.id}
              article={article}
              onOpenArticle={onOpenArticle}
            />
          ))}
        </div>
      )}
    </div>
  );
}
