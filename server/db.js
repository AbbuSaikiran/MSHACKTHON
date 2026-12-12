import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { createSeedDatabase } from './seedData.js';
import {
  connectMongo,
  loadAllFromMongo,
  resetMongoData,
  syncDataToMongo,
  waitForMongoSync,
} from './mongo.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DATA_DIR = path.join(__dirname, 'data');

function resolveWritableDataDir() {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), 'panta-setu-data');
  }
  try {
    fs.mkdirSync(DEFAULT_DATA_DIR, { recursive: true });
    fs.accessSync(DEFAULT_DATA_DIR, fs.constants.W_OK);
    return DEFAULT_DATA_DIR;
  } catch {
    return path.join(os.tmpdir(), 'panta-setu-data');
  }
}

const DATA_DIR = resolveWritableDataDir();
const DB_PATH = path.join(DATA_DIR, 'db.json');

function ensureDbFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf-8');
  }
}

/**
 * Connects to MongoDB Atlas (when MONGODB_URI is configured) and hydrates the local cache.
 */
export async function initDb() {
  ensureDbFile();
  try {
    const mongoDb = await connectMongo();
    if (!mongoDb) return false;
    const remote = await loadAllFromMongo();
    if (remote) {
      const seed = createSeedDatabase();
      const hydrated = {
        ...seed,
        ...remote,
        otpSessions: {},
      };
      fs.writeFileSync(DB_PATH, JSON.stringify(hydrated, null, 2), 'utf-8');
    }
    console.log('[Panta Setu DB] Connected & synced with MongoDB Atlas.');
    return true;
  } catch (err) {
    console.warn('[Panta Setu DB] MongoDB Atlas unavailable, using local JSON fallback:', err?.message);
    return false;
  }
}

export function readDb() {
  ensureDbFile();
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!parsed.accounts || !parsed.translationHistory || !parsed.qualityTests) {
      const seed = createSeedDatabase();
      if (!parsed.accounts) parsed.accounts = seed.accounts;
      if (!parsed.translationHistory) parsed.translationHistory = seed.translationHistory;
      if (!parsed.qualityTests) parsed.qualityTests = seed.qualityTests;
      if (!parsed.cropImages) parsed.cropImages = seed.cropImages || [];
      writeDb(parsed);
    }
    return parsed;
  } catch {
    const seed = createSeedDatabase();
    writeDb(seed);
    return seed;
  }
}

export function writeDb(data) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
  syncDataToMongo(data);
  return data;
}

export async function writeDbAsync(data) {
  writeDb(data);
  await waitForMongoSync();
  return data;
}

export function resetDb() {
  const seed = createSeedDatabase();
  fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf-8');
  resetMongoData().catch((err) => {
    console.error('[MongoDB Reset Error]', err?.message || err);
  });
  return seed;
}

export async function resetDbAsync() {
  const seed = createSeedDatabase();
  fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf-8');
  await resetMongoData().catch((err) => {
    console.error('[MongoDB Reset Error]', err?.message || err);
  });
  return seed;
}
