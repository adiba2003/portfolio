'use strict';

const crypto = require('node:crypto');

/**
 * Zero-dependency Server-Sent Events (SSE) Pub/Sub Hub.
 * Tracks live connected visitors and admin sessions, pushing real-time events
 * instantly without polling or page reloads.
 */
class RealtimeHub {
  constructor() {
    this.clients = new Map(); // id -> { res, isAdmin, connectedAt, visitorId }
    this.eventSeq = 0;
  }

  addClient(res, { isAdmin = false, visitorId = null } = {}) {
    const id = crypto.randomUUID();
    const client = { id, res, isAdmin, visitorId, connectedAt: Date.now() };
    this.clients.set(id, client);

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders?.();

    const cleanup = () => {
      if (this.clients.has(id)) {
        this.clients.delete(id);
        this.broadcastPresence();
      }
    };

    res.on('close', cleanup);
    res.on('error', cleanup);

    return client;
  }

  sendTo(client, event, data) {
    try {
      this.eventSeq += 1;
      const payload = JSON.stringify(data);
      client.res.write(`id: ${this.eventSeq}\nevent: ${event}\ndata: ${payload}\n\n`);
      return true;
    } catch {
      this.clients.delete(client.id);
      return false;
    }
  }

  broadcast(event, data, { adminOnly = false } = {}) {
    for (const client of this.clients.values()) {
      if (adminOnly && !client.isAdmin) continue;
      this.sendTo(client, event, data);
    }
  }

  broadcastPresence() {
    this.broadcast('presence', {
      liveViewers: this.getLiveCount(),
      timestamp: new Date().toISOString(),
    });
  }

  promoteAdmin(visitorId, isAdmin) {
    for (const client of this.clients.values()) {
      if (client.visitorId && client.visitorId === visitorId) {
        client.isAdmin = Boolean(isAdmin);
      }
    }
  }

  heartbeat() {
    for (const client of this.clients.values()) {
      try {
        client.res.write(`: ping ${Date.now()}\n\n`);
      } catch {
        this.clients.delete(client.id);
      }
    }
  }

  getLiveCount() {
    return this.clients.size;
  }

  getAdminCount() {
    let count = 0;
    for (const c of this.clients.values()) {
      if (c.isAdmin) count += 1;
    }
    return count;
  }

  closeAll() {
    for (const client of this.clients.values()) {
      try {
        client.res.end();
      } catch {
        // Ignore
      }
    }
    this.clients.clear();
  }
}

module.exports = new RealtimeHub();
