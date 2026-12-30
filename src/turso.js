'use strict';

const config = require('./config');

function normalizePipelineUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let url = rawUrl.trim().replace(/\/+$/, '');
  if (url.startsWith('libsql://')) {
    url = 'https://' + url.slice('libsql://'.length);
  }
  if (!url.endsWith('/v2/pipeline')) {
    url = `${url}/v2/pipeline`;
  }
  return url;
}

const PIPELINE_URL = normalizePipelineUrl(config.TURSO_DATABASE_URL);
const AUTH_TOKEN = (config.TURSO_AUTH_TOKEN || '').trim();
const ENABLED = Boolean(PIPELINE_URL && AUTH_TOKEN);

function encodeArg(val) {
  if (val === null || val === undefined) return { type: 'null' };
  if (typeof val === 'boolean') return { type: 'integer', value: val ? '1' : '0' };
  if (typeof val === 'number') {
    if (Number.isInteger(val)) return { type: 'integer', value: String(val) };
    return { type: 'float', value: val };
  }
  return { type: 'text', value: String(val) };
}

function decodeCell(cell) {
  if (!cell || cell.type === 'null') return null;
  if (cell.type === 'integer') return Number(cell.value);
  if (cell.type === 'float') return Number(cell.value);
  return cell.value;
}

function parseResultSet(result) {
  if (!result) return { rows: [], affectedRowCount: 0, lastInsertRowid: null };
  const cols = (result.cols || []).map((c) => c.name);
  const rows = (result.rows || []).map((r) => {
    const obj = {};
    for (let i = 0; i < cols.length; i += 1) {
      obj[cols[i]] = decodeCell(r[i]);
    }
    return obj;
  });
  return {
    rows,
    affectedRowCount: Number(result.affected_row_count || 0),
    lastInsertRowid:
      result.last_insert_rowid !== undefined && result.last_insert_rowid !== null
        ? Number(result.last_insert_rowid)
        : null,
  };
}

/**
 * Execute one or more SQL statements via Turso's HTTP pipeline API.
 * Zero external dependencies — uses built-in Node.js fetch().
 */
