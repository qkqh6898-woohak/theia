// Two real clients, one friend match. Starts separate Chrome processes (own profile, own DevTools port = separate devices),
// drives the real screens with taps and compares what both sides saw. No npm packages.
// usage: node dev/duo-check.mjs --url http://127.0.0.1:8814/ --portA 10400 --portB 10401 --out <dir> [--only co,vs,...] [--portC 10402] [--w 844 --h 390] [--dpr 1]
// scenarios: co (team match to the end) · vs (free-for-all to the end, 844x390 Android app + 740x360 browser)
//            reload (guest and host reload, while preparing and in a fight) · hostclose (host process killed) · hostquit (host leaves through the menu)
//            duelreload (guest, then host, reloads inside a shared fight)
//            badcode (broken link, unknown room) · third (a third device) · race (two guests press at once) · sleep (the guest's page stops for about 15 s, like a locked phone) · idle (guest never touches the screen)
// Exit code 0 = every check passed.
import { spawn } from 'node:child_process'; import { mkdir, writeFile, rm, mkdtemp } from 'node:fs/promises'; import { existsSync } from 'node:fs'; import { join, resolve } from 'node:path'; import os from 'node:os';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const BASE = new URL(opt('url', 'http://127.0.0.1:8814/')).href, PORT = { A: +opt('portA', 10400), B: +opt('portB', 10401) }; PORT.C = +opt('portC', PORT.B + 1);
const OUT = resolve(opt('out', 'duo-out')), DPR = +opt('dpr', 1), ALL = ['co', 'vs', 'reload', 'duelreload', 'hostclose', 'hostquit', 'badcode', 'third', 'race', 'idle', 'sleep'], ONLY = opt('only', ALL.join()).split(',');
await mkdir(OUT, { recursive: true });
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync); if (!exe) throw Error('no Chrome or Edge');
const zz = ms => new Promise(r => setTimeout(r, ms)), APP = 'Mozilla/5.0 (Linux; Android 14; SM-S928N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36 TheiaApp/1.0';

// runs in every page before the game: notes what this side sees (reads only), and keeps the invitation away from the PC's real clipboard
const WATCH = (canCopy) => `(() => {
  const L = window.__duo = { rounds: {}, fights: {}, banners: {}, toasts: [], pasted: null, rej: [] };
  try { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { if (!${canCopy}) throw Error('denied'); L.pasted = t; } } }); } catch (e) { }
  addEventListener('unhandledrejection', e => L.rej.push(String(e.reason && (e.reason.stack || e.reason.message || e.reason.code) || e.reason)));
  let f0 = null, toast0 = '';
  setInterval(() => { try {
    const t = document.querySelector('#toast'); if (t) { const s = t.classList.contains('on') ? t.textContent : ''; if (s && s !== toast0) L.toasts.push(s); toast0 = s; }
    if (typeof ChessUI === 'undefined') return; const G = ChessUI.G, D = ChessUI.D, f = ChessUI.f; if (!G || !D || !G.P) return; const me = 1 - D.role, key = G.round + (G.over ? 'x' : '');
    if (!L.rounds[key]) L.rounds[key] = { r: G.round, over: !!G.over, hp: G.P.map(p => p.hp), place: G.P.map(p => p.place), streak: [G.P[0].streak, G.P[1].streak], M: G.M.map(m => [m[0].i, m[1] ? m[1].i : -1, m[2] ? 1 : 0].join('-')).map(s => { const a = s.split('-'); return a[2] === '1' || a[1] === '' ? s : [a[0], a[1]].sort().join('v'); }).sort().join(), solo: !!D.solo };
    if (f && f !== f0) { f0 = f; const m = f.m, foe = m[0] === G.P[me] ? m[1] : m[0]; L.fights[f.rn] = { r: f.rn, pvp: !!D.pvp, seed: D.pvp ? D.seed : 0, foe: foe ? foe.i : -1, ghost: !!m[2], solo: !!D.solo, start: f.U.map(u => [u.side, u.id, u.star, u.r, u.c].join('.')).join('|') }; }
    if (f && f.over && L.fights[f.rn] && !L.fights[f.rn].over) { const x = L.fights[f.rn]; x.over = f.over; x.win = f.over === (D.pvp && !D.role ? 'B' : 'A'); x.end = f.U.map(u => Math.round(u.hp * 100) / 100).join(); }
    const b = document.querySelector('#cm'); if (f && f.done && b && !b.hidden && b.innerText.trim()) L.banners[f.rn] = b.innerText.replace(/\\s+/g, ' ').trim();
  } catch (e) { L.rej.push('watch ' + e.message); } }, 25);
})();`;
// what a player would press next, judged from the screen
const BRAIN = `(() => { const q = s => document.querySelector(s), vis = e => e && !e.hidden && e.getClientRects().length > 0, root = q('#chess'); if (!root || root.hidden) return { at: 'lobby' };
  const o = q('#cov'); if (vis(o)) { if (o.querySelector('.fin')) return { at: 'final' }; if (o.querySelector('.dgone')) return { at: 'gone' }; if (o.querySelector('.bl')) return { at: 'choose', tap: '#cpick' }; return { at: 'cover', text: o.innerText.slice(0, 80) }; }
  if (root.classList.contains('fighting')) return { at: 'fight' }; if (root.classList.contains('locked')) return { at: 'waiting' };
  const G = ChessUI.G, D = ChessUI.D, me = G.P[1 - D.role], gold = me.gold, free = G.slot(me) >= 0, cards = [...document.querySelectorAll('#cshop button.sc:not([disabled])')], want = cards.find(b => /\\bup\\b/.test(b.className)) || cards.find(b => /\\bown\\b/.test(b.className)) || (me.units.length < G.cap(me) + 1 ? cards[0] : null);
  if (want && free) return { at: 'prep', tap: '#cshop [data-s="' + want.dataset.s + '"]' };
  if (gold >= 14 && !q('#cxp').disabled) return { at: 'prep', tap: '#cxp' };
  const B = G.board(me).length, bench = document.querySelector('#cn .bu'); if (B < G.cap(me) && bench) return { at: 'prep', drag: bench.dataset.u };
  return q('#cgo2').disabled ? { at: 'stuck', text: q('#cgo2').innerText } : { at: 'prep', tap: '#cgo2' }; })()`;

