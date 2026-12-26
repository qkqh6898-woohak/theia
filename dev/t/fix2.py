p='site/chess-ui.js'; s=open(p,encoding='utf-8',newline='').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
r("function fight() {\n","function fight(w) { // w: [host, guest] knights as they stood when this shared fight began (a reloaded phone must replay the same teams)\n")
r("f = G.fight(m, pvp ? X.seeded(D.seed) : null);","const A = G.side(m[0]), B = pvp && G.side(m[1]); if (pvp && w) { A.units = w[0]; B.units = w[1]; } if (D) D.w = pvp ? [A.units, B.units] : null; f = pvp ? new X.Fight(A, B, X.seeded(D.seed)) : G.fight(m);")
r("function begin() {","function begin(w) {")
r("mark0(); fight(); }","mark0(); fight(w); }")
r("if (f && !D.wait) Duo.send({ k: 'G', r: G.round, p: encP(me), s: D.seed }); }","if (f && !D.wait) Duo.send({ k: 'G', r: G.round, p: encP(me), s: D.seed, w: D.w && D.w.map(L => L.map(encU)) }); }")
r("D.wait = 0; } return begin(); }","D.wait = 0; } return begin(Array.isArray(o.w) && o.w.length === 2 ? o.w.map(decU) : null); }")
a="units: a[4].slice(0, 40).map(u => ("; i=s.index(a); j=s.index("}))",i)+3
body=s[i+len("units: "):j]
s=s[:i]+"units: decU(a[4])"+s[j:]
r("  const decP = (a, i, mode)","  const decU = L => "+body.replace("a[4].slice","L.slice")+";\n  const decP = (a, i, mode)")
open(p,'w',encoding='utf-8',newline='').write(s)
