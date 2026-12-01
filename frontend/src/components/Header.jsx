import { Menu, Moon, Newspaper, Search, Sun, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';

export function Header({
  searchQuery,
  onSearchChange,
  onClearSearch,
  onOpenMobileMenu,
  isDemoNews,
  storageMode,
}) {
  const { toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 border-b np-surface backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Left: Brand & Mobile Nav Trigger */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border np-border hover:bg-indigo-500/10 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0f2744] via-indigo-700 to-violet-600 text-white shadow-sm">
              <Newspaper className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight sm:text-lg">
                  NewsPulse <span className="text-indigo-600 dark:text-indigo-400">AI</span>
                </span>
              </div>
              <p className="hidden text-xs np-text-secondary sm:block">
                Stay informed. Read smarter.
              </p>
            </div>
          </div>
        </div>

        {/* Center: Debounced Search */}
        <div className="relative max-w-md flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 np-text-secondary"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search headlines, topics, sources..."
            aria-label="Search news articles"
            className="w-full rounded-xl border np-border np-surface-muted py-2 pr-9 pl-9 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={onClearSearch}
              aria-label="Clear search query"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 np-text-secondary hover:bg-slate-500/15"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Right: Mode Badges & Light/Dark Toggle */}
        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-1.5 xl:flex">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${
                isDemoNews
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              }`}
              title={isDemoNews ? 'Displaying sample demo articles' : 'Connected to live news provider'}
            >
              {isDemoNews ? 'Demo Feed' : 'Live Feed'}
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${
                storageMode === 'mongodb'
                  ? 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              }`}
              title={
                storageMode === 'mongodb'
                  ? 'Bookmarks and history persisted in MongoDB'
                  : 'MongoDB unavailable: using temporary in-memory demo storage'
              }
            >
              {storageMode === 'mongodb' ? 'MongoDB Sync' : 'Temp Memory'}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            title="Switch light or dark theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border np-border np-surface-muted transition hover:border-indigo-500/50 hover:bg-indigo-500/10"
          >
            <span className="theme-icon-sun items-center justify-center">
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span className="sr-only">Switch to light theme</span>
            </span>
            <span className="theme-icon-moon items-center justify-center">
              <Moon className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              <span className="sr-only">Switch to dark theme</span>
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
