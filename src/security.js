'use strict';

const crypto = require('node:crypto');

// Salted scrypt password hashing
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(String(password), salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

// HMAC-SHA256 compact signed tokens for Admin sessions
function base64UrlEncode(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  return Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64');
}

function signToken(payload, secret, ttlMs = 7 * 24 * 60 * 60 * 1000) {
  const data = {
    ...payload,
    iat: Date.now(),
    exp: Date.now() + ttlMs,
    jti: crypto.randomBytes(8).toString('hex'),
  };
  const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadB64 = base64UrlEncode(JSON.stringify(data));
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`${headerB64}.${payloadB64}`)
    .digest();
  return `${headerB64}.${payloadB64}.${base64UrlEncode(sig)}`;
}

function verifyToken(token, secret) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  try {
    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(`${headerB64}.${payloadB64}`)
      .digest();
    const actualSig = base64UrlDecode(sigB64);
    if (actualSig.length !== expectedSig.length) return null;
    if (!crypto.timingSafeEqual(actualSig, expectedSig)) return null;
    const payload = JSON.parse(base64UrlDecode(payloadB64).toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

// Strict text cleaning (stores plain text safely; frontend also escapes on render)
function sanitizeText(input, maxLen = 1000) {
  if (input === null || input === undefined) return '';
  return String(input)
    .replace(/\r\n/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeSingleLine(input, maxLen = 200) {
  return sanitizeText(input, maxLen).replace(/[\r\n\t]+/g, ' ').trim();
}

function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > 180) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

function hashClientId(value) {
  return crypto.createHash('sha256').update(String(value || 'anon')).digest('hex').slice(0, 20);
}

function getClientIp(req, trustProxy) {
  if (trustProxy) {
    const fwd = req.headers['x-forwarded-for'];
    if (typeof fwd === 'string' && fwd.trim()) {
      return fwd.split(',')[0].trim();
    }
  }
  return req.socket?.remoteAddress || 'unknown';
}

// Simple in-memory sliding-window rate limiter
function createRateLimiter({ windowMs, maxRequests }) {
  const buckets = new Map();

  function cleanup(now) {
    if (buckets.size < 500) return;
    for (const [key, timestamps] of buckets) {
      const alive = timestamps.filter((t) => now - t < windowMs);
      if (alive.length === 0) buckets.delete(key);
      else buckets.set(key, alive);
    }
  }

  return function allow(key) {
    const now = Date.now();
    cleanup(now);
    const prev = buckets.get(key) || [];
    const alive = prev.filter((t) => now - t < windowMs);
    if (alive.length >= maxRequests) {
      const retryAfterSec = Math.ceil((windowMs - (now - alive[0])) / 1000);
      return { ok: false, retryAfterSec };
    }
    alive.push(now);
    buckets.set(key, alive);
    return { ok: true, remaining: maxRequests - alive.length };
  };
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

module.exports = {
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
};
