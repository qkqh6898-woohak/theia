// THEIA web server: ./public serves the game and /ws relays matches.
import { analyzeCardRequest } from './card-api.js';

const CODE = /^[a-z0-9]{12,32}$/, MAX = 6, SIZE = 4600;
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/api/card/analyze') return analyzeCardRequest(req, env);
    if (u.pathname !== '/ws') return new Response('Not found', { status: 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected websocket', { status: 426 });
    if (req.headers.get('Origin') !== u.origin) return new Response('Forbidden', { status: 403 });
    const r = u.searchParams.get('r') || ''; if (!CODE.test(r) || !CODE.test(u.searchParams.get('p') || '')) return new Response('Bad request', { status: 400 });
    return env.ROOM.get(env.ROOM.idFromName(r)).fetch(req);
  },
};
export class Room {
  constructor(ctx) { this.ctx = ctx; this.rate = new Map(); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  async fetch(req) {
    const p = new URL(req.url).searchParams.get('p'), [client, server] = Object.values(new WebSocketPair()), old = this.ctx.getWebSockets(p);
    this.ctx.acceptWebSocket(server, [p]); server.serializeAttachment(p);
    for (const w of old) try { w.close(4000, 'replaced'); } catch (e) { } // the same page came back on a new connection
    if (this.others(p).size >= MAX) server.close(4001, 'full'); else this.tell(p, { t: 'in', p });
    return new Response(null, { status: 101, webSocket: client });
  }
  others(p) { const m = new Map(); for (const w of this.ctx.getWebSockets()) { const q = w.deserializeAttachment(); if (q !== p && w.readyState === 1) m.set(q, w); } return m; }
  tell(p, o) { const t = JSON.stringify(o); for (const w of this.others(p).values()) try { w.send(t); } catch (e) { } }
  webSocketMessage(ws, msg) {
    const p = ws.deserializeAttachment(), s = Math.floor(Date.now() / 1000), c = this.rate.get(p); if (typeof msg !== 'string' || msg.length > SIZE) return ws.close(1009, 'too big');
    if (c && c[0] === s) { if (++c[1] > 60) return ws.close(1008, 'too fast'); } else this.rate.set(p, [s, 1]);
    let v; try { v = JSON.parse(msg); } catch (e) { return; } if (!v || typeof v !== 'object' || Array.isArray(v)) return; this.tell(p, { t: 'v', p, v });
  }
  webSocketClose(ws) { this.gone(ws); }
  webSocketError(ws) { this.gone(ws); }
  gone(ws) { const p = ws.deserializeAttachment(); if (this.ctx.getWebSockets(p).some(w => w !== ws && w.readyState === 1)) return; this.rate.delete(p); this.tell(p, { t: 'out', p }); }
}
