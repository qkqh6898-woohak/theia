// Real-screen screenshots through headless Edge and its DevTools protocol. No npm packages.
// usage: node dev/shotcdp.mjs <steps.json> <outDir> [--url http://127.0.0.1:8799/] [--w 844 --h 390] [--dpr 2] [--port 9333]
// steps.json: [{ "name": "home", "eval": "js run in the page (may be async)", "wait": 800, "shot": true }]
//   - every step runs in the SAME page, in order; "eval" is optional; "shot": false skips the picture
//   - a step with "reload": true reloads the page first; "size": [w,h] changes the viewport from that step on
//   - "media": [{ "name": "prefers-reduced-motion", "value": "reduce" }] sets media features from that step on ([] clears them)
// It prints one line per step: the eval result (or the error) and the file written. Page errors are printed at the end.
import { spawn } from 'node:child_process'; import { mkdir, writeFile, readFile, rm } from 'node:fs/promises'; import { join, resolve } from 'node:path'; import os from 'node:os';
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const steps = JSON.parse(await readFile(a[0], 'utf8')), out = resolve(a[1]); await mkdir(out, { recursive: true });
const url = opt('url', 'http://127.0.0.1:8799/'), W = +opt('w', 844), H = +opt('h', 390), DPR = +opt('dpr', 2), port = +opt('port', 9300 + Math.floor(Math.random() * 500));
const edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'];
const { existsSync } = await import('node:fs'); const exe = edge.find(existsSync); if (!exe) throw Error('Edge not found');
const prof = join(os.tmpdir(), 'theia-shot-' + port);
const child = spawn(exe, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--no-first-run', '--disable-gpu-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
const zz = ms => new Promise(r => setTimeout(r, ms));
let target; for (let i = 0; i < 60 && !target; i++) { await zz(250); try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); target = l.find(t => t.type === 'page'); } catch { } }
if (!target) { child.kill(); throw Error('Edge did not open its DevTools port'); }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const wait = new Map(), errs = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { const [r, j] = wait.get(m.id); wait.delete(m.id); m.error ? j(Error(m.error.message)) : r(m.result); }
  if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errs.push(m.params.entry.text + ' ' + (m.params.entry.url || '')); };
const send = (method, params = {}) => new Promise((r, j) => { wait.set(++id, [r, j]); ws.send(JSON.stringify({ id, method, params })); });
const size = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: DPR, mobile: true, screenOrientation: w > h ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } });
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await size(W, H);
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
const go = async u => { await send('Page.navigate', { url: u }); for (let i = 0; i < 80; i++) { await zz(150); const r = await send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true }); if (r.result.value === 'complete') break; } await zz(900); };
await go(url);
for (const s of steps) {
  let res = '';
  try {
    if (s.size) await size(s.size[0], s.size[1]);
    if (s.media) await send('Emulation.setEmulatedMedia', { features: s.media });
    if (s.reload) await go(s.url || url);
    if (s.eval) { const r = await send('Runtime.evaluate', { expression: `(async()=>{${s.eval}})()`, awaitPromise: true, returnByValue: true, userGesture: true }); res = r.exceptionDetails ? 'ERROR ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text) : JSON.stringify(r.result.value ?? null); }
    await zz(s.wait ?? 600);
    if (s.shot !== false) { const p = await send('Page.captureScreenshot', { format: 'png' }); await writeFile(join(out, s.name + '.png'), Buffer.from(p.data, 'base64')); }
  } catch (e) { res = 'ERROR ' + e.message; }
  if (s.dump) await writeFile(join(out, s.dump), String(res)); // the whole result, untruncated
  console.log(`${s.name}: ${String(res).slice(0, 400)}${s.shot === false ? '' : '  -> ' + join(out, s.name + '.png')}`);
}
console.log(errs.length ? 'PAGE ERRORS (' + errs.length + '):\n' + [...new Set(errs)].slice(0, 20).join('\n') : 'page errors: 0');
ws.close(); child.kill(); await zz(400); await rm(prof, { recursive: true, force: true }).catch(() => { });
