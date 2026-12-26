p='site/chess-ui.js'; s=open(p,encoding='utf-8',newline='').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
# 1 same teams AND same commander elements; never wait forever
r("if (pvp && w) { A.units = w[0]; B.units = w[1]; } if (D) D.w = pvp ? structuredClone([A.units, B.units]) : null;","if (pvp && w) { A.units = w[0]; B.units = w[1]; A.cel = w[2]; B.cel = w[3]; } if (D) { D.w = pvp ? structuredClone([A.units, B.units, A.cel, B.cel]) : null; D.late = 0; D.pend = null; }")
r("w: D.w && D.w.map(L => L.map(encU)) }","w: D.w && D.w.map(L => Array.isArray(L) ? L.map(encU) : L) }")
r("begin(Array.isArray(o.w) && o.w.length === 2 ? o.w.map(decU) : null)","begin(Array.isArray(o.w) && o.w.length === 4 ? [decU(o.w[0]), decU(o.w[1]), ...o.w.slice(2).map(e => e == null ? null : own(C.ELN, e))] : null)")
r("  const cb = {\n","""  const flush = () => { const o = D.next; D.next = null; D.fin = D.fin || f.m; takeS(o); }; // take the host's result although the replay here has not ended
  function overdue() { // a replay that went wrong on one phone must not hold up both
    if (!linked() || !f || D.wait) return; const stuck = D.role ? D.fin && D.pvp && !D.res : D.next; if (!stuck) { D.late = 0; return; } D.late = D.late || Date.now(); if (Date.now() - D.late < 6000) return; D.late = 0; if (D.role) { D.res = {}; settle2(); } else flush();
  }
  const cb = {
""")
r("  function pulseDuo() {\n","  function pulseDuo() {\n    overdue();\n")
# 2
r("D.next ? D.bye = 1 : alone(TX.left);","D.next ? (D.bye = 1, flush()) : alone(TX.left);")
r("    if (!linked()) return; const p = pal(); D.solo = 1;","    if (!linked()) return; if (D.next && f) { D.bye = 1; return flush(); } const p = pal(); D.solo = 1;")
# 4
r("if (D && D.pvp && linked() && !D.role) { const u","if (D && D.pvp && linked() && !D.role) { if (!f.aim(1, r, c).length) return false; const u")
r("D.cm.push([D.n, 1, ...o.c]); play(); }","D.cm.push([D.n, 1, ...o.c]); play(); } else if (o.k === 'C' && D.role) Duo.send({ k: 'N' }); else if (o.k === 'N' && !D.role) D.pend = null;")
# 6 log
i=s.index("    const side = s => f.U.filter(u => sd(u.side) === s).sort((a, b) => b.dealt"); j=s.index("put(KEY + '-l', last);",i)+len("put(KEY + '-l', last);")
body=s[i:j]; s=s[:i]+"    note(m, win);"+s[j:]
r("  function finish(mine, m) {","  function note(m, win) { const foe = m[0] === me ? m[1] : m[0];\n"+body+"\n  }\n  function finish(mine, m) {")
r("win = f.over === (flip ? 'B' : 'A'), foe = m[0] === me ? m[1] : m[0];","win = f.over === (flip ? 'B' : 'A');")
r("&& !linked()) { G.resolve(new Map([[f.m, f]]));","&& !linked()) { note(f.m, f.over === (flip ? 'B' : 'A')); G.resolve(new Map([[f.m, f]]));")
# reward is not lost by tapping leave while the last banner is up
r("if (G.over || me.hp <= 0) return close(); const two","if (G.over || me.hp <= 0) return f ? 0 : close(); const two")
# 7
r("[g[1], g[2] ? 1 : 0]) }; };","[g[1], g[2] || 0]) }; };"); r("[own(X.U, g[0]), g[1] ? 1 : 0]","[own(X.U, g[0]), int(g[1], 0, 2) ? g[1] : 0]")
r("say(sold ? 'gotSold' : 'got', X.U[id].name)","say(['got', 'gotSold', 'gotSoldI'][sold], X.U[id].name)")
open(p,'w',encoding='utf-8',newline='').write(s)
p='site/chess.js'; s=open(p,encoding='utf-8',newline='').read(); r("{ sold = 1; q.gold","{ sold = n.items.length ? 2 : 1; q.gold"); open(p,'w',encoding='utf-8',newline='').write(s)
p='site/duo-text.js'; s=open(p,encoding='utf-8',newline='').read(); i=s.index(' "gotSold"'); j=s.index('\n',i)+1; l=s[i:j]; assert '골드와 아이템을' in l; s=s[:i]+l.replace('골드와 아이템을','골드를')+l.replace('gotSold','gotSoldI')+s[j:]; open(p,'w',encoding='utf-8',newline='').write(s)
p='site/duo.js'; s=open(p,encoding='utf-8',newline='').read(); r("const V = 2,","const V = 3,"); open(p,'w',encoding='utf-8',newline='').write(s)
