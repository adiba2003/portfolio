'use strict';

const config = require('./config');
const store = require('./db');
const { db } = store;
const seed = require('./seed');
const sync = require('./sync');
const realtime = require('./realtime');
const {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  sanitizeText,
  sanitizeSingleLine,
  isValidEmail,
  hashClientId,
  getClientIp,
  createRateLimiter,
  parseCookies,
} = require('./security');

// Rate limiters
const messageLimiter = createRateLimiter({ windowMs: 10 * 60_000, maxRequests: 6 });
const guestbookLimiter = createRateLimiter({ windowMs: 5 * 60_000, maxRequests: 8 });
const actionLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 40 });
const syncLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 4 });
const authLimiter = createRateLimiter({ windowMs: 10 * 60_000, maxRequests: 12 });

const ALLOWED_ROLES = new Set(['Visitor', 'Recruiter', 'Engineer', 'Student', 'Mentor']);

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > config.MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function extractAdminToken(req, url) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies.portfolio_admin) return cookies.portfolio_admin;
  const qp = url?.searchParams?.get('token');
  if (qp) return qp;
  return null;
}

function getAuthenticatedAdmin(req, url) {
  const token = extractAdminToken(req, url);
  if (!token) return null;
  const payload = verifyToken(token, store.getSessionSecret());
  if (!payload || payload.role !== 'admin') return null;
  const admin = db
    .prepare('SELECT id, email, name, created_at FROM admin_users WHERE id = ?')
    .get(payload.sub);
  return admin || null;
}

function buildCookieHeader(token, maxAgeSec = 7 * 24 * 60 * 60) {
  const secure = config.NODE_ENV === 'production' ? '; Secure' : '';
  return `portfolio_admin=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSec}${secure}`;
}

function getVoterHash(req, url) {
  const clientId =
    req.headers['x-client-id'] ||
    url?.searchParams?.get('cid') ||
    getClientIp(req, config.TRUST_PROXY);
  return hashClientId(clientId);
}

