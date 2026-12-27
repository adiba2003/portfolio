# Syeda Adiba Noshin — Real-Time Full-Stack Developer Portfolio

A modern, zero-dependency, **real-time developer portfolio** built with **Node.js**, built-in **SQLite (`node:sqlite`)**, **Server-Sent Events (SSE)**, and a refined dark/light editorial UI showcasing verified projects, **IEEE CSDE 2026** research, **ICPC** achievements, and live GitHub & Codeforces data.

---

## Highlights & Real-Time Backend Features

- **Zero External Dependencies** — Pure Node.js 22.5+ (`node:http`, `node:sqlite`, `node:crypto`), instant startup, zero `npm install` needed.
- **Live Presence & Visit Analytics (`GET /api/events`)** — Real-time connected viewer counter and daily visit graph persisted in SQLite and pushed over SSE.
- **Live GitHub & Codeforces Sync (`POST /api/sync`)** — Fetches live repos, stars, language breakdown, recent events for **`adiba2003`**, and live rating history/solved count for **`Adiba123`**. Caches in SQLite with automatic graceful fallback if offline or rate-limited.
- **Real Contact Form & Admin Inbox (`POST /api/messages`)** — Validated, sanitized, honeypot-protected, rate-limited inquiries stored persistently in SQLite and pushed live to the Admin Console.
- **Real-Time Project Likes, Skill Endorsements & Guestbook** — Changes sync immediately across all connected browser tabs via SSE.
- **First-Time Admin Console (`Ctrl+Shift+A` or Lock icon)** — Zero hardcoded passwords! Set your private password on first run to read/manage inbox messages, moderate the guestbook, and push live broadcast announcements.
- **Editorial Dark / Paper Light Theme + Command Palette (`Ctrl+K`) + Interactive Terminal**.
- **Authentic Research Visuals** — Real figures from the IEEE CSDE 2026 GNN paper, VulnScope CodeBERT studio, CIFAR-10 Grad-CAM, and VeriLens Fake News benchmarks.

---

## Quick Start (Windows PowerShell)

```powershell
cd portfolio
node server.js
```

Open **http://127.0.0.1:3000** in your browser.

### Scripts
```powershell
npm start      # Run server
npm run dev    # Auto-reload on file changes
npm test       # Run end-to-end smoke tests (REST + SQLite + SSE + Admin auth)
npm run reset-db
```

### Optional Environment Variables (`.env`)
Copy `.env.example` to `.env`:
- `PORT` (default `3000`)
- `GITHUB_TOKEN` (optional, lifts GitHub API rate limit from 60/hr to 5,000/hr)
- `ADMIN_PASSWORD` (optional, pre-seeds the admin account on first boot)

---

## Deploy on Render (Full Real-Time SSE + SQLite)

This project includes a production `Dockerfile` (`node:24-slim`) and `render.yaml`:
1. Push `portfolio/` to your GitHub repository (e.g. `adiba2003/portfolio`).
2. On [Render](https://render.com), click **New + → Blueprint** and connect the repository.
3. Render automatically builds the Docker image, sets `HOST=0.0.0.0`, monitors `/api/health`, and launches your live HTTPS URL.
4. *(Optional)* Switch the plan to `starter` and uncomment the `disk` section in `render.yaml` to persist SQLite data across redeploys.
