// Two phones, one game. Transport only: presence of the page's room, no server and no stored data.
// Presence fields: v version, g game id, h 1 host / 0 guest, u device, e page start time, op open room mode, w accepted guest device,
// ag [finished game id, friend's device] wants one more game together,
// s [seq, part, parts, text] (one part at a time), a [epoch, seq, part] ack, st status word, k battle ticks from the host, b heartbeat.
const Duo = (() => {
  const V = 12, PART = 2600; let room = null, state = 'linking', me = {}, link = null, onChange = () => { }, asked = false, beat = 0;
  const ls = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const rid = () => Math.random().toString(36).slice(2, 10); let dev = ls('starlight-dev'); if (!dev) { dev = rid(); try { localStorage.setItem('starlight-dev', dev); } catch (e) { } }
  const E0 = Date.now(), str = (x, n = 40) => typeof x === 'string' && x.length <= n;
  const say = o => { me = Object.assign(me, o); if (room) room.presence(o).catch(() => { }); };
  async function init() {
    if (asked) return; asked = true;
    try { room = window.claude && await window.claude.use('room'); } catch (e) { room = null; }
    if (!room) { state = 'off'; return onChange(); }
    const dead = () => { room = null; state = 'off'; onChange(); };
    room.onPeers(() => { scan(); onChange(); }, dead); room.onConnection(c => { state = c ? 'on' : 'linking'; onChange(); }, dead);
    say({ ...me, v: V, u: dev, e: E0 }); setInterval(scan, 500); setInterval(() => { if (link) say({ b: ++beat }); }, 2000); // a phone that sleeps or leaves the page stops beating
  }
  const others = () => room ? room.peers().filter(p => !p.sameTab && p.kind !== 'agent' && p.presence && p.presence.v === V && Number.isFinite(p.presence.e)) : [];
  const rooms = () => { const seen = new Map(); for (const p of others()) { const q = p.presence; if (q.h === 1 && str(q.g) && (q.op === 'vs' || q.op === 'co') && (!q.w || q.w === dev)) seen.set(q.g, { g: q.g, mode: q.op }); } return [...seen.values()].slice(0, 6); };
  const taken = () => others().some(p => p.presence.h === 1 && str(p.presence.w) && p.presence.w !== dev); // the room's game already has its two players
  // role: 1 host, 0 guest. cb: {msg(o), hello(), refuse()}
  function start(g, role, mode, cb, pal, from) { link = { g, role, cb, pal: pal || null, from, pe: 0, seen: 0, out: [], seq: 0, part: 0, rx: 0, buf: [], tick: null, t0: Date.now() }; say({ g, h: role, op: role ? mode : null, w: role && pal ? pal : null, s: null, a: null, st: 'prep', k: null, eg: null, ag: from ? [from, pal] : null }); scan(); }
  function leave() { const from = link?.from; link = null; say({ g: null, h: null, op: null, w: null, s: null, a: null, st: null, k: null, ...(from && me.ag?.[0] === from ? { ag: null } : {}) }); }
  // leave once everything is delivered, so the partner still hears the last round
  function finish() { const L = link; if (!L) return; const t = Date.now(), k = setInterval(() => { if (link !== L) return clearInterval(k); if ((!L.out.length && Date.now() - t > 2500) || Date.now() - t > 12000) { clearInterval(k); leave(); } }, 300); }
  function send(o) { if (!link) return; const t = JSON.stringify(o).replace(/"/g, "'"); link.out.push({ t }); pump(); }
  function pump() { // put the current part of the first waiting message on the air
    const L = link; if (!L || !L.pe || !L.out.length) return; const m = L.out[0]; if (!m.n) { m.n = Math.max(1, Math.ceil(m.t.length / PART)); L.seq++; L.part = 0; }
    say({ s: [L.seq, L.part, m.n, m.t.slice(L.part * PART, (L.part + 1) * PART), L.pe] });
  }
  function scan() {
    const L = link; if (!L || !room) return; let p = null;
    for (const x of others()) { const q = x.presence; if (q.g === L.g && q.h === 1 - L.role && str(q.u) && (!L.role || !L.pal || q.u === L.pal) && (!p || q.e > p.presence.e)) p = x; }
    if (!p) return; const q = p.presence; if (room.connected() && (q.b !== L.b || q.e !== L.pe)) { L.b = q.b; L.seen = Date.now(); }
    if (!L.role && q.w && q.w !== dev) { const cb = L.cb; leave(); return cb.refuse(); }
    if (!L.role && !L.pal && q.w === dev) L.pal = q.u;
    if (L.role && !L.pal) { L.pal = q.u; say({ w: q.u }); }
    if (q.e !== L.pe) { L.pe = q.e; L.out = []; L.rx = 0; L.buf = []; L.part = 0; say({ s: null, a: null }); L.cb.hello(); if (link !== L) return; }
    L.st = str(q.st, 8) ? q.st : ''; L.tick = q.k && typeof q.k === 'object' ? q.k : null;
    const a = q.a, m = L.out[0]; if (m && m.n && Array.isArray(a) && a[0] === E0 && a[1] === L.seq && a[2] === L.part) { if (++L.part >= m.n) L.out.shift(); if (L.out.length) pump(); }
    const s = q.s; // addressed to this very page load, in order, each part once
    if (Array.isArray(s) && s[4] === E0 && Number.isInteger(s[0]) && Number.isInteger(s[1]) && s[2] > 0 && s[2] < 40 && str(s[3], PART)) {
      if (s[0] > L.rx && s[1] === L.buf.length) {
        L.buf.push(s[3]); say({ a: [q.e, s[0], s[1]] });
        if (L.buf.length === s[2]) { const t = L.buf.join(''); L.buf = []; L.rx = s[0]; let o; try { o = JSON.parse(t.replace(/'/g, '"')); } catch (e) { } if (o && typeof o === 'object') try { L.cb.msg(o); } catch (e) { console.error('duo', e); } }
      }
    }
  }
  // one more game: both phones are on the last screen of the same game (eg) and both ask for more (ag); the one that moved first keeps asking until the other arrives
  const again = (g, u) => say({ ag: g ? [g, u] : null });
  function finished(g, u) { say({ on: null, eg: g && u ? [g, u] : null, ...(g && link?.g === g ? { op: null } : {}) }); } // a finished game is no longer an open room
  function rematch(g, u, next, role) {
    const q = others().map(p => p.presence).filter(p => p.u === u).sort((a, b) => b.e - a.e)[0], paired = a => Array.isArray(a) && a[0] === g && a[1] === dev;
    const end = paired(q?.eg), there = q?.g === next && q.h === 1 - role && paired(q.ag); return { busy: q?.on === g, near: end || there, ask: there || (end && paired(q.ag)) };
  }
  return { again, still: g => say({ on: g }), finished, rematch, init, start, leave, finish, send, rooms, taken, dev, rid, say: st => say({ st }), tick: k => say({ k }), get state() { return state; }, get link() { return link; }, hosted: g => others().some(p => p.presence.g === g && p.presence.h === 1), get mixed() { return !!room?.peers().some(p => !p.sameTab && p.kind !== 'agent' && Number.isInteger(p.presence?.v) && p.presence.v !== V); }, get near() { return others().length > 0; }, get busy() { return !!(link && link.out.length); }, get here() { return !!link && Date.now() - link.seen < 7000; }, get away() { return link ? Date.now() - (link.seen || link.t0) : 0; }, set onChange(f) { onChange = f; } };
})();