async function handleApi(req, res, url) {
  const { pathname } = url;
  const method = req.method.toUpperCase();
  const ip = getClientIp(req, config.TRUST_PROXY);
  const voterHash = getVoterHash(req, url);

  // 1. Health Check
  if (pathname === '/api/health' && method === 'GET') {
    return sendJson(res, 200, {
      ok: true,
      service: 'syeda-adiba-noshin-portfolio',
      storage: store.turso.getStorageLabel(),
      uptimeSec: Math.floor(process.uptime()),
      liveViewers: realtime.getLiveCount(),
      node: process.version,
      timestamp: new Date().toISOString(),
    });
  }

  // 2. Real-Time Server-Sent Events Stream
  if (pathname === '/api/events' && method === 'GET') {
    const admin = getAuthenticatedAdmin(req, url);
    const visitorId = url.searchParams.get('cid') || ip;
    const trackView = url.searchParams.get('view') === '1';

    let viewStats = store.getViewStats();
    if (trackView) {
      const updated = store.incrementView();
      viewStats = { ...viewStats, ...updated };
    }

    const client = realtime.addClient(res, {
      isAdmin: Boolean(admin),
      visitorId,
    });

    realtime.sendTo(client, 'welcome', {
      liveViewers: realtime.getLiveCount(),
      totalViews: viewStats.totalViews,
      todayViews: viewStats.todayViews,
      isAdmin: Boolean(admin),
      serverTime: new Date().toISOString(),
    });

    realtime.broadcastPresence();
    if (trackView) {
      realtime.broadcast('views', {
        totalViews: viewStats.totalViews,
        todayViews: viewStats.todayViews,
      });
    }
    return;
  }

  // 3. Full Portfolio Bootstrap Payload
  if (pathname === '/api/portfolio' && method === 'GET') {
    const guestbook = db
      .prepare('SELECT id, name, role, message, created_at AS createdAt FROM guestbook ORDER BY id DESC LIMIT 500')
      .all();

    return sendJson(res, 200, {
      profile: seed.PROFILE,
      projects: seed.PROJECTS,
      research: seed.RESEARCH_PAPERS,
      achievements: seed.ACHIEVEMENTS,
      certifications: seed.CERTIFICATIONS,
      education: seed.EDUCATION,
      skills: seed.SKILLS,
      github: sync.getGitHubData(),
      cp: sync.getCPData(),
      likes: store.getProjectLikesMap(voterHash),
      endorsements: store.getEndorsementsList(voterHash),
      guestbook,
      activity: store.getRecentActivity(12),
      stats: {
        liveViewers: realtime.getLiveCount(),
        ...store.getViewStats(),
        guestbookCount: db.prepare('SELECT COUNT(*) AS c FROM guestbook').get().c,
      },
      adminConfigured: store.countAdmins() > 0,
      storage: store.turso.getStorageLabel(),
      serverTime: new Date().toISOString(),
    });
  }

  // 4. GitHub & CP Live Endpoints + Manual Sync Trigger
  if (pathname === '/api/github' && method === 'GET') {
    return sendJson(res, 200, sync.getGitHubData());
  }

  if (pathname === '/api/cp' && method === 'GET') {
    return sendJson(res, 200, sync.getCPData());
  }

  if (pathname === '/api/sync' && method === 'POST') {
    const rl = syncLimiter(`sync:${ip}`);
    if (!rl.ok) {
      return sendJson(res, 429, {
        error: `Please wait ${rl.retryAfterSec}s before syncing again.`,
      });
    }
    const result = await sync.syncAll({ force: true, broadcast: true });
    return sendJson(res, 200, result);
  }

  // 5. Real-Time Project / Research Like Toggle
  const likeMatch = pathname.match(/^\/api\/projects\/([a-z0-9-]+)\/like$/);
  if (likeMatch && method === 'POST') {
    const rl = actionLimiter(`like:${ip}`);
    if (!rl.ok) return sendJson(res, 429, { error: 'Too many requests. Slow down slightly.' });

    const projectId = likeMatch[1];
    const updated = store.toggleProjectLike(projectId, voterHash);
    if (!updated) return sendJson(res, 404, { error: 'Project not found.' });

    if (updated.liked) {
      const target =
        seed.PROJECTS.find((p) => p.id === projectId)?.title ||
        seed.RESEARCH_PAPERS.find((r) => r.id === projectId)?.venueShort ||
        projectId;
      const act = store.recordActivity('like', 'Visitor', `Appreciated ${target}`);
      realtime.broadcast('activity', act);
    }

    realtime.broadcast('project_like', {
      projectId: updated.projectId,
      count: updated.count,
    });
    return sendJson(res, 200, updated);
  }

  // 6. Real-Time Skill Endorsement Toggle
  if (pathname === '/api/endorsements' && method === 'GET') {
    return sendJson(res, 200, { endorsements: store.getEndorsementsList(voterHash) });
  }

  if (pathname === '/api/endorsements' && method === 'POST') {
    const rl = actionLimiter(`endorse:${ip}`);
    if (!rl.ok) return sendJson(res, 429, { error: 'Too many requests.' });

    const body = await readJsonBody(req);
    const topicId = sanitizeSingleLine(body.topicId, 40);
    const updated = store.toggleEndorsement(topicId, voterHash);
    if (!updated) return sendJson(res, 400, { error: 'Invalid endorsement topic.' });

    if (updated.endorsed) {
      const act = store.recordActivity('endorse', 'Visitor', `Endorsed ${updated.label}`);
      realtime.broadcast('activity', act);
    }

    realtime.broadcast('endorsement', { id: updated.id, count: updated.count });
    return sendJson(res, 200, updated);
  }

  // 7. Real-Time Guestbook
  if (pathname === '/api/guestbook' && method === 'GET') {
    const rows = db
      .prepare('SELECT id, name, role, message, created_at AS createdAt FROM guestbook ORDER BY id DESC LIMIT 500')
      .all();
    return sendJson(res, 200, { entries: rows });
  }

  if (pathname === '/api/guestbook' && method === 'POST') {
    const rl = guestbookLimiter(`gb:${ip}`);
    if (!rl.ok) {
      return sendJson(res, 429, {
        error: `Please wait ${rl.retryAfterSec}s before posting again.`,
      });
    }

    const body = await readJsonBody(req);
    if (body.website) {
      // Honeypot spam trap
      return sendJson(res, 201, { ok: true });
    }

    const name = sanitizeSingleLine(body.name, 60);
    const rawRole = sanitizeSingleLine(body.role || 'Visitor', 24);
    const role = ALLOWED_ROLES.has(rawRole) ? rawRole : 'Visitor';
    const message = sanitizeText(body.message, 320);

    if (name.length < 2) {
      return sendJson(res, 400, { error: 'Name must be at least 2 characters.' });
    }
    if (message.length < 3) {
      return sendJson(res, 400, { error: 'Note must be at least 3 characters.' });
    }

    const createdAt = new Date().toISOString();
    let entryId;
    if (store.turso.isEnabled()) {
      const remote = await store.turso.exec(
        'INSERT INTO guestbook (name, role, message, created_at) VALUES (?, ?, ?, ?)',
        [name, role, message, createdAt]
      );
      entryId = remote.lastInsertRowid;
      db.prepare(
        'INSERT OR REPLACE INTO guestbook (id, name, role, message, created_at) VALUES (?, ?, ?, ?, ?)'
      ).run(entryId, name, role, message, createdAt);
    } else {
      const resDb = db
        .prepare('INSERT INTO guestbook (name, role, message, created_at) VALUES (?, ?, ?, ?)')
        .run(name, role, message, createdAt);
      entryId = Number(resDb.lastInsertRowid);
    }
    const entry = { id: entryId, name, role, message, createdAt };

    const act = store.recordActivity('guestbook', name, `Left a ${role} note on the wall`);
    realtime.broadcast('guestbook_new', entry);
    realtime.broadcast('activity', act);

    return sendJson(res, 201, { entry });
  }

  // 8. Real Contact Form Submission (persisted in SQLite + pushed to Admin live)
  if (pathname === '/api/messages' && method === 'POST') {
    const rl = messageLimiter(`msg:${ip}`);
    if (!rl.ok) {
      return sendJson(res, 429, {
        error: `Rate limit reached. Try again in ${rl.retryAfterSec}s.`,
      });
    }

    const body = await readJsonBody(req);
    if (body.website) {
      // Honeypot spam trap
      return sendJson(res, 201, { ok: true });
    }

    const name = sanitizeSingleLine(body.name, 80);
    const email = sanitizeSingleLine(body.email, 160);
    const subject = sanitizeSingleLine(body.subject || 'Portfolio Inquiry', 120) || 'Portfolio Inquiry';
    const message = sanitizeText(body.message, 2500);

    if (name.length < 2) {
      return sendJson(res, 400, { error: 'Please enter your name (at least 2 characters).' });
    }
    if (!isValidEmail(email)) {
      return sendJson(res, 400, { error: 'Please enter a valid email address.' });
    }
    if (message.length < 10) {
      return sendJson(res, 400, { error: 'Please write at least 10 characters in your message.' });
    }

    const createdAt = new Date().toISOString();
    let messageId;
    if (store.turso.isEnabled()) {
      const remote = await store.turso.exec(
        'INSERT INTO messages (name, email, subject, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [name, email, subject, message, 'unread', createdAt]
      );
      messageId = remote.lastInsertRowid;
      db.prepare(
        'INSERT OR REPLACE INTO messages (id, name, email, subject, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(messageId, name, email, subject, message, 'unread', createdAt);
    } else {
      const info = db
        .prepare(
          'INSERT INTO messages (name, email, subject, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .run(name, email, subject, message, 'unread', createdAt);
      messageId = Number(info.lastInsertRowid);
    }

    const record = {
      id: messageId,
      name,
      email,
      subject,
      message,
      status: 'unread',
      createdAt,
    };

    const act = store.recordActivity('message', 'Inbox', 'New contact inquiry received');
    realtime.broadcast('activity', act);
    realtime.broadcast('admin_new_message', record, { adminOnly: true });

    return sendJson(res, 201, {
      ok: true,
      id: record.id,
      createdAt,
      message: 'Your message has been saved securely and delivered to the inbox in real time.',
    });
  }

  // 9. Admin Auth: Status, First-Time Setup, Login, Logout
  if (pathname === '/api/admin/status' && method === 'GET') {
    const admin = getAuthenticatedAdmin(req, url);
    return sendJson(res, 200, {
      configured: store.countAdmins() > 0,
      authenticated: Boolean(admin),
      admin: admin ? { id: admin.id, email: admin.email, name: admin.name } : null,
      liveViewers: realtime.getLiveCount(),
      liveAdmins: realtime.getAdminCount(),
    });
  }

  if (pathname === '/api/admin/setup' && method === 'POST') {
    const rl = authLimiter(`setup:${ip}`);
    if (!rl.ok) return sendJson(res, 429, { error: 'Too many attempts. Please try later.' });

    if (store.countAdmins() > 0) {
      return sendJson(res, 403, { error: 'Admin account is already initialized.' });
    }
    const body = await readJsonBody(req);
    const name = sanitizeSingleLine(body.name || seed.PROFILE.name, 80) || seed.PROFILE.name;
    const email = sanitizeSingleLine(body.email || config.ADMIN_EMAIL, 160).toLowerCase();
    const password = String(body.password || '');

    if (!isValidEmail(email)) return sendJson(res, 400, { error: 'Invalid email address.' });
    if (password.length < 8) {
      return sendJson(res, 400, { error: 'Admin password must be at least 8 characters.' });
    }

    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);
    let adminId;
    if (store.turso.isEnabled()) {
      const remote = await store.turso.exec(
        'INSERT INTO admin_users (email, name, password_hash, created_at) VALUES (?, ?, ?, ?)',
        [email, name, passwordHash, now]
      );
      adminId = remote.lastInsertRowid;
      db.prepare(
        'INSERT OR REPLACE INTO admin_users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)'
      ).run(adminId, email, name, passwordHash, now);
    } else {
      const info = db
        .prepare('INSERT INTO admin_users (email, name, password_hash, created_at) VALUES (?, ?, ?, ?)')
        .run(email, name, passwordHash, now);
      adminId = Number(info.lastInsertRowid);
    }
    const token = signToken({ sub: adminId, email, role: 'admin' }, store.getSessionSecret());

    return sendJson(
      res,
      201,
      { ok: true, admin: { id: adminId, email, name } },
      { 'Set-Cookie': buildCookieHeader(token) }
    );
  }

  if (pathname === '/api/admin/login' && method === 'POST') {
    const rl = authLimiter(`login:${ip}`);
    if (!rl.ok) return sendJson(res, 429, { error: 'Too many login attempts. Wait a few minutes.' });

    const body = await readJsonBody(req);
    const email = sanitizeSingleLine(body.email || '', 160).toLowerCase();
    const password = String(body.password || '');

    const user = db.prepare('SELECT id, email, name, password_hash FROM admin_users WHERE email = ?').get(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return sendJson(res, 401, { error: 'Invalid email or password.' });
    }

    const token = signToken({ sub: user.id, email: user.email, role: 'admin' }, store.getSessionSecret());
    return sendJson(
      res,
      200,
      { ok: true, admin: { id: user.id, email: user.email, name: user.name } },
      { 'Set-Cookie': buildCookieHeader(token) }
    );
  }

  if (pathname === '/api/admin/logout' && method === 'POST') {
    return sendJson(
      res,
      200,
      { ok: true },
      { 'Set-Cookie': buildCookieHeader('', 0) }
    );
  }

  // 10. Protected Admin Routes
  if (pathname.startsWith('/api/admin/')) {
    const admin = getAuthenticatedAdmin(req, url);
    if (!admin) return sendJson(res, 401, { error: 'Unauthorized. Please sign in.' });

    if (pathname === '/api/admin/dashboard' && method === 'GET') {
      const messages = db
        .prepare(
          'SELECT id, name, email, subject, message, status, created_at AS createdAt FROM messages ORDER BY id DESC LIMIT 100'
        )
        .all();
      const guestbook = db
        .prepare(
          'SELECT id, name, role, message, created_at AS createdAt FROM guestbook ORDER BY id DESC LIMIT 500'
        )
        .all();
      const unreadCount = db
        .prepare("SELECT COUNT(*) AS c FROM messages WHERE status = 'unread'")
        .get().c;
      return sendJson(res, 200, {
        admin,
        messages,
        guestbook,
        unreadCount,
        stats: {
          liveViewers: realtime.getLiveCount(),
          ...store.getViewStats(),
          totalMessages: messages.length,
          totalGuestbook: guestbook.length,
        },
        activity: store.getRecentActivity(25),
      });
    }

    const msgMatch = pathname.match(/^\/api\/admin\/messages\/(\d+)$/);
    if (msgMatch && method === 'PATCH') {
      const id = Number(msgMatch[1]);
      const body = await readJsonBody(req);
      const status = body.status === 'read' ? 'read' : 'unread';
      if (store.turso.isEnabled()) {
        await store.turso.exec('UPDATE messages SET status = ? WHERE id = ?', [status, id]);
      }
      db.prepare('UPDATE messages SET status = ? WHERE id = ?').run(status, id);
      return sendJson(res, 200, { ok: true, id, status });
    }

    if (msgMatch && method === 'DELETE') {
      const id = Number(msgMatch[1]);
      if (store.turso.isEnabled()) {
        await store.turso.exec('DELETE FROM messages WHERE id = ?', [id]);
      }
      db.prepare('DELETE FROM messages WHERE id = ?').run(id);
      return sendJson(res, 200, { ok: true, id });
    }

    const gbMatch = pathname.match(/^\/api\/admin\/guestbook\/(\d+)$/);
    if (gbMatch && method === 'DELETE') {
      const id = Number(gbMatch[1]);
      if (store.turso.isEnabled()) {
        await store.turso.exec('DELETE FROM guestbook WHERE id = ?', [id]);
      }
      db.prepare('DELETE FROM guestbook WHERE id = ?').run(id);
      realtime.broadcast('guestbook_delete', { id });
      return sendJson(res, 200, { ok: true, id });
    }

    if (pathname === '/api/admin/broadcast' && method === 'POST') {
      const body = await readJsonBody(req);
      const text = sanitizeSingleLine(body.message, 180);
      if (text.length < 3) return sendJson(res, 400, { error: 'Announcement too short.' });
      const payload = { text, from: admin.name, createdAt: new Date().toISOString() };
      realtime.broadcast('announcement', payload);
      store.recordActivity('notice', admin.name, `Announcement: ${text}`);
      return sendJson(res, 200, { ok: true, announcement: payload });
    }
  }

  return sendJson(res, 404, { error: `API route not found: ${method} ${pathname}` });
}

module.exports = { handleApi };