// test shortcut, the only one that touches the game: whom you meet is random, so the same pairing is put on both sides
const FORCE = `(() => { const G = ChessUI.G, L = G.alive().filter(p => p.i > 1), M = [[G.P[0], G.P[1], false]]; for (let i = 0; i + 1 < L.length; i += 2) M.push([L[i], L[i + 1], false]); if (L.length % 2) M.push([L[L.length - 1], G.P[0], true]); G.M = M; return M.map(m => m[0].i + 'v' + m[1].i).join(); })()`;

const alive = new Set();
class Client {
  constructor(name, o = {}) { Object.assign(this, { name, w: +opt('w', 844), h: +opt('h', 390), copy: true, errs: [], id: 0, wait: new Map() }, o); }
  async open(url) {
    this.port = PORT[this.name]; this.prof = await mkdtemp(join(os.tmpdir(), 'theia-duo-' + this.name + '-'));
    this.child = spawn(exe, ['--headless=new', '--remote-debugging-port=' + this.port, '--user-data-dir=' + this.prof, '--no-first-run', '--no-default-browser-check', '--disable-gpu-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', `--window-size=${this.w},${this.h}`, 'about:blank'], { stdio: 'ignore' }); alive.add(this);
    let t; for (let i = 0; i < 80 && !t; i++) { await zz(200); try { t = (await (await fetch(`http://127.0.0.1:${this.port}/json`)).json()).find(x => x.type === 'page'); } catch { } } if (!t) throw Error(this.name + ': Chrome did not open port ' + this.port);
    this.ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { this.ws.onopen = r; this.ws.onerror = j; });
    this.ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && this.wait.has(m.id)) { const [r, j] = this.wait.get(m.id); this.wait.delete(m.id); m.error ? j(Error(m.error.message)) : r(m.result); return; }
      if (m.method === 'Runtime.exceptionThrown') this.errs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') this.errs.push('console: ' + m.params.args.map(a => a.description || a.value).join(' '));
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon/.test(m.params.entry.url || '')) this.errs.push(m.params.entry.text + ' ' + (m.params.entry.url || '')); };
    for (const d of ['Page', 'Runtime', 'Log']) await this.send(d + '.enable');
    await this.send('Emulation.setDeviceMetricsOverride', { width: this.w, height: this.h, deviceScaleFactor: DPR, mobile: true, screenOrientation: { type: 'landscapePrimary', angle: 90 } }); await this.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    if (this.ua) await this.send('Emulation.setUserAgentOverride', { userAgent: this.ua }); await this.send('Page.addScriptToEvaluateOnNewDocument', { source: WATCH(this.copy) }); await this.go(url); return this;
  }
  send(method, params = {}) { return new Promise((r, j) => { const id = ++this.id, t = setTimeout(() => { this.wait.delete(id); j(Error(this.name + ' ' + method + ' timed out')); }, 40000); this.wait.set(id, [x => { clearTimeout(t); r(x); }, e => { clearTimeout(t); j(e); }]); this.ws.send(JSON.stringify({ id, method, params })); }); }
  async loaded() { for (let i = 0; i < 200; i++) { await zz(150); try { if (await this.js(`document.readyState === 'complete' && typeof ChessUI !== 'undefined' && !!document.querySelector('#view').children.length`)) return zz(600); } catch { } } throw Error(this.name + ': page did not load'); }
  async go(url) { await this.send('Page.navigate', { url }); await this.loaded(); }
  async reload() { await this.keep(); await this.send('Page.reload'); await zz(300); await this.loaded(); }
  async js(x) { const r = await this.send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw Error(this.name + ' eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; }
  text(s = '#view') { return this.js(`(e => e ? e.innerText.replace(/\\s+/g, ' ').trim() : '')(document.querySelector(${JSON.stringify(s)}))`); }
  // a finger on the middle of the element; what lies on top gets the tap, as on a phone
  async tap(s, must = true) {
    const p = await this.js(`(() => { const L = [...document.querySelectorAll(${JSON.stringify(s)})].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); const e = L[0]; if (!e) return null; e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y); return { x, y, ok: !!h && (e.contains(h) || h.contains(e)), over: h ? h.tagName + '#' + h.id + '.' + h.className : 'nothing', off: !!e.disabled }; })()`);
    if (!p || !p.ok || p.off) { if (must) throw Error(`${this.name}: cannot tap ${s} (${!p ? 'not on screen' : p.off ? 'disabled' : 'covered by ' + p.over})`); return false; }
    await this.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] }); await zz(30); await this.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); return true;
  }
  async drag(uid) { // bench knight to the first free cell of my half
    const p = await this.js(`(() => { const a = document.querySelector('#cn .bu[data-u="${uid}"]').getBoundingClientRect(), G = ChessUI.G, me = G.P[1 - ChessUI.D.role]; for (const r of [1, 2, 0]) for (let c = 0; c < 6; c++) if (!G.board(me).some(u => u.r === r && u.c === c)) { const b = document.querySelector('#cg .hx[data-cell="' + (r + 3) + ',' + c + '"]').getBoundingClientRect(); return [a.left + a.width / 2, a.top + a.height / 2, b.left + b.width / 2, b.top + b.height / 2]; } })()`);
    const at = (x, y) => [{ x, y }]; await this.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(p[0], p[1]) }); for (let i = 1; i <= 6; i++) { await zz(16); await this.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(p[0] + (p[2] - p[0]) * i / 6, p[1] + (p[3] - p[1]) * i / 6) }); } await this.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  async until(x, ms, what) { const t = Date.now(); while (Date.now() - t < ms) { let v; try { v = await this.js(x); } catch { } if (v) return v; await zz(120); } throw Error(`${this.name}: waited ${ms / 1000}s for ${what || x}`); }
  async shot(n) { const p = await this.send('Page.captureScreenshot', { format: 'png' }); await writeFile(join(OUT, `${n}-${this.name}.png`), Buffer.from(p.data, 'base64')); }
  async keep() { const l = await this.js('window.__duo'); const k = this.log ||= { rounds: {}, fights: {}, banners: {}, toasts: [], rej: [] }; if (l) { k.rounds = { ...l.rounds, ...k.rounds }; for (const x of ['fights', 'banners']) k[x] = { ...k[x], ...l[x] }; } if (l) for (const x of ['toasts', 'rej']) k[x].push(...l[x]); return k; } // notes survive a reload; a fight played again replaces the one that was cut off
  async state() { return this.js(`(() => { const G = ChessUI.G, D = ChessUI.D, f = ChessUI.f; return { round: G && G.round, over: !!(G && G.over), hp: G && G.P && G.P.slice(0, 2).map(p => p.hp), f: !!f, fover: f && f.over, D: D && { role: D.role, solo: D.solo, ready: D.ready, sync: D.sync, wait: D.wait, fin: !!D.fin, end: D.end, pvp: D.pvp }, duo: Duo.state, away: Duo.away }; })()`); }
  async close() { if (!alive.delete(this)) return; try { this.ws.close(); } catch { } const gone = new Promise(r => this.child.once('exit', r)); this.child.kill(); await Promise.race([gone, zz(4000)]); await zz(500); await rm(this.prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => { }); }
}

