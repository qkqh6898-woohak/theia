import re
p='site/chess.js';s=open(p,encoding='utf-8',newline='').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a);s=s.replace(a,b)
at={'court':'3, 5, 7, 10','dark':'2, 4, 6','mage':'2, 4, 6'}
for k,v in at.items():
    s,n=re.subn(rf"(    {k}: \{{ n: '[^']+', at: )\[[^\]]*\]",rf"\g<1>[{v}]",s);assert n==1,k
# unique traits of the four 5-cost knights, emblems
r("  const CN = {","  const UNIQ = { seraph: 'wing', bellona: 'spark', nyx: 'veil', hecate: 'road' }; // one-knight traits of the 5-cost knights\n  const EMB = { ag: ['raider'], bg: ['archer'], cg: ['knight'], dg: ['sage'], eg: ['temple'], fg: ['court'], gg: ['court', 'temple'] }; // emblems: the wearer also counts for this trait\n  const CN = {")
r("cls: CLS[c.id], grp: GRP[c.id],","cls: CLS[c.id], grp: GRP[c.id], uq: UNIQ[c.id] || null,")
i=s.index("  function traits(units) {");j=s.index("  // traits that switch on or step up")
s=s[:i]+'''  const wears = (items, k) => (items || []).some(i => EMB[i] && EMB[i].includes(k));
  const is = (id, items, k) => { const u = U[id]; return !!u && (u.el === k || u.cls === k || u.grp === k || u.uq === k || wears(items, k)); };
  function traits(units) {
    const own = new Map(), n = {}; // the same knight twice counts once, emblems of both count
    for (const u of units) { const d = U[u.id]; if (!d) continue; if (!own.has(u.id)) own.set(u.id, new Set([d.el, d.cls, d.grp, ...(d.uq ? [d.uq] : [])])); for (const i of u.items || []) for (const k of EMB[i] || []) own.get(u.id).add(k); }
    for (const S of own.values()) for (const k of S) n[k] = (n[k] || 0) + 1;
    return Object.entries(n).map(([k, v]) => ({ k, v, lv: TRAITS[k].at.filter(a => v >= a).length })).sort((a, b) => !!TRAITS[a.k].uq - !!TRAITS[b.k].uq || b.lv - a.lv || b.v - a.v);
  }
'''+s[j:]
r("units.some(x => U[x.id].grp === 'court' && dist(at(u), at(x)) <= 1)","units.some(x => is(x.id, x.items, 'court') && dist(at(u), at(x)) <= 1)")
r("court: d && d.grp === 'court' ? v([0, .08, .16, .3, .6], T.court) : 0, jump: d && d.cls === 'raider' ?","court: is(q.id, q.items, 'court') ? v([0, .1, .18, .32, .6], T.court) : 0, jump: is(q.id, q.items, 'raider') ?")
r("v([0, .12, .35], T.sage)","v([0, .15, .4], T.sage)")
r("v([0, .08, .16, .28, .5], T.temple)","v([0, .07, .14, .24, .45], T.temple)")
r("v([0, .06, .12], T.forge)","v([0, .05, .11], T.forge)")
r("this.pray = [0, 0]; this.nt","this.pray = [0, 0]; this.wing = [0, 0]; this.nt")
r("      for (const u of this.U) if (u.court) for","      for (const u of this.U) { if (u.id === 'seraph') this.wing[u.side] = 1; if (u.id === 'hecate') for (const x of this.U) if (x.side === u.side && !x.lit) { x.lit = 1; x.mana = Math.min(x.m, x.mana + x.m * .25); } }\n      for (const u of this.U) if (u.court) for")
r("has = i => (q.items || []).filter(x => x === i).length; let u;","has = i => (q.items || []).filter(x => x === i).length, on1 = k => is(q.id, q.items, k); let u;")
r("p('a', 'ab', 'ac', 'ad', 'ae', 'af')","p('a', 'ab', 'ac', 'ad', 'ae', 'af', 'ag')")
r("v([1, 1.2, 1.45, 1.85], T.fire)","v([1, 1.15, 1.35, 1.65], T.fire)")
r("(d.cls === 'raider' ? v([1, 1.12","(on1('raider') ? v([1, 1.12")
r("(d.grp === 'court' && T.court > 3 ? 1.4 : 1)","(on1('court') && T.court > 3 ? 1.4 : 1)")
r("(d.grp === 'temple' && T.temple > 3 ? 1.4 : 1)","(on1('temple') && T.temple > 3 ? 1.35 : 1)")
r("p('e', 'ae', 'be', 'ce', 'de', 'ef')","p('e', 'ae', 'be', 'ce', 'de', 'ef', 'eg') + .15 * has('gg')")
r("p('b', 'ab', 'bd', 'be')","p('b', 'ab', 'bd', 'be', 'bg')")
r("(d.cls === 'archer' ? v([1, 1.22, 1.6, 2.1], T.archer) : 1);","(on1('archer') ? v([1, 1.25, 1.65, 2.2], T.archer) : 1); if (on1('archer') && T.archer > 1) u.rg++;")
r("v([0, .3, .55, .8], T.dark)","v([0, .2, .4, .65], T.dark)")
r("p('f', 'af', 'cf', 'df', 'ef')","p('f', 'af', 'cf', 'df', 'ef', 'fg')")
r("v([0, .1, .26], T.water)","v([0, .12, .28], T.water)")
r("(d && d.cls === 'knight' ? v([1, .8, .62, .45], T.knight) : 1)","(on1('knight') ? v([1, .8, .65, .52], T.knight) : 1)")
r("has('c') + has('ce') + has('cf'))","has('c') + has('ce') + has('cf') + has('cg'))")
r("(has('d') + has('de') + has('df'))","(has('d') + has('de') + has('df') + has('dg'))")
r("v([1, 1.55, 2, 2.5], T.mage)","v([1, 1.4, 1.85, 2.5], T.mage)")
r("u.ward = has('ce');","u.ward = has('ce') + (q.id === 'nyx'); u.burn = d && d.el === 'fire' ? v([0, .01, .015, .025], T.fire) : 0; u.ex = d && d.el === 'dark' ? v([0, .08, .13, .2], T.dark) : 0; u.wound = has('bb'); u.brk = has('bf');")
r("'chain', 'thorn', 'storm'])","'chain', 'thorn', 'storm', 'burn', 'ex', 'wound', 'brk'])")
r("u[k] = n[k];\n","u[k] = n[k]; if (u.kills) u.atk *= 1 + .15 * u.kills;\n") if "u[k] = n[k];\n" in s else r("u[k] = n[k];\r\n","u[k] = n[k]; if (u.kills) u.atk *= 1 + .15 * u.kills;\r\n")
r("* b.dr * ot *","* b.dr * (b.brT > this.t ? 1.1 : 1) * ot *")
r("const s = Math.min(b.sh, d); b.sh -= s; const h = Math.min(b.hp, d - s); b.hp -= h; a.dealt += s + h; b.mana","if (a.ex && !b.boss && b.hp + b.sh > d && b.hp + b.sh - d < b.max * a.ex) d = Math.ceil(b.hp + b.sh); // dark finishes the weak\n      const s = Math.min(b.sh, d); b.sh -= s; const h = Math.min(b.hp, d - s); b.hp -= h; a.dealt += s + h; if (a.side !== b.side) { if (a.burn) { b.buT = this.t + 3; b.bu = Math.max(b.buT > this.t && b.bu || 0, a.burn); b.buA = a; } if (a.wound) b.woT = this.t + 5; if (a.brk) b.brT = this.t + 3; } b.mana")
r("const gone = b.hp <= 0; if (gone","const gone = b.hp <= 0; if (gone && a.id === 'bellona' && a.hp > 0 && a !== b && a.kills < 5) { a.kills++; a.atk *= (1 + .15 * a.kills) / (1 + .15 * (a.kills - 1)); } if (gone")
r("u.wore = (q.items || []).slice(); u.sapT = 0;","u.wore = (q.items || []).slice(); u.sapT = u.buT = u.woT = u.brT = u.bu = u.kills = 0;")
r("if (b.d && b.d.grp === 'temple' && this.pray","if (is(b.id, b.wore, 'temple') && this.pray")
r("this.low(b); } else { this.first","this.low(b); } else if (this.wing[b.side] && b.id !== 'seraph' && b.d && this.U.some(x => x.id === 'seraph' && x.side === b.side && x.hp > 0)) { this.wing[b.side] = 0; b.hp = Math.round(b.max * .35); b.mana = 0; this.ev.push({ t: 'rise', b }); } else { this.first")
r("heal(b, v) { const h = Math.min(b.max - b.hp, Math.round(v));","heal(b, v) { const h = Math.min(b.max - b.hp, Math.round(v * (b.woT > this.t ? .6 : 1)));")
r("u.hp + u.max * u.rgn * dt);","u.hp + u.max * u.rgn * (u.woT > this.t ? .6 : 1) * dt);")
r("      if (this.t >= this.nt) {","      if (Math.floor(this.t) !== Math.floor(t0)) for (const u of this.U) if (u.hp > 0 && u.buT > this.t) this.raw(u.buA, u, u.max * u.bu / (u.boss ? 3 : 1));\n      if (this.t >= this.nt) {")
r("Object.keys(TRAITS)), roll","Object.keys(TRAITS).filter(k => !TRAITS[k].uq)), roll")
r("const PARTS = ['a', 'b', 'c', 'd', 'e', 'f'];","const PARTS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];")
r("const i = pick(this.rnd, PARTS); p.items","const i = this.rnd() < .09 ? 'g' : pick(this.rnd, PARTS.slice(0, 6)); p.items")
# loss streaks pay when they end
r("win = p => { won.add(p); p.streak = p.streak > 0 ? p.streak + 1 : 1; const m = traits(this.board(p)).find(t => t.k === 'merc'); p.gold += 1 + [0, 1, 3][m ? m.lv : 0]; }","win = p => { won.add(p); const lost = Math.max(0, -p.streak), m = (traits(this.board(p)).find(t => t.k === 'merc') || {}).lv || 0; p.streak = p.streak > 0 ? p.streak + 1 : 1; p.gold += 1 + [0, 1, 2][m] + Math.min([0, 3, 6][m], lost); }")
# bots value a trait more when one knight completes a step
r("* .2 + (d.el === p.style.love || d.cls === p.style.love ? .25 : 0); }","* .2 + (is(u.id, u.items, p.style.love) ? .25 : 0); }")
r("    x: { n: '회수 자석'","    g: { n: '세계수 가지', d: '체력 +10%' }, ag: { n: 'ag', d: '' }, bg: { n: 'bg', d: '' }, cg: { n: 'cg', d: '' }, dg: { n: 'dg', d: '' }, eg: { n: 'eg', d: '' }, fg: { n: 'fg', d: '' }, gg: { n: 'gg', d: '' },\n    x: { n: '회수 자석'")
r(".2 * p('e',",".1 * has('g') + .2 * p('e',")
s,n=re.subn(r"(    raider: \{ n: .*?\})(\r?\n  \};)",r"\1,\2".replace(',\\2',""",
    wing: { n: 'wing', uq: 1, at: [1], c: '', d: [''] },
    spark: { n: 'spark', uq: 1, at: [1], c: '', d: [''] },
    veil: { n: 'veil', uq: 1, at: [1], c: '', d: [''] },
    road: { n: 'road', uq: 1, at: [1], c: '', d: [''] }\\2"""),s,flags=re.S);assert n==1
r("traits, gains, guarded,","traits, gains, guarded, is, EMB,")
open(p,'w',encoding='utf-8',newline='').write(s)
