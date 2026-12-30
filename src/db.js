'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const config = require('./config');
const seed = require('./seed');
const turso = require('./turso');
const { hashPassword } = require('./security');

fs.mkdirSync(path.dirname(config.DB_PATH), { recursive: true });

const db = new DatabaseSync(config.DB_PATH);

// Enable WAL mode for safe concurrent reads/writes and fast real-time operations
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA busy_timeout = 5000;');

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cache_store (
      key TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      source TEXT NOT NULL,
      fetched_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL DEFAULT 'Portfolio Inquiry',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'unread',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS guestbook (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Visitor',
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS endorsements (
      topic_id TEXT PRIMARY KEY,
      count INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS endorsement_votes (
      topic_id TEXT NOT NULL,
      voter_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (topic_id, voter_hash)
    );

    CREATE TABLE IF NOT EXISTS project_likes (
      project_id TEXT PRIMARY KEY,
      count INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS project_like_votes (
      project_id TEXT NOT NULL,
      voter_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (project_id, voter_hash)
    );

    CREATE TABLE IF NOT EXISTS activity_feed (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      actor TEXT NOT NULL,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS page_views (
      day TEXT PRIMARY KEY,
      count INTEGER NOT NULL DEFAULT 0
    );
  `);

  const now = new Date().toISOString();

  // Ensure session secret persists across restarts unless provided via env
  if (!config.SESSION_SECRET) {
    const existing = getMeta('session_secret');
    if (!existing) {
      setMeta('session_secret', crypto.randomBytes(48).toString('hex'), { syncCloud: false });
    }
  }

  // Ensure total_views meta key exists
  if (!getMeta('total_views')) {
    setMeta('total_views', '0', { syncCloud: false });
  }

  // Ensure baseline endorsement & project like rows exist (starting cleanly at 0 — zero fake stats!)
  const insertEndorse = db.prepare(
    'INSERT OR IGNORE INTO endorsements (topic_id, count, updated_at) VALUES (?, 0, ?)'
  );
  for (const t of seed.ENDORSE_TOPICS) {
    insertEndorse.run(t.id, now);
  }

  const insertLike = db.prepare(
    'INSERT OR IGNORE INTO project_likes (project_id, count, updated_at) VALUES (?, 0, ?)'
  );
  for (const p of seed.PROJECTS) {
    insertLike.run(p.id, now);
  }
  for (const r of seed.RESEARCH_PAPERS) {
    insertLike.run(r.id, now);
  }

  // Optional env-driven admin bootstrap (never hardcodes a default password!)
  if (config.ADMIN_PASSWORD && countAdmins() === 0) {
    db.prepare(
      'INSERT INTO admin_users (email, name, password_hash, created_at) VALUES (?, ?, ?, ?)'
    ).run(config.ADMIN_EMAIL, seed.PROFILE.name, hashPassword(config.ADMIN_PASSWORD), now);
  }
}

function getMeta(key) {
  const row = db.prepare('SELECT value FROM meta WHERE key = ?').get(key);
  return row ? row.value : null;
}

function setMeta(key, value, { syncCloud = true } = {}) {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO meta (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `).run(key, String(value), now);
  if (syncCloud) {
    turso.mirror(
      `INSERT INTO meta (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      [key, String(value), now]
    );
  }
}

function getSessionSecret() {
  return config.SESSION_SECRET || getMeta('session_secret') || 'fallback-ephemeral-secret';
}

function countAdmins() {
  const row = db.prepare('SELECT COUNT(*) AS count FROM admin_users').get();
  return row ? row.count : 0;
}

function getCache(key) {
  const row = db.prepare('SELECT payload, source, fetched_at FROM cache_store WHERE key = ?').get(key);
  if (!row) return null;
  try {
    return {
      data: JSON.parse(row.payload),
      source: row.source,
      fetchedAt: row.fetched_at,
    };
  } catch {
    return null;
  }
}

function setCache(key, data, source = 'live') {
  const now = Date.now();
  db.prepare(`
    INSERT INTO cache_store (key, payload, source, fetched_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      payload = excluded.payload,
      source = excluded.source,
      fetched_at = excluded.fetched_at
  `).run(key, JSON.stringify(data), source, now);
  return now;
}

function recordActivity(type, actor, summary) {
  const now = new Date().toISOString();
  const res = db
    .prepare('INSERT INTO activity_feed (type, actor, summary, created_at) VALUES (?, ?, ?, ?)')
    .run(type, actor, summary, now);
  // Keep feed compact (last 100 events)
  db.prepare(
    'DELETE FROM activity_feed WHERE id NOT IN (SELECT id FROM activity_feed ORDER BY id DESC LIMIT 100)'
  ).run();
  turso.mirror(
    'INSERT INTO activity_feed (type, actor, summary, created_at) VALUES (?, ?, ?, ?)',
    [type, actor, summary, now]
  );
  return {
    id: Number(res.lastInsertRowid),
    type,
    actor,
    summary,
    createdAt: now,
  };
}

function getRecentActivity(limit = 15) {
  return db
    .prepare('SELECT id, type, actor, summary, created_at AS createdAt FROM activity_feed ORDER BY id DESC LIMIT ?')
    .all(Math.max(1, Math.min(50, limit)));
}

function incrementView() {
  const today = new Date().toISOString().slice(0, 10);
  const total = Number(getMeta('total_views') || '0') + 1;
  setMeta('total_views', total);
  db.prepare(`
    INSERT INTO page_views (day, count) VALUES (?, 1)
    ON CONFLICT(day) DO UPDATE SET count = count + 1
  `).run(today);
  turso.mirror(
    `INSERT INTO page_views (day, count) VALUES (?, 1)
     ON CONFLICT(day) DO UPDATE SET count = count + 1`,
    [today]
  );
  const todayRow = db.prepare('SELECT count FROM page_views WHERE day = ?').get(today);
  return { totalViews: total, todayViews: todayRow ? todayRow.count : 1 };
}

function getViewStats() {
  const today = new Date().toISOString().slice(0, 10);
  const totalViews = Number(getMeta('total_views') || '0');
  const todayRow = db.prepare('SELECT count FROM page_views WHERE day = ?').get(today);
  const daily = db
    .prepare('SELECT day, count FROM page_views ORDER BY day DESC LIMIT 14')
    .all()
    .reverse();
  return { totalViews, todayViews: todayRow ? todayRow.count : 0, daily };
}

function getProjectLikesMap(voterHash = null) {
  const rows = db.prepare('SELECT project_id, count FROM project_likes').all();
  const votedSet = new Set();
  if (voterHash) {
    const vRows = db
      .prepare('SELECT project_id FROM project_like_votes WHERE voter_hash = ?')
      .all(voterHash);
    for (const r of vRows) votedSet.add(r.project_id);
  }
  const map = {};
  for (const r of rows) {
    map[r.project_id] = { count: r.count, liked: votedSet.has(r.project_id) };
  }
  return map;
}

function toggleProjectLike(projectId, voterHash) {
  const exists = db.prepare('SELECT count FROM project_likes WHERE project_id = ?').get(projectId);
  if (!exists) return null;

  const already = db
    .prepare('SELECT 1 FROM project_like_votes WHERE project_id = ? AND voter_hash = ?')
    .get(projectId, voterHash);
  const now = new Date().toISOString();

  if (already) {
    db.prepare('DELETE FROM project_like_votes WHERE project_id = ? AND voter_hash = ?').run(
      projectId,
      voterHash
    );
    db.prepare(
      'UPDATE project_likes SET count = MAX(0, count - 1), updated_at = ? WHERE project_id = ?'
    ).run(now, projectId);
  } else {
    db.prepare(
      'INSERT INTO project_like_votes (project_id, voter_hash, created_at) VALUES (?, ?, ?)'
    ).run(projectId, voterHash, now);
    db.prepare(
      'UPDATE project_likes SET count = count + 1, updated_at = ? WHERE project_id = ?'
    ).run(now, projectId);
  }

  const updated = db.prepare('SELECT count FROM project_likes WHERE project_id = ?').get(projectId);
  if (turso.isEnabled()) {
    const ops = [
      {
        sql: `INSERT INTO project_likes (project_id, count, updated_at) VALUES (?, ?, ?)
              ON CONFLICT(project_id) DO UPDATE SET count = excluded.count, updated_at = excluded.updated_at`,
        args: [projectId, updated.count, now],
      },
      already
        ? {
            sql: 'DELETE FROM project_like_votes WHERE project_id = ? AND voter_hash = ?',
            args: [projectId, voterHash],
          }
        : {
            sql: 'INSERT OR IGNORE INTO project_like_votes (project_id, voter_hash, created_at) VALUES (?, ?, ?)',
            args: [projectId, voterHash, now],
          },
    ];
    turso.pipeline(ops).catch((err) => console.error('[Turso like sync]:', err.message));
  }
  return { projectId, count: updated.count, liked: !already };
}

function getEndorsementsList(voterHash = null) {
  const rows = db.prepare('SELECT topic_id, count FROM endorsements').all();
  const countMap = new Map(rows.map((r) => [r.topic_id, r.count]));
  const votedSet = new Set();
  if (voterHash) {
    const vRows = db
      .prepare('SELECT topic_id FROM endorsement_votes WHERE voter_hash = ?')
      .all(voterHash);
    for (const r of vRows) votedSet.add(r.topic_id);
  }
  return seed.ENDORSE_TOPICS.map((t) => ({
    id: t.id,
    label: t.label,
    count: countMap.get(t.id) || 0,
    endorsed: votedSet.has(t.id),
  }));
}

function toggleEndorsement(topicId, voterHash) {
  const valid = seed.ENDORSE_TOPICS.some((t) => t.id === topicId);
  if (!valid) return null;

  const already = db
    .prepare('SELECT 1 FROM endorsement_votes WHERE topic_id = ? AND voter_hash = ?')
    .get(topicId, voterHash);
  const now = new Date().toISOString();

  if (already) {
    db.prepare('DELETE FROM endorsement_votes WHERE topic_id = ? AND voter_hash = ?').run(
      topicId,
      voterHash
    );
    db.prepare(
      'UPDATE endorsements SET count = MAX(0, count - 1), updated_at = ? WHERE topic_id = ?'
    ).run(now, topicId);
  } else {
    db.prepare(
      'INSERT INTO endorsement_votes (topic_id, voter_hash, created_at) VALUES (?, ?, ?)'
    ).run(topicId, voterHash, now);
    db.prepare('UPDATE endorsements SET count = count + 1, updated_at = ? WHERE topic_id = ?').run(
      now,
      topicId
    );
  }

  const row = db.prepare('SELECT count FROM endorsements WHERE topic_id = ?').get(topicId);
  const topic = seed.ENDORSE_TOPICS.find((t) => t.id === topicId);
  if (turso.isEnabled()) {
    const ops = [
      {
        sql: `INSERT INTO endorsements (topic_id, count, updated_at) VALUES (?, ?, ?)
              ON CONFLICT(topic_id) DO UPDATE SET count = excluded.count, updated_at = excluded.updated_at`,
        args: [topicId, row.count, now],
      },
      already
        ? {
            sql: 'DELETE FROM endorsement_votes WHERE topic_id = ? AND voter_hash = ?',
            args: [topicId, voterHash],
          }
        : {
            sql: 'INSERT OR IGNORE INTO endorsement_votes (topic_id, voter_hash, created_at) VALUES (?, ?, ?)',
            args: [topicId, voterHash, now],
          },
    ];
    turso.pipeline(ops).catch((err) => console.error('[Turso endorse sync]:', err.message));
  }
  return { id: topicId, label: topic.label, count: row.count, endorsed: !already };
}

async function hydrateCloud() {
  if (!turso.isEnabled()) {
    return { enabled: false, storage: 'local-sqlite' };
  }
  const result = await turso.initAndHydrate(db);
  // Ensure baseline rows exist locally after hydration
  const now = new Date().toISOString();
  const insertLike = db.prepare(
    'INSERT OR IGNORE INTO project_likes (project_id, count, updated_at) VALUES (?, 0, ?)'
  );
  for (const p of seed.PROJECTS) insertLike.run(p.id, now);
  for (const r of seed.RESEARCH_PAPERS) insertLike.run(r.id, now);
  const insertEndorse = db.prepare(
    'INSERT OR IGNORE INTO endorsements (topic_id, count, updated_at) VALUES (?, 0, ?)'
  );
  for (const t of seed.ENDORSE_TOPICS) insertEndorse.run(t.id, now);
  // Mirror session_secret up to Turso if Turso did not have one yet
  if (!config.SESSION_SECRET) {
    const sec = getMeta('session_secret');
    if (sec) {
      turso.mirror(
        `INSERT OR IGNORE INTO meta (key, value, updated_at) VALUES (?, ?, ?)`,
        ['session_secret', sec, now]
      );
    }
  }
  const views = getMeta('total_views') || '0';
  turso.mirror(
    `INSERT OR IGNORE INTO meta (key, value, updated_at) VALUES (?, ?, ?)`,
    ['total_views', views, now]
  );
  return result;
}

initSchema();

module.exports = {
  db,
  turso,
  hydrateCloud,
  getMeta,
  setMeta,
  getSessionSecret,
  countAdmins,
  getCache,
  setCache,
  recordActivity,
  getRecentActivity,
  incrementView,
  getViewStats,
  getProjectLikesMap,
  toggleProjectLike,
  getEndorsementsList,
  toggleEndorsement,
};
