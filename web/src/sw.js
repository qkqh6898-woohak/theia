// Service worker of the public web build: a fast start, and a start without a network after one visit.
// Only three kinds of GET requests are answered here (see `fetch` below). Everything else - /ws, /api/*, videos,
// Range requests, other hosts, any new route - is left to the browser as if this file did not exist.
//
//   the page (/)          network first; the kept copy when the network fails, answers 5xx or takes over WAIT ms
//   *.js?v= and *.css?v=  kept copy first: the address carries a mark of the content, so a kept copy is never out of date
//   /assets/              kept copy first, refreshed in the background (same file name, new content between versions)
//
// The page and its scripts are kept as one set per build and are only ever stored together, by `install`. A page from
// the network is NOT stored on its own: without its scripts it could not start.
const BUILD = 'dev', CODE = [], FILES = []; // filled in by dev/buildweb.py from index.html
const SHELL = 'theia-shell-' + BUILD, ASSETS = 'theia-assets-1', PAGE = '/', WAIT = 4000;
const kept = url => caches.match(url, { ignoreVary: true }).catch(() => undefined);
const whole = res => res.status === 200 && res.type === 'basic' && !res.redirected; // no 206 pieces, no error pages

// The server ignores ?v=, so an old address can bring new content. Only content that fits its mark may be kept.
async function fits(url, res) {
  if (url.includes('/review-card-assets.js?')) return true; // dev/webserver.mjs writes this one on the fly
  const sum = await crypto.subtle.digest('SHA-256', await res.arrayBuffer());
  return [...new Uint8Array(sum)].map(b => b.toString(16).padStart(2, '0')).join('').startsWith(new URL(url).searchParams.get('v'));
}

async function shell() {
  const box = await caches.open(SHELL), full = u => new URL(u, location.origin).href;
  const page = await fetch(PAGE, { cache: 'no-cache' }), text = await page.clone().text();
  if (!whole(page) || !CODE.every(u => text.includes('"' + u + '"'))) throw Error('page of another build');
  await Promise.all(CODE.map(async u => {
    const url = full(u), had = await kept(url); if (had) return box.put(url, had); // unchanged since the last build
    const res = await fetch(url, { cache: 'no-cache' });
    if (!whole(res) || !await fits(url, res.clone())) throw Error('file of another build ' + u);
    await box.put(url, res);
  }));
  const files = await caches.open(ASSETS);
  await Promise.all(FILES.map(async u => { const res = await fetch(full(u), { cache: 'no-cache' }); if (whole(res)) await files.put(full(u), res); }));
  await box.put(full(PAGE), page); // last: a kept page means that all of its files are there
}

// A failed install (offline half way, a deploy still spreading) leaves the old worker and its set alone; the browser tries again on the next start.
// skipWaiting: the new worker takes over at once. That is safe because a running page has all of its scripts already and they are never loaded late.
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(shell()); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  try { for (const k of await caches.keys()) if (k.startsWith('theia-') && k !== SHELL && k !== ASSETS) await caches.delete(k); } catch (err) { }
  await self.clients.claim(); // the page of the very first visit gets its pictures kept too
})()));

// the browser or the player emptied the cache but kept the worker: store the set again
async function mend() { if (!await (await caches.open(SHELL)).match(PAGE, { ignoreVary: true })) await shell(); }
async function page(e) {
  const net = fetch(e.request); let t;
  const late = new Promise(r => { t = setTimeout(r, WAIT); });
  try {
    const res = await Promise.race([net, late]);
    if (res && res.status < 500) { e.waitUntil(mend().catch(() => { })); return res; } // a redirect of a navigation has status 0 and belongs to the browser
  } catch (err) { } finally { clearTimeout(t); }
  const box = await caches.open(SHELL).catch(() => null), old = await box?.match(PAGE, { ignoreVary: true }).catch(() => undefined);
  if (old) net.catch(() => { });
  return old || net;
}

async function code(e) {
  const had = await kept(e.request.url); if (had) return had;
  const res = await fetch(e.request);
  if (whole(res)) { const one = res.clone(), two = res.clone(); e.waitUntil((async () => { if (await fits(e.request.url, one)) await (await caches.open(SHELL)).put(e.request.url, two); })().catch(() => { })); }
  return res;
}

const fresh = new Set(); // pictures already asked for again since the page was opened
async function asset(e) {
  const url = e.request.url, had = await kept(url);
  if (had) { if (!fresh.has(url)) { fresh.add(url); e.waitUntil(renew(url, had.headers.get('etag')).catch(() => fresh.delete(url))); } return had; }
  const res = await fetch(e.request); fresh.add(url);
  if (whole(res)) { const copy = res.clone(); e.waitUntil(caches.open(ASSETS).then(c => c.put(url, copy)).catch(() => { })); }
  return res;
}
async function renew(url, tag) {
  const res = await fetch(url, { cache: 'no-cache', priority: 'low' }), box = await caches.open(ASSETS);
  if (res.status === 404) return box.delete(url);
  if (whole(res) && !(tag && tag === res.headers.get('etag'))) await box.put(url, res);
}

const MEDIA = /\.(mp4|webm|m4v|mov)$/i, isAsset = u => u.origin === location.origin && u.pathname.startsWith('/assets/') && !MEDIA.test(u.pathname);
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || q.headers.has('range') || q.destination === 'video' || q.destination === 'audio') return;
  const u = new URL(q.url); if (u.origin !== location.origin) return;
  if (q.mode === 'navigate') { if (u.pathname === '/' || u.pathname === '/index.html') { fresh.clear(); e.respondWith(page(e)); } return; }
  if (/^\/[\w.-]+\.(js|css)$/.test(u.pathname) && /^\?v=[0-9a-f]{10}$/.test(u.search)) return e.respondWith(code(e));
  if (isAsset(u)) e.respondWith(asset(e));
});

// The first visit loads its pictures before this worker is in charge; the page names them once so that they are kept as well.
self.addEventListener('message', e => {
  if (e.data?.t !== 'keep' || !Array.isArray(e.data.urls)) return;
  const list = e.data.urls.slice(0, 600).filter(x => { try { return isAsset(new URL(x)); } catch (err) { return false; } });
  const one = async () => { for (let url; (url = list.pop());) try { if (await kept(url)) continue; const res = await fetch(url, { cache: 'force-cache' }); if (whole(res)) await (await caches.open(ASSETS)).put(url, res); } catch (err) { } };
  e.waitUntil(Promise.all([one(), one(), one(), one()]));
});
