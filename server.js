'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const config = require('./src/config');
const db = require('./src/db');
const sync = require('./src/sync');
const realtime = require('./src/realtime');
const { handleApi } = require('./src/routes');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
};

function applySecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
}

function serveStatic(req, res, pathname) {
  let cleanPath = pathname === '/' ? '/index.html' : pathname;
  try {
    cleanPath = decodeURIComponent(cleanPath);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  // Prevent path traversal
  const resolved = path.normalize(path.join(config.PUBLIC_DIR, cleanPath));
  if (!resolved.startsWith(config.PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isImmutable = ext === '.png' || ext === '.jpg' || ext === '.jpeg' || ext === '.webp' || ext === '.woff2';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': isImmutable ? 'public, max-age=86400' : 'no-cache',
    });
    fs.createReadStream(resolved).pipe(res);
    return;
  }

  // SPA fallback for extension-less paths
  if (!path.extname(cleanPath)) {
    const fallback = path.join(config.PUBLIC_DIR, 'index.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    fs.createReadStream(fallback).pipe(res);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not Found');
}

const server = http.createServer(async (req, res) => {
  applySecurityHeaders(res);

  let url;
  try {
    url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  if (url.pathname.startsWith('/api/')) {
    try {
      await handleApi(req, res, url);
    } catch (err) {
      const status = err.statusCode || 500;
      console.error(`[API Error] ${req.method} ${url.pathname}:`, err.message);
      if (!res.headersSent) {
        res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: status < 500 ? err.message : 'Internal server error' }));
      }
    }
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    res.end('Method Not Allowed');
    return;
  }

  serveStatic(req, res, url.pathname);
});

const heartbeatTimer = setInterval(() => realtime.heartbeat(), config.SSE_HEARTBEAT_MS);
heartbeatTimer.unref?.();

let syncTimer = null;

async function start() {
  try {
    const cloud = await db.hydrateCloud();
    if (cloud.enabled) {
      console.log(
        `  Cloud DB  : Turso connected (hydrated ${cloud.hydrated.guestbook} notes, ${cloud.hydrated.messages} msgs)`
      );
    }
  } catch (err) {
    console.error('  Cloud DB  : Turso hydration failed (using local SQLite):', err.message);
  }

  server.listen(config.PORT, config.HOST, () => {
    console.log('==============================================================');
    console.log('  Syeda Adiba Noshin — Real-Time Portfolio Server');
    console.log(`  Local URL : http://${config.HOST === '0.0.0.0' ? '127.0.0.1' : config.HOST}:${config.PORT}`);
    console.log(`  Storage   : ${db.turso.getStorageLabel()} (${config.DB_PATH})`);
    console.log(`  Admin     : ${db.countAdmins() > 0 ? 'Initialized' : 'First-time setup ready in UI'}`);
    console.log('  SSE Stream: /api/events');
    console.log('==============================================================');

    // Non-blocking initial sync (works gracefully offline too)
    if (process.env.DISABLE_AUTO_SYNC !== 'true') {
      sync.syncAll({ force: false, broadcast: true }).catch(() => {});
      syncTimer = setInterval(() => {
        sync.syncAll({ force: false, broadcast: true }).catch(() => {});
      }, config.AUTO_SYNC_INTERVAL_MS);
      syncTimer.unref?.();
    }
  });
}

start();

function shutdown(signal) {
  console.log(`\nReceived ${signal}, shutting down cleanly...`);
  clearInterval(heartbeatTimer);
  if (syncTimer) clearInterval(syncTimer);
  realtime.closeAll();
  server.close(() => {
    try {
      db.db.close();
    } catch {
      // Ignore
    }
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
