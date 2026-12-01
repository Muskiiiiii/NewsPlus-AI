const CATEGORIES = [
  { id: 'all', label: 'All News' },
  { id: 'tech', label: 'Tech' },
  { id: 'finance', label: 'Finance' },
  { id: 'global', label: 'Global' },
  { id: 'sports', label: 'Sports' },
];

export function CategoryTabs({ activeCategory, onSelectCategory }) {
  return (
    <div
      className="sticky top-[61px] z-20 -mx-1 border-b px-1 py-2.5 np-surface backdrop-blur-md"
      role="tablist"
      aria-label="News categories"
    >
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
        {CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectCategory(cat.id)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-[#0f2744] text-white shadow-xs dark:bg-indigo-600'
                  : 'border np-border np-surface-muted np-text-secondary hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
