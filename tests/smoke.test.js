'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PORT = 3457;
const BASE = `http://127.0.0.1:${PORT}`;
const TMP_DB = path.join(os.tmpdir(), `portfolio-smoke-${Date.now()}.db`);

async function waitForHealth(timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${BASE}/api/health`);
      if (r.ok) return await r.json();
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Server did not become healthy in time');
}

async function run() {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: path.resolve(__dirname, '..'),
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: String(PORT),
      DB_PATH: TMP_DB,
      DISABLE_AUTO_SYNC: 'true',
      NODE_ENV: 'test',
    },
    stdio: 'pipe',
  });

  try {
    const health = await waitForHealth();
    assert.equal(health.ok, true);
    console.log('✓ Health check passed');

    // 1. Static HTML serves properly
    const htmlRes = await fetch(`${BASE}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes('Syeda Adiba Noshin'));
    console.log('✓ Static index.html served');

    // 2. Portfolio bootstrap payload
    const pfRes = await fetch(`${BASE}/api/portfolio`);
    assert.equal(pfRes.status, 200);
    const pf = await pfRes.json();
    assert.equal(pf.profile.cgpa, '3.77');
    assert.ok(pf.projects.length >= 9);
    assert.ok(!pf.projects.some((p) => p.id === 'twitterclone-cs'));
    assert.equal(pf.research[0].status, 'Accepted');
    assert.equal(pf.adminConfigured, false);
    console.log('✓ Portfolio API verified (real CV/GitHub data)');

    // 3. SSE stream connects and receives welcome event
    const ac = new AbortController();
    const sseRes = await fetch(`${BASE}/api/events?cid=tester1&view=1`, { signal: ac.signal });
    assert.equal(sseRes.status, 200);
    assert.ok(sseRes.headers.get('content-type').includes('text/event-stream'));
    const reader = sseRes.body.getReader();
    const firstChunk = new TextDecoder().decode((await reader.read()).value);
    assert.ok(firstChunk.includes('event: welcome'));
    assert.ok(firstChunk.includes('"totalViews":1'));
    console.log('✓ Live SSE welcome + view tracking verified');

    // 4. Project like toggle persists
    const likeOn = await fetch(`${BASE}/api/projects/agrixpert/like`, {
      method: 'POST',
      headers: { 'X-Client-Id': 'tester1' },
    }).then((r) => r.json());
    assert.equal(likeOn.count, 1);
    assert.equal(likeOn.liked, true);

    const likeOff = await fetch(`${BASE}/api/projects/agrixpert/like`, {
      method: 'POST',
      headers: { 'X-Client-Id': 'tester1' },
    }).then((r) => r.json());
    assert.equal(likeOff.count, 0);
    assert.equal(likeOff.liked, false);
    console.log('✓ Project like toggle verified');

    // 5. Skill endorsement toggle
    const endRes = await fetch(`${BASE}/api/endorsements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Client-Id': 'tester1' },
      body: JSON.stringify({ topicId: 'ml-gnn' }),
    }).then((r) => r.json());
    assert.equal(endRes.count, 1);
    console.log('✓ Skill endorsement verified');

    // 6. Guestbook create + validation
    const badGb = await fetch(`${BASE}/api/guestbook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', message: 'hi' }),
    });
    assert.equal(badGb.status, 400);

    const gbRes = await fetch(`${BASE}/api/guestbook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Recruiter', role: 'Recruiter', message: 'Impressive GNN paper and real-time backend!' }),
    });
    assert.equal(gbRes.status, 201);
    const gbData = await gbRes.json();
    assert.equal(gbData.entry.role, 'Recruiter');
    console.log('✓ Guestbook persistence + validation verified');

    // 7. Contact form submission
    const msgRes = await fetch(`${BASE}/api/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Hiring Manager',
        email: 'hiring@example.com',
        subject: 'SWE Internship',
        message: 'We would love to schedule a technical chat with you.',
      }),
    });
    assert.equal(msgRes.status, 201);
    console.log('✓ Contact form SQLite persistence verified');

    // 8. Admin unauthorized blocked -> first-time setup -> inbox -> moderation
    const unauth = await fetch(`${BASE}/api/admin/dashboard`);
    assert.equal(unauth.status, 401);

    const setupRes = await fetch(`${BASE}/api/admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'adibanoshin01@gmail.com', password: 'StrongTestPassword123!' }),
    });
    assert.equal(setupRes.status, 201);
    const cookie = setupRes.headers.get('set-cookie').split(';')[0];

    const secondSetup = await fetch(`${BASE}/api/admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'other@example.com', password: 'AnotherPassword123!' }),
    });
    assert.equal(secondSetup.status, 403);

    const dash = await fetch(`${BASE}/api/admin/dashboard`, { headers: { Cookie: cookie } }).then((r) => r.json());
    assert.equal(dash.messages.length, 1);
    assert.equal(dash.unreadCount, 1);
    assert.equal(dash.guestbook.length, 1);

    const delGb = await fetch(`${BASE}/api/admin/guestbook/${gbData.entry.id}`, {
      method: 'DELETE',
      headers: { Cookie: cookie },
    });
    assert.equal(delGb.status, 200);
    console.log('✓ Admin setup lock, auth, inbox & moderation verified');

    ac.abort();
    console.log('\nALL SMOKE TESTS PASSED SUCCESSFULLY!');
  } finally {
    child.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 250));
    for (const f of [TMP_DB, `${TMP_DB}-wal`, `${TMP_DB}-shm`]) {
      try {
        if (fs.existsSync(f)) fs.unlinkSync(f);
      } catch {
        // ignore
      }
    }
  }
}

run().catch((err) => {
  console.error('SMOKE TEST FAILED:', err);
  process.exit(1);
});
