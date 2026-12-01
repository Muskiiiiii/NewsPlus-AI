# NewsPulse AI — Viva & Technical Walkthrough

## 1. End-to-End Application Workflow
1. On load, the React frontend generates (or retrieves) a persistent anonymous UUID v4 from `localStorage` and attaches it to every API request via the `x-user-id` Axios header.
2. `DiscoverPage` requests `GET /api/news?category=all&page=1&limit=9`. The backend checks its 5-minute in-memory feed cache, attempts to fetch from NewsAPI/GNews if `NEWS_API_KEY` is present, normalizes fields into a unified schema with deterministic SHA-256 IDs, or falls back transparently to 44 realistic sample articles.
3. As the user scrolls near the bottom, an `IntersectionObserver` triggers `page + 1` requests while `inFlightRef` prevents duplicate concurrent calls and a `Set` of seen IDs prevents duplicate cards.
4. Clicking **Summarize** sends `POST /api/ai/summarize`, displays an animated `"AI is summarizing..."` state, waits 650–950ms on cache miss, runs extractive TF + title-overlap + Jaccard redundancy filtering on the backend, and expands 3 bullet points inline inside the card.
5. Clicking an article opens a native `<dialog>` modal (`showModal()`, `closedby="any"` + click fallback), automatically records reading history via `POST /api/history`, and enables **Ask AI** contextual Q&A (`POST /api/ai/chat`).
6. Bookmarking or reading articles triggers `GET /api/recommendations` to recompute the **For You** feed dynamically.

---

## 2. Key Architectural Decisions
- **Modular Monolith Separation**: Kept `frontend/` and `backend/` cleanly separated with a single root `concurrently` runner (`npm run dev`), avoiding microservice overhead within a 60-minute assessment window.
- **Deterministic Article IDs**: Used `sha256(canonicalUrl || title::source).slice(0, 16)` prefixed with `np-` so articles remain deduplicated across pages, caches, bookmarks, and history without relying on external IDs.
- **Graceful Dual Fallbacks**:
  - News provider falls back to 44 sample articles with an explicit UI `Demo News Mode` banner.
  - MongoDB connection uses a 3.5-second `serverSelectionTimeoutMS` and falls back to an explicitly labeled `Temporary In-Memory Storage` mode when `mongod` is offline, so evaluators can run the app zero-config.
- **Native Top-Layer Modal + Modern Theme**: Used `<dialog closedby="any">` with `overscroll-behavior: contain` and `<meta name="color-scheme">` + CSS `light-dark()` to avoid body scroll-locking bugs and FOUC.

---

## 3. Database Schemas (Mongoose)

### `Bookmark` (`backend/models/Bookmark.js`)
- `userId` (String, required, indexed)
- `articleId` (String, required)
- `title`, `description`, `content`, `imageUrl`, `source`, `author`, `category`, `publishedAt`, `url`, `isDemo`
- `timestamps: true` (`createdAt`, `updatedAt`)
- **Compound Unique Index**: `{ userId: 1, articleId: 1 }` prevents duplicate bookmarks per user.

### `History` (`backend/models/History.js`)
- Same article snapshot fields + `readAt` (Date, default `Date.now`, indexed)
- **Compound Unique Index**: `{ userId: 1, articleId: 1 }` paired with `findOneAndUpdate(..., { upsert: true })` updates `readAt` on re-reads instead of inserting duplicate records.

---

## 4. Likely Interview / Viva Questions & Answers

1. **Why not call NewsAPI directly from React?**  
   Calling NewsAPI from the browser would expose the secret `NEWS_API_KEY` in client bundles and network logs, and NewsAPI's free tier blocks non-localhost browser origins via CORS. Proxying through Express keeps secrets server-side, enables caching, and guarantees a unified schema.

2. **How does the simulated AI summarizer avoid returning 3 nearly identical sentences?**  
   After ranking sentences by term frequency, title keyword overlap, and lead position, it computes **Jaccard similarity** between each candidate's token set and already-selected sentences, skipping any sentence with similarity `> 0.55`.

3. **How do you prevent the AI chatbot from hallucinating?**  
   The chatbot runs strictly against sentences split from the article's `description` and `content`. If no sentence shares meaningful non-stopword tokens with the user's question (and it isn't a metadata or overview intent), it returns an explicit insufficient-information message.

4. **How does the recommendation engine balance bookmarks vs. reading history?**  
   Each history read adds `1.0` point (`+0.5` for the 5 most recent reads), whereas each bookmark adds `3.0` points, signaling stronger explicit interest. Candidate articles are then ranked by `(categoryScore * 10) + recencyScore + unreadBonus`, excluding already-read IDs when unread candidates are available.

5. **How did you prevent race conditions during fast category switching or infinite scrolling?**  
   `DiscoverPage` uses an incrementing `requestIdRef` counter to discard stale responses from earlier switches, and an `inFlightRef` lock alongside `IntersectionObserver` to block overlapping page-load requests.

6. **Why use an anonymous UUID in `localStorage`, and what are its limits?**  
   It provides zero-friction user-scoped persistence for an MVP without login walls. Its limitation is that clearing browser storage or switching browsers creates a new UUID, and anyone possessing a UUID header could read that anonymous profile—so production requires proper JWT/OAuth authentication.
