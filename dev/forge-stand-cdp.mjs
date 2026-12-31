// Small DevTools driver for the card workshop checks (real file inputs, which shotcdp.mjs cannot fill). No npm packages.
import { spawn } from 'node:child_process'; import { mkdir, writeFile, rm } from 'node:fs/promises'; import { existsSync } from 'node:fs'; import { join } from 'node:path'; import os from 'node:os';
export const zz = ms => new Promise(r => setTimeout(r, ms));
export async function browser({ url, port, out, w = 844, h = 390, dpr = 2 }) {
  const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync), prof = join(os.tmpdir(), 'theia-forge-' + port);
  await rm(prof, { recursive: true, force: true }).catch(() => { }); await mkdir(out, { recursive: true });
  const child = spawn(exe, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--no-first-run', '--mute-audio', '--hide-scrollbars', `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
  let t; for (let i = 0; i < 60 && !t; i++) { await zz(250); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch { } }
  if (!t) { child.kill(); throw Error('no DevTools port'); }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const wait = new Map(), errors = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (wait.has(m.id)) { const [r, j] = wait.get(m.id); wait.delete(m.id); m.error ? j(Error(m.error.message)) : r(m.result); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon/.test(m.params.entry.url || '')) errors.push(m.params.entry.text + ' ' + (m.params.entry.url || '')); };
  const send = (method, params = {}) => new Promise((r, j) => { wait.set(++id, [r, j]); ws.send(JSON.stringify({ id, method, params })); });
  const size = (W, H) => send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: dpr, mobile: true, screenOrientation: { type: 'landscapePrimary', angle: 90 } });
  const ev = async js => { const r = await send('Runtime.evaluate', { expression: `(async()=>{const q=s=>document.querySelector(s),z=ms=>new Promise(r=>setTimeout(r,ms));${js}})()`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const go = async u => { await send('Page.navigate', { url: u || url }); for (let i = 0; i < 80; i++) { await zz(150); if (await ev('return document.readyState').catch(() => '') === 'complete') break; } await zz(900); };
  const shot = async name => { const p = await send('Page.captureScreenshot', { format: 'png' }); await writeFile(join(out, name + '.png'), Buffer.from(p.data, 'base64')); };
  const files = async (selector, paths) => { const { root } = await send('DOM.getDocument'), { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector }); await send('DOM.setFileInputFiles', { nodeId, files: paths }); };
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('DOM.enable'); await size(w, h); await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await go();
  return { ev, go, shot, size, files, errors, close: async () => { ws.close(); child.kill(); await zz(400); await rm(prof, { recursive: true, force: true }).catch(() => { }); } };
}
