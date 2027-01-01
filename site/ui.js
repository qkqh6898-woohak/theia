// Screens, animation, saving. Rules live in core.js.
{
  const C = Core, A = AdvExtra, $ = s => document.querySelector(s), view = $('#view'), modal = $('#modal'), fight = $('#fight');
  const KEY = 'starlight-knights-v1', VER = '2.21.0';
  let S, tab = 'home', B = null, timer = 0, busy = false, picking = [], prefs = { snd: 1, speed: 1, auto: 1, advAuto: 0, vAll: .8, vFx: .8, vBgm: .7 };
  const art = (id, evo) => `assets/cards/${id}${evo || NEWART[id] ? 2 : 1}.webp`;
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const mediaUrl = value => typeof value === 'string' && /^(?:assets\/[a-z0-9_./-]+|blob:[^\s"'<>]+)$/i.test(value) && !value.includes('..') ? value : '';
  function mediaMarkup(source, type, opts = {}) {
    const url = mediaUrl(source);
    if (!url) return '';
    const src = escapeHtml(url);
    const video = String(type || '').startsWith('video/') || /\.(webm|mp4)$/i.test(url);
    if (video && (!opts.animate || FX.reduced)) {
      return mediaMarkup(opts.poster, '', { lazy: opts.lazy });
    }
    if (video) return `<video class="adv-media" src="${src}" ${opts.poster && mediaUrl(opts.poster) ? `poster="${escapeHtml(mediaUrl(opts.poster))}"` : ''} aria-hidden="true" muted autoplay ${opts.once ? '' : 'loop'} playsinline preload="metadata"></video>`;
    return `<img class="adv-media" src="${src}" alt="" draggable="false" ${opts.lazy ? 'loading="lazy" decoding="async"' : ''}>`;
  }
  function cardMedia(c, animate, lazy) {
    const moving = animate && !FX.reduced && mediaUrl(c.motion);
    return mediaMarkup(moving || c.art, moving ? c.motionType : c.mediaType, { animate, lazy, poster: moving ? c.art : '' });
  }
  // The big views (detail stage, zoom, skill cut-in, result). The bundled idle loops are 144 px wide, far too soft there, so a
  // bundled card shows its large still, or the 384 px one when it has none. A forged card keeps its own picture or motion.
  // A moving card (2.20.0, "loop" in card-assets.js) plays its loop there over the large still; the still alone is shown with
  // reduced motion, in the short skill cut-in (still = true) and when the video does not arrive (the poster stays).
  // "focus" is the height the wide views look at (0 top to 100 bottom) when the face is not near the top of the picture.
  // A landscape picture is cut to the card's shape everywhere but in the full-screen view (whole = true), which shows all
  // of it ("wide" and "wideLoop").
  function bigMedia(c, still, whole) {
    const all = whole && mediaUrl(c.wide), large = all || mediaUrl(c.hd), loop = !still && !FX.reduced && mediaUrl(all ? c.wideLoop : c.loop);
    const look = Number.isFinite(c.focus) ? ` style="--fy:${Math.min(100, Math.max(0, c.focus))}%"` : '';
    if (loop) return `<video class="adv-media" src="${escapeHtml(loop)}" poster="${escapeHtml(large || mediaUrl(c.art))}"${look} aria-hidden="true" muted autoplay loop playsinline disablepictureinpicture disableremoteplayback preload="auto"></video>`;
    if (large) return `<img class="adv-media" src="${escapeHtml(large)}" data-small="${escapeHtml(mediaUrl(c.art))}" data-k="4"${look} alt="" draggable="false">`;
    return cardMedia(c, !/-idle\.webp$/.test(c.motion || ''), false);
  }
  document.addEventListener('error', e => { // a large still that does not load gives way to the small one at once (data-k="4": no retries by index.html)
    const small = e.target?.dataset?.small;
    if (small) { delete e.target.dataset.small; delete e.target.dataset.k; e.target.src = small; }
  }, true);
  function syncAdventureCard(c) {
    if (!c?.adventure) return;
    if (!Object.hasOwn(S.cards, c.id)) S.cards[c.id] = { lv: 1, evo: 0, copies: 0, plus: 0 };
    if (!S.adventureOwned.includes(c.id)) S.adventureOwned.push(c.id);
  }
  function addAdventureCard(card) {
    C.registerAdventureCards([card]);
    const c = C.BY[card?.id];
    if (!c?.adventure) return false;
    syncAdventureCard(c);
    save();
    return true;
  }
  const squadIds = () => S.adventureTeam.filter(id => Object.hasOwn(C.BY, id) && Object.hasOwn(S.cards, id));
  function equipAdventureCard(id) {
    if (!Object.hasOwn(C.BY, id) || !Object.hasOwn(S.cards, id)) return false;
    if (S.adventureTeam.includes(id)) return true;
    if (S.adventureTeam.length >= 5) { // a member whose card has left the game gives up its seat
      const live = squadIds(); if (live.length >= 5) return false;
      S.adventureTeam = live;
    }
    S.adventureTeam.push(id);
    save();
    return true;
  }
  const fmt = n => n >= 1e5 ? (n / 1e4).toFixed(1) + '만' : n.toLocaleString('ko-KR');
  function load() {
    const read = k => { try { const o = JSON.parse(localStorage.getItem(k)); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; } };
    const obj = o => o && typeof o === 'object' && !Array.isArray(o), int = (v, d, lo = 0, hi = 9e15) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : d;
    prefs = { ...prefs, ...read(KEY + '-p') }; for (const k of ['vAll', 'vFx', 'vBgm']) if (!Number.isFinite(prefs[k])) prefs[k] = .8; if (prefs.snd === 0) prefs.vAll = 0; if (prefs.bgm === 0) prefs.vBgm = 0; prefs.snd = prefs.bgm = prefs.auto = prefs.al = 1; S = read(KEY); if (!S || S.v !== 1) S = C.newSave(Date.now()); // each part is read by itself: one broken value must not lose the rest
    const n = C.newSave(Date.now()); for (const k of ['gold', 'gems', 'souls', 'pulls', 'pity']) S[k] = int(S[k], n[k]); S.cleared = int(S.cleared, 0, 0, C.STAGES.length); S.castle = int(S.castle, 1, 1); S.idleAt = int(S.idleAt, n.idleAt, 0, n.idleAt);
    if (!obj(S.cards)) S.cards = {}; for (const [id, o] of Object.entries(S.cards)) { if (!obj(o)) { delete S.cards[id]; continue; } o.evo = int(o.evo, 0, 0, 1); o.lv = int(o.lv, 1, 1); o.copies = int(o.copies, 0); o.plus = int(o.plus, 0); }
    S.adventureOwned = Array.isArray(S.adventureOwned) ? [...new Set(S.adventureOwned.filter(id => typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,79}$/.test(id)))] : [];
    S.adventureTeam = Array.isArray(S.adventureTeam) ? [...new Set(S.adventureTeam.filter(id => typeof id === 'string' && Object.hasOwn(S.cards, id)))].slice(0, 5) : [];
    if (Array.isArray(window.TheiaAdventureCatalog)) C.registerAdventureCards(window.TheiaAdventureCatalog);
    for (const c of C.adventureCards()) {
      if (c.adventure) syncAdventureCard(c);
      else if (!Object.hasOwn(S.cards, c.id)) S.cards[c.id] = { lv: 1, evo: 0, copies: 0, plus: 0 };
    }
    S.team = Array.isArray(S.team) ? [...new Set(S.team)].filter(id => S.cards[id]).slice(0, 5) : [];
    const back = C.retire(S); if (back) { save(); setTimeout(() => toast(`기사 ${back.n}명 은퇴 보상 · 골드 +${fmt(back.gold)} · 보석 +${back.gems}`), 900); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); localStorage.setItem(KEY + '-p', JSON.stringify(prefs)); } catch (e) { } top(); }
  function top() {
    const w = (id, i, n, v) => { const e = $(id); e.innerHTML = `<svg class="icon cur-ic cur-${i}" aria-hidden="true"><use href="#i-cur-${i}"/></svg><b>${fmt(v)}</b>`; e.setAttribute('aria-label', `${n} ${fmt(v)}`); };
    w('#gold', 'gold', '골드', S.gold); w('#gems', 'gem', '보석', S.gems); w('#souls', 'soul', '영혼석', S.souls); FX.gold($('#gold'), S.gold);
    const dot = (v, on) => document.querySelectorAll(`[data-v=${v}],[data-go=${v}]`).forEach(e => e.classList.toggle('dot', on)); // the menu and the lobby tiles
    dot('cards', C.CARDS.some(c => C.canEvolve(S, c.id))); dot('summon', S.gems >= 300);
    const squadBadge = $('#adventure-team-size');
    if (squadBadge) squadBadge.textContent = `${squadIds().length}/5`;
  }
  let tt; function toast(m, ms = 1900) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms); }

  const MOVING = '<span class="mv" aria-hidden="true"><svg viewBox="0 0 10 10" width="8" height="8" focusable="false"><path fill="currentColor" d="M2.5 1.2 8.8 5 2.5 8.8z"/></svg></span>'; // the mark of a card whose picture moves
  function card(id, o, opt = {}) {
    const c = C.BY[id], evo = opt.evo ?? (o ? o.evo : 0), owned = !!o || opt.show;
    const crop = opt.crop ?? (opt.cls === 'face' ? [1.7, 4 / 3] : null);
    const framing = crop && !c.adventure ? faceCss(id, evo, ...crop) : '';
    const image = c.adventure
      ? `<span class="im adv-custom-art">${cardMedia(c, opt.animate, opt.lazy)}</span>`
      : `<span class="im" style="background-image:url(${art(id, evo)});${framing}"></span>`;
    return `<${opt.tag || 'button'} class="card r${c.r} ${opt.cls || ''} ${owned ? '' : 'off'}" ${opt.attr || ''} aria-label="${escapeHtml(opt.label || c.name)}">${image}<span class="el ${c.el}">${ico('t-' + c.el)}</span><span class="rr">${C.RN[c.r]}</span>${c.loop ? MOVING : ''}${opt.cost ? `<span class="cost">${X.U[id].cost}</span>` : ''}${opt.mark && o && (o.evo || o.copies) ? `<span class="mk ${o.evo ? 'evo' : ''}">${o.evo ? '★' + (o.plus ? '+' + o.plus : '') : '×' + o.copies}</span>` : ''}${opt.tagText ? `<span class="tag">${escapeHtml(opt.tagText)}</span>` : ''}<span class="ft">${owned ? escapeHtml(c.name) : opt.mark ? `${escapeHtml(c.name)}<span><i>미보유</i></span>` : '미보유'}${o && !opt.plain ? `<span><i>Lv ${o.lv}</i><i>${o.evo ? '진화' + (o.plus ? ' +' + o.plus : '') : o.copies ? '사본 ' + o.copies + '장' : ''}</i></span>` : ''}</span></${opt.tag || 'button'}>`;
  }
  const X = Chess, TIER = Object.fromEntries(Object.values(X.U).map(u => [u.id, u.r])), owned = () => C.CARDS.filter(c => S.cards[c.id]).length, pct = x => Math.round(x * 100) + '%';
  const oddsTable = () => `<table><thead><tr><th>레벨</th>${[1, 2, 3, 4, 5].map(c => `<th class="o${c}">${c}골드</th>`).join('')}</tr></thead><tbody>${[2, 3, 4, 5, 6, 7, 8, 9, 10].map(l => `<tr><th>${l}</th>${X.ODDS[l].map((q, i) => `<td class="o${i + 1}${q ? '' : ' nil'}">${pct(q)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  // ---- knights: parts shared by the collection, the detail dialog and the report ----
  const roster = { id: '', tab: 'book', solid: 0, show: null }; let pickKnight = id => detail(id);
  const elChip = c => `<span class="g-chip rs-el ${c.el}">${ico('t-' + c.el)}${C.ELN[c.el]}</span>`, rankChip = c => `<span class="g-chip r${c.r}">${C.RN[c.r]}</span>`;
  const knightNo = c => 'NO.' + String(C.adventureCards().findIndex(k => k.id === c.id) + 1).padStart(2, '0');
  const traitsOf = c => X.U[c.id] ? [X.U[c.id].cls, X.U[c.id].grp, X.U[c.id].uq].map(k => X.TRAITS[k]?.n).filter(Boolean) : [];
  const knightStage = (c, o, evo, solid) => `<div class="rs-stage r${c.r} ${o ? '' : 'off'}" data-el="${c.el}">${solid && !c.adventure && Stage.solid(c.id)
    ? `<div class="live3 rs-live" style="--art:url(${art(c.id, evo)})"></div>`
    : `<button type="button" class="rs-art" id="zoom" aria-label="${escapeHtml(c.name)} 그림 크게 보기">${c.adventure ? bigMedia(c) : `<span class="rs-im" style="background-image:url(${art(c.id, evo)})"></span>`}</button>`}
    <span class="g-micro gold rs-no">${knightNo(c)}</span><div class="rs-tools">${!c.adventure && Stage.solid(c.id) ? `<button type="button" class="g-btn" data-rs-solid="${solid ? 0 : 1}">${solid ? '그림' : '3D'}</button>` : ''}<button type="button" class="g-btn" id="report">보고서</button></div>
    <div class="rs-plate"><small>${escapeHtml(evo ? c.t2 : c.t1)}</small><h2>${escapeHtml(c.name)}</h2><div class="rs-chips">${rankChip(c)}${elChip(c)}${X.U[c.id] ? `<span class="g-chip gold">${X.U[c.id].cost}골드</span>` : ''}</div></div></div>`;
  function knightInfo(c, o, evo) {
    const id = c.id, me = o || { lv: 1, evo: 0 }, max = C.maxLv(me), mx = me.lv >= max, cost = C.lvCost(me.lv), poor = S.gold < cost, can = C.canEvolve(S, id), need = o ? C.soulNeed(o) : 0;
    const a = C.stats(id, me), b = C.stats(id, { ...me, lv: me.lv + 1 }), up = o && !mx;
    const row = (n, x, y) => { const d = up ? y - x : 0; return `<li class="g-stat ${d > 0 ? 'up' : ''}" aria-label="${n} ${fmt(x)}${d > 0 ? `, 레벨업하면 ${fmt(y)}` : ''}"><span>${n}</span><b>${fmt(x)}</b>${d > 0 ? `<i aria-hidden="true">→</i><em>${fmt(y)}</em><u>▲${fmt(d)}</u>` : ''}</li>`; };
    const chip = (ok, t, icon, say = t) => `<span class="g-chip rs-need ${ok ? 'met' : ''}" role="img" aria-label="${say} ${ok ? '충족' : '부족'}"><i aria-hidden="true"></i>${icon ? ico(icon) : ''}${t}</span>`;
    let many = 0, sum = 0; while (many < 5 && me.lv + many < max && S.gold >= sum + C.lvCost(me.lv + many)) sum += C.lvCost(me.lv + many++); // what the +5 button will really do
    return `<div class="rs-lv"><b class="g-num">Lv ${me.lv}<small> / ${max}</small></b>${o ? `<span class="g-num">${o.evo ? '진화' + (o.plus ? ' +' + o.plus : '') : o.copies ? `사본 ${o.copies}장` : ''}</span>` : '<span>미보유</span>'}</div>
      <div class="g-gauge rs-bar" style="--v:${me.lv / max * 100}%;--n:${up ? (me.lv + 1) / max * 100 : 0}%"><u></u><i></i></div>
      <ul class="g-stats">${row('전투력', C.power(id, me), C.power(id, { ...me, lv: me.lv + 1 }))}${row('공격력', a.atk, b.atk)}${row('체력', a.hp, b.hp)}</ul>
      <div class="rs-skill"><span class="rs-el ${c.el}">${ico('t-' + c.el)}</span><div><b>${escapeHtml(c.sk)}</b><p>${escapeHtml(c.d)}</p></div></div>
      ${!o ? `<p class="g-sub rs-get">소환으로 얻을 수 있는 기사예요.</p><button type="button" class="g-btn primary" id="toSummon">소환하러 가기</button>` : `<div class="rs-grow"><button type="button" class="g-btn ${mx ? '' : 'primary'}" id="lv" ${mx || poor ? 'disabled' : ''}><span>${mx ? '최대 레벨' : '레벨업'}</span><small class="g-num ${poor && !mx ? 'lack' : ''}">${mx ? (o.evo ? 'Lv 40' : '진화하면 증가') : ico('cur-gold') + fmt(cost)}</small></button><button type="button" class="g-btn" id="lv5" ${mx || poor ? 'disabled' : ''}><span>일괄 레벨업</span><small class="g-num">${many ? `+${many}레벨 ${ico('cur-gold')}${fmt(sum)}` : '최대 +5레벨'}</small></button></div>
      <div class="rs-evo">${o.evo ? `<span class="g-sub">진화 완료</span><button type="button" class="g-btn" id="swap">${evo ? '진화 전 보기' : '진화 후 보기'}</button>` : `<div class="rs-needs">${chip(o.lv >= C.EVO_LV, `Lv ${C.EVO_LV}`)}${chip(S.gold >= C.EVO_GOLD, C.EVO_GOLD, 'cur-gold', `골드 ${C.EVO_GOLD}`)}${need ? chip(S.souls >= need, `${S.souls}/${need}`, 'cur-soul', `영혼석 ${S.souls}/${need}`) : chip(true, `동일 카드 ×${C.EVO_COPY}`)}</div><button type="button" class="g-btn ${can ? mx ? 'primary' : 'ready' : ''}" id="evo" ${can ? '' : 'disabled'}>진화</button>`}</div>`}
      ${o && C.CARDS.includes(c) ? `<p class="g-sub rs-note rs-copy g-num">사본 ${o.copies}장 · ${A.nextCopy(o)}</p>` : ''}
      ${c.adventure || !X.U[id] ? '<p class="g-sub rs-note">모험 전용 · 레벨업하면 전투에서 강해져요</p>' : ''}`;
  }
  function bindKnight(root, id, evo, on) {
    const c = C.BY[id], q = s => root.querySelector(s), l = q('.live3'); if (l) Stage.figure(l, id);
    if (q('#zoom')) q('#zoom').onclick = () => {
      const f = document.createElement('div'), was = modal.hidden; f.className = 'full';
      if (c.adventure) { f.classList.add('adv-full-art'); f.innerHTML = bigMedia(c, false, true); } else f.style.cssText = `position:absolute;inset:0;z-index:8;background-color:#0b0820;background-image:url(${art(id, evo)})`;
      f.onclick = () => { f.remove(); if (was) modal.hidden = true; }; modal.append(f); modal.hidden = false;
    };
    q('[data-rs-solid]')?.addEventListener('click', e => on.solid(+e.currentTarget.dataset.rsSolid));
    q('#report').onclick = on.report;
    if (q('#toSummon')) q('#toSummon').onclick = () => { if (c.r === 3) seen = id; modal.hidden = true; modal.innerHTML = ''; go('summon'); };
    if (!S.cards[id]) return;
    const up = n => { if (C.levelUp(S, id, n)) { Sound.play('xp'); save(); on.grown(n === 1 ? '#lv' : '#lv5'); } }; q('#lv').onclick = () => up(1); q('#lv5').onclick = () => up(5);
    if (q('#swap')) q('#swap').onclick = () => on.show(evo ? 0 : 1);
    if (q('#evo')) q('#evo').onclick = () => evolveKnight(id, () => on.grown('#swap'));
  }
  async function evolveKnight(id, done) {
    const c = C.BY[id]; if (busy || !C.evolve(S, id)) return; busy = true; const was = modal.hidden; save(); Sound.play('up3'); modal.hidden = false;
    modal.innerHTML = `<div class="rs-hall b3"></div><div class="rays"></div><div class="reveal" style="position:relative;text-align:center"><div class="big" id="ev">${card(id, null, { show: 1, evo: 0, plain: 1, tag: 'div' })}</div><h2 id="et" style="margin-top:16px;min-height:72px">${escapeHtml(c.name)}<br>“별빛이여, 내게 힘을!”</h2></div>`;
    await wait(850); $('#ev').innerHTML = card(id, null, { show: 1, evo: 1, plain: 1, tag: 'div', cls: 'pop' }); await wait(700); $('#et').innerHTML = `진화 완료!<br><span style="color:var(--g-gold)">${escapeHtml(c.t2)}</span>`;
    await new Promise(r => { modal.onclick = r; setTimeout(r, 4000); }); modal.onclick = null; busy = false; if (was) { modal.hidden = true; modal.innerHTML = ''; } done();
  }
  // the report: one paper sheet with real numbers, and the art as two photo prints
  function dossier(id, back) {
    const c = C.BY[id], o = S.cards[id], evo = o ? o.evo : 0, base = { lv: 1 }, a = C.stats(id, base), b = o && C.stats(id, o), u = X.U[id], face = c.adventure ? '' : faceCss(id, evo, 2.1, 1);
    const pic = c.adventure ? `<span class="im">${cardMedia(c, false)}</span>` : `<span class="im" style="background-image:url(${art(id, evo)})"></span>`, info = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
    const row = (n, x, y) => `<tr><th scope="row">${n}</th><td>${fmt(x)}</td><td>${o ? fmt(y) : '-'}</td><td>${o && y > x ? `+${Math.round((y / x - 1) * 100)}%` : '-'}</td></tr>`;
    modal.hidden = false;
    modal.innerHTML = `<section class="rs rs-dossier" role="dialog" aria-label="${escapeHtml(c.name)} 분석 보고서"><div class="rs-photos ${o ? '' : 'off'}" aria-hidden="true"><figure class="ph main">${pic}</figure><figure class="ph sub">${c.adventure ? pic : `<span class="im" style="background-image:url(${art(id, evo)});${face}"></span>`}</figure></div>
      <article class="rs-paper g-scroll"><header><div><span class="g-micro">${knightNo(c)}</span><h2>분석 보고서</h2></div><b class="rs-stamp">${C.RN[c.r]}</b></header>
      <h3>프로필</h3><dl>${info('등급', C.RN[c.r])}${info('이름', escapeHtml(c.name))}${info('속성', `${C.ELN[c.el]} · ${C.ELN[C.BEATS[c.el]]}에 강함`)}${info('칭호', escapeHtml(evo ? c.t2 : c.t1))}${info('비용', u ? `${u.cost}골드 · 총 ${X.POOL[TIER[id]]}장` : '-')}${info('역할', escapeHtml(traitsOf(c).join(' · ') || '모험 전용'))}</dl>${typeof c.line === 'string' && c.line ? `<p class="rs-line">${escapeHtml(c.line)}</p>` : ''}
      <h3>스킬</h3><p class="rs-psk"><span>${ico('t-' + c.el)}</span><b>${escapeHtml(c.sk)}</b>${escapeHtml(c.d)}</p>
      <h3>능력치</h3><table class="g-num"><thead><tr><th scope="col">항목</th><th scope="col">초기 Lv 1</th><th scope="col">${o ? `현재 Lv ${o.lv}` : '미보유'}</th><th scope="col">성장</th></tr></thead><tbody>${row('전투력', C.power(id, base), o ? C.power(id, o) : 0)}${row('공격력', a.atk, b?.atk)}${row('체력', a.hp, b?.hp)}</tbody></table></article>
      <button type="button" class="g-btn icon rs-x" id="x" aria-label="닫기">${ico('back')}</button></section>`;
    $('#x').onclick = back; $('#x').focus({ preventScroll: true });
  }

  const V = {
    home() {
      const lead = owned(), i = C.idle(S, Date.now()), cs = lead && ChessUI.saved();
      let rec = {}; try { rec = JSON.parse(localStorage.getItem('starlight-chess-v1-r')) || {}; } catch (e) { }
      const evo = C.CARDS.filter(c => S.cards[c.id]?.evo).length, up = C.CARDS.filter(c => C.canEvolve(S, c.id)).length, st = C.STAGES[S.cleared];
      const say = {
        chess: cs ? `저장된 게임 · ${cs.round}라운드 · 체력 ${Math.max(0, cs.P[0].hp)}` : rec.best ? `최고 순위 ${rec.best}위 · ${rec.n}판` : '나와 상대 7명이 겨뤄요',
        map: st ? `다음 ${S.cleared + 1}. ${st.n}` : '모든 스테이지 클리어',
        summon: `SSR 확정까지 ${A.pityLeft(S)}회`, cards: up ? `진화 가능 ${up}명` : `${lead}명 · 진화 ${evo}명`,
      };
      const tile = (v, name, micro) => `<button type="button" class="g-tile lb-${v}" data-go="${v}"><span class="art" aria-hidden="true"></span><span class="g-micro">${micro}</span><b>${name}</b><small class="g-num">${say[v]}</small></button>`;
      view.innerHTML = `<div class="lb"><video class="live lobby-video" src="assets/bg/lobby.mp4" poster="assets/bg/lobby.webp" autoplay muted loop playsinline preload="auto" aria-hidden="true"></video>
      <div class="lb-id"><h1 class="lb-mark" aria-label="테이아">THEIA</h1>
        <div class="lb-player"><span class="lb-crest" aria-hidden="true">${ico('ui-castle')}</span><div><p><b>왕성 ${S.castle}단계</b><span class="g-num">기사 ${lead}/${C.CARDS.length}</span></p><div class="g-gauge cyan" role="img" aria-label="방치 보상 ${Math.floor(i.h)}/${C.IDLE_MAX}시간"><i style="--v:${100 * i.h / C.IDLE_MAX}%"></i></div><small class="g-num">방치 보상 ${Math.floor(i.h)}/${C.IDLE_MAX}시간</small></div></div></div>
      <div class="lb-tools" role="group" aria-label="바로가기">${[['claim', 'reward', '보상'], ['castle', 'castle', '왕성'], ['pal', 'friends', '친구'], ['gear', 'settings', '설정']].map(([id, k, n]) => `<button type="button" id="${id}">${ico('ui-' + k)}<span>${n}</span></button>`).join('')}</div>
      <div class="lb-hero"><span class="g-micro gold">Order of Theia</span><div class="g-plate"><h2>일식의 검투사</h2><small class="ver g-num">버전 ${VER}</small></div></div>
      <div class="lb-modes" role="group" aria-label="놀이 고르기">
        <div class="g-tile main lb-chess"><span class="art" aria-hidden="true"></span><button type="button" class="lb-hit" data-go="chess" aria-label="체스 · ${say.chess}"></button><span class="g-micro gold">Main · Auto Chess</span><b>체스</b><small class="g-num">${say.chess}</small><button type="button" id="goc" class="g-btn primary lg">${cs ? '이어하기' : '게임 시작'}${ico('chevron')}</button></div>
        ${tile('map', '모험', `Adventure · ${S.cleared}/${C.STAGES.length}`)}${tile('summon', '소환', 'Summon')}${tile('cards', '기사단', 'Knights')}
      </div></div>`;
      view.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { Sound.play('click'); go(b.dataset.go); });
      const vid = view.querySelector('.lobby-video');
      if (vid) { vid.muted = true; if (FX.reduced) vid.pause(); else vid.play().catch(() => {}); }
      $('#gear').onclick = () => settings();
      $('#claim').classList.toggle('unread', i.h >= 1 || Q.waiting()); $('#claim').onclick = reward; idleBadge(); sayIdle();
      $('#castle').onclick = castle; $('#pal').onclick = () => { ChessUI.tab = 'duo'; go('chess'); };
      $('#goc').onclick = () => { Sound.play('start'); ChessUI.tab = 'solo'; go('chess'); if (cs) $('#cgo')?.click(); };
    },
    summon() {
      const L = C.CARDS.filter(c => c.r === 3); let on = L.find(c => c.id === seen) || L.find(c => c.id === 'seraph') || L[0];
      view.innerHTML = `<div class="rs rs-summon"><div class="rs-hall b3" aria-hidden="true"></div><video class="live summon-art" autoplay muted loop playsinline preload="auto" aria-hidden="true"></video><div class="rs-shade" aria-hidden="true"></div>
      <div class="banners g-scroll" role="group" aria-label="SSR 기사">${L.map(c => `<button class="banner" data-k="${c.id}"><span class="bim" style="background-image:url(${art(c.id, 1)});${faceCss(c.id, 1, 1.9, 1.05)}"></span><span class="bt"><b>${c.name}</b><small class="rs-el ${c.el}">${ico('t-' + c.el)}${C.ELN[c.el]} 속성</small></span></button>`).join('')}</div>
      <div class="rs-feature"><button class="promo"><span class="promo-tags"></span><p></p><h3 class="g-title"></h3><span class="promo-sk"></span></button><button type="button" class="promo-live" aria-label="기사 상세"></button>
      <div class="pity g-panel flat"><div class="pity-top"><span>SSR 확정까지</span><b class="g-num">${A.pityLeft(S)}회 <small>${S.pity}/${A.PITY}</small></b></div><div class="g-gauge" role="progressbar" aria-label="SSR 확정 진행" aria-valuemin="0" aria-valuemax="40" aria-valuenow="${S.pity}" style="--v:${S.pity / .4}%"><i></i></div><div class="g-ruler" aria-hidden="true"></div>
      <ul class="rates g-num" aria-label="등장 확률"><li class="r3"><span>SSR</span><b>6%</b></li><li class="r2"><span>SR</span><b>28%</b></li><li class="r1"><span>R</span><b>66%</b></li></ul><small class="sure">10회마다 SR 이상 1장 확정</small><small class="sure keep g-num">횟수는 SSR이 나올 때까지 유지</small></div></div>
      <div class="pulls"><button class="g-btn pull-one" id="p1" ${S.gems < 30 ? 'disabled' : ''}><strong>1회 소환</strong><small class="cost">${ico('cur-gem')}30</small></button><button class="g-btn primary pull-ten" id="p10" ${S.gems < 300 ? 'disabled' : ''}><strong>10회 소환</strong><small class="cost">${ico('cur-gem')}300</small></button></div></div>`;
      const show = () => {
        seen = on.id;
        const v = view.querySelector('.summon-art'), mp4 = `assets/cards/${on.id}2.mp4`, img = art(on.id, 1);
        if (v) { v.poster = img; v.style.backgroundImage = `url(${img})`; if (v.dataset.src !== mp4) { v.dataset.src = mp4; v.src = mp4; } v.muted = true; if (FX.reduced) v.pause(); else v.play().catch(() => {}); }
        const pl = view.querySelector('.promo-live'); pl.innerHTML = ''; if (Stage.solid(on.id)) Stage.figure(pl, on.id);
        view.querySelectorAll('.banner').forEach(b => { b.setAttribute('aria-current', b.dataset.k === on.id); b.classList.toggle('g-corners', b.dataset.k === on.id); });
        const p = view.querySelector('.promo'); p.querySelector('.promo-tags').innerHTML = rankChip(on) + elChip(on); p.querySelector('p').textContent = on.t2; p.querySelector('h3').textContent = on.name; p.querySelector('.promo-sk').textContent = `${on.sk} · 기사 정보 보기`;
      };
      view.querySelectorAll('.banner').forEach(b => b.onclick = () => { on = C.BY[b.dataset.k]; Sound.play('click'); show(); }); view.querySelector('.promo').onclick = view.querySelector('.promo-live').onclick = () => detail(on.id); show();
      view.querySelector('.banner[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
      $('#p1').onclick = () => summon(1); $('#p10').onclick = () => summon(10);
    },
    cards() {
      const by = t => C.CARDS.map(c => c.id).filter(id => TIER[id] === t).sort((a, b) => C.power(b, S.cards[b]) - C.power(a, S.cards[a])), T5 = [5, 4, 3, 2, 1], sum = t => by(t).length * X.POOL[t], top = Math.max(...T5.map(sum));
      if (!X.U[roster.id]) roster.id = by(5).find(id => S.cards[id]) || by(5)[0];
      view.innerHTML = `<div class="rs rs-cards"><div class="rs-back" aria-hidden="true"></div>
      <section class="rs-book g-panel flat" aria-label="기사 도감"><div class="g-tabs" role="tablist"><button type="button" role="tab" data-rs-tab="book">기사 도감</button><button type="button" role="tab" data-rs-tab="pool">카드 풀</button></div><p class="rs-count g-num">보유 <b>${owned()}</b>/${C.CARDS.length}</p><div class="rs-list g-scroll"></div></section>
      <section class="rs-center" aria-label="선택한 기사"></section><section class="rs-side g-panel flat" aria-label="기사 정보"></section></div>`;
      const list = view.querySelector('.rs-list');
      const small = id => {
        const c = C.BY[id], o = S.cards[id], evo = o ? o.evo : 0, can = C.canEvolve(S, id), mark = can ? '진화' : evo ? '★' + (o.plus ? '+' + o.plus : '') : o?.copies ? '×' + o.copies : '';
        return `<button type="button" class="rs-thumb r${c.r} ${o ? '' : 'off'}" data-card="${id}" aria-pressed="${id === roster.id}" aria-label="${escapeHtml(c.name)}, ${C.RN[c.r]}, ${o ? 'Lv ' + o.lv : '미보유'}${can ? ', 진화 가능' : ''}"><i class="pic" style="background-image:url(${art(id, evo)});${faceCss(id, evo, 1.7, .84, .4)}"></i><span class="rs-el ${c.el}">${ico('t-' + c.el)}</span>${mark ? `<em class="${can ? 'can' : ''}">${mark}</em>` : ''}<b><small>${C.RN[c.r]}</small>${o ? 'Lv ' + o.lv : '미보유'}</b></button>`;
      };
      const hook = root => root.querySelectorAll('[data-card]').forEach(b => b.onclick = () => pickKnight(b.dataset.card));
      const paintList = () => {
        view.firstElementChild.dataset.tab = roster.tab; // the pool tables need a wider column than the strip of faces
        view.querySelectorAll('[data-rs-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.rsTab === roster.tab));
        list.innerHTML = roster.tab === 'book'
          ? T5.map(t => `<section class="tier t${t}"><h4 class="rs-group"><b>${t}골드</b><small>${by(t).length}명</small></h4><div class="rs-thumbs">${by(t).map(small).join('')}</div></section>`).join('')
          : `<div class="rs-pool"><h4 class="rs-group"><b>함께 쓰는 카드</b></h4><ul>${T5.map(t => `<li class="t${t}"><b>${t}골드</b><i class="g-gauge" style="--v:${(sum(t) / top * 100).toFixed(1)}%"><i></i></i><span class="g-num">${sum(t)}장</span></li>`).join('')}</ul><p class="g-sub">${AT.pool}</p><h4 class="rs-group"><b>레벨별 등장 확률</b></h4><div class="odds g-num">${oddsTable()}</div></div>`;
        list.scrollTop = 0; hook(list); list.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
      };
      const paint = focus => {
        const id = roster.id, c = C.BY[id], o = S.cards[id], evo = roster.show ?? (o ? o.evo : 0);
        view.querySelector('.rs-back').style.backgroundImage = `url(${art(id, evo)})`;
        const mid = view.querySelector('.rs-center'), side = view.querySelector('.rs-side'), at = side.scrollTop;
        mid.innerHTML = knightStage(c, o, evo, roster.solid); side.innerHTML = knightInfo(c, o, evo); side.scrollTop = at;
        bindKnight(view.firstElementChild, id, evo, {
          solid: v => { roster.solid = v; paint('[data-rs-solid]'); }, show: v => { roster.show = v; paint('#swap'); },
          grown: sel => { if (sel === '#swap') roster.show = null; const old = list.querySelector(`[data-card="${id}"]`); if (old) { old.outerHTML = small(id); hook(list); } paint(sel); view.querySelector('.g-stats')?.classList.add('grew'); },
          report: () => dossier(id, () => { modal.hidden = true; modal.innerHTML = ''; view.querySelector('#report')?.focus({ preventScroll: true }); }),
        });
        if (focus) (view.querySelector(`${focus}:not(:disabled)`) || view.querySelector(`[data-card="${id}"]`))?.focus({ preventScroll: true });
      };
      pickKnight = id => {
        if (id !== roster.id) roster.show = null;
        roster.id = id; Sound.play('click');
        list.querySelectorAll('[data-card]').forEach(b => b.setAttribute('aria-pressed', b.dataset.card === id)); list.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' }); paint();
      };
      view.querySelectorAll('[data-rs-tab]').forEach(b => b.onclick = () => { roster.tab = b.dataset.rsTab; Sound.play('click'); paintList(); });
      paintList(); paint();
    },
    map() {
      const last = C.STAGES.length - 1, now = Math.min(S.cleared, last), inRegion = k => C.STAGES.map((s, i) => i).filter(i => C.STAGES[i].bg === k);
      let ch = C.STAGES[now].bg, st = now;
      const boss = s => s.w.flat().sort((x, y) => (x === 'slime') - (y === 'slime') || C.MON[y].hp - C.MON[x].hp)[0], mon = id => `assets/monsters/m_${id}.webp`;
      view.innerHTML = `<div class="quest"><div class="quest-art" aria-hidden="true"></div>
      <div class="chaps" role="group" aria-label="지역">${[1, 2, 3].map(k => { const L = inRegion(k), won = L.filter(i => i < S.cleared).length, shut = L[0] > S.cleared; return `<button data-ch="${k}" class="${shut ? 'shut' : ''}"><span class="bim" style="background-image:url(assets/bg/bg${k}.webp)">${shut ? ico('lock') : ''}</span><span><small class="g-micro">${k}장 · ${won}/${L.length}</small><b>${CH[k - 1]}</b></span></button>`; }).join('')}</div>
      <div class="path"></div>
      <section class="adv-info g-panel" aria-live="polite"></section>
      <div class="qp adventure-actions"><button type="button" id="adventure-cards" class="g-panel flat" aria-haspopup="dialog"><span class="adv-party-label"><b>5인 편성</b><strong id="adventure-team-size" class="g-num">${squadIds().length}/5</strong></span><span id="adventure-party" aria-hidden="true"></span></button><button type="button" id="adventure-forge" class="g-btn ghost" aria-haspopup="dialog">카드 제작</button><div id="adventure-reso" aria-live="polite"></div></div>
      <div class="adv-launch"><button type="button" id="go" class="g-btn primary lg"><strong>도전</strong><small></small></button><button type="button" id="adv-rep" class="g-btn" aria-expanded="false" aria-controls="adv-rep-pick">자동 반복</button></div>
      <div id="adv-rep-pick" class="g-panel" role="group" aria-label="자동 반복 횟수" hidden><b>몇 번 반복할까요?</b><div>${A.REPEATS.map(n => `<button type="button" class="g-btn" data-rep="${n}">${n}회</button>`).join('')}</div><small>스킬은 자동으로 써요. 지면 멈춰요.</small></div></div>`;
      const repBtn = $('#adv-rep'), repPick = $('#adv-rep-pick'), openRep = on => { repPick.hidden = !on; repBtn.setAttribute('aria-expanded', String(on)); };
      repBtn.onclick = () => { Sound.play('click'); openRep(repPick.hidden); };
      view.firstElementChild.addEventListener('click', e => { if (!repPick.hidden && !e.target.closest('#adv-rep, #adv-rep-pick')) openRep(false); });
      repPick.onkeydown = e => { if (e.key === 'Escape') { openRep(false); repBtn.focus({ preventScroll: true }); } };
      repPick.querySelectorAll('[data-rep]').forEach(b => b.onclick = () => startRepeat(st, +b.dataset.rep));
      const collection = $('#adventure-cards');
      collection.onclick = () => adventureCollection(collection, ch);
      const forge = $('#adventure-forge');
      forge.hidden = !window.TheiaCardForge;
      forge.onclick = () => window.TheiaCardForge?.open();
      partyStrip();
      const show = () => {
        view.querySelector('.quest-art').style.backgroundImage = `url(assets/bg/bg${ch}.webp)`;
        view.querySelectorAll('[data-ch]').forEach(b => b.setAttribute('aria-current', +b.dataset.ch === ch));
        // five nodes, the last one is the boss and is wider: 4 x 1fr + 1.5fr
        const L = inRegion(ch), X5 = [50, 150, 250, 350, 475], pts = n => X5.slice(0, n).map((x, i) => `${x},${i % 2 ? 1 : 15}`).join(' '), done = L.filter(i => i <= S.cleared).length;
        view.querySelector('.path').innerHTML = `<svg class="adv-route" viewBox="0 0 550 16" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts(5)}"/><polyline class="on" points="${pts(done)}"/></svg>` + L.map(i => {
          const s = C.STAGES[i], state = i < S.cleared ? '완료' : i === S.cleared ? '도전 가능' : '잠김';
          return `<button class="st ${i === S.cleared ? 'now' : i < S.cleared ? 'won' : ''}" data-st="${i}" aria-pressed="${i === st}" aria-label="${i + 1}. ${s.n}, ${state}" ${i > S.cleared ? 'disabled' : ''}><span class="mo"><img src="${mon(boss(s))}" alt=""></span><i class="mk"><span class="g-num">${i + 1}</span></i><b>${s.n}</b><em>${state}</em></button>`;
        }).join('');
        // first tap picks a stage, a tap on the picked one starts it
        view.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const i = +b.dataset.st; if (i === st) return start(i); st = i; Sound.play('click'); draw(); view.querySelector(`[data-st="${i}"]`)?.focus({ preventScroll: true }); });
      };
      const info = () => {
        const s = C.STAGES[st], els = [...new Set(s.w.flat().map(id => C.MON[id].el))];
        const first = st >= S.cleared, gain = C.reward({ gold: 0, gems: 0, souls: 0, cleared: first ? st : st + 1 }, st, true); // a throwaway save: only reads the numbers
        view.querySelector('.adv-info').innerHTML = `<header><small class="g-micro gold">STAGE ${String(st + 1).padStart(2, '0')}</small><small class="g-micro">${s.w.length}웨이브</small></header><h3 class="g-head">${s.n}</h3>
        <ol class="adv-waves">${s.w.map((wave, i) => `<li><span class="g-num">${i + 1}</span><span class="who">${wave.map(id => `<img src="${mon(id)}" alt="${C.MON[id].n}">`).join('')}</span><small>${wave.some(id => C.MON[id].boss) ? '보스' : `${wave.length}마리`}</small></li>`).join('')}</ol>
        <div class="adv-line"><span>적 속성</span><span class="adv-els">${els.map(el => `<i class="el-${el}" role="img" aria-label="${C.ELN[el]}">${ico('t-' + el)}</i>`).join('')}</span></div>
        <div class="adv-line gain"><span>${first ? '최초 보상' : '보상'}</span><span class="g-num">${[['gold', '골드', gain.gold], ['gem', '보석', gain.gems], ['soul', '영혼석', gain.souls]].filter(x => x[2] > 0).map(([k, n, v]) => `<b aria-label="${n} ${v}"><svg class="icon cur-${k}" aria-hidden="true"><use href="#i-cur-${k}"/></svg>${fmt(v)}</b>`).join('')}</span></div>`;
      };
      view.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { ch = +b.dataset.ch; const L = inRegion(ch), open = L.filter(i => i <= now); st = open.length ? open.at(-1) : L[0]; Sound.play('click'); draw(); });
      const draw = () => { // the big button fights the stage shown in the panel
        show(); info(); const b = $('#go'), shut = st > now; repBtn.hidden = st >= S.cleared; openRep(false);
        b.disabled = shut; b.querySelector('strong').textContent = shut ? '잠긴 지역' : st === S.cleared ? '도전' : '재도전'; b.querySelector('small').textContent = shut ? '이전 지역을 먼저 클리어하세요' : ''; b.onclick = () => { if (!shut) start(st); };
      }; draw();
    }
  };
  const AT = { pool: '나와 컴퓨터 7명이 같은 카드 더미에서 뽑아요. 누가 사 가면 그만큼 줄고, 팔면 돌아와요.', fill: '빈 자리는 무작위로 채워요. 공명은 전투를 시작할 때 정해져요.', fillShort: '빈 자리는 무작위 · 시작할 때 확정', noReso: '같은 속성 2명부터 공명 보너스', lose: '편성을 바꾸거나 기사를 육성해 보세요.', detail: '체스 상점에서 {c}골드예요. 총 {n}장이 있어요.' };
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
  const pay = ([g, j]) => `<span class="pay g-num">${g ? `<i>${ico('cur-gold')}${fmt(g)}</i>` : ''}${j ? `<i>${ico('cur-gem')}${fmt(j)}</i>` : ''}</span>`;
  const dlgHead = (name, micro, mid = '') => `<header class="g-head dlg-head"><h2>${name}</h2><span class="g-micro">${micro}</span>${mid}<button type="button" class="g-btn ghost icon rw-x" aria-label="닫기">×</button></header>`;
  let rtab = 'a';
  function reward(keep) {
    if (keep !== 1) rtab = ['a', 'd', 'w'].find(Q.has) || 'a'; Q.now(); modal.hidden = false; const i = C.idle(S, Date.now()), k = rtab;
    const btn = (id, can, got, cls = '', name = '받기') => `<button type="button" class="g-btn rw-get ${cls}" data-get="${id}" ${can ? '' : 'disabled'}>${got ? '받음' : name}</button>`;
    const goal = (id, name, n, m, r, tag) => `<${tag} class="rw-goal ${Q.done(k, id) ? 'got' : n >= m ? 'can' : ''}"><b>${name}</b><div class="g-gauge" role="progressbar" aria-label="${name}" aria-valuenow="${n}" aria-valuemax="${m}"><i style="--v:${100 * n / m}%"></i></div><small class="g-num">${n}/${m}</small>${pay(r)}${btn(id, n >= m && !Q.done(k, id), Q.done(k, id))}</${tag}>`;
    const q = Q.now(), base = Q.canDay() ? q.day - q.day % 7 : q.day - 1 - (q.day - 1) % 7, body = k === 'a'
      ? `<ol class="rw-days">${Q.DAY.map((r, n) => { const at = base + n, got = at < q.day, can = at === q.day && Q.canDay(); return `<li class="${got ? 'got' : can ? 'can g-corners' : ''}"><b>${n + 1}일차</b>${ico(n === 6 ? 'ui-reward' : 'cur-gold', 'day-ic')}${pay(r)}<em>${got ? '받음' : can ? '오늘' : ''}</em></li>`; }).join('')}</ol><div class="rw-foot"><p class="g-sub">하루를 건너뛰어도 출석이 이어져요.</p>${btn('day', Q.canDay(), !Q.canDay(), 'primary')}</div>`
      : `<ul class="rw-list g-scroll">${Q.list(k).map(m => goal(m[0], Q.T[m[0]], Q.count(k, m), m[2], [m[3], m[4]], 'li')).join('')}</ul><div class="rw-foot">${goal('all', k === 'd' ? '일일 목표 모두 완료' : '주간 목표 모두 완료', Q.list(k).filter(m => Q.done(k, m[0])).length, 6, Q.ALL[k], 'div')}${btn('*', Q.has(k), 0, 'primary', '모두 받기')}</div>`;
    modal.innerHTML = `<div class="g-frame dlg dlg-reward" role="dialog" aria-modal="true" aria-label="보상">${dlgHead('보상', 'Tribute', `<nav class="g-tabs" role="tablist">${[['a', '출석'], ['d', '일일'], ['w', '주간']].map(([t, n]) => `<button type="button" role="tab" data-rt="${t}" aria-selected="${t === k}" class="${Q.has(t) ? 'unread' : ''}">${n}</button>`).join('')}</nav>${k === 'a' ? '' : `<small class="rw-left">${Q.left(k)}</small>`}`)}
      <aside class="g-panel flat rw-idle"><span class="g-micro gold">Idle</span><b>방치 보상</b><div class="rw-pile">${i.gold ? pay([i.gold, i.gems]) : '<small>아직 쌓인 보상이 없어요.</small>'}</div><div><div class="g-gauge cyan"><i style="--v:${100 * i.h / C.IDLE_MAX}%"></i></div><div class="g-ruler"></div><small class="g-num">${Math.floor(i.h)}/${C.IDLE_MAX}시간</small></div>${btn('idle', !!i.gold, 0)}</aside>
      <div class="rw-body rw-${k}">${body}</div></div>`;
    const sum = L => { L = L.filter(Boolean); if (!L.length) return; Sound.play('claim'); toast(`골드 +${fmt(L.reduce((a, r) => a + r[0], 0))} · 보석 +${fmt(L.reduce((a, r) => a + r[1], 0))}`); save(); reward(1); };
    modal.querySelector('.rw-x').onclick = () => { close(); go('home'); }; modal.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => { rtab = b.dataset.rt; Sound.play('click'); reward(1); });
    modal.querySelectorAll('[data-get]').forEach(b => b.onclick = () => { const id = b.dataset.get; if (id === 'idle') { idleGet(); return reward(1); } sum(id === 'day' ? [Q.take('a')] : id === '*' ? [...Q.list(k).map(m => Q.take(k, m[0])), Q.take(k, 'all')] : [Q.take(k, id)]); });
  }
  // income that piled up while away: a badge on the reward button, and one message per visit
  function idleBadge() {
    const b = $('#claim'), t = b && A.waited(C.idle(S, Date.now()).h); if (!b) return;
    let e = b.querySelector('.lb-wait'); if (!t) { e?.remove(); return; }
    if (!e) { e = document.createElement('em'); e.className = 'lb-wait g-num'; b.append(e); }
    if (e.textContent !== t) { e.textContent = t; b.setAttribute('aria-label', `보상, ${t} 동안 쌓인 수입 있음`); }
  }
  let idleSaid = false;
  function sayIdle() {
    if (idleSaid || !A.waited(C.idle(S, Date.now()).h)) return; idleSaid = true;
    const tell = (tries = 0) => { // waits for an open window or another message, and gives up when the player went elsewhere
      const i = C.idle(S, Date.now()); if (tab !== 'home' || !A.waited(i.h)) return;
      if (!modal.hidden || $('#toast').classList.contains('on')) { if (tries < 20) setTimeout(tell, 1000, tries + 1); return; }
      toast(`자리를 비운 동안 골드 ${fmt(i.gold)}${i.gems ? `, 보석 ${i.gems}개` : ''}가 쌓였어요`, 3200);
    };
    setTimeout(tell, 1000);
  }
  function idleGet() { const r = C.idle(S, Date.now()); if (r.gold < 1) return toast('아직 쌓인 보상이 없어요.'); S.gold += r.gold; S.gems += r.gems; S.idleAt = Date.now(); Sound.play('claim'); toast(`방치 보상 · 골드 +${fmt(r.gold)}${r.gems ? ` · 보석 +${r.gems}` : ''}`); save(); }
  function castle() {
    const cc = C.castleCost(S.castle), i = C.idle(S, Date.now()), up = { ...S, castle: S.castle + 1 }, a = C.idleRate(S), b = C.idleRate(up); modal.hidden = false; Sound.music('castle');
    const stat = (n, x, y) => `<li class="g-stat ${x === y ? '' : 'up'}"><span>${n}</span><b>${x}</b><i>${x === y ? '–' : '›'}</i><em>${y}</em></li>`;
    modal.innerHTML = `<div class="g-frame dlg dlg-castle" role="dialog" aria-modal="true" aria-label="왕성">${dlgHead('왕성', 'Royal Castle')}
      <div class="cs-art"><div class="g-plate"><h3>왕성 ${S.castle}단계</h3><small class="g-num">시간당 골드 ${fmt(a)}</small></div></div>
      <div class="cs-info"><div class="cs-cols"><span>지금</span><span>확장 뒤</span></div><ul class="g-stats">${stat('왕성 단계', S.castle, S.castle + 1)}${stat('시간당 골드', fmt(a), fmt(b))}${stat(`${C.IDLE_MAX}시간 최대 골드`, fmt(a * C.IDLE_MAX), fmt(b * C.IDLE_MAX))}${stat('최대 보관 시간', C.IDLE_MAX + '시간', C.IDLE_MAX + '시간')}</ul>
        <div class="cs-idle"><span>쌓인 보상</span><b id="idle" class="g-num">${idleText(i)}</b><div class="g-gauge"><i style="--v:${100 * i.h / C.IDLE_MAX}%"></i></div></div></div>
      <footer class="dlg-foot"><button type="button" class="g-btn ghost" id="cno">닫기</button>${S.gold < cc ? `<small class="g-num">골드 ${fmt(cc - S.gold)} 부족</small>` : ''}<button type="button" class="g-btn primary lg" id="cup" ${S.gold < cc ? 'disabled' : ''}>왕성 확장<span class="cost">${ico('cur-gold')}${fmt(cc)}</span></button></footer></div>`;
    modal.querySelector('.rw-x').onclick = close;
    $('#cno').onclick = close; $('#cup').onclick = () => { if (S.gold < cc) return; const r = C.idle(S, Date.now()); S.gold += r.gold - cc; S.gems += r.gems; S.idleAt = Date.now(); S.castle++; Sound.play('up2'); toast('왕성을 확장했어요. 골드가 더 빨리 쌓여요.'); save(); castle(); };
  }
  // one window for sound, speed and help; opened from the first screen, chess and the adventure
  function settings(from) {
    modal.hidden = false; const say = v => Math.round(v * 100), spd = () => from ? prefs.cs || 1 : B ? prefs.speed : prefs.cs || 1;
    const guide = window.Guide;
    // the latest GitHub release: the Android app on a phone, the whole game as a ZIP elsewhere; the Android app itself needs no download
    const inApp = /TheiaApp\//.test(navigator.userAgent), getFile = /Android/i.test(navigator.userAgent) ? 'theia.apk' : 'theia.zip';
    modal.innerHTML = `<div class="g-frame dlg dlg-set" role="dialog" aria-modal="true" aria-label="설정">${dlgHead('설정', 'Settings')}
      <section class="g-panel flat"><h3>소리</h3>${[['vAll', '전체 소리'], ['vFx', '효과음'], ['vBgm', '배경음']].map(([k, n]) => `<div class="set-row"><label for="${k}">${n}</label><input type="range" id="${k}" min="0" max="100" step="5" value="${say(prefs[k])}" style="--v:${say(prefs[k])}%"><output class="g-num">${say(prefs[k])}</output></div>`).join('')}<div class="set-audio-state"><span id="saudio"></span><button type="button" class="g-btn" id="stest">소리 확인</button></div></section>
      <section class="g-panel flat"><h3>플레이</h3><div class="set-line"><span>전투 속도</span><div class="g-seg" role="group" aria-label="전투 속도">${[1, 2, 3].map(n => `<button type="button" data-n="${n}" aria-pressed="${spd() === n}">${n}배속</button>`).join('')}</div></div>
      ${guide ? `<div class="set-line guide-setting"><span id="sguide-label">플레이 도우미</span><div class="g-seg" role="group" aria-labelledby="sguide-label">
        <button type="button" data-guide="off" aria-pressed="${!guide.enabled}">끔</button>
        <button type="button" data-guide="on" aria-pressed="${guide.enabled}">켬</button>
      </div></div>` : ''}</section>
      <footer class="dlg-foot"><button type="button" class="g-btn ghost" id="shelp">${ico('help')}도움말</button>${window.SaveMove ? '<button type="button" class="g-btn ghost set-move" id="smove"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"/></svg>저장 옮기기</button>' : ''}${inApp ? '' : `<a class="g-btn ghost set-get" id="sget" href="https://github.com/qkqh6898-woohak/theia/releases/latest/download/${getFile}" target="_blank" rel="noopener" aria-label="최신 릴리즈 받기 (GitHub, ${getFile})"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>최신 릴리즈 받기</a>`}<button type="button" class="g-btn primary" id="sok">닫기</button></footer></div>`;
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
    window.TheiaInstall?.mount(modal); // web build: the home screen button
    modal.querySelector('.rw-x').onclick = $('#sok').onclick = () => { Sound.play('click'); end(); }; $('#shelp').onclick = () => { Sound.play('click'); ChessUI.manual(end); };
    if ($('#smove')) $('#smove').onclick = () => { Sound.play('click'); SaveMove.open(() => settings(from), end); };
  }
  V.chess = () => ChessUI.lobby(view);
  window.Shell = {
    ver: VER, get S() { return S; }, get prefs() { return prefs; }, save, toast, go: v => go(v), quest: w => Q.add(w), settings,
    addAdventureCard, equipAdventureCard, getAdventureCards: C.adventureCards,
  };
  const idleText = i => `골드 ${fmt(i.gold)} · 보석 ${i.gems}${i.h >= C.IDLE_MAX ? ' (가득 참)' : ''}`;
  let first = true; const tune = v => { if (v === 'chess') return; Sound.music(v === 'home' ? first ? 'lobby' : 'home' : v); if (v !== 'home') first = false; }; // every screen has its own songs; chess picks its own
  function go(v) { if (rep && v !== 'map') quitRepeat(); if (tab === 'chess' && v !== 'chess') ChessUI.leave(); tab = v; $('#app').dataset.tab = v; $('#ttl').textContent = TITLE[v] || ''; document.querySelectorAll('#nav button').forEach(b => b.toggleAttribute('aria-current', b.dataset.v === v)); view.scrollTop = 0; tune(v); V[v](); if (v !== 'home') FX.lift(view); view.querySelectorAll('[data-card]').forEach(b => b.onclick = () => tab === 'cards' ? pickKnight(b.dataset.card) : detail(b.dataset.card)); top(); }

  const wait = ms => new Promise(r => setTimeout(r, ms));
  function close() { modal.hidden = true; modal.innerHTML = ''; go(tab); }

  // small face picture of a card for the party slots
  function squadFace(c) {
    const evo = S.cards[c.id]?.evo || 0;
    return c.adventure ? cardMedia(c, false, true) : `<span class="adv-face" style="background-image:url(${art(c.id, evo)});${faceCss(c.id, evo, 1.7, 1.15)}"></span>`;
  }
  function partyStrip() {
    const box = $('#adventure-party'); if (!box) return;
    const ids = squadIds();
    box.innerHTML = Array.from({ length: 5 }, (_, i) => { const c = C.BY[ids[i]]; return c ? `<span class="on">${squadFace(c)}</span>` : '<span>자동</span>'; }).join('');
    const r = A.resonance(ids.map(id => C.BY[id].el));
    $('#adventure-reso').innerHTML = `${r ? A.chip(r) : `<small>${AT.noReso}</small>`}${ids.length < 5 ? `<small>${AT.fillShort}</small>` : ''}`;
  }
  function adventureCollection(trigger, region, initialEquipMode = true) {
    const roster = () => C.adventureCards().filter(c => Object.hasOwn(S.cards, c.id));
    let scrollTop = 0, selected = '', query = '', equipMode = initialEquipMode;
    function dismiss() {
      modal.onkeydown = null;
      modal.removeAttribute('role');
      modal.removeAttribute('aria-modal');
      modal.removeAttribute('aria-label');
      modal.hidden = true;
      modal.innerHTML = '';
      shade(false);
      partyStrip();
      trigger.focus();
    }
    function show() {
      modal.setAttribute('aria-label', '모험 파티 편성 및 기사 관리');
      modal.innerHTML = `<section class="adventure-collection adventure-squad g-frame" data-region="${region}">
        <header>
          <button type="button" class="adventure-collection-close g-btn ghost icon" aria-label="닫기">${ico('back')}</button>
          <h2 class="g-title">모험 파티</h2><small class="g-micro">보유 ${roster().length}장</small>
          <input type="search" class="adv-roster-search" placeholder="이름·속성·스킬 검색" aria-label="보유 카드 검색">
          <div class="adv-squad-mode g-seg" role="group" aria-label="카드 동작">
            <button type="button" data-adv-mode="pick">편성</button>
            <button type="button" data-adv-mode="detail">상세·육성</button>
          </div>
        </header>
        <div class="adventure-slots" aria-label="편성한 카드"></div>
        <div class="adv-squad-reso" aria-live="polite"></div>
        <div class="adventure-cards-list g-scroll"></div>
      </section>`;
      const list = modal.querySelector('.adventure-cards-list');
      const exit = modal.querySelector('.adventure-collection-close');
      const slots = modal.querySelector('.adventure-slots');
      const search = modal.querySelector('.adv-roster-search');
      const modes = [...modal.querySelectorAll('[data-adv-mode]')];
      const remove = id => {
        S.adventureTeam = S.adventureTeam.filter(ally => ally !== id);
        save();
      };
      function paint() {
        const squad = squadIds();
        const displayed = roster().filter(c => !query || `${c.name} ${c.t1} ${C.ELN[c.el]} ${c.sk} ${C.RN[c.r]}${c.loop ? ' 움직이는 그림' : ''}`.toLocaleLowerCase('ko-KR').includes(query));
        const sections = [5, 4, 3, 2, 1].map(rank => {
          const group = displayed.filter(c => c.r === rank);
          if (!group.length) return '';
          const cards = group.map(c => card(c.id, S.cards[c.id], {
            cls: 'face adventure-knight', lazy: true,
            attr: `type="button" data-adventure-card="${c.id}" ${equipMode ? `aria-pressed="${squad.includes(c.id)}"` : ''}`,
            label: `${c.name}, ${C.RN[rank]}, 레벨 ${S.cards[c.id].lv}${c.loop ? ', 움직이는 그림' : ''}`,
            tagText: equipMode && squad.includes(c.id) ? squad.indexOf(c.id) + 1 : '',
          })).join('');
          return `<section class="adventure-rarity${group.length < 4 ? ' few' : ''}" data-rank="${rank}" style="--n:${group.length}"><h3><b>${C.RN[rank]}</b><small class="g-micro">${group.length}장</small></h3><div class="adventure-grid">${cards}</div></section>`;
        }).join('');
        modes.forEach(option => option.setAttribute('aria-pressed', String((option.dataset.advMode === 'pick') === equipMode)));
        slots.innerHTML = Array.from({ length: 5 }, (_, index) => {
          const c = C.BY[squad[index]];
          return c
            ? `<button type="button" data-unpick="${c.id}" title="${escapeHtml(c.name)} 편성 해제" aria-label="${escapeHtml(c.name)} 편성 해제"><b>${index + 1}</b><span class="pic">${squadFace(c)}</span><span class="who"><strong>${escapeHtml(c.name)}</strong><small><em class="r${c.r}">${C.RN[c.r]}</em> Lv ${S.cards[c.id].lv}</small></span><i aria-hidden="true">×</i></button>`
            : `<span class="adv-empty-slot"><b>${index + 1}</b><span class="who">자동</span></span>`;
        }).join('');
        const r = A.resonance(squad.map(id => C.BY[id].el));
        modal.querySelector('.adv-squad-reso').innerHTML = `${r ? A.chip(r) : `<small>${AT.noReso}</small>`}${squad.length < 5 ? `<small>${AT.fill}</small>` : ''}`;
        const previous = list.scrollTop;
        list.innerHTML = sections || '<p class="adv-roster-empty">검색 결과가 없습니다.</p>';
        list.scrollTop = previous;
      }
      exit.onclick = dismiss;
      search.value = query;
      search.oninput = () => { query = search.value.trim().toLocaleLowerCase('ko-KR'); list.scrollTop = 0; paint(); };
      modes.forEach(option => option.onclick = () => { equipMode = option.dataset.advMode === 'pick'; paint(); });
      list.onclick = event => {
        const button = event.target.closest('[data-adventure-card]');
        if (!button) return;
        selected = button.dataset.adventureCard;
        scrollTop = list.scrollTop;
        if (equipMode) {
          if (S.adventureTeam.includes(selected)) remove(selected);
          else if (!equipAdventureCard(selected)) return toast('편성이 가득 찼어요. 위에서 기사 한 명을 빼 주세요.');
          Sound.play('click');
          paint();
          list.querySelector(`[data-adventure-card="${selected}"]`)?.focus({ preventScroll: true });
        } else {
          modal.setAttribute('aria-label', `${C.BY[selected].name} 상세`);
          detail(selected, show);
        }
      };
      slots.onclick = event => {
        const slot = event.target.closest('[data-unpick]');
        if (slot) {
          remove(slot.dataset.unpick);
          paint();
          (slots.querySelector('[data-unpick]') || search).focus({ preventScroll: true });
        }
      };
      paint();
      list.scrollTop = scrollTop;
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
        const buttons = [...modal.querySelectorAll('button:not(:disabled), input:not(:disabled)')];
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
    const flip = (o, cls, i, tagText, extra = '') => `<div class="c3 ${cls} r${o.r} got-${o.got}" style="--i:${i}"><div class="c3i">${card(o.id, null, { show: 1, plain: 1, cls: extra, tag: 'div', tagText })}<span class="bk"></span></div></div>`;
    const hall = r => `<div class="rs-hall b${r}" aria-hidden="true"></div>`;
    modal.innerHTML = `${hall(best)}<div class="s3 b${best}" style="--n:${n}"><div class="flo"><i></i><i></i><i></i></div><div class="pil"></div><div class="orb">${out.map((o, i) => `<span class="ob" style="--i:${i}"><span class="bk"></span><span class="bk in"></span></span>`).join('')}</div><p class="dim">터치로 건너뛰기</p></div>`;
    Sound.music('reveal'); Sound.play(best === 3 ? 'up3' : 'up2'); await tap(2500);
    const got = A.gotLabels(out, S), left = A.pityLeft(S);
    for (const o of out.filter(o => o.r === 3)) {
      const c = C.BY[o.id];
      if (Stage.solid(o.id)) { modal.innerHTML = `${hall(3)}<div class="s3 b3 in3"><div class="flo"><i></i><i></i><i></i></div><div class="rs-plate"><small>${c.t2}</small><h2>${c.name}</h2><div class="rs-chips">${rankChip(c)}${elChip(c)}</div></div><p class="dim">좌우로 밀어 회전 · 터치로 계속</p></div>`; Stage.figure(modal.querySelector('.s3'), o.id, 1); Sound.play('item'); await tap(8000); }
      modal.innerHTML = `${hall(3)}<div class="rays"></div><div class="reveal rs-one"><h2>SSR 등장!</h2><div class="big">${flip(o, 'fly', 0)}</div><p class="dim">터치로 계속</p></div>`;
      Sound.play('up3'); await tap(5200);
    }
    const added = out.filter(o => o.got === 'new'), title = !added.length ? '소환 결과' : n === 1 ? `${C.BY[added[0].id].name} · 체스 지휘관으로 쓸 수 있어요` : '새 기사는 체스 지휘관으로 쓸 수 있어요';
    modal.innerHTML = `${hall(best)}<div class="reveal rs-result"><h2>${title}</h2><p class="rs-sum g-num"><span>${A.gotSummary(out)}</span><span>SSR 확정까지 <b>${left}회</b> (${S.pity}/${A.PITY})</span></p><div class="grid ${n > 1 ? 'ten' : ''}" >${out.map((o, i) => flip(o, 'turn', i, got[i], n > 1 ? 'face' : '')).join('')}</div><div class="acts">${added.length ? '<button type="button" class="g-btn" id="toChess">체스로</button>' : ''}<button type="button" class="g-btn primary" id="ok">확인</button></div></div>`;
    $('#ok').onclick = close; if ($('#toChess')) $('#toChess').onclick = () => { modal.hidden = true; modal.innerHTML = ''; ChessUI.tab = 'solo'; go('chess'); }; busy = false;
  }

  // the revealed card leans toward the finger
  modal.addEventListener('pointermove', e => { const c = modal.querySelector('.fly'); if (!c) return; if (FX.reduced) return; const r = View.box(c), [mx, my] = View.at(e), k = v => Math.max(-1, Math.min(1, v)); c.style.setProperty('--ry', k((mx - r.left) / r.width * 2 - 1) * 22 + 'deg'); c.style.setProperty('--rx', k((my - r.top) / r.height * 2 - 1) * -16 + 'deg'); });

  function detail(id, backToCollection) {
    const c = C.BY[id], o = S.cards[id]; let show = o ? o.evo : 0, solid = !c.adventure && Stage.solid(id) ? 1 : 0; modal.hidden = false;
    const draw = (focus = '#x') => {
      const playing = modal.querySelector('.rs-art > video.adv-media'); // a redraw (a level up) keeps the loop running where it was
      modal.innerHTML = `<section class="rs rs-detail"><button class="g-btn icon rs-x" id="x" aria-label="${backToCollection ? '보유 기사로 돌아가기' : '닫기'}">${backToCollection ? ico('back') : '✕'}</button><div class="rs-center">${knightStage(c, o, show, solid)}</div><div class="info rs-side g-panel flat">${knightInfo(c, o, show)}</div></section>`;
      const again = playing && modal.querySelector('.rs-art > video.adv-media');
      if (again && again.getAttribute('src') === playing.getAttribute('src')) again.replaceWith(playing);
      $('#x').onclick = backToCollection || close;
      bindKnight(modal, id, show, { solid: v => { solid = v; draw('[data-rs-solid]'); }, show: v => { show = v; draw('#swap'); }, grown: sel => { if (sel === '#swap') show = 1; draw(sel); modal.querySelector('.g-stats')?.classList.add('grew'); }, report: () => dossier(id, () => draw('#report')) });
      if (backToCollection) (modal.querySelector(`${focus}:not(:disabled)`) || $('#x')).focus({ preventScroll: true });
    };
    draw(); FX.detail();
  }

  // ---- battle ----
  // els: hero or foe -> the figure in the scene (hits, numbers). party: hero -> its chip and skill button in the dock.
  let clock = 0, acc = 0, hold = 0, els = new Map(), party = new Map();
  // every knight has a transparent standing picture in assets/stand (assets/chibi are the chess pieces); so do the adventure cards listed in stand-assets.js. A forged card with its own picture brings its figure along (standArt, made by card-stand.js); when the picture gives none, it stands as a framed card
  const CUTOUT = new Set('adm argo ass astraea atalan athena aulen bellona calypso electra elf eng enyo flame flo freya fw galatea hecate hestia ice iris mage merkan naiad naura nyx persephone pri puppet pyra sea selene seraph sky star tethys urania zephyra'.split(' '));
  const STAND = new Set(window.TheiaStandAssets || []);
  const isVideo = c => String(c.mediaType || '').startsWith('video/') || /\.(webm|mp4)$/i.test(c.art || '');
  function figure(u) { // the idle loops are thumbnail sized, so the large figure uses the still painting
    const own = u.c.adventure ? (String(u.c.art || '').match(/custom-cards\/([\w-]+)\.webp$/) || [])[1] || u.id : u.id; // a forged card keeps the figure of the picture it was made from
    const made = u.c.adventure && mediaUrl(u.c.standArt), cut = made || (u.c.adventure ? STAND.has(own) : CUTOUT.has(own));
    const pic = cut ? `<img class="adv-media" src="${made || `assets/stand/${own}.webp`}" alt="" draggable="false">`
      : u.c.adventure ? cardMedia(isVideo(u.c) ? { ...u.c, motion: '' } : u.c, isVideo(u.c), false)
      : `<img class="adv-media" src="${art(u.id, u.evo)}" alt="" draggable="false">`;
    return `<div class="ally ${cut ? 'is-cut' : 'is-card'}" data-element="${u.el}" style="--i:${u.i}"><span class="ally-art">${pic}</span></div>`;
  }
  const facePic = (u, z, a, t, animate) => u.c.adventure ? `<span class="pic">${cardMedia(u.c, animate, false)}</span>`
    : `<span class="pic" style="background-image:url(${art(u.id, u.evo)});${faceCss(u.id, u.evo, z, a, t)}"></span>`;
  const shortName = c => c.name.trim().split(/\s+/).at(-1); // '선봉 기사 메이브' -> '메이브'; the button label keeps the full name
  let openingBattle = false;
  // Auto-repeat of a cleared stage: the same battle played again and again through start() and result(), so every run pays exactly
  // what a normal one does. rep = { st, n, i: the run in progress, won, lost, gold, gems, souls, off: no further run, t: timer of the next run }
  let rep = null;
  function startRepeat(st, n) {
    if (B || openingBattle || rep || st >= S.cleared) return;
    rep = { st, n, i: 0, won: 0, lost: 0, gold: 0, gems: 0, souls: 0, off: false, t: 0 };
    Sound.play('click'); start(st);
  }
  function nextRun(b, ms = A.REPEAT_GAP) { // an open window holds the next run back, as it holds a battle
    rep.t = setTimeout(() => {
      if (!rep || rep.off || B !== b) return;
      if (!modal.hidden) return nextRun(b, 300);
      const st = rep.st; stop(); start(st);
    }, ms);
  }
  const repeatSum = r => `자동 반복 ${r.won + r.lost}판 · ${r.won}승`;
  function quitRepeat() { // left before the end: what was won so far is already saved
    const r = rep; rep = null; clearTimeout(r.t); if (B) stop();
    if (r.won + r.lost) toast(`${repeatSum(r)} · 골드 +${fmt(r.gold)}${r.gems ? ` · 보석 +${r.gems}` : ''}${r.souls ? ` · 영혼석 +${r.souls}` : ''}`, 3200);
  }
  async function start(st) {
    if (B || openingBattle) return;
    openingBattle = true;
    try { await window.TheiaCardForge?.ready; }
    catch (error) { console.warn('모험 카드 불러오기 실패', error); }
    finally { openingBattle = false; }
    if (tab !== 'map' || B) return;
    modal.hidden = true;
    const D = C.draw(S, st, TIER, X.ODDS, Math.random);
    B = new C.Battle(D, st, Math.random);
    if (rep) rep.i++;
    B.auto = Boolean(rep || prefs.advAuto); // a repeat casts by itself; the saved setting is left as it is
    const reso = A.resonate(B);
    fight.hidden = false;
    shade(true);
    fight.style.backgroundImage = `url(assets/bg/bg${B.stage.bg}.webp)`;
    fight.innerHTML = `
      <div class="hud">
        <button class="g-btn" id="quit">${ico('back')}나가기</button>
        <div class="adv-hud-title"><span id="adventure-wave" class="g-micro gold"></span><b>${st + 1}. ${B.stage.n}</b></div>
        ${rep ? `<div id="adv-rep-hud"><span class="g-num" role="status">자동 반복 <b>${rep.i}/${rep.n}</b></span><button type="button" class="g-btn" id="adv-rep-stop" aria-label="자동 반복 그만">그만</button></div>` : ''}
        <button type="button" class="g-btn" id="adv-automatic" aria-label="자동 스킬">자동 스킬</button>
        <div class="g-seg adv-speed" role="group" aria-label="전투 속도">${[1, 2, 3].map(n => `<button type="button" data-speed="${n}" aria-label="${n}배속">×${n}</button>`).join('')}</div>
        <button class="g-btn icon" id="aset" aria-label="설정"><svg class="icon" aria-hidden="true"><use href="#i-gear"/></svg></button>
      </div>
      <div class="adv-field">
        <div class="adv-allies" aria-hidden="true">${B.A.map(figure).join('')}</div>
        <div class="foes"></div>
      </div>
      ${reso ? `<div class="adv-reso-on" role="status">${A.chip(reso)}</div>` : ''}
      <div class="units">
        <div class="adv-chips" aria-hidden="true">${B.A.map(u => `
          <div class="adv-chip r${u.c.r}" data-element="${u.el}">${facePic(u, 1.7, 1.2, .45, false)}<span class="adv-chip-name">${escapeHtml(shortName(u.c))}</span><span class="bar"><i></i></span><span class="bar g"><i></i></span></div>`).join('')}
        </div>
        <div class="adv-skills" role="group" aria-label="기사 스킬 ${B.A.length}개">${B.A.map(u => `
          <button type="button" class="unit" data-u="${u.i}" data-element="${u.el}" data-card-id="${u.id}" aria-label="${escapeHtml(u.c.name)}" title="${escapeHtml(u.c.sk)}">${facePic(u, 1.9, 1, .5, true)}<span class="adv-el">${ico('t-' + u.el)}</span></button>`).join('')}
        </div>
      </div>`;
    els = new Map(); party = new Map();
    const figures = fight.querySelectorAll('.ally'), chips = fight.querySelectorAll('.adv-chip');
    fight.querySelectorAll('.unit').forEach((btn, i) => {
      const u = B.A[i];
      els.set(u, figures[i]);
      party.set(u, { btn, chip: chips[i] });
      btn.onclick = chips[i].onclick = () => {
        if (hold <= 0 && modal.hidden && B && B.skill(u)) flush();
      };
    });
    const autoSkill = $('#adv-automatic');
    const markAuto = () => {
      autoSkill.setAttribute('aria-pressed', String(B.auto));
      autoSkill.innerHTML = `자동 스킬 <b>${B.auto ? '켬' : '끔'}</b>`;
    };
    autoSkill.onclick = () => {
      B.auto = !B.auto;
      prefs.advAuto = Number(B.auto);
      markAuto();
      save();
      paint();
    };
    markAuto();
    autoSkill.hidden = Boolean(rep);
    fight.querySelector('.adv-reso-on')?.addEventListener('animationend', e => { if (e.target === e.currentTarget) e.target.remove(); });
    if (rep) $('#adv-rep-stop').onclick = () => { // this battle goes on as a normal one, and no other follows
      if (!rep) return;
      rep.off = true; B.auto = Boolean(prefs.advAuto); Sound.play('click');
      $('#adv-rep-hud').remove(); autoSkill.hidden = false; markAuto(); paint();
      toast('이번 전투까지만 하고 멈춰요.');
    };
    fight.querySelectorAll('[data-speed]').forEach(b => b.onclick = () => { prefs.cs = prefs.speed = +b.dataset.speed; save(); Sound.play('click'); paint(); }); // the same value the settings window writes
    $('#aset').onclick = () => settings(); $('#quit').onclick = () => { if (rep) quitRepeat(); else stop(); go('map'); };
    acc = 0; hold = 0; flush(); clock = performance.now(); timer = requestAnimationFrame(loop);
  }
  const shade = on => document.querySelectorAll('#top,#view,#nav').forEach(e => { e.inert = on; });
  function stop() { clearTimeout(rep?.t); shade(false); cancelAnimationFrame(timer); B = null; fight.hidden = true; fight.innerHTML = ''; els.clear(); party.clear(); }
  document.addEventListener('keydown', event => {
    if (!B || B.over || !modal.hidden || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    if (/^[1-5]$/.test(event.key)) {
      party.get(B.A[Number(event.key) - 1])?.btn.click();
      event.preventDefault();
    }
  });
  function loop(t) {
    if (!B) return; if (!modal.hidden) { clock = t; timer = requestAnimationFrame(loop); return; } const dt = Math.min(.25, Math.max(0, (t - clock) / 1000)); clock = t;
    if (hold > 0) hold -= dt * (prefs.speed > 1 ? 1.6 : 1); else { acc += dt * prefs.speed; while (acc >= .05 && B && !B.over && hold <= 0) { acc -= .05; B.step(.05); flush(); } }
    if (B) { paint(); if (B.over && hold <= 0) return result(); timer = requestAnimationFrame(loop); }
  }
  function paint() {
    const canCast = hold <= 0 && B.B.some(u => u.hp > 0);
    const speed = fight.querySelector('.adv-speed');
    if (speed && speed.dataset.on !== String(prefs.speed)) { speed.dataset.on = prefs.speed; speed.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.speed === prefs.speed))); }
  
    for (const [u, e] of els) {
      const mine = party.get(u), all = mine ? [e, mine.chip, mine.btn] : [e], mark = (k, on) => all.forEach(x => x.classList.toggle(k, on));
      const b = (mine?.chip ?? e).querySelectorAll('.bar i');
      b[0].style.transform = 'scaleX(' + u.hp / u.max + ')';
      b[1].style.transform = 'scaleX(' + u.g / 100 + ')';
      mark('dead', u.hp <= 0);
      mark('stun', u.stun > 0);
      mark('low', u.hp > 0 && u.hp < u.max * .3);
      if (u.side) { const n = e.querySelector('.adv-hp'), v = fmt(Math.ceil(u.hp)); if (n && n.textContent !== v) n.textContent = v; continue; }
  
      const { btn } = mine, energy = String(Math.round(u.g));
      if (btn.dataset.g !== energy) { btn.dataset.g = energy; btn.style.setProperty('--e', energy); }
      const charged = B.ready(u);
      const ready = charged && canCast;
      const label = u.hp <= 0 ? `${u.c.name}, 전투 불능`
        : ready ? `${u.c.name}, ${u.c.sk} 사용 가능`
          : charged ? `${u.c.name}, 스킬 충전 완료` : `${u.c.name}, 스킬 충전 ${Math.round(u.g)}%`;
      mark('rdy', charged);
      if (btn.getAttribute('aria-label') !== label) btn.setAttribute('aria-label', label);
      const disabled = String(!ready);
      if (btn.getAttribute('aria-disabled') !== disabled) btn.setAttribute('aria-disabled', disabled);
      mark('sh', u.sh > 0);
    }
  }
  function at(e) { const a = View.box(e.querySelector(':scope > img') || e), /* foes: the picture, not the name tag above it */ f = View.box(fight); return [a.left - f.left + a.width / 2, a.top - f.top + a.height * .4]; }
  function add(cls, x, y, txt, style = '') { const n = document.createElement('div'); n.className = cls; n.style.cssText = `left:${x}px;top:${y}px;${style}`; if (txt) n.textContent = txt; fight.append(n); setTimeout(() => n.remove(), 900); }
  const kick = FX.unit;
  const SKILL_VISUAL = {
    aoe: 'wave', nuke: 'slash', multi: 'volley', shield: 'ward', heal: 'renew', bless: 'renew',
    cosmos: 'orbit', exec: 'slash', weaken: 'wave', stun: 'ward',
  };
  function skillCut(unit) {
    const c = unit.c;
    const cut = document.createElement('div');
    cut.className = 'cut adv-cut';
    cut.dataset.element = unit.el;
    cut.dataset.visual = SKILL_VISUAL[c.k] || 'wave';
    cut.setAttribute('aria-label', `${c.name} · ${c.sk}`);
    const portrait = c.adventure ? bigMedia(c, true)
      : `<span class="adv-cut-still" style="background-image:url(${art(unit.id, unit.evo)});${faceCss(unit.id, unit.evo, 1.15, .2)}"></span>`;
    const custom = mediaMarkup(c.skillMotion, c.skillMotionType, { animate: true, once: true });
    cut.innerHTML = `<span class="adv-cut-art" aria-hidden="true">${portrait}</span>
      <span class="adv-cut-rays" aria-hidden="true"></span>
      ${custom ? `<span class="adv-cut-effect" aria-hidden="true">${custom}</span>` : ''}
      <span class="adv-cut-caption"><small>${escapeHtml(c.name)}</small><strong>${escapeHtml(c.sk)}</strong></span>`;
    fight.querySelectorAll('.cut').forEach(node => node.remove());
    fight.append(cut);
    setTimeout(() => cut.remove(), 1050);
  }
  function flush() {
    const L = B.ev.splice(0);
    for (const v of L) {
      if (v.t === 'wave') { Sound.music(B.B.some(u => u.boss) ? 'boss' : 'monster');
        $('#adventure-wave').textContent = `${B.B.some(u => u.boss) ? '보스 · ' : ''}${v.n + 1}/${B.stage.w.length} 웨이브`;
        for (const u of [...els.keys()]) if (u.side) els.delete(u);
        const box = fight.querySelector('.foes'); box.dataset.n = B.B.length; box.innerHTML = B.B.map(u => `<div class="foe ${u.boss ? 'boss' : ''}" data-foe="${u.id}"><div class="foe-tag"><div class="nm"><span class="adv-element" role="img" aria-label="${C.ELN[u.el]} 속성">${ico('t-' + u.el)}</span><span>${u.c.n}</span><b class="adv-hp g-num"></b></div><div class="bar"><i></i></div><div class="bar g"><i></i></div></div><img src="assets/monsters/m_${u.id}.webp" alt=""></div>`).join('');
        [...box.children].forEach((e, i) => els.set(B.B[i], e)); const w = document.createElement('div'); w.className = 'wv'; w.textContent = B.B[0].boss ? '보스전!' : `${v.n + 1}웨이브`; fight.append(w); setTimeout(() => w.remove(), 1300); hold = .8;
      }
      if (v.t === 'hit') {
        const e = els.get(v.b), a = els.get(v.a); if (!e) continue; const [x, y] = at(e), jx = (Math.random() - .5) * 46;
        add('num ' + (v.b.side ? (v.crit || v.m > 1 ? 'c' : v.m < 1 ? 'w' : '') : 'e'), x + jx, y + (Math.random() - .5) * 34, fmt(v.d)); kick(e, 'shk'); if (a && !v.sk) kick(a, 'atk', 230);
         Sound.play(v.crit ? 'crit' : 'hit');
      }
      if (v.t === 'heal' && v.d) { const e = els.get(v.b), [x, y] = at(e); add('num h', x, y, '+' + fmt(v.d)); Sound.play('heal'); }
      if (v.t === 'skill') {
        const u = v.u;
        Sound.play('skill', { el: u.el });
        if (!u.side) {
          skillCut(u);
          hold = Math.max(hold, .8);
        } else {
          kick(els.get(u), 'shk');
          toast(`${u.c.n} 전체기!`);
        }
      }
      if (v.t === 'die') Sound.play('die');
      if (v.t === 'end') hold = 1;
    }
    paint();
  }
  function result() {
    const win = B.over === 'win', st = B.st, r = C.reward(S, st, win);
    if (win) Q.add('adv'); save();
    if (rep) { rep[win ? 'won' : 'lost']++; rep.gold += r.gold; rep.gems += r.gems; rep.souls += r.souls; }
    Sound.music('none');
    Sound.play(win ? 'win' : 'lose'); { const b = B; setTimeout(() => { if (B === b && b && b.over && tab === 'map') Sound.music(win ? 'champion' : 'result'); }, 1400); }
    showResult(r, win);
  }
  function showResult(r, win) { // drawn twice when a repeat is stopped between two runs; the reward is paid once, in result()
    const st = B.st;
    const next = win && st + 1 < C.STAGES.length;
    const hero = win ? B.A.find(u => u.hp > 0) ?? B.A[0] : null;
    const finalClear = win && st === C.STAGES.length - 1 && r.first;
    const title = finalClear ? '왕국을 지켜 냈어요!' : win ? '승리' : '패배';
    const going = Boolean(rep && win && !rep.off && rep.i < rep.n), done = going ? null : rep; // going: another run follows by itself
    if (!going) rep = null;
    const sum = done || r, foe = A.counter(st); // the end of a repeat shows what all its runs brought
    const rewards = [
      ['gold', '골드', sum.gold],
      ['gem', '보석', sum.gems],
      ['soul', '영혼석', sum.souls],
    ].filter(([, , n]) => n > 0).map(([icon, name, n]) =>
      `<li class="g-chip"><span role="img" aria-label="${name}">${ico('cur-' + icon, 'cur-' + icon)}</span><b>+${fmt(n)}</b></li>`
    ).join('');
  
    const d = document.createElement('section');
    d.className = `res adv-result${hero ? ' adv-has-hero' : ''}${win ? '' : ' adv-loss'}`;
    d.dataset.outcome = win ? 'win' : 'loss';
    d.setAttribute('aria-labelledby', 'adv-result-title');
    d.innerHTML = `
      <div class="adv-copy g-frame">
        <header>
          <p class="adv-stage g-micro">STAGE ${String(st + 1).padStart(2, '0')} · ${B.stage.n}</p>
          <h2 id="adv-result-title">${title}</h2>
        </header>
        <ul class="adv-rewards" aria-label="획득 보상">${rewards}</ul>
        ${r.first ? '<p class="adv-first">최초 클리어 보상 포함</p>' : ''}
        ${going ? `<p class="adv-first adv-rep-line" role="status"><b>자동 반복 ${rep.i}/${rep.n}</b>곧 다음 전투를 시작해요</p>` : ''}
        ${done ? `<p class="adv-first adv-rep-line"><b>${repeatSum(done)}</b>${win ? '모두 합친 보상이에요' : '모두 합친 보상 · 져서 멈췄어요'}</p>` : ''}
        ${win ? '' : `<p class="adv-tip"><b>잃은 것은 없어요. 위로 골드 +${fmt(r.gold)}</b><span>주요 적은 ${C.ELN[foe.foe]} 속성 · <em class="el-${foe.best}">${C.ELN[foe.best]} 속성</em>이 강해요</span>${done ? '' : `<span>${AT.lose}</span>`}</p>`}
        ${going ? '<div class="adv-actions adv-going"><button type="button" class="g-btn lg" id="adv-rep-halt">그만</button></div></div>' : `<div class="adv-actions">
          <button type="button" class="g-btn primary lg" id="r2">${win ? (next ? '다음 스테이지' : '왕국으로') : '기사 육성'}</button>
          <button type="button" class="g-btn" id="r1">재도전</button>
          <button type="button" class="g-btn" id="r3">${win ? '기사 육성' : '왕국으로'}</button>
          <button type="button" class="g-btn ghost" id="r4">지도로</button>
        </div>
      </div>`}
      ${hero ? `<figure class="adv-hero" ${hero.c.adventure ? '' : `style="background-image:url(${art(hero.id, hero.evo)});${faceCss(hero.id, hero.evo, 1.2, 1.02, .35)}"`}>
        ${hero.c.adventure ? bigMedia(hero.c) : ''}
        <figcaption><small>대표 기사</small><strong>${escapeHtml(hero.c.name)}</strong></figcaption>
      </figure>` : ''}`;
  
    fight.querySelectorAll('.hud, .units').forEach(node => { node.inert = true; });
    fight.append(d);
    if (going) {
      nextRun(B);
      const halt = $('#adv-rep-halt');
      halt.onclick = () => { clearTimeout(rep.t); rep.off = true; Sound.play('click'); d.remove(); showResult(r, win); };
      halt.focus({ preventScroll: true });
      return;
    }
    const openAdventureTraining = () => {
      go('map');
      adventureCollection($('#adventure-cards'), C.STAGES[st].bg, false);
    };
    $('#r1').onclick = () => { stop(); start(st); };
    $('#r4').onclick = () => { stop(); go('map'); };
    $('#r2').onclick = () => {
      stop();
      if (!win) openAdventureTraining();
      else if (next) start(st + 1);
      else go('home');
    };
    $('#r3').onclick = () => { stop(); if (win) openAdventureTraining(); else go('home'); };
    $('#r2').focus({ preventScroll: true });
  }

  $('#nav').onclick = e => { const v = e.target.closest('[data-v]')?.dataset.v; if (v) { Sound.play('click'); go(v); } };
  $('#bk').innerHTML = ico('back'); $('#bk').onclick = () => { Sound.play('click'); if (tab === 'chess') ChessUI.leave(); go('home'); };
  setInterval(() => { const e = $('#idle'); if (e && !B) { const i = C.idle(S, Date.now()); e.textContent = idleText(i); } if (tab === 'home') idleBadge(); }, 5000);
  load();
  window.TheiaCardForge?.ready.then(() => {
    let changed = false;
    for (const c of C.adventureCards()) {
      if (!c.adventure || Object.hasOwn(S.cards, c.id)) continue;
      syncAdventureCard(c);
      changed = true;
    }
    if (changed) save();
  }).catch(error => console.warn('저장한 모험 카드 읽기 실패', error));
  Sound.init(() => prefs); go('home'); top(); if (window.Net && (Net.invited || Net.broken || ChessUI.waiting)) { ChessUI.tab = 'duo'; go('chess'); } // came in through a friend's link
}
