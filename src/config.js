'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT_DIR = path.resolve(__dirname, '..');

// Minimal zero-dependency .env loader (does not override real environment variables)
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq <= 0) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  } catch {
    // Ignore unreadable .env
  }
}

loadEnvFile(path.join(ROOT_DIR, '.env'));

const DATA_DIR = path.resolve(ROOT_DIR, process.env.DATA_DIR || './data');
const DB_PATH = path.resolve(ROOT_DIR, process.env.DB_PATH || path.join(DATA_DIR, 'portfolio.db'));

module.exports = {
  ROOT_DIR,
  PUBLIC_DIR: path.join(ROOT_DIR, 'public'),
  DATA_DIR,
  DB_PATH,
  HOST: process.env.HOST || '127.0.0.1',
  PORT: Math.max(1, Math.min(65535, Number(process.env.PORT) || 3000)),
  NODE_ENV: process.env.NODE_ENV || 'development',
  GITHUB_USERNAME: process.env.GITHUB_USERNAME || 'adiba2003',
  GITHUB_TOKEN: process.env.GITHUB_TOKEN || '',
  CODEFORCES_HANDLE: process.env.CODEFORCES_HANDLE || 'Adiba123',
  CODECHEF_HANDLE: process.env.CODECHEF_HANDLE || 'adiba_noshin',
  ADMIN_EMAIL: (process.env.ADMIN_EMAIL || 'adibanoshin01@gmail.com').trim().toLowerCase(),
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || '',
  SESSION_SECRET: process.env.SESSION_SECRET || '',
  TURSO_DATABASE_URL: process.env.TURSO_DATABASE_URL || '',
  TURSO_AUTH_TOKEN: process.env.TURSO_AUTH_TOKEN || '',
  SYNC_TTL_MS: Math.max(60_000, Number(process.env.SYNC_TTL_MS) || 15 * 60_000),
  AUTO_SYNC_INTERVAL_MS: Math.max(300_000, Number(process.env.AUTO_SYNC_INTERVAL_MS) || 30 * 60_000),
  MAX_BODY_BYTES: 64 * 1024,
  SSE_HEARTBEAT_MS: 20_000,
  TRUST_PROXY: process.env.TRUST_PROXY === 'true' || process.env.NODE_ENV === 'production',
};
