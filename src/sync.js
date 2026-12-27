'use strict';

const config = require('./config');
const db = require('./db');
const seed = require('./seed');
const realtime = require('./realtime');

const LANGUAGE_COLORS = {
  Python: '#3b82f6',
  JavaScript: '#eab308',
  TypeScript: '#06b6d4',
  Java: '#f97316',
  'C++': '#a855f7',
  C: '#64748b',
  'C#': '#8b5cf6',
  HTML: '#f43f5e',
  CSS: '#38bdf8',
  'Jupyter Notebook': '#fb923c',
  Shell: '#10b981',
  TeX: '#14b8a6',
};

let activeSyncPromise = null;

async function fetchJson(url, { headers = {}, timeoutMs = 9000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'syeda-adiba-noshin-portfolio/2.0',
        Accept: 'application/json',
        ...headers,
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchGitHubLive() {
  const username = encodeURIComponent(config.GITHUB_USERNAME);
  const headers = {};
  if (config.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${config.GITHUB_TOKEN}`;
  }

  const [profileRaw, reposRaw, eventsRaw] = await Promise.all([
    fetchJson(`https://api.github.com/users/${username}`, { headers }),
    fetchJson(`https://api.github.com/users/${username}/repos?sort=updated&per_page=100`, {
      headers,
    }),
    fetchJson(`https://api.github.com/users/${username}/events/public?per_page=12`, {
      headers,
    }).catch(() => []),
  ]);

  const ownRepos = Array.isArray(reposRaw) ? reposRaw.filter((r) => !r.fork) : [];
  const totalStars = ownRepos.reduce((sum, r) => sum + (Number(r.stargazers_count) || 0), 0);

  // Language distribution across non-fork repositories (weighted by repo size)
  const langBytes = new Map();
  for (const r of ownRepos) {
    if (!r.language) continue;
    const weight = Math.max(1, Number(r.size) || 1);
    langBytes.set(r.language, (langBytes.get(r.language) || 0) + weight);
  }
  const totalWeight = Array.from(langBytes.values()).reduce((a, b) => a + b, 0) || 1;
  const languages = Array.from(langBytes.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([name, w]) => ({
      name,
      percent: Math.max(1, Math.round((w / totalWeight) * 100)),
      color: LANGUAGE_COLORS[name] || '#6e7bff',
    }));

  const repos = ownRepos
    .sort((a, b) => {
      const starDiff = (b.stargazers_count || 0) - (a.stargazers_count || 0);
      if (starDiff !== 0) return starDiff;
      return new Date(b.pushed_at || b.updated_at).getTime() - new Date(a.pushed_at || a.updated_at).getTime();
    })
    .map((r) => ({
      name: r.name,
      description: r.description || '',
      htmlUrl: r.html_url,
      homepage: r.homepage || null,
      language: r.language || null,
      stars: Number(r.stargazers_count) || 0,
      forks: Number(r.forks_count) || 0,
      topics: Array.isArray(r.topics) ? r.topics.slice(0, 4) : [],
      updatedAt: r.pushed_at || r.updated_at || null,
    }));

  const recentEvents = Array.isArray(eventsRaw)
    ? eventsRaw.slice(0, 6).map((ev) => ({
        id: ev.id,
        type: ev.type,
        repo: ev.repo?.name || '',
        message: summarizeGitHubEvent(ev),
        createdAt: ev.created_at,
      }))
    : [];

  return {
    profile: {
      login: profileRaw.login || config.GITHUB_USERNAME,
      name: profileRaw.name || seed.PROFILE.name,
      bio: profileRaw.bio || seed.STATIC_GITHUB.profile.bio,
      avatarUrl: profileRaw.avatar_url || '/assets/profile.jpg',
      htmlUrl: profileRaw.html_url || seed.PROFILE.socials.github,
      publicRepos: Number(profileRaw.public_repos) || repos.length,
      followers: Number(profileRaw.followers) || 0,
      following: Number(profileRaw.following) || 0,
      location: profileRaw.location || seed.PROFILE.location,
    },
    repos,
    languages: languages.length ? languages : seed.STATIC_GITHUB.languages,
    recentEvents,
    totalStars,
    source: 'live',
    fetchedAt: new Date().toISOString(),
  };
}

function summarizeGitHubEvent(ev) {
  const repoShort = (ev.repo?.name || '').replace(`${config.GITHUB_USERNAME}/`, '');
  switch (ev.type) {
    case 'PushEvent': {
      const count = ev.payload?.size || ev.payload?.commits?.length || 1;
      return `Pushed ${count} commit${count > 1 ? 's' : ''} to ${repoShort}`;
    }
    case 'CreateEvent':
      return `Created ${ev.payload?.ref_type || 'item'} in ${repoShort}`;
    case 'ReleaseEvent':
      return `Released ${ev.payload?.release?.tag_name || 'new version'} on ${repoShort}`;
    case 'WatchEvent':
      return `Starred ${repoShort}`;
    case 'PullRequestEvent':
      return `${ev.payload?.action || 'Updated'} PR on ${repoShort}`;
    case 'IssuesEvent':
      return `${ev.payload?.action || 'Updated'} issue on ${repoShort}`;
    default:
      return `Activity on ${repoShort}`;
  }
}

async function fetchCodeforcesLive() {
  const handle = encodeURIComponent(config.CODEFORCES_HANDLE);
  const [infoRaw, ratingRaw, statusRaw] = await Promise.all([
    fetchJson(`https://codeforces.com/api/user.info?handles=${handle}`),
    fetchJson(`https://codeforces.com/api/user.rating?handle=${handle}`).catch(() => ({ result: [] })),
    fetchJson(`https://codeforces.com/api/user.status?handle=${handle}&from=1&count=2500`).catch(() => ({ result: [] })),
  ]);

  if (infoRaw.status !== 'OK' || !Array.isArray(infoRaw.result) || !infoRaw.result[0]) {
    throw new Error('Invalid Codeforces user.info response');
  }

  const u = infoRaw.result[0];
  const solvedSet = new Set();
  if (Array.isArray(statusRaw.result)) {
    for (const sub of statusRaw.result) {
      if (sub.verdict === 'OK' && sub.problem) {
        const key = `${sub.problem.contestId || 'p'}-${sub.problem.index || ''}-${sub.problem.name || ''}`;
        solvedSet.add(key);
      }
    }
  }

  const history = Array.isArray(ratingRaw.result)
    ? ratingRaw.result.slice(-24).map((r) => ({
        contestName: r.contestName,
        newRating: r.newRating,
        oldRating: r.oldRating,
        rank: r.rank,
        timestamp: r.ratingUpdateTimeSeconds * 1000,
      }))
    : [];

  return {
    handle: u.handle || config.CODEFORCES_HANDLE,
    profileUrl: `https://codeforces.com/profile/${u.handle || config.CODEFORCES_HANDLE}`,
    rating: Number(u.rating) || seed.STATIC_CP.codeforces.rating,
    maxRating: Number(u.maxRating) || seed.STATIC_CP.codeforces.maxRating,
    rank: u.rank || seed.STATIC_CP.codeforces.rank,
    maxRank: u.maxRank || seed.STATIC_CP.codeforces.maxRank,
    solvedCount: solvedSet.size > 0 ? solvedSet.size : seed.STATIC_CP.codeforces.solvedCount,
    contestsCount: Array.isArray(ratingRaw.result) ? ratingRaw.result.length : 0,
    history,
    source: 'live',
    fetchedAt: new Date().toISOString(),
  };
}

function getGitHubData() {
  const cached = db.getCache('github');
  if (cached) {
    return {
      ...cached.data,
      cacheSource: cached.source,
      fetchedAt: new Date(cached.fetchedAt).toISOString(),
      isStale: Date.now() - cached.fetchedAt > config.SYNC_TTL_MS,
    };
  }
  return {
    ...seed.STATIC_GITHUB,
    cacheSource: 'snapshot',
    isStale: true,
  };
}

function getCPData() {
  const cachedCF = db.getCache('codeforces');
  const codeforces = cachedCF
    ? {
        ...cachedCF.data,
        cacheSource: cachedCF.source,
        fetchedAt: new Date(cachedCF.fetchedAt).toISOString(),
        isStale: Date.now() - cachedCF.fetchedAt > config.SYNC_TTL_MS,
      }
    : { ...seed.STATIC_CP.codeforces, cacheSource: 'snapshot', isStale: true };

  return {
    codeforces,
    codechef: { ...seed.STATIC_CP.codechef, cacheSource: 'verified-profile' },
  };
}

async function syncAll({ force = false, broadcast = true } = {}) {
  if (activeSyncPromise) return activeSyncPromise;

  activeSyncPromise = (async () => {
    const results = { github: 'skipped', codeforces: 'skipped', syncedAt: new Date().toISOString() };

    const ghCache = db.getCache('github');
    const shouldSyncGH = force || !ghCache || Date.now() - ghCache.fetchedAt > config.SYNC_TTL_MS;

    const cfCache = db.getCache('codeforces');
    const shouldSyncCF = force || !cfCache || Date.now() - cfCache.fetchedAt > config.SYNC_TTL_MS;

    if (shouldSyncGH) {
      try {
        const gh = await fetchGitHubLive();
        db.setCache('github', gh, 'live');
        results.github = 'live';
      } catch (err) {
        results.github = `cached (${err.message})`;
      }
    } else {
      results.github = 'fresh-cache';
    }

    if (shouldSyncCF) {
      try {
        const cf = await fetchCodeforcesLive();
        db.setCache('codeforces', cf, 'live');
        results.codeforces = 'live';
      } catch (err) {
        results.codeforces = `cached (${err.message})`;
      }
    } else {
      results.codeforces = 'fresh-cache';
    }

    const updatedPayload = {
      github: getGitHubData(),
      cp: getCPData(),
      results,
    };

    if (broadcast && (results.github === 'live' || results.codeforces === 'live')) {
      realtime.broadcast('sync_update', updatedPayload);
      db.recordActivity(
        'sync',
        'System',
        `Synced live metrics (GitHub: ${results.github}, Codeforces: ${results.codeforces})`
      );
    }

    return updatedPayload;
  })();

  try {
    return await activeSyncPromise;
  } finally {
    activeSyncPromise = null;
  }
}

module.exports = {
  getGitHubData,
  getCPData,
  syncAll,
};
