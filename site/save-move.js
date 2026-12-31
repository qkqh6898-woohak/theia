// Moving a save to another browser or device: a text code (copy, paste) or a file that also carries the forged cards.
// A code can come from anyone, so nothing in it is trusted: only the keys below are written, every value is checked first,
// and the save then goes through the normal load() of ui.js after a page reload.
//   code: THEIA1.<d deflate-raw | r raw>.<body length, base 36>.<crc32 of the body, hex>.<base64url body>
//   body: JSON { g: 'theia', ver, at, forged, keys: { key: value } }
//   file: "THEIASAVE1 <code length> <card list bytes> <crc32 of the card list>\n" + code + card list (JSON) + pictures and videos, end to end
window.SaveMove = (() => {
  const KNIGHTS = 'starlight-knights-v1', CHESS = 'starlight-chess-v1', BACKUP = 'theia-save-backup', NOTE = 'theia-move-note';
  const MB = 1024 ** 2, MAX_CODE = 2 * MB, MAX_JSON = 2 * MB, MAX_FILE = 60 * MB, MAX_CARDS = 300; // characters, bytes, bytes, cards
  const has = Object.hasOwn, obj = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  const stop = text => { throw Object.assign(Error(text), { say: true }); };
  const BROKEN = '저장 내용이 올바르지 않아 가져올 수 없어요.', CUT = '끝부분이 잘렸어요. 처음부터 끝까지 다시 복사해 주세요.';

  // ---- what is moved. Left out on purpose: starlight-dev and theia-room (who this device is in friend matches),
  // starlight-chess-v1-d and -l-d (a friend match in progress, tied to those two and gone after 6 hours), and sessionStorage.
  const CLEAN = {
    [KNIGHTS](s) { // cards, gold, gems, stages, team, goals
      if (!obj(s) || s.v !== 1 || !obj(s.cards)) stop(BROKEN);
      for (const o of Object.values(s.cards)) if (obj(o) && o.lv > 40) o.lv = 40; // load() has no upper limit, and a refund counts level by level
      return s;
    },
    [KNIGHTS + '-p'](p) { // sound, speed, automatic skills
      if (!obj(p)) return null;
      for (const k of Object.keys(p)) {
        const v = p[k], level = /^v(All|Fx|Bgm)$/.test(k);
        if (typeof v !== 'number' && typeof v !== 'boolean' || (k === 'speed' || k === 'cs') && !whole(v, 1, 3) || level && !(v >= 0 && v <= 1)) delete p[k];
      }
      return p;
    },
    [CHESS](g) { // the solo game in progress; one the game itself could not open is left out
      const U = Chess.U, num = Number.isFinite, unit = u => obj(u) && has(U, u.id) && whole(u.star, 1, 9) && Array.isArray(u.items) && u.items.every(item) && num(u.uid);
      const item = i => typeof i === 'string' && has(Chess.ITEMS, i);
      try {
        const fine = obj(g) && (g.v === 2 || g.v === 3) && whole(g.round, 1, 999) && obj(g.pool) && Object.entries(g.pool).every(([id, n]) => has(U, id) && num(n))
          && Array.isArray(g.P) && g.P.length === 8 && g.P.every(p => obj(p) && ['hp', 'gold', 'xp'].every(k => num(p[k])) && whole(p.lv, 1, 20)
            && p.units.every(unit) && p.items.every(item) && p.shop.every(i => !i || has(U, i)));
        if (!fine) return null;
        Chess.Game.load(structuredClone(g), Math.random).pack();
        return g;
      } catch (e) { return null; }
    },
    [CHESS + '-r'](r) { // the chess record
      if (!obj(r)) return null;
      for (const k of ['n', 'win', 'best', 'lv', 'seen']) if (!whole(r[k], 0, k === 'lv' ? 2 : 1e9)) r[k] = 0;
      return r;
    },
    [CHESS + '-l'](l) { // the report of the last solo fight
      const row = u => obj(u) && (has(Chess.U, u.id) || has(Core.MON, u.id)) && Number.isFinite(u.star ?? 1) && Number.isFinite(u.d);
      return obj(l) && Array.isArray(l.A) && Array.isArray(l.B) && l.A.every(row) && l.B.every(row) && (!l.ace || has(Chess.U, l.ace.id) || has(Core.MON, l.ace.id)) ? l : null;
    },
    'theia-guide': o => obj(o) && typeof o.enabled === 'boolean' ? { enabled: o.enabled } : null, // the play helper
  };
  const KEYS = Object.keys(CLEAN);
  // The screens put some of these values into markup as they are, so no text in a save may hold a character that means something there.
  function plain(v, depth = 0) {
    if (depth > 12) stop(BROKEN);
    const word = s => { if (s.length > 200 || !/^[\w가-힣 .,·+-]*$/.test(s) || s === '__proto__') stop(BROKEN); };
    if (typeof v === 'string') word(v);
    else if (Array.isArray(v)) v.forEach(x => plain(x, depth + 1));
    else if (obj(v)) for (const [k, x] of Object.entries(v)) { word(k); plain(x, depth + 1); }
  }
  const newer = (a, b) => { const [x, y] = [a, b].map(v => v.split('.').map(Number)); const i = x.findIndex((n, k) => n !== y[k]); return i >= 0 && x[i] > y[i]; };

  // ---- the text code ----
  const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 8; k--;) n = n & 1 ? n >>> 1 ^ 0xedb88320 : n >>> 1; return n; });
  const crc = bytes => { let c = ~0; for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ c >>> 8; return (~c >>> 0).toString(16).padStart(8, '0'); };
  const utf = s => new TextEncoder().encode(s), text = b => new TextDecoder('utf-8', { fatal: true }).decode(b);
  const to64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const from64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function through(bytes, stream, limit) { // reads at most `limit` bytes, so a tiny code cannot unpack into gigabytes
    const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = []; let size = 0;
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      if ((size += value.length) > limit) { reader.cancel().catch(() => { }); stop('저장 내용이 너무 커서 가져올 수 없어요.'); }
      parts.push(value);
    }
    return new Uint8Array(await new Blob(parts).arrayBuffer());
  }
  async function pack(data) {
    let bytes = utf(JSON.stringify(data)), kind = 'r';
    try { bytes = await through(bytes, new CompressionStream('deflate-raw'), MAX_JSON); kind = 'd'; } catch (e) { } // an older browser: not compressed
    const body = to64(bytes);
    return `THEIA1.${kind}.${body.length.toString(36)}.${crc(utf(body))}.${body}`;
  }
  async function unpack(input) {
    if (input.length > MAX_CODE) stop('코드가 너무 길어요. 테이아에서 만든 코드인지 확인해 주세요.');
    const code = input.replace(/[\s\u200b-\u200f\u2060\ufeff]+/g, ''); // chat apps break long lines
    if (!code) stop('코드를 먼저 붙여 넣어 주세요.');
    const head = /THEIA(\d{1,3})\./.exec(code);
    if (!head) stop('테이아 저장 코드가 아니에요. THEIA1.로 시작하는 코드를 붙여 넣어 주세요.');
    if (head[1] !== '1') stop('더 새로운 버전에서 만든 코드예요. 이 기기의 게임을 먼저 업데이트해 주세요.');
    const m = /THEIA1\.([dr])\.([0-9a-z]{1,6})\.([0-9a-f]{8})\.([\w-]*)/.exec(code), size = m ? parseInt(m[2], 36) : 0;
    if (!m || m[4].length < size) stop('코드 ' + CUT);
    const body = m[4].slice(0, size);
    if (crc(utf(body)) !== m[3]) stop('코드 일부가 바뀌었어요. 다시 복사해 붙여 넣어 주세요.');
    if (m[1] === 'd' && !window.DecompressionStream) stop('이 브라우저가 오래되어 코드를 풀 수 없어요. 브라우저를 업데이트해 주세요.');
    let data;
    try {
      let bytes = from64(body);
      if (m[1] === 'd') bytes = await through(bytes, new DecompressionStream('deflate-raw'), MAX_JSON);
      data = JSON.parse(text(bytes));
    } catch (e) { if (e.say) throw e; stop(BROKEN); }
    if (!obj(data) || data.g !== 'theia' || typeof data.ver !== 'string' || !/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(data.ver) || !obj(data.keys)) stop(BROKEN);
    if (newer(data.ver, Shell.ver)) stop(`더 새로운 버전(${data.ver})의 저장이에요. 이 기기의 게임(${Shell.ver})을 먼저 업데이트해 주세요.`);
    const keys = {};
    for (const k of KEYS) {
      let v = has(data.keys, k) ? data.keys[k] : null;
      if (v !== null) { try { plain(v); } catch (e) { stop(BROKEN); } v = CLEAN[k](v); }
      if (v === null && k === KNIGHTS) stop(BROKEN);
      keys[k] = v;
    }
    return { ver: data.ver, at: whole(data.at, 1, 8e15) ? data.at : 0, forged: whole(data.forged, 0, 1e5) ? data.forged : 0, keys, cards: [] };
  }

  // ---- this device ----
  const parse = s => { try { return JSON.parse(s); } catch (e) { return null; } };
  const raw = () => Object.fromEntries(KEYS.map(k => [k, localStorage.getItem(k)]));
  function current() { Shell.save(); const r = raw(); return { ver: Shell.ver, at: Date.now(), keys: Object.fromEntries(KEYS.map(k => [k, parse(r[k])]).filter(([, v]) => v !== null)) }; }
  const backup = () => { try { const b = parse(localStorage.getItem(BACKUP)); return obj(b) && obj(b.keys) && typeof b.keys[KNIGHTS] === 'string' ? b : null; } catch (e) { return null; } };
  function put(values) { // all or nothing; values are strings, null removes the key
    const old = raw(), write = o => { for (const k of KEYS) if (typeof o[k] !== 'string') localStorage.removeItem(k); for (const k of KEYS) if (typeof o[k] === 'string') localStorage.setItem(k, o[k]); };
    try { write(values); } catch (e) { write(old); stop('이 브라우저의 저장 공간이 부족해요. 저장은 그대로예요.'); }
  }
  async function restart(note, last) { // nothing may write the old game back over the new save while the page goes away
    try { sessionStorage.setItem(NOTE, note); } catch (e) { }
    Storage.prototype.setItem = () => { };
    try { await last?.(); } catch (e) { }
    location.reload();
  }
  const store = (mode, work) => window.TheiaCardForge.transact(mode, work);
  async function forged() { try { await window.TheiaCardForge.ready; return await store('readonly', s => s.getAll()); } catch (e) { return []; } }
  const drop = ids => ids.length ? store('readwrite', s => { let r; for (const id of ids) r = s.delete(id); return r; }) : null;

  async function replace(save) {
    let added = [];
    if (save.cards.length) {
      const mine = new Set((await forged()).map(c => c.id)), fresh = save.cards.filter(c => !mine.has(c.id));
      try { if (fresh.length) await store('readwrite', s => { let r; for (const c of fresh) r = s.add(c); return r; }); }
      catch (e) { stop('직접 만든 카드를 저장할 공간이 부족해요. 저장은 그대로예요.'); }
      added = fresh.map(c => c.id);
    }
    const before = localStorage.getItem(BACKUP);
    try {
      try { localStorage.setItem(BACKUP, JSON.stringify({ at: Date.now(), ver: Shell.ver, keys: raw(), added })); } catch (e) { stop('이 브라우저의 저장 공간이 부족해요. 저장은 그대로예요.'); }
      put(Object.fromEntries(KEYS.map(k => [k, save.keys[k] === null ? null : JSON.stringify(save.keys[k])])));
    } catch (e) {
      try { before === null ? localStorage.removeItem(BACKUP) : localStorage.setItem(BACKUP, before); } catch (x) { }
      try { await drop(added); } catch (x) { }
      throw e;
    }
    await restart('저장을 가져왔어요.');
  }
  async function undo(b) {
    put(b.keys);
    localStorage.removeItem(BACKUP);
    await restart('이전 저장으로 되돌렸어요.', () => drop((Array.isArray(b.added) ? b.added : []).filter(id => typeof id === 'string')));
  }

  // ---- the file ----
  const TYPES = { 'image/png': 12, 'image/apng': 12, 'image/jpeg': 12, 'image/gif': 12, 'image/webp': 12, 'video/mp4': 20, 'video/webm': 20 }; // MB, the limits of the card workshop
  // Some screens put a card's words into markup as they are. A file can come from someone else, so its words are made harmless on the way in.
  const TAME = { '<': '＜', '>': '＞', '&': '＆', '"': '＂', "'": '’', '`': '｀' }, tame = s => s.replace(/[<>&"'`]/g, c => TAME[c]);
  const WORDS = { name: 32, role: 16, t1: 32, t2: 32, sk: 32, d: 120 }, NUMBERS = ['r', 'atk', 'hp', 'p', 'x'], BLOBS = ['artBlob', 'motionBlob', 'skillBlob'];
  async function makeFile(code) {
    const all = await forged(), list = [], blobs = []; let size = code.length;
    for (const c of all) {
      const b = BLOBS.map(k => c[k] instanceof Blob ? c[k] : null), n = b.reduce((a, x) => a + (x ? x.size : 0), 0);
      if (!b[0] || list.length >= MAX_CARDS || size + n > MAX_FILE - MAX_JSON) continue;
      size += n; blobs.push(...b.filter(Boolean));
      const o = { id: c.id, el: c.el, k: c.k, b: b.map(x => x && [x.size, x.type]) };
      for (const k of [...Object.keys(WORDS), ...NUMBERS]) if (c[k] !== undefined) o[k] = c[k];
      list.push(o);
    }
    const cards = utf(JSON.stringify(list));
    return { blob: new Blob([`THEIASAVE1 ${code.length} ${cards.length} ${crc(cards)}\n`, code, cards, ...blobs], { type: 'application/octet-stream' }), all: all.length, in: list.length };
  }
  async function readFile(file) {
    if (file.size > MAX_FILE) stop('파일이 너무 커요. 60MB까지 가져올 수 있어요.');
    const m = /^THEIASAVE1 (\d{1,7}) (\d{1,7}) ([0-9a-f]{8})\n/.exec(await file.slice(0, 64).text());
    if (!m) { if (file.size > MAX_CODE) stop('테이아 저장 파일이 아니에요.'); return unpack(await file.text()); } // a text file with just the code
    const [codeSize, cardSize] = [+m[1], +m[2]]; let at = m[0].length;
    if (cardSize > MAX_JSON) stop(BROKEN);
    if (at + codeSize + cardSize > file.size) stop('파일 ' + CUT.replace('처음부터 끝까지 다시 복사해', '파일을 다시 받아'));
    const save = await unpack(await file.slice(at, at += codeSize).text());
    const bytes = new Uint8Array(await file.slice(at, at += cardSize).arrayBuffer());
    if (crc(bytes) !== m[3]) stop('파일 일부가 바뀌었어요. 파일을 다시 받아 주세요.');
    let list; try { list = JSON.parse(text(bytes)); } catch (e) { stop(BROKEN); }
    if (!Array.isArray(list) || list.length > MAX_CARDS) stop(BROKEN);
    const ids = new Set();
    for (const o of list) {
      const good = obj(o) && typeof o.id === 'string' && /^custom_[0-9a-f]{32}$/.test(o.id) && !ids.has(o.id) && typeof o.name === 'string' && o.name.trim()
        && has(Core.EL, o.el) && typeof o.k === 'string' && /^[a-z]{2,12}$/.test(o.k) && Array.isArray(o.b) && o.b.length === 3 && o.b[0]
        && o.b.every((b, i) => b === null || Array.isArray(b) && has(TYPES, b[1]) && whole(b[0], 1, TYPES[b[1]] * MB) && (i || b[1].startsWith('image/')));
      if (!good) stop(BROKEN);
      ids.add(o.id);
      const c = { id: o.id, el: o.el, k: o.k };
      for (const k in WORDS) if (typeof o[k] === 'string') c[k] = tame(o[k]).slice(0, WORDS[k]);
      for (const k of NUMBERS) if (Number.isFinite(o[k])) c[k] = o[k];
      for (const [i, b] of o.b.entries()) {
        if (b && at + b[0] > file.size) stop('파일 ' + CUT.replace('처음부터 끝까지 다시 복사해', '파일을 다시 받아'));
        c[BLOBS[i]] = b ? new Blob([await file.slice(at, at += b[0]).arrayBuffer()], { type: b[1] }) : null;
      }
      c.motionType = c.motionBlob?.type; c.skillMotionType = c.skillBlob?.type;
      save.cards.push(c);
    }
    return save;
  }

  // ---- the window ----
  const modal = document.querySelector('#modal'), q = s => modal.querySelector(s), inApp = () => /TheiaApp\//.test(navigator.userAgent);
  const num = n => Number.isFinite(n) ? Math.max(0, Math.floor(n)).toLocaleString('ko-KR') : '0';
  const when = t => { if (!t) return '알 수 없음'; const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear() === new Date().getFullYear() ? '' : d.getFullYear() + '년 '}${d.getMonth() + 1}월 ${d.getDate()}일 ${p(d.getHours())}:${p(d.getMinutes())}`; };
  let leave = null, job = 0; // where the back button goes; a number that changes with every screen, so a late answer is dropped
  function frame(tab, body, foot, name = '저장 옮기기') {
    job++; modal.hidden = false;
    modal.innerHTML = `<div class="g-frame dlg dlg-move" role="dialog" aria-modal="true" aria-label="${name}"><header class="g-head dlg-head"><h2>${name}</h2><span class="g-micro">Save</span>${tab
      ? `<nav class="g-tabs" role="tablist">${[['out', '내보내기'], ['in', '가져오기']].map(([k, n]) => `<button type="button" role="tab" data-mv="${k}" aria-selected="${k === tab}">${n}</button>`).join('')}</nav>` : ''}<button type="button" class="g-btn ghost icon rw-x" aria-label="닫기">×</button></header>${body}<footer class="dlg-foot">${foot}</footer></div>`;
    const tap = f => () => { Sound.play('click'); f(); };
    q('.rw-x').onclick = tap(() => { job++; leave.end(); });
    if (q('#mvback')) q('#mvback').onclick = tap(() => { job++; leave.back(); });
    modal.querySelectorAll('[data-mv]').forEach(b => b.onclick = tap(b.dataset.mv === 'out' ? showOut : showIn));
    return job;
  }
  const BACK = '<button type="button" class="g-btn ghost mv-left" id="mvback">설정으로</button>';
  const tell = (t, bad) => { const e = q('#mvmsg'); if (e) { e.textContent = t; e.classList.toggle('bad', !!bad); } };
  const reason = e => { if (!e.say) console.warn('저장 옮기기 실패', e); return e.say ? e.message : '저장을 옮기지 못했어요. 저장은 그대로예요.'; };

  async function showOut() {
    const mine = frame('out', `<div class="mv-main"><textarea id="mvcode" readonly spellcheck="false" aria-label="저장 코드" placeholder="코드를 만들고 있어요."></textarea><p id="mvmsg" class="mv-msg" role="status">코드를 복사해 다른 기기의 가져오기에 붙여 넣어 주세요.</p></div>
      <aside class="g-panel flat mv-side"><h3>함께 옮겨요</h3><p>기사와 카드, 골드와 보석, 모험과 체스 기록, 설정</p><p id="mvforged" hidden></p></aside>`,
      `${BACK}${inApp() ? '' : '<button type="button" class="g-btn" id="mvsave" disabled>파일로 저장</button>'}<button type="button" class="g-btn primary" id="mvcopy" disabled>코드 복사</button>`);
    let code, cards;
    try { const now = current(); cards = await forged(); code = await pack({ g: 'theia', ver: now.ver, at: now.at, forged: cards.length, keys: now.keys }); }
    catch (e) { if (mine === job) tell(reason(e), 1); return; }
    if (mine !== job) return;
    const box = q('#mvcode'); box.value = code; q('#mvcopy').disabled = false;
    if (cards.length) { q('#mvforged').hidden = false; q('#mvforged').textContent = `직접 만든 카드 ${cards.length}장은 그림이 커서 코드에 없어요.${inApp() ? '' : ' 파일로 저장하면 함께 옮겨요.'}`; }
    q('#mvcopy').onclick = async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(code); ok = true; } catch (e) { }
      if (mine !== job) return;
      if (!ok) { box.focus(); box.select(); box.setSelectionRange(0, code.length); try { ok = document.execCommand('copy'); } catch (e) { } }
      Sound.play(ok ? 'claim' : 'error');
      if (ok) { Shell.toast('코드를 복사했어요.'); tell('복사했어요. 다른 기기의 가져오기에 붙여 넣어 주세요.'); }
      else { box.focus(); box.select(); tell('자동으로 복사하지 못했어요. 선택된 코드를 길게 눌러 복사해 주세요.', 1); }
    };
    if (q('#mvsave')) {
      q('#mvsave').disabled = false;
      q('#mvsave').onclick = async () => {
        try {
          const f = await makeFile(code), a = document.createElement('a'), d = new Date(), url = URL.createObjectURL(f.blob);
          a.href = url; a.download = `theia-save-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.theia`; a.click();
          setTimeout(() => URL.revokeObjectURL(url), 60000); Sound.play('claim');
          if (mine === job) tell(f.in < f.all ? `파일을 저장했어요. 직접 만든 카드는 60MB까지만 담겨 ${f.all}장 중 ${f.in}장이 들어갔어요.` : f.in ? `파일을 저장했어요. 직접 만든 카드 ${f.in}장도 들어 있어요.` : '파일을 저장했어요.', f.in < f.all);
        } catch (e) { if (mine === job) tell(reason(e), 1); }
      };
    }
  }

  function showIn(value = '') {
    const old = backup();
    const mine = frame('in', `<div class="mv-main"><textarea id="mvcode" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="가져올 저장 코드" placeholder="THEIA1.로 시작하는 코드를 붙여 넣어 주세요."></textarea><p id="mvmsg" class="mv-msg" role="alert"></p></div>
      <aside class="g-panel flat mv-side"><h3>${old ? '되돌리기' : '바꾸기 전에'}</h3>${old ? `<p>${when(old.at)}에 바꾸기 전 저장이 남아 있어요.</p><button type="button" class="g-btn" id="mvundo">되돌리기</button>` : '<p>코드를 확인하면 지금 저장과 나란히 보여 줘요. 바로 바뀌지 않아요.</p>'}</aside>`,
      `${BACK}<button type="button" class="g-btn" id="mvload">파일에서 불러오기</button><input type="file" id="mvfile" hidden><button type="button" class="g-btn primary" id="mvcheck">코드 확인</button>`);
    if (typeof value === 'string') q('#mvcode').value = value;
    const check = async work => {
      tell('확인하고 있어요.');
      const buttons = [q('#mvcheck'), q('#mvload')]; buttons.forEach(b => b.disabled = true);
      try { const save = await work(); if (mine === job) confirm(save, q('#mvcode').value); }
      catch (e) { if (mine === job) { Sound.play('error'); tell(reason(e), 1); } }
      finally { buttons.forEach(b => b.disabled = false); }
    };
    q('#mvcheck').onclick = () => check(() => unpack(q('#mvcode').value));
    q('#mvload').onclick = () => q('#mvfile').click();
    q('#mvfile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) check(() => readFile(f)); };
    if (old) q('#mvundo').onclick = () => { Sound.play('click'); confirmUndo(old); };
  }

  const sum = s => { const k = s.keys[KNIGHTS] || {}, ids = Object.keys(obj(k.cards) ? k.cards : {}), knights = ids.filter(id => Core.CARDS.some(c => c.id === id)).length, g = s.keys[CHESS];
    return [s.ver, num(k.gold), num(k.gems), `${Math.min(Core.STAGES.length, +num(k.cleared).replace(/,/g, ''))}/${Core.STAGES.length}`, `${knights}명 · ${ids.length - knights}장`, g ? `${num(g.round)}라운드` : '없음']; };
  function compare(name, warn, left, a, b, timeA, act, label, cancel) {
    const rows = ['게임 버전', '골드', '보석', '깬 스테이지', '기사 · 카드', '진행 중인 체스'], x = sum(a), y = sum(b);
    const mine = frame('', `<div class="mv-main mv-compare"><table class="g-num"><thead><tr><th scope="col"><span class="mv-hide">항목</span></th><th scope="col">${left}</th><th scope="col">지금 저장</th></tr></thead><tbody>${rows.map((n, i) => `<tr><th scope="row">${n}</th><td>${x[i]}</td><td>${y[i]}</td></tr>`).join('')}<tr><th scope="row">저장한 때</th><td>${when(timeA)}</td><td>지금</td></tr></tbody></table></div>
      <aside class="g-panel flat mv-side">${warn}<p id="mvmsg" class="mv-msg" role="alert"></p></aside>`,
      `<button type="button" class="g-btn ghost mv-left" id="mvno">취소</button><button type="button" class="g-btn primary" id="mvyes">${label}</button>`, name);
    q('#mvno').onclick = () => { Sound.play('click'); cancel(); };
    q('#mvyes').onclick = async () => {
      const lock = on => modal.querySelectorAll('button').forEach(e => { e.disabled = on; });
      lock(true);
      try { await act(); } catch (e) { if (mine === job) { lock(false); Sound.play('error'); tell(reason(e), 1); } }
    };
  }
  function confirm(save, typed) {
    const n = save.cards.length, miss = Math.max(0, save.forged - n);
    const cards = `${n ? `<p>직접 만든 카드 ${n}장도 가져와요.</p>` : ''}${miss ? `<p>직접 만든 카드 ${miss}장은 들어 있지 않아요.</p>` : ''}`;
    compare('저장 바꾸기', `<h3>지금 저장이 바뀌어요</h3><p>이 기기의 지금 저장은 없어지고 가져온 저장으로 바뀌어요.</p><p>바꾼 뒤 한 번 되돌릴 수 있어요.</p>${cards}`,
      '가져올 저장', save, current(), save.at, () => replace(save), '이 저장으로 바꾸기', () => showIn(typed));
  }
  function confirmUndo(b) {
    const n = Array.isArray(b.added) ? b.added.length : 0, old = { ver: /^[\d.]{1,14}$/.test(b.ver) ? b.ver : '-', keys: Object.fromEntries(KEYS.map(k => [k, parse(b.keys[k])])) };
    compare('되돌리기', `<h3>이전 저장으로 돌아가요</h3><p>이 기기의 지금 저장은 없어지고, 다시 가져올 수 없어요.</p>${n ? `<p>파일로 들어온 직접 만든 카드 ${n}장도 빠져요.</p>` : ''}`,
      '이전 저장', old, current(), b.at, () => undo(b), '되돌리기', () => showIn());
  }

  addEventListener('load', () => { // the word after the reload
    try { const t = sessionStorage.getItem(NOTE); if (t) { sessionStorage.removeItem(NOTE); setTimeout(() => window.Shell?.toast(t), 700); } } catch (e) { }
  });
  return { open(back, end) { leave = { back, end }; showOut(); } };
})();
