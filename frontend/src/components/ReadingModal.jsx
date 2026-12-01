import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Calendar,
  ExternalLink,
  History,
  Loader2,
  MessageSquare,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import {
  FALLBACK_ARTICLE_IMAGE,
  formatFullDate,
  getCategoryLabel,
} from '../utils/formatters.js';
import { AskAIChat } from './AskAIChat.jsx';

export function ReadingModal({ article, onClose }) {
  const dialogRef = useRef(null);
  const chatSectionRef = useRef(null);

  const {
    bookmarkedIds,
    toggleBookmark,
    recordReading,
    summaries,
    summarizingIds,
    summarizeArticle,
  } = useApp();

  const [imgSrc, setImgSrc] = useState(FALLBACK_ARTICLE_IMAGE);
  const [conversations, setConversations] = useState({});

  const articleId = article ? article.id || article.articleId : null;
  const isBookmarked = articleId ? bookmarkedIds.has(articleId) : false;
  const summaryData = articleId ? summaries[articleId] : null;
  const isSummarizing = articleId ? Boolean(summarizingIds[articleId]) : false;

  useEffect(() => {
    if (article) {
      setImgSrc(article.imageUrl || FALLBACK_ARTICLE_IMAGE);
    }
  }, [article]);

  // Open native modal dialog via showModal() & attach closedby fallback for Safari
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (article) {
      if (!dialog.open) {
        dialog.showModal();
      }
      recordReading(article, { silent: true });
    } else if (dialog.open) {
      dialog.close();
    }
  }, [article, recordReading]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      onClose();
    };

    dialog.addEventListener('close', handleClose);

    // Mandatory fallback for browsers without native closedby="any" support
    let handleBackdropClick = null;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      handleBackdropClick = (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const isInside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!isInside) {
          dialog.close();
        }
      };
      dialog.addEventListener('click', handleBackdropClick);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      if (handleBackdropClick) {
        dialog.removeEventListener('click', handleBackdropClick);
      }
    };
  }, [onClose]);

  const handleUpdateConversation = (id, nextMessages) => {
    setConversations((prev) => ({ ...prev, [id]: nextMessages }));
  };

  const scrollToChat = () => {
    chatSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const rawBody = article?.content || '';
  const hasFullBody = rawBody && rawBody.length > 140;

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="reading-modal-title"
      className="m-auto max-h-[90vh] w-[min(94vw,860px)] overflow-y-auto rounded-3xl p-0 shadow-2xl"
    >
      {article && (
        <div className="flex flex-col">
          {/* Sticky Top Bar */}
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b px-5 py-3.5 np-surface backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="rounded-full bg-indigo-500/12 px-2.5 py-1 text-indigo-700 dark:text-indigo-300">
                {getCategoryLabel(article.category)}
              </span>
              <span className="truncate np-text-secondary">{article.source}</span>
              {article.isDemo && (
                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-700 dark:text-amber-300">
                  Sample Article
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close reading modal"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border np-border np-surface-muted transition hover:bg-rose-500/10 hover:text-rose-600"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Article Content */}
          <div className="space-y-5 p-5 sm:p-7">
            <h2
              id="reading-modal-title"
              className="text-xl font-extrabold leading-tight tracking-tight sm:text-2xl"
            >
              {article.title}
            </h2>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs np-text-secondary">
              <span className="inline-flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{article.author || article.source || 'Staff Reporter'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <time dateTime={article.publishedAt}>
                  {formatFullDate(article.publishedAt)}
                </time>
              </span>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center gap-2 border-y py-3 np-border">
              <button
                type="button"
                onClick={() => toggleBookmark(article)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  isBookmarked
                    ? 'border-indigo-500/40 bg-indigo-600 text-white'
                    : 'np-border np-surface-muted hover:border-indigo-400'
                }`}
              >
                <Bookmark
                  className="h-3.5 w-3.5"
                  fill={isBookmarked ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
                <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
              </button>

              <button
                type="button"
                onClick={() => recordReading(article, { silent: false })}
                className="inline-flex items-center gap-1.5 rounded-xl border np-border np-surface-muted px-3 py-1.5 text-xs font-semibold transition hover:border-indigo-400"
              >
                <History className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add to History</span>
              </button>

              <button
                type="button"
                onClick={() => summarizeArticle(article)}
                disabled={isSummarizing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/12 px-3 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-500/20 disabled:opacity-60 dark:text-violet-300"
              >
                {isSummarizing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isSummarizing ? 'AI is summarizing...' : 'Summarize'}</span>
              </button>

              <button
                type="button"
                onClick={scrollToChat}
                className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-violet-700"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ask AI</span>
              </button>

              {article.url && (
                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-[#0f2744] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 dark:bg-indigo-600"
                >
                  <span>Read Original Article</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>

            {/* Hero Image */}
            <div className="overflow-hidden rounded-2xl border np-border">
              <img
                src={imgSrc}
                alt={article.title}
                onError={() => {
                  if (imgSrc !== FALLBACK_ARTICLE_IMAGE) {
                    setImgSrc(FALLBACK_ARTICLE_IMAGE);
                  }
                }}
                className="aspect-video w-full object-cover"
              />
            </div>

            {/* Optional Modal AI Summary Box */}
            {summaryData && (
              <div
                className="rounded-2xl border p-4"
                style={{
                  backgroundColor: 'var(--np-ai-soft)',
                  borderColor: 'var(--np-ai-border)',
                }}
              >
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-violet-700 dark:text-violet-300">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Simulated AI 3-Point Summary</span>
                </div>
                <ul className="space-y-1.5 text-sm leading-relaxed">
                  {summaryData.bullets.slice(0, 3).map((b, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-600 dark:bg-violet-400" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Available Article Text */}
            <div className="space-y-4 text-[15px] leading-7">
              {article.description && (
                <p className="font-medium text-[var(--np-text)]">{article.description}</p>
              )}
              {rawBody ? (
                <p className="np-text-secondary">{rawBody}</p>
              ) : null}

              {!hasFullBody && (
                <div className="rounded-xl border np-border np-surface-muted p-3.5 text-xs np-text-secondary">
                  Note: The upstream news feed only provided an excerpt for this story. Click{' '}
                  <strong>Read Original Article</strong> above to read the complete publisher page.
                </div>
              )}
            </div>

            {/* Feature 1: Ask AI Contextual Chat */}
            <div ref={chatSectionRef} className="pt-2">
              <AskAIChat
                article={article}
                conversations={conversations}
                onUpdateConversation={handleUpdateConversation}
              />
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
