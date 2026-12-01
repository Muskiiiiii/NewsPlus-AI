import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { connectDatabase, getDatabaseStatus } from './config/db.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import newsRoutes from './routes/newsRoutes.js';
import bookmarkRoutes from './routes/bookmarkRoutes.js';
import historyRoutes from './routes/historyRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import recommendationRoutes from './routes/recommendationRoutes.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.clientUrl === '*' ? true : [env.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'x-user-id'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use('/api', apiRateLimiter);

  app.get('/api/health', (_req, res) => {
    const db = getDatabaseStatus();
    res.json({
      success: true,
      status: 'ok',
      service: 'NewsPulse AI Backend',
      timestamp: new Date().toISOString(),
      db,
      newsProvider: {
        provider: env.newsProvider,
        mode: env.newsApiKey ? 'live-configured' : 'demo-fallback',
      },
    });
  });

  app.use('/api/news', newsRoutes);
  app.use('/api/bookmarks', bookmarkRoutes);
  app.use('/api/history', historyRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/recommendations', recommendationRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const __filename = fileURLToPath(import.meta.url);
const isMainModule =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === __filename;

if (isMainModule) {
  const app = createApp();
  connectDatabase().then(() => {
    app.listen(env.port, () => {
      console.log(`[Server] NewsPulse AI backend running on http://localhost:${env.port}`);
    });
  });
}
