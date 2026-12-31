// Auto-battler screens. Rules live in chess.js.
window.Sound = window.Sound || { init() { }, play() { }, music() { }, stop() { } };
const ChessUI = (() => {
  const X = Chess, C = Core, $ = s => document.querySelector(s), root = $('#chess'), KEY = 'starlight-chess-v1';
  const SK = { aoe: '적 1명과 옆 칸 적까지 피해', cosmos: '적 1명과 주변 2칸 적까지 피해 · 다른 아군의 스킬 게이지도 채움', nuke: '적 1명에게 아주 큰 피해', multi: '아무 적이나 골라 여러 번 공격', exec: '체력이 적은 적 공격 · 절반 밑이면 피해가 더 커짐', weaken: '적 1명에게 큰 피해 · 공격력을 35% 낮춤', stun: '가장 센 적에게 피해를 주고 잠깐 멈추게 함', shield: '주변 2칸 아군에게 보호막', heal: '많이 다친 아군 3명 치유', bless: '다친 아군 3명 치유 · 아군 모두 공격력 +25%' };
  const PRIZE = [[300, 900], [180, 700], [130, 500], [90, 400], [60, 300], [40, 200], [30, 150], [20, 100]], LV = [['쉬움', -2], ['보통', 0], ['어려움', 2]];
  const EMI = { wing: 'star', spark: 'flame', veil: 'shield', road: 'orb' }, tico = k => EMI[k] || 't-' + k; // unique traits borrow an icon
  const IT = Object.keys(X.ITEMS).filter(k => !k.includes('g')), badge = i => { if (i.includes('g')) return `<b class="it emb2 ${i.length > 1 ? 'full' : ''}" style="--ex:${['g', 'ag', 'bg', 'cg', 'dg', 'eg', 'fg', 'gg'].indexOf(i) % 4};--ey:${['g', 'ag', 'bg', 'cg', 'dg', 'eg', 'fg', 'gg'].indexOf(i) >> 2}"></b>`; const n = IT.indexOf(i); return `<b class="it ${i.length > 1 ? 'full' : ''}" style="--ix:${n % 7};--iy:${Math.floor(n / 7)}"></b>`; };
  const TX = {"boom": "해빙 폭발", "up": "승급", "upStat": "공격력 {} → {}", "upHp": "체력 {} → {}", "ldr": "지휘관", "ldrD": "내 이름과 초상으로 전장에 표시돼요.", "ldrBtn": "변경", "ldrNone": "기사를 소환하면 지휘관을 바꿀 수 있어요.", "ldGrow": "7라운드부터 Lv.2 · 효과 1.2배\n14라운드부터 Lv.3 · 효과 1.4배", "ldLv": "효과 {}배", "ldUp": "전술 스킬 강화 · {} Lv.{}", "synAria": "배치하면 {} 시너지가 발동하거나 강화돼요.", "foldOpen": "상점 열기", "foldClose": "상점 접기", "aimHint": "드래그하면 범위가 보여요. 손을 떼면 발동해요.", "aimBtn": "조준 중", "tipFoe": "적×{}", "tipAlly": "아군×{}", "tipNone": "없음", "rngTip": "사거리 {}칸", "shdTip": "보호막 {}명", "capTip": "배치 한도에 도달했어요.", "lastWin": "지난 전투 · 승리", "lastLose": "지난 전투 · 패배", "rvTitle": "{}라운드 전투 기록", "rvMe": "나", "rvFoe": "상대", "rvDmg": "막대가 길수록 더 많은 피해를 입혔어요.", "rvLead": "전술 스킬로 입힌 피해는 제외했어요.", "rvClose": "닫기", "rvFinal": "마지막 전투 기록", "mixHint":"가진 재료끼리 바로 합칠 수 있어요.","mixBtn":"합치기","mixNeed":"재료 부족","mixDone":"{} 완성","magUsed":"장착한 아이템을 모두 돌려받았어요.","magNone":"장착한 아이템이 없어요.","gearNext":"둘이 하기에서는 다음 전투부터 적용돼요.","dmgTitle":"피해량","dmgMe":"나","dmgFoe":"상대","dmgClose":"닫기","dmgMore":"전투 기록","help1": "상점 카드에는 배치 시 발동하거나 강화되는 시너지가 표시돼요.", "help2": "전술 스킬은 알맞은 때에 자동으로 나가요. 직접 쓰려면 스킬을 누른 뒤 원하는 위치를 터치하세요."};
  Object.assign(TX, { kindItem: '아이템', kindPart: '아이템 재료', kindTrait: '시너지', kindLead: '전술 스킬', remain: '{}장' });
  Object.assign(TX, DUO_TX, window.Net ? NET_TX : null); // words for two players (duo-text.js); the website version has its own (net-text.js)
  const say = (k, ...a) => a.reduce((s, x) => s.replace('{}', x), TX[k]);
  let eye = null, dmgOn = 0, dmgSide = 0, dmgT = 0, grew = 0, fold = true, aimAt = null, aimPid = null, tipKey = '', last = null; // shop folded in battle, aimed cell, last fight summary
  let aim = false, raf3 = 0, last3 = 0, slow = .016, slowT = 0, hov = null, hovI = null, quiet = 0; 
  let G, me, sel = null, item = null, f = null, raf = 0, els = new Map(), W = 0, cw = 0, st = 0, drag = null, rec, peek = null, look = null, H = 0, D = null, flip = false, beat = 0;
  const chibi = id => C.MON[id] ? `assets/monsters/m_${id}.webp` : `assets/chibi/${id}.webp`, face = (id, s) => `assets/cards/${id}${s > 1 || NEWART[id] ? 2 : 1}.webp`;
  const loadRec = () => { try { rec = JSON.parse(localStorage.getItem(KEY + '-r')); } catch (e) { } rec = rec || { n: 0, win: 0, best: 0, lv: 0, seen: 0 }; };
  const put = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch (e) { } };
  // the record of the last fight: a two-player game keeps its own, so it never shows or erases the solo one
  const lastKey = () => KEY + (D ? '-l-d' : '-l'), putLast = () => put(lastKey(), D ? { g: D.g, last } : last);
  const readLast = () => { try { const o = JSON.parse(localStorage.getItem(lastKey())); return G.round === 1 ? null : D ? (o?.g === D.g ? o.last : null) : o; } catch (e) { return null; } };
  const saved = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); return o && (o.v === 2 || o.v === 3) && o.P.every(p => p.units.every(u => X.U[u.id]) && p.shop.every(i => !i || X.U[i])) && Object.keys(o.pool).every(id => X.U[id]) ? o : null; } catch (e) { return null; } };

  let seat = 'solo';
  function lobby(view) {
    loadRec(); const o = saved(), od = savedDuo(); if (od && !o) seat = 'duo';
    view.innerHTML = `<div class="clob"><div class="cart" aria-hidden="true"></div>
      <div class="ctabs g-tabs" role="group" aria-label="대전 방식"><button data-seat="solo">혼자 하기</button><button data-seat="duo">친구와 하기</button><button id="chelp">${ico('help')}도움말</button></div>
      <section class="solo"><h3>난이도<span class="g-micro">8 PLAYERS</span></h3><div class="seg g-seg" role="group" aria-label="난이도">${LV.map((l, i) => `<button data-l="${i}" aria-pressed="${rec.lv === i}">${l[0]}</button>`).join('')}</div>
      <p class="lobr">순위에 따라 보석과 골드를 받아요. 1위는 보석 300개!</p><p class="solo-record"><span>최고 순위 <b>${rec.best ? `${rec.best}위` : '—'}</b></span><span>플레이 <b>${rec.n}판</b></span><span>1위 <b>${rec.win}회</b></span></p></section>${duoPanel()}
      <div id="ldr" class="ldr"></div>
      <div class="cstart">${o ? cta('cgo', o.P[0].hp > 0 && !o.over ? '이어하기' : '결과 보기', `${o.round}라운드 · 체력 ${o.P[0].hp}`) + '<button class="again" id="cnew">새로 시작</button>' : cta('cnew', '게임 시작', '')}</div></div>`; duoWire(view); ldrWire(view);
    const pick = () => { view.firstChild.dataset.seat = seat; view.querySelectorAll('[data-seat]').forEach(b => b.tagName === 'BUTTON' && b.setAttribute('aria-pressed', b.dataset.seat === seat)); if (root.hidden) Sound.music(seat === 'duo' ? 'duo' : 'gate'); }; pick();
    view.querySelectorAll('button[data-seat]').forEach(b => b.onclick = () => { seat = b.dataset.seat; Sound.play('click'); pick(); });
    $('#chelp').onclick = () => manual();
    view.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { rec.lv = +b.dataset.l; put(KEY + '-r', rec); view.querySelectorAll('[data-l]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    if (o) $('#cgo').onclick = () => { D = null; G = X.Game.load(o, Math.random); open(); };
    $('#cnew').onclick = () => { const b = $('#cnew'); if (o && b.dataset.ok !== '1') { b.dataset.ok = '1'; b.textContent = '한 번 더 누르면 저장된 게임이 사라져요'; return; } fresh(); };
  }
  function manual(end) { const m = document.querySelector('#modal'); m.hidden = false; m.innerHTML = `<div class="sheet wide">${HELP()}</div>`; m.querySelector('#cok').onclick = () => { m.hidden = true; m.innerHTML = ''; end?.(); }; }
  function fresh() { put(KEY + '-l', null); last = null; D = null; G = new X.Game(Math.random, LV[rec.lv][1]); open(); }
  // The selected portrait identifies the player. Legacy games still use its element for commander skills.
  const mine = () => C.CARDS.filter(c => Shell.S.cards[c.id]).sort((a, b) => b.r - a.r), cmdr = () => { if (!rec) loadRec(); const L = mine(); return (L.find(c => c.id === rec.cmd) || L[0] || C.BY.eng).id; };
  const por = (id, z = 1.6, a = 1) => { const e = Shell.S.cards[id]?.evo; return `background-image:url(${face(id, e ? 2 : 1)});${faceCss(id, e ? 1 : 0, z, a)}`; };
  function ldrWire(view) {
    const b = view.querySelector('#ldr'), id = cmdr(), c = C.BY[id], L = mine(), e = Shell.S.cards[id]?.evo; view.querySelector('.cart').style.backgroundImage = `url(${face(id, e ? 2 : 1)})`;
    b.innerHTML = `<div class="lwho ${c.el}"><small>대표 기사</small><b>${c.name}</b><i>전장 초상화 · 지휘관으로 표시</i></div>${L.length ? `<div class="llist" role="group" aria-label="대표 기사 선택">${L.map(x => `<button class="${x.el} ${x.id === id ? 'on' : ''}" data-c="${x.id}" aria-label="${x.name}" aria-pressed="${x.id === id}"><span class="lpic" style="${por(x.id)}"></span></button>`).join('')}</div>` : '<p class="lno">기사를 소환하면 대표 기사를 바꿀 수 있어요.</p>'}`;
    b.querySelectorAll('[data-c]').forEach(e => e.onclick = () => { const x = b.querySelector('.llist').scrollLeft; rec.cmd = e.dataset.c; put(KEY + '-r', rec); Sound.play('click'); ldrWire(view); b.querySelector('.llist').scrollLeft = x; });
  }
  const speed = () => f && D && D.pvp ? 1 : Shell.prefs.cs || 1;
  function open() {
    Sound.music('prep', tune(G.mon));
    me = G.P[mi()]; names(); f = null; flip = false; aimAt = aimPid = null; last = readLast(); sel = eye = item = peek = look = drag = hov = hovI = null; dmgOn = 0; aim = false; grew = 0; root.classList.remove('aiming', 'dragging'); els.clear(); root.hidden = false; const md = document.querySelector('#modal'); md.hidden = true; md.innerHTML = '';
    root.innerHTML = `<header class="hud"><div class="hud-side"><button id="cx" aria-label="나가기">${ico('back')}</button></div><div class="hc"><button id="cphase" type="button" aria-haspopup="dialog"></button><h2 id="cr" class="round"></h2></div><div class="hvs"><span id="cfoe"></span><span id="ctime"></span></div><div class="hud-side hud-tools"><button id="cset" aria-label="설정">${ico('adjust')}</button></div></header>
      <aside class="cl" aria-label="시너지와 장비"><div id="ct" class="ct"></div><div id="cpan" hidden></div><div id="ci" class="ci"></div></aside>
      <div id="cb" class="cb"><div id="cf"></div><div id="cint" role="img"></div><div id="cg"></div><p id="cdep"></p><canvas id="c3"></canvas><div id="cduo" hidden><i class="dot"></i><b></b><span></span><u></u><button id="cthx" type="button" hidden>${TX.thanks}</button></div><div id="cu"></div><div id="cfx"></div><div id="ctip" hidden></div><div id="cm" hidden></div></div>
      <div id="cn" class="cn" role="group" aria-label="대기석"></div><div id="cp" class="cp" role="group" aria-label="순위와 정찰"></div><section id="cdmg" hidden></section><section id="cround-detail" hidden role="dialog" aria-labelledby="cround-title"></section>
      <div class="cplate"><div id="codds" role="group"></div><span id="clv"></span><span id="cinterestCue" aria-hidden="true"></span></div><button id="clock"></button><div class="cbt"><button id="cxl" type="button"></button><button id="cgold" type="button"></button><button id="cxp"></button><button id="cre"></button></div><div id="cshop" class="cshop"></div><div id="cinfo" class="cinfo" hidden></div>
      <div class="cgo">${cta('cgo2', '전투 시작', ' ')}</div><div class="cside"><div id="ckey"></div><button id="cld" class="cld" hidden></button></div><div id="cov" class="cov" hidden></div>`;
    $('#cthx').onclick = () => { if (!D || !D.thx) return; D.thx = 0; $('#cthx').hidden = true; Duo.send({ k: 'P' }); Sound.play('click'); Shell.toast(TX.thanked); };
    $('#cphase').onclick = () => roundInfo(f?.rn || G.round, '#cphase', true);
    $('#cr').onclick = e => { const b = e.target.closest('[data-round]'); if (b) roundInfo(+b.dataset.round, `#cr [data-round="${b.dataset.round}"]`); };
    $('#cx').onclick = leaveAsk; $('#cld').onclick = useLead; $('#cset').onclick = () => { Sound.play('click'); Shell.settings(() => f && D && D.pvp ? TX.speed : ''); }; $('#ct').addEventListener('scroll', () => { if (G.round === 4) refreshGuide(); });
    $('#cxp').onclick = () => { const l = me.lv; if (G.buyXp(me)) { Sound.play('xp', { levelUp: me.lv > l }); if (me.lv > l) { Shell.toast(`${me.lv}레벨 달성 · 배치 한도 ${G.cap(me)}명`); } done(); } };
    $('#cgold').onclick = () => { const g = G.income(me); Shell.toast(`다음 라운드 골드 +${g.base + g.interest + g.streak} · 기본 ${g.base} · 이자 ${g.interest}${g.streak ? ` · ${me.streak > 0 ? '연승' : '연패'} ${g.streak}` : ''}`); };
    $('#cxl').onclick = () => { const q = X.XPNEED[me.lv] - me.xp; Shell.toast(me.lv >= X.MAXLV ? '최대 레벨이에요' : `${me.lv + 1}레벨까지 경험치 ${q} · 구매 ${Math.ceil(q / 4)}번(${4 * Math.ceil(q / 4)}골드)`); };
    $('#cre').onclick = () => { if (G.reroll(me)) { Sound.play('reroll'); done(); nudge($('#cshop'), 'prep-reroll', 160); } };
    $('#clock').onclick = () => { me.lock = !me.lock; done(); }; $('#cgo2').onclick = battle;
    if (!rec) loadRec(); Stage.init($('#c3')); Stage.later([...me.units.map(u => u.id), ...me.shop.filter(Boolean)]); size(); done(); cancelAnimationFrame(raf3); last3 = 0; raf3 = requestAnimationFrame(stage);
    if (me.hp <= 0 || G.over) final(); clearInterval(beat); if (D) beat = setInterval(pulseDuo, 400);
  }
  // leaving always asks first: go on, save and leave, or give the game up. A game with a friend cannot be saved for later alone.
  function leaveAsk() {
    if (G.over || me.hp <= 0) return f ? 0 : close(); const two = linked(), row = (id, c, b, d) => `<button class="lv ${c}" id="${id}"><b>${b}</b><small>${d}</small></button>`;
    over(`<h2>${LV_TX.title}</h2><p>${two ? LV_TX.duoText : LV_TX.text}</p><div class="lvs">${row('lgo', 'go', LV_TX.go, LV_TX.goD)}${two ? '' : row('lsave', '', LV_TX.save, LV_TX.saveD)}${two ? row('lend', 'end', LV_TX.duoEnd, LV_TX.duoEndD) : row('lend', 'end', LV_TX.end, LV_TX.endD)}</div>`, 'leave');
    $('#lgo').onclick = () => { $('#cov').hidden = true; if (!f) done(); }; if ($('#lsave')) $('#lsave').onclick = () => close();
    $('#lend').onclick = () => { if (!two) put(D ? KEY + '-d' : KEY, null); close(1); };
  }
  function close(quit) {
    if (quit !== 1 && f && f.over && !f.done && !linked()) { note(f.m, f.over === (flip ? 'B' : 'A')); const log = G.resolve(new Map([[f.m, f]])); last.dmg = log.lost[me.i]; putLast(); if (me.hp > 0 && !G.over) G.start(); save(); }
    if (D && !D.solo && !D.end) { Duo.send({ k: 'B' }); Duo.finish(); put(KEY + '-d', null); }
    clearInterval(beat); if (D) Duo.finished(null); if (D && D.again) Duo.again(null); if (D && D.end) Duo.finish(); D = null; flip = false; cancelAnimationFrame(raf); cancelAnimationFrame(raf3); f = null; Sound.stop(); const c3 = $('#c3'); if (c3) Stage.release(c3); root.hidden = true; root.innerHTML = ''; els.clear(); Shell.go('chess'); }
  function save() { if (D) put(KEY + '-d', { g: D.g, role: D.role, mode: D.mode, solo: D.solo || G.over || me.hp <= 0 ? 1 : 0, pal: D.pal, room: window.Net?.url, t: Date.now(), p: G.pack() }); else put(KEY, G.pack()); }
  // a short motion on something that stays on screen, started again when pressed again
  const nudges = new WeakMap(); function nudge(e, c, ms) { clearTimeout(nudges.get(e)); if (e.classList.contains(c)) { e.classList.remove(c); void e.offsetWidth; } e.classList.add(c); nudges.set(e, setTimeout(() => e.classList.remove(c), ms + 24)); }
  function levelCue() { nudge($('#cxl'), 'prep-level', 240); if (!f) nudge($('#cdep'), 'prep-level', 240); }
  function prepHud(g) { // level up between rounds, and one more coin of interest
    const c = $('#cinterestCue'), old = prepHud.was || {}, now = prepHud.was = { G, me: me.i, lv: me.lv, tier: g.interest, r: G.round }; if (old.G !== G && !(D && old.me === me.i && old.r)) return;
    if (now.lv > old.lv) { levelCue(); if (now.r > old.r) Sound.play('xp', { levelUp: true }); }
    if (now.tier < old.tier) c.classList.remove('prep-interest'); if (now.tier > old.tier) { c.textContent = `이자 +${g.interest}`; nudge(c, 'prep-interest', 700); if (now.lv === old.lv) Sound.play('click', { volume: .4 }); }
  }
  function done() { if (me.hp > 0 && !G.over) save(); later(); draw(); } // also in battle: what was bought stays bought, the round is simply fought again

  // geometry
  let clear = 38; // the bars of the back row stay this far below the top edge
  function size() { const b = $('#cb'); if (!b) return; root.classList.add('snap'); clearTimeout(size.t); size.t = setTimeout(() => root.classList.remove('snap'), 60); W = b.clientWidth; H = b.clientHeight; const R = View.box(b), h = View.box($('.hud')), n = View.box($('#cn')), l = View.box($('.cl')), p = View.box($('#cp')); const fit = top => Stage.fit(W, H, [Math.max(0, top), Math.max(0, R.right - p.left), Math.max(0, R.bottom - n.top - 9), Math.max(0, l.right - R.left)]), low = h.bottom - R.top - 3; clear = 38; // on a wide screen the back row stands between the two halves of the top strip
    if (W / H < 1.6) fit(low); else { fit(6); clear = 22; if (Stage.project(-2.95, -2.2, 1.6)[0] < View.box($('.hc')).right - R.left || Stage.project(2.95, -2.2, 1.6)[0] > View.box($('.hvs')).left - R.left) { fit(low); clear = 38; } }
     Stage.ground($('#cf')); spot(); if (me) bench3(); cw = Stage.project(0, 0)[2]; root.style.setProperty('--cw', cw / 56); grid(); }
  const w0 = (r, c) => [c + (r & 1) * .5 - 2.75, (r - 2.5) * .87], wp = (r, c) => flip ? w0(5 - r, 5 - c) : w0(r, c), row = r => flip ? 5 - r : r, sd = s => flip ? 1 - s : s, ms = () => flip ? 1 : 0, pos = (r, c) => Stage.project(...wp(r, c));
  function grid() {
    const pts = L => L.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '), at = L => pts(L.map(p => Stage.project(...p))); // a dark plate under the cells and an outline around each of them
    let h = '', line = `<polygon class="plate" points="${at([[-3.5, -2.85], [3.5, -2.85], [3.5, 2.85], [-3.5, 2.85]])}"/><polyline class="mid" points="${at([[-3.5, 0], [3.5, 0]])}"/>`; for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { const [x, z] = w0(r, c), q = [0, 1, 2, 3, 4, 5].map(i => Stage.project(x + Math.sin(i * Math.PI / 3) * .54, z + Math.cos(i * Math.PI / 3) * .54)); line += `<polygon class="${r < 3 ? 'e' : 'm'}" points="${pts(q)}"/>`; const X0 = Math.min(...q.map(p => p[0])), Y0 = Math.min(...q.map(p => p[1])), w = Math.max(...q.map(p => p[0])) - X0, e = Math.max(...q.map(p => p[1])) - Y0; h += `<i class="hx ${r < 3 ? 'e' : ''}" data-cell="${r},${c}" style="left:${X0 + w / 2}px;top:${Y0 + e / 2}px;width:${w}px;height:${e}px;clip-path:polygon(${q.map(p => `${p[0] - X0}px ${p[1] - Y0}px`).join()})"></i>`; } $('#cg').innerHTML = `<svg class="cells" width="${W}" height="${H}" aria-hidden="true">${line}</svg>${h}`;
  }
  const slim = id => C.MON[id] ? C.MON[id].boss ? 1 : .94 : .86; // bodies a little smaller than their cells
  const tall = id => slim(id) * (Stage.HT[id] ? Stage.HT[id] * (C.MON[id]?.boss ? 1.16 : C.MON[id] ? .97 : 1) : 1.68); // where the bars sit above each body
  const bar = cell => Math.max(30, Math.min(44, cell - 9)).toFixed(1) + 'px'; // bars of neighbours do not touch
  const grow = () => H > W * 1.2 ? 1.18 : 1; // tall board: cells cannot get wider, so the knights do
  const stars = n => n ? `<em class="rk r${n}" role="img" aria-label="${n}등급">${ico('rank' + n)}</em>` : '';
  const near = (id, star) => star < 3 && me.units.filter(u => u.id === id && u.star === star).length === 2; // one more copy and they merge
  function unit(k, id, star, items, side, r, c, on) {
    let e = els.get(k); const key = id + star + (items || []).join();
    if (!e) { e = document.createElement('div'); $('#cu').append(e); els.set(k, e); e.dataset.k = ''; }
    e.u = { id, star, items: items || [] }; Stage.load(id); if (e.dataset.k !== key) { e.dataset.k = key; e.gk = ''; e.className = `cu ${side ? 'foe' : ''} ${C.MON[id]?.boss ? 'boss' : ''}`; e.innerHTML = `<div class="bars"><u><s></s><q></q></u><u class="mn"><s style="transform:scaleX(0)"></s></u>${stars(C.MON[id] ? 0 : star)}<span class="its">${(items || []).map(badge).join('')}</span></div><img src="${chibi(id)}" alt="" draggable="false">`; }
    const [x, y, wd] = pos(r, c), big = star === 3 ? 1.16 : star === 2 ? 1.07 : 1; e.p = Object.assign(e.p || { st: 'idle', t: Math.random() * 3 }, { id, side, w: wp(r, c), big }); e.style.width = wd * 1.18 * big + 'px'; e.style.setProperty('--bw', bar(wd)); e.style.setProperty('--bt', Math.min(y - clear, y - Stage.project(...e.p.w, tall(id) * big * grow())[1]) + 'px'); e.style.transform = `translate(${x}px,${y}px)`; e.style.zIndex = row(r) * 2 + 2; e.classList.toggle('sel', !!on); e.classList.toggle('near', !side && !f && near(id, star)); return e;
  }
  function paint() { $('#cg').querySelectorAll('.hx').forEach(h => { const [r, c] = h.dataset.cell.split(',').map(Number), t = !f && G.tiles.find(t => r > 2 ? t.r === r - 3 && t.c === c : t.r === 2 - r && t.c === 5 - c && !G.mon), k = 'hx ' + (r < 3 ? 'e ' : '') + (t ? 't ' + t.k + ((r > 2 ? me : peek || (G.foe(me) || {}).p || me).units.some(u => u.r === t.r && u.c === t.c) ? ' on' : '') : ''); if (h.className !== k) { h.className = k; h.textContent = t ? { power: '맹공', guard: '수호', focus: '집중' }[t.k] : ''; if (k.endsWith(' on')) h.textContent = ''; } }); }
  const arena = n => n > 20 ? 'eclipse' : n > 15 ? 'forge' : n > 9 ? 'frost' : n > 3 ? 'water' : ''; // the ground changes as the game goes on
  function draw() {
    if (!root.innerHTML) return; if (D && D.later && !f && !locked() && me.hp > 0 && wearLater()) return; const vs = (G.foe(me) || {}).p, foe = peek || vs, prep = !f, live = f && linked() && D.pvp;
    for (const r of [G.round, G.round + 1]) (X.MONSTER[r] || []).forEach(Stage.load);
    root.classList.toggle('fighting', !prep); $('#cf').className = arena(f ? f.rn : G.round); hint();
    $('#cphase').textContent = prep ? '편성' : f.done ? '결과' : '전투';
    const round = f?.rn || G.round;
    const rounds = Array.from({ length: 4 }, (_, i) => Math.max(1, round - 1) + i);
    $('#cr').innerHTML = `<strong aria-label="${round}라운드">${round}</strong><span class="rds">${rounds.map(n => roundMarker(n, round)).join('')}</span>`; $('#cfoe').textContent = live ? TX.duel : f && f.done && last ? last.foe : G.mon && !peek ? '몬스터' : foe ? foe.name : '';
    $('#cp').innerHTML = G.P.slice().sort((a, b) => b.hp - a.hp || a.place - b.place).map(p => `<button data-p="${p.i}" class="${p === me ? 'me' : D && p === pal() && !D.solo ? 'pal' : ''} ${G.mode === 'co' ? 't' + p.t : ''} ${p.hp <= 0 ? 'out' : ''} ${vs === p && !G.mon ? 'vs' : ''} ${peek === p ? 'peek' : ''}" aria-label="${p.name} 체력 ${p.hp}${peek === p ? ' · 정찰 중' : ''}"><span>${p.name.split(' ').pop()}</span><b>${p.hp > 0 ? p.hp : p.place + '위'}</b><u class="hpg" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, 100 * p.hp / G.max))}%"></i></u><i class="pic" style="--h:${100 * p.hp / G.max}%"><s style="${por(p.cmd || C.CARDS[p.i].id, 1.5)}"></s></i></button>`).join('');
    $('#cp').querySelectorAll('button').forEach(b => { const p = G.P[+b.dataset.p]; if (peek && !f && p === me) { b.querySelector('span').textContent = '복귀'; b.classList.add('home'); b.setAttribute('aria-label', '내 판으로 돌아가기'); } b.onclick = () => { if (f || (p === me ? !peek : p.hp <= 0)) return void Shell.toast(`${p.name} · ${p.hp > 0 ? `${p.lv}레벨 · 체력 ${p.hp}` : `${p.place}위로 탈락`}`); peek = p === me || peek === p ? null : p; draw(); }; });
    const T = X.traits(G.board(me)), visibleTraits = T.filter(t => !Object.hasOwn(C.ELN, t.k));
    const ld = me.lead ? `<button class="tr ld" data-t="lead" aria-label="${TX.kindLead} ${X.LEAD[me.lead].n}">${ico('l-' + me.lead)}<span>${X.LEAD[me.lead].n}</span></button>` : '';
    const row = t => {
      const d = X.TRAITS[t.k], top = d.at[d.at.length - 1], nx = d.at.find(a => a > t.v) || top, near = d.at[t.lv] === t.v + 1;
      const label = `${d.n} ${t.v}/${nx}, ${t.lv ? `${['브론즈', '실버', '골드', '최상위'][Math.min(3, t.lv - 1)]} 켜짐` : '꺼짐'}${near ? ', 다음 단계까지 1명' : ''}`;
      const steps = d.at.map(a => `<i class="${t.v >= a ? 'filled' : ''}"></i>`).join('');
      return `<button class="tr ${t.lv ? `act s${t.lv}${t.v >= top ? ' max' : ''}` : 'off'}${near ? ' near' : ''}" data-t="${t.k}" aria-label="${label}"><i class="hex">${ico(tico(t.k), 'trait-icon')}</i><b>${t.v}<s>/${nx}</s></b><span>${d.n}</span><span class="trait-meter" aria-hidden="true">${steps}</span></button>`;
    }, offs = visibleTraits.filter(t => !t.lv);
    // live traits get a row each, the rest share a grid of icons
    $('#ct').innerHTML = '<h3 class="trait-title">시너지</h3>' + ld + (visibleTraits.length ? visibleTraits.filter(t => t.lv).map(row).join('') + (offs.length ? `<div class="offs">${offs.map(row).join('')}</div>` : '') : '<span class="dim">같은 직업이나 진영을 모으면 시너지가 켜져요.</span>');
    $('#ct').querySelectorAll('button').forEach(b => b.onclick = () => trait(b.dataset.t)); panel();
    paint();
    lead();
    if (prep) {
      const use = new Set(), show = (L, side) => L.forEach((u, i) => { const k = side ? 'e' + (u.uid || i) : 'm' + u.uid; use.add(k); const e = unit(k, u.id, u.star || 1, u.items, side, side ? 2 - u.r : 3 + u.r, side ? 5 - u.c : u.c, sel === u); e.classList.remove('dead'); if (e.p.st === 'die') act(e.p, 'idle'); if (!side) e.dataset.u = u.uid; });
      show(peek ? G.side(peek).units : G.mon ? G.wild().units : foe ? G.side(foe).units : [], 1); show(G.board(me), 0);
      for (const [k, e] of els) if (!use.has(k)) { e.remove(); els.delete(k); }
      $('#cm').hidden = true;
    }
    const B = G.board(me), n = B.length, cap = G.cap(me), bn = G.bench(me);
    $('#cn').innerHTML = Array.from({ length: X.BENCH }, (_, i) => {
      const u = bn.find(knight => knight.b === i);
      return `<div class="bs ${u && sel === u ? 'sel' : ''}" data-b="${i}">${u ? `<div class="bu ${near(u.id, u.star) ? 'near' : ''}" data-u="${u.uid}" aria-label="${X.U[u.id].name} ${u.star}등급"><img src="${chibi(u.id)}" alt="" draggable="false">${stars(u.star)}<b class="bench-name">${X.U[u.id].name}</b><span class="bi">${u.items.map(badge).join('')}</span></div>` : ''}</div>`;
    }).join('');
    bench3();
    $('#ci').innerHTML = (me.items.length && rec && rec.n < 3 ? '<em>아이템</em>' : '') + me.items.map((i, k) => { const m = i === 'x' ? me.items.filter(t => t === 'x').length : 1; if (i === 'x' && me.items.indexOf('x') !== k) return ''; return `<button class="${item === k ? 'on' : ''}" data-i="${k}" aria-label="${X.ITEMS[i].n}${m > 1 ? ` ${m}개` : ''}">${badge(i)}${m > 1 ? `<u class="cnt">${m}</u>` : ''}</button>`; }).join('') + (item != null ? '' : me.items.length ? '<small>같은 기사에게 재료 2개를 장착하면 아이템이 완성돼요.</small>' : '<small>몬스터 라운드에서 재료를 얻어요.</small>');
    $('#ci').querySelectorAll('button').forEach(b => b.onclick = () => { if (performance.now() < quiet) return; item = item === +b.dataset.i ? null : +b.dataset.i; sel = look = hovI = null; draw(); });
    more($('#ci')); more($('#ct'));
    const g = G.income(me);
    const interestMarks = Array.from({ length: 5 }, (_, i) =>
      `<i class="${i < g.interest ? 'filled' : ''}"></i>`).join('');
    const streak = Math.abs(me.streak) > 1 || g.streak ? `<span class="streak">${Math.abs(me.streak)}${me.streak > 0 ? '연승' : '연패'}${g.streak ? ` +${g.streak}` : ''}</span>` : '';
    $('#cgold').innerHTML = `<svg class="icon cur-ic cur-gold" aria-hidden="true"><use href="#i-cur-gold"/></svg><b>${me.gold}</b>`;
    $('#cgold').setAttribute('aria-label', `골드 ${me.gold}`);
    $('#clv').innerHTML = `<span>이자 +${g.interest}</span><span class="interest-meter" aria-hidden="true">${interestMarks}</span>${streak}`;
    coins(g.interest);
    $('#cdep').innerHTML = `${ico('knight')}<b>${n}/${cap}</b>`; $('#cdep').classList.toggle('lack', n < cap); $('#cdep').setAttribute('aria-label', `배치 ${n}/${cap}`); { const x = me.lv >= X.MAXLV; $('#cxl').innerHTML = `<b>${me.lv}레벨</b><small>${x ? '최대' : me.xp + '/' + X.XPNEED[me.lv]}</small><i style="--x:${x ? 100 : 100 * me.xp / X.XPNEED[me.lv]}%"></i>`; }
    $('#clock').innerHTML = ico(me.lock ? 'lock' : 'unlock'); $('#clock').setAttribute('aria-label', me.lock ? '상점 잠금 해제' : '상점 잠금'); $('#clock').classList.toggle('on', me.lock);
    $('#cshop').innerHTML = me.shop.map((id, i) => { if (!id) return '<div class="sc no"></div>'; const u = X.U[id], own = me.units.filter(x => x.id === id && x.star === 1).length, any = me.units.some(x => x.id === id), syn = X.gains(B, id).filter(t => !Object.hasOwn(C.ELN, t.k)), sn = syn.map(t => `${X.TRAITS[t.k].n} ${t.need}`); return `<button class="sc c${u.cost} ${own >= 2 ? (me.units.filter(x => x.id === id && x.star === 2).length >= 2 ? 'up up3' : 'up') : any ? 'own' : ''}" data-s="${i}" ${me.gold < u.cost ? 'disabled' : ''} aria-label="${u.name} 골드 ${u.cost}${own >= 2 ? ' · 사면 ' + (me.units.filter(x => x.id === id && x.star === 2).length >= 2 ? 3 : 2) + '등급으로 승급' : ''}${sn.length ? ' · ' + say('synAria', sn.join(', ')) : ''}"><span style="background-image:url(${face(id, 1)});${faceCss(id, 0, 1.4, .80, .34)}"></span><small><u class="tag-role${syn.some(t => t.k === u.cls) ? ' on' : ''}">${ico('t-' + u.cls)}${X.TRAITS[u.cls].n}</u><u class="tag-grp${syn.some(t => t.k === u.grp) ? ' on' : ''}">${ico('t-' + u.grp)}${X.TRAITS[u.grp].n}</u></small><b>${u.name}</b><i>${ico('coin', 'coin')}${u.cost}</i><u class="left">${say('remain', G.pool[id] + me.shop.filter(x => x === id).length)}</u>${own >= 2 ? `<em>${TX.up}${ico('rank' + (me.units.filter(x => x.id === id && x.star === 2).length >= 2 ? 3 : 2))}</em>` : any ? `<em>${own ? own + '/3' : '보유'}</em>` : ''}</button>`; }).join('');
    $('#cshop').querySelectorAll('[data-s]').forEach(b => {
  b.onclick = () => buy(+b.dataset.s);
  if (!b.disabled) return;
  b.querySelector('i use').setAttribute('href', '#i-lock');
  b.setAttribute('aria-label', b.getAttribute('aria-label') + ' · 골드 부족');
});
    const odds = X.ODDS[me.lv].map((rate, i) => {
      const cost = Object.values(X.U).find(u => u.r === i + 1).cost;
      return { cost, pct: Math.round(rate * 100) };
    });
    const oddsBox = $('#codds');
    oddsBox.setAttribute('aria-label', `등장 확률 · ${odds.map(({ cost, pct }) => `${cost}골드 ${pct}%`).join(' · ')}`);
    oddsBox.innerHTML = `${odds.map(({ cost, pct }) => `<span class="o${cost}${pct ? '' : ' nil'}" aria-hidden="true"><i>${cost}</i>${pct}%</span>`).join('')}`;
    $('#cxp').innerHTML = me.lv >= X.MAXLV ? '최대 레벨' : `<span>경험치 구매</span><small>${ico('coin', 'coin')}4</small>${ico('up')}`; $('#cxp').disabled = me.gold < 4 || me.lv >= X.MAXLV;
    $('#cre').innerHTML = `<span>새로고침</span><small>${me.free ? `무료 ${me.free}회` : ico('coin', 'coin') + 2}</small>${ico('reroll')}`; $('#cre').disabled = !me.free && me.gold < 2; $('#cgo2').disabled = !n || !!f || locked(); $('#cgo2').querySelector('strong').textContent = linked() && D.ready[mi()] ? TX.waitPal : f ? f.done ? '전투 결과' : '자동 전투 중' : !n ? bn.length ? '배치 먼저' : '구매 먼저' : linked() ? TX.meReady : '전투 시작'; { const k = prep && n && !locked() ? Math.min(cap - n, bn.length) : 0; $('#cgo2 small').textContent = k > 0 ? `${k}명 더 배치 가능` : ''; } root.classList.toggle('locked', locked()); pulseDuo();
    if ($('#cb').clientHeight !== H || $('#cb').clientWidth !== W) { size(); if (prep) return draw(); paint(); f.U.forEach(put1); }
    if (prep && (G.round === 7 || G.round === 14) && grew !== G.round) { grew = G.round; if (me.lead && !me.pickLead) Shell.toast(say('ldUp', X.LEAD[me.lead].n, X.leadLv(G.round))); }
    dmg(); if (prep) prepHud(g); FX.board(me, T, G.round, prep, els, circle); info(); { const t = $('#ctip'), i = $('#cinfo'); if (prep && sel && !drag && t && i && !t.hidden && !i.hidden && View.box(t).top < View.box(i).bottom) t.hidden = true; } if (prep && me.pickLead) pick(); else if (prep && me.offer) offer(); refreshGuide(); if (drag?.on && drag.last) itemMove(drag.last);
  }
  function refreshGuide() { window.Guide?.step({ G, me, f, root, duo: linked() }); }
  function roundMarker(n, round) {
    const event = X.AUGMENTS[n], mon = X.MONSTER[n];
    const icon = mon ? mon.some(k => C.MON[k]?.boss) ? 'r-boss' : 'r-mon' : 'r-duel';
    const label = event ? event.label + ' 증강' : mon ? '몬스터' : '상대전';
    return `<button type="button" class="round-step ${event?.tier || ''}" data-round="${n}" aria-haspopup="dialog" aria-label="${n}라운드 ${label}" ${round === n ? 'aria-current="step"' : ''}>${event ? ico('gem') : ico(icon)}<span>${n}</span></button>`;
  }
  function roundInfo(n, trigger, overview = false) {
    const box = $('#cround-detail'), stage = X.AUGMENTS[n], mon = X.MONSTER[n];
    const already = !box.hidden && box.dataset.trigger === trigger;
    const close = () => { box.hidden = true; $(trigger)?.focus(); };
    if (already) return close();
    const selected = me.augments?.[n];
    const title = overview ? `${n}라운드 ${$('#cphase').textContent}` : `${n}라운드 · ${stage ? stage.label + ' 증강' : mon ? '몬스터' : '상대전'}`;
    const selection = selected ? `<p><b>${X.BLESS[selected].n}</b><br>${X.BLESS[selected].d}</p>` :
      stage ? '<p>이 라운드 준비 단계에서 증강 하나를 골라요.</p>' :
      mon ? `<p>${[...new Set(mon)].map(k => C.MON[k].n).join(' · ')}</p>` : '<p>다른 플레이어의 기사단과 싸워요.</p>';
    const history = overview && me.bless.length ? `<h3>고른 증강</h3><ul>${me.bless.map(k => `<li><b>${X.BLESS[k].n}</b><br>${X.BLESS[k].d}</li>`).join('')}</ul>` : '';
    box.innerHTML = `<button type="button" id="cround-close" aria-label="닫기">×</button><h2 id="cround-title">${title}</h2>${selection}${history}`;
    box.dataset.trigger = trigger;
    box.hidden = false;
    $('#cround-close').onclick = close;
    box.onkeydown = e => { if (e.key === 'Escape') close(); };
    $('#cround-close').focus();
  }
  root.addEventListener('pointerdown', e => {
    if (!e.target.closest('#cphase, #cr [data-round], #cround-detail')) {
      const box = $('#cround-detail'); if (box) box.hidden = true;
    }
  }, true);
  function cutin(k) { const c = C.BY[me.cmd], d = document.createElement('div'); d.className = 'lcut ' + c.el; d.innerHTML = `<span style="${por(c.id, 1.15, .62)}"></span><p><small>${c.name}</small><b>${X.LEAD[k].n}</b></p>`; root.querySelectorAll('.lcut').forEach(x => x.remove()); $('#cb').append(d); setTimeout(() => d.remove(), 1000); }
  const REC = { ice: ['ee', 'ce'], mage: ['dd', 'bb'], eng: ['aa', 'bb'], ass: ['ce', 'cf'], adm: ['ce', 'ee'], flo: ['cc', 'aa'], star: ['dd', 'aa'], flame: ['ce', 'cc'], elf: ['aa', 'bb'], seraph: ['ae', 'bd'] }; // items that win most for each knight (dev/t/items.js)
  const RECC = { knight: ['ce', 'cc'], raider: ['ce', 'ad'], mage: ['dd', 'df'], archer: ['bb', 'aa'], healer: ['dd', 'ce'] }, recOf = id => REC[id] || RECC[X.U[id].cls];
  const more = e => { const f = () => e.classList.toggle('more', e.scrollTop + e.clientHeight < e.scrollHeight - 8); e.onscroll = f; f(); }; // a small arrow while a list goes on below
  function lead() { const b = $('#cld'), L = X.LEAD[me.lead], n = f ? f.uses[ms()] : G.round >= 12 ? 2 : 1; b.hidden = !L || !f; if (b.hidden) return; const h = `<span class="lready"><span class="lpic" style="${por(me.cmd, 1.9)}"></span><small>${f ? (n ? (aim ? TX.aimBtn : f.t < 1.5 ? (f.early ? '준비되면 사용' : '준비 중') : `사용 (${n}회 남음)`) : '사용 완료') : `전투당 ${n}회`}</small></span><strong>${L.n}</strong>${BLADE}`; if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; } b.className = 'cta cld' + (f && n && f.t >= 1.5 ? ' ok' : '') + (aim ? ' aim' : ''); root.classList.toggle('aiming', aim); }
  function useLead() { if (!me || !X.LEAD[me.lead]) return; if (!f) return Shell.toast(`${X.LEAD[me.lead].n} Lv.${X.leadLv(G.round)} · ${X.LEAD[me.lead].d}${X.leadLv(G.round) > 1 ? ' · ' + say('ldLv', X.LM[X.leadLv(G.round)]) : ''}`); if (f.over || f.uses[ms()] < 1) return; if (f.t < 1.5) { f.early = !f.early; return lead(); } if (me.lead === 'horn') { command(0, 0); play(); } else { aim = !aim; aimAt = null; hint(); if (aim) Shell.toast(TX.aimHint); } lead(); }
  // one of three: tapping moves the highlight, the big button confirms
  const PP = ['meteor!', 'ice!', 'rain!', 'horn!', 'wall!', 'rich', 'wise', 'life', 'power', 'stone', 'haste', 'room', 'gift', 'lucky', 'blood'];
  const AUGMENT_ICONS = {
    power: 'sword', stone: 'shield', haste: 'clock', blood: 'flame', lucky: 'reroll', room: 'knight',
    rich: 'coin', wise: 'up', life: 'b-life', gift: 'b-gift', stock: 'b-gift', patron: 'coin',
    forge: 'b-power', momentum: 'b-stone', vanguard: 'shield', reserves: 'coin', tempo: 'clock',
  };
  const cardSeal = k => {
    const n = PP.indexOf(k);
    return `<i class="pp" style="--px:${n % 4};--py:${n >> 2}" aria-hidden="true"></i>`;
  };
  function choose(h, L, T, word, cue, take) {
    const o = $('#cov'), key = L.join(); if (!o.hidden && (o.firstChild?.dataset.key === key || !o.querySelector('.bl'))) return; let at = choose.key === key ? choose.at : 0; choose.key = key;
    const oath = T === X.BLESS, rarity = X.AUGMENTS[G.round] || X.AUGMENTS[4];
    const cards = L.map(k => `
      <button type="button" class="bl${oath ? ' augment-card ' + rarity.tier : ''}" data-o="${k}" aria-pressed="false">
        ${oath ? `<span class="augment-tier">${rarity.label}</span><span class="augment-emblem">${ico(AUGMENT_ICONS[k])}</span>` : cardSeal(k + '!')}
        <b>${T[k].n}${T === X.LEAD && k === me.lead ? ' · 사용 중' : ''}</b>
        <span class="d">${T[k].d}</span>
      </button>`).join('');

    over(`${h}${cards}<div class="cfoot">
      ${oath ? '' : `<button class="lvx" id="cxx">${ico('back')}게임 나가기</button>`}
      ${cta('cpick', '')}</div>`, oath ? 'choose augment-draft' : 'choose');
    o.firstChild.dataset.key = key;
    const B = [...o.querySelectorAll('.bl')], mark = () => { choose.at = at; B.forEach((b, i) => b.setAttribute('aria-pressed', i === at)); $('#cpick strong').textContent = T === X.LEAD && me.lead ? `${T[L[at]].n} ${L[at] === me.lead ? '유지' : '적용'}` : say2(word, T[L[at]].n); }; mark();
    B.forEach((b, i) => b.onclick = () => { at = i; Sound.play('click'); mark(); }); if ($('#cxx')) $('#cxx').onclick = leaveAsk;
    if (oath) {
      o.firstChild.setAttribute('role', 'dialog');
      o.firstChild.setAttribute('aria-labelledby', 'augment-title');
      o.firstChild.onkeydown = e => { if (e.key === 'Escape') leaveAsk(); };
    }
    $('#cpick').onclick = () => { choose.key = null; take(L[at]); o.hidden = true; Sound.play(cue); done(); };
  }
  const say2 = (t, x) => t.replace('{}', x);
  function pick() {
    if (!rec) loadRec(); const first = rec.n === 0, late = !!me.lead;
    const intro = late ? '전술을 바꿀 수 있어요. 지금 전술을 유지해도 돼요.' : first
      ? '첫 전술 스킬을 골라요. 14라운드에 한 번 바꿀 수 있어요.'
      : '이번 판에 쓸 스킬을 골라요. 전투 때 알아서 써요. 전투당 1회 · 12라운드부터 2회.';
    const levels = first || late ? '' : `<p class="dim">${TX.ldGrow}</p>`;
    choose(`<h2>전술 스킬${linked() ? ' <small id="cpt"></small>' : ''}</h2><p>${intro}</p>${levels}${!late && linked() && G.mode === 'co' ? `<p>${TX.coFirst}</p>` : ''}`,
      me.pickLead, X.LEAD, LV_TX.pick, 'click', k => G.lead(me, k));
  }
  const ROLE = { knight: '근접 탱커', raider: '근접 딜러', archer: '원거리 딜러', mage: '원거리 마법사', healer: '원거리 치유사' };
  function info() {
    const b = $('#cinfo'), u = sel && me.units.includes(sel) ? sel : eye; b.hidden = !u; if (b.hidden) return; b.classList.add('bench-info'); const d = X.U[u.id], own = u === sel; b.classList.toggle('foe', !own);
    if (!d) { const m = C.MON[u.id]; b.innerHTML = `<span class="ia mon" style="background-image:url(${chibi(u.id)})"></span><div><b>${m.n}</b><p>${m.boss ? '보스 몬스터' : '몬스터'}</p></div>`; positionInfo(b, u); return; }
    const s = X.base(u.id, u.star), gear = u.items.length ? `<ul class="gear">${u.items.map(i => `<li>${badge(i)}<span><b>${X.ITEMS[i].n}</b>${X.ITEMS[i].d}</span></li>`).join('')}</ul>` : '';
    b.innerHTML = `<span class="ia" style="background-image:url(${face(u.id, u.star)});${faceCss(u.id, u.star > 1, 1.5, 1.45)}"></span><div><b class="unit-name">${stars(u.star)} ${d.name}</b><div class="info-tags"><span class="tag-role">${ROLE[d.cls]}</span><span class="tag-cls">${ico('t-' + d.cls)}${X.TRAITS[d.cls].n}</span><span class="tag-grp">${ico('t-' + d.grp)}${X.TRAITS[d.grp].n}</span>${d.uq ? `<span class="tag-uq">${X.TRAITS[d.uq].n}</span>` : ''}</div><div class="info-stats"><span>공격 <b>${s.atk}</b></span><span>체력 <b>${s.hp}</b></span><span>사거리 <b>${X.CM[d.cls].rg}</b></span><span>비용 <b>${d.cost}G</b></span></div><p><b>${d.sk}</b> ${SK[d.k]}</p>${gear}${own && u.items.length < 2 ? `<div class="rec"><b>추천 장비</b><span>${recOf(u.id).map(i => `<span>${badge(i)}${X.ITEMS[i].n}</span>`).join('')}</span></div>` : ''}</div>${own && !(f && u.r != null) ? `<button class="btn alt" id="csell">판매<small>골드 ${G.value(u)}</small></button>` : ''}${own && !f && D && !D.solo && G.mode === 'co' ? `<button class="btn alt" id="csend">${TX.send}<small>${u.r == null ? TX.sendNext : TX.sendBoard}</small></button>` : ''}`;
    positionInfo(b, u);
    if ($('#csend')) $('#csend').onclick = () => { if (me.out) return Shell.toast(TX.sendNo); const o = pal(); if (G.slot(o) < 0 && (u.star === 3 || o.units.filter(v => v.id === u.id && v.star === u.star).length < 2)) return Shell.toast(TX.sendFull); if (G.gift(me, u)) { sel = null; Sound.play('item'); Shell.toast(say('sent', X.U[u.id].name)); done(); } };
    if ($('#csell')) $('#csell').onclick = () => { if (f && u.r != null) return; G.sell(me, u); sel = null; Sound.play('sell'); done(); };
  }
  function positionInfo(box, u) {
    const unit = u === sel ? u.r == null ? $(`#cn .bu[data-u="${u.uid}"]`) : els.get('m' + u.uid) : els.get(u.k);
    if (!unit) return;
    const view = View.box(root), p = View.box(unit), tip = View.box(box);
    const hud = View.box($('.hud')), shop = View.box($('#cshop'));
    const left = Math.max(4, Math.min(view.width - tip.width - 4, p.left + (p.width - tip.width) / 2 - view.left));
    const below = p.bottom + 7, above = p.top - tip.height - 7;
    const top = below + tip.height <= shop.top ? below : Math.max(hud.bottom + 3, above);
    box.style.setProperty('--tip-left', left + 'px');
    box.style.setProperty('--tip-top', (top - view.top) + 'px');
  }
  function buy(i) {
    const id = me.shop[i], had = new Map(me.units.map(u => [u.uid, u.star])); if (!G.buy(me, i)) { Sound.play('error'); if (!id) return; Shell.toast(me.gold < X.U[id].cost ? '골드가 부족해요.' : '대기석이 꽉 찼어요. 기사를 배치하거나 판매하세요.'); return; }
    const up = me.units.find(u =>
  u.id === id &&
  u.fresh &&
  u.star > (had.get(u.uid) ?? 1)
);
if (up) {
  delete up.fresh;
  reveal(up); for (const s of G.ups || []) { Shell.quest?.('merge'); if (s === 3) Shell.quest?.('star3'); }
} else Sound.play('buy');
    const u = me.units[me.units.length - 1]; if (!up && u.id === id) {  if (!f && G.board(me).length < G.cap(me)) place(u); } done();
  }
  function place(u) { const r0 = { knight: 0, raider: 1 }[X.U[u.id].cls] ?? 2; for (const r of [r0, 1, 2, 0]) for (const c of [2, 3, 1, 4, 0, 5]) if (!G.board(me).some(x => x.r === r && x.c === c)) return G.move(me, u, { r, c }); }
  function reveal(u) { const d = document.createElement('div'); d.className = 'crev s' + u.star; const a = X.base(u.id, u.star - 1), z = X.base(u.id, u.star); d.innerHTML = `<div class="rl"></div><div class="src">${[0, 1, 2].map(i => `<i style="--i:${i};background-image:url(${face(u.id, u.star - 1)})"></i>`).join('')}</div><span style="background-image:url(${face(u.id, u.star)})"></span><h3>${TX.up}</h3><b>${X.U[u.id].name}<em role="img" aria-label="${u.star}등급">${ico('rank' + u.star, 'rev-rank')}</em></b><p>${say('upStat', a.atk, z.atk)}<br>${say('upHp', a.hp, z.hp)}</p>`; root.append(d); Sound.play(u.star === 3 ? 'up3' : 'up2'); setTimeout(() => d.remove(), u.star === 3 ? 2400 : 1700); }
  function over(h, c = '') { undrag(); const o = $('#cov'); o.hidden = false; o.innerHTML = `<div class="cbox ${c}">${h}</div>`; return o; }
  // trait and scouting details stay in the left column as small 2D faces, so the board is never covered
  function trait(k) { if (k === 'lead') return useLead(); if (k === 'log') return review(); if (G.round === 4) window.Guide?.viewedTrait(); peek = item = null; look = look === k ? null : k; if (look) sel = eye = null; hov = null; Sound.play('click'); draw(); }
  function panel() {
    const o = $('#cpan'), it = me.items[item ?? hovI ?? -1], k = it ? 'item' : hov || (peek ? 'peek' : look); if (!o) return; o.hidden = !k; root.classList.toggle('pan', !!k); $('#ct').querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', !it && !peek && b.dataset.t === k)); if (!k) return;
    const fc = (id, on, t) => `<span class="pf ${on ? 'has' : ''}" title="${X.U[id].name}"><i style="background-image:url(${face(id, 1)});${faceCss(id, 0, 2.2, 1, .5)}"></i><small>${t}</small></span>`; let n, b;
    if (it) { n = X.ITEMS[it].n; const mix = !X.PARTS.includes(it) ? '' : `<p class="mh2">${TX.mixHint}</p><ul class="mix" aria-label="합성 결과">${X.PARTS.map(q => [q, me.items.findIndex((x, k) => x === q && k !== (item ?? hovI))]).sort((a, b) => (b[1] >= 0) - (a[1] >= 0)).map(([q, k]) => { const id = X.fuse(it, q); return `<li><button type="button" class="${k >= 0 ? 'can' : ''}" data-mix="${k}" ${k < 0 ? 'disabled' : ''} aria-label="${X.ITEMS[q].n} · ${X.ITEMS[id].n} ${k < 0 ? TX.mixNeed : TX.mixBtn}">${badge(q)}${badge(id)}<b>${X.ITEMS[id].n}</b>${k >= 0 ? `<em>${TX.mixBtn}</em>` : ''}</button></li>`; }).join('')}</ul>`; b = `<div class="what">${badge(it)}<div><small>${X.ITEMS[it].w}</small><p class="hot">${X.ITEMS[it].x}</p></div></div><p class="to"><b>어울리는 기사</b> ${X.ITEMS[it].to}</p>${item == null ? '' : '<p>기사에게 끌어다 놓거나, 기사를 눌러요.</p>'}${mix}`; }
    else if (k === 'lead') { n = X.LEAD[me.lead].n; b = `<p class="hot">${X.LEAD[me.lead].d}</p>`; }
    else if (k === 'peek') { const T = X.traits(G.board(peek)).filter(t => t.lv); n = peek.name.split(' ').pop(); b = `<p>${peek.lv}레벨 · 체력 ${peek.hp} · 골드 ${peek.gold}</p>${T.length ? `<p class="hot">${T.map(t => `${X.TRAITS[t.k].n} ${t.v}`).join(' · ')}</p>` : ''}<div class="pfs">${G.board(peek).map(u => fc(u.id, 1, stars(u.star))).join('')}</div>`; }
    else { const d = X.TRAITS[k], now = X.traits(G.board(me)).find(t => t.k === k)?.lv || 0, has = new Set(me.units.map(u => u.id)); n = d.n; b = `${d.c ? `<p class="tc">${d.c}</p>` : ""}<ol class="tsteps">${d.d.map((t, i) => `<li class="s${i + 1} ${now === i + 1 ? 'hot' : ''}"><b>${d.at[i]}</b>${t}</li>`).join('')}</ol><div class="pfs">${C.CARDS.filter(c => X.is(c.id, 0, k)).sort((a, b) => X.U[a.id].cost - X.U[b.id].cost).map(c => fc(c.id, has.has(c.id), c.name)).join('')}</div>`; }
    const kind = it ? '' : k === 'lead' ? 'kindLead' : k === 'peek' ? '' : 'kindTrait', h = `<button class="px" aria-label="닫기">${ico('back')}${kind ? `<small class="kind">${TX[kind]}</small>` : ''}<b>${n}</b></button><div class="pb">${b}</div>`; if (o.dataset.h !== h) { o.dataset.h = h; o.innerHTML = h; o.querySelector('.px').onclick = () => { if (item != null) item = null; else look = peek = hov = hovI = null; draw(); }; const at = item ?? hovI; o.querySelectorAll('[data-mix]').forEach(m => m.onclick = () => mixUp(at, +m.dataset.mix)); } more(o.querySelector('.pb'));
  }
  // a mouse over the list opens the window at once; a finger taps
  function hover(e) {
    if (e.pointerType !== 'mouse' || drag || !me) return; const t = e.type === 'pointerover' ? e.target.closest?.('#ct [data-t], #ci [data-i]') : null; if (!t && e.type === 'pointerover' && e.target.closest?.('#cpan')) return; const a = t?.dataset.t && t.dataset.t !== 'log' ? t.dataset.t : null, i = t?.dataset.i != null ? +t.dataset.i : null;
    if (a === hov && i === hovI) return; hov = a; hovI = i; if (a && a !== 'lead' && G.round === 4) window.Guide?.viewedTrait(); panel();
  }
  root.addEventListener('pointerover', hover); root.addEventListener('pointerleave', hover);
  const HELP = () => `<h2>체스 도움말</h2><ol><li>상점에서 기사를 누르면 사요. 준비 중에 자리가 있으면 바로 올라가요.</li><li>기사를 누른 채 끌어서 옮겨요. 누르기만 하면 기사 정보가 나와요. 방패기사는 앞에, 장궁병과 마도사는 뒤에 놓아요.</li><li>이름과 등급이 같은 기사 3명을 모으면 자동으로 한 등급 올라요.</li><li>골드로 경험치를 사요. 레벨이 오르면 기사를 더 놓을 수 있어요.</li><li>재료를 기사에게 끌어다 놓아요. 재료 2개가 모이면 아이템이 돼요. 재료를 누르면 창에서 바로 합칠 수 있어요.</li><li>회수 자석을 기사에게 쓰면 장착한 아이템이 돌아와요. 아이템은 전투 중에도 장착할 수 있어요.</li><li>라운드마다 가진 골드 10개당 1골드를 더 받아요(최대 5골드).</li><li>공통점이 있는 서로 다른 기사를 놓으면 시너지가 켜져요. 카멜롯은 10명, 기사 진영은 8명까지 커져요. 5골드 기사는 혼자서도 고유 시너지가 켜져요.</li><li>위그드라실 가지를 다른 재료와 합치면, 낀 기사가 시너지 하나에 더 들어가요.</li><li>서약 카드는 고른 즉시 또는 정해진 때에 자동으로 적용돼요. 왼쪽 위에서 고른 카드를 다시 볼 수 있어요.</li><li>전투에서 지면 내 체력이 줄어요. 0이 되면 이번 판이 끝나요.</li></ol><p>불은 바람에, 바람은 물에, 물은 불에 강해요. 빛과 어둠은 서로에게 강해요.</p><button class="btn" id="cok">확인</button>`;
  function help() {
    over(HELP()); $('#cok').onclick = () => { $('#cov').hidden = true; if (!f) draw(); };
  }
  function offer() {
    $('#cround-detail').hidden = true;
    const title = X.AUGMENTS[G.round] ? X.AUGMENTS[G.round].label + ' 증강 선택' : '증강 선택';
    choose(`<h2 id="augment-title">${title}${linked() ? ' <small id="cpt"></small>' : ''}</h2>`, me.offer, X.BLESS, '{} 선택', 'item', k => G.choose(me, k));
  }

  // tap or drag
  const undrag = () => { if (drag) { drag.g?.remove(); drag = null; root.classList.remove('dragging'); root.querySelectorAll('.hx.to').forEach(x => x.classList.remove('to')); } if (aimPid != null) aimPid = aimAt = null; hint(); };
  const uAt = id => me && me.units.find(u => u.uid === +id);
  function target(ex, ey) { const L = document.elementsFromPoint(ex, ey), [x, y] = View.pt(ex, ey); const bn = L.find(e => e.dataset && e.dataset.b); if (bn) return { b: +bn.dataset.b };
    const cb = $('#cb'), r = cb && View.box(cb); if (!r || y < r.top || y > r.bottom || x < r.left || x > r.right) return L.some(e => e.id === 'cshop' || e.id === 'cinfo') ? { sell: 1 } : null; if (L.some(e => e.id === 'cshop' || e.id === 'cinfo' && !e.classList.contains('bench-info'))) return { sell: 1 }; let best, bd = 1e9; for (let i = 3; i < 6; i++) for (let c = 0; c < 6; c++) { const [px, py] = pos(i, c), d = Math.hypot(x - r.left - px, y - r.top - py); if (d < bd) { bd = d; best = { r: i - 3, c }; } } return bd < cw * .8 ? best : null; }
  function tryMove(u, t) {
    if (!t) return;
    if (!G.move(me, u, t)) {
      Sound.play('error');
      Shell.toast(`현재 배치 한도는 ${G.cap(me)}명이에요. 경험치를 구매해 레벨을 올려 보세요.`);
    }
  }
  // nearest cell of the whole board under a screen point, or null outside the board
  function cellAt(ex, ey) { const [x, y] = View.pt(ex, ey), R = View.box($('#cb')); if (x < R.left || x > R.right || y < R.top || y > R.bottom) return null; let b, m = 1e9; for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { const [p, q] = pos(r, c), d = Math.hypot(x - R.left - p, y - R.top - q); if (d < m) { m = d; b = [r, c]; } } return b; }
  function hint() { tipKey = ''; const t = $('#ctip'); if (t) t.hidden = true; root.classList.remove('aimno'); root.querySelectorAll('.hx.aim,.hx.aimc,.hx.rng,.hx.shd').forEach(h => h.classList.remove('aim', 'aimc', 'rng', 'shd')); }
  function tip(r, c, lines, no) { const t = $('#ctip'), [x, y] = pos(r, c); t.hidden = false; t.className = no ? 'no' : ''; t.innerHTML = lines.join('<br>'); const w = t.offsetWidth / 2 + 4; t.style.left = Math.max(w, Math.min(W - w, x)) + 'px'; t.style.top = Math.max(t.offsetHeight + 4, y - Math.max(cw * .95, drag ? 82 : 0)) + 'px'; }
  const mark = (r, c, k) => root.querySelector(`.hx[data-cell="${row(r)},${flip ? 5 - c : c}"]`)?.classList.add(k);
  const reach = (r, c, n, k) => { for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) if (X.dist({ r, c }, { r: y, c: x }) <= n) mark(y, x, k); };
  // commander skill: cells and targets under the finger
  function aiming() {
    if (!f || !aim || !aimAt) return hint(); const [r, c] = aimAt, n = f.aim(ms(), r, c).length, key = [r, c, n].join(); if (key === tipKey) return; hint(); tipKey = key;
    reach(r, c, X.LEAD[me.lead].at, 'aim'); mark(r, c, 'aimc'); root.classList.toggle('aimno', !n); tip(r, c, [n ? say(me.lead === 'meteor' || me.lead === 'ice' ? 'tipFoe' : 'tipAlly', n) : TX.tipNone], !n);
  }
  // prep: what a knight would do on a cell (attack range, court shield, special cell)
  function plan(u, t) {
    const key = t ? [u.uid, t.r, t.c].join() : 'x'; if (key === tipKey) return; hint(); tipKey = key; if (!t) return;
    const B = G.board(me), o = B.find(x => x !== u && x.r === t.r && x.c === t.c); if (u.r == null && !o && B.length >= G.cap(me)) return tip(t.r + 3, t.c, [TX.capTip], 1);
    const after = B.filter(x => x !== u && x !== o).map(x => ({ id: x.id, r: x.r, c: x.c })); if (o && u.r != null) after.push({ id: o.id, r: u.r, c: u.c }); after.push({ id: u.id, r: t.r, c: t.c });
    const rg = X.CM[X.U[u.id].cls].rg + u.items.filter(i => i === 'bb').length, S = X.guarded(after), q = G.tiles.find(x => x.r === t.r && x.c === t.c);
    reach(t.r + 3, t.c, rg, 'rng'); S.forEach(x => mark(x.r + 3, x.c, 'shd'));
    const up = [], down = []; if (u.r == null) { // from the bench: synergies this swap wins and loses
      const lv = l => Object.fromEntries(X.traits(l).map(x => [x.k, x.lv])), a = lv(B), b = lv(after);
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k] || 0, y = b[k] || 0; if (x !== y) (y > x ? up : down).push(X.TRAITS[k].n + (x && y ? ` ${x}→${y}단계` : '')); }
    }
    tip(t.r + 3, t.c, [up.length && `<span class="up">＋ ${up.join(' · ')}</span>`, down.length && `<span class="dn">− ${down.join(' · ')}</span>`, say('rngTip', rg), S.length && say('shdTip', S.length), q && `${X.TILE[q.k].n} · ${X.TILE[q.k].d}`].filter(Boolean));
    if (up.length || down.length) { // keep the taller tip clear of the side lists and the round bar
      const x = $('#ctip'), o = View.box($('#cb')), w = x.offsetWidth / 2 + 4, lo = View.box($('.cl')).right - o.left + w, hi = View.box($('#cp')).left - o.left - w;
      if (lo <= hi) x.style.left = Math.max(lo, Math.min(hi, parseFloat(x.style.left))) + 'px'; x.style.top = Math.max(View.box($('.hud')).bottom - o.top + x.offsetHeight + 4, parseFloat(x.style.top)) + 'px';
    }
  }
  function mixUp(i, j) { const id = !locked() && G.combine(me, i, j); if (!id) return Sound.play('error'); item = hovI = null; Sound.play('fuse'); Shell.quest?.('item'); Shell.toast(`${say('mixDone', X.ITEMS[id].n)} · ${X.ITEMS[id].d}`); done(); }
  // the body under a finger, wherever it stands now: { k, mine, e }
  function body(ex, ey) {
    const [x, y] = View.pt(ex, ey), R = View.box($('#cb')); let b = null, m = cw * .62; if (document.elementsFromPoint(ex, ey).some(e => e.closest?.('button,#cn,#cshop,#cinfo,#cpan,#cdmg,.hud'))) return null;
    for (const [k, e] of els) { if (!e.p || e.classList.contains('dead')) continue; const [px, py] = Stage.project(...(Stage.has(e.p.id) && e.p.x != null ? [e.p.x, e.p.z] : e.p.w)), d = Math.hypot(x - R.left - px, (y - R.top - py + cw * .5) * .7); if (d < m) { m = d; b = { k, e, mine: k[0] === 'm' }; } } return b;
  }
  const bagAt = (ex, ey, not) => { const e = document.elementsFromPoint(ex, ey).map(e => e.closest?.('#ci [data-i]')).find(Boolean), k = e ? +e.dataset.i : -1; return e && k !== not && X.PARTS.includes(me.items[k]) && X.PARTS.includes(me.items[not]) ? k : -1; };
  const unitAt = (ex, ey) => { const t = target(ex, ey); if (!f || t?.b != null) return under(t); const b = body(ex, ey); return b?.mine ? uAt(b.k.slice(1)) : null; };
  const under = t => t && (t.r != null ? G.board(me).find(u => u.r === t.r && u.c === t.c) : t.b != null ? G.bench(me).find(u => u.b === t.b) : null);
  function itemMove(e) {
    const d = drag, [x, y] = View.at(e), dx = x - d.gx, dy = y - d.gy;
    if (d.roll) { const l = $('#ci'); if (l) l.scrollTop -= y - d.ly; d.ly = y; return; }
    if (!d.on) { if (Math.hypot(dx, dy) < 9) return; if (Math.abs(dy) > Math.abs(dx) * 1.4 && $('#ci').scrollHeight > $('#ci').clientHeight + 4) { d.roll = 1; d.ly = y; return; } d.on = true; d.g = document.createElement('div'); d.g.className = 'cghost itg'; d.g.innerHTML = badge(me.items[d.it]); root.append(d.g); root.classList.add('dragging'); hov = hovI = item = null; panel(); }
    const r = View.box(root); d.g.style.transform = `translate(${x - r.left}px,${y - r.top}px)`; const u = unitAt(e.clientX, e.clientY), lu = u && f && f.U.find(x => x.k === 'm' + u.uid), kb = bagAt(e.clientX, e.clientY, d.it); root.querySelectorAll('.hx.to,.bs.to,#ci .to').forEach(q => q.classList.remove('to')); if (kb >= 0) $(`#ci [data-i="${kb}"]`).classList.add('to'); if (u) (u.r != null ? root.querySelector(`[data-cell="${lu ? row(lu.r) : u.r + 3},${lu ? flip ? 5 - lu.c : lu.c : u.c}"]`) : root.querySelector(`.bs[data-b="${u.b}"]`))?.classList.add('to');
  }
  // with a friend a fight must run the same on both phones: what is put on during it waits in the bag until it ends
  const tune = (L, n = G.round) => (L || []).some(id => C.MON[id]?.boss) ? 'boss' : (L || []).some(id => C.MON[id]) ? 'monster' : n > 6 && G.alive().length <= 3 ? 'final' : n > 6 && arena(n) || 'ruins'; // which music a fight gets
  function wearLater() { const L = D.later; D.later = null; let n = 0; for (const [id, i] of L) { const u = uAt(id), k = me.items.indexOf(i); if (u && k >= 0 && G.equip(me, k, u)) n++; } if (n) { Sound.play('item'); done(); } return n; }
  function wear(k, u) {
    if (linked() && f && u.r != null) { const i = me.items[k], L = D.later = D.later || []; if (i === 'x' ? !u.items.length : u.items.length > 1 && !(X.PARTS.includes(i) && u.items.some(t => X.PARTS.includes(t)))) { Sound.play('error'); Shell.toast(i === 'x' ? TX.magNone : '아이템은 기사당 2개까지 장착할 수 있어요.'); } else { L.push([u.uid, i]); Sound.play('item'); Shell.toast(TX.gearNext); } item = null; return draw(); } const it = me.items[k], r = G.equip(me, k, u); if (!r) { Sound.play('error'); Shell.toast(it === 'x' ? TX.magNone : '아이템은 기사당 2개까지 장착할 수 있어요.'); item = null; return draw(); }
    const full = r.length > 1 && it.length === 1; Sound.play(full ? 'fuse' : 'item'); if (full) Shell.quest?.('item'); 
    if (f && !f.over && u.r != null) { if (f.refit(ms(), u.uid, u.items.slice())) { const e = els.get('m' + u.uid); if (e) { e.u.items = u.items; e.querySelector('.its').innerHTML = u.items.map(badge).join(''); } fx('ring light', f.U.find(x => x.k === 'm' + u.uid), null, 600, true); } }
    if (it === 'x') Shell.toast(TX.magUsed); else if (full) Shell.toast(`${X.ITEMS[r].n} 완성! ${X.ITEMS[r].d}`); item = null; done(); }
  root.addEventListener('pointerdown', e => {
    if (f && aim && e.target.closest('#cn')) { aim = false; aimAt = aimPid = null; lead(); }
    if (f && aim) { if (aimPid != null || !$('#cov').hidden || !e.target.closest('#cb')) return; aimPid = e.pointerId; aimAt = cellAt(e.clientX, e.clientY); return aiming(); }
    if (look && !e.target.closest('#ct,#cpan')) { look = null; panel(); }
    const ib = e.target.closest('#ci [data-i]'); if (ib && !drag && !locked() && $('#cov')?.hidden) { const [x, y] = View.at(e); drag = { pid: e.pointerId, it: +ib.dataset.i, el: ib, gx: x, gy: y, on: false }; if (ib.hasPointerCapture?.(e.pointerId)) ib.releasePointerCapture(e.pointerId); return; }
    if (drag || locked() || !$('#cov') || !$('#cov').hidden || e.target.closest('button,.cinfo,#cpan')) return; let id = e.target.closest('[data-b]')?.querySelector('[data-u]')?.dataset.u;
    if (!id && !f) { const t = target(e.clientX, e.clientY); if (t && t.r != null) id = G.board(me).find(u => u.r === t.r && u.c === t.c)?.uid; }
    drag = { pid: e.pointerId, u: uAt(id), x: e.clientX, y: e.clientY, on: false }; if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
  });
  addEventListener('pointermove', e => {
    if (f && aim && $('#cov').hidden && (aimPid === e.pointerId || (aimPid == null && e.pointerType === 'mouse'))) { aimAt = cellAt(e.clientX, e.clientY); return aiming(); }
    if (drag && drag.pid === e.pointerId && drag.it != null) { drag.last = { clientX: e.clientX, clientY: e.clientY }; return itemMove(e); }
    if (!drag || drag.pid !== e.pointerId || !drag.u) return; if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 9) { drag.on = true; drag.g = document.createElement('img'); drag.g.src = chibi(drag.u.id); drag.g.className = 'cghost'; root.append(drag.g); root.classList.add('dragging'); }
    if (drag.on) { const r = View.box(root), [gx, gy] = View.at(e); drag.g.style.transform = `translate(${gx - r.left}px,${gy - r.top}px)`; const t = target(e.clientX, e.clientY); root.querySelectorAll('.hx.to').forEach(x => x.classList.remove('to')); if (f) return; if (t && t.r != null) root.querySelector(`[data-cell="${t.r + 3},${t.c}"]`).classList.add('to'); plan(drag.u, t && t.r != null ? t : null); }
  });
  const end = e => {
    if (aimPid === e.pointerId) { aimPid = null; const b = aimAt; aimAt = null; hint(); if (!f || !aim || !b || e.type !== 'pointerup') return; if (command(...b)) { aim = false; play(); } else Shell.toast('여기에는 전술 스킬을 쓸 수 없어요.'); return lead(); }
    if (drag && drag.pid === e.pointerId && drag.it != null) { const d = drag; drag = null; root.classList.remove('dragging'); d.g?.remove(); root.querySelectorAll('.hx.to,.bs.to,#ci .to').forEach(x => x.classList.remove('to')); if (d.on || d.roll) quiet = performance.now() + 60; if (!d.on || e.type !== 'pointerup' || root.hidden || locked() || !$('#cov').hidden) return; const kb = bagAt(e.clientX, e.clientY, d.it); if (kb >= 0) return mixUp(d.it, kb); const u = unitAt(e.clientX, e.clientY); return u ? wear(d.it, u) : draw(); }
    if (!drag || drag.pid !== e.pointerId) return; const d = drag; drag = null; hint(); root.classList.remove('dragging'); d.g?.remove(); root.querySelectorAll('.hx.to').forEach(x => x.classList.remove('to')); if (root.hidden || locked() || !$('#cov').hidden || e.type !== 'pointerup') return; let t = target(e.clientX, e.clientY); if (d.u && !me.units.includes(d.u)) d.u = null; if (sel && !me.units.includes(sel)) sel = null;
    if (!d.on && !(d.u && (d.u.r == null || !f))) { // a tap on a body: my knight in a fight, or anyone on the other side
      const h = body(e.clientX, e.clientY), v = h?.mine ? uAt(h.k.slice(1)) : null; if (v && item != null) return wear(item, v); if (h && (v || !h.mine)) { const same = v ? sel === v : eye && eye.k === h.k; sel = v && !same ? v : null; eye = v || same ? null : { ...h.e.u, k: h.k }; Sound.play('click'); return draw(); }
    }
    if (eye) { eye = null; if (!d.u) draw(); }
    if (d.on && !d.u) return done(); if (f) { if (t && t.b == null && !t.sell) t = null; if (d.u && d.u.r != null) return; if (sel && sel.r != null) sel = null; }
    if (d.on) {
      if (t && t.sell) {
        const gold = G.sell(me, d.u);
        if (gold) { Sound.play('sell'); Shell.toast(`기사 판매 · 골드 +${gold}`); }
      } else tryMove(d.u, t);
      sel = null; return done();
    }
    if (item != null && d.u) return wear(item, d.u);
    const was = sel; sel = d.u && d.u !== sel ? d.u : null; if (was || sel) draw();
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  addEventListener('resize', () => { if (!root.hidden) { undrag(); size(); draw(); if (f) { paint(); f.U.forEach(put1); } } });

  // 3D characters: follow the same positions as the bars, with their own motion
  const ATK = p => Stage.TIME[Stage.HAS[p.id]] || Stage.TIME.attack; // a monster may strike before its 3D file has arrived
  // // start, end in the clip; playback speed
  function act(p, st) { if (st === 'attack' && p.st === 'attack' && p.t < ATK(p)[0] + .35) return; p.old = [p.st, p.t, p.st !== 'die']; p.k = 0; p.st = st; p.t = st === 'attack' ? ATK(p)[0] : 0; p.dead = 0; }
  const face3 = (p, w) => { const x = w[0] - p.x, z = w[1] - p.z; if (x || z) p.ty = Math.atan2(x, z); };
  // knights on the bench stand on the same ground, each under its own cell
  const BN = new Map(); let bnL = [];
  function bench3() {
    const o = View.box($('#cb')), use = new Set(); bnL = [];
    $('#cn').querySelectorAll('.bu').forEach(b => { const u = uAt(+b.dataset.u); if (!u) return; Stage.load(u.id); use.add(u.uid); const r = View.box(b.parentNode), x = r.left + r.width / 2 - o.left, y = r.bottom - o.top - 13, [gx, gz] = Stage.unproject(x, y), h1 = y - Stage.project(gx, gz, 1.6)[1], p = BN.get(u.uid) || { t: Math.random() * 3, k: 1, st: 'idle', nx: 2 + Math.random() * 7 }; BN.set(u.uid, Object.assign(p, { id: u.id, uid: u.uid, x: gx, z: gz, b, size: Math.min(.95, r.height * 1.45 / h1) * (u.star === 3 ? 1.12 : u.star === 2 ? 1.05 : 1) })); bnL.push(p); });
    for (const k of BN.keys()) if (!use.has(k)) BN.delete(k);
  }
  function benchRun(L, dt) {
    for (const p of bnL) {
      const on = Stage.has(p.id); p.b.classList.toggle('b3', on); if (!on || (drag?.on && drag.u?.uid === p.uid)) continue;
      const T = Stage.TIME[Stage.HAS[p.id]]; if (!FX.reduced) { p.t += dt * (p.st === 'attack' ? 1.1 : 1); p.k = Math.min(1, p.k + dt * 5); p.nx -= dt; if (p.nx < 0) { p.nx = 7 + Math.random() * 9; p.old = [p.st, p.t, true]; p.st = 'attack'; p.t = T[3]; p.k = 0; } else if (p.st === 'attack' && p.t > T[4]) { p.old = ['attack', p.t, false]; p.st = 'idle'; p.t = 0; p.k = 0; } } // now and then each one tries its weapon
      const s = p.b.parentNode.classList.contains('sel'); L.push({ id: p.id, x: p.x, z: p.z, yaw: -.25, y: 0, size: p.size, hs: 1.2, wide: .8, dir: -1, a: [p.st, p.t, p.st === 'idle'], b: p.old, k: p.k, alpha: 1, tint: null, ring: s ? [1, .82, .4] : null });
    }
  }
  function stage(t) {
    raf3 = requestAnimationFrame(stage); const dt = last3 ? Math.max(0, Math.min(.1, (t - last3) / 1000)) : 0; last3 = t; const L = [], sp = f ? speed() : 1;
    if (f && dt && !document.hidden) { slow += (dt - slow) * .03; if (slow > .037 && t > slowT) { slowT = t + 4000; slow = .016; Stage.relax(); } } // an old phone gets a lighter picture instead of a jerky one
    for (const e of els.values()) {
      const p = e.p; if (!p) continue; const on = Stage.has(p.id); if (e.classList.contains('m3') !== on) e.classList.toggle('m3', on); if (!on) continue;
      if (p.x == null) { [p.x, p.z] = p.w; p.yaw = p.side ? 0 : -.3; } const dx = p.w[0] - p.x, dz = p.w[1] - p.z, D = Math.hypot(dx, dz), v = (p.leap ? 9 : 3.3 * sp) * dt;
      if (!f && !p.leap) { p.x += dx * Math.min(1, dt * 14); p.z += dz * Math.min(1, dt * 14); } else if (D > .01) { const m = Math.min(1, v / D); p.x += dx * m; p.z += dz * m; if (D > .12) face3(p, p.w); }
      if (f && D > .12 && !p.leap) { if (p.st === 'idle') act(p, 'run'); } else if (p.st === 'run') act(p, 'idle');
      const pdt = !FX.reduced && p.st !== 'die' && t < (p.critAt ?? -1e9) + 42 / Math.sqrt(sp) ? 0 : dt; // a critical hit holds the pose for a blink
      p.t += pdt * (p.st === 'attack' ? ATK(p)[2] * Math.max(1, sp * .8) : p.st === 'run' ? 1.2 * sp : p.st === 'die' ? 5.6 * Math.sqrt(sp) : 1); if (p.st === 'attack' && p.t > ATK(p)[1]) act(p, 'idle'); p.k = Math.min(1, (p.k ?? 1) + pdt * (p.st === 'attack' ? 20 * sp : 7));
      if (!f) p.ty = p.side ? 0 : Math.PI; else if (p.ty == null || (p.ty === -.3 && !p.side)) p.ty = p.side ? 0 : Math.PI; let a = ((p.ty - p.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; p.yaw += a * Math.min(1, dt * 9);
      if (FX.reduced) { FX.rest(e, L, f); continue; } const hurt = Math.max(0, p.hurt || 0); let land = 1, y = 0, spin = 0, al = 1, tint = hurt ? [.3,.1,.08,hurt] : null; if (hurt) p.hurt = Math.max(0, hurt - dt * Math.sqrt(sp)); if (e.classList.contains('stun')) tint = [.6, .85, 1, .45];
      if (p.leap) { p.leap += dt * 2; if (p.leap >= 1) p.leap = 0; else { y = Math.sin(p.leap * Math.PI) * .65; spin = y * .18; } }
      if (p.born) { const b = Math.min(1, p.born + dt * 5.5); y += .27 * Math.max(0, 1 - b / .62) ** 2; land -= .055 * Math.max(0, 1 - Math.abs(b - .7) / .3); p.born = b < 1 ? b : 0; }
      if (p.st === 'die') { p.dead += dt * Math.sqrt(sp); al = Math.max(0, Math.min(1, (.58 - p.dead) / .3)); if (!al) continue; }
      if (!f && C.MON[p.id]) {
        const idle = Math.sin(p.t * (p.id === 'golem' ? 1.6 : 3.2));
        y += p.id === 'grif' ? .16 + idle * .13 : p.id === 'wolf' ? idle * .055 : idle * .028;
        land += idle * (p.id === 'wolf' ? .035 : .015);
      }
      L.push({ id: p.id, x: p.x, z: p.z, y, yaw: p.yaw + spin, size: .9 * slim(p.id) * p.big * grow() * land, hs: Stage.HT[p.id] ? 1 : 1.32, wide: C.MON[p.id]?.boss ? 1.8 : 1, dir: p.dir = Math.abs(Math.sin(p.yaw)) > .3 ? Math.sign(Math.sin(p.yaw)) : p.dir || -1, a: [p.st, p.t, p.st === 'idle' || p.st === 'run'], b: p.old, k: p.k, alpha: al, tint, ring: e.classList.contains('sel') ? [1, .82, .18] : p.side ? [.95, .25, .2] : [.25, .6, 1] });
      for (const q of [p.lunge, p.kick]) if (q && t < q.end) { const k = Math.min(1, (q.end - t) / q.ms) ** 2, o = L[L.length - 1]; o.x += q.x * k; o.z += q.z * k; }
      if (f) { const o = L[L.length - 1], [bx, by] = Stage.project(o.x, o.z); e.style.transform = `translate(${bx}px,${by}px)`; e.style.setProperty('--bt', by - Math.max(clear, Stage.project(o.x, o.z, tall(p.id) * p.big * grow())[1]) + 'px'); }
    }
    benchRun(L, dt); L.sort((a, b) => b.alpha - a.alpha); Stage.draw(L);
  }

  // battle playback
  const put1 = u => { const e = els.get(u.k); if (e) { const h = u.from || [u.r, u.c], [x, y, k] = pos(...h); if (e.p) { e.p.w = wp(...h); e.style.width = k * 1.32 * e.p.big + 'px'; e.style.setProperty('--bw', bar(k)); e.style.setProperty('--bt', Math.min(y - clear, y - Stage.project(...e.p.w, tall(u.id) * e.p.big * grow())[1]) + 'px'); } e.style.transform = `translate(${x}px,${y}px)`; e.style.zIndex = row(u.r) * 2 + 2; } };
  let lastFoe = null; const cueUntil = {}; // one short outline per kind at a time
  function battleCue(kind, u) { const t = performance.now(); if (t >= (cueUntil[kind] || 0) && fx('battle-cue ' + kind, u, null, 240)) cueUntil[kind] = t + 260; }
  function fx(cls, u, txt, life = 700, must) { const box = $('#cfx'); if (!box || (!must && box.childElementCount > 40)) return; const [x, y] = pos(u.r, u.c), e = document.createElement('i'); e.className = cls; e.style.setProperty('--fx-life', life + 'ms'); e.style.left = x + 'px'; e.style.top = (cls === 'nm' ? Math.max(y, clear + 44) : y) + 'px'; if (txt != null) e.textContent = txt; box.append(e); setTimeout(() => e.remove(), life); return e; }
  function circle(r, c, el, star) { const e = fx('mc ' + el + ' s' + star, { r, c }, null, 950); if (e) e.innerHTML = '<u></u><s></s>'; Sound.play('skill', { el, volume: .32 }); }
  // a melee hit leans into its target, the body that is hit is pushed away from the attacker (looks only)
  function impact(u, target, force, key, from = [u.r, u.c], to = target && [target.r, target.c], crit) { const p = els.get(u.k)?.p; if (FX.reduced || !p || !target || u === target) return; if (p[key]?.crit && !crit && performance.now() < p[key].end) return; const [x, z] = wp(...from), [tx, tz] = wp(...to), d = Math.hypot(tx - x, tz - z) || 1, ms = 150 / speed(); p[key] = { x: (tx - x) * force / d, z: (tz - z) * force / d, end: performance.now() + ms, ms, crit }; }
  function pulse(u, name, ms = 260, target = u.T) { const e = els.get(u.k); if (!e) return; const p = e.p; if (p) { if (name === 'hit') { act(p, 'attack'); if (target) face3(p, wp(target.r, target.c)); } else if (name === 'ouch') p.hurt = .22; else if (name === 'leap') p.leap = .001; } FX.unit(e, name, ms); }
  function battle() {
    if (f || locked() || me.offer || me.pickLead || !G.board(me).length) return; if (D && !D.solo) return ready(); fight();
  }
  function fight(w) { // w: [host, guest] knights as they stood when this shared fight began (a reloaded phone must replay the same teams)
    undrag(); peek = sel = eye = item = null; dmgOn = 0; { const n = X.traits(G.board(me)).filter(t => t.lv).length; if (n >= 6) Shell.quest?.('trait6'); } const m = G.view(me), pvp = !!(linked() && m[1] && !m[2] && m.includes(pal())); if (pvp && m[0] !== G.P[0]) [m[0], m[1]] = [m[1], m[0]]; flip = pvp && m[0] !== me; const foe = m[0] === me ? m[1] : m[0]; if (D) { D.pvp = pvp; D.n = 0; D.cm = []; D.fin = null; } const A = G.side(m[0]), B = pvp && G.side(m[1]); if (pvp && w) { A.units = w[0]; B.units = w[1]; A.cel = w[2]; B.cel = w[3]; } if (D) { D.w = pvp ? structuredClone([A.units, B.units, A.cel, B.cel]) : null; D.late = 0; D.pend = null; } f = pvp ? new X.Fight(A, B, X.seeded(D.seed)) : G.fight(m); if (pvp) Shell.toast(`${TX.duel}! ${TX.speed}`); f.m = m; f.rn = G.round; f.open = G.cap(me) - G.board(me).length; f.spare = me.items.length; f.foeStreak = !m[2] && foe && foe.streak || 0; f.kills = {}; f.by = {}; const cnt = [0, 0]; f.U.forEach(u => { const i = cnt[u.side]++; u.k = sd(u.side) ? 'e' + (u.uid || i) : 'm' + u.uid; }); for (const [k, e] of els) if (!f.U.some(u => u.k === k)) { e.remove(); els.delete(k); } draw(); $('#cm').hidden = true;
    f.U.forEach(u => unit(u.k, u.id, u.star, sd(u.side) === 0 ? me.units.find(x => x.uid === u.uid)?.items : (foe ? foe.units.find(x => x.uid === u.uid)?.items : []), sd(u.side), ...(u.from || [u.r, u.c]))); Sound.music(tune(f.U.map(u => u.id), f.rn));
    { const T = f.U.filter(u => sd(u.side) === 0 && u.tk); for (const u of T) { const [r, c] = u.from || [u.r, u.c]; fx('tile-start ' + u.tk, { r, c }, X.TILE[u.tk].n.split(' ')[0], 900); } if (T.length) Sound.play('pick', { volume: .6 }); }
    let last = 0, acc = 0, hold = .5; const mine = f, tick = t => { if (f !== mine || mine.done) return; const dt = last ? Math.max(0, Math.min(document.hidden ? 1.2 : .25, (t - last) / 1000)) * (aim && !pvp ? .25 : 1) : 0; last = t; if (hold > 0) { hold -= dt; if (hold <= 0 && leap()) hold = .55; } else { acc += dt * speed(); if (pvp) acc = lockstep(acc); else while (acc >= .05 && !f.over) { f.step(.05); acc -= .05; } autoLead(); play(); if (f.t < 1.8) { if (f.early && f.t >= 1.5) { f.early = false; useLead(); } lead(); } } f.over ? setTimeout(() => finish(mine, m), 700) : raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); play(); if (D) D.tick = tick;
  }
  // raiders wait on their own cell first, then visibly jump behind the enemy
  function leap() {
    const L = f.U.filter(u => u.from); if (!L.length) return false;
    const h = (L.find(u => !sd(u.side)) || L[0]).from; fx('nm', { r: h[0], c: h[1] }, '기습', 900); L.forEach(u => { delete u.from; pulse(u, 'leap', 540); put1(u); }); Sound.play('skill', { el: 'wind', volume: .7 }); return true;
  }
  // the tactical skill fires by itself at a good moment unless the player switched that off or is aiming
  let auF = null, auT = 0;
  function autoLead() { if (auF !== f) { auF = f; auT = 0; } if (aim || f.over || !me.lead || f.uses[ms()] < 1 || f.t < 1.5 || f.t < auT) return; auT = f.t + .5; const p = f.plan(ms()); if (p) { auT = f.t + 2; command(...p); lead(); } }
  function play() {
    if (performance.now() - dmgT > 400) { dmgT = performance.now(); dmg(); }
    if (aimAt) aiming(); { const n = s => f.U.filter(u => sd(u.side) === s && u.hp > 0).length; const k = `<span>아군 ${n(0)}</span><span>적 ${n(1)}</span>`, t = Math.max(0, Math.ceil(45 - f.t)); if ($('#ckey').innerHTML !== k) $('#ckey').innerHTML = k; const c = `00:${String(t).padStart(2, '0')}`; const rush = f.t > 25, T = $('#ctime'); if (T.textContent !== (rush ? '피해 증가' : '') + c) T.innerHTML = `${rush ? '<em>피해 증가</em>' : ico('clock')}<strong>${c}</strong>`; }
     for (const e of f.ev.splice(0)) {
      if (e.t === 'move') put1(e.u); else if (e.t === 'atk') { pulse(e.u, 'hit', 220 / speed(), e.b); if (e.u.rg > 1) shot(e.u, e.b); else impact(e.u, e.b, .16, 'lunge'); }
      else if (e.t === 'hit') { f.by[e.b.k] = e.a; FX.number(fx, e, speed()); pulse(e.b, 'ouch'); impact(e.b, e.a, e.crit ? -.18 : -.085, 'kick', e.bc, e.ac, e.crit); if (e.crit) { const p = els.get(e.b.k)?.p, now = performance.now(); if (p && now - (p.critAt ?? -1e9) >= 140) p.critAt = now; } if (e.crit || !e.sk) Sound.play(e.crit ? 'crit' : 'hit'); }
      else if (e.t === 'heal') { FX.number(fx, e, speed()); if (e.d) Sound.play('heal'); } else if (e.t === 'skill') { pulse(e.u, 'hit', 220); cast(e.u); Sound.play('skill', { el: e.u.el }); }
      else if (e.t === 'shield') battleCue('shield-cue', e.u);
      else if (e.t === 'boom') { battleCue('shatter-cue', e.u); fx('big meteor', e.u, null, 600); fx('nm', e.u, TX.boom, 900); Sound.play('boom'); }
      else if (e.t === 'cmd') { const [x, y] = pos(e.r, e.c), q = { r: e.r, c: e.c }; if (e.k === 'horn') f.U.forEach(u => u.side === e.side && u.hp > 0 && fx('ring fire', u, null, 600)); else fx('big ' + e.k, q, null, 700); if (sd(e.side)) fx('nm', q, X.LEAD[e.k].n, 1100); (e.L || []).forEach(u => fx('link ' + u.el, u, null, 800)); if (!sd(e.side)) cutin(e.k); Sound.play('cosmic', { volume: sd(e.side) ? .55 : 1 }); lead(); }
      else if (e.t === 'miss') fx('dm miss', e.b, '회피', 600);
      else if (e.t === 'rise') { fx('ring light', e.b, null, 700); fx('nm', e.b, '부활', 900); }
      else if (e.t === 'end') { if (lastFoe && lastFoe.f === f && f.over === (sd(0) ? 'B' : 'A')) fx('last-enemy', lastFoe, '마지막 적 처치', 620, true); }
      else if (e.t === 'die') { if (sd(e.b.side)) lastFoe = { f, r: e.b.r, c: e.b.c }; { const a = f.by[e.b.k]; if (a && sd(e.b.side) && !sd(a.side)) f.kills[a.k] = (f.kills[a.k] || 0) + 1; } { const d = els.get(e.b.k); if (d) { FX.unit(d, 'die'); d.classList.add('dead'); if (d.p) act(d.p, 'die'); } } Sound.play('die'); }
    }
    for (const u of f.U) { const e = els.get(u.k); if (!e || u.hp <= 0) continue; const gk = `${u.hp},${u.sh},${u.max},${Math.round(u.mana * 50 / u.m)},${u.stun > 0}`; if (e.gk === gk) continue; e.gk = gk; const b = e.firstElementChild, tot = Math.max(u.max, u.hp + u.sh); b.children[0].children[0].style.transform = `scaleX(${u.hp / tot})`; b.children[0].children[1].style.cssText = `left:${100 * u.hp / tot}%;width:${100 * u.sh / tot}%`; b.children[1].children[0].style.transform = `scaleX(${Math.min(1, u.mana / u.m)})`; e.classList.toggle('stun', u.stun > 0); }
  }
  function cast(u) { // ring under the caster and the skill's name above
    const sp = Math.sqrt(speed()), box = $('#cfx'); if (!FX.reduced) fx('ring ' + u.el, u, null, 360 / sp)?.classList.add('cast-fx'); if (!u.d) return;
    if (box.childElementCount > 40) (box.querySelector('.dm:not(.cr,.sk),.bo') || box.firstElementChild)?.remove();
    const top = u.star === 3, tag = fx('nm', u, u.d.sk, top ? Math.max(600, 780 / sp) : Math.max(480, 680 / sp)); if (tag) { tag.classList.add('signature', u.el); if (top) tag.classList.add('rank-cast'); tag.style.left = 'clamp(92px,' + tag.style.left + ',100% - 92px)'; }
  }
  function shot(a, b) { // drawn at once, since the damage lands in the same moment
    if (FX.reduced) return; const e = fx('sh trace ' + a.el, a, null, 155 / Math.sqrt(speed())); if (!e) return; const chest = u => { const p = els.get(u.k)?.p; return p && p.x != null ? Stage.project(p.x, p.z, tall(u.id) * p.big * grow() * .55) : pos(u.r, u.c); }, [x, y] = chest(a), [p, q] = chest(b); e.style.left = x + 'px'; e.style.top = y + 'px'; FX.shot(e, p - x, q - y);
  }
  // why this fight may have been lost, from what really happened in it (this phone's side is 0 unless the view is turned)
  function weak(foe) {
    const w = f.first, S = f.S[ms()].units, s = w && w.b.side === ms() && S.find(u => u.uid === w.b.uid), o = {};
    if (s && w.t <= 8 && X.CM[w.b.cls].rg >= 3 && (s.r === 0 || S.every(u => u.r > 0)) && me.units.some(u => X.U[u.id].cls === 'knight')) o.soft = w.b.cls;
    if (foe && foe.lv - me.lv >= 2) o.low = foe.lv - me.lv; return o;
  }
  function note(m, win) { const foe = m[0] === me ? m[1] : m[0];
    const side = s => f.U.filter(u => sd(u.side) === s).sort((a, b) => b.dealt - a.dealt).map(u => ({ id: u.id, star: u.star, d: Math.round(u.dealt), dead: u.hp <= 0 })); last = { win, round: G.round, foe: foe ? foe.name : '몬스터', A: side(0), B: side(1), left: side(1).filter(u => !u.dead).length, open: f.open, spare: f.spare, late: f.t > 45, ...weak(foe) }; { const k = Object.entries(f.kills || {}).sort((a, b) => b[1] - a[1])[0], u = k && f.U.find(u => u.k == k[0]); if (u) last.ace = { id: u.id, n: k[1] }; } putLast();
  }
  function finish(mine, m) {
    if (f !== mine || f.done) return; aim = false; aimAt = aimPid = null; hint(); play(); lead(); const win = f.over === (flip ? 'B' : 'A');
    note(m, win); dmgOn = 1; dmgSide = 0; dmg();
    Sound.music('none'); if (linked()) Sound.play(win ? 'win' : 'lose');
    if (D && !D.solo) { D.fin = m; banner({ win }, '친구의 전투가 끝나길 기다려요'); return report(); }
    settle(m);
  }
  function settle(m) { // the whole round is played on this phone
    f.done = 1; const log = G.resolve(new Map([[m, f]])), x = outcome(log, me); if (last) { last.dmg = x.dmg; putLast(); } if (me.hp > 0 && !G.over) G.start(); save(); result(x); // saved at once, so leaving now cannot undo the result
  }
  const outcome = (log, p) => (o => { if (p === me && o.win) Shell.quest?.('win'); return o; })(outcome0(log, p)), outcome0 = (log, p) => { const r = log.find(x => x.m[0] === p || (x.m[1] === p && !x.m[2])), a = r.m[0] === p, win = r.over === (a ? 'A' : 'B'); return { win, dmg: log.lost[p.i], half: log.halved.has(p.i) ? 1 : 0, items: a ? r.items : [], got: (log.got || []).filter(g => g[0] === p.i).map(g => [g[1], g[2] || 0]) }; };
  // one short line for a moment worth telling a friend
  const bothWon = x => x.win && linked() && G.mode === 'co' && pal().streak > 0;
  function feat(x) {
    if (!x.win) return x.dmg > 0 && me.hp === 1 ? '체력 1로 버텼다' : '';
    if (bothWon(x)) return '우리 둘 다 이겼다';
    if (f.clutch[ms()]) return '혼자서 뒤집었다'; if (f.foeStreak >= 5) return `${f.foeStreak}연승에 마침표`;
    const k = Object.entries(f.kills || {}).sort((a, b) => b[1] - a[1])[0]; return k && k[1] >= 5 ? `${X.U[f.U.find(u => u.k === k[0]).id].name} ${k[1]}킬` : '';
  }
  function banner(x, more) { // one line above the board
    const M = $('#cm'), it = x.items || [], run = !more && x.win && [3, 5, 8].includes(me.streak) ? `${me.streak}연승` : '', moment = [more ? '' : feat(x), run].filter(Boolean).join(' · '); const why = more ? '' : tell(x); M.hidden = false; M.className = x.win ? 'w' : 'l'; banner.why = why;
    M.innerHTML = `<b>${x.win ? '승리' : '패배'}</b>${moment ? `<em${x.win && (run || f.clutch[ms()] || bothWon(x)) ? ' class="result-moment"' : ''}>${moment}</em>` : ''}<span>${more || [x.dmg ? `체력 -${x.dmg}${x.half ? ` · ${x.win ? TX.halfMe : TX.halfPal}` : ''}` : '', it.length ? `<i class="loot" aria-hidden="true">${it.slice(0, 6).map(badge).join('')}</i>획득 ${it.map(i => X.ITEMS[i].n).join(', ')}` : '', `보유 골드 ${me.gold}`].filter(Boolean).join(' · ')}</span>${why ? `<i class="why">${why}</i>` : ''}`;
  }
  function result(x) {
    const mine = f, end = () => { if (f !== mine || root.hidden) return; f = null; flip = false; if (D) D.thx = !!x && linked() && G.mode === 'co' && ((x.got || []).length > 0 || (x.half && !x.win)); const M = $('#cm'); M.className = ''; M.hidden = true; for (const e of els.values()) e.remove(); els.clear(); if (D) { D.fin = null; D.wait = 0; clock(); if (!D.solo && (G.over || me.hp <= 0)) D.end = 1; else if (!D.solo && pal().hp <= 0) alone(TX.out); else if (!D.solo && D.bye) alone(TX.left); } if (me.hp <= 0 || G.over) return final(); dmgOn = 0; Sound.music('prep', tune(G.mon)); done(); if (x) (x.got || []).forEach(([id, sold]) => { Shell.toast(say(['got', 'gotSold', 'gotSoldI'][sold], X.U[id].name)); if (sold) return; const u = me.units.filter(u => u.id === id && u.r == null).pop(), b = u && root.querySelector(`.bs[data-b="${u.b}"]`); if (b) b.classList.add('gift'); }); if (D && !D.solo && G.mode === 'vs' && (G.foe(me) || {}).p === pal() && !G.foe(me).ghost) Shell.toast(TX.meet); };
    if (!mine || !x) return end(); Sound.music('none'); if (!linked() && !G.over && me.hp > 0) Sound.play(x.win ? [3, 5, 8].includes(me.streak) ? 'streak' : 'win' : 'lose'); D && (D.wait = 1); f.done = 1; draw(); banner(x); if (linked() && x.win && !G.over && [3, 5, 8].includes(me.streak)) setTimeout(() => { const b = $('#cm > .result-moment'); if (f === mine && b) { nudge(b, 'prep-streak', 220); Sound.play('streak', { volume: .65 }); } }, 850); // the shop and gold on screen are already the next round's
    setTimeout(end, linked() || x.dmg || (x.items || []).length || feat(x) ? banner.why ? 2800 : 1700 : 1000);
  }
  // damage of each knight beside the faces on the right: live in a fight, then the last fight
  function dmg() {
    const o = $('#cdmg'); if (!o) return; const live = f && !f.done, on = live ? f.t > 1 || f.over : !!last; o.hidden = !on || !!peek; o.classList.toggle('open', !!dmgOn); if (o.hidden) return;
    if (!dmgOn) { if (o.dataset.h !== 'x') { o.dataset.h = 'x'; o.innerHTML = `<button type="button" class="dt">${TX.dmgTitle}</button>`; o.firstChild.onclick = () => { dmgOn = 1; Sound.play('click'); dmg(); }; } return; }
    const L = live ? f.U.filter(u => sd(u.side) === dmgSide).map(u => ({ id: u.id, star: u.star, d: Math.round(u.dealt), dead: u.hp <= 0 })).sort((a, b) => b.d - a.d) : dmgSide ? last.B : last.A, top = Math.max(1, ...L.map(u => u.d));
    const h = `<header><button type="button" data-s="0" aria-pressed="${!dmgSide}">${TX.dmgMe}</button><button type="button" data-s="1" aria-pressed="${!!dmgSide}">${TX.dmgFoe}</button>${live ? '' : `<button type="button" class="dm2">${TX.dmgMore}</button>`}<button type="button" class="dx" aria-label="${TX.dmgClose}">×</button></header><ol>${L.slice(0, 11).map(u => `<li class="${u.dead ? 'dead' : ''}"><i style="${C.MON[u.id] ? `background-image:url(${chibi(u.id)});background-size:contain` : `background-image:url(${face(u.id, 1)});${faceCss(u.id, 0, 2, 1)}`}"></i><span><b style="width:${Math.max(2, 100 * u.d / top)}%"></b><em>${u.d.toLocaleString()}</em></span></li>`).join('')}</ol>`;
    if (o.dataset.h === h) return; const kind = `${!!live}${dmgSide}`; if (o.dataset.kind === kind && o.dataset.h !== 'x' && o.querySelector('ol')) { o.dataset.h = h; o.querySelector('ol').innerHTML = h.slice(h.indexOf('<ol>') + 4, h.indexOf('</ol>')); return; } // the buttons stay the same ones, so a finger on them still counts
    o.dataset.h = h; o.dataset.kind = kind; o.innerHTML = h; o.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { dmgSide = +b.dataset.s; Sound.play('click'); dmg(); }); o.querySelector('.dx').onclick = () => { dmgOn = 0; Sound.play('click'); dmg(); }; const m = o.querySelector('.dm2'); if (m) m.onclick = () => review();
  }
  // Five pedestals stay in place; each earns a stone stack at its interest threshold.
  function coins(n) {
    const o = $('#cint'), was = o.dataset.n === undefined ? n : Number(o.dataset.n);
    if (!o.childElementCount) o.innerHTML = '<i aria-hidden="true"><u></u></i>'.repeat(5);
    Array.from(o.children).forEach((slot, i) => {
      slot.classList.toggle('stacked', i < n);
      if (i >= was && i < n) nudge(slot, 'rising', 280);
    });
    o.dataset.n = n;
    o.setAttribute('aria-label', `이자 ${n}골드, 최대 5골드`);
  }
  function spot() { const o = $('#cint'); if (!o) return; const [x, y, w] = Stage.project(-4.35, 2.1); o.style.left = Math.max(x, View.box($('#ct')).right - View.box($('#cb')).left + w + 2) + 'px'; o.style.top = y + 'px'; o.style.width = w * 1.9 + 'px'; }
  function review(back) {
    if (!last) return;
    const top = Math.max(1, ...last.A.concat(last.B).map(u => u.d));
    const tip = last.win ? '' : [last.left && `남은 적 ${last.left}명`, advice()].filter(Boolean).join(' · ');

    const team = (name, units, side) => {
      const total = units.reduce((sum, u) => sum + u.d, 0);
      const rows = units.map(({ id, star, d, dead }) => {
        const mon = C.MON[id];
        const portrait = mon
          ? `background-image:url(${chibi(id)});background-size:contain`
          : `background-image:url(${face(id, star)});${faceCss(id, star > 1, 2, 1)}`;

        return `<div class="br-unit${dead ? ' is-down' : ''}">
          <span class="br-face" style="${portrait}" aria-hidden="true"></span>
          <div class="br-data">
            <div class="br-line">
              <b class="br-name">${mon?.n || X.U[id]?.name || '알 수 없는 유닛'}</b>
              ${mon ? '' : stars(star)}<strong>${d.toLocaleString()}</strong>
            </div>
            <div class="br-track" aria-hidden="true"><span style="width:${100 * d / top}%"></span></div>
          </div>
        </div>`;
      }).join('');

      return `<section class="br-team ${side}">
        <h3><b>${name}</b><span>피해 합계 <strong>${total.toLocaleString()}</strong></span></h3>
        ${rows}
      </section>`;
    };

    const hero = (u, side) => !u ? '' : `<i class="${side}${C.MON[u.id] ? ' mon' : ''}" style="background-image:url(${C.MON[u.id] ? chibi(u.id) : face(u.id, u.star)})"></i>`;

    over(`<div class="br-bg" style="background-image:url(assets/bg/a_${arena(last.round) || 'ground'}.webp)" aria-hidden="true">${hero(last.A[0], 'ha')}${hero(last.B[0], 'hb')}</div><header class="br-head">
      <h2><strong>${last.win ? '승리' : '패배'}</strong> ${say('rvTitle', last.round)}</h2>
      <p>${tip || TX.rvDmg}</p>
    </header>
    <div class="br-teams" role="region" aria-label="양쪽 전투 피해" tabindex="0">
      ${team(TX.rvMe, last.A, 'br-ally')}${team(last.foe || TX.rvFoe, last.B, 'br-enemy')}
    </div>
    <footer class="br-foot">
      <small>${TX.rvLead}</small>
      <button type="button" class="btn" id="cok">${TX.rvClose}</button>
    </footer>`, `battle-review${last.win ? ' br-win' : ''}`);

    $('#cok').onclick = back || (() => { $('#cov').hidden = true; if (!f) draw(); }); // a choice may have come up behind this window
  }
  // after the game: everyone's last board, best place first. Whoever still stood when I fell has no place yet, so they are listed by health
  function standings(back) {
    const P = G.P.slice().sort((a, b) => (a.place || 0) - (b.place || 0) || b.hp - a.hp), co = G.mode === 'co', open = P.filter(p => !p.place).length;
    const rank = p => p.place || (co ? new Set(P.slice(0, P.indexOf(p) + 1).map(q => q.t)).size : P.indexOf(p) + 1);
    const row = p => {
      const B = G.board(p).slice().sort((a, b) => b.star - a.star || X.U[b.id].cost - X.U[a.id].cost), T = X.traits(B).filter(t => t.lv).slice(0, 4);
      return `<li class="${p === me ? 'me' : D && p === pal() ? 'pal' : ''} k${rank(p)}">
        <strong>${rank(p)}<small>위</small></strong><i class="pic" style="${por(p.cmd || C.CARDS[p.i].id, 1.5)}"></i>
        <div class="who"><b>${p.name}</b><small>${p.lv}레벨${p.place ? '' : ` · 체력 ${p.hp}`}</small></div>
        <div class="syn">${T.map(t => `<span title="${X.TRAITS[t.k].n} ${t.v}">${ico(tico(t.k))}${t.v}</span>`).join('')}</div>
        <div class="team">${B.map(u => `<span class="c${X.U[u.id].cost}" title="${X.U[u.id].name}" role="img" aria-label="${X.U[u.id].name} ${u.star}등급"><i style="background-image:url(${face(u.id, u.star)});${faceCss(u.id, u.star > 1, 2, 1)}"></i>${stars(u.star)}<em>${u.items.map(badge).join('')}</em></span>`).join('') || '<small>배치한 기사 없음</small>'}</div>
      </li>`;
    };
    const ace = G.board(P[0]).slice().sort((a, b) => b.star - a.star || X.U[b.id].cost - X.U[a.id].cost)[0];
    over(`<div class="br-bg" style="background-image:url(assets/bg/a_${arena(G.round) || 'ground'}.webp)" aria-hidden="true">${ace ? `<i class="hb" style="background-image:url(${face(ace.id, ace.star)})"></i>` : ''}</div>
    <header class="br-head"><h2><strong>최종 순위</strong> ${G.round}라운드</h2>${open > 1 ? '<p>아직 싸우던 플레이어는 남은 체력 순이에요.</p>' : ''}</header>
    <ol class="st-list" tabindex="0" aria-label="모든 플레이어의 마지막 기사">${P.map(row).join('')}</ol>
    <footer class="br-foot">${last ? '<button type="button" class="btn" id="cmine">내 마지막 전투</button>' : ''}<small></small><button type="button" class="btn" id="cok">${TX.rvClose}</button></footer>`, 'battle-review br-win standings');
    if (last) $('#cmine').onclick = () => review(() => standings(back)); $('#cok').onclick = back;
  }
  const advice = () => last.soft ? `${X.CN[last.soft]}가 먼저 쓰러졌어요. 방패기사를 앞줄에 세워 보세요.` : last.open > 0 ? `빈자리 ${last.open}칸이 있었어요. 기사를 더 배치해 보세요.` : last.spare > 0 ? `아이템 ${last.spare}개를 쓰지 않았어요. 기사에게 장착해 보세요.` : last.low && me.gold >= 4 && me.lv < X.MAXLV ? `상대보다 레벨이 ${last.low} 낮아요. 경험치를 사서 더 배치해 보세요.` : me.gold >= 60 ? '이자는 50골드까지만 붙어요. 넘는 골드는 써 보세요.' : last.late ? '시간이 다 됐어요. 공격형 기사를 늘려 보세요.' : '';
  let told = {}; // the banner says each thing at most twice a game, and only in the first games
  const tell = x => { if (x.win || D || !last || G.over || me.hp <= 0 || rec.n > 7 || window.Guide?.off) return ''; if (f.rn < 4) told = {}; const t = advice(), k = t.slice(0, 4); if (!t || (told[k] || 0) > 1) return ''; told[k] = (told[k] || 0) + 1; return t; };
  function final() {
    if (D) Duo.finished(D.g, D.pal);
    Sound.music((me.place || 1) === 1 ? 'champion' : 'result');
    const p = me.place || 1, co = G.mode === 'co', w = PRIZE[co ? p * 2 - 2 : p - 1], T = G.board(me).slice().sort((a, b) => b.star - a.star || X.U[b.id].cost - X.U[a.id].cost); if (D) put(KEY + '-d', null); else { put(KEY, null); loadRec(); rec.n++; if (p === 1) rec.win++; rec.best = rec.best ? Math.min(rec.best, p) : p; put(KEY + '-r', rec); } Shell.S.gems += w[0]; Shell.S.gold += w[1]; Shell.quest?.('play'); if (p <= (co ? 2 : 4)) Shell.quest?.('top4'); Shell.save();
    const top = last && last.A && last.A[0], st = !D && last && p > 1 ? `<dl class="fst"><div><dt>잃은 체력</dt><dd>${last.dmg ?? '-'}</dd></div><div><dt>피해량 1위</dt><dd>${top && top.d > 0 ? `${X.U[top.id].name} ${Math.round(top.d).toLocaleString()}` : '-'}</dd></div></dl>` : '';
    const show = () => {
      const hero = top || T[0];
      const team = T.slice(0, 9);
      const cols = Math.max(1, team.length <= 6 ? team.length : Math.ceil(team.length / 2));
      const place = co ? (p === 1 ? TX.teamWin : say('teamPlace', p)) : `${p}위`;
      const rank = place.replace(String(p), `<strong>${p}</strong>`);
      const tone = p === 1 ? 'fin-win' : p <= 4 ? 'fin-high' : 'fin-low';
      const line = co
        ? (p === 1 ? '함께 끝까지 살아남았어요!' : `${G.round}라운드까지 함께 싸웠어요.`)
        : p === 1
          ? (T.length && T.every(u => u.star === 1) ? '1등급 기사만으로 우승했어요!' : '끝까지 살아남아 우승했어요!')
          : p <= 4 ? '4위 안에 들었어요!' : `${G.round}라운드까지 버텼어요.`;
      const tip = (!D && last && !last.win && p > 1 && advice()) ||
        (p === 1 ? '다음 판엔 다른 조합으로 우승에 도전해 보세요.' : '다음 판엔 같은 속성 기사로 시너지를 노려 보세요.');
      const report = last && last.round === G.round ? last : null, ace = report && report.ace; // what to remember of this game, and what to try next
      const story = p > 1 && report && !report.win && report.left === 1 ? '마지막 전투에서 적 1명만 남았어요.' : line;
      const next = p > 1 && !D && !(last && !last.win && advice()) && ace && X.U[ace.id] ? `${X.U[ace.id].name} ${ace.n}처치 · 다음 판 목표 ${Math.min(4, p - 1)}위 이내` : tip;

      over(`
        <section class="fin-copy" aria-label="체스 결과">
          <header class="fin-head"><h2 class="fin-rank">${rank}</h2><p>${story}</p></header>
          ${st}
          <ul class="fin-team" aria-label="마지막 팀" style="--fin-cols:${cols}">
            ${team.map(u => `<li>
              <span><img src="${chibi(u.id)}" alt="">${stars(u.star)}</span>
              <b>${X.U[u.id].name}</b>
            </li>`).join('') || '<li>배치한 기사 없음</li>'}
          </ul>
          <p class="fin-prize">보석 <b>+${w[0]}</b> <span aria-hidden="true">·</span> 골드 <b>+${w[1]}</b></p>
          <p class="next">${next}</p>
          ${D ? '<p id="cagst" role="status"></p>' : ''}<div class="fin-actions">
            ${G ? `<button type="button" class="btn alt" id="crv">${TX.rvFinal}</button>` : ''}
            <button type="button" class="btn alt" id="cok">메뉴로</button>
            ${D ? D.pal ? cta('cduoagain', TX.again) : '' : cta('cagain','한 판 더')}
          </div>
        </section>
        ${hero ? `<figure class="fin-hero" style="background-image:url(${face(hero.id, hero.star)});${faceCss(hero.id, 0, 1.4, 1.05, .36)}">
          <figcaption><small>이번 판의 기사</small><b>${X.U[hero.id].name}</b></figcaption>
        </figure>` : ''}
      `, `fin ${tone}`);

      $('#cok').onclick = close; if ($('#cduoagain')) { $('#cduoagain').onclick = () => { D.again = 1; Sound.play('click'); Duo.again(D.g, D.pal); pulseAgain(); }; pulseAgain(); }
      if (!D) $('#cagain').onclick = () => { close(); fresh(); };
      $('#crv').onclick = () => standings(show);
    };
    show();
    Sound.play(p === 1 ? 'champion' : p <= 4 ? 'win' : 'lose');
  }

  // ---------- two phones. The host owns the round; each phone owns its own player and its own fight ----------
  let uT = 0; // D: {g game, role 1 host, mode, solo, ready[2], seed, n steps, cm commands, fin my finished match}
  const mi = () => D ? 1 - D.role : 0, pal = () => G.P[1 - mi()], linked = () => !!(D && !D.solo), int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  const locked = () => !!(f && f.done && (me.hp <= 0 || G.over)) || linked() && !!((!f && D.ready[mi()]) || D.fin || D.sync || D.wait);
  function names() { me.cmd = cmdr(); if (!D) return; me.name = '나'; pal().name = TX.friend; }
  // compact form for the air; everything that comes in is checked, since it ends up in the page
  const encU = u => [u.uid, u.id, u.star, u.items.join('.'), u.r, u.c, u.b], encP = p => [p.hp, p.gold, p.lv, p.xp, p.units.map(encU), p.items.join('.'), p.bless.join('.'), p.lead, p.shop.map(x => x || '').join('.'), p.streak, p.lock ? 1 : 0, p.place, p.free, (p.pickLead || []).join('.'), (p.offer || []).join('.'), p.last ?? -1, p.out ? [p.out.id, p.out.star, p.out.items.join('.')] : 0, p.bot ? 1 : 0, p.style.eco, p.style.love, Math.round(p.style.roll * 100) / 100, p.cmd, Object.entries(p.augments || {})];
  const no = () => { throw new Error('bad data'); }, num = (x, a = -1e4, b = 1e6) => int(x, a, b) ? x : no(), own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k) ? k : no(), list = (t, o) => typeof t !== 'string' ? no() : t ? t.split('.').map(k => own(o, k)) : [];
  const decU = L => L.slice(0, 40).map(u => ({ uid: num(u[0], 1, 1e9), id: own(X.U, u[1]), star: num(u[2], 1, 3), items: list(u[3], X.ITEMS).slice(0, 2), r: u[4] == null ? null : num(u[4], 0, 2), c: u[5] == null ? null : num(u[5], 0, 5), b: u[6] == null ? null : num(u[6], 0, 99) }));
  const decP = (a, i, mode) => ({ i, t: mode === 'co' ? i >> 1 : i, name: i ? ['', TX.friend, '달빛의 유나', '숲지기 하루', '폭풍의 카이', '서리의 이브', '거상 테오', '홍련의 루안'][i] : '나', hp: num(a[0], 0, 999), gold: num(a[1], 0), lv: num(a[2], 1, X.MAXLV), xp: num(a[3], 0), units: decU(a[4]), items: list(a[5], X.ITEMS), bless: list(a[6], X.BLESS), lead: a[7] == null ? null : own(X.LEAD, a[7]), shop: a[8] ? a[8].split('.').map(k => k ? own(X.U, k) : null) : [], streak: num(a[9], -99, 99), lock: !!a[10], place: num(a[11], 0, 8), free: num(a[12], 0, 9), pickLead: a[13] ? list(a[13], X.LEAD) : null, offer: a[14] ? list(a[14], X.BLESS) : null, last: a[15] < 0 ? undefined : num(a[15], 0, 7), out: a[16] ? { id: own(X.U, a[16][0]), star: num(a[16][1], 1, 3), items: list(a[16][2], X.ITEMS) } : null, bot: !!a[17], style: { eco: num(a[18], 0, 99), love: own(X.TRAITS, a[19]), roll: +a[20] || .5 }, cmd: a[21] ? own(X.U, a[21]) : null, augments: Object.fromEntries((Array.isArray(a[22]) ? a[22].slice(0, 8) : []).map(([round, key]) => [num(+round, 1, 200), own(X.BLESS, key)])) });
  const encG = () => { const o = G.pack(); return { r: o.round, b: o.bias, m: o.mode, l: C.CARDS.map(c => o.pool[c.id]), P: o.P.map(encP), t: o.tiles.map(t => [t.k, t.r, t.c]), M: o.M }; };
  const decG = o => { if (o.m !== 'vs' && o.m !== 'co') no(); if (o.P.length !== 8) no(); const round = num(o.r, 1, 200); return X.Game.load({ mode: o.m, max: X.hpMax(o.m), round, bias: num(o.b, -9, 9), pool: Object.fromEntries(C.CARDS.map((c, i) => [c.id, num(o.l[i])])), mon: X.MONSTER[round] || null, P: o.P.map((p, i) => decP(p, i, o.m)), tiles: o.t.map(t => ({ k: own(X.TILE, t[0]), r: num(t[1], 0, 2), c: num(t[2], 0, 5) })), M: o.M.map(m => [num(m[0], 0, 7), num(m[1], -1, 7), m[2] ? 1 : 0]) }, Math.random); };

  const mark0 = () => { D.pool = { ...G.pool }; D.hp = G.P[mi()].hp; clearTimeout(uT); uT = 0; };
  function later() { if (linked() && !uT) uT = setTimeout(() => { uT = 0; if (!linked() || D.sync) return; if (Duo.busy || !Duo.link?.pe) return later(); sendU(); }, 700); }
  function sendU(res) { const d = {}; for (const c of C.CARDS) if (G.pool[c.id] !== D.pool[c.id]) d[c.id] = G.pool[c.id] - D.pool[c.id]; const dh = me.hp - D.hp; mark0(); Duo.send({ k: 'U', r: G.round, p: encP(me), d, dh, y: D.ready[mi()], res }); }
  function takeU(o) {
    if (o.r !== G.round) return; const p = pal(), n = decP(o.p, p.i, G.mode), d = {}; n.bot = false; for (const k in o.d) d[own(X.U, k)] = num(o.d[k], -99, 99); const dh = num(o.dh, -999, 999), h0 = me.hp;
    G.sync(p.i, n, d, dh); D.hp += me.hp - h0; for (const k in d) D.pool[k] += d[k]; names(); if (o.res && D.role) D.res = o.res; if (!f || D.wait) D.ready[p.i] = o.y ? 1 : 0; if (!f) { save(); draw(); } if (D.role) { go(); settle2(); }
  }
  const sendS = x => { mark0(); Duo.send({ k: 'S', g: encG(), y: D.ready[0], x }); };
  function ready() { undrag(); D.ready[mi()] = 1; sel = item = peek = null; Duo.say('ready'); Sound.play('click'); clearTimeout(uT); uT = 0; sendU(); draw(); if (linked() && !D.ready[pal().i] && pal().hp > 0 && G.round < 4) Shell.toast(TX.waitReady); if (D.role) go(); }
  function go() { if (!linked() || f || D.wait || !D.ready[0] || !D.ready[1]) return; D.seed = Math.floor(Math.random() * 2 ** 31); D.res = null; save(); Duo.send({ k: 'G', r: G.round, p: encP(me), s: D.seed }); begin(); }
  function begin(w) { $('#cov').hidden = true; D.ready = [0, 0]; Duo.say('fight'); mark0(); fight(w); }
  function report() { const L = s => f.left(s).map(u => [u.star || 1, u.boss ? 1 : 0]); if (D.next) { const o = D.next; D.next = null; return takeS(o); } if (D.role) settle2(); else sendU({ o: f.over, L: [L(0), L(1)] }); }
  function settle2() { // host: both phones saw their fight end (the partner's last purchases come with that message)
    if (!linked() || !D.fin || D.wait || !D.res) return; const m = D.fin, done = new Map([[m, f]]), q = pal();
    if (!D.pvp) { const o = D.res, m2 = G.view(q), L = i => Array.isArray(o.L?.[i]) ? o.L[i].slice(0, 12).map(u => ({ star: int(u[0], 1, 3) ? u[0] : 1, boss: !!u[1] })) : []; done.set(m2, { over: ['A', 'B', 'draw'].includes(o.o) ? o.o : 'draw', left: L }); }
    const log = G.resolve(done), mine = outcome(log, me), his = outcome(log, q); D.res = null; D.ready = [0, 0]; if (!G.over) G.start(); save(); sendS(his); result(mine);
  }
  function takeS(o) {
    const n = decG(o.g), x = o.x ? { win: !!o.x.win, dmg: num(o.x.dmg, 0, 999), half: !!o.x.half, items: o.x.items.map(i => own(X.ITEMS, i)), got: o.x.got.map(g => [own(X.U, g[0]), int(g[1], 0, 2) ? g[1] : 0]) } : null;
    if (f && !D.fin && x) { D.next = o; return; } // still watching the shared fight
    if (x && x.win) Shell.quest?.('win');
    const own1 = !x && !n.over && n.P[1].hp > 0 && G && G.round === n.round && G.mode === n.mode ? me : null; // the host came back: what was bought here but had not arrived there still counts
    G = n; me = G.P[1]; peek = own1 && peek && G.P[peek.i]?.hp > 0 ? G.P[peek.i] : null; D.mode = G.mode; D.sync = 0; D.ready = [o.y ? 1 : 0, 0]; D.pal = Duo.link?.pal || D.pal; names(); mark0();
    if (own1) {
      const cnt = (p, id) => p.shop.filter(k => k === id).length + [...p.units, p.out].reduce((s, u) => s + (u && u.id === id ? 3 ** (u.star - 1) : 0), 0), d = {}; for (const { id } of C.CARDS) { const v = cnt(me, id) - cnt(own1, id); if (v) d[id] = v; }
      const got = k => own1.bless.includes(k) && !me.bless.includes(k), dh = got('life') ? Math.min(20, G.max - me.hp) : got('room') ? Math.max(-25, 1 - me.hp) : 0; G.sync(1, own1, d, dh); names(); sendU();
    }
    save(); Duo.say('prep');
    if (root.hidden) { clock(); open(); return; } if (!x) f = null; result(x);
  }
  const flush = () => { const o = D.next; D.next = null; D.fin = D.fin || f.m; takeS(o); }; // take the host's result although the replay here has not ended
  function overdue() { // a replay that went wrong on one phone must not hold up both
    if (!linked() || !f || D.wait) return; const stuck = D.role ? D.fin && D.pvp && !D.res : D.next; if (!stuck) { D.late = 0; return; } D.late = D.late || Date.now(); if (Date.now() - D.late < 6000) return; D.late = 0; if (D.role) { D.res = {}; settle2(); } else flush();
  }
  const cb = {
    hello() { if (!D) return; if (!D.role) return; if (!G) { holdWait(); G = new X.Game(Math.random, LV[rec.lv][1], D.mode); D.pal = Duo.link.pal; last = null; clock(); open(); Sound.play('item'); } D.pal = Duo.link.pal; if (!f) D.ready[1] = 0; sendS(); if (f && !D.wait) Duo.send({ k: 'G', r: G.round, p: encP(me), s: D.seed, w: D.w && D.w.map(L => Array.isArray(L) ? L.map(encU) : L) }); },
    msg(o) {
      if (!D || D.solo) return; if (o.k === 'P') { if (G && G.mode === 'co' && Date.now() - (D.thxAt || 0) > 4000) { D.thxAt = Date.now(); Shell.toast(TX.gotThanks); } return; } if (o.k === 'B') return D.end ? 0 : D.next ? (D.bye = 1, flush()) : alone(TX.left); if (o.k === 'S' && !D.role) return takeS(o); if (!G) return; if (o.k === 'U') return takeU(o);
      if (o.k === 'G' && !D.role && o.r === G.round && !D.sync) { const p = decP(o.p, 0, G.mode); p.bot = false; const was = D.wait; G.sync(0, p, {}, 0); G.setHp(G.P[0], p.hp); names(); D.seed = num(o.s, 0, 2 ** 31); if (f || was) { f = null; for (const e of els.values()) e.remove(); els.clear(); D.wait = 0; } return begin(Array.isArray(o.w) && o.w.length === 4 ? [decU(o.w[0]), decU(o.w[1]), ...o.w.slice(2).map(e => e == null ? null : own(C.ELN, e))] : null); }
      if (o.k === 'C' && D.role && f && D.pvp && !D.fin && o.r === G.round && Array.isArray(o.c) && int(o.c[0], 0, 5) && int(o.c[1], 0, 5) && f.cmd(1, ...o.c)) { D.cm.push([D.n, 1, ...o.c]); play(); } else if (o.k === 'C' && D.role) Duo.send({ k: 'N' }); else if (o.k === 'N' && !D.role) D.pend = null;
    },
    refuse() { D = null; Shell.toast(TX.taken); Shell.go('chess'); }
  };
  // commander skill; in a shared fight the host decides the moment and both phones replay it at the same step
  function command(r, c) { if (D && D.pvp && linked() && !D.role) { if (!f.aim(1, r, c).length) return false; const u = f.uses[1]; if (D.pend && D.pend.f === f && D.pend.u === u && Date.now() - D.pend.t < 2500) return true; D.pend = { f, u, t: Date.now() }; Duo.send({ k: 'C', r: G.round, c: [r, c] }); return true; } const ok = f.cmd(ms(), r, c); if (ok && D && D.pvp) D.cm.push([D.n, ms(), r, c]); return ok; }
  function lockstep(acc) {
    const free = !linked() || D.role || D.bye, k = Duo.link?.tick, mineK = k && k.r === G.round && k.s === D.seed && Array.isArray(k.c) ? k : null; if (!D.role && mineK) D.k = mineK; const kk = !D.role && D.k && D.k.s === D.seed ? D.k : null, lim = free ? Infinity : kk ? kk.n : 0;
    if (kk && kk.n - D.n > 14) acc += .1; let n0 = D.n;
    while (acc >= .05 && !f.over && D.n < lim) { if (kk) for (const c of kk.c) if (c[0] === D.n && int(c[1], 0, 1) && int(c[2], 0, 5) && int(c[3], 0, 5)) f.cmd(c[1], c[2], c[3]); f.step(.05); D.n++; acc -= .05; }
    if (D.role && linked() && (f.over || D.n >> 2 !== n0 >> 2)) Duo.tick({ r: G.round, s: D.seed, n: f.over ? D.n + 1 : D.n, c: D.cm }); return Math.min(acc, .2);
  }
  // the other phone is gone for good: a bot takes the seat and this phone runs the rest
  function alone(msg) {
    if (!linked()) return; if (D.next && f) { D.bye = 1; return flush(); } const p = pal(); D.solo = 1; D.sync = 0; p.bot = true; Duo.finish(); Duo.still(D.g); if (msg) Shell.toast(msg); const o = $('#cov'); if (o && o.querySelector('.dwait')) o.hidden = true;
    if (D.next) { D.next = null; } if (D.fin && !D.wait) return settle(D.fin); D.ready = [0, 0]; if (!f && p.hp > 0) G.bot(p); if (!f) done(); else draw();
  }
  const clock = () => { if (D) { D.till = Date.now() + (G && G.round === 1 ? 100000 : 60000); if (linked()) Duo.say('prep'); } };
  let beatAt = 0;
  // one more game with the same friend: starts when both have pressed the button on the last screen
  function pulseAgain() {
    const o = D; if (!o?.pal) return; const [b0, n] = o.g.split('-'), next = b0 + '-' + ((+n || 0) + 1), { busy, near, ask } = Duo.rematch(o.g, o.pal, next, o.role);
    if (o.again && !near) { o.again = 0; Duo.again(null); }
    const b = $('#cduoagain'); if (b) { b.hidden = !near; b.disabled = !!o.again; const s = $('#cagst'), t = !near ? busy ? TX.againBusy : '' : o.again ? TX.againWait : ask ? TX.againAsk : ''; if (s.textContent !== t) s.textContent = t; }
    if (!o.again || !ask) return; close(); last = null; D = { g: next, role: o.role, mode: o.mode, pal: o.pal, solo: 0, ready: [0, 0], sync: o.role ? 0 : 1, rematch: 1 }; G = null; wait($('#view'), 0); Duo.start(next, D.role, D.mode, cb, D.pal, o.g);
  }
  function pulseDuo() {
    const gap = Date.now() - beatAt; if (beatAt && gap > 4000 && D && !f && !document.hidden) D.till = Math.max(D.till, Date.now() + 20000); beatAt = Date.now(); if (G && (G.over || me.hp <= 0) && !f) return pulseAgain(); // back from a locked phone: time to look before it plays by itself
    overdue();
    if (document.hidden && linked() && f && !f.over && D.tick) { cancelAnimationFrame(raf); D.tick(performance.now()); } // keep fighting behind another tab
    if (linked() && D.role && !f && D.ready[0] && D.ready[1] && !D.wait) return go();
    const b = $('#cduo'); if (!b) return; b.hidden = !linked() || !!D.end; if (b.hidden) return; $('#cthx').hidden = !D.thx || !!f || !!D.sync; const away = Duo.away, st = away > 7000 ? 'lost' : D.ready[pal().i] && !f ? 'ready' : ['prep', 'ready', 'fight'].includes(Duo.link?.st) ? Duo.link.st : 'prep', left = Math.max(0, Math.ceil((D.till - Date.now()) / 1000)), t = !f && !D.ready[mi()] && !D.sync;
    const put = (e, v) => { if (e.textContent !== v) e.textContent = v; }; if (b.className !== 'cduo ' + st) b.className = 'cduo ' + st; put(b.children[1], TX.friend); put(b.children[2], D.sync ? TX.sync : TX[st]); put(b.children[3], t ? String(left) : ''); b.children[3].className = t && left <= 10 ? 'low' : ''; const pt = $('#cpt'); if (pt) put(pt, left + '초 남음');
    const o = $('#cov'), ask = o.querySelector('.dgone'); if (away > 14000 && !ask && Date.now() > (D.snooze || 0)) { over(`<div class="dpulse"><i></i><i></i></div><h2>${TX.gone}</h2><p>${TX.goneD}</p><button class="btn" id="dwt">${TX.wait}</button><button class="btn alt" id="dso">${TX.solo}</button>`); o.firstElementChild.classList.add('dwait', 'dgone'); const shut = () => { o.innerHTML = ''; o.hidden = true; if (!f) draw(); }; $('#dwt').onclick = () => { D.snooze = Date.now() + 20000; shut(); }; $('#dso').onclick = () => { shut(); alone(TX.left); }; }
    else if (away < 7000 && ask) { o.innerHTML = ''; o.hidden = true; if (!f) draw(); }
    if (t && !left && away < 7000) { if (me.pickLead) G.lead(me, me.pickLead[0]); if (me.offer) G.choose(me, me.offer[0]); if (!G.board(me).length) { if (!me.units.length) for (let i = 0; i < me.shop.length; i++) if (me.units.length < G.cap(me)) G.buy(me, i); if (me.units.length) G.fill(me); } o.hidden = true; Shell.toast(TX.auto); ready(); }
  }
  root.addEventListener('click', e => { if (locked() && e.target.closest('#cshop,#cxp,#cre,#clock,#csell,#csend,#ci,#cpan .mix')) { e.stopPropagation(); e.preventDefault(); } }, true);

  // lobby panel
  let mode = 'vs';
  const savedDuo = () => { try { const o = JSON.parse(localStorage.getItem(KEY + '-d')); return o && Date.now() - o.t < 6 * 36e5 && o.p.P.length === 8 && o.p.P.every(p => p.units.every(u => X.U[u.id])) ? o : null; } catch (e) { return null; } };
  function duoPanel() { const o = savedDuo(); return `<section class="duo">${o ? `<button class="droom" id="dback">${TX.back}<small>${o.p.round}라운드 · 체력 ${o.p.P[1 - o.role].hp}</small></button>` : ''}<div class="seg g-seg" role="group">${['vs', 'co'].map(k => `<button data-dm="${k}" aria-pressed="${mode === k}">${TX[k]}</button>`).join('')}</div><p class="dd">${TX[mode + 'D']}</p>${window.Net && !Net.invited ? `<form class="dpaste" id="dpastef" hidden><input id="dpastein" type="text" inputmode="url" enterkeyhint="go" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="300" placeholder="${TX.paste}" aria-label="${TX.paste}"><button class="btn alt" type="submit">${TX.pasteGo}</button></form>` : ''}<div class="drooms"></div><p class="dnone"></p><div class="cstart2">${cta('dmk', TX.make, '', 'dmake')}${window.Net && Net.invited ? `<button class="btn alt" id="dhost" type="button" hidden>${TX.hostInstead}</button>` : window.Net ? `<button class="btn alt" id="dpaste" type="button" aria-expanded="false">${TX.paste}</button>` : ''}</div></section>`; }
  // a phone may drop this page while the invitation is being sent: come back to the same waiting screen
  const WK = 'theia-wait', holdWait = m => { try { m ? waiting() !== m && sessionStorage.setItem(WK, m + Date.now()) : sessionStorage.removeItem(WK); } catch (e) { } };
  const waiting = () => { try { const v = sessionStorage.getItem(WK) || '', m = v.slice(0, 2); return window.Net && (m === 'vs' || m === 'co') && Date.now() - v.slice(2) < 18e5 ? m : ''; } catch (e) { return ''; } };
  let moved = false; const roomOf = u => /[?&]r=([a-z0-9]+)/.exec(u)?.[1]; // go to the other room's page at most once
  function duoWire(view) {
    const q = s => view.querySelector(s), go2 = (role, g, m) => { holdWait(role ? m : ''); D = { g, role, mode: m, solo: 0, ready: [0, 0], sync: role ? 0 : 1 }; G = null; wait(view, role, go2); Duo.start(g, role, m, cb); }, guest = !!(window.Net && Net.invited); let open1 = [];
    view.querySelectorAll('[data-dm]').forEach(b => b.onclick = () => { mode = b.dataset.dm; view.querySelectorAll('[data-dm]').forEach(x => x.setAttribute('aria-pressed', x === b)); q('.dd').textContent = TX[mode + 'D']; });
    q('.dmake').onclick = () => open1[0] ? go2(0, open1[0].g, open1[0].mode) : guest ? 0 : go2(1, Duo.rid(), mode); if (q('#dhost')) q('#dhost').onclick = () => go2(1, Duo.rid(), mode);
    if (q('#dpaste')) { const f = q('#dpastef'), i = q('#dpastein'), b = q('#dpaste'); // an invitation pasted by hand: the app and a home-screen copy cannot be opened by a link
      b.onclick = () => { const on = f.hidden; f.hidden = !on; q('.duo').classList.toggle('pasting', on); b.setAttribute('aria-expanded', on); if (on) i.focus(); };
      f.onsubmit = e => { e.preventDefault(); const v = i.value.trim(), m = v.match(/[?&]r=([a-z0-9]{12,32})(?![a-z0-9])/) || v.match(/^([a-z0-9]{12,32})$/); if (!m) return toast(TX.pasteBad); if (Net.url.endsWith('?r=' + m[1])) return toast(TX.pasteMine); location.assign(location.pathname + '?r=' + m[1]); }; }
    if (q('#dback')) q('#dback').onclick = () => { const o = savedDuo(); if (!o) return lobby(view); if (!o.solo && window.Net && !moved && typeof o.room === 'string' && roomOf(o.room) !== roomOf(Net.url) && o.room.startsWith(location.origin + '/')) { try { sessionStorage.setItem('theia-back', '1'); } catch (e) { } return location.assign(o.room); } D = { g: o.g, role: o.role, mode: o.mode, solo: o.solo, pal: o.pal, ready: [0, 0], sync: !o.solo && !o.role ? 1 : 0 }; G = X.Game.load(o.p, Math.random); if (!D.solo) Duo.start(D.g, D.role, D.mode, cb, D.pal); mark0(); clock(); open(); };
    let key = null; const paintRooms = () => { if (!q('.drooms') || !view.contains(q('.drooms'))) return; if (Duo.state === 'on' && !D && waiting()) return void setTimeout(() => { if (!D && waiting() && q('.drooms') && view.contains(q('.drooms'))) go2(1, Duo.rid(), waiting()); }); const L = Duo.rooms(), bad = Duo.state === 'off' || (window.Net && Net.bad), warn = !Duo.near && Duo.mixed ? TX.version : '', taken = guest && !L.length && Duo.taken(), k = Duo.state + !!bad + warn + taken + L.map(r => r.g + r.mode).join(); if (k === key) return; key = k; q('.dmake').disabled = Duo.state !== 'on'; q('[data-seat=duo]').classList.toggle('dot', L.length > 0);
      q('.drooms').innerHTML = L.map((r, i) => `<button class="droom" data-n="${i}"><b>${say('room', TX[r.mode])}</b><span>${TX.join}</span></button>`).join(''); q('.drooms').querySelectorAll('button').forEach((b, i) => b.onclick = () => go2(0, L[i].g, L[i].mode)); q('.dnone').textContent = bad ? TX.off : Duo.state === 'linking' ? TX.linking : warn || (L.length || guest ? '' : window.Net?.broken ? TX.broken : TX.none);
      if (guest) { const ok = !bad && Duo.state === 'on', n = L.length; open1 = L; q('section.duo').classList.toggle('guest', ok); q('section.duo').classList.toggle('away', ok && !n); q('.dd').innerHTML = ok ? `${n ? `<i>${say('room', TX[L[0].mode])}</i>` : ''}<b>${n ? TX.inTitle : taken ? TX.takenTitle : TX.awayTitle}</b>${n ? TX.inD : taken ? TX.takenD : TX.awayD}` : TX[mode + 'D']; q('.dmake strong').textContent = n ? TX.join : TX.joinWait; q('.dmake').disabled = !ok || !n; q('#dhost').hidden = !ok || !!n; if (ok && n < 2) q('.drooms').innerHTML = ''; } };
    Duo.onChange = paintRooms; Duo.init(); paintRooms();
    try { if (sessionStorage.getItem('theia-back')) { sessionStorage.removeItem('theia-back'); moved = true; setTimeout(() => { if (!D) q('#dback')?.click(); }); } } catch (e) { } // the saved game belongs to another link: this page was opened for it
  }
  function wait(view, role, join) {
    if (role && window.Net) {
      const c = cmdr(); view.innerHTML = `<div class="clob invite-wait"><div class="wait-art" aria-hidden="true" style="${por(c, 1.4, 1.05)}"></div><section class="cbox dwait"><h2>${TX.making}</h2><p>${TX.makingD}</p>
        <ul class="wait-seats"><li><span class="wait-face" aria-hidden="true" style="${por(c, 1.6)}"></span><span><b>나</b><small>방장</small></span></li><li class="wait-friend"><span class="wait-face" aria-hidden="true"></span><span><b>${TX.friend}</b><small role="status"></small></span></li></ul>
        <div class="wait-actions">${cta('dinv', TX.invite)}<button class="btn alt" id="dcan" type="button">${TX.cancel}</button></div></section></div>`;
      const box = view.firstChild, mine = D, look = () => {
        if (D !== mine || G || !box.isConnected) return; const r = Duo.rooms().find(r => r.g < mine.g); // both opened a room: the later name joins the earlier one
        if (r) { Duo.leave(); join(0, r.g, r.mode); return Shell.toast(TX.merged); }
        const on = Duo.near, t = (q, x) => { const e = box.querySelector(q); if (e.textContent !== x) e.textContent = x; }; box.dataset.friend = on ? 'opened' : 'waiting';
        t('h2', on ? TX.openedTitle : TX.making); t('p', on ? TX.openedD : Duo.mixed ? TX.version : TX.makingD); t('.wait-friend small', on ? '입장 전' : '빈 자리'); t('#dinv strong', on ? TX.reinvite : TX.invite);
      }; Duo.onChange = look; setTimeout(look, 300);
      view.querySelector('#dinv').onclick = () => Net.invite().then(r => {
        if (r === 'copied') Shell.toast(TX.copied); if (r !== 'manual' || !box.isConnected || box.querySelector('#dlink')) return; // sharing failed or was closed: show the address itself
        const i = document.createElement('input'); i.id = 'dlink'; i.type = 'url'; i.readOnly = true; i.value = Net.url; i.setAttribute('aria-label', '초대 링크'); box.querySelector('.wait-actions').before(i);
        i.onclick = () => { i.select(); navigator.clipboard?.writeText(i.value).then(() => Shell.toast(TX.copied), () => { }); };
      });
    } else view.innerHTML = `<div class="clob"><div class="cbox dwait"><div class="dpulse"><i></i><i></i></div><h2>${role ? TX.making : TX.linking}</h2><p>${role ? TX.makingD : ''}</p><button class="btn alt" id="dcan">${TX.cancel}</button></div></div>`;
    if (!role && !D.rematch) { const mine = D, box = view.firstChild; let gone = 0; const id = setInterval(() => { if (D !== mine || G || !box.isConnected) return clearInterval(id); if (Duo.hosted(mine.g)) gone = 0; else if (++gone > 12) { clearInterval(id); Duo.leave(); D = null; lobby(view); } }, 500); } // the host closed the room
    view.querySelector('#dcan').onclick = () => { holdWait(); Duo.leave(); D = null; lobby(view); };
    if (D.rematch) { const mine = D, box = view.firstChild; setTimeout(() => { if (D !== mine || G || !box.isConnected) return; box.querySelector('#dcan').click(); Shell.toast(TX.gone); }, 15000); }
  }
  return { lobby, saved, manual, refreshGuide, set tab(v) { seat = v; }, get waiting() { return waiting(); }, leave() { if (!root.hidden) return; holdWait(); if (D) { Duo.leave(); D = null; } }, get D() { return D; }, get G() { return G; }, get f() { return f; } };
})();
