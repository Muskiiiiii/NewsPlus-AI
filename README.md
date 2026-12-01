# NewsPulse AI

> **Stay informed. Read smarter.**  
> A full-stack editorial news aggregator powered by React, Tailwind CSS, Express.js, MongoDB, and a simulated server-side NLP AI engine.

---

## 1. Problem Statement

Modern readers face information overload across fragmented news outlets, clickbait headlines, and paywalled or truncated feeds. Reading full articles across dozens of tabs is time-consuming, while generic feeds fail to adapt to individual reading habits. **NewsPulse AI** solves this by unifying multi-category news into a clean editorial dashboard with distraction-free reading, persistent bookmarks and history, inline 3-bullet extractive AI summaries, grounded article Q&A, and personalized recommendations.

---

## 2. Key Features

- **Unified News Aggregation Pipeline**: Fetches live headlines via NewsAPI or GNews, normalizes payloads, generates deterministic SHA-256 article IDs, caches responses in memory (5-minute TTL), and falls back gracefully to **44 curated sample articles** across Tech, Finance, Global, and Sports when no API key is configured or rate limits occur.
- **Infinite Scroll News Feed**: Initially loads 9 articles and automatically fetches subsequent pages via `IntersectionObserver` with duplicate-request and duplicate-article guards, skeleton loaders, empty/error states, and end-of-feed indicators.
- **Sticky Category Navigation & Debounced Search**: Sticky horizontal tabs (`All News`, `Tech`, `Finance`, `Global`, `Sports`) paired with 350ms debounced server-side search.
- **Distraction-Free Reading Mode**: Accessible native `<dialog>` modal supporting Escape key, backdrop light-dismiss, and close button. Displays available article text (without fabricating truncated bodies), external publisher link, bookmark toggle, explicit/automatic reading history tracking, and AI tools.
- **Persistent Bookmarks & Reading History**: MongoDB + Mongoose persistence scoped to an anonymous `localStorage` UUID (`x-user-id`), with duplicate prevention via compound unique indexes (`{ userId, articleId }`) and an explicit temporary in-memory demo fallback when MongoDB is unavailable.
- **Simulated AI Summarization Engine**: Backend extractive summarization algorithm with simulated 650–950ms async delay, sentence splitting, stop-word filtering, TF scoring, title-overlap & position weighting, Jaccard redundancy filtering, summary caching, and inline card expansion to **3 concise bullet points**.
- **Ask AI — Contextual Article Chat**: Modal chat assistant with 4 suggested question chips and free-form Q&A grounded strictly in the article's text, refusing out-of-scope queries rather than hallucinating.
- **Smart Personalized Recommendations ("For You")**: Backend scoring engine weighting reading history (`1x`) and bookmarks (`3x`) alongside article recency while filtering out already-read articles where possible.
- **Light / Dark Theme & Responsive UI**: System-aware color scheme with manual override toggle, Lucide icons, fallback thumbnails, and toast notifications.

---

## 3. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, Lucide React, Axios |
| **Backend** | Node.js (ESM), Express.js, `express-rate-limit`, `cors`, `dotenv` |
| **Database** | MongoDB + Mongoose ODM (with temporary in-memory demo fallback) |
| **External News** | NewsAPI (`newsapi.org`) or GNews (`gnews.io`) |
| **AI / NLP Engine** | Custom deterministic backend extractive & relevance-scoring algorithms |
| **Testing** | Node.js built-in `node --test` runner (unit + HTTP integration tests) |

---

## 4. System Architecture

