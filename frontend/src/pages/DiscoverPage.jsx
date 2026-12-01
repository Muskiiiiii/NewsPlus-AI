import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, SearchX } from 'lucide-react';
import { fetchNews } from '../services/api.js';
import { CategoryTabs } from '../components/CategoryTabs.jsx';
import { ArticleCard } from '../components/ArticleCard.jsx';
import { ArticleSkeletonGrid } from '../components/ArticleSkeleton.jsx';
import { ErrorBanner, StatusBanner } from '../components/StatusBanner.jsx';
import { useApp } from '../context/AppContext.jsx';

export function DiscoverPage({
  activeCategory,
  onSelectCategory,
  debouncedSearch,
  onOpenArticle,
  onFeedMetaChange,
}) {
  const { storageMode } = useApp();

  const [articles, setArticles] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [meta, setMeta] = useState({ isDemoData: false, notice: null });

  const sentinelRef = useRef(null);
  const inFlightRef = useRef(false);
  const requestIdRef = useRef(0);

  const loadPage = useCallback(
    async ({ targetPage, reset }) => {
      if (inFlightRef.current && !reset) return;

      const currentReqId = ++requestIdRef.current;
      inFlightRef.current = true;

      if (reset) {
        setInitialLoading(true);
        setError(null);
      } else {
        setLoadingMore(true);
      }

      try {
        const res = await fetchNews({
          category: activeCategory,
          page: targetPage,
          limit: 9,
          search: debouncedSearch,
        });

        // Ignore stale responses from earlier category/search switches
        if (currentReqId !== requestIdRef.current) return;

        const incoming = res.articles || [];
        setArticles((prev) => {
          if (reset) return incoming;
          const seen = new Set(prev.map((a) => a.id));
          const merged = [...prev];
          for (const item of incoming) {
            if (!seen.has(item.id)) {
              seen.add(item.id);
              merged.push(item);
            }
          }
          return merged;
        });

        setPage(targetPage);
        setHasMore(Boolean(res.pagination?.hasMore));

        const nextMeta = res.meta || { isDemoData: false, notice: null };
        setMeta(nextMeta);
        onFeedMetaChange?.(nextMeta);
      } catch (err) {
        if (currentReqId !== requestIdRef.current) return;
        setError(
          err.response?.data?.error ||
            'Unable to fetch articles from the server. Please verify the backend is running.'
        );
      } finally {
        if (currentReqId === requestIdRef.current) {
          inFlightRef.current = false;
          setInitialLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [activeCategory, debouncedSearch, onFeedMetaChange]
  );

  // Reset and fetch page 1 when category or debounced search changes
  useEffect(() => {
    setArticles([]);
    setPage(1);
    setHasMore(true);
    loadPage({ targetPage: 1, reset: true });
  }, [activeCategory, debouncedSearch, loadPage]);

  // Infinite scroll using IntersectionObserver
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || initialLoading || loadingMore || error) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !inFlightRef.current && hasMore) {
          loadPage({ targetPage: page + 1, reset: false });
        }
      },
      { rootMargin: '220px 0px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, initialLoading, loadingMore, error, page, loadPage]);

  return (
    <div className="space-y-4">
      <CategoryTabs
        activeCategory={activeCategory}
        onSelectCategory={onSelectCategory}
      />

      <StatusBanner
        isDemoNews={Boolean(meta.isDemoData)}
        demoNotice={meta.notice}
        storageMode={storageMode}
      />

      {debouncedSearch && (
        <div className="flex items-center justify-between text-xs np-text-secondary">
          <span>
            Showing results for{' '}
            <strong className="text-[var(--np-text)]">&ldquo;{debouncedSearch}&rdquo;</strong>
          </span>
          {!initialLoading && <span>{articles.length} loaded</span>}
        </div>
      )}

      {error && (
        <ErrorBanner
          message={error}
          onRetry={() => loadPage({ targetPage: articles.length ? page + 1 : 1, reset: articles.length === 0 })}
        />
      )}

      {initialLoading ? (
        <ArticleSkeletonGrid count={6} />
      ) : articles.length === 0 && !error ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border np-border np-surface px-6 py-16 text-center">
          <SearchX className="mb-3 h-10 w-10 np-text-secondary" aria-hidden="true" />
          <h3 className="text-base font-bold">No matching articles found</h3>
          <p className="mt-1 max-w-md text-sm np-text-secondary">
            Try clearing your search filter or switching to another category to explore more stories.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {articles.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                onOpenArticle={onOpenArticle}
              />
            ))}
          </div>

          {/* Infinite Scroll Sentinel */}
          <div ref={sentinelRef} className="py-4 text-center">
            {loadingMore && (
              <div className="inline-flex items-center gap-2 rounded-full border np-border np-surface px-4 py-2 text-xs font-medium np-text-secondary">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" aria-hidden="true" />
                <span>Loading more stories...</span>
              </div>
            )}

            {!hasMore && articles.length > 0 && !loadingMore && (
              <div className="inline-flex items-center gap-2 rounded-full border np-border np-surface-muted px-4 py-2 text-xs font-medium np-text-secondary">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>You&apos;ve reached the end of this feed.</span>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