const checks = []; let scene = '';
const check = (ok, what, more = '') => { checks.push({ scene, ok: !!ok, what }); console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${more !== '' ? '  [' + (typeof more === 'string' ? more : JSON.stringify(more)) + ']' : ''}`); return !!ok; };
const info = (...a) => console.log('  --  ' + a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '));
const pair = (n, ...c) => Promise.all(c.map(x => x.shot(n)));

async function toFriends(c) { await c.tap('.lb-tools button:nth-of-type(3)', false) && await zz(500); if (!await c.js(`!!document.querySelector('.clob')`)) await c.tap('#nav [data-v=chess]'); await c.until(`!!document.querySelector('.clob')`, 4000, 'the chess lobby'); if (await c.js(`document.querySelector('.clob').dataset.seat`) !== 'duo') await c.tap('.ctabs [data-seat=duo]'); await zz(200); }
async function fast(c) { await c.tap('#set', false) || await c.js(`Shell.settings()`); await zz(300); await c.tap('#modal [data-n="3"]'); await zz(150); await c.tap('#sok'); await zz(200); } // 3x speed for fights that are not shared
async function hostRoom(A, mode) { // -> the invitation as the friend receives it
  await toFriends(A); await A.tap(`[data-dm=${mode}]`); await A.until(`!document.querySelector('.dmake').disabled`, 12000, 'the server connection'); await A.tap('.dmake'); await A.until(`!!document.querySelector('#dinv')`, 5000, 'the waiting room'); await zz(300); await A.tap('#dinv'); await zz(500);
  const link = await A.js(`window.__duo.pasted || document.querySelector('#dlink')?.value || ''`); check(/\/\?r=[a-z0-9]{12,32}$/.test(link), `host gets an invitation link (${A.copy ? 'copied' : 'shown as text'})`, link.replace(/r=.*/, 'r=…')); return link;
}
async function enter(A, B, mode, link) {
  await B.go(link); await B.until(`(b => b && !b.disabled)(document.querySelector('.dmake'))`, 15000, 'the join button'); check(/친구가 방을 열었어요/.test(await B.text()), 'guest sees the open room');
  await A.until(`document.querySelector('.invite-wait')?.dataset.friend === 'opened'`, 6000, 'the host to notice the friend').then(() => check(true, 'host sees that the friend opened the link'), e => check(false, e.message)); await pair(scene + '-1-room', A, B);
  await B.tap('.dmake'); for (const c of [A, B]) await c.until(`!document.querySelector('#chess').hidden && !!ChessUI.G`, 12000, 'the board');
  const m = await Promise.all([A, B].map(c => c.js(`[ChessUI.G.mode, ChessUI.G.round, ChessUI.D.role]`))); check(m[0][0] === mode && m[1][0] === mode && m[0][1] === 1 && m[1][1] === 1 && m[0][2] === 1 && m[1][2] === 0, 'both boards open in the same game', m); await zz(700); await pair(scene + '-2-joined', A, B);
}
async function start(mode, oa = {}, ob = {}) { const A = new Client('A', oa), B = new Client('B', ob); await Promise.all([A.open(BASE), B.open(BASE)]); await Promise.all([fast(A), fast(B)]); const link = await hostRoom(A, mode); await enter(A, B, mode, link); return { A, B, link }; }
// both sides play by tapping until stop() is true for the pair
async function play(cs, stop, { ms = 900000, still = 100000, each } = {}) {
  const t0 = Date.now(); let last = '', since = Date.now();
  for (; ;) {
    const S = await Promise.all(cs.map(async c => { const b = await c.js(BRAIN); try { if (b.tap) await c.tap(b.tap, false); else if (b.drag) await c.drag(b.drag); } catch (e) { info(e.message); } return b; }));
    if (each) await each(S); if (await stop(S)) return S; const st = await Promise.all(cs.map(c => c.js(`[ChessUI.G?.round, !!ChessUI.f, ChessUI.f?.t | 0, document.querySelector('#cov')?.hidden, ChessUI.G?.P?.[1 - (ChessUI.D?.role ?? 1)]?.gold]`))), k = JSON.stringify([st, S.map(s => s.at)]);
    if (k !== last) { last = k; since = Date.now(); } else if (Date.now() - since > still) { await pair(scene + '-stuck', ...cs); throw Error('nothing moves for ' + still / 1000 + 's: ' + k + ' ' + JSON.stringify(await Promise.all(cs.map(c => c.state())))); }
    if (Date.now() - t0 > ms) { await pair(scene + '-slow', ...cs); throw Error('not finished in ' + ms / 1000 + 's: ' + k); } await zz(140);
  }
}
const roundIs = (cs, n) => async () => (await Promise.all(cs.map(c => c.js(`ChessUI.G?.round >= ${n} && !ChessUI.f`)))).every(Boolean);
async function compare(A, B, min = 1) { // what both sides noted, round by round
  const a = await A.keep(), b = await B.keep(), bad = []; let n = 0, duels = 0, wins = 0;
  for (const k in a.rounds) { const x = a.rounds[k], y = b.rounds[k]; if (!y || x.solo || y.solo) continue; n++; for (const f of ['hp', 'place', 'M', 'streak', 'over']) if (JSON.stringify(x[f]) !== JSON.stringify(y[f])) bad.push(`round ${k} ${f}: A ${JSON.stringify(x[f])} B ${JSON.stringify(y[f])}`); }
  for (const k in a.fights) { const x = a.fights[k], y = b.fights[k]; if (!y || x.solo || y.solo) continue; if (x.pvp !== y.pvp) { bad.push(`fight ${k}: shared on one side only`); continue; } if (x.over && y.over && (a.banners[k] && /^승리/.test(a.banners[k]) !== x.win || b.banners[k] && /^승리/.test(b.banners[k]) !== y.win)) bad.push(`fight ${k}: banner and result differ`);
    if (x.pvp) { duels++; if (x.foe !== 1 || y.foe !== 0) bad.push(`duel ${k}: opponents ${x.foe}/${y.foe}`); for (const f of ['seed', 'start', 'over', 'end']) if (x[f] !== y[f]) bad.push(`duel ${k} ${f}: A ${String(x[f]).slice(0, 160)} B ${String(y[f]).slice(0, 160)}`); if (x.over && x.over !== 'draw' && x.win === y.win) bad.push(`duel ${k}: both ${x.win ? 'won' : 'lost'}`); }
    const N = a.rounds[+k + 1]; if (N && !N.solo && x.over && y.over) { wins++; if (N.streak[0] > 0 !== x.win || N.streak[1] > 0 !== y.win) bad.push(`fight ${k}: next round says ${JSON.stringify(N.streak)}, sides saw A ${x.win} B ${y.win}`); } }
  check(n >= min && !bad.length, `both sides agree on every round (${n} rounds, ${wins} round results, ${duels} duels)`, bad.slice(0, 6)); return { n, duels, bad };
}
const clean = async (...cs) => { for (const c of cs) { const l = c.log || await c.keep(), e = [...c.errs, ...l.rej]; check(!e.length, `no page errors on ${c.name}`, e.length ? [...new Set(e)].slice(0, 5) : ''); } };

const run = {
  async co() {
    const { A, B } = await start('co'); let shot = 0, gift = ''; // the host gives one bench knight to the friend, as team mates do
    await play([A, B], async () => { if (await A.js(`ChessUI.G.round < 3 || !!ChessUI.f || document.querySelector('#chess').classList.contains('locked') || !document.querySelector('#cov').hidden || !document.querySelector('#cn .bu')`)) return (await A.js('ChessUI.G.round')) > 9; await A.tap('#cn .bu'); await zz(300); const n = await A.text('#cinfo .unit-name'); if (!await A.tap('#csend', false)) return false; await zz(200); gift = n; await A.shot('co-2b-gift'); return true; });
    const got = `window.__duo.toasts.find(t => /친구가.*보/.test(t) && !/고마워/.test(t)) || ''`; await play([A, B], async () => !gift || !!await B.js(got) || (await B.js('ChessUI.G.round')) > 11); check(gift && (await B.js(got)).includes(gift.trim()), 'a knight sent as a gift arrives at the friend', gift + ' -> ' + await B.js(got));
    const S = await play([A, B], S => S.every(s => s.at === 'final'), { each: async S => { if (!shot && S.every(s => s.at === 'fight') && await A.js('ChessUI.G.round >= 4 && ChessUI.f?.t > 2')) { shot = 1; await pair('co-3-fight', A, B); } } });
    await zz(1500); await pair('co-4-end', A, B); await compare(A, B, 5); const r = await Promise.all([A, B].map(c => c.text('.fin-rank'))); check(r[0] && r[0] === r[1], 'same final team result on both sides', r); await rematch(A, B); await clean(A, B); void S;
  },
  async vs() {
    const { A, B } = await start('vs', { ua: APP, copy: false }, { w: 740, h: 360 }); let shot = 0, first = null;
    await play([A, B], async S => { if (!first && S.some(s => s.at === 'final')) { first = S[0].at === 'final' ? 'A' : 'B'; await zz(3500); await pair('vs-4-first-out', A, B); info('first out:', first, await Promise.all([A, B].map(c => c.state()))); } return S.every(s => s.at === 'final'); }, { each: async () => { if (!shot && await A.js('!!ChessUI.D?.pvp && ChessUI.f?.t > 3 && !ChessUI.f.over')) { shot = 1; await pair('vs-3-duel', A, B); } } });
    await zz(1500); await pair('vs-5-end', A, B); const c = await compare(A, B, 4); info(c.duels ? c.duels + ' shared fight(s) between the friends' : 'the friends were never paired in this match'); const own = await Promise.all([A, B].map(c => c.text('.fin-rank'))), P = await Promise.all([A, B].map(c => c.js('ChessUI.G.P.slice(0,2).map(p => p.place)'))), i = first === 'A' ? 0 : 1; // the one who stayed must know the place of the one who left
    check(own[0] === P[0][0] + '위' && own[1] === P[1][1] + '위' && P[1 - i][i] === P[i][i] && own[0] !== own[1], 'places agree from both points of view', { own, seenByA: P[0], seenByB: P[1] }); await clean(A, B);
  },
  async reload() {
    const { A, B } = await start('vs'); await play([A, B], roundIs([A, B], 2)); const back = async (c, why) => { await c.reload(); await zz(500); if (!await c.js(`!!document.querySelector('.clob')`)) await toFriends(c); if (await c.js(`document.querySelector('.clob').dataset.seat`) !== 'duo') await c.tap('.ctabs [data-seat=duo]'); await c.shot(`reload-${why}`); await c.tap('#dback'); await c.until(`!document.querySelector('#chess').hidden && ChessUI.G && !ChessUI.D.sync`, 12000, 'the game after the reload'); };
    await zz(400); await back(B, 'guest-prep'); const s = await Promise.all([A, B].map(c => c.state())); check(s[0].round === s[1].round, 'guest reloads while preparing and is back in the same round', s.map(x => x.round)); const r1 = s[0].round; await play([A, B], roundIs([A, B], r1 + 1)); check(true, 'the match goes on after it');
    await play([A, B], async () => (await Promise.all([A, B].map(c => c.js('!!ChessUI.f && ChessUI.f.t > 1.5 && !ChessUI.f.over')))).every(Boolean)); const r2 = (await A.state()).round; await back(B, 'guest-fight'); await play([A, B], roundIs([A, B], r2 + 1)); check(true, 'guest reloads in the middle of a fight and the round still ends', `round ${r2}`);
    const r3 = (await A.state()).round; await back(A, 'host-prep'); const h = await Promise.all([A, B].map(c => c.state())); check(h[0].round === r3 && h[1].round === r3, 'host reloads and both are in the same round', h.map(x => x.round)); await play([A, B], roundIs([A, B], r3 + 2)); check(true, 'the match goes on after the host reload'); await play([A, B], async () => (await Promise.all([A, B].map(c => c.js('!!ChessUI.f && ChessUI.f.t > 1.5 && !ChessUI.f.over')))).every(Boolean)); const r4 = (await A.state()).round; await back(A, 'host-fight'); await play([A, B], roundIs([A, B], r4 + 1)); check(true, 'host reloads in the middle of a fight and the round is played to its end', `round ${r4}`); await zz(400); await B.reload(); await zz(500); await B.tap('.dmake'); await B.until(`!document.querySelector('#chess').hidden && ChessUI.G && !ChessUI.D.sync`, 12000, 'the game through the big button'); const j = await Promise.all([A, B].map(c => c.state())); check(j[0].round === j[1].round, 'after a reload the big "입장" button leads back too', j.map(x => x.round)); await play([A, B], roundIs([A, B], j[0].round + 1)); await pair('reload-9-after', A, B); await compare(A, B, 4); await clean(A, B);
  },
  async duelreload() { // the hardest moment: a page is reloaded while both watch the same shared fight (round 4 the guest, round 5 the host)
    const { A, B } = await start('vs');
    for (const [r, c, who] of [[4, B, 'guest'], [5, A, 'host']]) {
      await play([A, B], roundIs([A, B], r)); await zz(300); const pairs = await Promise.all([A, B].map(c => c.js(FORCE))); check(pairs[0] === pairs[1], `the test sets the pairing of round ${r} so that the friends meet`, pairs[0]);
      await play([A, B], async () => (await Promise.all([A, B].map(c => c.js('!!ChessUI.D?.pvp && !!ChessUI.f && ChessUI.f.t > 2 && ChessUI.f.t < 9 && !ChessUI.f.over')))).every(Boolean)); await c.reload(); if (!await c.js(`!!document.querySelector('.clob')`)) await toFriends(c); if (await c.js(`document.querySelector('.clob').dataset.seat`) !== 'duo') await c.tap('.ctabs [data-seat=duo]'); await c.tap('#dback');
      if (c === B) { await B.until(`!!ChessUI.f && ChessUI.D.pvp`, 12000, 'the same duel again'); await zz(1500); await pair('duelreload-3-again', A, B); } await play([A, B], roundIs([A, B], r + 1));
      const f = await Promise.all([A, B].map(async c => (await c.keep()).fights[r])); check(f[0].over && f[0].pvp && f[0].seed === f[1].seed && f[0].over === f[1].over && f[0].end === f[1].end, `${who} reloads inside the duel: both sides end with the very same fight`, f.map(x => x.over)); }
    await compare(A, B, 4); await clean(A, B);
  },
  async hostclose() {
    const { A, B } = await start('vs'); await play([A, B], roundIs([A, B], 2)); await A.keep(); const log = A.log, errs = A.errs; await A.close(); const t = Date.now(); await B.until(`document.querySelector('#cduo')?.classList.contains('lost')`, 12000, 'the "연결 끊김" mark'); const t1 = ((Date.now() - t) / 1000).toFixed(1); await B.until(`!!document.querySelector('#cov:not([hidden]) .dgone')`, 25000, 'the question'); const t2 = ((Date.now() - t) / 1000).toFixed(1); await zz(300); await B.shot('hostclose-1-gone'); check(/연결이 끊겼어요/.test(await B.text('#cov')), 'guest is told that the friend is gone', `mark after ${t1}s, question after ${t2}s`);
    await B.tap('#dso'); await zz(500); const r = (await B.state()).round; check((await B.state()).D.solo, 'guest goes on alone'); await play([B], roundIs([B], r + 2)); check(true, 'the match goes on against the AI', `round ${r} -> ${r + 2}`); await B.shot('hostclose-2-alone'); check(!errs.length && !log.rej.length, 'no page errors on A before it closed', errs); await clean(B);
  },
  async hostquit() {
    const { A, B } = await start('co'); await play([A, B], roundIs([A, B], 2)); await zz(600); await A.tap('#cx'); await zz(400); await A.shot('hostquit-1-ask'); const t = Date.now(); await A.tap('#lend'); await B.until(`window.__duo.toasts.some(t => /친구가 나갔어요/.test(t))`, 20000, 'the message that the friend left').then(() => check(true, 'guest is told at once that the friend left', ((Date.now() - t) / 1000).toFixed(1) + 's'), e => check(false, e.message)); await pair('hostquit-2-left', A, B);
    const r = (await B.state()).round; await play([B], roundIs([B], r + 1)); check(true, 'guest plays on with the AI in the friend\'s seat'); await clean(A, B);
  },
  async badcode() {
    const B = new Client('B'); await B.open(BASE + '?r=abc'); await zz(2500); await B.shot('badcode-1-broken'); const all = async () => (await B.text('#view')) + ' | ' + (await B.js('window.__duo.toasts.join(" / ")')); let t = await all(); info('broken link shows:', t.slice(0, 300)); check(/초대 링크/.test(t) && /다시|올바르지/.test(t), 'a broken link is answered with a clear message');
    await B.go(BASE + '?r=zzzzzzzzzzzzzzzz'); await zz(4000); await B.shot('badcode-2-empty'); t = await all(); info('unknown room shows:', t.slice(0, 300)); check(/방이 없|방을 닫|방이 닫|돌아오/.test(t) && await B.js(`document.querySelector('.dmake').disabled`), 'an old link is answered with a clear message and no dead button'); await clean(B);
  },
  async third() {
    const A = new Client('A'), B = new Client('B'), C = new Client('C'); await Promise.all([A, B, C].map(c => c.open(BASE))); await Promise.all([fast(A), fast(B)]); const link = await hostRoom(A, 'vs'); await enter(A, B, 'vs', link); await C.go(link); await zz(4000); await C.shot('third-1-full'); const t = await C.text(); info('third device shows:', t.slice(0, 300));
    check(await C.js(`document.querySelector('.dmake').disabled && !document.querySelector('.droom')`), 'the third device cannot enter'); check(/두 명|이미/.test(t), 'the third device is told why'); await play([A, B], roundIs([A, B], 3)); const s = await Promise.all([A, B].map(c => c.state())); check(s.every(x => x.D && !x.D.solo), 'the match of the two goes on undisturbed'); await compare(A, B, 2); await clean(A, B, C);
  },
  async race() { // two friends open the same invitation and press the button in the same moment
    const [A, B, C] = ['A', 'B', 'C'].map(n => new Client(n)); await Promise.all([A, B, C].map(c => c.open(BASE))); const link = await hostRoom(A, 'co'); await Promise.all([B.go(link), C.go(link)]); for (const c of [B, C]) await c.until(`(b => b && !b.disabled)(document.querySelector('.dmake'))`, 15000, 'the join button'); await Promise.all([B.tap('.dmake'), C.tap('.dmake')]); await zz(4000); const S = await Promise.all([B, C].map(c => c.js(`!document.querySelector('#chess').hidden`))); check(S[0] !== S[1], 'exactly one of two simultaneous guests gets in', S); const out = S[0] ? C : B, seen = (await out.text()) + ' | ' + await out.js('window.__duo.toasts.join(" / ")'); await out.shot('race-1-out'); info('the other one sees:', seen.slice(0, 260)); check(/이미 두 명/.test(seen), 'the other one is told why'); await play([A, S[0] ? B : C], roundIs([A, S[0] ? B : C], 2)); check(true, 'the match runs'); await clean(A, B, C);
  },
  async idle() { // the friend put the phone down without leaving: the clock runs out and the match goes on
    const { A, B } = await start('vs'); const t = Date.now(); await play([A], roundIs([A, B], 2), { still: 150000 }); check(/자동으로/.test(await B.js('window.__duo.toasts.join()')), 'a friend who does nothing is made ready when the time is up', Math.round((Date.now() - t) / 1000) + 's'); await compare(A, B, 2); await clean(A, B);
  },
  async sleep() { // a locked phone: the page stops completely, then comes back
    const { A, B } = await start('co'); await play([A, B], roundIs([A, B], 2)); await B.send('Debugger.enable'); await B.send('Debugger.pause'); await A.until(`!!document.querySelector('#cov:not([hidden]) .dgone')`, 30000, 'the question on the host'); await A.shot('sleep-1-host-asks'); check(true, 'host is asked what to do while the guest sleeps'); await B.send('Debugger.resume'); await B.send('Debugger.disable'); await A.until(`!document.querySelector('#cov .dgone')`, 15000, 'the question to go away').then(() => check(true, 'the question goes away when the guest wakes'), e => check(false, e.message)); const r = (await A.state()).round; await play([A, B], roundIs([A, B], r + 2)); await compare(A, B, 3); await clean(A, B);
  },
};
// both press the button for one more game on the last screen
async function rematch(A, B) {
  try { await A.until(`(b => b && !b.hidden)(document.querySelector('#cduoagain'))`, 8000, 'the rematch button'); await A.tap('#cduoagain'); await B.until(`/한 판 더/.test(document.querySelector('#cagst')?.textContent || '')`, 8000, 'the wish of the friend'); await B.shot('co-5-again'); await B.tap('#cduoagain'); for (const c of [A, B]) await c.until(`!document.querySelector('#chess').hidden && ChessUI.G && ChessUI.G.round === 1 && !ChessUI.G.over`, 15000, 'the second match'); check(true, 'one more match starts when both press the button'); } catch (e) { await pair('co-5-again-fail', A, B); check(false, 'one more match: ' + e.message); }
}

const T0 = Date.now(); console.log(`duo-check ${BASE}`);
for (const k of ONLY) {
  scene = k; const t = Date.now(); console.log(`\n[${k}]`); if (!run[k]) { check(false, 'unknown scenario'); continue; }
  try { await run[k](); } catch (e) { check(false, 'stopped: ' + e.message); for (const c of alive) { try { await c.shot(k + '-stopped'); info(c.name, await c.state(), 'errors', c.errs.slice(0, 5)); } catch { } } }
  for (const c of [...alive]) await c.close(); console.log(`  (${Math.round((Date.now() - t) / 1000)}s)`);
}
const bad = checks.filter(c => !c.ok); console.log(`\n${bad.length ? 'FAIL' : 'PASS'}: ${checks.length - bad.length}/${checks.length} checks in ${Math.round((Date.now() - T0) / 1000)}s`); for (const k of ONLY) { const L = checks.filter(c => c.scene === k), n = L.filter(c => !c.ok).length; console.log(`  ${k.padEnd(10)} ${n ? 'FAIL ' + n + ' of ' + L.length : 'pass ' + L.length}`); } for (const c of bad) console.log(`  x [${c.scene}] ${c.what}`);
process.exit(bad.length ? 1 : 0);