```mermaid
flowchart LR
    U["Browser (React + Vite + Tailwind)"] -->|x-user-id UUID + REST| API["Express API Gateway"]
    API -->|"GET /api/news"| NS["News Aggregation Service"]
    NS -->|"API Key Present"| EXT["NewsAPI / GNews"]
    NS -->|"No Key / Rate Limit / Error"| DEMO["44 Curated Demo Articles"]
    API -->|"GET/POST/DELETE Bookmarks & History"| PS["Persistence Service"]
    PS -->|"Primary"| MONGO[("MongoDB via Mongoose")]
    PS -->|"Fallback"| MEM["Temporary In-Memory Store"]
    API -->|"POST /api/ai/summarize"| SUM["Simulated AI Summarizer"]
    API -->|"POST /api/ai/chat"| CHAT["Grounded Article Q&A"]
    API -->|"GET /api/recommendations"| REC["Preference & Recency Ranker"]
    REC --> PS
    REC --> NS
```

---

## 5. Setup & Running Instructions

### Prerequisites
- **Node.js** v18+ (tested on Node v22.17.0)
- **npm** v9+
- **MongoDB** (Local Community Server or MongoDB Atlas URI — optional for demo mode)
- **NewsAPI or GNews API Key** (optional; app runs in clearly labeled Demo Mode without it)

### 1. Install Dependencies
From the repository root (`NewsPulse-AI/`):
```bash
npm run setup
```
This installs root (`concurrently`), `backend/`, and `frontend/` dependencies.

### 2. Configure Environment Variables

Create `backend/.env` from `backend/.env.example`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/newspulse
NEWS_API_KEY=
NEWS_PROVIDER=newsapi
CLIENT_URL=http://localhost:5173
```

Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. MongoDB Setup (Local or Atlas)
- **Local MongoDB**: Ensure `mongod` is running on port `27017` and keep `MONGODB_URI=mongodb://127.0.0.1:27017/newspulse`.
- **MongoDB Atlas**: Create a free M0 cluster, whitelist your IP, create a database user, and set:
  ```env
  MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/newspulse?retryWrites=true&w=majority
  ```

