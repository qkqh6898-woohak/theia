(() => {
  'use strict';
  // recorded sounds: assets/snd/<name>.mp3. GAIN evens out how loud each file was made.
  const GAIN = { click: 0.66, buy: 1.88, sell: 1.66, place: 2.21, reroll: 1.61, xp: 0.84, item: 1.15, fuse: 1.26, up2: 1.26, up3: 0.63, hit: 1.24, crit: 0.63, heal: 1.1, die: 2.4, boom: 0.71, fire: 0.75, water: 1.16, wind: 0.78, light: 1.52, dark: 0.54, win: 1.19, lose: 0.6, error: 0.98, claim: 1.24 }, SKIP = { click: .09, reroll: .3, dark: .35, water: .08, wind: .06 }; // SKIP: silence at the front of a file
  const FX = ['click', 'buy', 'sell', 'place', 'reroll', 'xp', 'item', 'fuse', 'up2', 'up3', 'hit', 'crit', 'heal', 'die', 'boom', 'fire', 'water', 'wind', 'light', 'dark', 'win', 'lose', 'error', 'claim', 'start', 'cosmic', 'pick'];
  const ALIAS = { streak: 'win', champion: 'up3' }, LEVEL = { click: .5, hit: .35, crit: .5, place: .6, skill: .6, die: .5, heal: .5, buy: .6, xp: .6, reroll: .6, error: .5 };
  const gaps = { hit: .084, crit: .14, skill: .18, heal: .23, die: .19, boom: .24 }, FADE = 3, BGM = .3;
  // several songs for each scene; /*songs*/ holds [file, loudness] made by dev/songs.py
  const SONGS = {'boss': [['boss_1', 0.95, 85.02], ['boss_2', 0.95, 36.24], ['boss_3', 0.95, 68.16], ['boss_4', 0.95, 68.76], ['boss_5', 0.95, 84.68], ['boss_6', 0.95, 58.84], ['boss_7', 0.95, 70.98]], 'cards': [['cards_1', 0.76, 69.0], ['cards_2', 0.76, 43.78]], 'castle': [['castle_1', 0.84, 60.6]], 'champion': [['champion_1', 1, 78.84], ['champion_2', 1, 71.94], ['champion_3', 1, 77.96]], 'duo': [['duo_1', 0.8, 61.44], ['lobby_8', 0.8, 60.66]], 'eclipse': [['eclipse_1', 0.9, 65.02], ['fight_12', 0.9, 58.32], ['fight_5', 0.9, 80.32]], 'monster': [['fight_1', 0.86, 75.0], ['fight_6', 0.86, 75.0], ['monster_1', 0.86, 51.76], ['monster_2', 0.86, 41.66]], 'water': [['fight_10', 0.88, 65.36], ['fight_8', 0.88, 51.0], ['water_1', 0.88, 67.0]], 'ruins': [['fight_11', 0.88, 77.92], ['fight_4', 0.88, 37.28], ['ruins_1', 0.88, 63.5]], 'frost': [['fight_2', 0.88, 52.72], ['fight_3', 0.88, 55.1], ['frost_1', 0.88, 61.66]], 'forge': [['fight_7', 0.88, 74.54], ['fight_9', 0.88, 56.76], ['forge_1', 0.88, 52.5], ['forge_2', 0.88, 59.0]], 'final': [['final_1', 0.95, 81.0], ['final_2', 0.95, 45.0], ['final_3', 0.95, 72.88], ['final_4', 0.95, 66.0], ['final_5', 0.95, 77.42], ['final_6', 0.95, 44.62]], 'home': [['home_1', 0.8, 48.6], ['lobby_1', 0.8, 78.0], ['lobby_3', 0.8, 65.94], ['lobby_7', 0.8, 78.56]], 'lobby': [['lobby_10', 0.8, 82.92], ['lobby_2', 0.8, 48.22], ['lobby_6', 0.8, 54.22]], 'gate': [['lobby_4', 0.8, 67.0], ['lobby_9', 0.8, 66.5]], 'map': [['lobby_5', 0.8, 75.74], ['map_1', 0.8, 63.0], ['map_2', 0.8, 66.38]], 'prep': [['prep_1', 0.68, 68.06], ['prep_10', 0.68, 59.8], ['prep_2', 0.68, 43.96], ['prep_3', 0.68, 61.26], ['prep_4', 0.68, 53.7], ['prep_5', 0.68, 56.74], ['prep_6', 0.68, 48.2], ['prep_7', 0.68, 72.38], ['prep_8', 0.68, 64.92], ['prep_9', 0.68, 64.8]], 'result': [['result_1', 0.8, 71.24], ['result_2', 0.8, 76.2], ['result_3', 0.8, 56.96]], 'reveal': [['reveal_1', 0.95, 38.56]], 'summon': [['summon_1', 0.76, 57.96], ['summon_2', 0.76, 57.62]]}, KEEP = { prep: 3, lobby: 1, result: 1, home: 2, summon: 2, cards: 2, map: 2, castle: 1, gate: 2, duo: 2, reveal: 1 }; // KEEP: how many visits in a row stay with one song, going on where it stopped
  const voices = new Set(), raw = Object.create(null), buffers = Object.create(null), last = Object.create(null);
  let under; const vol = k => { const v = read()[k]; return Number.isFinite(v) ? v : .8; };
  let ctx, mix, master, tracks, timer = 0, wanted = false;
  let read = () => ({ snd: 0 }), mode = 'none', hitPitch = 0;
  const allowed = () => !document.hidden && !!read().snd;
  const file = name => raw[name] = raw[name] || fetch(`assets/snd/${name}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { delete raw[name]; return null; });
  // the callback form works on old iPhones too; a copy is decoded because decoding empties the bytes
  const decode = (c, a) => new Promise(ok => { try { const p = c.decodeAudioData(a.slice(0), ok, () => ok(null)); if (p && p.catch) p.catch(() => ok(null)); } catch { ok(null); } });
  function get(name) { const b = buffers[name]; if (b) return b; const c = ctx; return buffers[name] = file(name).then(a => a && decode(c, a)).then(x => { if (x) buffers[name] = x; else delete buffers[name]; return x; }); }
  async function warm() { for (const n of FX) await get(n); }
  function note(t, name, gain, rate = 1, cap = 24) {
    const sample = get(name); if (sample.then || voices.size >= cap || gain <= 0) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = sample; s.playbackRate.value = rate; g.gain.value = gain * (GAIN[name] || 1); s.connect(g).connect(mix);
    const voice = { cut() { s.stop(); end(); } };
    function end() { if (!voices.delete(voice)) return; s.onended = null; s.disconnect(); g.disconnect(); }
    voices.add(voice); s.onended = end; s.start(t, SKIP[name] || 0);
  }
  function play(name, opt = {}) {
    if (!ctx || ctx.state !== 'running' || !allowed()) return;
    const f = name === 'skill' ? (['fire', 'water', 'wind', 'light', 'dark'].includes(opt?.el) ? opt.el : 'light') : name === 'xp' && opt?.levelUp ? 'up2' : ALIAS[name] || name; if (!FX.includes(f)) return;
    const volume = Number.isFinite(opt?.volume) ? Math.max(0, Math.min(1, opt.volume)) : 1, loud = vol('vFx') * 1.1, now = ctx.currentTime, key = name === 'skill' ? 'skill:' + f : name;
    if (!volume || now - (last[key] ?? -Infinity) < (gaps[name] || .03)) return; last[key] = now;
    note(now, f, volume * loud * (LEVEL[name] ?? .7), name === 'hit' || name === 'crit' ? .92 + (hitPitch++ % 5) * .04 : 1, name === 'hit' ? 10 : 24);
  }
  // a song starts again before it ends, one over the other, so the seam is not heard. len: where the beat fits its own start again
  function part(track, t) {
    const b = get(track.file); if (b.then) return; const T = track.len || b.duration, s = ctx.createBufferSource(), g = ctx.createGain(), at = Math.max(t, track.next || 0), off = track.next || track.pos > T - 12 ? 0 : track.pos, end = at + T - off; s.buffer = b; track.pos = 0; track.zero = at - off;
    g.gain.setValueAtTime(track.on.size || off ? 0 : 1, at); if (track.on.size || off) g.gain.linearRampToValueAtTime(1, at + (off ? .8 : FADE)); g.gain.setValueAtTime(1, end - FADE); g.gain.linearRampToValueAtTime(0, end);
    s.connect(g).connect(track.bus); const one = { s, g }; track.on.add(one); s.onended = () => { track.on.delete(one); s.disconnect(); g.disconnect(); }; s.start(at, off); track.next = end - FADE; keep(track);
  }
  function quiet(track) { if (track.on.size && KEEP[track.scene]) track.pos = Math.max(0, ctx.currentTime - track.zero); for (const { s, g } of track.on) { s.onended = null; try { s.stop(); } catch { } s.disconnect(); g.disconnect(); } track.on.clear(); track.next = 0; }
  // two songs stay unpacked (a round goes back and forth between them); the others give their memory back
  const near = []; function keep({ file }) { const i = near.indexOf(file); if (i >= 0) near.splice(i, 1); near.unshift(file); for (const n of near.splice(2)) if (tracks.some(t => t.file === n && t.on.size)) near.push(n); else if (!buffers[n]?.then) delete buffers[n]; }
  // which song a scene gets: shuffled, never the same one twice in a row. Math.random only: a fight for two must not be touched
  const bags = {}, now = {}; let visits = {};
  function draw(scene) { const L = SONGS[scene].map(x => x[0]); let b = bags[scene]; if (!b || !b.length) { b = L.slice(); for (let i = b.length; i > 1;) { const j = Math.random() * i-- | 0; [b[i], b[j]] = [b[j], b[i]]; } if (b.length > 1 && b[b.length - 1] === now[scene]) b.unshift(b.pop()); bags[scene] = b; } return b.pop(); }
  const after = {}; const ahead = scene => after[scene] = after[scene] || draw(scene);
  function choose(scene) { if (now[scene] && KEEP[scene] && (visits[scene] = (visits[scene] || 0) + 1) < KEEP[scene]) return now[scene]; visits[scene] = 0; const old = tracks && tracks.find(a => a.name === now[scene]); if (old) old.pos = 0; now[scene] = ahead(scene); after[scene] = null; return now[scene]; }
  function halt() { clearInterval(timer); timer = 0; }
  function tick() {
    if (!allowed() || ctx.state !== 'running') return halt();
    const t = ctx.currentTime; let active = false;
    for (const a of tracks) { if (!a.to) { if (t >= a.changed + 1.2) { if (a.next || a.on.size) quiet(a); } else active = true; continue; } active = true; if (!a.next || t > a.next - 1) part(a, t + .02); }
    if (!active) halt(); else if (!timer) timer = setInterval(tick, 250);
  }
  function wake() {
    if (!allowed() || ctx.state !== 'running') return halt();
    const t = ctx.currentTime, target = (read().bgm ?? 1) ? mode : 'none', want = target !== 'none' && tracks.find(a => a.name === song);
    // a long song takes a moment to unpack: the one playing goes on until the next is ready
    if (want && !want.to && !(buffers[want.file] && !buffers[want.file].then)) { if (want.wait !== ctx) { const c = want.wait = ctx; Promise.resolve(get(want.file)).then(x => { want.wait = null; if (x && ctx === c) wake(); }); } return tick(); }
    for (const a of tracks) {
      const to = +(a.name === song && a.scene === target);
      if (to === a.to) continue;
      const progress = Math.min(1,(t-a.changed)/(a.dur||1)), level = a.from+(a.to-a.from)*progress;
      const g = a.bus.gain;
      g.cancelScheduledValues(t); g.setValueAtTime(level,t); a.dur = to && !KEEP[a.scene] ? .12 : 1; g.linearRampToValueAtTime(to,t+a.dur); // a fight song comes in on its first beat
      a.from = level; a.to = to; a.changed = t;
    }
    tick();
  }
  function sync(gesture = false) {
    if (!ctx) return;
    const on = allowed();
    master.gain.value = on ? .82 * vol('vAll') : 0; if (under) under.gain.value = BGM * 1.4 * vol('vBgm');
    if (!on) {
      halt();
      for (const v of voices) v.cut();
      if (wanted) { wanted = false; ctx.suspend().catch(() => {}); }
      return;
    }
    if (!wanted || ctx.state === 'interrupted' || (gesture && ctx.state !== 'running')) { wanted = true; ctx.resume().catch(() => {}); }
    wake();
  }
  // iOS may come back with a context that says 'running' while its clock stands still: build a new one at the next touch
  let check = 0, stalled = null;
  function back() {
    sync(); clearTimeout(check); if (!ctx || !allowed()) return; const c = ctx, t = c.currentTime;
    check = setTimeout(() => { if (ctx === c && allowed()) stalled = c.state !== 'running' || c.currentTime <= t ? { c, t: c.currentTime } : null; }, 600);
  }
  function renew() {
    const s = stalled; stalled = null; if (!s || ctx !== s.c || (ctx.state === 'running' && ctx.currentTime > s.t)) return;
    halt(); s.c.onstatechange = null; for (const v of [...voices]) v.cut(); for (const k of Object.keys(last)) delete last[k]; for (const a of tracks) quiet(a); ctx = null; wanted = false; s.c.close().catch(() => {});
  }
  function ensureAudio() {
    if (!allowed()) return false;
    renew();
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try { ctx = new AC(); } catch { return false; }
      master = ctx.createGain(); master.gain.value = 0;
      mix = ctx.createDynamicsCompressor(); mix.threshold.value = -17; mix.ratio.value = 5;
      mix.connect(master).connect(ctx.destination);
      under = ctx.createGain(); under.gain.value = BGM * 1.4 * vol('vBgm'); under.connect(master);
      tracks = Object.entries(SONGS).flatMap(([scene, L]) => L.map(([name, vol, len]) => { const bus = ctx.createGain(), g = ctx.createGain(); g.gain.value = vol; bus.gain.value = 0; bus.connect(g).connect(under); return { name, scene, len, file: 'bgm_' + name, bus, on: new Set(), next: 0, from: 0, to: 0, changed: -Infinity, pos: 0 }; }));
      warm();
      ctx.onstatechange = wake;
    }
    sync(true);
    return true;
  }
  function unlock(e) {
    if (!e.isTrusted) return;
    ensureAudio();
  }
  function resume() { return ensureAudio(); }
  function status() {
    return {
      state: ctx ? ctx.state : 'locked',
      mode,
      song,
      playing: !!(ctx && ctx.state === 'running' && tracks && tracks.some(a => a.to > 0 && a.on.size > 0)),
      vAll: vol('vAll'),
      vBgm: vol('vBgm'),
      vFx: vol('vFx'),
    };
  }
  function init(getPrefs) { if (typeof getPrefs === 'function') read = getPrefs; sync(); }
  for (const e of ['mousedown','pointerup','touchend','keydown'])
    window.addEventListener(e,unlock,{ capture:true, passive:true });
  window.addEventListener('click',unlock);
  document.addEventListener('visibilitychange',back);
  window.addEventListener('pageshow',back);
  let song = '', spare = ''; // one song waits unpacked; an unused one gives its memory back
  function unpack(f) { if (spare && spare !== f && !near.includes(spare) && !buffers[spare]?.then && !tracks.some(a => a.file === spare && (a.on.size || a.name === song))) delete buffers[spare]; spare = f; get(f); }
  function music(next, then = 'ruins') {
    const m = SONGS[next] ? next : 'none'; if (m !== mode && m !== 'none') song = choose(m); mode = m; if (!ctx) return; wake();
    const next2 = m === 'prep' ? then : KEEP[m] || m === 'none' || (visits.prep || 0) + 1 < KEEP.prep ? '' : 'prep'; if (next2 && (read().bgm ?? 1) && allowed()) setTimeout(() => { if (ctx && mode === m) unpack('bgm_' + ahead(next2)); }, 1200); // the next song must start at once
  }
  function stop() {
    for (const v of voices) v.cut();
    music('none');
  }
  window.Sound = { init, play, music, stop, resume, status };
})();
