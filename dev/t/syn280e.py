import re
p='site/chess.js';s=open(p,encoding='utf-8',newline='').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a);s=s.replace(a,b)
# trait steps are fixed when the fight starts: an emblem worn mid-fight counts from the next fight
r("this.wing = [0, 0]; this.nt","this.wing = [0, 0]; this.T = [A, B].map(S => Object.fromEntries(traits(S.units).map(x => [x.k, x.lv]))); this.nt")
r("const T = Object.fromEntries(traits(S.units).map(x => [x.k, x.lv])), v = (a, l)","const T = this.T[side], v = (a, l)")
r("const T = Object.fromEntries(traits(S.units).map(x => [x.k, x.lv])), old","const T = this.T[side], old")
# balance (dev/t/bal.js, ksum.py)
r("  const base = (id, star) => { const u = U[id], m = CM[u.cls], b = BASE[u.r]; return { atk: Math.round(b[0] * m.a * SM[star]), hp: Math.round(b[1] * m.h * SM[star]) }; };",
"  const ADJ = { ass: 1.08, hestia: 1.08, iris: 1.06, pyra: 1.05, tethys: 1.05, enyo: 1.04, aulen: .96, argo: .97, athena: .96 }; // small corrections from bot games\n  const base = (id, star) => { const u = U[id], m = CM[u.cls], b = BASE[u.r], k = SM[star] * (ADJ[id] || 1); return { atk: Math.round(b[0] * m.a * k), hp: Math.round(b[1] * m.h * k) }; };")
r("v([1, .8, .65, .52], T.knight)","v([1, .82, .7, .55], T.knight)");r("'-20%', '-35%', '-48%'","'-18%', '-30%', '-45%'")
r("v([0, .016, .035], T.healer)","v([0, .02, .04], T.healer)");r("'1.6%', '3.5%'","'2%', '4%'")
r("v([1, 1.15, 1.35, 1.65], T.fire)","v([1, 1.15, 1.4, 1.75], T.fire)");r("'공격력 +35% · 1초","'공격력 +40% · 1초");r("'공격력 +65% · 1초","'공격력 +75% · 1초")
r("v([0, .12, .25, .45], T.light)","v([0, .1, .23, .42], T.light)");r("'최대 체력의 12%', '최대 체력의 25%', '최대 체력의 45%'","'최대 체력의 10%', '최대 체력의 23%', '최대 체력의 42%'")
r("v([0, .05, .11], T.forge)","v([0, .04, .1], T.forge)");r("'아이템당 +5%', '아이템당 +11%'","'아이템당 +4%', '아이템당 +10%'")
open(p,'w',encoding='utf-8',newline='').write(s)
p='site/arena.css';s=open(p,encoding='utf-8',newline='').read()
s+='''#app #chess#chess #ct .offs { width:98px; margin-top:2px; row-gap:1px; }
#app #chess#chess #ct .tr.off { width:auto; min-width:0; gap:2px; color:#eee7e0; }
#app #chess#chess #ct .tr.off .hex { width:14px; height:14px; flex:0 0 14px; background:#5d6b80; color:#f4eee8; }
#app #chess#chess #ct .tr.off b { min-width:0; font-size:9px; color:#f4eee8; }
#app #chess#chess #ct .tr.off b s { font-size:8px; color:#d6d9e0; }
#app #chess#chess #ct .tr .hex > .icon { width:11px; height:11px; margin:0; }
'''
open(p,'w',encoding='utf-8',newline='').write(s)