### 4. NewsAPI / GNews Configuration
- **NewsAPI**: Register at [newsapi.org](https://newsapi.org/) and paste your key into `NEWS_API_KEY` with `NEWS_PROVIDER=newsapi`.
- **GNews**: Register at [gnews.io](https://gnews.io/) and paste your key into `NEWS_API_KEY` with `NEWS_PROVIDER=gnews`.
- Leave `NEWS_API_KEY=` blank to use the built-in 44-article demo dataset.

### 5. Run the Application
Start both backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) concurrently:
```bash
npm run dev
```

### 6. Run Tests & Production Build
```bash
npm test
npm run build
```

---

## 6. API Endpoint Documentation

All user-specific endpoints require a valid UUID v4 in the `x-user-id` request header.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health, MongoDB status (`mongodb` vs `memory-demo`), and news mode |
| `GET` | `/api/news?category=all&page=1&limit=9&search=` | Paginated, filtered, and searched news articles |
| `GET` | `/api/news/:id` | Fetch single article by deterministic ID |
| `GET` | `/api/bookmarks` | List user bookmarks sorted newest first |
| `POST` | `/api/bookmarks` | Save bookmark (prevents duplicates) |
| `DELETE` | `/api/bookmarks/:articleId` | Remove bookmark by article ID |
| `GET` | `/api/history` | List user reading history sorted by `readAt` descending |
| `POST` | `/api/history` | Record or update reading timestamp for an article |
| `DELETE` | `/api/history/:articleId` | Remove a single reading history item |
| `DELETE` | `/api/history` | Clear all reading history for the user |
| `POST` | `/api/ai/summarize` | Return 3 simulated extractive AI summary bullets (cached) |
| `POST` | `/api/ai/chat` | Grounded article Q&A assistant |
| `GET` | `/api/recommendations` | Personalized "For You" feed with preference explanation |

---

## 7. Algorithm Explanations

### Simulated AI Summarization Engine (`backend/services/summarizerService.js`)
1. **Simulated Inference Delay**: Applies an asynchronous 650–950ms delay on cache misses to model realistic AI request states.
2. **Cleaning & Sentence Splitting**: Strips HTML tags and NewsAPI truncation markers (`[+N chars]`), then splits prose into sentences while protecting abbreviations (`Mr.`, `U.S.`, decimals).
3. **Insufficient Content Guard**: If fewer than 2 sentences or 18 meaningful words are available, it reports the limitation instead of fabricating facts.
4. **TF + Title + Lead Scoring**: Scores each sentence by normalized non-stopword term frequency, overlap with headline keywords, and a small lead-sentence bonus.
5. **Redundancy Reduction**: Greedily selects top sentences while rejecting candidates whose Jaccard token similarity exceeds `0.55` with already-selected bullets, returning **3 distinct bullet points** in original reading order.

### Grounded Article Chatbot (`backend/services/chatService.js`)
- Handles intent patterns for suggested chips (*overview*, *importance*, *key takeaways*, *simple terms*, and *author/source metadata*).
- For arbitrary questions, tokenizes the query (excluding stop words) and ranks article sentences by keyword overlap ratio.
- If no sentence matches any query keyword, it explicitly states that the article does not contain enough information rather than inventing facts.

### Smart Personalized Recommendations (`backend/services/recommendationService.js`)
- Aggregates user category affinities from **Reading History** (`weight = 1.0`, `+0.5` recency boost for the 5 most recent reads) and **Bookmarks** (`weight = 3.0`).
- Filters out already-read articles where enough unread candidates exist.
- Ranks candidates using `categoryPreference * 10 + recencyScore + unreadBonus`, returning a human-readable explanation string (e.g., `"Recommended because you frequently engage with Tech news."`).

---

## 8. Demo Mode Limitations & Security Notes

- **Simulated AI**: Summarization and Q&A use deterministic server-side NLP algorithms rather than a live paid LLM API; both the UI and API responses label them explicitly as simulated.
- **Demo News Fallback**: When `NEWS_API_KEY` is omitted or external providers fail/rate-limit, the UI displays a clear banner indicating sample editorial articles are shown rather than live news.
- **Temporary In-Memory Storage Fallback**: If MongoDB is unreachable, bookmarks and history fall back to an in-memory `Map` and display a warning banner stating data is **not permanently persisted** across server restarts.
- **MVP Anonymous Identification**: Client identity relies on a browser-generated `localStorage` UUID (`x-user-id`) for frictionless scoping; this is an MVP mechanism and not production-grade authentication.

---

## 9. Project Folder Structure

```text
NewsPulse-AI/
├── frontend/
│   ├── src/
│   │   ├── components/       # Header, Sidebar, CategoryTabs, ArticleCard, ReadingModal, AskAIChat, etc.
│   │   ├── pages/            # DiscoverPage, ForYouPage, BookmarksPage, HistoryPage
│   │   ├── hooks/            # useDebounce
│   │   ├── context/          # AppContext, ThemeContext
│   │   ├── services/         # Axios API client + anonymous UUID interceptor
│   │   ├── utils/            # Formatters and SVG image fallback
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── .env.example
├── backend/
│   ├── config/               # Environment & MongoDB connection
│   ├── controllers/          # Express route handlers
│   ├── models/               # Mongoose Bookmark & History schemas
│   ├── routes/               # REST API route definitions
│   ├── services/             # News aggregation, persistence, summarizer, chat, recommendations
│   ├── middleware/           # Rate limiter, UUID validator, centralized error handler
│   ├── utils/                # Hashing, text cleaning, tokenization
│   ├── data/                 # 44 realistic sample articles
│   ├── tests/                # Unit and HTTP integration test suites
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── package.json
├── .gitignore
├── README.md
└── VIVA.md
```

---

## 10. Known Limitations & Future Improvements

- External free-tier news APIs (NewsAPI Developer plan) truncate article bodies to ~200 characters and restrict server-side requests in production deployments; adding an article-extraction service (e.g. Mozilla Readability) for permitted URLs would enrich summaries.
- Replacing anonymous UUID headers with JWT / OAuth authentication would allow cross-device bookmark syncing.
- Adding Redis for distributed caching and a real LLM provider toggle (behind server-side API keys) are natural next steps for production scale.
