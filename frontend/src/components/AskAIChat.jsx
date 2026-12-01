import { useState } from 'react';
import { Bot, Loader2, Send, Sparkles, User } from 'lucide-react';
import { askArticleAiApi } from '../services/api.js';

const SUGGESTED_CHIPS = [
  'What is this article about?',
  'Why is this important?',
  'What are the key takeaways?',
  'Explain this in simple terms.',
];

export function AskAIChat({ article, conversations, onUpdateConversation }) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const articleId = article.id || article.articleId;
  const messages = conversations[articleId] || [];

  const sendQuestion = async (questionText) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    onUpdateConversation(articleId, nextMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await askArticleAiApi(article, trimmed);
      const aiMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: res.answer,
        insufficientInformation: res.insufficientInformation,
      };
      onUpdateConversation(articleId, [...nextMessages, aiMsg]);
    } catch (err) {
      const errorMsg = {
        id: `e-${Date.now()}`,
        role: 'assistant',
        text:
          err.response?.data?.error ||
          'Unable to process your question right now. Please try again.',
        isError: true,
      };
      onUpdateConversation(articleId, [...nextMessages, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <section
      aria-label="Ask AI about this article"
      className="rounded-2xl border p-4"
      style={{
        backgroundColor: 'var(--np-ai-soft)',
        borderColor: 'var(--np-ai-border)',
      }}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600 text-white">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-violet-900 dark:text-violet-200">
              Ask AI — Article Assistant
            </h4>
            <p className="text-[11px] np-text-secondary">
              Simulated Q&amp;A grounded strictly in the available article text
            </p>
          </div>
        </div>
      </div>

      {/* Suggested Question Chips */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {SUGGESTED_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={loading}
            onClick={() => sendQuestion(chip)}
            className="rounded-full border border-violet-500/30 bg-white/80 px-3 py-1 text-xs font-medium text-violet-800 transition hover:bg-violet-600 hover:text-white disabled:opacity-50 dark:bg-slate-900/70 dark:text-violet-200 dark:hover:bg-violet-600"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Message Thread */}
      {messages.length > 0 && (
        <div className="mb-3 max-h-64 space-y-2.5 overflow-y-auto rounded-xl border np-border np-surface p-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${
                msg.role === 'user' ? 'flex-row-reverse text-right' : ''
              }`}
            >
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-violet-600/15 text-violet-700 dark:text-violet-300'
                }`}
              >
                {msg.role === 'user' ? (
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </div>
              <div
                className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : msg.isError
                    ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
                    : 'np-surface-muted text-[var(--np-text)]'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-violet-700 dark:text-violet-300">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Searching article context...</span>
            </div>
          )}
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question grounded in this article..."
          aria-label="Ask a question about this article"
          disabled={loading}
          className="flex-1 rounded-xl border np-border np-surface px-3.5 py-2 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send question"
          className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Ask</span>
        </button>
      </form>
    </section>
  );
}
