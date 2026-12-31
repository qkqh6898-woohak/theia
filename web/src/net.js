// Web build only: gives duo.js the same `room` the artifact had, over one WebSocket. No account, no stored data.
// Everyone who opened the same invite link (?r=code) shares one room.
window.Net = (() => {
  const ok = c => /^[a-z0-9]{12,32}$/.test(c || ''), K = 'theia-room', id = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'abcdefghijkmnpqrstuvwxyz23456789'[b & 31]).join('');
  const q = new URLSearchParams(location.search).get('r'), get = () => { try { return localStorage.getItem(K); } catch (e) { return null; } };
  const invited = ok(q) && history.state?.theiaLocalRoom !== q, code = ok(q) ? q : ok(get()) ? get() : id(16), url = new URL(location.pathname + '?r=' + code, location.href).href;
  try { localStorage.setItem(K, code); } catch (e) { }
  if (!ok(q)) history.replaceState({ ...history.state, theiaLocalRoom: code }, '', url + (/[?&#]rot\b/.test(location.href) ? '&rot' : '')); // a reload of my own room is not an invitation
  const me = id(16), views = new Map(), subs = new Set(), cons = new Set(); let pres = {}, ws = null, on = false, tries = 0, last = 0, sendT = 0, snap = [], openT = 0, full = false;
  const peer = (p, v) => ({ peer: p, by: null, isMe: p === me, sameTab: p === me, kind: 'viewer', guest: p !== me, presence: v });
  const paint = () => { snap = [peer(me, pres), ...[...views].map(([p, v]) => peer(p, v))]; for (const f of subs) f({ peers: snap }); };
  const link = v => { if (on === v) return; on = v; for (const f of cons) f(v); };
  const raw = o => { if (ws && ws.readyState === 1) ws.send(o); };
  const cast = () => { if (!sendT) sendT = setTimeout(() => { sendT = 0; raw(JSON.stringify(pres)); }, 50); };
  function drop() { clearTimeout(openT); if (!ws) return; const w = ws; ws = null; w.onopen = w.onmessage = w.onclose = w.onerror = null; try { w.close(); } catch (e) { } views.clear(); link(false); paint(); if (tries === 3) for (const f of cons) f(false); openT = setTimeout(dial, full ? 15000 : Math.min(8000, 400 * 2 ** tries++) * (.7 + Math.random() * .6)); }
  function dial() {
    clearTimeout(openT); if (ws) return; last = Date.now(); const w = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?r=${code}&p=${me}`);
    w.onopen = () => { tries = 0; full = false; last = Date.now(); raw(JSON.stringify(pres)); link(true); };
    w.onclose = e => { full = e.code === 4001; drop(); }; w.onerror = drop;
    w.onmessage = e => { last = Date.now(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (!m || typeof m.p !== 'string' || m.p === me) return;
      if (m.t === 'in') { raw(JSON.stringify(pres)); return; } // a newcomer has not seen us yet
      if (m.t === 'out') views.delete(m.p); else if (m.t === 'v' && m.v && typeof m.v === 'object') views.set(m.p, m.v); else return; paint(); };
  }
  let asleep = Date.now(); setInterval(() => { const n = Date.now(); if (n - asleep > 15000) last = Math.min(last, n - 21000); asleep = n; if (!ws) return; if (n - last > 30000) return drop(); if (n - last > 10000) raw('ping'); }, 3000);
  const wake = () => { if (!started || document.visibilityState !== 'visible') return; if (!ws) { tries = 0; dial(); } else if (ws.readyState === 1) { const t = Date.now(), w = ws; raw('ping'); setTimeout(() => { if (ws === w && last < t) { tries = 0; drop(); } }, 2500); } };
  document.addEventListener('visibilitychange', wake); addEventListener('online', wake); addEventListener('pageshow', e => { if (e.persisted) wake(); });
  const room = {
    presence: async p => { const n = { ...pres }; for (const k in p) if (p[k] === null) delete n[k]; else n[k] = p[k]; if (new Blob([JSON.stringify(n)]).size > 4096) throw { code: 'invalid_argument' }; pres = n; cast(); },
    peers: () => snap, connected: () => on,
    onPeers: f => { subs.add(f); setTimeout(() => f({ peers: snap })); return () => subs.delete(f); }, onConnection: f => { cons.add(f); setTimeout(() => f(on)); return () => cons.delete(f); },
  };
  let started = false; window.claude = { use: async n => { if (n !== 'room') return null; if (!started) { started = true; paint(); dial(); } return room; } };
  async function invite() { if (navigator.share) try { await navigator.share({ title: '테이아', text: NET_TX.share, url }); return 'shared'; } catch (e) { return 'manual'; } try { await navigator.clipboard.writeText(url); return 'copied'; } catch (e) { return 'manual'; } }
  return { url, invited, broken: q !== null && !ok(q), invite, get bad() { return !on && tries > 2; } };
})();
