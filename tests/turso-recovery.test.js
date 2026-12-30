'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const TURSO_PORT = 3598;
const APP_PORT = 3599;
const TOKEN = 'test-turso-token-secret';
const REMOTE_DB_PATH = path.join(os.tmpdir(), `mock-turso-${Date.now()}.db`);
const LOCAL_DB_1 = path.join(os.tmpdir(), `local-ephemeral-1-${Date.now()}.db`);
const LOCAL_DB_2 = path.join(os.tmpdir(), `local-ephemeral-2-${Date.now()}.db`);

function decodeArg(a) {
  if (!a || a.type === 'null') return null;
  if (a.type === 'integer') return Number(a.value);
  if (a.type === 'float') return Number(a.value);
  return String(a.value);
}

function encodeCell(v) {
  if (v === null || v === undefined) return { type: 'null' };
  if (typeof v === 'number') {
    return Number.isInteger(v)
      ? { type: 'integer', value: String(v) }
      : { type: 'float', value: v };
  }
  return { type: 'text', value: String(v) };
}

function createMockTursoServer() {
  const remoteDb = new DatabaseSync(REMOTE_DB_PATH);
  const srv = http.createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== '/v2/pipeline') {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    if (req.headers.authorization !== `Bearer ${TOKEN}`) {
      res.writeHead(401);
      res.end('Unauthorized');
      return;
    }
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      const results = [];
      for (const r of body.requests || []) {
        if (r.type === 'close') {
          results.push({ type: 'ok', response: { type: 'close' } });
          continue;
        }
        try {
          const sql = r.stmt.sql;
          const args = (r.stmt.args || []).map(decodeArg);
          const isSelect = /^\s*SELECT/i.test(sql);
          if (isSelect) {
            const rowsRaw = remoteDb.prepare(sql).all(...args);
            const cols = rowsRaw.length ? Object.keys(rowsRaw[0]).map((name) => ({ name })) : [];
            const rows = rowsRaw.map((row) => cols.map((c) => encodeCell(row[c.name])));
            results.push({
              type: 'ok',
              response: { type: 'execute', result: { cols, rows, affected_row_count: 0 } },
            });
          } else {
            const info = remoteDb.prepare(sql).run(...args);
            results.push({
              type: 'ok',
              response: {
                type: 'execute',
                result: {
                  cols: [],
                  rows: [],
                  affected_row_count: Number(info.changes || 0),
                  last_insert_rowid: info.lastInsertRowid !== undefined ? String(info.lastInsertRowid) : null,
                },
              },
            });
          }
        } catch (err) {
          results.push({ type: 'error', error: { message: err.message } });
        }
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ results }));
    });
  });
  return { srv, remoteDb };
}

async function waitForHealth(base, timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${base}/api/health`);
      if (r.ok) return await r.json();
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Server failed to start');
}

function startApp(dbPath) {
  return spawn(process.execPath, ['server.js'], {
    cwd: path.resolve(__dirname, '..'),
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: String(APP_PORT),
      DB_PATH: dbPath,
      DISABLE_AUTO_SYNC: 'true',
      TURSO_DATABASE_URL: `http://127.0.0.1:${TURSO_PORT}`,
      TURSO_AUTH_TOKEN: TOKEN,
      NODE_ENV: 'test',
    },
    stdio: 'pipe',
  });
}

async function stopApp(child) {
  child.kill('SIGTERM');
  await new Promise((r) => setTimeout(r, 300));
}

function rmDb(p) {
  for (const f of [p, `${p}-wal`, `${p}-shm`]) {
    try {
      if (fs.existsSync(f)) fs.unlinkSync(f);
    } catch {
      // ignore
    }
  }
}

async function run() {
  const { srv, remoteDb } = createMockTursoServer();
  await new Promise((resolve) => srv.listen(TURSO_PORT, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${APP_PORT}`;

  try {
    // 1. First boot (fresh ephemeral DB)
    const app1 = startApp(LOCAL_DB_1);
    try {
      const health1 = await waitForHealth(base);
      assert.equal(health1.storage, 'turso+sqlite');
      console.log('✓ Boot #1 connected to Turso (storage: turso+sqlite)');

      const postGb = await fetch(`${base}/api/guestbook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Adiba',
          role: 'Engineer',
          message: 'Permanent note that must survive Render restarts!',
        }),
      });
      assert.equal(postGb.status, 201);
      const created = await postGb.json();
      assert.ok(created.entry.id >= 1);

      const postMsg = await fetch(`${base}/api/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Recruiter',
          email: 'rec@example.com',
          subject: 'Hello',
          message: 'Checking permanent cloud inbox persistence.',
        }),
      });
      assert.equal(postMsg.status, 201);

      const setupRes = await fetch(`${base}/api/admin/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'adibanoshin01@gmail.com', password: 'StrongCloudPassword!' }),
      });
      assert.equal(setupRes.status, 201);
      console.log('✓ Guestbook note, message & admin saved to Turso');
    } finally {
      await stopApp(app1);
    }

    // 2. Wipe local ephemeral DB completely (simulate Render Free sleep/redeploy)
    rmDb(LOCAL_DB_1);

    // 3. Second boot with brand-new empty DB path
    const app2 = startApp(LOCAL_DB_2);
    try {
      const health2 = await waitForHealth(base);
      assert.equal(health2.storage, 'turso+sqlite');

      const gbAfter = await fetch(`${base}/api/guestbook`).then((r) => r.json());
      assert.equal(gbAfter.entries.length, 1);
      assert.equal(gbAfter.entries[0].name, 'Adiba');
      assert.equal(gbAfter.entries[0].message, 'Permanent note that must survive Render restarts!');
      console.log('✓ Guestbook note fully restored after local DB wipe!');

      const loginRes = await fetch(`${base}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'adibanoshin01@gmail.com', password: 'StrongCloudPassword!' }),
      });
      assert.equal(loginRes.status, 200);
      const cookie = loginRes.headers.get('set-cookie').split(';')[0];
      const dash = await fetch(`${base}/api/admin/dashboard`, { headers: { Cookie: cookie } }).then((r) => r.json());
      assert.equal(dash.messages.length, 1);
      assert.equal(dash.messages[0].subject, 'Hello');
      console.log('✓ Admin account & inbox message fully restored after local DB wipe!');
    } finally {
      await stopApp(app2);
    }

    console.log('\nALL TURSO PERSISTENCE RECOVERY TESTS PASSED!');
  } finally {
    srv.close();
    try { remoteDb.close(); } catch {}
    rmDb(REMOTE_DB_PATH);
    rmDb(LOCAL_DB_1);
    rmDb(LOCAL_DB_2);
  }
}

run().catch((err) => {
  console.error('TURSO RECOVERY TEST FAILED:', err);
  process.exit(1);
});
