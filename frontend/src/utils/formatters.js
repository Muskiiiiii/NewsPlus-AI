export function formatRelativeTime(isoDate) {
  if (!isoDate) return 'Recently';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Recently';

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Just now';

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatFullDate(isoDate) {
  if (!isoDate) return 'Publication date unavailable';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Publication date unavailable';
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export const CATEGORY_META = {
  all: { label: 'All News', badgeClass: 'bg-slate-500/10 text-slate-600 dark:text-slate-300' },
  tech: { label: 'Tech', badgeClass: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300' },
  finance: { label: 'Finance', badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300' },
  global: { label: 'Global', badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300' },
  sports: { label: 'Sports', badgeClass: 'bg-amber-500/14 text-amber-700 dark:text-amber-300' },
};

export function getCategoryLabel(category) {
  const key = String(category || 'global').toLowerCase();
  return CATEGORY_META[key]?.label || 'Global';
}

// Self-contained SVG fallback thumbnail so missing/blocked images never show broken icons
export const FALLBACK_ARTICLE_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0f2744"/>
          <stop offset="55%" stop-color="#312e81"/>
          <stop offset="100%" stop-color="#4c1d95"/>
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#g)"/>
      <circle cx="670" cy="95" r="95" fill="rgba(255,255,255,0.06)"/>
      <circle cx="140" cy="370" r="130" fill="rgba(255,255,255,0.05)"/>
      <text x="50%" y="48%" text-anchor="middle" fill="#e0e7ff" font-family="system-ui, sans-serif" font-size="28" font-weight="700">NewsPulse AI</text>
      <text x="50%" y="56%" text-anchor="middle" fill="#a5b4fc" font-family="system-ui, sans-serif" font-size="16">Editorial Briefing</text>
    </svg>`
  );
