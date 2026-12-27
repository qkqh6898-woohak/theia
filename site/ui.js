// Screens, animation, saving. Rules live in core.js.
{
  const C = Core, $ = s => document.querySelector(s), view = $('#view'), modal = $('#modal'), fight = $('#fight');
  const KEY = 'starlight-knights-v1', VER = '2.13.0';
  let S, tab = 'home', B = null, timer = 0, busy = false, picking = [], prefs = { snd: 1, speed: 1, auto: 1, vAll: .8, vFx: .8, vBgm: .7 };
  const art = (id, evo) => `assets/cards/${id}${evo || NEWART[id] ? 2 : 1}.webp`;
  const fmt = n => n >= 1e5 ? (n / 1e4).toFixed(1) + '만' : n.toLocaleString('ko-KR');
  function load() {
    const read = k => { try { const o = JSON.parse(localStorage.getItem(k)); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; } };
    const obj = o => o && typeof o === 'object' && !Array.isArray(o), int = (v, d, lo = 0, hi = 9e15) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : d;
    prefs = { ...prefs, ...read(KEY + '-p') }; for (const k of ['vAll', 'vFx', 'vBgm']) if (!Number.isFinite(prefs[k])) prefs[k] = .8; if (prefs.snd === 0) prefs.vAll = 0; if (prefs.bgm === 0) prefs.vBgm = 0; prefs.snd = prefs.bgm = prefs.auto = prefs.al = 1; S = read(KEY); if (!S || S.v !== 1) S = C.newSave(Date.now()); // each part is read by itself: one broken value must not lose the rest
    const n = C.newSave(Date.now()); for (const k of ['gold', 'gems', 'souls', 'pulls', 'pity']) S[k] = int(S[k], n[k]); S.cleared = int(S.cleared, 0, 0, C.STAGES.length); S.castle = int(S.castle, 1, 1); S.idleAt = int(S.idleAt, n.idleAt, 0, n.idleAt);
    if (!obj(S.cards)) S.cards = {}; for (const [id, o] of Object.entries(S.cards)) { if (!obj(o)) { delete S.cards[id]; continue; } o.evo = int(o.evo, 0, 0, 1); o.lv = int(o.lv, 1, 1); o.copies = int(o.copies, 0); o.plus = int(o.plus, 0); }
    for (const c of C.ALL_CARDS) if (!S.cards[c.id]) S.cards[c.id] = { lv: 1, evo: 0, copies: 0, plus: 0 }; // every knight is there from the start
    S.team = Array.isArray(S.team) ? [...new Set(S.team)].filter(id => S.cards[id]).slice(0, 5) : [];
    const back = C.retire(S); if (back) { save(); setTimeout(() => toast(`기사 ${back.n}명 은퇴 보상 · 골드 +${fmt(back.gold)} · 보석 +${back.gems}`), 900); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); localStorage.setItem(KEY + '-p', JSON.stringify(prefs)); } catch (e) { } top(); }
  function top() {
    const w = (id, i, n, v) => { const e = $(id); e.innerHTML = `<svg class="icon cur-ic cur-${i}" aria-hidden="true"><use href="#i-cur-${i}"/></svg><b>${fmt(v)}</b>`; e.setAttribute('aria-label', `${n} ${fmt(v)}`); };
    w('#gold', 'gold', '골드', S.gold); w('#gems', 'gem', '보석', S.gems); w('#souls', 'soul', '영혼석', S.souls); FX.gold($('#gold'), S.gold);
    $('[data-v=cards]').classList.toggle('dot', Object.keys(S.cards).some(id => C.canEvolve(S, id)));
    $('[data-v=summon]').classList.toggle('dot', S.gems >= 300);
  }
  let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1900); }

  function card(id, o, opt = {}) {
    const c = C.BY[id], evo = opt.evo ?? (o ? o.evo : 0), owned = !!o || opt.show;
    const crop = opt.crop ?? (opt.cls === 'face' ? [1.7, 4 / 3] : null);
    const framing = crop ? faceCss(id, evo, ...crop) : '';
    return `<${opt.tag || 'button'} class="card r${c.r} ${opt.cls || ''} ${owned ? '' : 'off'}" ${opt.attr || ''} aria-label="${opt.label || c.name}"><span class="im" style="background-image:url(${art(id, evo)});${framing}"></span><span class="el ${c.el}">${ico('t-' + c.el)}</span><span class="rr">${C.RN[c.r]}</span>${opt.cost ? `<span class="cost">${X.U[id].cost}</span>` : ''}${opt.tagText ? `<span class="tag">${opt.tagText}</span>` : ''}<span class="ft">${owned ? c.name : '미보유'}${o && !opt.plain ? `<span><i>Lv ${o.lv}</i><i>${o.evo ? '진화' + (o.plus ? ' +' + o.plus : '') : o.copies ? '중복 ' + o.copies + '장' : ''}</i></span>` : ''}</span></${opt.tag || 'button'}>`;
  }
  // no party: every knight comes out by the shop's odds, in chess and in the adventure
  const X = Chess, TIER = Object.fromEntries(Object.values(X.U).map(u => [u.id, u.r])), owned = () => C.CARDS.filter(c => S.cards[c.id]).length, pct = x => Math.round(x * 100) + '%';
  const oddsTable = () => `<table><thead><tr><th>레벨</th>${[1, 2, 3, 4, 5].map(c => `<th class="o${c}">${c}골드</th>`).join('')}</tr></thead><tbody>${[2, 3, 4, 5, 6, 7, 8, 9, 10].map(l => `<tr><th>${l}</th>${X.ODDS[l].map((q, i) => `<td class="o${i + 1}${q ? '' : ' nil'}">${pct(q)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  const V = {
    home() {
      const lead = owned(), i = C.idle(S, Date.now()), cs = lead && ChessUI.saved();
      view.innerHTML = `<div class="lobby"><video class="live lobby-video" src="assets/bg/lobby.mp4" poster="assets/bg/lobby.webp" autoplay muted loop playsinline preload="auto" aria-hidden="true"></video><h1 class="wordmark" aria-label="테이아">THEIA</h1>
      <div class="tools" role="group" aria-label="바로가기">${[['claim', 'reward', '보상'], ['castle', 'castle', '왕성'], ['pal', 'friends', '친구'], ['gear', 'settings', '설정']].map(([id, k, n]) => `<button id="${id}"><span class="tool-badge" aria-hidden="true"><svg class="icon tool-ic"><use href="#i-ui-${k}"/></svg></span><span class="tool-lbl">${n}</span></button>`).join('')}</div>
      <div class="hero-id"><h2>일식의 검투사</h2><small class="ver">버전 ${VER}</small></div>
      ${cta('goc', cs ? '이어하기' : '게임 시작', cs ? `${cs.round}라운드` : '', 'start')}</div>`;
      const vid = view.querySelector('.lobby-video');
      if (vid) { vid.muted = true; if (FX.reduced) vid.pause(); else vid.play().catch(() => {}); }
      $('#gear').onclick = () => settings();
      $('#claim').classList.toggle('unread', i.h >= 1 || Q.waiting()); $('#claim').onclick = reward;
      $('#castle').onclick = castle; $('#pal').onclick = () => { ChessUI.tab = 'duo'; go('chess'); };
      $('#goc').onclick = () => { Sound.play('start'); ChessUI.tab = 'solo'; go('chess'); if (cs) $('#cgo')?.click(); };
    },
    summon() {
      const L = C.CARDS.filter(c => c.r === 3); let on = L.find(c => c.id === seen) || L.find(c => c.id === 'seraph') || L[0];
      view.innerHTML = `<div class="summon"><video class="live summon-art" autoplay muted loop playsinline preload="auto" aria-hidden="true"></video><div class="summon-body"><div class="banners" role="group" aria-label="SSR 기사">${L.map(c => `<button class="banner" data-k="${c.id}"><span class="bim" style="background-image:url(${art(c.id, 1)});${faceCss(c.id, 1, 1.9, 1.05)}"></span><span><small>${C.ELN[c.el]} 속성</small><b>${c.name}</b></span></button>`).join('')}</div>
      <button class="promo"><span class="promo-tags"><b>SSR</b><b>전체 SSR 6%</b></span><p></p><h3></h3></button><button type="button" class="promo-live" aria-label="기사 상세"></button></div>
      <div class="summon-foot"><div class="pity"><div><span>SSR 확정까지</span><b>${40 - S.pity}회</b></div><progress value="${S.pity}" max="40"></progress><small>SSR 6% · SR 28% · R 66%</small><small class="sure">10회마다 SR 이상 1장 확정</small></div>
      <div class="pulls"><button class="pull-one" id="p1" ${S.gems < 30 ? 'disabled' : ''}><small class="cost">${ico('gem', 'gem')}30</small><strong>1회 소환</strong></button>${cta('p10', '10회 소환', `<span class="cost">${ico('gem', 'gem')}300</span>`, 'pull-ten', S.gems < 300 ? 'disabled' : '')}</div></div></div>`;
      const show = () => {
        seen = on.id;
        const v = view.querySelector('.summon-art'), mp4 = `assets/cards/${on.id}2.mp4`, img = art(on.id, 1);
        if (v) { v.poster = img; v.style.backgroundImage = `url(${img})`; if (v.dataset.src !== mp4) { v.dataset.src = mp4; v.src = mp4; } v.muted = true; if (FX.reduced) v.pause(); else v.play().catch(() => {}); }
        const pl = view.querySelector('.promo-live'); pl.innerHTML = ''; if (Stage.solid(on.id)) Stage.figure(pl, on.id);
        view.querySelectorAll('.banner').forEach(b => b.setAttribute('aria-current', b.dataset.k === on.id));
        const p = view.querySelector('.promo'); p.querySelector('p').textContent = on.t2; p.querySelector('h3').textContent = on.name;
      };
      view.querySelectorAll('.banner').forEach(b => b.onclick = () => { on = C.BY[b.dataset.k]; Sound.play('click'); show(); }); view.querySelector('.promo').onclick = view.querySelector('.promo-live').onclick = () => detail(on.id); show();
      $('#p1').onclick = () => summon(1); $('#p10').onclick = () => summon(10);
    },
    cards() {
      const by = t => C.CARDS.map(c => c.id).filter(id => TIER[id] === t).sort((a, b) => C.power(b, S.cards[b]) - C.power(a, S.cards[a])), T5 = [5, 4, 3, 2, 1], sum = t => by(t).length * X.POOL[t], top = Math.max(...T5.map(sum));
      view.innerHTML = `<div class="roster"><section class="book"><h3>기사 도감 <span><b>${owned()}</b>명</span></h3><div class="tiers">${T5.map(t => `<section class="tier t${t}"><h4><b>${t}골드</b><small>기사 ${by(t).length}명 · 한 기사당 ${X.POOL[t]}장</small></h4><div class="grid">${by(t).map(id => card(id, S.cards[id], { cls: 'face', cost: 1, attr: `data-card="${id}"`, tagText: C.canEvolve(S, id) ? '진화 가능' : '' })).join('')}</div></section>`).join('')}</div></section>
      <section class="pool"><h3>함께 쓰는 카드</h3><ul>${T5.map(t => `<li class="t${t}"><b>${t}골드</b><i class="bar" style="--w:${(sum(t) / top).toFixed(3)}"></i><span>${sum(t)}장</span></li>`).join('')}</ul><p>${AT.pool}</p><details class="odds"><summary>레벨별 등장 확률</summary>${oddsTable()}</details></section></div>`;
    },
    map() {
      const now = Math.min(S.cleared, 14); let ch = C.STAGES[now].bg;
      view.innerHTML = `<div class="quest"><div class="quest-art" aria-hidden="true"></div><div class="chaps" role="group" aria-label="지역">${[1, 2, 3].map(k => `<button data-ch="${k}"><span class="bim" style="background-image:url(assets/bg/bg${k}.webp)"></span><span><small>${k}장</small><b>${CH[k - 1]}</b></span></button>`).join('')}</div><div class="path"></div><div class="qp adventure-actions"><button type="button" id="adventure-cards" aria-haspopup="dialog">${pi('knight')}보유 기사</button><div><span id="qodds"></span><small>${AT.adv}</small></div></div>${cta('go', '도전', ' ', 'start')}</div>`;
      const collection = $('#adventure-cards');
      collection.onclick = () => adventureCollection(collection, ch);
      const show = () => { view.querySelector('.quest-art').style.backgroundImage = `url(assets/bg/bg${ch}.webp)`; view.querySelectorAll('[data-ch]').forEach(b => b.setAttribute('aria-current', +b.dataset.ch === ch)); view.querySelector('.path').innerHTML = C.STAGES.map((s, i) => s.bg !== ch ? '' : `<button class="st ${i === S.cleared ? 'now' : i < S.cleared ? 'won' : ''}" data-st="${i}" ${i > S.cleared ? 'disabled' : ''}><span class="mo"><img src="assets/monsters/m_${s.w.flat().sort((x, y) => (x === 'slime') - (y === 'slime') || C.MON[y].hp - C.MON[x].hp)[0]}.webp" alt=""></span><b>${i + 1}. ${s.n}</b><em>${i < S.cleared ? '클리어' : i === S.cleared ? '도전 가능' : '잠김'}</em></button>`).join(''); view.querySelectorAll('[data-st]').forEach(b => b.onclick = () => start(+b.dataset.st)); };
      view.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { ch = +b.dataset.ch; Sound.play('click'); draw(); });
      const draw = () => { // the big button fights where the map is looking
        show(); const b = $('#go'); let st = -1; C.STAGES.forEach((s, i) => { if (s.bg === ch && i <= now) st = i; });
        $('#qodds').innerHTML = X.ODDS[C.drawLv(Math.max(0, st))].map((q, i) => q ? `<i class="o${i + 1}">${i + 1}골드 <b>${pct(q)}</b></i>` : '').join(''); b.disabled = st < 0; b.querySelector('strong').textContent = st < 0 ? '잠긴 지역' : st === S.cleared ? '도전' : '재도전'; b.querySelector('small').textContent = st < 0 ? '이전 지역을 먼저 클리어하세요' : `${st + 1}스테이지 · ${C.STAGES[st].n}`; b.onclick = () => { if (st >= 0) start(st); };
      }; draw();
    }
  };
  const AT = { pool: '나와 컴퓨터 7명이 같은 카드 더미에서 뽑아요. 누가 사 가면 그만큼 줄고, 팔면 돌아와요.', adv: '전투마다 전체 기사 중 5명이 확률에 따라 나와요. 파티를 편성할 필요는 없어요.', draw: '기사 5명이 모였어요!', lose: '재도전하면 기사를 다시 뽑아요. 레벨을 올린 기사는 더 강하게 나와요.', detail: '체스 상점에서 {c}골드예요. 총 {n}장이 있어요.' };
  let seen = null; const CH = ['구름 위 폐허', '수정 숲', '일식의 왕궁'], TITLE = { summon: '소환', cards: '기사단', chess: '체스', map: '모험' };
  // sign-in, daily and weekly goals. S.q holds the day, the week, what was counted and what was taken.
  const Q = (() => {
    const T = { login: '게임 접속하기', play1: '체스 1판 끝내기', win10: '전투에서 10번 이기기', merge3: '기사 5번 승급하기', item3: '아이템 3개 완성하기', adv1: '모험에서 1번 이기기', play7: '체스 7판 끝내기', top4: '4위 안에 3번 들기', win50: '전투에서 50번 이기기', star3: '3등급 기사 2명 만들기', trait6: '한 전투에서 시너지 6개 동시에 켜기', attend5: '5일 출석하기' };
    // id, what is counted, how many, gold, gems
    const D = [['login', 'login', 1, 200, 10], ['play1', 'play', 1, 300, 15], ['win10', 'win', 10, 300, 10], ['merge3', 'merge', 5, 300, 10], ['item3', 'item', 3, 300, 10], ['adv1', 'adv', 1, 300, 10]];
    const W = [['play7', 'play', 7, 1000, 50], ['top4', 'top4', 3, 1000, 50], ['win50', 'win', 50, 1000, 40], ['star3', 'star3', 2, 1000, 50], ['trait6', 'trait6', 1, 800, 30], ['attend5', 'login', 5, 1000, 50]];
    const ALL = { d: [500, 40], w: [3000, 150] }, DAY = [[300, 20], [500, 20], [700, 30], [900, 30], [1200, 40], [1500, 40], [3000, 150]];
    const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const week = t => { const d = new Date(t); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); };
    const list = k => k === 'd' ? D : W, cnt = k => k === 'd' ? 'D' : 'W', got = k => k === 'd' ? 'dc' : 'wc';
    function now() { // a new day or week starts its counts again; a clock set back changes nothing
      const o = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, q = S.q = o(S.q), t = Date.now(), d = iso(new Date(t)), w = week(t);
      for (const k of ['D', 'W', 'dc', 'wc']) { q[k] = o(q[k]); for (const i in q[k]) if (!Number.isFinite(q[k][i])) delete q[k][i]; } q.day = Number.isFinite(q.day) ? Math.max(0, Math.floor(q.day)) : 0; for (const k of ['d', 'w', 'last']) if (!/^\d{4}-\d\d-\d\d$/.test(q[k])) q[k] = '';
      if (w > q.w) { q.w = w; q.W = {}; q.wc = {}; } if (d > q.d) { q.d = d; q.D = { login: 1 }; q.dc = {}; q.W.login = (q.W.login || 0) + 1; }
      return q;
    }
    const full = (k, [, by, n]) => (now()[cnt(k)][by] || 0) >= n, can = (k, m) => full(k, m) && !now()[got(k)][m[0]];
    const allOf = k => list(k).every(m => now()[got(k)][m[0]]), canAll = k => allOf(k) && !now()[got(k)].all, canDay = () => now().last < now().d;
    const has = k => k === 'a' ? canDay() : k === 'i' ? C.idle(S, Date.now()).h >= 1 : canAll(k) || list(k).some(m => can(k, m));
    const add = ([g, j]) => { S.gold += g; S.gems += j; return [g, j]; };
    function take(k, id) { const q = now(); if (k === 'a') { if (!canDay()) return null; const r = add(DAY[q.day % 7]); q.day++; q.last = q.d; return r; }
      if (id === 'all') { if (!canAll(k)) return null; q[got(k)].all = 1; return add(ALL[k]); } const m = list(k).find(x => x[0] === id); if (!m || !can(k, m)) return null; q[got(k)][id] = 1; return add(m.slice(3)); }
    return { T, DAY, ALL, list, now, has, take, can, canAll, canDay, done: (k, id) => !!now()[got(k)][id], count: (k, m) => Math.min(m[2], now()[cnt(k)][m[1]] || 0), waiting: () => ['a', 'd', 'w'].some(has),
      left: k => { const d = new Date(), e = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (k === 'd' ? 1 : 7 - (d.getDay() + 6) % 7)); return k === 'd' ? `${Math.max(1, Math.ceil((e - d) / 36e5))}시간 뒤 초기화` : `${Math.max(1, Math.ceil((e - d) / 864e5))}일 뒤 초기화`; },
      add(what) { const q = now(), L = [['d', D], ['w', W]].flatMap(([k, l]) => l.filter(m => m[1] === what && !full(k, m)).map(m => [k, m])); q.D[what] = (q.D[what] || 0) + 1; q.W[what] = (q.W[what] || 0) + 1; save(); const n = L.find(([k, m]) => full(k, m)); if (n) setTimeout(() => toast(`목표 달성 · ${T[n[1][0]]}`), 2100); } };
  })();
  const pay = ([g, j]) => `<span class="pay">${g ? `<i>${ico('coin', 'coin')}${fmt(g)}</i>` : ''}${j ? `<i>${ico('gem', 'gem')}${fmt(j)}</i>` : ''}</span>`;
  let rtab = 'a';
  function reward(keep) {
    if (keep !== 1) rtab = ['a', 'd', 'w'].find(Q.has) || 'a'; Q.now(); modal.hidden = false; const i = C.idle(S, Date.now()), k = rtab;
    const btn = (id, can, got) => `<button type="button" class="rw-get" data-get="${id}" ${can ? '' : 'disabled'}>${got ? '받음' : '받기'}</button>`;
    const row = (id, name, n, m, r) => `<li class="${Q.done(k, id) ? 'got' : n >= m ? 'can' : ''}"><div><b>${name}</b><progress value="${n}" max="${m}"></progress><small>${n} / ${m}</small></div>${pay(r)}${btn(id, n >= m && !Q.done(k, id), Q.done(k, id))}</li>`;
    const q = Q.now(), base = Q.canDay() ? q.day - q.day % 7 : q.day - 1 - (q.day - 1) % 7, body = k === 'a'
      ? `<ol class="rw-days">${Q.DAY.map((r, n) => { const at = base + n, got = at < q.day, can = at === q.day && Q.canDay(); return `<li class="${got ? 'got' : can ? 'can' : ''}"><b>${n + 1}일차</b>${pay(r)}<em>${got ? '받음' : can ? '오늘' : ''}</em></li>`; }).join('')}</ol><div class="rw-foot"><p>하루를 건너뛰어도 출석이 이어져요.</p>${btn('day', Q.canDay(), !Q.canDay())}</div>`
      : `<ul class="rw-list">${Q.list(k).map(m => row(m[0], Q.T[m[0]], Q.count(k, m), m[2], [m[3], m[4]])).join('')}${row('all', k === 'd' ? '일일 목표 모두 완료' : '주간 목표 모두 완료', Q.list(k).filter(m => Q.done(k, m[0])).length, 6, Q.ALL[k])}</ul><div class="rw-foot"><p>${Q.left(k)}</p><button type="button" class="rw-get" data-get="*" ${Q.has(k) ? '' : 'disabled'}>모두 받기</button></div>`;
    modal.innerHTML = `<div class="sheet rw"><header><h2>보상</h2><nav role="tablist">${[['a', '출석'], ['d', '일일'], ['w', '주간']].map(([t, n]) => `<button type="button" role="tab" data-rt="${t}" aria-selected="${t === k}" class="${Q.has(t) ? 'unread' : ''}">${n}</button>`).join('')}</nav><button type="button" class="rw-x" aria-label="닫기">×</button></header><div class="rw-body">${body}</div><div class="rw-idle"><span>방치 보상</span>${i.gold ? pay([i.gold, i.gems]) : '<small>아직 쌓인 보상이 없어요.</small>'}<button type="button" class="rw-get" data-get="idle" ${i.gold ? '' : 'disabled'}>받기</button></div></div>`;
    const sum = L => { L = L.filter(Boolean); if (!L.length) return; Sound.play('claim'); toast(`골드 +${fmt(L.reduce((a, r) => a + r[0], 0))} · 보석 +${fmt(L.reduce((a, r) => a + r[1], 0))}`); save(); reward(1); };
    modal.querySelector('.rw-x').onclick = () => { close(); go('home'); }; modal.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => { rtab = b.dataset.rt; Sound.play('click'); reward(1); });
    modal.querySelectorAll('[data-get]').forEach(b => b.onclick = () => { const id = b.dataset.get; if (id === 'idle') { idleGet(); return reward(1); } sum(id === 'day' ? [Q.take('a')] : id === '*' ? [...Q.list(k).map(m => Q.take(k, m[0])), Q.take(k, 'all')] : [Q.take(k, id)]); });
  }
  function idleGet() { const r = C.idle(S, Date.now()); if (r.gold < 1) return toast('아직 쌓인 보상이 없어요.'); S.gold += r.gold; S.gems += r.gems; S.idleAt = Date.now(); Sound.play('claim'); toast(`방치 보상 · 골드 +${fmt(r.gold)}${r.gems ? ` · 보석 +${r.gems}` : ''}`); save(); }
  function castle() {
    const cc = C.castleCost(S.castle), i = C.idle(S, Date.now()); modal.hidden = false; Sound.music('castle');
    modal.innerHTML = `<div class="sheet"><h2>왕성 ${S.castle}단계</h2><p>시간당 골드 <b>${fmt(C.idleRate(S))}</b><br>쌓인 보상 <b id="idle">${idleText(i)}</b></p><div class="acts"><button class="btn alt" id="cno">닫기</button>${cta('cup', '왕성 확장', `<span class="cost">${ico('coin', 'coin')}${fmt(cc)}</span>`, '', S.gold < cc ? 'disabled' : '')}</div></div>`;
    $('#cno').onclick = close; $('#cup').onclick = () => { if (S.gold < cc) return; const r = C.idle(S, Date.now()); S.gold += r.gold - cc; S.gems += r.gems; S.idleAt = Date.now(); S.castle++; Sound.play('up2'); toast('왕성을 확장했어요. 골드가 더 빨리 쌓여요.'); save(); castle(); };
  }
  // one window for sound, speed and help; opened from the first screen, chess and the adventure
  function settings(from) {
    modal.hidden = false; const say = v => Math.round(v * 100), spd = () => from ? prefs.cs || 1 : B ? prefs.speed : prefs.cs || 1;
    const guide = window.Guide;
    modal.innerHTML = `<div class="sheet set" role="dialog" aria-modal="true" aria-label="설정"><header><h2>설정</h2><button type="button" class="rw-x" aria-label="닫기">×</button></header>${[['vAll', '전체 소리'], ['vFx', '효과음'], ['vBgm', '배경음']].map(([k, n]) => `<div class="set-row"><label for="${k}">${n}</label><input type="range" id="${k}" min="0" max="100" step="5" value="${say(prefs[k])}" style="--v:${say(prefs[k])}%"><output>${say(prefs[k])}</output></div>`).join('')}<div class="set-audio-state"><span id="saudio"></span><button type="button" id="stest">소리 확인</button></div><div class="set-row speed"><span>전투 속도</span><div class="seg">${[1, 2, 3].map(n => `<button type="button" data-n="${n}" aria-pressed="${spd() === n}">${n}배속</button>`).join('')}</div></div>
      ${guide ? `<div class="set-row guide-setting"><span id="sguide-label">플레이 도우미</span><div class="seg" role="group" aria-labelledby="sguide-label">
        <button type="button" data-guide="off" aria-pressed="${!guide.enabled}">끔</button>
        <button type="button" data-guide="on" aria-pressed="${guide.enabled}">켬</button>
      </div></div>` : ''}
      <div class="set-foot"><button type="button" class="btn alt" id="shelp">도움말</button><button type="button" class="btn" id="sok">닫기</button></div></div>`;
    const audioText = () => {
      const el = $('#saudio'); if (!el) return;
      const st = Sound.status ? Sound.status() : { state: 'locked', playing: false, vAll: prefs.vAll, vBgm: prefs.vBgm };
      if (st.vAll <= 0 || st.vBgm <= 0) { el.textContent = '배경음: 음소거 (음량 0%)'; el.dataset.on = '0'; }
      else if (st.state !== 'running') { el.textContent = '배경음: 화면 터치 시 재생'; el.dataset.on = '0'; }
      else if (st.playing) { el.textContent = '배경음: 재생 중'; el.dataset.on = '1'; }
      else { el.textContent = '배경음: 준비 중'; el.dataset.on = '0'; }
    };
    audioText();
    ChessUI.refreshGuide?.();
    const end = () => { modal.hidden = true; modal.innerHTML = ''; save(); ChessUI.refreshGuide?.(); };
    modal.querySelectorAll('input').forEach(e => { e.oninput = () => { prefs[e.id] = e.value / 100; e.style.setProperty('--v', e.value + '%'); e.nextElementSibling.textContent = e.value; Sound.init(); Sound.resume?.(); audioText(); }; e.onchange = () => { save(); Sound.resume?.(); if (e.id !== 'vBgm') Sound.play('click'); setTimeout(audioText, 120); }; });
    $('#stest').onclick = () => { Sound.resume?.(); Sound.play('claim'); setTimeout(audioText, 150); };
    modal.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { if (from && from()) return toast(from()); prefs.cs = prefs.speed = +b.dataset.n; save(); Sound.play('click'); modal.querySelectorAll('[data-n]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    const guideButtons = modal.querySelectorAll('[data-guide]');
    guideButtons.forEach(button => button.onclick = () => {
      guide.setEnabled(button.dataset.guide === 'on');
      guideButtons.forEach(option => option.setAttribute('aria-pressed', option === button));
      Sound.play('click');
    });
    modal.querySelector('.rw-x').onclick = $('#sok').onclick = () => { Sound.play('click'); end(); }; $('#shelp').onclick = () => { Sound.play('click'); ChessUI.manual(end); };
  }
  V.chess = () => ChessUI.lobby(view);
  window.Shell = { get S() { return S; }, get prefs() { return prefs; }, save, toast, go: v => go(v), quest: w => Q.add(w), settings };
  const idleText = i => `골드 ${fmt(i.gold)} · 보석 ${i.gems}${i.h >= C.IDLE_MAX ? ' (가득 참)' : ''}`;
  let first = true; const tune = v => { if (v === 'chess') return; Sound.music(v === 'home' ? first ? 'lobby' : 'home' : v); if (v !== 'home') first = false; }; // every screen has its own songs; chess picks its own
  function go(v) { if (tab === 'chess' && v !== 'chess') ChessUI.leave(); tab = v; $('#app').dataset.tab = v; $('#ttl').textContent = TITLE[v] || ''; document.querySelectorAll('#nav button').forEach(b => b.toggleAttribute('aria-current', b.dataset.v === v)); view.scrollTop = 0; tune(v); V[v](); if (v !== 'home') FX.lift(view); view.querySelectorAll('[data-card]').forEach(b => b.onclick = () => detail(b.dataset.card)); top(); }

  const wait = ms => new Promise(r => setTimeout(r, ms));
  function close() { modal.hidden = true; modal.innerHTML = ''; go(tab); }

  function adventureCollection(trigger, region) {
    const roster = C.ALL_CARDS.filter(c => S.cards[c.id]);
    let scrollTop = 0, selected = '';
    function dismiss() {
      modal.onkeydown = null;
      modal.removeAttribute('role');
      modal.removeAttribute('aria-modal');
      modal.removeAttribute('aria-label');
      modal.hidden = true;
      modal.innerHTML = '';
      shade(false);
      trigger.focus();
    }
    function show() {
      modal.setAttribute('aria-label', '보유 기사');
      const sections = [3, 2, 1].map(rank => {
        const group = roster.filter(c => c.r === rank);
        if (!group.length) return '';
        const cards = group.map(c => {
          const data = S.cards[c.id];
          return card(c.id, data, {
            cls: 'face adventure-knight', attr: `type="button" data-adventure-card="${c.id}"`,
            label: `${c.name}, ${C.RN[rank]}, 레벨 ${data.lv}`,
          });
        }).join('');
        return `<section class="adventure-rarity"><h3>${C.RN[rank]}</h3><div class="adventure-grid">${cards}</div></section>`;
      }).join('');
      modal.innerHTML = `<section class="adventure-collection" data-region="${region}"><header><h2>보유 기사 <small>${roster.length}명</small></h2><button type="button" class="adventure-collection-close" aria-label="닫기">${ico('back')}</button></header><div class="adventure-cards-list">${sections}</div></section>`;
      const list = modal.querySelector('.adventure-cards-list'), exit = modal.querySelector('.adventure-collection-close');
      list.scrollTop = scrollTop;
      exit.onclick = dismiss;
      for (const button of list.querySelectorAll('[data-adventure-card]')) {
        button.onclick = () => {
          selected = button.dataset.adventureCard;
          scrollTop = list.scrollTop;
          modal.setAttribute('aria-label', `${C.BY[selected].name} 상세`);
          detail(selected, show);
        };
      }
      (list.querySelector(`[data-adventure-card="${selected}"]`) || exit).focus({ preventScroll: true });
    }
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.onkeydown = e => {
      if (e.key === 'Escape') {
        const artwork = modal.querySelector(':scope > .full');
        const back = modal.querySelector('#x');
        if (artwork) artwork.remove();
        else if (back) back.click();
        else if (modal.querySelector('.adventure-collection')) dismiss();
        e.preventDefault();
      }
      if (e.key === 'Tab') {
        const buttons = [...modal.querySelectorAll('button:not(:disabled)')];
        const next = e.shiftKey ? buttons.at(-1) : buttons[0];
        const edge = e.shiftKey ? buttons[0] : buttons.at(-1);
        if (!edge || document.activeElement === edge || !modal.contains(document.activeElement)) {
          next?.focus();
          e.preventDefault();
        }
      }
    };
    shade(true);
    modal.hidden = false;
    show();
  }

  async function summon(n) {
    if (busy) return; const out = C.pull(S, n, Math.random); if (!out) { Sound.play('error'); return toast('보석이 부족해요.'); } busy = true; save();
    const best = Math.max(...out.map(o => o.r)); modal.hidden = false;
    const tap = ms => new Promise(r => { const t = setTimeout(end, ms); function end() { clearTimeout(t); modal.onclick = null; r(); } modal.onclick = end; });
    const flip = (o, cls, i, tagText, extra = '') => `<div class="c3 ${cls} r${o.r}" style="--i:${i}"><div class="c3i">${card(o.id, null, { show: 1, plain: 1, cls: extra, tag: 'div', tagText })}<span class="bk"></span></div></div>`;
    modal.innerHTML = `<div class="s3 b${best}" style="--n:${n}"><div class="flo"><i></i><i></i><i></i></div><div class="pil"></div><div class="orb">${out.map((o, i) => `<span class="ob" style="--i:${i}"><span class="bk"></span><span class="bk in"></span></span>`).join('')}</div><p class="dim">터치로 건너뛰기</p></div>`;
    Sound.music('reveal'); Sound.play(best === 3 ? 'up3' : 'up2'); await tap(2500);
    const NEW = { new: '신규', copy: '', plus: '강화 +1', gold: '골드 +200' };
    for (const o of out.filter(o => o.r === 3)) {
      if (Stage.solid(o.id)) { modal.innerHTML = `<div class="s3 b3 in3"><div class="flo"><i></i><i></i><i></i></div><h2>${C.BY[o.id].name}</h2><p class="dim">좌우로 밀어 회전 · 터치로 계속</p></div>`; Stage.figure(modal.firstChild, o.id, 1); Sound.play('item'); await tap(8000); }
      modal.innerHTML = `<div class="rays"></div><div class="reveal" style="position:relative;text-align:center"><h2 style="color:var(--gold);font-size:30px;margin-bottom:12px">SSR 등장!</h2><div class="big">${flip(o, 'fly', 0)}</div><p class="dim">터치로 계속</p></div>`;
      Sound.play('up3'); await tap(5200);
    }
    const added = out.filter(o => o.got === 'new'), title = !added.length ? '소환 결과' : n === 1 ? `${C.BY[added[0].id].name} · 체스 지휘관으로 쓸 수 있어요` : '새 기사는 체스 지휘관으로 쓸 수 있어요';
    modal.innerHTML = `<div class="rays"></div><div class="reveal" style="position:relative"><h2 style="text-align:center;margin-bottom:14px">${title}</h2><div class="grid ${n > 1 ? 'ten' : ''}" >${out.map((o, i) => flip(o, 'turn', i, NEW[o.got], n > 1 ? 'face' : '')).join('')}</div>${added.length ? `<div class="acts"><button type="button" class="btn alt" id="ok">확인</button>${cta('toChess', '체스로')}</div>` : cta('ok', '확인')}</div>`;
    $('#ok').onclick = close; if ($('#toChess')) $('#toChess').onclick = () => { modal.hidden = true; modal.innerHTML = ''; ChessUI.tab = 'solo'; go('chess'); }; busy = false;
  }

  // the revealed card leans toward the finger
  modal.addEventListener('pointermove', e => { const c = modal.querySelector('.fly'); if (!c) return; if (FX.reduced) return; const r = View.box(c), [mx, my] = View.at(e), k = v => Math.max(-1, Math.min(1, v)); c.style.setProperty('--ry', k((mx - r.left) / r.width * 2 - 1) * 22 + 'deg'); c.style.setProperty('--rx', k((my - r.top) / r.height * 2 - 1) * -16 + 'deg'); });

  function detail(id, backToCollection) {
    const c = C.BY[id], o = S.cards[id]; let show = o ? o.evo : 0; modal.hidden = false;
    const draw = (focus = '#x') => {
      const q = C.stats(id, o || { lv: 1 }), can = C.canEvolve(S, id), mx = o && o.lv >= C.maxLv(o), need = o ? C.soulNeed(o) : 0;
      modal.innerHTML = `<button class="x" id="x" aria-label="${backToCollection ? '보유 기사로 돌아가기' : '닫기'}">${backToCollection ? ico('back') : 'X'}</button><div class="big${backToCollection ? ' adventure-preview r' + c.r : ''}">${Stage.solid(id) ? `<div class="live3" style="--art:url(${art(id, show)})"></div>` : card(id, o, { evo: show, show: 1, attr: 'id="zoom"' })}</div>
      <div class="info"><div class="row"><div><h2>${show ? c.t2 : c.t1} ${c.name}</h2>${backToCollection ? `<p class="adventure-card-meta r${c.r}"><b>${C.RN[c.r]}</b> · Lv ${o.lv}</p>` : ''}<div class="dim">${C.ELN[c.el]} 속성 · 공격력 ${fmt(q.atk)} · 체력 ${fmt(q.hp)}</div></div></div>
      <p style="margin:8px 0"><b style="color:var(--gold)">${c.sk}</b> ${c.d}</p><p class="dim">${X.U[id] ? AT.detail.replace('{c}', X.U[id].cost).replace('{n}', X.POOL[TIER[id]]) : '모험 전용 기사예요. 레벨을 올리면 모험 전투에서 더 강하게 등장해요.'}</p>
      ${!o ? '<p class="dim">아직 없는 기사예요. 소환으로 얻을 수 있어요.</p>' : `<div class="row"><button class="btn alt" id="lv" ${mx || S.gold < C.lvCost(o.lv) ? 'disabled' : ''}>${mx ? '최대 레벨' : '레벨업'}<small>${mx ? (o.evo ? 'Lv 40' : '진화 시 최대 레벨 증가') : '골드 ' + fmt(C.lvCost(o.lv))}</small></button><button class="btn alt" id="lv5" ${mx || S.gold < C.lvCost(o.lv) ? 'disabled' : ''}>일괄 레벨업<small>보유 골드로 최대 +5레벨</small></button></div>
      <div class="row mt">${o.evo ? `<button class="btn alt" id="swap">${show ? '진화 전 보기' : '진화 후 보기'}</button>` : `<button class="btn" id="evo" ${can ? '' : 'disabled'}>진화<small>${o.lv < C.EVO_LV ? `Lv${C.EVO_LV} · ` : ''}골드 ${C.EVO_GOLD}${need ? ` · 영혼석 ${S.souls}/${need}` : ' · 동일 카드×2'}</small></button>`}</div>`}</div>`;
      $('#x').onclick = backToCollection || close;
      if (backToCollection) (modal.querySelector(`${focus}:not(:disabled)`) || $('#x')).focus({ preventScroll: true });
      { const l = modal.querySelector('.live3'); if (l) Stage.figure(l, id); }
      if ($('#zoom')) $('#zoom').onclick = () => { const f = document.createElement('div'); f.className = 'full'; f.style.cssText = `position:absolute;inset:0;z-index:8;background-color:#0b0820;background-image:url(${art(id, show)})`; f.onclick = () => f.remove(); modal.append(f); };
      if (!o) return;
      const up = n => { if (C.levelUp(S, id, n)) { Sound.play('xp'); save(); draw(n === 1 ? '#lv' : '#lv5'); } }; $('#lv').onclick = () => up(1); $('#lv5').onclick = () => up(5);
      if ($('#swap')) $('#swap').onclick = () => { show = show ? 0 : 1; draw('#swap'); };
      if ($('#evo')) $('#evo').onclick = evolve;
    };
    async function evolve() {
      if (busy || !C.evolve(S, id)) return; busy = true; save(); Sound.play('up3');
      modal.innerHTML = `<div class="rays"></div><div class="reveal" style="position:relative;text-align:center"><div class="big" id="ev">${card(id, null, { show: 1, evo: 0, plain: 1, tag: 'div' })}</div><h2 id="et" style="margin-top:16px;min-height:72px">${c.name}<br>“별빛이여, 내게 힘을!”</h2></div>`;
      await wait(850); $('#ev').innerHTML = card(id, null, { show: 1, evo: 1, plain: 1, tag: 'div', cls: 'pop' }); await wait(700); $('#et').innerHTML = `진화 완료!<br><span style="color:var(--gold)">${c.t2}</span>`;
      await new Promise(r => { modal.onclick = r; setTimeout(r, 4000); }); modal.onclick = null; busy = false; show = 1; draw();
    }
    draw(); FX.detail();
  }

  // ---- battle ----
  let clock = 0, acc = 0, hold = 0, els = new Map();
  function start(st) {
    if (B) return; modal.hidden = true; const D = C.draw(S, st, TIER, X.ODDS, Math.random); B = new C.Battle(D, st, Math.random); toast(AT.draw); B.auto = true; fight.hidden = false; shade(true); fight.style.backgroundImage = `url(assets/bg/bg${B.stage.bg}.webp)`;
    fight.innerHTML = `
      <div class="hud">
        <button class="chip" id="quit">${ico('back')}나가기</button>
        <b>${st + 1}. ${B.stage.n}</b>
        <button class="chip gearb" id="aset" aria-label="설정">${pi('gear')}</button>
      </div>
      <div class="foes"></div>
      <div class="units">${B.A.map(u => `
        <button type="button" class="unit" data-u="${u.i}" aria-label="${u.c.name}">
          ${card(u.id, D.cards[u.id], {
            cls: 'face', tag: 'span', plain: 1, crop: [1.2, 17 / 25, .38],
          })}
          <span class="bar"><i></i></span><span class="bar g"><i></i></span>
        </button>`).join('')}
      </div>`;
    els = new Map(); fight.querySelectorAll('.unit').forEach((e, i) => { els.set(B.A[i], e); e.onclick = () => { if (hold <= 0 && B && B.skill(B.A[i])) flush(); }; });
    $('#aset').onclick = () => settings(); $('#quit').onclick = () => { stop(); go('map'); };
    acc = 0; hold = 0; flush(); clock = performance.now(); timer = requestAnimationFrame(loop);
  }
  const shade = on => document.querySelectorAll('#top,#view,#nav').forEach(e => { e.inert = on; });
  function stop() { shade(false); cancelAnimationFrame(timer); B = null; fight.hidden = true; fight.innerHTML = ''; }
  function loop(t) {
    if (!B) return; if (!modal.hidden) { clock = t; timer = requestAnimationFrame(loop); return; } const dt = Math.min(.25, Math.max(0, (t - clock) / 1000)); clock = t;
    if (hold > 0) hold -= dt * (prefs.speed > 1 ? 1.6 : 1); else { acc += dt * prefs.speed; while (acc >= .05 && B && !B.over && hold <= 0) { acc -= .05; B.step(.05); flush(); } }
    if (B) { paint(); if (B.over && hold <= 0) return result(); timer = requestAnimationFrame(loop); }
  }
  function paint() {
    const canCast = !B.auto && hold <= 0 && B.B.some(u => u.hp > 0);
  
    for (const [u, e] of els) {
      const b = e.querySelectorAll('.bar i');
      b[0].style.transform = 'scaleX(' + u.hp / u.max + ')';
      b[1].style.transform = 'scaleX(' + u.g / 100 + ')';
      e.classList.toggle('dead', u.hp <= 0);
      e.classList.toggle('stun', u.stun > 0);
      if (u.side) continue;
  
      const ready = canCast && B.ready(u);
      if (e.classList.contains('rdy') !== ready) {
        e.classList.toggle('rdy', ready);
        e.setAttribute('aria-label', ready ? `${u.c.name}, 스킬 사용 가능` : u.c.name);
      }
      e.classList.toggle('sh', u.sh > 0);
    }
  }
  function at(e) { const a = View.box(e), f = View.box(fight); return [a.left - f.left + a.width / 2, a.top - f.top + a.height * .4]; }
  function add(cls, x, y, txt, style = '') { const n = document.createElement('div'); n.className = cls; n.style.cssText = `left:${x}px;top:${y}px;${style}`; if (txt) n.textContent = txt; fight.append(n); setTimeout(() => n.remove(), 900); }
  const kick = FX.unit;
  function flush() {
    const L = B.ev.splice(0);
    for (const v of L) {
      if (v.t === 'wave') { Sound.music(B.B.some(u => u.boss) ? 'boss' : 'monster');
        for (const u of [...els.keys()]) if (u.side) els.delete(u);
        const box = fight.querySelector('.foes'); box.innerHTML = B.B.map(u => `<div class="foe ${u.boss ? 'boss' : ''}"><img src="assets/monsters/m_${u.id}.webp" alt=""><div class="nm"><span class="adv-element" role="img" aria-label="${C.ELN[u.el]} 속성">${ico('t-' + u.el)}</span><span>${u.c.n}</span></div><div class="bar"><i></i></div><div class="bar g"><i></i></div></div>`).join('');
        [...box.children].forEach((e, i) => els.set(B.B[i], e)); const w = document.createElement('div'); w.className = 'wv'; w.textContent = B.B[0].boss ? '보스전!' : `${v.n + 1}웨이브`; fight.append(w); setTimeout(() => w.remove(), 1300); hold = .8;
      }
      if (v.t === 'hit') {
        const e = els.get(v.b), a = els.get(v.a); if (!e) continue; const [x, y] = at(e), jx = (Math.random() - .5) * 46;
        add('num ' + (v.b.side ? (v.crit || v.m > 1 ? 'c' : v.m < 1 ? 'w' : '') : 'e'), x + jx, y + (Math.random() - .5) * 34, fmt(v.d)); kick(e, 'shk'); if (a && !v.sk) kick(a, 'atk');
         Sound.play(v.crit ? 'crit' : 'hit');
      }
      if (v.t === 'heal' && v.d) { const e = els.get(v.b), [x, y] = at(e); add('num h', x, y, '+' + fmt(v.d)); Sound.play('heal'); }
      if (v.t === 'skill') { const u = v.u; Sound.play('skill', { el: u.el }); if (!u.side) { const c = document.createElement('div'); c.className = 'cut'; c.innerHTML = `<div style="background-image:url(${art(u.id, u.evo)});${faceCss(u.id, u.evo, 1.15, .62)}"></div><p><small>${u.c.name}</small>${u.c.sk}</p>`; fight.querySelectorAll('.cut').forEach(n => n.remove()); fight.append(c); setTimeout(() => c.remove(), 950); hold = Math.max(hold, .72); } else { kick(els.get(u), 'shk'); toast(`${u.c.n} 전체기!`); } }
      if (v.t === 'die') Sound.play('die');
      if (v.t === 'end') hold = 1;
    }
    paint();
  }
  function result() {
    const win = B.over === 'win', st = B.st, r = C.reward(S, st, win);
    if (win) Q.add('adv'); save();
    Sound.music('none');
    Sound.play(win ? 'win' : 'lose'); { const b = B; setTimeout(() => { if (B === b && b && b.over && tab === 'map') Sound.music(win ? 'champion' : 'result'); }, 1400); }
  
    const next = win && st + 1 < C.STAGES.length;
    const hero = win ? B.A.find(u => u.hp > 0) ?? B.A[0] : null;
    const finalClear = win && st === C.STAGES.length - 1 && r.first;
    const title = finalClear ? '왕국을 지켜 냈어요!' : win ? '승리' : '패배';
    const rewards = [
      ['coin', '골드', r.gold],
      ['gem', '보석', r.gems],
      ['orb', '영혼석', r.souls],
    ].filter(([, , n]) => n > 0).map(([icon, name, n]) =>
      `<li><span role="img" aria-label="${name}">${ico(icon, 'adv-' + icon)}</span><b>+${fmt(n)}</b></li>`
    ).join('');
  
    const d = document.createElement('section');
    d.className = `res adv-result${hero ? ' adv-has-hero' : ''}${win ? '' : ' adv-loss'}`;
    d.setAttribute('aria-labelledby', 'adv-result-title');
    d.innerHTML = `
      <div class="adv-copy">
        <header>
          <p class="adv-stage">${st + 1}. ${B.stage.n}</p>
          <h2 id="adv-result-title">${title}</h2>
        </header>
        <ul class="adv-rewards" aria-label="획득 보상">${rewards}</ul>
        ${r.first ? '<p class="adv-first">최초 클리어 보상 포함</p>' : ''}
        ${win ? '' : `<p class="adv-tip">${AT.lose}</p>`}
        <div class="adv-actions">
          <button type="button" class="btn alt" id="r1">재도전</button>
          ${cta('r2', win ? (next ? '다음 스테이지' : '왕국으로') : '기사 육성')}
          <button type="button" class="btn alt" id="r3">${win ? '기사 육성' : '왕국으로'}</button>
        </div>
      </div>
      ${hero ? `<figure class="adv-hero" style="background-image:url(${art(hero.id, hero.evo)});${faceCss(hero.id, hero.evo, 1.2, 1.02, .35)}">
        <figcaption><small>대표 기사</small><strong>${hero.c.name}</strong></figcaption>
      </figure>` : ''}`;
  
    fight.querySelectorAll('.hud, .units').forEach(node => { node.inert = true; });
    fight.append(d);
    $('#r1').onclick = () => { stop(); start(st); };
    $('#r2').onclick = () => {
      stop();
      if (!win) go('cards');
      else if (next) start(st + 1);
      else go('home');
    };
    $('#r3').onclick = () => { stop(); go(win ? 'cards' : 'home'); };
    $('#r2').focus({ preventScroll: true });
  }

  $('#nav').onclick = e => { const v = e.target.closest('[data-v]')?.dataset.v; if (v) { Sound.play('click'); go(v); } };
  $('#bk').innerHTML = ico('back'); $('#bk').onclick = () => { Sound.play('click'); if (tab === 'chess') ChessUI.leave(); go('home'); };
  setInterval(() => { const e = $('#idle'); if (e && !B) { const i = C.idle(S, Date.now()); e.textContent = idleText(i); } }, 5000);
  load(); Sound.init(() => prefs); go('home'); top(); if (window.Net && (Net.invited || ChessUI.waiting)) { ChessUI.tab = 'duo'; go('chess'); } // came in through a friend's link
}
