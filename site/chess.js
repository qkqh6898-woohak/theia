// Auto-battler rules: shop, stars, traits, items, 7 bots, hex combat. No DOM (chess-sim.js tests it in Node).
(function (root) {
  const Core = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Core;
  const COLS = 6, ROWS = 3, BENCH = 8, MAXLV = 10;
  const CLS = { flame: 'knight', ice: 'knight', pri: 'knight', mage: 'mage', star: 'mage', puppet: 'mage', fw: 'archer', elf: 'archer', eng: 'archer', sea: 'healer', flo: 'healer', seraph: 'healer', adm: 'raider', sky: 'raider', ass: 'raider',
    naura: 'archer', pyra: 'archer', hestia: 'healer', iris: 'mage', argo: 'knight', merkan: 'healer', tethys: 'mage', zephyra: 'knight', electra: 'raider', aulen: 'mage', enyo: 'raider', naiad: 'healer', atalan: 'raider', urania: 'mage', galatea: 'archer', athena: 'knight', selene: 'archer', bellona: 'raider', nyx: 'knight', hecate: 'healer' };
  // group sizes differ on purpose: court 10, temple 8, forge 5, sage 4, merc 3
  const GRP = Object.fromEntries(Object.entries({
    court: 'ice zephyra flo merkan star aulen adm galatea elf nyx',
    temple: 'pyra hestia tethys naiad athena seraph bellona hecate',
    forge: 'eng naura argo electra atalan',
    sage: 'iris mage urania selene',
    merc: 'ass enyo flame'
  }).flatMap(([g, l]) => l.split(' ').map(id => [id, g])));
  const TIER = { ice: 1, eng: 1, ass: 1, mage: 2, flo: 2, adm: 3, star: 3, elf: 4, flame: 4, seraph: 5,
    naura: 1, pyra: 1, hestia: 1, iris: 1, argo: 2, merkan: 2, tethys: 2, zephyra: 2, electra: 2, aulen: 3, enyo: 3, naiad: 3, atalan: 3, urania: 3, galatea: 4, athena: 4, selene: 4, bellona: 5, nyx: 5, hecate: 5 }; // chess price step, apart from the card rarity
  const UNIQ = { seraph: 'wing', bellona: 'spark', nyx: 'veil', hecate: 'road' }; // one-knight traits of the 5-cost knights
  const EMB = { ag: ['raider'], bg: ['archer'], cg: ['knight'], dg: ['sage'], eg: ['temple'], fg: ['court'], gg: ['court', 'temple'] }; // emblems: the wearer also counts for this trait
  const CN = { knight: '방패기사',  mage: '마도사',  archer: '장궁병',  healer: '치유술사',  raider: '그림자' };
  const COST = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 }, POOL = { 1: 29, 2: 22, 3: 18, 4: 12, 5: 10 }, POOL2 = { 1: 72, 2: 66, 3: 54, 4: 40, 5: 30 };
  const BASE = { 1: [52, 620], 2: [60, 720], 3: [70, 840], 4: [82, 975], 5: [94, 1110] }, SM = [0, 1, 1.75, 3.1];
  const CM = { knight: { a: .85, h: 1.4, rg: 1, iv: 1.1, m: 80 }, raider: { a: 1.12, h: 1.0, rg: 1, iv: .85, m: 60 }, mage: { a: .9, h: .78, rg: 3, iv: 1.15, m: 60 }, archer: { a: 1, h: .76, rg: 4, iv: .85, m: 70 }, healer: { a: .8, h: .98, rg: 3, iv: 1.1, m: 70 } };
  const U = Object.fromEntries(Core.CARDS.map(c => [c.id, { ...c, r: TIER[c.id], cls: CLS[c.id], grp: GRP[c.id], uq: UNIQ[c.id] || null, cost: COST[TIER[c.id]] }]));
  // at: knights needed per step, c: what every step shares, d: one line per step
  const TRAITS = {
    merc: { n: '발할라', at: [2, 3], c: '승리 시 골드 · 연패를 끊으면 패배당 1골드', d: ['승리 골드 +1 · 연패 보너스 최대 3', '승리 골드 +2 · 연패 보너스 최대 6'] },
    court: { n: '카멜롯', at: [3, 5, 7, 10], c: '전투 시작 시 카멜롯과 그 옆 아군 보호막', d: ['최대 체력의 10%', '최대 체력의 18%', '최대 체력의 32%', '최대 체력의 60% · 카멜롯 공격력 +40%'] },
    sage: { n: '성좌회', at: [2, 4], c: '4초마다 아군 전체 스킬 게이지 충전', d: ['게이지 15%', '게이지 40%'] },
    temple: { n: '기사', at: [2, 4, 6, 8], c: '이 진영의 기사가 쓰러지면 살아 있는 아군이 체력을 회복해요.', d: ['체력 7%', '체력 14%', '체력 24%', '체력 45% · 이 진영 최대 체력 +35%'] },
    forge: { n: '키클롭스', at: [3, 5], c: '아군 장착 아이템마다 공격력·체력 증가', d: ['아이템당 +4%', '아이템당 +10%'] },
    fire: { n: '불', at: [2, 4, 6], c: '불 기사 강화 · 맞은 적 3초 화상', d: ['공격력 +15% · 1초마다 최대 체력 1% 피해', '공격력 +40% · 1초마다 최대 체력 1.5% 피해', '공격력 +75% · 1초마다 최대 체력 2.5% 피해'] },
    water: { n: '물', at: [3, 6], c: '아군 전체가 받는 피해 감소', d: ['-12%', '-28%'] },
    wind: { n: '바람', at: [2, 4, 6], c: '바람 기사 공격 속도 증가', d: ['+25%', '+55%', '+100%'] },
    light: { n: '빛', at: [2, 4, 6], c: '전투 시작 시 아군 전체에 보호막', d: ['최대 체력의 10%', '최대 체력의 23%', '최대 체력의 42%'] },
    dark: { n: '어둠', at: [2, 4, 6], c: '어둠 기사 강화 · 약한 적 처형(보스 제외)', d: ['치명타 확률 +20% · 체력 8% 밑 적 처형', '치명타 확률 +40% · 체력 13% 밑 적 처형', '치명타 확률 +65% · 체력 20% 밑 적 처형'] },
    knight: { n: '방패기사', at: [2, 4, 6], c: '방패기사가 받는 피해 감소', d: ['-18%', '-30%', '-45%'] },
    mage: { n: '마도사', at: [2, 4, 6], c: '마도사의 스킬 피해 증가', d: ['+40%', '+85%', '+150%'] },
    archer: { n: '장궁병', at: [2, 4, 6], c: '장궁병의 공격 속도 증가', d: ['+25%', '+65% · 사거리 +1', '+120% · 사거리 +1'] },
    healer: { n: '치유술사', at: [3, 5], c: '1초마다 아군 전체 체력 회복', d: ['2%', '4%'] },
    raider: { n: '그림자', at: [2, 4, 6], c: '전투 시작 시 적 뒤로 도약(후열 우선)', d: ['1명 도약 · 공격력 +12%', '2명 도약 · 공격력 +25%', '3명 도약 · 공격력 +50%'] },
    wing: { n: '불새의 깃', uq: 1, at: [1], c: '', d: ['프시케가 살아 있으면 처음 쓰러진 아군 1명이 체력 35%로 부활'] },
    spark: { n: '군신의 창', uq: 1, at: [1], c: '', d: ['적 처치마다 공격력 +15%(최대 5회)'] },
    veil: { n: '밤의 장막', uq: 1, at: [1], c: '', d: ['체력 절반 미만 시 보호막 20%(1회)'] },
    road: { n: '길의 횃불', uq: 1, at: [1], c: '', d: ['전투 시작 시 아군 전체 스킬 게이지 25% 충전'] }
  };
  // a..d are parts; two parts on one unit fuse into a finished item
  const ITEMS = {
    a: { n: '장검', d: '공격력 +15%' }, b: { n: '활시위', d: '공격 속도 +15%' }, c: { n: '강철판', d: '받는 피해 -12%' }, d: { n: '룬석', d: '스킬 효과 +20%' }, e: { n: '투사의 허리띠', d: '체력 +20%' }, f: { n: '사냥꾼 장갑', d: '치명타 확률 +15%' },
    aa: { n: '용살검', d: '공격력 +30% · 일반 공격 시 대상 최대 체력의 3%만큼 추가 피해(보스에겐 약함)' }, ab: { n: '벼락 단검', d: '공격력 +15% · 공격 속도 +15% · 3번째 공격마다 인접한 적 최대 2명도 공격' }, ac: { n: '거인의 심장', d: '공격력 +15% · 체력 +40%' }, ad: { n: '핏빛 송곳니', d: '공격력 +15% · 입힌 피해의 30%만큼 체력 회복' }, ae: { n: '거신의 도끼', d: '공격력 +15% · 체력 +20% · 일반 공격에 내 최대 체력의 2%만큼 추가 피해' }, af: { n: '처형자의 검', d: '공격력 +15% · 치명타 확률 +15% · 치명타 피해 +40%' },
    bb: { n: '질풍궁', d: '공격 속도 +45% · 사거리 +1 · 맞은 적의 체력 회복 -40%(5초)' }, bc: { n: '가시 갑옷', d: '받는 피해 -15% · 받은 일반 공격 피해의 30% 반사' }, bd: { n: '폭풍의 지팡이', d: '공격 속도 +15% · 공격할 때마다 +7% (중첩)' }, be: { n: '파수꾼의 활', d: '공격 속도 +15% · 체력 +20% · 적을 쓰러뜨리면 체력 25% 회복' }, bf: { n: '질주의 장갑', d: '공격 속도 +25% · 치명타 확률 +25% · 맞은 적이 받는 피해 +10%(3초)' },
    cc: { n: '불굴의 갑주', d: '받는 피해 -35%' }, cd: { n: '불사조의 깃털', d: '사망 시 체력 45%로 1회 부활' }, ce: { n: '수정 방패', d: '받는 피해 -12% · 체력 +20% · 체력이 절반 밑이면 보호막 20% (1회)' }, cf: { n: '은빛 망토', d: '받는 피해 -12% · 치명타 확률 +15% · 일반 공격을 20% 확률로 피함' },
    dd: { n: '별빛 마도서', d: '스킬 효과 +60% · 전투 시작 시 스킬 게이지 50% 충전' }, de: { n: '생명의 서', d: '스킬 효과 +20% · 체력 +20% · 스킬을 쓸 때 체력 15% 회복' }, df: { n: '자수정 건틀릿', d: '스킬 효과 +20% · 치명타 확률 +15% · 스킬에 맞은 적의 공격력 25% 감소(3초)' },
    ee: { n: '심장의 허리띠', d: '체력 +50% · 1초마다 체력 1.5% 회복' }, ef: { n: '도전자의 투구', d: '체력 +20% · 치명타 확률 +15% · 전투 시작 후 8초간 공격력 +25%' }, ff: { n: '승부사의 장갑', d: '치명타 확률 +40% · 치명타 피해 +25%' },
    g: { n: '위그드라실 가지', d: '체력 +10% · 다른 재료와 조합해 시너지 상징 제작' }, ag: { n: '카른웨난', d: '공격력 +15% · 착용자도 그림자에 포함' }, bg: { n: '간디바', d: '공격 속도 +15% · 착용자도 장궁병에 포함' }, cg: { n: '아이기스', d: '받는 피해 -12% · 착용자도 방패기사에 포함' }, dg: { n: '토트의 서', d: '스킬 효과 +20% · 착용자도 성좌회에 포함' }, eg: { n: '성배', d: '체력 +20% · 착용자도 기사 시너지에 포함' }, fg: { n: '솔로몬의 인장', d: '치명타 확률 +15% · 착용자도 카멜롯에 포함' }, gg: { n: '올림포스의 관', d: '체력 +15% · 착용자도 카멜롯과 기사 시너지에 포함' },
    x: { n: '회수 자석', d: '기사에게 쓰면 장착한 아이템을 모두 돌려받아요.' } // used up, never worn
  };
  const PARTS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const fuse = (x, y) => [x, y].sort().join('');
  const LEAD = {
    meteor: { n: '유성우', d: '주변 1칸 모든 적에 큰 피해', at: 1 },
    ice: { n: '빙결진', d: '주변 1칸 적 1.5초 얼림 · 불 속성 아군이 때리면 폭발', at: 1 },
    rain: { n: '단비', d: '주변 2칸 아군 체력 크게 회복', at: 2 },
    horn: { n: '진군가', d: '6초간 모든 아군 공격력 +50%', at: 0 },
    wall: { n: '가호', d: '아군 1명에 최대 체력 75% 보호막', at: 0 }
  };
  const TILE = { power: { n: '맹공 타일', d: '공격력 +30%' }, guard: { n: '수호 타일', d: '받는 피해 -25%' }, focus: { n: '집중 타일', d: '전투 시작 시 스킬 게이지 60% 충전' } };
  const BLESS = {
    rich: { n: '왕의 하사금', d: '골드 12 받기' },
    wise: { n: '빠른 성장', d: '경험치 16 받기' },
    life: { n: '생명의 샘', d: '내 체력 20 회복' },
    power: { n: '전장의 함성', d: '모든 아군 공격력 +12%' },
    stone: { n: '강철의 의지', d: '모든 아군 체력 +15%' },
    haste: { n: '마력의 물결', d: '전투 시작 때 아군 스킬 게이지 30% 충전' },
    room: { n: '비상 소집', d: '아군 1명 더 배치 · 체력 -25(팀전은 팀 체력)' },
    gift: { n: '보급 상자', d: '아이템 재료 2개 받기' },
    lucky: { n: '행운의 상점', d: '매 라운드 무료 새로고침 1회' },
    blood: { n: '붉은 달', d: '아군이 준 피해의 16%만큼 자신을 회복해요.' },
    stock: { n: '마차 보급', d: '골드 6과 무작위 아이템 재료 2개를 즉시 받아요.' },
    patron: { n: '후원 계약', d: '골드 10과 경험치 4를 즉시 받아요.' },
    forge: { n: '대장간 의뢰', d: '무작위 완성 아이템 2개를 즉시 받아요.' },
    momentum: { n: '승전 준비', d: '골드 8과 무작위 완성 아이템 1개를 즉시 받아요.' },
    vanguard: { n: '선봉의 맹세', d: '모든 아군이 공격력과 최대 체력을 각각 20% 더 얻어요.' },
    reserves: { n: '왕실 예비금', d: '골드 20과 경험치 32를 즉시 받아요.' },
    tempo: { n: '별빛 개전', d: '전투 시작 시 아군의 스킬 게이지를 60% 추가로 채워요.' }
  };
  const ODDS = { 1: [1, 0, 0, 0, 0], 2: [.8, .2, 0, 0, 0], 3: [.65, .3, .05, 0, 0], 4: [.5, .33, .15, .02, 0], 5: [.45, .33, .2, .02, 0], 6: [.3, .4, .25, .05, 0], 7: [.19, .3, .4, .1, .01], 8: [.15, .2, .32, .3, .03], 9: [.1, .17, .25, .33, .15], 10: [.05, .1, .2, .4, .25] };
  const XPNEED = { 1: 2, 2: 2, 3: 6, 4: 10, 5: 18, 6: 28, 7: 40, 8: 52, 9: 68 };
  const MONSTER = { 1: ['slime', 'slime'], 2: ['slime', 'wolf', 'slime'], 3: ['wolf', 'grif', 'golem'], 9: ['gold'], 15: ['knight', 'mimic', 'knight', 'golem'], 21: ['ecl'] };
  const hpMax = mode => mode === 'co' ? 170 : 100; // shared by two in co-op
  const AUGMENTS = {
    4: { tier: 'silver', label: '실버', cards: ['power', 'stone', 'haste', 'gift'] },
    8: { tier: 'gold', label: '골드', cards: ['rich', 'wise', 'life', 'stock', 'patron'] },
    12: { tier: 'platinum', label: '플래티넘', cards: ['blood', 'lucky', 'forge', 'momentum'] },
    16: { tier: 'prism', label: '프리즘', cards: ['room', 'vanguard', 'reserves', 'tempo'] }
  };
  const BLESS_AT = Object.keys(AUGMENTS).map(Number);
  const NAMES = ['은하의 레온', '달빛의 유나', '숲지기 하루', '폭풍의 카이', '서리의 이브', '거상 테오', '홍련의 루안'];
  const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const ipow = (b, n) => { let x = 1; while (n-- > 0) x *= b; return x; }; // same bits in every browser (two-phone fights must match)
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const shuffle = (r, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // hex grid, odd rows shifted right
  const cube = (r, c) => { const x = c - (r - (r & 1)) / 2; return [x, r, -x - r]; };
  const dist = (a, b) => { const p = cube(a.r, a.c), q = cube(b.r, b.c); return Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2])); };
  const near = (r, c) => { const o = r & 1; return [[r, c - 1], [r, c + 1], [r - 1, c - 1 + o], [r - 1, c + o], [r + 1, c - 1 + o], [r + 1, c + o]].filter(([y, x]) => y >= 0 && y < ROWS * 2 && x >= 0 && x < COLS); };

  const wears = (items, k) => (items || []).some(i => EMB[i] && EMB[i].includes(k));
  const is = (id, items, k) => { const u = U[id]; return !!u && (u.el === k || u.cls === k || u.grp === k || u.uq === k || wears(items, k)); };
  function traits(units) {
    const own = new Map(), n = {}; // the same knight twice counts once, emblems of both count
    for (const u of units) { const d = U[u.id]; if (!d) continue; if (!own.has(u.id)) own.set(u.id, new Set([d.el, d.cls, d.grp, ...(d.uq ? [d.uq] : [])])); for (const i of u.items || []) for (const k of EMB[i] || []) own.get(u.id).add(k); }
    for (const S of own.values()) for (const k of S) n[k] = (n[k] || 0) + 1;
    return Object.entries(n).map(([k, v]) => ({ k, v, lv: TRAITS[k].at.filter(a => v >= a).length })).sort((a, b) => !!TRAITS[a.k].uq - !!TRAITS[b.k].uq || b.lv - a.lv || b.v - a.v);
  }
  // traits that switch on or step up when this character joins the board
  const gains = (units, id) => { const now = Object.fromEntries(traits(units).map(t => [t.k, t.lv])); return traits([...units, { id }]).filter(t => t.lv > (now[t.k] || 0)).map(t => ({ k: t.k, need: TRAITS[t.k].at[t.lv - 1] })); };
  // own units (prep cells) that the court shield would cover
  const guarded = units => { const c = traits(units).find(t => t.k === 'court'), at = u => ({ r: ROWS + u.r, c: u.c }); return c && c.lv ? units.filter(u => units.some(x => is(x.id, x.items, 'court') && dist(at(u), at(x)) <= 1)) : []; };
  const ADJ = { ass: 1.08, hestia: 1.14, merkan: 1.1, flo: 1.05, selene: .96, iris: 1.06, pyra: 1.05, tethys: 1.05, enyo: 1.04, aulen: .96, argo: .97, athena: .96 }; // small corrections from bot games
  const base = (id, star) => { const u = U[id], m = CM[u.cls], b = BASE[u.r], k = SM[star] * (ADJ[id] || 1); return { atk: Math.round(b[0] * m.a * k), hp: Math.round(b[1] * m.h * k) }; };

  const leadLv = r => r >= 14 ? 3 : r >= 7 ? 2 : 1, LM = [0, 1, 1.2, 1.4]; // commander skill grows during a game
  class Fight {
    // A = lower side (viewer), B = upper side. Each: {units:[{id,star,items,r,c}], bless:[]}
    constructor(A, B, rnd) {
      this.rnd = rnd; this.S = [A, B]; this.uses = [A, B].map(x => x.lead ? x.uses : 0); this.sage = [0, 0]; this.pray = [0, 0]; this.wing = [0, 0]; this.T = [A, B].map(S => Object.fromEntries(traits(S.units).map(x => [x.k, x.lv]))); this.nt = 4; this.t = 0; this.ev = []; this.over = null; this.clutch = [0, 0]; this.U = []; let k = 0;
      [A, B].forEach((S, side) => {
        const T = this.T[side], v = (a, l) => a[(l || 0)];
        for (const q of S.units) {
          const u = this.fit(q, S, T), d = u.d; if (T.sage) this.sage[side] = v([0, .15, .4], T.sage); if (T.temple) this.pray[side] = v([0, .07, .14, .24, .45], T.temple);
          Object.assign(u, { k: k++, id: q.id, star: q.star || 1, side, hp: u.max, r: side ? ROWS - 1 - q.r : ROWS + q.r, c: side ? COLS - 1 - q.c : q.c, cd: .3 + this.rnd() * .3, mv: 0, stun: 0, up: 0, upT: 0, dn: 0, dnT: 0, dealt: 0, uid: q.uid, court: is(q.id, q.items, 'court') ? v([0, .1, .18, .32, .6], T.court) : 0, jump: is(q.id, q.items, 'raider') ? T.raider || 0 : 0 });
          u.wore = (q.items || []).slice(); u.sapT = u.buT = u.woT = u.brT = u.bu = u.kills = 0; this.U.push(u);
        }
      });
      for (const u of this.U) { if (u.id === 'seraph') this.wing[u.side] = 1; if (u.id === 'hecate') for (const x of this.U) if (x.side === u.side && !x.lit) { x.lit = 1; x.mana = Math.min(x.m, x.mana + x.m * .25); } }
      for (const u of this.U) if (u.court) for (const x of this.U) if (x.side === u.side && dist(u, x) <= 1) x.cs = Math.max(x.cs || 0, u.court);
      for (const u of this.U) if (u.cs) u.sh += Math.round(u.max * u.cs);
      for (const s of [0, 1]) this.U.filter(u => u.side === s && u.jump).sort((a, b) => s ? a.r - b.r : b.r - a.r).forEach((u, i) => { if (i >= u.jump) u.jump = 0; }); // back row first: 1 or 2 leapers
      for (const u of this.U) if (u.jump) { // raiders leap behind the enemy
        const rows = u.side ? [ROWS * 2 - 1, ROWS * 2 - 2] : [0, 1]; let best;
        for (const r of rows) for (let c = 0; c < COLS; c++) if (!this.at(r, c)) { const s = Math.abs(c - u.c) + (r === rows[0] ? 0 : 3); if (!best || s < best.s) best = { r, c, s }; }
        if (best) { u.from = [u.r, u.c]; u.r = best.r; u.c = best.c; u.cd += .3; }
      }
    }
    // what one unit brings into a fight: its level, traits, blessings and items
    fit(q, S, T) {
  const bl = S.bless || [], v = (a, l) => a[(l || 0)], mon = Core.MON[q.id], d = U[q.id], has = i => (q.items || []).filter(x => x === i).length, on1 = k => is(q.id, q.items, k); let u;
        if (mon) u = { atk: q.atk, max: q.hp, rg: mon.boss ? 2 : 1, iv: mon.boss ? 1.4 : 1.2, m: 100, el: mon.el, boss: mon.boss, crit: .1 };
        else {
          const s = base(q.id, q.star), m = CM[d.cls];
          u = { atk: s.atk, max: s.hp, rg: m.rg, iv: m.iv, m: m.m, el: d.el, cls: d.cls, crit: .12, d };
          const p = (...k) => k.reduce((n, x) => n + has(x), 0), on = S.tiles && S.tiles.find(t => t.r === q.r && t.c === q.c), tk = on && on.k, made = 1 + v([0, .04, .1], T.forge) * (q.items || []).length; u.tk = tk;
          u.atk *= (1 + .15 * p('a', 'ab', 'ac', 'ad', 'ae', 'af', 'ag') + .3 * has('aa')) * (tk === 'power' ? 1.3 : 1) * (bl.includes('power') ? 1.12 : 1) * (d.el === 'fire' ? v([1, 1.15, 1.4, 1.75], T.fire) : 1) * (on1('raider') ? v([1, 1.12, 1.25, 1.5], T.raider) : 1) * (on1('court') && T.court > 3 ? 1.4 : 1) * made;
          u.max *= (1 + .4 * has('ac') + .1 * has('g') + .2 * p('e', 'ae', 'be', 'ce', 'de', 'ef', 'eg') + .15 * has('gg') + .5 * has('ee')) * (bl.includes('stone') ? 1.15 : 1) * (on1('temple') && T.temple > 3 ? 1.35 : 1) * made;
          if (bl.includes('vanguard')) { u.atk *= 1.2; u.max *= 1.2; }
          u.iv /= (1 + .15 * p('b', 'ab', 'bd', 'be', 'bg') + .25 * has('bf') + .45 * has('bb')) * (d.el === 'wind' ? v([1, 1.25, 1.55, 2], T.wind) : 1) * (on1('archer') ? v([1, 1.25, 1.65, 2.2], T.archer) : 1); if (on1('archer') && T.archer > 1) u.rg++;
          u.crit += (d.el === 'dark' ? v([0, .2, .4, .65], T.dark) : 0) + .15 * p('f', 'af', 'cf', 'df', 'ef', 'fg') + .25 * has('bf') + .4 * has('ff');
        }
        u.max = Math.round(u.max); u.dr = (1 - v([0, .12, .28], T.water)) * (on1('knight') ? v([1, .82, .7, .55], T.knight) : 1) * ipow(.88, has('c') + has('ce') + has('cf') + has('cg')) * ipow(.85, has('bc')) * ipow(.65, has('cc')) * (u.tk === 'guard' ? .75 : 1);
        u.sk = (1 + .2 * (has('d') + has('de') + has('df') + has('dg')) + .6 * has('dd')) * (d && d.cls === 'mage' ? v([1, 1.4, 1.85, 2.5], T.mage) : 1); u.mg = 1; u.ls = .3 * has('ad') + (bl.includes('blood') ? .16 : 0);
        u.iv0 = u.iv; u.sh = Math.round(u.max * (v([0, .1, .23, .42], T.light))); u.mana = (bl.includes('haste') ? u.m * .3 : 0) + (has('dd') ? u.m * .5 : 0) + (u.tk === 'focus' ? u.m * .6 : 0); u.rgn = v([0, .02, .04], T.healer) + .015 * has('ee'); u.cd2 = 1.6 + .4 * has('af') + .25 * has('ff'); u.bulk = .02 * has('ae'); u.reap = .25 * has('be'); u.ward = has('ce') + (q.id === 'nyx'); u.burn = d && d.el === 'fire' ? v([0, .01, .015, .025], T.fire) : 0; u.ex = d && d.el === 'dark' ? v([0, .08, .13, .2], T.dark) : 0; u.wound = has('bb'); u.brk = has('bf'); u.dodge = has('cf') ? .2 : 0; u.book = .15 * has('de'); u.sap = has('df'); u.rg += has('bb'); u.giant = .03 * has('aa'); u.chain = has('ab'); u.thorn = .3 * has('bc'); u.storm = has('bd'); u.rev = has('cd'); u.n = 0;
      if (bl.includes('tempo')) u.mana = Math.min(u.m, u.mana + u.m * .6);
      u.helm = has('ef') ? 8 : 0; return u;
    }
    // items changed while the fight goes on (only in a fight played on one phone)
    refit(side, uid, items) {
      const u = this.U.find(x => x.side === side && x.uid === uid), S = this.S[side], q = u && S.units.find(x => x.uid === uid); if (!u || !q || u.hp <= 0 || this.over) return false;
      const T = this.T[side], old = u.was || this.fit({ ...q, items: u.wore }, S, T), n = this.fit({ ...q, items }, S, T); u.was = n;
      u.hp = Math.min(n.max, Math.max(1, Math.round(u.hp * n.max / u.max))); u.max = n.max; u.iv = Math.max(.25, n.iv * u.iv / u.iv0); u.iv0 = n.iv;
      for (const k of ['atk', 'crit', 'dr', 'sk', 'ls', 'rgn', 'cd2', 'bulk', 'reap', 'dodge', 'book', 'sap', 'rg', 'giant', 'chain', 'thorn', 'storm', 'burn', 'ex', 'wound', 'brk']) u[k] = n[k]; if (u.kills) u.atk *= 1 + .15 * u.kills;
      u.ward = Math.max(0, u.ward + n.ward - old.ward); u.rev = Math.max(0, u.rev + n.rev - old.rev); if (n.mana > old.mana) u.mana = Math.min(u.m, u.mana + n.mana - old.mana); u.helm = n.helm ? old.helm ? u.helm : this.t + 8 : 0;
      this.ev.push({ t: 'gear', u }); return true;
    }
    at(r, c) { return this.U.find(u => u.hp > 0 && u.r === r && u.c === c); }
    foes(u) { return this.U.filter(x => x.side !== u.side && x.hp > 0); }
    pals(u) { return this.U.filter(x => x.side === u.side && x.hp > 0); }
    dmg(a, b, v, sk) {
      if (b.hp <= 0) return; if (b.dodge && !sk && this.rnd() < b.dodge) { this.ev.push({ t: 'miss', b }); return; } const m = Core.BEATS[a.el] === b.el ? 1.2 : 1, crit = this.rnd() < a.crit, ot = this.t > 25 ? 1 + (this.t - 25) * .15 : 1;
      let d = Math.max(1, Math.round(v * m * (crit ? a.cd2 || 1.6 : 1) * (1 + Math.max(a.up, this.t < a.helm ? .25 : 0)) * (1 - Math.max(a.dn, this.t < a.sapT ? .25 : 0)) * b.dr * (b.brT > this.t ? 1.1 : 1) * ot * (.94 + this.rnd() * .12)));
      if (a.ex && !b.boss && b.hp + b.sh > d && b.hp + b.sh - d < b.max * a.ex) d = Math.ceil(b.hp + b.sh); // dark finishes the weak
      const s = Math.min(b.sh, d); b.sh -= s; const h = Math.min(b.hp, d - s); b.hp -= h; a.dealt += s + h; if (a.side !== b.side) { if (a.burn) { b.buT = this.t + 3; b.bu = Math.max(b.buT > this.t && b.bu || 0, a.burn); b.buA = a; } if (a.wound) b.woT = this.t + 5; if (a.brk) b.brT = this.t + 3; } b.mana = Math.min(b.m, b.mana + Math.min(18, 60 * d / b.max) * b.mg);
      if (a.ls && a.hp > 0) a.hp = Math.min(a.max, a.hp + Math.round((s + h) * a.ls));
      this.ev.push({ t: 'hit', a, b, d, crit, sk, ac: [a.r, a.c], bc: [b.r, b.c] }); const gone = b.hp <= 0; if (gone && a.id === 'bellona' && a.hp > 0 && a !== b && a.kills < 5) { a.kills++; a.atk *= (1 + .15 * a.kills) / (1 + .15 * (a.kills - 1)); } if (gone && a.reap && a.hp > 0 && a !== b) this.heal(a, a.max * a.reap); if (!gone) this.low(b); if (sk && a.sap && !gone) b.sapT = this.t + 3;
      if (b.fz > this.t && a.el === 'fire') { b.fz = 0; this.ev.push({ t: 'boom', u: b }); this.U.filter(x => x.side === b.side && x.hp > 0 && dist(x, b) <= 1).forEach(x => this.raw(null, x, a.atk * 1.2)); } // fire shatters a frozen foe once
      if (b.thorn && !sk && a !== b && a.hp > 0) this.raw(b, a, d * b.thorn);
      if (gone) this.fall(b);
    }
    low(b) { if (b.ward && b.hp > 0 && b.hp < b.max / 2) { b.ward = 0; b.sh += Math.round(b.max * .2); this.ev.push({ t: 'shield', u: b }); } }
    fall(b) { if (b.rev) { b.rev--; b.hp = Math.round(b.max * .45); b.mana = 0; this.ev.push({ t: 'rise', b }); this.low(b); } else if (this.wing[b.side] && b.id !== 'seraph' && b.d && this.U.some(x => x.id === 'seraph' && x.side === b.side && x.hp > 0)) { this.wing[b.side] = 0; b.hp = Math.round(b.max * .35); b.mana = 0; this.ev.push({ t: 'rise', b }); } else { this.first = this.first || { b, t: this.t }; this.ev.push({ t: 'die', b }); if (is(b.id, b.wore, 'temple') && this.pray[b.side]) this.pals(b).forEach(x => this.heal(x, x.max * this.pray[b.side])); if (this.pals(b).length === 1 && this.foes(b).length >= 3) this.clutch[b.side] = 1; } }
    raw(a, b, v) { if (b.hp <= 0) return; let d = Math.max(1, Math.round(v)); const s = Math.min(b.sh, d); b.sh -= s; const h = Math.min(b.hp, d - s); b.hp -= h; if (a) a.dealt += s + h; this.ev.push({ t: 'hit', a: a || b, b, d, sk: !a }); if (b.hp <= 0) { if (a && a.hp > 0 && a.reap && a.side !== b.side) this.heal(a, a.max * a.reap); this.fall(b); } else this.low(b); }
    // who the commander skill would touch at a cell
    aim(side, r, c) { const k = this.S[side].lead, foe = k === 'meteor' || k === 'ice'; return this.U.filter(u => u.hp > 0 && (k === 'horn' ? u.side === side : (u.side !== side) === foe && dist(u, { r, c }) <= LEAD[k].at)); }
    // commander skill: once per fight (twice later), aimed at a cell
    cmd(side, r, c) {
      const k = this.S[side].lead, rd = this.S[side].rd || 1, E = this.aim(side, r, c), P = E, q = LM[this.S[side].sl || 1], cel = this.S[side].cel;
      if (this.over || this.uses[side] < 1 || this.t < 1.5) return false;
      if (k === 'meteor') { if (!E.length) return false; E.forEach(u => this.raw(null, u, (70 + rd * 14 + u.max * (u.boss ? .05 : .14)) * q)); }
      else if (k === 'ice') { if (!E.length) return false; E.forEach(u => { u.stun = Math.max(u.stun, (u.boss ? .75 : 1.5) * q); u.fz = this.t + 4; }); }
      else if (k === 'rain') { if (!P.length) return false; P.forEach(u => this.heal(u, u.max * .45 * q)); }
      else if (k === 'horn') this.U.forEach(u => { if (u.side === side) { u.up = Math.max(u.up, .5 * q); u.upT = 6; } });
      else { const u = P[0]; if (!u) return false; u.sh += Math.round(u.max * .75 * q); this.ev.push({ t: 'shield', u }); }
      const L = this.U.filter(u => u.side === side && u.hp > 0 && u.d && u.el === cel); L.forEach(u => u.mana = Math.min(u.m, u.mana + u.m * .25)); // knights of the commander's element answer
      this.uses[side]--; this.ev.push({ t: 'cmd', k, r, c, side, L }); return true;
    }
    auto(side) { const p = this.plan(side); if (p) this.cmd(side, ...p); }
    // where the tactical skill would do the most good right now, or null to wait
    plan(side) {
      const k = this.S[side].lead, L = this.U.filter(u => u.hp > 0), A = L.filter(u => u.side === side), E = L.filter(u => u.side !== side); if (!A.length || !E.length) return null;
      const best = (Z, w) => { let b = null, s = 0; for (let r = 0; r < ROWS * 2; r++) for (let c = 0; c < COLS; c++) { const n = Z.reduce((a, u) => a + (dist(u, { r, c }) <= LEAD[k].at ? w(u) : 0), 0); if (n > s) { s = n; b = [r, c]; } } return [b, s]; };
      if (k === 'horn') return this.t > 2 ? [0, 0] : null; if (k === 'wall') { const u = A.find(u => u.hp < u.max * .4); return u ? [u.r, u.c] : null; }
      if (k === 'rain') { const [b, s] = best(A, u => 1 - u.hp / u.max); return s > Math.min(1, A.length * .38) ? b : null; } const [b, s] = best(E, () => 1); return s >= Math.min(3, E.length) || this.t > 6 ? b : null;
    }
    cast(u, T) {
      u.mana = 0; const c = u.d, F = this.foes(u), P = this.pals(u); this.ev.push({ t: 'skill', u }); if (u.book) this.heal(u, u.max * u.book);
      const N = F.slice().sort((x, y) => dist(u, x) - dist(u, y)), A = u.atk * u.sk;
      if (!c) { F.filter(x => dist(u, x) <= (u.boss ? 3 : 1)).forEach(x => this.dmg(u, x, u.atk * (u.boss ? 1.5 : 1.3), 1)); return; }
      switch (c.k) {
        case 'aoe': N.filter(x => dist(T, x) <= 1).forEach(x => this.dmg(u, x, A * (c.r >= 4 ? 2.6 : 2.1), 1)); break;
        case 'cosmos': N.filter(x => dist(T, x) <= 2).forEach(x => this.dmg(u, x, A * 1.9, 1)); P.forEach(x => { if (x !== u) x.mana = Math.min(x.m, x.mana + 12); }); break;
        case 'nuke': this.dmg(u, T, A * (c.cls === 'mage' ? 4.6 : 3.2), 1); break;
        case 'multi': for (let i = 0; i < (c.r >= 4 ? 7 : 5); i++) { const L = this.foes(u); if (L.length) this.dmg(u, pick(this.rnd, L), A * .85, 1); } break;
        case 'exec': { const x = F.slice().sort((x, y) => x.hp - y.hp).find(x => dist(u, x) <= 2) || T; this.dmg(u, x, A * (x.hp < x.max / 2 ? 4.4 : 2.4), 1); break; }
        case 'weaken': this.dmg(u, T, A * 2.8, 1); T.dn = .35; T.dnT = 4; break;
        case 'stun': { const x = F.slice().sort((x, y) => y.atk - x.atk)[0]; this.dmg(u, x, A * 2.8, 1); x.stun = x.boss ? .8 : 1.8; break; }
        case 'shield': P.filter(x => dist(u, x) <= 2).forEach(x => { x.sh += Math.round(u.max * .16 * u.sk); }); this.ev.push({ t: 'shield', u }); break;
        case 'heal': P.sort((x, y) => x.hp / x.max - y.hp / y.max).slice(0, 3).forEach(x => this.heal(x, u.atk * 3.6 * u.sk)); break;
        case 'bless': P.sort((x, y) => x.hp / x.max - y.hp / y.max).forEach((x, i) => { if (i < 3) this.heal(x, u.atk * 2.6 * u.sk); if (x.up <= .25) { x.up = .25; x.upT = 5; } });
      }
    }
    heal(b, v) { const h = Math.min(b.max - b.hp, Math.round(v * (b.woT > this.t ? .6 : 1))); b.hp += h; if (h) this.ev.push({ t: 'heal', b, d: h }); }
    path(u) { // first step of the shortest way to a cell in range of any foe
      const F = this.foes(u), key = (r, c) => r * COLS + c, busy = new Set(this.U.filter(x => x.hp > 0 && x !== u).map(x => key(x.r, x.c))), q = [[u.r, u.c, null]], seen = new Set([key(u.r, u.c)]); let close = null, cd = 1e9;
      while (q.length) { const [r, c, f] = q.shift(); for (const x of F) { const d = dist({ r, c }, x); if (d <= u.rg) return f; if (f && d < cd) { cd = d; close = f; } }
        for (const [y, x] of near(r, c)) { const k = key(y, x); if (!seen.has(k) && !busy.has(k)) { seen.add(k); q.push([y, x, f || [y, x]]); } } }
      return close && cd < Math.min(...F.map(x => dist(u, x))) ? close : null;
    }
    step(dt) {
      if (this.over) return; const t0 = this.t; this.t += dt;
      if (Math.floor(this.t * 2) !== Math.floor(t0 * 2)) for (const s of [0, 1]) if (this.uses[s] > 0 && this.S[s].bot && this.t > 1.5) this.auto(s);
      if (Math.floor(this.t) !== Math.floor(t0)) for (const u of this.U) if (u.hp > 0 && u.buT > this.t) this.raw(u.buA, u, u.max * u.bu / (u.boss ? 3 : 1));
      if (this.t >= this.nt) { this.nt += 4; for (const u of this.U) if (u.hp > 0 && this.sage[u.side]) u.mana = Math.min(u.m, u.mana + u.m * this.sage[u.side]); }
      for (const u of this.U) {
        if (u.hp <= 0) continue; if (u.rgn) u.hp = Math.min(u.max, u.hp + u.max * u.rgn * (u.woT > this.t ? .6 : 1) * dt);
        if (u.upT > 0 && (u.upT -= dt) <= 0) u.up = 0; if (u.dnT > 0 && (u.dnT -= dt) <= 0) u.dn = 0;
        if (u.stun > 0) { u.stun -= dt; continue; } if (u.mv > 0) { u.mv -= dt; continue; } u.cd -= dt;
        const F = this.foes(u); if (!F.length) break;
        if (!u.T || u.T.hp <= 0 || dist(u, u.T) > u.rg) u.T = F.reduce((a, b) => dist(u, b) < dist(u, a) ? b : a);
        if (dist(u, u.T) > u.rg) { const p = this.path(u); if (p) { u.r = p[0]; u.c = p[1]; u.mv = .32; this.ev.push({ t: 'move', u }); } else u.mv = .1; continue; }
        if (u.mana >= u.m) { this.cast(u, u.T); u.cd = Math.max(u.cd, .5); continue; }
        if (u.cd <= 0) { u.cd = u.iv; u.mana = Math.min(u.m, u.mana + 10 * u.mg); this.ev.push({ t: 'atk', u, b: u.T }); const b = u.T; this.dmg(u, b, u.atk + b.max * (b.boss ? .06 : 1) * u.giant + u.max * (u.bulk || 0)); u.n++; if (u.storm) u.iv = Math.max(.25, u.iv * .935);
          if (u.chain && u.n % 3 === 0) this.foes(u).filter(x => x !== b && dist(x, b) <= 1).slice(0, 2).forEach(x => this.dmg(u, x, u.atk * .8)); }
      }
      const a = this.U.some(u => !u.side && u.hp > 0), b = this.U.some(u => u.side && u.hp > 0);
      if (!a || !b || this.t > 45) { this.over = a && !b ? 'A' : b && !a ? 'B' : 'draw'; this.ev.push({ t: 'end' }); }
    }
    run() { while (!this.over) { this.step(.1); this.ev.length = 0; } return this; }
    left(side) { return this.U.filter(u => u.side === side && u.hp > 0); }
  }

  let UID = 1;
  class Game {
    constructor(rnd, bias = 0, mode = '') { // mode: '' alone, 'vs' two humans among six bots, 'co' four teams of two
      this.mode = mode; this.max = hpMax(mode);
      this.rnd = rnd; this.bias = bias; this.round = 0; this.pool = Object.fromEntries(Core.CARDS.map(c => [c.id, POOL[TIER[c.id]]]));
      this.P = [...Array(8)].map((_, i) => ({ i, name: i ? NAMES[i - 1] : '나', bot: mode ? i > 1 : !!i, t: mode === 'co' ? i >> 1 : i, hp: this.max, gold: 3, lv: 2, xp: 0, units: [], items: [], bless: [], lead: null, cmd: pick(rnd, Core.CARDS).id, shop: [], streak: 0, lock: false, place: 0, free: 0, style: { eco: [10, 20, 30, 40][Math.floor(rnd() * 4)], love: pick(rnd, Object.keys(TRAITS).filter(k => !TRAITS[k].uq)), roll: .3 + rnd() * .5 } }));
      this.start();
    }
    pack() { return { v: 3, mode: this.mode, max: this.max, round: this.round, bias: this.bias, pool: this.pool, mon: this.mon, P: this.P, tiles: this.tiles, M: this.M.map(m => [m[0].i, m[1] ? m[1].i : -1, m[2] ? 1 : 0]) }; }
    static load(o, rnd) { const g = Object.create(Game.prototype); Object.assign(g, { rnd, mode: o.mode || '', max: o.max || 100, round: o.round, bias: o.bias, pool: o.pool, mon: o.mon, P: o.P, tiles: [], phase: 'prep' }); if (o.tiles && o.tiles.length) { g.pool = { ...o.pool }; for (const c of Core.CARDS) if (g.pool[c.id] != null) g.pool[c.id] += POOL2[TIER[c.id]] - (['ice', 'mage', 'eng', 'ass'].includes(c.id) ? 66 : ['adm', 'flo', 'star'].includes(c.id) ? 54 : 36); } /* a game saved before the five prices */ if (o.v === 2) { g.pool = { ...g.pool }; for (const c of Core.CARDS) g.pool[c.id] = g.pool[c.id] == null ? POOL[TIER[c.id]] : g.pool[c.id] + POOL[TIER[c.id]] - POOL2[TIER[c.id]]; } /* below zero: more are out than the new stock holds, none comes to a shop until they are back */ /* ... or before the thirty knights */ g.M = o.M.map(m => [g.P[m[0]], m[1] < 0 ? null : g.P[m[1]], !!m[2]]); for (const p of g.P) if (p.bless.includes('lucky')) p.free = Math.min(p.free || 0, 1); g.over = g.teams() <= 1; UID = Math.max(0, ...g.P.flatMap(p => p.units.map(u => u.uid))) + 1; return g; }
    teams() { return new Set(this.alive().map(p => p.t ?? p.i)).size; }
    mate(p) { return this.mode === 'co' ? this.P.find(q => q !== p && q.t === p.t) : null; }
    setHp(p, v) { p.hp = Math.max(0, Math.min(this.max, v)); const q = this.mate(p); if (q) q.hp = p.hp; }
    // co-op: one knight per round goes to the partner's bench at the next round
    gift(p, u) { const q = this.mate(p), i = p.units.indexOf(u); if (!q || p.out || i < 0) return false; p.units.splice(i, 1); p.out = { id: u.id, star: u.star, items: u.items }; return true; }
    deliver() {
      const got = []; for (const p of this.P) { const u = p.out, q = this.mate(p); p.out = null; if (!u || !q) continue; if (q.hp <= 0) { this.pool[u.id] += 3 ** (u.star - 1); continue; }
        const n = { uid: UID++, id: u.id, star: u.star, items: u.items, b: this.slot(q) }; let sold = 0; if (n.b < 0 && (n.star === 3 || q.units.filter(x => x.id === n.id && x.star === n.star).length < 2)) { sold = n.items.length ? 2 : 1; q.gold += this.value(n); q.items.push(...n.items); this.pool[n.id] += 3 ** (n.star - 1); }
        else { if (n.b < 0) n.b = 99; q.units.push(n); this.merge(q, n.id); } got.push([q.i, n.id, sold]); }
      return got;
    }
    // take over what the other phone did to its own player: full player, pool change, health change
    sync(i, o, d, dh) { const p = this.P[i], hp = p.hp; Object.assign(p, o); p.hp = hp; if (dh) this.setHp(p, hp + dh); for (const k in d) this.pool[k] += d[k]; UID = Math.max(UID, ...p.units.map(u => u.uid + 1)); }
    alive() { return this.P.filter(p => p.hp > 0); }
    cap(p) { return p.lv + (p.bless.includes('room') ? 1 : 0); }
    board(p) { return p.units.filter(u => u.r != null); } bench(p) { return p.units.filter(u => u.r == null); }
    roll(p) {
      for (const id of p.shop) if (id) this.pool[id]++;
      p.shop = [...Array(5)].map(() => { let q = this.rnd(), o = ODDS[p.lv], r = o.findIndex(x => (q -= x) < 0) + 1 || o.length; const L = []; for (const c of Core.CARDS) if (TIER[c.id] === r) for (let i = 0; i < this.pool[c.id]; i++) L.push(c.id); if (!L.length) for (const c of Core.CARDS) for (let i = 0; i < this.pool[c.id]; i++) L.push(c.id); if (!L.length) return pick(this.rnd, Core.CARDS.filter(c => TIER[c.id] === r)).id; /* old saves: a slot is never empty */ const id = pick(this.rnd, L); this.pool[id]--; return id; });
    }
    income(p) { return { base: Math.min(5, 2 + this.round), interest: Math.min(5, Math.floor(p.gold / 10)), streak: Math.abs(p.streak) >= 5 ? 3 : Math.abs(p.streak) >= 3 ? 2 : Math.abs(p.streak) >= 2 ? 1 : 0 }; }
    start() {
      this.round++; this.mon = MONSTER[this.round] || null; this.phase = 'prep'; this.tiles = []; // special cells are off (user, 12/26); makeTiles() brings them back
      const augment = AUGMENTS[this.round];
      for (const p of this.alive()) {
        if (this.round > 1) { const g = this.income(p); p.gold = Math.max(0, p.gold + g.base + g.interest + g.streak + (p.bot ? this.bias : 0)); this.addXp(p, 2); }
        if (!p.lock || p.shop.every(x => !x)) this.roll(p); p.lock = false; p.free = p.bless.includes('lucky') ? 1 : 0;
        // Only games started before the opening-card change have a commander skill.
        if (this.round === 14 && p.lead && !p.bot) {
          p.pickLead = [p.lead, ...shuffle(this.rnd, Object.keys(LEAD).filter(k => k !== p.lead)).slice(0, 2)];
        }
        const choices = augment?.cards.filter(k => !p.bless.includes(k) &&
          !(k === 'life' && p.hp >= this.max) && !(k === 'wise' && p.lv >= MAXLV));
        p.offer = choices?.length ? shuffle(this.rnd, choices).slice(0, 3) : null;
        if (p.bot) this.bot(p);
      }
      this.pair();
    }
    makeTiles() { const K = shuffle(this.rnd, Object.keys(TILE)).slice(0, 2), out = []; for (const k of K) { let r, c; do { r = Math.floor(this.rnd() * ROWS); c = Math.floor(this.rnd() * COLS); } while (out.some(t => t.r === r && t.c === c)); out.push({ k, r, c }); } return out; }
    pair() {
      const L = shuffle(this.rnd, this.alive().slice()); this.M = [];
      if (this.mon) { for (const p of L) this.M.push([p, null]); return; }
      if (this.mode === 'co') { // never against the partner; avoid the last opponent when possible
        let K; for (let t = 0; t < 60; t++) { K = shuffle(this.rnd, L.slice()); let bad = 0; for (let i = 0; i < K.length; i += 2) if (K[i].t === K[i + 1].t) bad = 2; else if (K[i].last === K[i + 1].i && t < 40) bad = Math.max(bad, 1); if (!bad) break; if (t === 59) { K = L.slice().sort((a, b) => a.t - b.t); const h = K.length / 2; K = K.slice(0, h).flatMap((p, i) => [p, K[h + i]]); if (K.some((p, i) => i % 2 && p.t === K[i - 1].t)) K = [0, 2, 1, 4, 3, 5].map(i => L.slice().sort((a, b) => a.t - b.t)[i]); } }
        for (let i = 0; i < K.length; i += 2) { this.M.push([K[i], K[i + 1]]); K[i].last = K[i + 1].i; K[i + 1].last = K[i].i; } return;
      }
      // avoid the same opponent twice in a row when possible
      for (let t = 0; t < 12 && L.length > 2; t++) { let bad = false; for (let i = 0; i + 1 < L.length; i += 2) if (L[i].last === L[i + 1].i) bad = true; if (!bad) break; shuffle(this.rnd, L); }
      for (let i = 0; i + 1 < L.length; i += 2) { this.M.push([L[i], L[i + 1]]); L[i].last = L[i + 1].i; L[i + 1].last = L[i].i; }
      if (L.length % 2) { const p = L[L.length - 1], g = pick(this.rnd, L.slice(0, -1)); this.M.push([p, g, true]); p.last = g.i; }
    }
    view(p) { const m = this.M.find(m => m[1] === p && !m[2]); if (m) [m[0], m[1]] = [m[1], m[0]]; return this.M.find(m => m[0] === p); }
    foe(p) { const m = this.M.find(m => m[0] === p || (m[1] === p && !m[2])); return m ? { p: m[0] === p ? m[1] : m[0], ghost: !!m[2] } : null; }
    choose(p, b) {
      if (!p.offer || !p.offer.includes(b)) return false; p.offer = null; p.bless.push(b);
      (p.augments ||= {})[this.round] = b;
      if (b === 'rich') p.gold += 12; if (b === 'wise') this.addXp(p, 16); if (b === 'life') this.setHp(p, p.hp + 20); if (b === 'gift') { this.drop(p); this.drop(p); } if (b === 'room') this.setHp(p, Math.max(1, p.hp - 25)); if (b === 'lucky') p.free = 1;
      if (b === 'stock') { p.gold += 6; this.drop(p); this.drop(p); }
      if (b === 'patron') { p.gold += 10; this.addXp(p, 4); }
      if (b === 'forge' || b === 'momentum') {
        const parts = PARTS.slice(0, 6), item = () => fuse(pick(this.rnd, parts), pick(this.rnd, parts));
        p.items.push(item());
        if (b === 'forge') p.items.push(item());
        else p.gold += 8;
      }
      if (b === 'reserves') { p.gold += 20; this.addXp(p, 32); }
      return true;
    }
    drop(p) { const i = this.rnd() < .09 ? 'g' : pick(this.rnd, PARTS.slice(0, 6)); p.items.push(i); return i; }
    addXp(p, n) { if (p.lv >= MAXLV) return; p.xp += n; while (p.lv < MAXLV && p.xp >= XPNEED[p.lv]) { p.xp -= XPNEED[p.lv]; p.lv++; } if (p.lv >= MAXLV) p.xp = 0; }
    buyXp(p) { if (p.gold < 4 || p.lv >= MAXLV) return false; p.gold -= 4; this.addXp(p, 4); return true; }
    reroll(p) { if (p.free > 0) p.free--; else if (p.gold >= 2) p.gold -= 2; else return false; this.roll(p); return true; }
    slot(p) { const used = new Set(this.bench(p).map(u => u.b)); for (let i = 0; i < BENCH; i++) if (!used.has(i)) return i; return -1; }
    buy(p, i) {
      const id = p.shop[i]; if (!id || p.gold < U[id].cost) return false; const b = this.slot(p);
      if (b < 0 && p.units.filter(u => u.id === id && u.star === 1).length < 2) return false;
      p.gold -= U[id].cost; p.shop[i] = null; const u = { uid: UID++, id, star: 1, items: [], b: b < 0 ? 99 : b }; p.units.push(u); this.ups = []; u.up = this.merge(p, id); return true;
    }
    merge(p, id) {
      let up = 0; for (const s of [1, 2]) { const L = p.units.filter(u => u.id === id && u.star === s); if (L.length < 3) continue;
        L.sort((a, b) => (b.r != null) - (a.r != null) || b.items.length - a.items.length); const k = L[0], rest = L.slice(1, 3); k.star++; k.fresh = 1; up = k.star; this.ups?.push(up);
        for (const x of rest) { for (const it of x.items) this.give(p, k, it); p.units.splice(p.units.indexOf(x), 1); } if (k.b === 99) k.b = this.slot(p); }
      return up;
    }
    value(u) { const n = 3 ** (u.star - 1), c = U[u.id].cost; return c === 1 ? n : c * n - (u.star > 1 ? 1 : 0); }
    sell(p, u) { const i = p.units.indexOf(u); if (i < 0) return 0; const v = this.value(u); p.units.splice(i, 1); p.items.push(...u.items); p.gold += v; this.pool[u.id] += 3 ** (u.star - 1); return v; }
    // a part fuses with a part the unit already holds; two items per unit
    give(p, u, it) { const j = it.length === 1 ? u.items.findIndex(x => x.length === 1) : -1; if (j >= 0) u.items[j] = fuse(u.items[j], it); else if (u.items.length < 2) u.items.push(it); else p.items.push(it); }
    equip(p, k, u) {
      const it = p.items[k]; if (!it || !p.units.includes(u)) return false; if (it === 'x') { if (!u.items.length) return false; p.items.splice(k, 1, ...u.items); u.items = []; return it; } const j = it.length === 1 ? u.items.findIndex(x => x.length === 1) : -1;
      if (j >= 0) { u.items[j] = fuse(u.items[j], it); p.items.splice(k, 1); return u.items[j]; }
      if (u.items.length >= 2) return false; u.items.push(it); p.items.splice(k, 1); return it;
    }
    // two parts in the bag become one item
    combine(p, i, j) { const a = p.items[i], b = p.items[j]; if (i === j || !PARTS.includes(a) || !PARTS.includes(b)) return null; const id = fuse(a, b); p.items[Math.min(i, j)] = id; p.items.splice(Math.max(i, j), 1); return id; }
    lead(p, k) { if (!p.pickLead || !p.pickLead.includes(k)) return false; p.lead = k; p.pickLead = null; return true; }
    // to: {r,c} on board or {b} on bench; swaps when occupied
    move(p, u, to) {
      if (!p.units.includes(u)) return false;
      const o = p.units.find(x => x !== u && (to.b != null ? x.r == null && x.b === to.b : x.r === to.r && x.c === to.c));
      if (to.b == null && u.r == null && !o && this.board(p).length >= this.cap(p)) return false;
      const w = { r: u.r, c: u.c, b: u.b }; Object.assign(u, to.b != null ? { r: null, c: null, b: to.b } : { r: to.r, c: to.c, b: null }); if (o) Object.assign(o, w); return true;
    }
    autoPlace(p) { // front line first: knights front, raiders second, ranged behind
      const L = this.board(p), want = { knight: 0, raider: 1, mage: 2, healer: 2, archer: 2 }, mid = [2, 3, 1, 4, 0, 5]; for (const u of L) { u.r = -1; }
      for (const u of L.sort((a, b) => base(b.id, b.star).hp - base(a.id, a.star).hp)) { const r0 = want[U[u.id].cls]; out: for (const r of [r0, r0 === 2 ? 1 : r0 + 1, 0, 1, 2]) for (const c of mid) if (!L.some(x => x.r === r && x.c === c)) { u.r = r; u.c = c; break out; } }
    }
    score(p, u, team) { const t = team || this.board(p), d = U[u.id]; return d.cost ** .55 * SM[u.star] + u.items.length * .4 + t.filter(x => x.id !== u.id && (U[x.id].el === d.el || U[x.id].cls === d.cls || U[x.id].grp === d.grp)).length * .2 + (is(u.id, u.items, p.style.love) ? .25 : 0); }
    fill(p) { // best team on the board; also used by the player's auto button
      const n = this.cap(p), all = p.units.slice(), team = [];
      while (team.length < n && team.length < all.length) { let best = null, bs = -1; for (const u of all) { if (team.includes(u)) continue; const s = this.score(p, u, team) - (team.some(x => x.id === u.id) ? .6 : 0); if (s > bs) { bs = s; best = u; } } team.push(best); }
      let b = 0; for (const u of all) if (!team.includes(u)) { u.r = u.c = null; u.b = b++; } for (const u of team) { u.b = null; u.r = 0; } this.autoPlace(p);
    }
    bot(p) {
      if (p.pickLead) this.lead(p, pick(this.rnd, p.pickLead)); if (p.offer) this.choose(p, pick(this.rnd, p.offer));
      const own = id => p.units.reduce((n, u) => n + (u.id === id ? 3 ** (u.star - 1) : 0), 0);
      const shop = () => { for (let i = 0; i < 5; i++) { const id = p.shop[i]; if (!id || p.gold < U[id].cost) continue; const o = own(id), few = p.units.length < this.cap(p) + 2, fit = this.board(p).some(x => U[x.id].el === U[id].el || U[x.id].cls === U[id].cls || U[x.id].grp === U[id].grp);
          if (this.slot(p) < 0) { const w = this.bench(p).filter(u => u.star === 1).sort((a, b) => own(a.id) - own(b.id) || U[a.id].cost - U[b.id].cost)[0]; if (w && (o > 0 || U[id].cost > U[w.id].cost)) this.sell(p, w); }
          if (o < 9 && (o > 0 || few || (fit && U[id].cost > 1) || U[id].cost >= 4)) this.buy(p, i); } };
      shop(); while (p.free > 0) { this.reroll(p); shop(); } const hurt = p.hp < 45, keep = hurt ? 6 : Math.min(p.style.eco, this.round * 3);
      const lvAt = { 2: 2, 3: 4, 4: 6, 5: 9, 6: 13, 7: 18, 8: 22, 9: 27 };
      for (let k = 0; k < (this.bias < 0 ? 2 : 14); k++) { if (p.lv < MAXLV && this.round >= lvAt[p.lv] && p.gold >= 4 + (hurt ? 0 : keep / 2)) this.buyXp(p); else if (p.gold >= keep + 2 && (this.rnd() < p.style.roll || p.gold > 50)) { this.reroll(p); shop(); } else break; }
      this.fill(p); const T = this.board(p).slice().sort((a, b) => this.score(p, b) - this.score(p, a)); p.items = p.items.filter(i => i !== 'x'); for (const u of T) while (p.items.length && this.equip(p, 0, u)); this.onTiles(p);
    }
    onTiles(p) { // bots move one fitting unit onto each special cell
      const fit = { power: ['raider', 'archer', 'mage'], guard: ['knight', 'raider'], focus: ['mage', 'healer', 'archer'] };
      for (const t of this.tiles) { const L = this.board(p); if (L.some(u => u.r === t.r && u.c === t.c)) continue; const u = L.filter(u => fit[t.k].includes(U[u.id].cls) && Math.abs(u.r - t.r) <= 1 && !this.tiles.some(q => q.r === u.r && q.c === u.c)).sort((a, b) => b.star - a.star)[0]; if (u) this.move(p, u, { r: t.r, c: t.c }); }
    }
    side(p) { return { units: this.board(p).map(u => ({ id: u.id, star: u.star, items: u.items, r: u.r, c: u.c, uid: u.uid })), bless: p.bless, tiles: this.tiles, lead: p.lead, cel: p.cmd ? U[p.cmd].el : null, sl: leadLv(this.round), uses: p.bot && this.bias < 0 && this.round < 10 ? 0 : this.round >= 12 ? 2 : 1, rd: this.round, bot: p.bot }; }
    wild() { const k = 1 + (this.round - 1) * .17, L = this.mon; return { units: L.map((id, i) => { const m = Core.MON[id]; return { id, r: m.boss ? 1 : i % 2, c: [2, 3, 1, 4][i], atk: Math.round((m.boss ? 125 : 54) * m.atk * k), hp: Math.round((m.boss ? 3100 : 640) * m.hp * k) }; }) }; }
    fight(m, rnd) { return new Fight(this.side(m[0]), m[1] ? this.side(m[1]) : this.wild(), rnd || this.rnd); }
    // done: Map(match -> finished Fight) for fights already played on screen
    resolve(done) {
      const out = this.alive().map(p => p), before = this.P.map(p => p.hp), halved = new Set(), log = [], hurt = new Map(), won = new Set();
      for (const m of this.M) {
        const f = (done && done.get(m)) || this.fight(m).run(), hit = (p, L) => { let d = 2 + Math.floor(this.round / 3) + L.reduce((a, u) => a + (u.boss ? 6 : u.star), 0), easy = this.bias < 0 && !p.bot && (this.mode || !p.i); if (easy) d = Math.ceil(d * .6); if (this.mode === 'co') hurt.set(p, d); else p.hp = Math.max(0, p.hp - d); p.streak = p.streak < 0 ? p.streak - 1 : -1; return d; }, win = p => { won.add(p); const lost = Math.max(0, -p.streak), m = (traits(this.board(p)).find(t => t.k === 'merc') || {}).lv || 0; p.streak = p.streak > 0 ? p.streak + 1 : 1; p.gold += 1 + [0, 1, 2][m] + Math.min([0, 3, 6][m], lost); };
        const rec = { m, over: f.over, dmg: 0, items: [] };
        if (f.over === 'A') { win(m[0]); if (m[1] && !m[2]) rec.dmg = hit(m[1], f.left(0)); } else if (f.over === 'B') { rec.dmg = hit(m[0], f.left(1)); if (m[1] && !m[2]) win(m[1]); } else { rec.dmg = hit(m[0], []); if (m[1] && !m[2]) hit(m[1], []); }
        if (this.mon) { const n = f.over === 'A' ? (this.round >= 3 ? 3 : 2) : 1; for (let i = 0; i < n; i++) rec.items.push(this.drop(m[0])); if (this.round >= 3 && !m[0].bot) { m[0].items.push('x'); rec.items.push('x'); } if (f.over === 'A') m[0].gold += this.round < 4 ? 1 : 4; }
        log.push(rec);
      }
      if (this.mode === 'co') { // shared health: both losses add up, halved when the partner won
        for (const p of out.filter(p => hurt.has(p))) { const q = this.mate(p), half = won.has(q), d = half ? Math.ceil(hurt.get(p) / 2) : hurt.get(p), rec = log.find(x => x.m[0] === p || (x.m[1] === p && !x.m[2])); this.setHp(p, p.hp - d); hurt.set(p, d); if (half) { halved.add(p.i); halved.add(q.i); } rec.half = half; rec.dmg = d; }
      }
      const dead = out.filter(p => p.hp <= 0 && !p.place).sort((a, b) => this.mode === 'co' ? a.t - b.t : a.lv - b.lv); let n = this.mode === 'co' ? this.teams() + new Set(dead.map(p => p.t)).size : this.alive().length + dead.length, was = null;
      for (const p of dead) { if (this.mode !== 'co') p.place = n--; else { if (was != null && was !== p.t) n--; was = p.t; p.place = n; } if (p.out) { this.pool[p.out.id] += 3 ** (p.out.star - 1); p.out = null; } for (const u of p.units) this.pool[u.id] += 3 ** (u.star - 1); for (const id of p.shop) if (id) this.pool[id]++; p.shop = []; }
      this.over = this.teams() <= 1; if (this.over) for (const p of this.alive()) p.place = 1; if (!this.over && this.mode === 'co') log.got = this.deliver(); log.lost = this.P.map((p, i) => before[i] - p.hp); log.halved = halved; return log;
    }
  }
  const api = { COLS, ROWS, BENCH, MAXLV, PARTS, U, CN, TRAITS, ITEMS, LEAD, leadLv, LM, TILE, BLESS_AT, AUGMENTS, fuse, dist, BLESS, ODDS, POOL, XPNEED, MONSTER, CM, traits, gains, guarded, is, EMB, base, Fight, Game, seeded, hpMax };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Chess = api;
})(typeof self !== 'undefined' ? self : this);
