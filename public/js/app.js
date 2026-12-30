/* ==========================================================================
   Syeda Adiba Noshin — Real-Time Portfolio Frontend SPA
   Features: Live SSE sync, GitHub & Codeforces API data, SQLite-backed
   Contact Inbox, Guestbook, Project Likes, Endorsements, Command Palette,
   Admin Console & Interactive Terminal.
   ========================================================================== */
'use strict';

(function () {
  const I = window.ICONS;
  const state = {
    data: null,
    filter: 'All',
    search: '',
    termTab: 'gnn',
    termLog: [],
    sse: null,
    adminTab: 'messages',
    adminStatus: null,
    adminDash: null,
    cmdIndex: 0,
    cmdItems: [],
  };

  // Persistent anonymous client id for fair like/endorse toggling
  let clientId = localStorage.getItem('portfolio_cid');
  if (!clientId) {
    clientId = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
    localStorage.setItem('portfolio_cid', clientId);
  }

  // Escape user-provided content strictly to prevent XSS
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(url) {
    if (!url || typeof url !== 'string') return '#';
    const trimmed = url.trim();
    if (trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('/') || trimmed.startsWith('mailto:') || trimmed.startsWith('tel:')) {
      return trimmed;
    }
    return '#';
  }

  function relTime(iso) {
    if (!iso) return 'verified snapshot';
    const diff = Date.now() - new Date(iso).getTime();
    if (Number.isNaN(diff) || diff < 0) return 'just now';
    const sec = Math.floor(diff / 1000);
    if (sec < 45) return 'just now';
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const day = Math.floor(hr / 24);
    if (day < 30) return `${day}d ago`;
    return new Date(iso).toLocaleDateString();
  }

  async function api(path, options = {}) {
    const res = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Id': clientId,
        ...(options.headers || {}),
      },
      credentials: 'same-origin',
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.error || `Request failed (${res.status})`);
    }
    return payload;
  }

  function toast(msg, kind = 'ok') {
    const stack = document.getElementById('toast-stack');
    const el = document.createElement('div');
    el.className = `toast ${kind === 'err' ? 'err' : ''}`;
    el.innerHTML = `${kind === 'err' ? I.alert : I.check}<span>${esc(msg)}</span>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 220ms ease';
      setTimeout(() => el.remove(), 240);
    }, 3400);
  }

  function copyText(text, label) {
    navigator.clipboard?.writeText(text).then(
      () => toast(`${label} copied: ${text}`),
      () => toast('Could not access clipboard', 'err')
    );
  }

  // Theme management (defaults to pure White / Light mode)
  function initTheme() {
    const saved = localStorage.getItem('portfolio_theme_v3') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    updateThemeIcon(saved);
    document.getElementById('theme-toggle').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('portfolio_theme_v3', next);
      updateThemeIcon(next);
    });
  }

  function updateThemeIcon(theme) {
    document.getElementById('theme-toggle').innerHTML = theme === 'dark' ? I.sun : I.moon;
  }

  // Terminal code snippets
  const SNIPPETS = {
    gnn: `<span class="cm"># IEEE CSDE 2026 (Accepted) — ATL Conflict Graph + Delay</span>
<span class="kw">import</span> torch, torch.nn <span class="kw">as</span> nn
<span class="kw">from</span> torch_geometric.nn <span class="kw">import</span> GCNConv

<span class="kw">class</span> <span class="ty">GateDelayGCN</span>(nn.Module):
    <span class="kw">def</span> <span class="fn">__init__</span>(self, in_dim, hid=<span class="num">64</span>):
        <span class="kw">super</span>().__init__()
        self.gcn1 = GCNConv(in_dim, hid)
        self.gcn2 = GCNConv(hid, hid)
        self.head = nn.Linear(hid, <span class="num">1</span>)

    <span class="kw">def</span> <span class="fn">forward</span>(self, x, edge_index):
        h = torch.relu(self.gcn1(x, edge_index))
        <span class="kw">return</span> self.head(torch.relu(self.gcn2(h, edge_index)))`,

    realtime: `<span class="cm">// Zero-dependency SSE Pub/Sub Hub (Node.js)</span>
<span class="kw">function</span> <span class="fn">broadcast</span>(event, payload) {
  <span class="kw">const</span> msg = <span class="str">\`event: \${event}\\ndata: \${JSON.stringify(payload)}\\n\\n\`</span>;
  <span class="kw">for</span> (<span class="kw">const</span> client <span class="kw">of</span> hub.clients.values()) {
    client.res.<span class="fn">write</span>(msg);
  }
}
<span class="cm">// Persisted with node:sqlite + WAL mode</span>`,

    cpp: `<span class="cm">// ICPC Asia Dhaka Regional '25 — 1st Runner-Up (Female)</span>
<span class="kw">#include</span> <span class="str">&lt;bits/stdc++.h&gt;</span>
<span class="kw">using namespace</span> std;

<span class="ty">int</span> <span class="fn">main</span>() {
    ios::sync_with_stdio(<span class="kw">false</span>);
    cin.tie(<span class="kw">nullptr</span>);
    <span class="cm">// Team: BUBT_Curly_Braces · Rank 186</span>
    cout &lt;&lt; <span class="str">"Accepted\\n"</span>;
}`,
  };

  function runTerminalCmd(raw) {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    if (cmd === 'clear') {
      state.termLog = [];
      renderTerminalOutput();
      return;
    }
    const { profile, github, cp, stats } = state.data;
    let out = '';
    if (cmd === 'help') {
      out = 'Commands: about · repos · research · icpc · cp · live · sync · contact · clear';
    } else if (cmd === 'about') {
      out = `${profile.name} — ${profile.degree} @ BUBT (CGPA ${profile.cgpa})\n${profile.location} · ${profile.availability}`;
    } else if (cmd === 'repos') {
      out = github.repos.slice(0, 6).map((r) => `• ${r.name}${r.language ? ` [${r.language}]` : ''} ★${r.stars}`).join('\n');
    } else if (cmd === 'research') {
      out = '1. IEEE CSDE 2026 (Accepted): Flight Gate Assignment & Arrival Delay (ML + GNN)\n2. Trustworthy Chest X-Ray AI Benchmark (40 models, 14,125 images)\n3. Cross-Project Vulnerability Detection (CodeBERT, DiverseVul & BigVul)';
    } else if (cmd === 'icpc') {
      out = '★ ICPC Asia Dhaka Regional 2025 — Rank 186 · 1st Runner-Up (Female)\n  Team: BUBT_Curly_Braces · Honorable Mention';
    } else if (cmd === 'cp') {
      out = `Codeforces (${cp.codeforces.handle}): Rating ${cp.codeforces.rating} · Max ${cp.codeforces.maxRating} · ${cp.codeforces.solvedCount} solved\nCodeChef (${cp.codechef.handle}): Max ${cp.codechef.maxRating} (${cp.codechef.stars}) · ${cp.codechef.solvedCount}+ solved`;
    } else if (cmd === 'live') {
      out = `Live viewers: ${stats.liveViewers} · Total visits: ${stats.totalViews} · GitHub source: ${github.cacheSource}`;
    } else if (cmd === 'sync') {
      out = 'Triggering live GitHub & Codeforces sync...';
      triggerSync();
    } else if (cmd === 'contact') {
      out = `Email: ${profile.email}\nPhone: ${profile.phone}\nGitHub: ${profile.socials.github}`;
    } else {
      out = `Unknown command "${cmd}". Type "help" for options.`;
    }
    state.termLog.push({ cmd, out });
    if (state.termLog.length > 5) state.termLog.shift();
    renderTerminalOutput();
  }

  function renderTerminalOutput() {
    const el = document.getElementById('term-out');
    if (!el) return;
    el.innerHTML = state.termLog
      .map((item) => `<div class="term-out-item"><span style="color:#10b981;">$ ${esc(item.cmd)}</span>\n${esc(item.out)}</div>`)
      .join('');
    const body = el.closest('.terminal-body');
    if (body) body.scrollTop = body.scrollHeight;
  }

  // Render full page
  function render() {
    const d = state.data;
    const { profile, github, cp, research, achievements, certifications, education, skills, endorsements, guestbook, activity, stats } = d;
    const totalSolved = (cp.codeforces.solvedCount || 602) + (cp.codechef.solvedCount || 987);

    const root = document.getElementById('app-root');
    root.innerHTML = `
      <!-- ================= HERO ================= -->
      <section class="hero" id="top">
        <div class="container">
          <div class="hero-grid">
            <div>
              <div class="hero-status">
                <span class="dot"></span>
                <span>${esc(profile.availability)}</span>
              </div>
              <h1 class="hero-title">
                Building <span class="serif-italic">real-time</span> software &amp; trustworthy AI.
              </h1>
              <p class="hero-sub">
                Hi, I'm <strong>${esc(profile.name)}</strong> — a final-year CSE undergraduate at <strong>BUBT</strong> (CGPA ${esc(profile.cgpa)}, up to 7th sem; expected ${esc(profile.graduationYear)}).
                I ship full-stack web &amp; mobile apps, solve algorithmic problems at <strong>ICPC</strong> level, and publish machine learning research in <strong>Graph Neural Networks</strong>.
              </p>
              <div class="hero-meta-strip">
                <span>${I.grad} ${esc(profile.universityShort)} · Expected ${esc(profile.graduationYear)}</span>
                <span>${I.award} IEEE CSDE 2026 Accepted</span>
                <span>${I.mapPin} ${esc(profile.location)}</span>
              </div>
              <div class="hero-cta">
                <a href="#projects" class="btn btn-primary">Explore Projects ${I.arrowRight}</a>
                <a href="#research" class="btn btn-secondary">${I.paper} Research Papers</a>
                <a href="#connect" class="btn btn-ghost">${I.mail} Get in Touch</a>
              </div>
              <div class="hero-socials">
                <a class="social-chip" href="${safeUrl(profile.socials.github)}" target="_blank" rel="noopener noreferrer">${I.github}<span>adiba2003</span></a>
                <a class="social-chip" href="${safeUrl(profile.socials.linkedin)}" target="_blank" rel="noopener noreferrer">${I.linkedin}<span>LinkedIn</span></a>
                <a class="social-chip" href="${safeUrl(profile.socials.codeforces)}" target="_blank" rel="noopener noreferrer">${I.codeforces}<span>Adiba123</span></a>
                <a class="social-chip" href="${safeUrl(profile.socials.codechef)}" target="_blank" rel="noopener noreferrer">${I.codechef}<span>adiba_noshin</span></a>
              </div>
            </div>

            <!-- Right Rail -->
            <div class="hero-rail">
              <div class="profile-card">
                <div class="profile-photo-wrap">
                  <img src="/assets/profile.jpg" alt="${esc(profile.name)}" class="profile-photo">
                  <span class="profile-verified" title="Verified Profile">${I.check}</span>
                </div>
                <div class="profile-info">
                  <h2>${esc(profile.name)}</h2>
                  <p>${esc(profile.role)}</p>
                  <div class="mini-badges">
                    <span class="badge badge-gold">ICPC '25 · 1st Runner-Up (F)</span>
                    <span class="badge badge-accent">CGPA ${esc(profile.cgpa)} · 7th Sem</span>
                  </div>
                </div>
              </div>

              <div class="glance-card" aria-label="Quick profile highlights">
                <div class="glance-row">
                  <span class="k">Education</span>
                  <span class="v">B.Sc. CSE · BUBT (${esc(profile.graduationYear)})</span>
                </div>
                <div class="glance-row">
                  <span class="k">CGPA</span>
                  <span class="v">${esc(profile.cgpa)} <span class="muted" style="font-weight:500;">(up to 7th sem)</span></span>
                </div>
                <div class="glance-row">
                  <span class="k">Publication</span>
                  <span class="v" style="color:var(--gold);">IEEE CSDE 2026 (Accepted)</span>
                </div>
                <div class="glance-row">
                  <span class="k">Email</span>
                  <span class="v mono" style="font-size:12px;">${esc(profile.email)}</span>
                </div>
                <div class="glance-row">
                  <span class="k">Focus</span>
                  <span class="v">Full-Stack · CP · ML &amp; GNN</span>
                </div>
              </div>
            </div>
          </div>

          <!-- KPI Strip -->
          <div class="kpi-strip">
            <div class="kpi-tile">
              <div class="kpi-value gold">186</div>
              <div class="kpi-label">ICPC Regional '25 Rank · 1st Runner-Up (F)</div>
            </div>
            <div class="kpi-tile">
              <div class="kpi-value accent">${esc(profile.cgpa)}</div>
              <div class="kpi-label">B.Sc. CSE CGPA · Up to 7th Sem</div>
            </div>
            <div class="kpi-tile">
              <div class="kpi-value cyan" id="kpi-solved">${totalSolved.toLocaleString()}+</div>
              <div class="kpi-label">CP Problems Solved (CF + CC)</div>
            </div>
            <div class="kpi-tile">
              <div class="kpi-value" id="kpi-repos">${github.profile.publicRepos || github.repos.length}</div>
              <div class="kpi-label">Public GitHub Repositories</div>
            </div>
          </div>
        </div>
      </section>

      <!-- ================= LIVE PULSE & GITHUB ================= -->
      <section class="section section-alt" id="pulse">
        <div class="container">
          <div class="section-head">
            <div class="section-head-left">
              <span class="eyebrow">Real-Time Backend Telemetry</span>
              <h2 class="section-title">Live GitHub &amp; Activity Pulse</h2>
              <p class="section-desc">
                Live snapshot of my GitHub repositories, languages, and recent portfolio activity.
              </p>
            </div>
            <button class="btn btn-secondary btn-sm" id="sync-btn">${I.refresh}<span>Sync Live Data</span></button>
          </div>

          <div class="pulse-grid reveal" id="pulse-container">
            ${renderGitHubCard(github)}
            ${renderActivityCard(activity, stats)}
          </div>
        </div>
      </section>

      <!-- ================= RESEARCH & PUBLICATIONS ================= -->
      <section class="section" id="research">
        <div class="container">
          <div class="section-head">
            <div class="section-head-left">
              <span class="eyebrow">Research &amp; Publications</span>
              <h2 class="section-title">Accepted Papers &amp; Benchmarks</h2>
              <p class="section-desc">
                Reproducible experiments spanning Graph Neural Networks, trustworthy medical AI, and software vulnerability detection.
              </p>
            </div>
            <span class="badge badge-gold">${I.award} 1 IEEE Accepted Paper · 2 Full Benchmarks</span>
          </div>

          <div class="research-grid">
            ${research.map((r) => renderPaperCard(r)).join('')}
          </div>
        </div>
      </section>

      <!-- ================= PROJECTS ================= -->
      <section class="section section-alt" id="projects">
        <div class="container">
          <div class="section-head">
            <div class="section-head-left">
              <span class="eyebrow">Selected Engineering Work</span>
              <h2 class="section-title">Projects &amp; Live Systems</h2>
              <p class="section-desc">
                Click any project to inspect architecture, real benchmarks, screenshots, and live links — or star your favorites in real time.
              </p>
            </div>
          </div>

          <div class="filter-bar">
            <div class="filter-pills" role="tablist" aria-label="Filter projects">
              ${['All', 'Full-Stack', 'Mobile', 'AI/ML', 'Web & Graphics']
                .map((cat) => `<button class="filter-pill ${state.filter === cat ? 'active' : ''}" data-filter="${esc(cat)}">${esc(cat)}</button>`)
                .join('')}
            </div>
            <label class="search-box">
              ${I.search}
              <input type="text" id="proj-search" value="${esc(state.search)}" placeholder="Search projects or tech...">
            </label>
          </div>

          <div class="projects-grid" id="projects-grid">
            ${renderProjectsGrid()}
          </div>
        </div>
      </section>

      <!-- ================= CP & ACHIEVEMENTS ================= -->
      <section class="section" id="cp">
        <div class="container">
          <div class="section-head">
            <div class="section-head-left">
              <span class="eyebrow">Competitive Programming &amp; Honors</span>
              <h2 class="section-title">Problem Solving &amp; Contests</h2>
              <p class="section-desc">
                Algorithmic consistency across Codeforces, CodeChef, ICPC Asia Dhaka Regional, and inter-university contests.
              </p>
            </div>
          </div>

          <div class="cp-grid reveal" id="cp-cards">
            ${renderCPCards(cp)}
          </div>

          <!-- ICPC 2025 Highlight -->
          <div class="icpc-banner reveal">
            <div class="trophy-circle">${I.trophy}</div>
            <div style="flex:1;min-width:0;">
              <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
                <span class="badge badge-gold">1st Runner-Up — Female Team</span>
                <span class="badge badge-cyan">Rank 186 Overall</span>
                <span class="badge">Honorable Mention</span>
              </div>
              <h3 style="font-size:1.35rem;font-weight:800;letter-spacing:-0.02em;">ICPC Asia Dhaka Regional Contest 2025</h3>
              <p style="font-size:13.5px;color:var(--text-secondary);margin-top:4px;">
                Team <span class="mono" style="color:var(--text);font-weight:600;">BUBT_Curly_Braces</span> · Onsite Regional Final representing Bangladesh University of Business and Technology.
              </p>
            </div>
          </div>

          <div class="achievements-grid reveal">
            ${achievements
              .filter((a) => !a.highlight)
              .map(
                (a) => `
              <div class="ach-card">
                <div class="ach-top">
                  <span class="badge badge-accent">${esc(a.badge)}</span>
                  <span class="ach-year">${esc(a.year)}</span>
                </div>
                <div class="ach-title">${esc(a.title)}</div>
                <div class="ach-rank">${esc(a.rank)}</div>
                ${a.team ? `<div class="mono muted" style="font-size:11px;">Team: ${esc(a.team)}</div>` : ''}
                <p class="ach-detail">${esc(a.detail)}</p>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- ================= SKILLS & LIVE ENDORSEMENTS ================= -->
      <section class="section section-alt" id="skills">
        <div class="container">
          <div class="section-head">
            <div class="section-head-left">
              <span class="eyebrow">Technical Stack</span>
              <h2 class="section-title">Skills &amp; Technologies</h2>
              <p class="section-desc">
                Dashed amber badges mark technologies I am actively deepening right now (C#, .NET / ASP.NET Core).
              </p>
            </div>
          </div>

          <div class="skills-grid reveal">
            ${skills
              .map(
                (g) => `
              <div class="card skill-group">
                <h3><span>${esc(g.group)}</span><span class="mono muted" style="font-size:11px;">${g.items.length}</span></h3>
                <div class="skill-tags">
                  ${g.items
                    .map((it) => `<span class="skill-tag ${it.learning ? 'learning' : ''}" title="${it.learning ? 'Actively learning' : esc(it.name)}">${esc(it.name)}${it.learning ? ' · learning' : ''}</span>`)
                    .join('')}
                </div>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- ================= EDUCATION & CERTIFICATIONS ================= -->
      <section class="section" id="education">
        <div class="container">
          <div class="section-head">
            <div class="section-head-left">
              <span class="eyebrow">Academic Background</span>
              <h2 class="section-title">Education &amp; Certifications</h2>
            </div>
          </div>

          <div class="edu-certs-grid reveal">
            <div class="timeline">
              ${education
                .map(
                  (e) => `
                <div class="timeline-item">
                  <h4>${esc(e.degree)}</h4>
                  <div class="inst">${esc(e.institution)}</div>
                  <div class="meta">
                    <span>${esc(e.period)}</span>
                    ${e.meta ? `<span class="badge badge-gold" style="padding:1px 8px;">${esc(e.meta)}</span>` : ''}
                    <span>${esc(e.location)}</span>
                  </div>
                  <p>${esc(e.note)}</p>
                </div>`
                )
                .join('')}
            </div>

            <div class="cert-list">
              ${certifications
                .map(
                  (c) => `
                <div class="cert-item">
                  <div>
                    <h4>${esc(c.title)}</h4>
                    <div class="issuer">${esc(c.issuer)}</div>
                  </div>
                  <div class="date">${esc(c.date)}</div>
                </div>`
                )
                .join('')}
            </div>
          </div>
        </div>
      </section>

      <!-- ================= CONTACT & REAL-TIME GUESTBOOK ================= -->
      <section class="section section-alt" id="connect">
        <div class="container">
          <div class="section-head">
            <div class="section-head-left">
              <span class="eyebrow">Let's Collaborate</span>
              <h2 class="section-title">Direct Inbox &amp; Live Guestbook</h2>
              <p class="section-desc">
                Feel free to send a direct message for opportunities or collaborations, or leave a quick note in the guestbook.
              </p>
            </div>
          </div>

          <div class="connect-grid reveal">
            <!-- Real Contact Form -->
            <div class="card">
              <h3 style="font-size:1.15rem;font-weight:700;margin-bottom:4px;">Send a Message</h3>
              <p style="font-size:13px;color:var(--text-secondary);margin-bottom:18px;">Open to internships, full-time SWE roles, and ML research collaborations.</p>

              <form id="contact-form" novalidate>
                <input class="honeypot" type="text" name="website" tabindex="-1" autocomplete="off">
                <div class="form-grid-2">
                  <div class="field">
                    <label for="msg-name">Name</label>
                    <input id="msg-name" name="name" class="input" placeholder="Your name" required>
                  </div>
                  <div class="field">
                    <label for="msg-email">Email</label>
                    <input id="msg-email" name="email" type="email" class="input" placeholder="you@company.com" required>
                  </div>
                </div>
                <div class="field">
                  <label for="msg-subject">Subject</label>
                  <input id="msg-subject" name="subject" class="input" placeholder="Internship / Collaboration / Feedback">
                </div>
                <div class="field">
                  <label for="msg-body">Message</label>
                  <textarea id="msg-body" name="message" class="textarea" placeholder="Write your message here..." required></textarea>
                </div>
                <button type="submit" class="btn btn-primary" style="width:100%;">${I.send}<span>Send to Real-Time Inbox</span></button>
                <div id="contact-feedback" class="form-feedback"></div>
              </form>

              <div class="contact-links-grid">
                <div class="contact-chip">
                  <div class="contact-chip-main">
                    <div class="lbl">Email</div>
                    <div class="val" title="${esc(profile.email)}">${esc(profile.email)}</div>
                  </div>
                  <button class="icon-btn" data-copy="${esc(profile.email)}" data-copy-lbl="Email" aria-label="Copy email">${I.copy}</button>
                </div>
                <div class="contact-chip">
                  <div class="contact-chip-main">
                    <div class="lbl">Phone</div>
                    <div class="val">${esc(profile.phone)}</div>
                  </div>
                  <button class="icon-btn" data-copy="${esc(profile.phone)}" data-copy-lbl="Phone" aria-label="Copy phone">${I.copy}</button>
                </div>
              </div>
            </div>

            <!-- Real-Time Guestbook -->
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:8px;">
                <h3 style="font-size:1.15rem;font-weight:700;">Live Guestbook</h3>
                <span class="badge badge-emerald">${I.radio} <span id="gb-count">${guestbook.length}</span> notes</span>
              </div>
              <p style="font-size:13px;color:var(--text-secondary);margin-bottom:16px;">Leave a public note — appears instantaneously on every open browser.</p>

              <form id="guestbook-form" novalidate>
                <input class="honeypot" type="text" name="website" tabindex="-1" autocomplete="off">
                <div class="form-grid-2">
                  <div class="field">
                    <label for="gb-name">Your Name</label>
                    <input id="gb-name" name="name" class="input" placeholder="e.g. Adiba" required maxlength="60">
                  </div>
                  <div class="field">
                    <label for="gb-role">Role</label>
                    <select id="gb-role" name="role" class="select">
                      <option value="Visitor">Visitor</option>
                      <option value="Recruiter">Recruiter</option>
                      <option value="Engineer">Engineer</option>
                      <option value="Student">Student</option>
                      <option value="Mentor">Mentor</option>
                    </select>
                  </div>
                </div>
                <div class="field">
                  <label for="gb-message">Short Note</label>
                  <input id="gb-message" name="message" class="input" placeholder="Say hello or share quick feedback..." required maxlength="320">
                </div>
                <button type="submit" class="btn btn-secondary" style="width:100%;">${I.msg}<span>Post Live Note</span></button>
                <div id="gb-feedback" class="form-feedback"></div>
              </form>

              <div class="gb-list" id="gb-list">
                ${renderGuestbookItems(guestbook)}
              </div>
            </div>
          </div>
        </div>
      </section>
    `;

    bindDynamicEvents();
    observeReveals();
    initScrollSpy();
  }

  function renderGitHubCard(gh) {
    const isLive = gh.cacheSource === 'live';
    const featuredIds = ['agrixpert', 'cse-networking-portal', 'bank-management-system', 'womenshield'];
    const liveRepoMap = new Map((gh.repos || []).map((r) => [String(r.name || '').toLowerCase(), r]));
    const bestFour = featuredIds
      .map((id) => state.data.projects.find((p) => p.id === id))
      .filter(Boolean)
      .map((p) => {
        const liveRepo = liveRepoMap.get(String(p.repoName || '').toLowerCase());
        return {
          name: p.title,
          shortName: p.repoName,
          description: p.tagline,
          htmlUrl: p.github,
          liveUrl: p.live || liveRepo?.homepage || null,
          language: liveRepo?.language || p.tech[0],
          stars: liveRepo?.stars ?? 0,
          forks: liveRepo?.forks ?? 0,
        };
      });

    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="width:20px;height:20px;display:inline-flex;">${I.github}</span>
            <div>
              <strong style="font-size:15px;">github.com/${esc(gh.profile.login)}</strong>
              <div class="mono muted" style="font-size:11px;">Updated ${esc(relTime(gh.fetchedAt))}</div>
            </div>
          </div>
          <span class="badge ${isLive ? 'badge-emerald' : 'badge-cyan'}">${isLive ? '● Live GitHub API' : 'Verified Snapshot'}</span>
        </div>

        <div class="pulse-subgrid">
          <div class="mini-stat">
            <div class="val">${gh.profile.publicRepos ?? gh.repos.length}</div>
            <div class="lbl">Public Repos</div>
          </div>
          <div class="mini-stat">
            <div class="val">${gh.totalStars ?? 0}</div>
            <div class="lbl">Total Stars</div>
          </div>
          <div class="mini-stat">
            <div class="val">${gh.profile.followers !== null && gh.profile.followers !== undefined ? gh.profile.followers : '—'}</div>
            <div class="lbl">Followers</div>
          </div>
        </div>

        <div style="font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);">Language Distribution</div>
        <div class="lang-bar">
          ${(gh.languages || []).map((l) => `<div title="${esc(l.name)}: ${l.percent}%" style="width:${l.percent}%;background:${esc(l.color)};"></div>`).join('')}
        </div>
        <div class="lang-legend">
          ${(gh.languages || []).map((l) => `<span><i class="lang-swatch" style="background:${esc(l.color)};"></i>${esc(l.name)} <strong class="mono">${l.percent}%</strong></span>`).join('')}
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;margin-bottom:8px;">
          <span style="font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase;letter-spacing:0.04em;">Top 4 Shareable Projects</span>
        </div>
        <div class="repo-mini-list" style="margin-top:0;">
          ${bestFour
            .map(
              (r) => `
            <div class="repo-mini">
              <div class="repo-mini-top">
                <a class="repo-mini-name" href="${safeUrl(r.htmlUrl)}" target="_blank" rel="noopener noreferrer" title="${esc(r.name)}">${esc(r.shortName)}</a>
                ${r.liveUrl ? `<a class="badge badge-emerald" style="font-size:10px;padding:1px 7px;" href="${safeUrl(r.liveUrl)}" target="_blank" rel="noopener noreferrer">Live ↗</a>` : ''}
              </div>
              <div class="repo-mini-desc">${esc(r.description)}</div>
              <div class="repo-mini-meta" style="justify-content:space-between;">
                <span style="display:inline-flex;gap:8px;align-items:center;">
                  ${r.language ? `<span>${esc(r.language)}</span>` : ''}
                  <span>★ ${r.stars}</span>
                  <span>⑂ ${r.forks}</span>
                </span>
                <a href="${safeUrl(r.htmlUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent);font-weight:600;">GitHub</a>
              </div>
            </div>`
            )
            .join('')}
        </div>
      </div>`;
  }

  function renderActivityCard(activity, stats) {
    const iconFor = (type) => {
      if (type === 'like') return I.heart;
      if (type === 'endorse') return I.award;
      if (type === 'guestbook') return I.msg;
      if (type === 'message') return I.mail;
      if (type === 'sync') return I.refresh;
      return I.bolt;
    };
    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <h3 style="font-size:15px;font-weight:700;">Live Activity Stream</h3>
          <span class="badge badge-emerald">${I.radio} SSE</span>
        </div>
        <div style="margin-top:12px;">
          <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:10.5px;color:var(--text-muted);">
            <span>Daily Visits (last 14d)</span>
            <span>${stats.totalViews} total</span>
          </div>
          ${window.CHARTS.renderMiniBars(stats.daily)}
        </div>
        <div class="feed-list" id="feed-list">
          ${
            activity.length
              ? activity
                  .map(
                    (a) => `
                <div class="feed-item">
                  <div class="feed-icon">${iconFor(a.type)}</div>
                  <div class="feed-text">
                    <div><strong>${esc(a.actor)}</strong> — ${esc(a.summary)}</div>
                    <div class="feed-time">${esc(relTime(a.createdAt))}</div>
                  </div>
                </div>`
                  )
                  .join('')
              : `<div style="font-size:12.5px;color:var(--text-muted);padding:18px 0;text-align:center;">No live events yet. Like a project or post a guestbook note to watch events stream live!</div>`
          }
        </div>
      </div>`;
  }

  function renderPaperCard(r) {
    const like = state.data.likes[r.id] || { count: 0, liked: false };
    const hasMedia = Array.isArray(r.images) && r.images.length > 0;
    return `
      <article class="paper-card reveal ${hasMedia ? '' : 'no-media'}" style="--paper-accent:${esc(r.accent)};">
        <div>
          <div class="paper-meta">
            <span class="badge ${r.status === 'Accepted' ? 'badge-gold' : 'badge-cyan'}">${r.status === 'Accepted' ? '★ Accepted' : esc(r.status)}</span>
            <span class="badge">${esc(r.venueShort)}</span>
            <span class="mono muted" style="font-size:11.5px;">${esc(r.locationDate)}</span>
          </div>
          <h3 class="paper-title">${esc(r.title)}</h3>
          <div class="paper-authors"><strong>Authors:</strong> ${esc(r.authors)}</div>
          <div class="paper-venue">${esc(r.venue)}</div>
          <p class="paper-summary">${esc(r.summary)}</p>

          <div class="paper-metrics">
            ${r.metrics.map((m) => `<div class="paper-metric"><div class="val">${esc(m.value)}</div><div class="lbl">${esc(m.label)}</div></div>`).join('')}
          </div>

          <div class="paper-tags">
            ${r.tags.map((t) => `<span class="tech-tag">${esc(t)}</span>`).join('')}
          </div>

          <div class="paper-actions">
            <a href="${safeUrl(r.github)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">${I.github}<span>Paper &amp; Code Repo</span></a>
            <button class="like-btn ${like.liked ? 'liked' : ''}" data-like="${esc(r.id)}" aria-label="Appreciate research paper">
              ${I.heart}<span class="like-cnt">${like.count}</span>
            </button>
          </div>
        </div>

        ${
          hasMedia
            ? `<div class="paper-media">
                ${r.images
                  .map(
                    (img) => `
                  <div class="paper-thumb" data-lightbox="${esc(img.src)}" data-caption="${esc(img.caption)}">
                    <img src="${esc(img.src)}" alt="${esc(img.caption)}" loading="lazy">
                    <div class="paper-thumb-cap">${esc(img.caption)}</div>
                  </div>`
                  )
                  .join('')}
              </div>`
            : ''
        }
      </article>`;
  }

  function renderProjectsGrid() {
    const q = state.search.trim().toLowerCase();
    const list = state.data.projects.filter((p) => {
      const catOk = state.filter === 'All' || p.category === state.filter;
      const searchOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.tech.some((t) => t.toLowerCase().includes(q));
      return catOk && searchOk;
    });

    if (!list.length) {
      return `<div style="grid-column:1/-1;text-align:center;padding:48px 0;color:var(--text-muted);">No matching projects found for "${esc(state.search)}".</div>`;
    }

    return list
      .map((p) => {
        const like = state.data.likes[p.id] || { count: 0, liked: false };
        return `
        <article class="project-card" style="--proj-accent:${esc(p.accent)};">
          <div class="project-card-top">
            <div>
              <span class="badge badge-accent" style="margin-bottom:8px;">${esc(p.category)}</span>
              <h3 class="project-title" data-open-proj="${esc(p.id)}">${esc(p.title)}</h3>
            </div>
            ${p.featured ? `<span class="badge badge-gold" style="font-size:10px;">Featured</span>` : ''}
          </div>
          ${
            p.image
              ? `<div class="project-preview" data-open-proj="${esc(p.id)}"><img src="${esc(p.image)}" alt="${esc(p.title)} preview" loading="lazy"></div>`
              : ''
          }
          <p class="project-tagline">${esc(p.tagline)}</p>
          <div class="tech-row">
            ${p.tech.slice(0, 5).map((t) => `<span class="tech-tag">${esc(t)}</span>`).join('')}
          </div>
          <div class="project-footer">
            <div class="project-links">
              <button class="btn btn-ghost btn-xs" data-open-proj="${esc(p.id)}">Details</button>
              <a class="btn btn-secondary btn-xs" href="${safeUrl(p.github)}" target="_blank" rel="noopener noreferrer">${I.github}<span>Code</span></a>
              ${p.live ? `<a class="btn btn-primary btn-xs" href="${safeUrl(p.live)}" target="_blank" rel="noopener noreferrer">${I.external}<span>Live</span></a>` : ''}
            </div>
            <button class="like-btn ${like.liked ? 'liked' : ''}" data-like="${esc(p.id)}" aria-label="Like ${esc(p.title)}">
              ${I.heart}<span class="like-cnt">${like.count}</span>
            </button>
          </div>
        </article>`;
      })
      .join('');
  }

  function renderCPCards(cp) {
    const cf = cp.codeforces;
    const cc = cp.codechef;
    return `
      <div class="card cp-card">
        <div class="cp-head">
          <div>
            <div class="cp-platform">Codeforces</div>
            <div class="cp-handle">@${esc(cf.handle)} · ${esc(relTime(cf.fetchedAt))}</div>
          </div>
          <span class="badge ${cf.cacheSource === 'live' ? 'badge-emerald' : 'badge-cyan'}">${cf.cacheSource === 'live' ? '● Live API' : 'Snapshot'}</span>
        </div>
        <div class="cp-metrics">
          <div class="cp-metric"><div class="val" style="color:var(--cyan);">${cf.rating}</div><div class="lbl">Current Rating</div></div>
          <div class="cp-metric"><div class="val">${cf.maxRating}</div><div class="lbl">Peak Rating</div></div>
          <div class="cp-metric"><div class="val">${cf.solvedCount}+</div><div class="lbl">Solved</div></div>
        </div>
        <div class="chart-box">
          <div class="chart-title"><span>Rating History</span><span>${cf.contestsCount || 0} contests</span></div>
          ${window.CHARTS.renderRatingSparkline(cf.history, { maxRating: cf.maxRating })}
        </div>
        <a href="${safeUrl(cf.profileUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">${I.codeforces}<span>Open Codeforces Profile</span></a>
      </div>

      <div class="card cp-card">
        <div class="cp-head">
          <div>
            <div class="cp-platform">CodeChef</div>
            <div class="cp-handle">@${esc(cc.handle)} · ${esc(cc.division)}</div>
          </div>
          <span class="badge badge-gold">${esc(cc.stars)} Verified</span>
        </div>
        <div class="cp-metrics">
          <div class="cp-metric"><div class="val" style="color:var(--gold);">${cc.maxRating}</div><div class="lbl">Peak Rating</div></div>
          <div class="cp-metric"><div class="val">${esc(cc.stars)}</div><div class="lbl">Tier</div></div>
          <div class="cp-metric"><div class="val">${cc.solvedCount}+</div><div class="lbl">Solved</div></div>
        </div>
        <div class="chart-box">
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.6;">
            Strong contest track record across CodeChef Starters &amp; Cook-Offs with <strong style="color:var(--text);">${cc.solvedCount}+ solved problems</strong> and a verified <strong style="color:var(--gold);">${cc.maxRating} (${esc(cc.stars)})</strong> peak rating.
          </div>
        </div>
        <a href="${safeUrl(cc.profileUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">${I.codechef}<span>Open CodeChef Profile</span></a>
      </div>`;
  }

  function renderEndorseButtons(list) {
    return list
      .map(
        (t) => `
      <button class="endorse-btn ${t.endorsed ? 'endorsed' : ''}" data-endorse="${esc(t.id)}">
        <span>${esc(t.label)}</span>
        <span class="cnt">${t.count}</span>
      </button>`
      )
      .join('');
  }

  function renderGuestbookItems(entries) {
    if (!entries.length) {
      return '<div style="text-align:center;color:var(--text-muted);font-size:13px;padding:24px 0;">Be the first to sign the real-time guestbook!</div>';
    }
    return entries
      .map(
        (e) => `
      <div class="gb-item" data-gb-id="${e.id}">
        <div class="gb-head">
          <span class="gb-name">${esc(e.name)}</span>
          <span class="badge" style="font-size:10px;padding:1px 7px;">${esc(e.role)}</span>
        </div>
        <div class="gb-msg">${esc(e.message)}</div>
        <div class="gb-time">${esc(relTime(e.createdAt))}</div>
      </div>`
      )
      .join('');
  }

  // Bind all interactive events
  function bindDynamicEvents() {
    // Terminal tabs & CLI
    document.querySelectorAll('.term-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.term-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        state.termTab = tab.dataset.tab;
        document.getElementById('term-code').innerHTML = SNIPPETS[state.termTab];
      });
    });

    const termInput = document.getElementById('term-input');
    termInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const val = termInput.value;
        termInput.value = '';
        runTerminalCmd(val);
      }
    });

    // Live Sync Button
    document.getElementById('sync-btn')?.addEventListener('click', triggerSync);

    // Filters & search
    document.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filter = btn.dataset.filter;
        document.querySelectorAll('.filter-pill').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('projects-grid').innerHTML = renderProjectsGrid();
        bindProjectCardActions();
      });
    });

    const searchInput = document.getElementById('proj-search');
    searchInput?.addEventListener('input', () => {
      state.search = searchInput.value;
      document.getElementById('projects-grid').innerHTML = renderProjectsGrid();
      bindProjectCardActions();
    });

    bindProjectCardActions();

    // Lightbox for research images
    document.querySelectorAll('[data-lightbox]').forEach((el) => {
      el.addEventListener('click', () => openLightbox(el.dataset.lightbox, el.dataset.caption));
    });

    // Endorse buttons
    document.querySelectorAll('[data-endorse]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await api('/api/endorsements', {
            method: 'POST',
            body: JSON.stringify({ topicId: btn.dataset.endorse }),
          });
          const item = state.data.endorsements.find((e) => e.id === res.id);
          if (item) {
            item.count = res.count;
            item.endorsed = res.endorsed;
          }
          btn.classList.toggle('endorsed', res.endorsed);
          btn.querySelector('.cnt').textContent = res.count;
          toast(res.endorsed ? `Endorsed ${res.label}!` : `Removed endorsement for ${res.label}`);
        } catch (err) {
          toast(err.message, 'err');
        }
      });
    });

    // Copy buttons
    document.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.copy, btn.dataset.copyLbl || 'Value'));
    });

    // Contact form
    const cForm = document.getElementById('contact-form');
    cForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fb = document.getElementById('contact-feedback');
      const btn = cForm.querySelector('button[type="submit"]');
      const fd = new FormData(cForm);
      btn.disabled = true;
      fb.className = 'form-feedback';
      try {
        const res = await api('/api/messages', {
          method: 'POST',
          body: JSON.stringify({
            name: fd.get('name'),
            email: fd.get('email'),
            subject: fd.get('subject'),
            message: fd.get('message'),
            website: fd.get('website'),
          }),
        });
        cForm.reset();
        fb.className = 'form-feedback ok';
        fb.textContent = res.message;
        toast('Message saved & delivered live!');
      } catch (err) {
        fb.className = 'form-feedback err';
        fb.textContent = err.message;
      } finally {
        btn.disabled = false;
      }
    });

    // Guestbook form
    const gForm = document.getElementById('guestbook-form');
    gForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fb = document.getElementById('gb-feedback');
      const btn = gForm.querySelector('button[type="submit"]');
      const fd = new FormData(gForm);
      btn.disabled = true;
      fb.className = 'form-feedback';
      try {
        await api('/api/guestbook', {
          method: 'POST',
          body: JSON.stringify({
            name: fd.get('name'),
            role: fd.get('role'),
            message: fd.get('message'),
            website: fd.get('website'),
          }),
        });
        gForm.reset();
        fb.className = 'form-feedback ok';
        fb.textContent = 'Posted live to the guestbook!';
      } catch (err) {
        fb.className = 'form-feedback err';
        fb.textContent = err.message;
      } finally {
        btn.disabled = false;
      }
    });
  }

  function bindProjectCardActions() {
    document.querySelectorAll('[data-open-proj]').forEach((el) => {
      el.addEventListener('click', () => openProjectModal(el.dataset.openProj));
    });
    document.querySelectorAll('[data-like]').forEach((btn) => {
      if (btn.dataset.bound === '1') return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        try {
          const res = await api(`/api/projects/${encodeURIComponent(btn.dataset.like)}/like`, {
            method: 'POST',
          });
          state.data.likes[res.projectId] = { count: res.count, liked: res.liked };
          document.querySelectorAll(`[data-like="${res.projectId}"]`).forEach((b) => {
            b.classList.toggle('liked', res.liked);
            const cnt = b.querySelector('.like-cnt');
            if (cnt) cnt.textContent = res.count;
          });
        } catch (err) {
          toast(err.message, 'err');
        }
      });
    });
  }

  async function triggerSync() {
    const btn = document.getElementById('sync-btn');
    if (btn) btn.disabled = true;
    try {
      const res = await api('/api/sync', { method: 'POST' });
      state.data.github = res.github;
      state.data.cp = res.cp;
      updateLiveSections();
      toast(`Synced — GitHub: ${res.results.github} · Codeforces: ${res.results.codeforces}`);
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function updateLiveSections() {
    const pulse = document.getElementById('pulse-container');
    if (pulse) {
      pulse.innerHTML = `${renderGitHubCard(state.data.github)}${renderActivityCard(state.data.activity, state.data.stats)}`;
    }
    const cpBox = document.getElementById('cp-cards');
    if (cpBox) cpBox.innerHTML = renderCPCards(state.data.cp);
    const totalSolved = (state.data.cp.codeforces.solvedCount || 602) + (state.data.cp.codechef.solvedCount || 987);
    const sEl = document.getElementById('kpi-solved');
    if (sEl) sEl.textContent = `${totalSolved.toLocaleString()}+`;
    const rEl = document.getElementById('kpi-repos');
    if (rEl) rEl.textContent = state.data.github.profile.publicRepos || state.data.github.repos.length;
  }

  // Modals
  function openProjectModal(projectId) {
    const p = state.data.projects.find((x) => x.id === projectId);
    if (!p) return;
    const like = state.data.likes[p.id] || { count: 0, liked: false };
    const modal = document.getElementById('modal-content');
    modal.innerHTML = `
      <button class="modal-close" id="modal-close-btn" aria-label="Close modal">${I.close}</button>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <span class="badge badge-accent">${esc(p.category)}</span>
        <span class="badge">${esc(p.year)}</span>
        ${p.featured ? `<span class="badge badge-gold">Featured Project</span>` : ''}
      </div>
      <h2 style="font-size:1.65rem;font-weight:800;letter-spacing:-0.025em;">${esc(p.title)}</h2>
      <p style="color:var(--accent);font-weight:600;font-size:14px;margin:6px 0 14px;">${esc(p.tagline)}</p>
      ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.title)}" class="modal-img"><div style="font-size:12px;color:var(--text-muted);margin-bottom:14px;">${esc(p.imageCaption || '')}</div>` : ''}
      <p style="font-size:14.5px;color:var(--text-secondary);line-height:1.7;margin-bottom:14px;">${esc(p.description)}</p>
      <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:var(--r-sm);padding:12px 14px;margin-bottom:16px;font-size:13.5px;">
        <strong style="color:var(--text);">Problem Solved:</strong> <span class="secondary">${esc(p.problemSolved)}</span>
      </div>
      <h4 style="font-size:13px;font-family:var(--font-mono);color:var(--text-muted);text-transform:uppercase;margin-bottom:8px;">Key Engineering Highlights</h4>
      <ul style="display:flex;flex-direction:column;gap:7px;margin-bottom:18px;">
        ${p.highlights.map((h) => `<li style="display:flex;gap:8px;font-size:13.5px;color:var(--text-secondary);"><span style="color:var(--emerald);width:16px;flex-shrink:0;">${I.check}</span><span>${esc(h)}</span></li>`).join('')}
      </ul>
      <div class="tech-row" style="margin-bottom:20px;">
        ${p.tech.map((t) => `<span class="tech-tag">${esc(t)}</span>`).join('')}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-top:1px solid var(--border);padding-top:16px;">
        <a href="${safeUrl(p.github)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">${I.github}<span>GitHub Repository</span></a>
        ${p.live ? `<a href="${safeUrl(p.live)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">${I.external}<span>Open Live Demo</span></a>` : ''}
        ${p.extraLink ? `<a href="${safeUrl(p.extraLink.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">${I.download}<span>${esc(p.extraLink.label)}</span></a>` : ''}
        <button class="like-btn ${like.liked ? 'liked' : ''}" data-like="${esc(p.id)}" style="margin-left:auto;">${I.heart}<span class="like-cnt">${like.count}</span></button>
      </div>
    `;
    showModal();
    bindProjectCardActions();
  }

  function openLightbox(src, caption) {
    const modal = document.getElementById('modal-content');
    modal.innerHTML = `
      <button class="modal-close" id="modal-close-btn" aria-label="Close image">${I.close}</button>
      <img src="${safeUrl(src)}" alt="${esc(caption)}" class="modal-img" style="margin-top:0;">
      <div style="font-size:13px;color:var(--text-secondary);margin-top:8px;">${esc(caption)}</div>
    `;
    showModal();
  }

  function showModal() {
    const bg = document.getElementById('modal-backdrop');
    bg.classList.remove('hidden');
    bg.setAttribute('aria-hidden', 'false');
    document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
  }

  function closeModal() {
    const bg = document.getElementById('modal-backdrop');
    bg.classList.add('hidden');
    bg.setAttribute('aria-hidden', 'true');
  }

  // Command Palette (Ctrl+K)
  function buildCommandItems() {
    const items = [
      { label: 'Live GitHub & Activity Pulse', kind: 'Section', run: () => location.hash = '#pulse' },
      { label: 'Research & IEEE CSDE 2026 Paper', kind: 'Section', run: () => location.hash = '#research' },
      { label: 'Projects Showcase', kind: 'Section', run: () => location.hash = '#projects' },
      { label: 'Competitive Programming & ICPC', kind: 'Section', run: () => location.hash = '#cp' },
      { label: 'Skills & Technologies', kind: 'Section', run: () => location.hash = '#skills' },
      { label: 'Education & Certifications', kind: 'Section', run: () => location.hash = '#education' },
      { label: 'Direct Inbox & Live Guestbook', kind: 'Section', run: () => location.hash = '#connect' },
      { label: 'Sync Live GitHub & Codeforces Now', kind: 'Action', run: () => triggerSync() },
      { label: 'Open Admin Console (Inbox)', kind: 'Action', run: () => openAdminDrawer() },
      { label: 'Toggle Dark / Light Theme', kind: 'Action', run: () => document.getElementById('theme-toggle').click() },
      { label: 'Copy Email Address', kind: 'Action', run: () => copyText(state.data.profile.email, 'Email') },
    ];
    for (const p of state.data.projects) {
      items.push({ label: p.title, kind: 'Project', run: () => openProjectModal(p.id) });
    }
    return items;
  }

  function openCmd() {
    if (!state.data) return;
    document.getElementById('cmd-backdrop').classList.remove('hidden');
    const inp = document.getElementById('cmd-input');
    inp.value = '';
    renderCmd('');
    setTimeout(() => inp.focus(), 20);
  }

  function closeCmd() {
    document.getElementById('cmd-backdrop').classList.add('hidden');
  }

  function renderCmd(query) {
    const q = query.trim().toLowerCase();
    const all = buildCommandItems();
    state.cmdItems = all.filter((it) => !q || it.label.toLowerCase().includes(q) || it.kind.toLowerCase().includes(q));
    state.cmdIndex = 0;
    const box = document.getElementById('cmd-results');
    box.innerHTML = state.cmdItems.length
      ? state.cmdItems
          .map((it, idx) => `<button class="cmd-item ${idx === 0 ? 'selected' : ''}" data-cmd-idx="${idx}"><span>${esc(it.label)}</span><span class="kind">${esc(it.kind)}</span></button>`)
          .join('')
      : '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:13px;">No results found</div>';
    box.querySelectorAll('[data-cmd-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const it = state.cmdItems[Number(btn.dataset.cmdIdx)];
        closeCmd();
        it?.run();
      });
    });
  }

  // Admin Inbox & Moderation Drawer
  async function openAdminDrawer() {
    document.getElementById('admin-backdrop').classList.remove('hidden');
    const drawer = document.getElementById('admin-drawer');
    drawer.innerHTML = '<div style="color:var(--text-muted);font-size:13px;">Checking admin session...</div>';
    try {
      state.adminStatus = await api('/api/admin/status');
      if (!state.adminStatus.configured) {
        renderAdminSetup(drawer);
      } else if (!state.adminStatus.authenticated) {
        renderAdminLogin(drawer);
      } else {
        await loadAdminDashboard(drawer);
      }
    } catch (err) {
      drawer.innerHTML = `<div style="color:var(--rose);font-size:13px;">${esc(err.message)}</div>`;
    }
  }

  function closeAdminDrawer() {
    document.getElementById('admin-backdrop').classList.add('hidden');
  }

  function adminDrawerHeader(title) {
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div>
          <h3 style="font-size:1.15rem;font-weight:800;">${esc(title)}</h3>
          <div class="mono muted" style="font-size:11px;">Portfolio Backend Console</div>
        </div>
        <button class="icon-btn" id="admin-close-btn" aria-label="Close drawer">${I.close}</button>
      </div>`;
  }

  function renderAdminSetup(drawer) {
    drawer.innerHTML = `
      ${adminDrawerHeader('First-Time Admin Setup')}
      <p style="font-size:13px;color:var(--text-secondary);">No admin account exists yet. Create your private password to unlock the real-time contact inbox, guestbook moderation, and live announcements.</p>
      <form id="admin-setup-form">
        <div class="field"><label>Email</label><input class="input" name="email" type="email" value="${esc(state.data?.profile.email || '')}" required></div>
        <div class="field"><label>Password (min 8 chars)</label><input class="input" name="password" type="password" minlength="8" required placeholder="Choose a strong password"></div>
        <button class="btn btn-primary" style="width:100%;" type="submit">Initialize Admin Console</button>
        <div id="admin-err" class="form-feedback"></div>
      </form>`;
    document.getElementById('admin-close-btn').addEventListener('click', closeAdminDrawer);
    document.getElementById('admin-setup-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const errBox = document.getElementById('admin-err');
      try {
        await api('/api/admin/setup', { method: 'POST', body: JSON.stringify({ email: fd.get('email'), password: fd.get('password') }) });
        reconnectSSE();
        await loadAdminDashboard(drawer);
        toast('Admin console initialized!');
      } catch (err) {
        errBox.className = 'form-feedback err';
        errBox.textContent = err.message;
      }
    });
  }

  function renderAdminLogin(drawer) {
    drawer.innerHTML = `
      ${adminDrawerHeader('Admin Sign In')}
      <p style="font-size:13px;color:var(--text-secondary);">Sign in to read persisted contact messages, moderate the guestbook, and push live announcements.</p>
      <form id="admin-login-form">
        <div class="field"><label>Email</label><input class="input" name="email" type="email" value="${esc(state.data?.profile.email || '')}" required></div>
        <div class="field"><label>Password</label><input class="input" name="password" type="password" required></div>
        <button class="btn btn-primary" style="width:100%;" type="submit">Sign In</button>
        <div id="admin-err" class="form-feedback"></div>
      </form>`;
    document.getElementById('admin-close-btn').addEventListener('click', closeAdminDrawer);
    document.getElementById('admin-login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const errBox = document.getElementById('admin-err');
      try {
        await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ email: fd.get('email'), password: fd.get('password') }) });
        reconnectSSE();
        await loadAdminDashboard(drawer);
        toast('Signed in as Admin');
      } catch (err) {
        errBox.className = 'form-feedback err';
        errBox.textContent = err.message;
      }
    });
  }

  async function loadAdminDashboard(drawer) {
    state.adminDash = await api('/api/admin/dashboard');
    const d = state.adminDash;
    drawer.innerHTML = `
      ${adminDrawerHeader('Admin Console')}
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
        <div class="mini-stat"><div class="val">${d.stats.liveViewers}</div><div class="lbl">Live Now</div></div>
        <div class="mini-stat"><div class="val">${d.stats.totalViews}</div><div class="lbl">Total Visits</div></div>
        <div class="mini-stat"><div class="val" style="color:var(--accent);">${d.unreadCount}</div><div class="lbl">Unread Msgs</div></div>
      </div>

      <div class="admin-tabs">
        <button class="btn btn-xs ${state.adminTab === 'messages' ? 'btn-primary' : 'btn-ghost'}" data-atab="messages">Inbox (${d.messages.length})</button>
        <button class="btn btn-xs ${state.adminTab === 'guestbook' ? 'btn-primary' : 'btn-ghost'}" data-atab="guestbook">Guestbook (${d.guestbook.length})</button>
        <button class="btn btn-xs ${state.adminTab === 'broadcast' ? 'btn-primary' : 'btn-ghost'}" data-atab="broadcast">Broadcast</button>
        <button class="btn btn-xs btn-ghost" id="admin-logout" style="margin-left:auto;">Sign Out</button>
      </div>

      <div id="admin-tab-body" style="display:flex;flex-direction:column;gap:10px;">
        ${renderAdminTabBody(d)}
      </div>`;

    document.getElementById('admin-close-btn').addEventListener('click', closeAdminDrawer);
    document.getElementById('admin-logout').addEventListener('click', async () => {
      await api('/api/admin/logout', { method: 'POST' });
      reconnectSSE();
      renderAdminLogin(drawer);
    });
    drawer.querySelectorAll('[data-atab]').forEach((b) => {
      b.addEventListener('click', () => {
        state.adminTab = b.dataset.atab;
        loadAdminDashboard(drawer);
      });
    });
    bindAdminActions(drawer);
  }

  function renderAdminTabBody(d) {
    if (state.adminTab === 'messages') {
      if (!d.messages.length) return '<div class="muted" style="font-size:13px;padding:18px 0;text-align:center;">No messages received yet.</div>';
      return d.messages
        .map(
          (m) => `
        <div class="admin-msg ${m.status === 'unread' ? 'unread' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <strong>${esc(m.name)}</strong>
            <span class="badge ${m.status === 'unread' ? 'badge-accent' : ''}">${esc(m.status)}</span>
          </div>
          <div class="mono muted" style="font-size:11px;">${esc(m.email)} · ${esc(relTime(m.createdAt))}</div>
          <div style="font-size:12.5px;font-weight:600;color:var(--accent);">${esc(m.subject)}</div>
          <p style="font-size:13px;color:var(--text-secondary);white-space:pre-wrap;">${esc(m.message)}</p>
          <div style="display:flex;gap:6px;margin-top:6px;">
            <button class="btn btn-xs btn-secondary" data-msg-toggle="${m.id}" data-next="${m.status === 'unread' ? 'read' : 'unread'}">Mark ${m.status === 'unread' ? 'Read' : 'Unread'}</button>
            <button class="btn btn-xs btn-ghost" data-msg-del="${m.id}">${I.trash}<span>Delete</span></button>
          </div>
        </div>`
        )
        .join('');
    }
    if (state.adminTab === 'guestbook') {
      if (!d.guestbook.length) return '<div class="muted" style="font-size:13px;padding:18px 0;text-align:center;">Guestbook is empty.</div>';
      return d.guestbook
        .map(
          (g) => `
        <div class="admin-msg">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>${esc(g.name)} <span class="badge">${esc(g.role)}</span></strong>
            <button class="btn btn-xs btn-ghost" data-gb-del="${g.id}">${I.trash}</button>
          </div>
          <p style="font-size:13px;color:var(--text-secondary);">${esc(g.message)}</p>
          <span class="mono muted" style="font-size:10.5px;">${esc(relTime(g.createdAt))}</span>
        </div>`
        )
        .join('');
    }
    return `
      <form id="broadcast-form">
        <div class="field">
          <label>Live Announcement (pushed instantly to all connected visitors)</label>
          <input class="input" name="message" placeholder="e.g. Just published our IEEE CSDE 2026 camera-ready code!" required minlength="3" maxlength="180">
        </div>
        <button class="btn btn-primary btn-sm" type="submit">${I.radio}<span>Broadcast Live</span></button>
      </form>`;
  }

  function bindAdminActions(drawer) {
    drawer.querySelectorAll('[data-msg-toggle]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await api(`/api/admin/messages/${btn.dataset.msgToggle}`, { method: 'PATCH', body: JSON.stringify({ status: btn.dataset.next }) });
        loadAdminDashboard(drawer);
      });
    });
    drawer.querySelectorAll('[data-msg-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await api(`/api/admin/messages/${btn.dataset.msgDel}`, { method: 'DELETE' });
        toast('Message deleted');
        loadAdminDashboard(drawer);
      });
    });
    drawer.querySelectorAll('[data-gb-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await api(`/api/admin/guestbook/${btn.dataset.gbDel}`, { method: 'DELETE' });
        toast('Guestbook note removed');
        loadAdminDashboard(drawer);
      });
    });
    drawer.querySelector('#broadcast-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = new FormData(e.target).get('message');
      try {
        await api('/api/admin/broadcast', { method: 'POST', body: JSON.stringify({ message: text }) });
        e.target.reset();
        toast('Live announcement broadcasted!');
      } catch (err) {
        toast(err.message, 'err');
      }
    });
  }

  // Real-Time Server-Sent Events (SSE)
  function connectSSE(trackView = true) {
    if (state.sse) {
      state.sse.close();
      state.sse = null;
    }
    const url = `/api/events?cid=${encodeURIComponent(clientId)}&view=${trackView ? '1' : '0'}`;
    const es = new EventSource(url);
    state.sse = es;
    const pill = document.getElementById('live-pill');

    es.onopen = () => pill.classList.add('connected');
    es.onerror = () => pill.classList.remove('connected');

    es.addEventListener('welcome', (e) => {
      const p = JSON.parse(e.data);
      updateViewNumbers(p.liveViewers, p.totalViews, p.todayViews);
    });

    es.addEventListener('presence', (e) => {
      const p = JSON.parse(e.data);
      const el = document.getElementById('live-viewers');
      if (el) el.textContent = p.liveViewers;
      if (state.data) state.data.stats.liveViewers = p.liveViewers;
    });

    es.addEventListener('views', (e) => {
      const p = JSON.parse(e.data);
      updateViewNumbers(null, p.totalViews, p.todayViews);
    });

    es.addEventListener('project_like', (e) => {
      const p = JSON.parse(e.data);
      if (state.data?.likes[p.projectId]) {
        state.data.likes[p.projectId].count = p.count;
      }
      document.querySelectorAll(`[data-like="${p.projectId}"] .like-cnt`).forEach((el) => {
        el.textContent = p.count;
      });
    });

    es.addEventListener('endorsement', (e) => {
      const p = JSON.parse(e.data);
      const item = state.data?.endorsements.find((x) => x.id === p.id);
      if (item) item.count = p.count;
      const cnt = document.querySelector(`[data-endorse="${p.id}"] .cnt`);
      if (cnt) cnt.textContent = p.count;
    });

    es.addEventListener('guestbook_new', (e) => {
      const entry = JSON.parse(e.data);
      if (!state.data) return;
      if (state.data.guestbook.some((g) => g.id === entry.id)) return;
      state.data.guestbook.unshift(entry);
      const list = document.getElementById('gb-list');
      if (list) list.innerHTML = renderGuestbookItems(state.data.guestbook);
      const cnt = document.getElementById('gb-count');
      if (cnt) cnt.textContent = state.data.guestbook.length;
    });

    es.addEventListener('guestbook_delete', (e) => {
      const { id } = JSON.parse(e.data);
      if (!state.data) return;
      state.data.guestbook = state.data.guestbook.filter((g) => g.id !== id);
      const list = document.getElementById('gb-list');
      if (list) list.innerHTML = renderGuestbookItems(state.data.guestbook);
      const cnt = document.getElementById('gb-count');
      if (cnt) cnt.textContent = state.data.guestbook.length;
    });

    es.addEventListener('activity', (e) => {
      const act = JSON.parse(e.data);
      if (!state.data) return;
      state.data.activity.unshift(act);
      state.data.activity = state.data.activity.slice(0, 12);
      const pulse = document.getElementById('pulse-container');
      if (pulse) {
        const right = pulse.children[1];
        if (right) right.outerHTML = renderActivityCard(state.data.activity, state.data.stats);
      }
    });

    es.addEventListener('sync_update', (e) => {
      const p = JSON.parse(e.data);
      if (!state.data) return;
      state.data.github = p.github;
      state.data.cp = p.cp;
      updateLiveSections();
    });

    es.addEventListener('announcement', (e) => {
      const p = JSON.parse(e.data);
      const banner = document.getElementById('broadcast-banner');
      document.getElementById('broadcast-text').textContent = `${p.from}: ${p.text}`;
      banner.classList.remove('hidden');
    });

    es.addEventListener('admin_new_message', (e) => {
      const m = JSON.parse(e.data);
      toast(`New inbox message from ${m.name}`);
      if (!document.getElementById('admin-backdrop').classList.contains('hidden')) {
        loadAdminDashboard(document.getElementById('admin-drawer')).catch(() => {});
      }
    });
  }

  function reconnectSSE() {
    connectSSE(false);
  }

  function updateViewNumbers(live, total, today) {
    if (live !== null && live !== undefined) {
      const lv = document.getElementById('live-viewers');
      if (lv) lv.textContent = live;
      if (state.data) state.data.stats.liveViewers = live;
    }
    if (total !== undefined) {
      const tv = document.getElementById('kpi-views');
      if (tv) tv.textContent = total;
      if (state.data) state.data.stats.totalViews = total;
    }
    if (today !== undefined) {
      const td = document.getElementById('kpi-today');
      if (td) td.textContent = today;
      if (state.data) state.data.stats.todayViews = today;
    }
  }

  function observeReveals() {
    const els = document.querySelectorAll('.reveal');
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    els.forEach((el) => io.observe(el));
  }

  function initScrollSpy() {
    const links = document.querySelectorAll('.nav-link');
    const secs = document.querySelectorAll('section[id]');
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            links.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === `#${en.target.id}`));
          }
        });
      },
      { rootMargin: '-25% 0px -65% 0px' }
    );
    secs.forEach((s) => io.observe(s));
  }

  // Boot
  async function boot() {
    // Hydrate header icons
    document.getElementById('cmd-icon').innerHTML = I.search;
    document.getElementById('cmd-search-icon').innerHTML = I.search;
    document.getElementById('admin-open').innerHTML = I.lock;
    document.getElementById('menu-btn').innerHTML = I.menu;
    document.getElementById('broadcast-close').innerHTML = I.close;
    initTheme();

    // Header scroll shadow & mobile drawer
    const header = document.getElementById('site-header');
    window.addEventListener('scroll', () => header.classList.toggle('scrolled', window.scrollY > 24));

    const menuBtn = document.getElementById('menu-btn');
    const navLinks = document.getElementById('nav-links');
    menuBtn.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    navLinks.querySelectorAll('a').forEach((a) =>
      a.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      })
    );

    // Modals & Palette
    document.getElementById('cmd-open').addEventListener('click', openCmd);
    document.getElementById('admin-open').addEventListener('click', openAdminDrawer);
    document.getElementById('broadcast-close').addEventListener('click', () =>
      document.getElementById('broadcast-banner').classList.add('hidden')
    );

    document.getElementById('modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    });
    document.getElementById('cmd-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'cmd-backdrop') closeCmd();
    });
    document.getElementById('admin-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'admin-backdrop') closeAdminDrawer();
    });

    const cmdInput = document.getElementById('cmd-input');
    cmdInput.addEventListener('input', () => renderCmd(cmdInput.value));
    cmdInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!state.cmdItems.length) return;
        state.cmdIndex = (state.cmdIndex + (e.key === 'ArrowDown' ? 1 : -1) + state.cmdItems.length) % state.cmdItems.length;
        document.querySelectorAll('.cmd-item').forEach((el, i) => el.classList.toggle('selected', i === state.cmdIndex));
      } else if (e.key === 'Enter' && state.cmdItems[state.cmdIndex]) {
        const it = state.cmdItems[state.cmdIndex];
        closeCmd();
        it.run();
      }
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openCmd();
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        openAdminDrawer();
      } else if (e.key === 'Escape') {
        closeModal();
        closeCmd();
        closeAdminDrawer();
      }
    });

    // Fetch portfolio bootstrap data + connect real-time SSE
    try {
      state.data = await api('/api/portfolio');
      render();
      connectSSE(true);
    } catch (err) {
      document.getElementById('app-root').innerHTML = `
        <section class="hero"><div class="container" style="text-align:center;padding:80px 0;">
          <h2 style="margin-bottom:10px;">Backend Server Unavailable</h2>
          <p class="secondary">${esc(err.message)}</p>
        </div></section>`;
    }
  }

  boot();
})();
