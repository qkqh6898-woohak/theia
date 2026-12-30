// Game rules only: no DOM here, so sim.js can test it in Node.
(function (root) {
  const EL = { fire: '화', water: '수', wind: '풍', light: '광', dark: '암' };
  const ELN = { fire: '불', water: '물', wind: '바람', light: '빛', dark: '어둠' };
  const BEATS = { fire: 'wind', wind: 'water', water: 'fire', light: 'dark', dark: 'light' };
  // k = skill kind, p = power, x = extra
  const CARDS = [
    { id: 'flame', name: '브륀힐드', el: 'fire', r: 3, atk: 1.12, hp: 1.0, t1: '떠돌이 용병', t2: '홍염의 발키리', sk: '봉황참', k: 'aoe', p: 1.9, d: '적 전체에 강력한 불 속성 피해' },
    { id: 'mage', name: '키르케', el: 'fire', r: 2, atk: 1.2, hp: .8, t1: '견습 화염술사', t2: '진홍의 대마도사', sk: '화염진', k: 'nuke', p: 4.0, d: '적 1명에게 막대한 불 속성 피해' },
    { id: 'fw', name: '유즈하', el: 'fire', r: 1, atk: 1.05, hp: .95, t1: '불꽃 장인', t2: '축제의 명사수', sk: '불꽃비', k: 'multi', p: .95, x: 5, d: '무작위 적을 5회 공격' },
    { id: 'ice', name: '스카디', el: 'water', r: 3, atk: .85, hp: 1.5, t1: '설원의 기사', t2: '빙하의 성기사', sk: '빙벽', k: 'shield', p: .3, d: '아군 전체에 보호막 부여' },
    { id: 'sea', name: '네리사', el: 'water', r: 2, atk: .8, hp: 1.05, t1: '항구의 음유시인', t2: '심해의 가희', sk: '아리아', k: 'heal', p: .3, d: '아군 전체 체력 회복' },
    { id: 'adm', name: '탈라사', el: 'water', r: 1, atk: 1.05, hp: 1.05, t1: '항해사', t2: '푸른 바다의 제독', sk: '해룡격', k: 'weaken', p: 2.6, x: .3, d: '적 1명에게 큰 피해 · 대상 공격력 감소' },
    { id: 'elf', name: '다프네', el: 'wind', r: 3, atk: 1.15, hp: .9, t1: '숲의 순찰자', t2: '세계수의 여왕', sk: '화살비', k: 'multi', p: 1.0, x: 7, d: '무작위 적을 7회 공격' },
    { id: 'flo', name: '플로라', el: 'wind', r: 2, atk: .85, hp: 1.05, t1: '견습 정원사', t2: '봄의 여신', sk: '만개', k: 'heal', p: .3, d: '아군 전체 체력 회복' },
    { id: 'sky', name: '시엘', el: 'wind', r: 1, atk: 1.1, hp: .95, t1: '바람의 전령', t2: '창공의 용기사', sk: '질풍창', k: 'nuke', p: 3.4, d: '적 1명에게 강력한 바람 속성 피해' },
    { id: 'seraph', name: '프시케', el: 'light', r: 3, atk: .95, hp: 1.1, t1: '수습 사제', t2: '여섯 날개의 성녀', sk: '은총', k: 'bless', p: .24, x: .35, d: '아군 전체 체력 회복 · 공격력 증가' },
    { id: 'pri', name: '아델하이트', el: 'light', r: 2, atk: .95, hp: 1.3, t1: '근위대 후보생', t2: '성검의 공주', sk: '빛의 검', k: 'nuke', p: 3.5, d: '적 1명에게 막대한 빛 속성 피해' },
    { id: 'eng', name: '네이트', el: 'light', r: 1, atk: 1.0, hp: 1.0, t1: '공방 기술자', t2: '천공의 발명가', sk: '뇌광포', k: 'aoe', p: 1.4, d: '적 전체에 빛 속성 피해' },
    { id: 'star', name: '누트', el: 'dark', r: 3, atk: 1.0, hp: .95, t1: '유랑 점성술사', t2: '별을 읽는 여제', sk: '개기일식', k: 'cosmos', p: 1.4, x: 22, d: '적 전체 공격 · 다른 아군의 스킬 게이지 충전' },
    { id: 'puppet', name: '로자문드', el: 'dark', r: 2, atk: 1.0, hp: 1.05, t1: '인형 수리공', t2: '달밤의 인형술사', sk: '붉은 실', k: 'stun', p: 2.6, x: 3.5, d: '적 1명을 공격해 잠시 기절시킴' },
    { id: 'ass', name: '루나', el: 'dark', r: 1, atk: 1.15, hp: .85, t1: '밤의 전령', t2: '초승달의 암살자', sk: '달그림자', k: 'exec', p: 2.6, d: '적 1명 공격 · 대상 체력이 50% 미만이면 피해 2배' },
    { id: 'naura', name: '아레투사', el: 'water', r: 1, atk: 1.05, hp: 0.95, t1: '수문지기', t2: '황동 석궁의 명수', sk: '황동 연사', k: 'multi', p: 0.95, x: 5, d: '무작위 적을 5회 공격' },
    { id: 'pyra', name: '피라', el: 'fire', r: 1, atk: 1.1, hp: 0.9, t1: '신전 궁수', t2: '신전의 불꽃 궁수', sk: '불씨 화살', k: 'multi', p: 0.95, x: 5, d: '무작위 적을 5회 공격' },
    { id: 'hestia', name: '헤스티아', el: 'fire', r: 1, atk: 0.8, hp: 1.1, t1: '화덕 장인', t2: '성화의 수호자', sk: '온기', k: 'heal', p: 0.28, d: '아군 전체 체력 회복' },
    { id: 'iris', name: '이리스', el: 'wind', r: 1, atk: 1.1, hp: 0.85, t1: '학술원 신입', t2: '무지개의 마법사', sk: '무지갯빛', k: 'nuke', p: 3.4, d: '적 1명에게 막대한 바람 속성 피해' },
    { id: 'argo', name: '아르고', el: 'light', r: 1, atk: 0.85, hp: 1.35, t1: '노련한 대장장이', t2: '일식의 방패 기사', sk: '일식 방패', k: 'shield', p: 0.26, d: '아군 전체에 보호막 부여' },
    { id: 'merkan', name: '라파엘', el: 'dark', r: 2, atk: 0.8, hp: 1.1, t1: '야전 의무관', t2: '전장의 등불', sk: '치유 등불', k: 'heal', p: 0.3, d: '아군 전체 체력 회복' },
    { id: 'tethys', name: '테티스', el: 'water', r: 2, atk: 1.0, hp: 0.95, t1: '물의 신관', t2: '물결을 엮는 신관', sk: '물구슬', k: 'aoe', p: 1.6, d: '적 전체에 물 속성 피해' },
    { id: 'zephyra', name: '제피라', el: 'wind', r: 1, atk: 0.85, hp: 1.35, t1: '왕실 방패병', t2: '바람의 근위대장', sk: '바람 방패', k: 'shield', p: 0.26, d: '아군 전체에 보호막 부여' },
    { id: 'electra', name: '엘렉트라', el: 'light', r: 1, atk: 1.15, hp: 0.85, t1: '쌍검 기술자', t2: '번개를 벼리는 자', sk: '벼락 쌍검', k: 'exec', p: 2.6, d: '적 1명 공격 · 대상 체력이 50% 미만이면 피해 2배' },
    { id: 'aulen', name: '헤르메스', el: 'wind', r: 2, atk: 0.95, hp: 1.0, t1: '왕실 사절', t2: '하늘길의 사절', sk: '풍경 소리', k: 'cosmos', p: 1.2, x: 18, d: '적 전체 공격 · 다른 아군의 스킬 게이지 충전' },
    { id: 'enyo', name: '에니오', el: 'fire', r: 2, atk: 1.2, hp: 0.85, t1: '쌍곡도 용병', t2: '잿불의 칼잡이', sk: '잿불 베기', k: 'exec', p: 2.8, d: '적 1명 공격 · 대상 체력이 50% 미만이면 피해 2배' },
    { id: 'naiad', name: '나이아드', el: 'water', r: 2, atk: 0.85, hp: 1.1, t1: '샘의 정령', t2: '은빛 하프의 신관', sk: '샘의 선율', k: 'bless', p: 0.2, x: 0.25, d: '아군 전체 체력 회복 · 공격력 증가' },
    { id: 'atalan', name: '아탈란', el: 'wind', r: 2, atk: 1.1, hp: 1.0, t1: '공방의 주자', t2: '강철 다리의 질주자', sk: '발목 차기', k: 'weaken', p: 2.8, x: 0.3, d: '적 1명 공격 · 대상 공격력 감소' },
    { id: 'urania', name: '우라니아', el: 'light', r: 2, atk: 1.1, hp: 0.9, t1: '별자리 학자', t2: '별길을 읽는 현자', sk: '별빛 궤도', k: 'aoe', p: 1.6, d: '적 전체에 빛 속성 피해' },
    { id: 'galatea', name: '갈라테아', el: 'water', r: 2, atk: 1.15, hp: 0.95, t1: '왕실 근위병', t2: '수정 활의 근위대장', sk: '수정 화살', k: 'nuke', p: 3.9, d: '적 1명에게 막대한 물 속성 피해' },
    { id: 'athena', name: '아테나', el: 'light', r: 3, atk: 0.95, hp: 1.4, t1: '올빼미 기사', t2: '태양 방패의 성기사', sk: '태양 강타', k: 'stun', p: 2.9, x: 3.5, d: '적 1명을 공격해 잠시 기절시킴' },
    { id: 'selene', name: '셀레네', el: 'dark', r: 3, atk: 1.15, hp: 0.9, t1: '달을 보는 학자', t2: '달빛의 명사수', sk: '달빛 연발', k: 'multi', p: 1.0, x: 7, d: '무작위 적을 7회 공격' },
    { id: 'bellona', name: '벨로나', el: 'fire', r: 3, atk: 1.18, hp: 0.95, t1: '전쟁 무녀', t2: '불꽃 창의 무녀', sk: '불꽃 파도', k: 'aoe', p: 1.9, d: '적 전체에 강력한 불 속성 피해' },
    { id: 'nyx', name: '닉스', el: 'dark', r: 3, atk: 1.0, hp: 1.35, t1: '밤의 기사', t2: '별밤의 대검 기사', sk: '밤의 칼날', k: 'aoe', p: 1.7, d: '적 전체에 강력한 어둠 속성 피해' },
    { id: 'hecate', name: '헤카테', el: 'dark', r: 3, atk: 0.95, hp: 1.1, t1: '갈림길 신관', t2: '세 등불의 길잡이', sk: '세 등불', k: 'bless', p: 0.24, x: 0.35, d: '아군 전체 체력 회복 · 공격력 증가' }
  ];
  const GONE = ['fw', 'sea', 'sky', 'pri', 'puppet']; // resting knights: art kept, not in play
  for (let i = CARDS.length; i--;) if (GONE.includes(CARDS[i].id)) CARDS.splice(i, 1);
  const ADV_CARDS = [
    { id: 'astraea', name: '아스트라이아', el: 'dark', r: 5, advTier: 5, atk: 1.06, hp: 0.96, t1: '별밤의 마녀', t2: '성좌를 엮는 대마녀', sk: '성좌의 속삭임', k: 'cosmos', p: 1.45, x: 22, d: '적 전체 공격 · 다른 아군의 스킬 게이지 충전' },
    { id: 'freya', name: '프레이야', el: 'water', r: 4, advTier: 5, atk: 0.92, hp: 1.38, t1: '서리 숲의 영애', t2: '빙설의 여왕', sk: '만년설의 가호', k: 'shield', p: 0.32, d: '아군 전체에 보호막 부여' },
    { id: 'calypso', name: '칼립소', el: 'water', r: 3, advTier: 4, atk: 0.88, hp: 1.08, t1: '해안 성채의 수호자', t2: '푸른 파도의 영애', sk: '파도의 선율', k: 'heal', p: 0.3, d: '아군 전체 체력 회복' },
    { id: 'persephone', name: '페르세포네', el: 'fire', r: 2, advTier: 3, atk: 1.12, hp: 0.92, t1: '단풍 숲의 영애', t2: '홍엽의 여군주', sk: '홍엽의 불꽃', k: 'aoe', p: 1.65, d: '적 전체에 강력한 불 속성 피해' }
  ];
  const ALL_CARDS = [...CARDS, ...ADV_CARDS];
  const BY = Object.fromEntries(ALL_CARDS.map(c => [c.id, c]));
  const adventureOnly = new Map();
  const skillLimits = {
    aoe: [1.1, 2.0, 0], nuke: [2.6, 4.0, 0], multi: [.7, 1.05, 7],
    shield: [.15, .32, 0], heal: [.16, .32, 0], bless: [.12, .26, .35],
    weaken: [1.9, 3.0, .35], stun: [1.9, 3.0, 3.5], exec: [1.8, 2.8, 0],
    cosmos: [1.0, 1.6, 24],
  };
  const number = (v, low, high, fallback) => Number.isFinite(v) ? Math.min(high, Math.max(low, v)) : fallback;
  function adventureStats(card) {
    const atk = number(card.atk, .76, 1.22, 1);
    return {
      atk,
      hp: Math.min(number(card.hp, .8, 1.42, 1), 2.40 - atk),
      r: Math.round(number(card.r, 1, 3, 1)),
    };
  }
  function registerAdventureCards(cards) {
    for (const card of cards) {
      const { id, name, el, k } = card || {};
      if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9_-]{0,79}$/.test(id) || (Object.hasOwn(BY, id) && !adventureOnly.has(id))
        || typeof name !== 'string' || !name.trim() || !Object.hasOwn(EL, el) || !Object.hasOwn(skillLimits, k)) continue;
      const label = (v, fallback, limit) => typeof v === 'string' && v.trim() ? v.trim().slice(0, limit) : fallback;
      const [powerMin, powerMax, extraMax] = skillLimits[k];
      const c = {
        ...card, ...adventureStats(card), id, name: label(name, '별의 기사', 32), p: number(card.p, powerMin, powerMax, powerMin),
        t1: label(card.t1, '모험가', 32), t2: label(card.t2, '별빛의 수호자', 32),
        sk: label(card.sk, '별무리', 32), d: label(card.d, '스킬을 발동합니다.', 120),
        x: k === 'multi' ? Math.round(number(card.x, 3, extraMax, 5))
          : number(card.x, 0, extraMax, extraMax * .75),
        adventure: true,
      };
      BY[id] = c;
      adventureOnly.set(id, c);
    }
    return [...adventureOnly.values()];
  }
  const adventureCards = () => [...ALL_CARDS, ...adventureOnly.values()];
  const MON = {
    slime: { n: '물빛 슬라임', el: 'water', atk: .8, hp: .9 }, wolf: { n: '잿불 늑대', el: 'fire', atk: 1.15, hp: .85 },
    golem: { n: '수정 골렘', el: 'water', atk: .85, hp: 1.4 }, grif: { n: '창공의 그리핀', el: 'wind', atk: 1.1, hp: 1 },
    knight: { n: '흑장미 갑주', el: 'dark', atk: 1.15, hp: 1.15 }, mimic: { n: '황금 미믹', el: 'light', atk: 1, hp: 1.1 },
    gold: { n: '여명의 황금룡', el: 'light', boss: 1, atk: 1.2, hp: 3.2 }, ecl: { n: '일식의 흑룡', el: 'dark', boss: 1, atk: 1.5, hp: 5 }
  };
  const S = (n, bg, ...w) => ({ n, bg, w });
  const STAGES = [
    S('구름 위 폐허', 1, ['slime'], ['slime', 'slime']), S('늑대의 길', 1, ['wolf'], ['slime', 'wolf']),
    S('무너진 회랑', 1, ['slime', 'wolf'], ['grif']), S('왕실 보물고', 1, ['mimic'], ['wolf', 'grif']),
    S('황금룡의 둥지', 1, ['wolf', 'slime'], ['gold']),
    S('수정 숲 입구', 2, ['golem'], ['grif', 'slime']), S('별빛 샘터', 2, ['slime', 'golem'], ['golem', 'mimic']),
    S('바람의 갈림길', 2, ['grif', 'grif'], ['wolf', 'grif', 'wolf']), S('골렘의 관문', 2, ['golem', 'mimic'], ['golem', 'golem']),
    S('숲을 삼킨 용', 2, ['grif', 'golem', 'grif'], ['gold']),
    S('검은 성문', 3, ['knight'], ['knight', 'wolf']), S('망령의 전당', 3, ['knight', 'knight'], ['mimic', 'knight', 'mimic']),
    S('보랏빛 예배당', 3, ['wolf', 'knight', 'grif'], ['knight', 'golem', 'knight']), S('왕좌로 가는 길', 3, ['mimic', 'knight'], ['gold']),
    S('일식의 왕좌', 3, ['knight', 'knight'], ['ecl'])
  ];
  const KG = 1.05, KL = .1, KH = 1900, KA = 160; // enemy growth
  const RB = [0, 1, 1.13, 1.28, 1.46, 1.68], RN = ['', 'R', 'SR', 'SSR', 'UR', 'LR'];
  const maxLv = o => o.evo ? 40 : 20;
  const lvCost = lv => Math.round(40 * Math.pow(1.1, lv - 1));
  const EVO_LV = 8, EVO_COPY = 2, EVO_GOLD = 500, SOUL = 3;
  const soulNeed = o => Math.max(0, EVO_COPY - o.copies) * SOUL; // souls stand in for missing copies
  function statsForCard(card, o = { lv: 1 }) {
    const c = BY[card.id] === card ? card : adventureStats(card);
    const m = RB[c.r] * (1 + .09 * (o.lv - 1)) * (o.evo ? 1.45 : 1) * (1 + .04 * (o.plus || 0));
    return { atk: Math.round(100 * c.atk * m), hp: Math.round(950 * c.hp * m) };
  }
  const stats = (id, o) => statsForCard(BY[id], o);
  const power = (id, o) => { const s = stats(id, o); return Math.round(s.atk * 2 + s.hp / 4); };
  const idleRate = s => Math.round((60 + 25 * s.cleared) * (1 + .25 * (s.castle - 1))); // gold per hour
  const castleCost = lv => Math.round(300 * Math.pow(1.7, lv - 1));
  const IDLE_MAX = 12;

  function newSave(now) { return { v: 1, souls: 0, gold: 300, gems: 300, cards: {}, team: [], adventureTeam: [], adventureOwned: [], cleared: 0, castle: 1, idleAt: now || 0, pity: 0, pulls: 0 }; }
  function retire(s) { // give back what was spent on cards that left the game
    const r = { n: 0, gold: 0, gems: 0 };
    for (const id of Object.keys(s.cards)) if (!Object.hasOwn(BY, id) && !s.adventureOwned?.includes(id)) { const o = s.cards[id]; r.n++; for (let l = 1; l < o.lv; l++) r.gold += lvCost(l); if (o.evo) r.gold += EVO_GOLD; r.gems += 30 * (1 + (o.copies || 0) + (o.evo ? EVO_COPY : 0) + (o.plus || 0)); delete s.cards[id]; }
    if (!r.n) return null; s.gold += r.gold; s.gems += r.gems; s.team = s.team.filter(id => s.cards[id]);
    for (const id of CARDS.map(c => c.id).filter(id => s.cards[id]).sort((a, b) => power(b, s.cards[b]) - power(a, s.cards[a]))) if (s.team.length < 5 && !s.team.includes(id)) s.team.push(id);
    return r;
  }
  function addCard(s, id) {
    const o = s.cards[id];
    if (!o) { s.cards[id] = { lv: 1, copies: 0, evo: 0, plus: 0 }; if (s.team.length < 5) s.team.push(id); return 'new'; }
    if (o.evo && o.copies >= 1 && o.plus < 10) { o.plus++; return 'plus'; }
    if (o.evo && o.plus >= 10) { s.gold += 200; return 'gold'; }
    o.copies++; return 'copy';
  }
  function pull(s, n, rnd) {
    const cost = n * 30; if (s.gems < cost) return null; s.gems -= cost;
    const out = []; let good = 0;
    for (let i = 0; i < n; i++) {
      let r, q = rnd(); s.pity++; s.pulls++;
      if (s.pity >= 40 || q < .06) r = 3; else if (q < .34 || (n === 10 && i === 9 && !good)) r = 2; else r = 1;
      if (r > 1) good = 1; if (r === 3) s.pity = 0;
      const pool = CARDS.filter(c => c.r === r), c = pool[Math.floor(rnd() * pool.length)];
      out.push({ id: c.id, r, got: addCard(s, c.id) });
    }
    return out;
  }
  function levelUp(s, id, times) {
    const o = s.cards[id]; let n = 0;
    while (n < times && o.lv < maxLv(o) && s.gold >= lvCost(o.lv)) { s.gold -= lvCost(o.lv); o.lv++; n++; }
    return n;
  }
  const canEvolve = (s, id) => { const o = s.cards[id]; return !!o && !o.evo && o.lv >= EVO_LV && s.souls >= soulNeed(o) && s.gold >= EVO_GOLD; };
  function evolve(s, id) { if (!canEvolve(s, id)) return false; const o = s.cards[id]; s.souls -= soulNeed(o); o.copies = Math.max(0, o.copies - EVO_COPY); s.gold -= EVO_GOLD; o.evo = 1; return true; }
  function reward(s, st, win) {
    const first = win && st === s.cleared, g = win ? 90 + st * 45 : 25 + st * 8;
    const r = { gold: first ? g * 2 : g, gems: first ? ((st + 1) % 5 ? 90 : 240) : win ? 15 : 0, souls: win ? ((st + 1) % 5 ? 1 : 3) : 0, first };
    s.gold += r.gold; s.gems += r.gems; s.souls += r.souls; if (first) s.cleared++; return r;
  }
  function idle(s, now) { const h = Math.min(IDLE_MAX, Math.max(0, (now - s.idleAt) / 36e5)); return { h, gold: Math.floor(h * idleRate(s)), gems: Math.floor(h * 2.5) }; }
  const elMul = (a, b) => BEATS[a] === b ? 1.4 : (BEATS[b] === a && a !== 'light' && a !== 'dark') ? .75 : 1;

  const drawLv = st => Math.min(10, 2 + Math.floor(st / 2)), baseLv = st => BASE[st], BASE = [1, 1, 1, 1, 5, 2, 6, 11, 9, 18, 12, 23, 30, 29, 43];
  function draw(s, st, tier, odds, rnd) {
    const o = odds[drawLv(st)], out = [...new Set(s.adventureTeam || [])]
      .filter(id => Object.hasOwn(BY, id) && Object.hasOwn(s.cards, id)).slice(0, 5);
    if (!out.length) {
      const illustrated = [...adventureOnly.values()].filter(c => Object.hasOwn(s.cards, c.id));
      const animated = illustrated.filter(c => c.motion);
      const suggested = animated.length ? animated : illustrated;
      if (suggested.length) out.push(suggested[Math.floor(rnd() * suggested.length)].id);
    }
    while (out.length < 5) {
      const available = ALL_CARDS.filter(c => !out.includes(c.id));
      const cardTier = c => tier[c.id] || c.advTier || 3;
      const weights = o.map((probability, index) => available.some(c => cardTier(c) === index + 1) ? probability : 0);
      const sum = weights.reduce((a, b) => a + b, 0);
      let q = rnd() * sum;
      const selectedTier = weights.findIndex(weight => (q -= weight) < 0) + 1;
      const pool = selectedTier ? available.filter(c => cardTier(c) === selectedTier) : available;
      out.push(pool[Math.floor(rnd() * pool.length)].id);
    }
    const cards = {}; for (const id of out) { const c = s.cards[id]; cards[id] = { lv: baseLv(st) + (c ? c.lv >> 1 : 0), evo: c ? c.evo : 0, plus: c ? c.plus : 0, copies: 0 }; }
    return { team: out, cards };
  }

  class Battle {
    constructor(s, st, rnd) {
      this.rnd = rnd; this.st = st; this.stage = STAGES[st]; this.wave = -1; this.time = 0; this.ev = []; this.over = null; this.auto = true;
      this.A = s.team.map((id, i) => {
        const o = s.cards[id], q = stats(id, o), c = BY[id];
        return { side: 0, i, id, c, el: c.el, atk: q.atk, max: q.hp, hp: q.hp, sh: 0, g: 20 + i * 6, cd: .6 + i * .35, iv: 2, evo: o.evo, up: 0, upT: 0, stun: 0, dn: 0, dnT: 0 };
      });
      this.next();
    }
    next() {
      this.wave++; const w = this.stage.w[this.wave], k = KG ** this.st * (1 + this.st * KL);
      this.B = w.map((m, i) => { const d = MON[m], hp = Math.round(KH * d.hp * k);
        return { side: 1, i, id: m, c: d, el: d.el, atk: Math.round(KA * d.atk * k), max: hp, hp, sh: 0, g: 0, cd: 1.4 + i * .5, iv: d.boss ? 2.2 : 2.4, boss: d.boss, up: 0, upT: 0, stun: 0, dn: 0, dnT: 0 }; });
      this.ev.push({ t: 'wave', n: this.wave });
    }
    alive(L) { return L.filter(u => u.hp > 0); }
    hit(a, b, p, o = {}) {
      if (b.hp <= 0) return;
      const m = elMul(a.el, b.el), crit = this.rnd() < .12;
      let d = a.atk * p * m * (crit ? 1.6 : 1) * (.92 + this.rnd() * .16) * (1 + a.up) * (1 - a.dn); d = Math.max(1, Math.round(d));
      const s = Math.min(b.sh, d); b.sh -= s; b.hp = Math.max(0, b.hp - (d - s)); b.g = Math.min(100, b.g + (b.side ? 5 : 7));
      this.ev.push({ t: 'hit', a, b, d, crit, m, sk: !!o.sk });
      if (b.hp <= 0) this.ev.push({ t: 'die', b });
    }
    heal(u, v) { if (u.hp <= 0) return; const h = Math.min(u.max - u.hp, Math.round(v)); u.hp += h; this.ev.push({ t: 'heal', b: u, d: h }); }
    target(a) { const L = this.alive(a.side ? this.A : this.B); if (!L.length) return null;
      if (a.side) return L[Math.floor(this.rnd() * L.length)];
      return L.slice().sort((x, y) => elMul(a.el, y.el) - elMul(a.el, x.el) || x.hp - y.hp)[0]; }
    ready(u) { return u.hp > 0 && u.g >= 100 && u.stun <= 0 && !this.over; }
    skill(u) {
      if (!this.ready(u)) return false;
      const F = this.alive(u.side ? this.A : this.B), M = this.alive(u.side ? this.B : this.A); if (!F.length) return false;
      u.g = 0; this.ev.push({ t: 'skill', u });
      if (u.side) { F.forEach(b => this.hit(u, b, u.boss ? 1.15 : .8, { sk: 1 })); return true; }
      const c = u.c, p = c.p, one = () => this.target(u), sk = { sk: 1 };
      if (c.k === 'aoe' || c.k === 'cosmos') F.forEach(b => this.hit(u, b, p, sk));
      if (c.k === 'cosmos') M.forEach(b => { if (b !== u) b.g = Math.min(100, b.g + c.x); });
      if (c.k === 'nuke') this.hit(u, one(), p, sk);
      if (c.k === 'multi') for (let i = 0; i < c.x; i++) { const L = this.alive(this.B); if (L.length) this.hit(u, L[Math.floor(this.rnd() * L.length)], p, sk); }
      if (c.k === 'exec') { const b = one(); this.hit(u, b, b.hp < b.max / 2 ? p * 2 : p, sk); }
      if (c.k === 'weaken') { const b = one(); this.hit(u, b, p, sk); b.dn = c.x; b.dnT = 6; }
      if (c.k === 'stun') { const b = one(); this.hit(u, b, p, sk); b.stun = b.boss ? c.x / 2 : c.x; }
      if (c.k === 'shield') { M.forEach(b => { b.sh = Math.round(u.max * p); }); this.ev.push({ t: 'shield', L: M }); }
      if (c.k === 'heal' || c.k === 'bless') M.forEach(b => this.heal(b, b.max * p));
      if (c.k === 'bless') M.forEach(b => { b.up = c.x; b.upT = 7; });
      return true;
    }
    step(dt) {
      if (this.over) return; this.time += dt;
      for (const u of [...this.A, ...this.B]) {
        if (u.hp <= 0) continue;
        if (u.upT > 0 && (u.upT -= dt) <= 0) u.up = 0; if (u.dnT > 0 && (u.dnT -= dt) <= 0) u.dn = 0;
        if (u.stun > 0) { u.stun -= dt; continue; }
        if (u.g >= 100 && (u.side || this.auto) && !(u.side === 0 && (u.c.k === 'heal') && this.A.every(b => b.hp <= 0 || b.hp > b.max * .8)) && this.skill(u)) { u.cd = Math.max(u.cd, .8); continue; }
        if ((u.cd -= dt) <= 0) { const b = this.target(u); if (b) { this.hit(u, b, 1); u.g = Math.min(100, u.g + (u.side ? 11 : 17)); } u.cd = u.iv; }
        if (!this.alive(this.B).length || !this.alive(this.A).length) break;
      }
      if (!this.alive(this.A).length || this.time > 150) { this.over = 'lose'; this.ev.push({ t: 'end', win: false }); }
      else if (!this.alive(this.B).length) { if (this.wave + 1 < this.stage.w.length) this.next(); else { this.over = 'win'; this.ev.push({ t: 'end', win: true }); } }
    }
  }
  const api = { EL, ELN, BEATS, CARDS, ADV_CARDS, ALL_CARDS, BY, adventureCards, registerAdventureCards, MON, STAGES, RN, maxLv, lvCost, EVO_LV, EVO_COPY, EVO_GOLD, SOUL, soulNeed, stats, statsForCard, power, idleRate, castleCost, IDLE_MAX, newSave, retire, addCard, pull, levelUp, canEvolve, evolve, reward, idle, draw, drawLv, baseLv, BASE, Battle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Core = api;
})(typeof self !== 'undefined' ? self : this);