async function pipeline(statements, { timeoutMs = 8000 } = {}) {
  if (!ENABLED) return [];
  const requests = statements.map((stmt) => ({
    type: 'execute',
    stmt: {
      sql: stmt.sql,
      args: (stmt.args || []).map(encodeArg),
    },
  }));
  requests.push({ type: 'close' });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(PIPELINE_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${AUTH_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ requests }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Turso HTTP ${res.status}: ${text.slice(0, 200)}`);
    }

    const data = await res.json();
    const out = [];
    for (const item of data.results || []) {
      if (item.type === 'error') {
        throw new Error(`Turso SQL error: ${item.error?.message || 'Unknown error'}`);
      }
      if (item.response?.type === 'execute') {
        out.push(parseResultSet(item.response.result));
      }
    }
    return out;
  } finally {
    clearTimeout(timer);
  }
}

async function exec(sql, args = []) {
  if (!ENABLED) return null;
  const [result] = await pipeline([{ sql, args }]);
  return result || null;
}

function mirror(sql, args = []) {
  if (!ENABLED) return;
  exec(sql, args).catch((err) => {
    console.error('[Turso mirror warning]:', err.message);
  });
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, password_hash TEXT NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL, subject TEXT NOT NULL DEFAULT 'Portfolio Inquiry', message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'unread', created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS guestbook (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'Visitor', message TEXT NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS endorsements (topic_id TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS endorsement_votes (topic_id TEXT NOT NULL, voter_hash TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (topic_id, voter_hash))`,
  `CREATE TABLE IF NOT EXISTS project_likes (project_id TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS project_like_votes (project_id TEXT NOT NULL, voter_hash TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (project_id, voter_hash))`,
  `CREATE TABLE IF NOT EXISTS activity_feed (id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL, actor TEXT NOT NULL, summary TEXT NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS page_views (day TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0)`,
];

/**
 * Ensures remote Turso schema exists and hydrates local SQLite with all
 * permanently saved rows so Render restarts/redeploys never lose data.
 */
async function initAndHydrate(localDb) {
  if (!ENABLED) {
    return { enabled: false, storage: 'local-sqlite' };
  }

  await pipeline(SCHEMA_STATEMENTS.map((sql) => ({ sql })));

  const results = await pipeline([
    { sql: 'SELECT key, value, updated_at FROM meta' },
    { sql: 'SELECT id, email, name, password_hash, created_at FROM admin_users' },
    { sql: 'SELECT id, name, email, subject, message, status, created_at FROM messages ORDER BY id ASC' },
    { sql: 'SELECT id, name, role, message, created_at FROM guestbook ORDER BY id ASC' },
    { sql: 'SELECT topic_id, count, updated_at FROM endorsements' },
    { sql: 'SELECT topic_id, voter_hash, created_at FROM endorsement_votes' },
    { sql: 'SELECT project_id, count, updated_at FROM project_likes' },
    { sql: 'SELECT project_id, voter_hash, created_at FROM project_like_votes' },
    { sql: 'SELECT id, type, actor, summary, created_at FROM activity_feed ORDER BY id DESC LIMIT 100' },
    { sql: 'SELECT day, count FROM page_views' },
  ]);

  const [
    metaRes,
    adminsRes,
    msgsRes,
    gbRes,
    endorseRes,
    endorseVotesRes,
    likesRes,
    likeVotesRes,
    actRes,
    viewsRes,
  ] = results;

  // Hydrate meta (keep session_secret & total_views consistent)
  const upsertMeta = localDb.prepare(
    'INSERT OR REPLACE INTO meta (key, value, updated_at) VALUES (?, ?, ?)'
  );
  for (const r of metaRes.rows) {
    upsertMeta.run(r.key, r.value, r.updated_at);
  }

  // Hydrate admin users
  const upsertAdmin = localDb.prepare(
    'INSERT OR REPLACE INTO admin_users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  for (const r of adminsRes.rows) {
    upsertAdmin.run(r.id, r.email, r.name, r.password_hash, r.created_at);
  }

  // Hydrate messages
  const upsertMsg = localDb.prepare(
    'INSERT OR REPLACE INTO messages (id, name, email, subject, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  for (const r of msgsRes.rows) {
    upsertMsg.run(r.id, r.name, r.email, r.subject, r.message, r.status, r.created_at);
  }

  // Hydrate guestbook notes (permanent!)
  const upsertGb = localDb.prepare(
    'INSERT OR REPLACE INTO guestbook (id, name, role, message, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  for (const r of gbRes.rows) {
    upsertGb.run(r.id, r.name, r.role, r.message, r.created_at);
  }

  // Hydrate endorsements & votes
  const upsertEndorse = localDb.prepare(
    'INSERT OR REPLACE INTO endorsements (topic_id, count, updated_at) VALUES (?, ?, ?)'
  );
  for (const r of endorseRes.rows) {
    upsertEndorse.run(r.topic_id, r.count, r.updated_at);
  }
  const upsertEVote = localDb.prepare(
    'INSERT OR IGNORE INTO endorsement_votes (topic_id, voter_hash, created_at) VALUES (?, ?, ?)'
  );
  for (const r of endorseVotesRes.rows) {
    upsertEVote.run(r.topic_id, r.voter_hash, r.created_at);
  }

  // Hydrate project likes & votes
  const upsertLike = localDb.prepare(
    'INSERT OR REPLACE INTO project_likes (project_id, count, updated_at) VALUES (?, ?, ?)'
  );
  for (const r of likesRes.rows) {
    upsertLike.run(r.project_id, r.count, r.updated_at);
  }
  const upsertLVote = localDb.prepare(
    'INSERT OR IGNORE INTO project_like_votes (project_id, voter_hash, created_at) VALUES (?, ?, ?)'
  );
  for (const r of likeVotesRes.rows) {
    upsertLVote.run(r.project_id, r.voter_hash, r.created_at);
  }

  // Hydrate recent activity feed
  const upsertAct = localDb.prepare(
    'INSERT OR REPLACE INTO activity_feed (id, type, actor, summary, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  for (const r of actRes.rows) {
    upsertAct.run(r.id, r.type, r.actor, r.summary, r.created_at);
  }

  // Hydrate daily view counters
  const upsertView = localDb.prepare(
    'INSERT OR REPLACE INTO page_views (day, count) VALUES (?, ?)'
  );
  for (const r of viewsRes.rows) {
    upsertView.run(r.day, r.count);
  }

  // Ensure session_secret exists remotely too if env-seeded on fresh DB
  if (adminsRes.rows.length === 0 && config.ADMIN_PASSWORD) {
    const localAdmin = localDb
      .prepare('SELECT id, email, name, password_hash, created_at FROM admin_users LIMIT 1')
      .get();
    if (localAdmin) {
      await exec(
        'INSERT OR IGNORE INTO admin_users (email, name, password_hash, created_at) VALUES (?, ?, ?, ?)',
        [localAdmin.email, localAdmin.name, localAdmin.password_hash, localAdmin.created_at]
      );
    }
  }

  return {
    enabled: true,
    storage: 'turso+sqlite',
    hydrated: {
      guestbook: gbRes.rows.length,
      messages: msgsRes.rows.length,
      admins: adminsRes.rows.length,
    },
  };
}

module.exports = {
  isEnabled: () => ENABLED,
  getStorageLabel: () => (ENABLED ? 'turso+sqlite' : 'local-sqlite'),
  exec,
  pipeline,
  mirror,
  initAndHydrate,
};
