import { Bookmark, Compass, History, Sparkles, X } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'for-you', label: 'For You', icon: Sparkles },
  { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
  { id: 'history', label: 'Reading History', icon: History },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  bookmarkCount,
  historyCount,
  mobileOpen,
  onCloseMobile,
}) {
  const renderNavList = (isMobile = false) => (
    <nav aria-label="Main navigation" className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        const badge =
          item.id === 'bookmarks'
            ? bookmarkCount
            : item.id === 'history'
            ? historyCount
            : null;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onSelectTab(item.id);
              if (isMobile) onCloseMobile();
            }}
            aria-current={isActive ? 'page' : undefined}
            className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
              isActive
                ? item.id === 'for-you'
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'bg-indigo-600 text-white shadow-sm'
                : 'np-text-secondary hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-300'
            }`}
          >
            <span className="flex items-center gap-3">
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </span>
            {badge !== null && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-500/15 np-text-secondary'
                }`}
              >
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-56 shrink-0 lg:block">
        <div className="sticky top-20 space-y-5">
          <div className="rounded-2xl border p-3 np-surface shadow-xs">
            <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider uppercase np-text-secondary">
              Navigation
            </p>
            {renderNavList(false)}
          </div>

          <div className="rounded-2xl border p-4 np-surface shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-600 dark:text-violet-400">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Simulated AI Engine</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed np-text-secondary">
              Summaries, Q&amp;A, and rankings run locally on the backend using extractive NLP and
              preference scoring—no external paid LLM required.
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom / Drawer Navigation */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r p-4 np-surface shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-base font-bold">NewsPulse AI</span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 hover:bg-slate-500/15"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {renderNavList(true)}
          </div>
        </div>
      )}
    </>
  );
}
