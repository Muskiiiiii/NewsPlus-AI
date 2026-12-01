export function ArticleSkeletonCard() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border np-surface shadow-xs">
      <div className="aspect-video w-full np-skeleton" />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="h-5 w-16 rounded-full np-skeleton" />
          <div className="h-4 w-20 rounded-md np-skeleton" />
        </div>
        <div className="space-y-2">
          <div className="h-5 w-full rounded-md np-skeleton" />
          <div className="h-5 w-4/5 rounded-md np-skeleton" />
        </div>
        <div className="space-y-1.5">
          <div className="h-3.5 w-full rounded-md np-skeleton" />
          <div className="h-3.5 w-5/6 rounded-md np-skeleton" />
        </div>
        <div className="mt-auto flex items-center justify-between border-t pt-3 np-border">
          <div className="h-8 w-24 rounded-lg np-skeleton" />
          <div className="h-8 w-20 rounded-lg np-skeleton" />
        </div>
      </div>
    </div>
  );
}

export function ArticleSkeletonGrid({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <ArticleSkeletonCard key={idx} />
      ))}
    </div>
  );
}
