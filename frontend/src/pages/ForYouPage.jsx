import { RefreshCw, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { ArticleCard } from '../components/ArticleCard.jsx';
import { ArticleSkeletonGrid } from '../components/ArticleSkeleton.jsx';

export function ForYouPage({ onOpenArticle }) {
  const {
    recommendations,
    recSummaryReason,
    recLoading,
    refreshRecommendations,
  } = useApp();

  return (
    <div className="space-y-5">
      <div
        className="flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center"
        style={{
          backgroundColor: 'var(--np-ai-soft)',
          borderColor: 'var(--np-ai-border)',
        }}
      >
        <div>
          <div className="flex items-center gap-2 text-violet-700 dark:text-violet-300">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
            <h1 className="text-lg font-extrabold tracking-tight">Smart Recommendations — For You</h1>
          </div>
          <p className="mt-1 text-sm np-text-secondary">
            {recSummaryReason ||
              'Personalized based on your reading history and bookmarked categories.'}
          </p>
        </div>

        <button
          type="button"
          onClick={refreshRecommendations}
          disabled={recLoading}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${recLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh Picks</span>
        </button>
      </div>

      {recLoading && recommendations.length === 0 ? (
        <ArticleSkeletonGrid count={6} />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {recommendations.map((article) => (
            <div key={article.id} className="flex flex-col gap-1.5">
              <span className="px-1 text-[11px] font-medium text-violet-700 dark:text-violet-300">
                {article.recommendationReason}
              </span>
              <ArticleCard article={article} onOpenArticle={onOpenArticle} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
