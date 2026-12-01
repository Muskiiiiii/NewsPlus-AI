import mongoose from 'mongoose';
import { env } from './env.js';

let dbConnected = false;
let dbErrorMessage = null;

/**
 * Connect to MongoDB with a short serverSelectionTimeoutMS so the app
 * cleanly falls back to temporary in-memory demo storage if MongoDB is unavailable.
 */
export async function connectDatabase() {
  try {
    await mongoose.connect(env.mongodbUri, {
      dbName: 'newspulse',
      serverSelectionTimeoutMS: 10000,
    });
    dbConnected = true;
    dbErrorMessage = null;
    console.log(`[DB] Connected to MongoDB database "${mongoose.connection.name}"`);
  } catch (err) {
    dbConnected = false;
    dbErrorMessage = err.message;
    console.warn(`[DB] MongoDB unavailable (${err.message}). Running in temporary in-memory demo mode.`);
  }

  mongoose.connection.on('disconnected', () => {
    dbConnected = false;
  });

  mongoose.connection.on('reconnected', () => {
    dbConnected = true;
    dbErrorMessage = null;
  });

  return dbConnected;
}

export function isDatabaseConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}

export function getDatabaseStatus() {
  return {
    connected: isDatabaseConnected(),
    mode: isDatabaseConnected() ? 'mongodb' : 'memory-demo',
    database: isDatabaseConnected() ? mongoose.connection.name : null,
    error: isDatabaseConnected() ? null : dbErrorMessage,
  };
}
