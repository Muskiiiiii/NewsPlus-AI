import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/newspulse',
  newsApiKey: (process.env.NEWS_API_KEY || '').trim(),
  newsProvider: (process.env.NEWS_PROVIDER || 'newsapi').toLowerCase(),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};
