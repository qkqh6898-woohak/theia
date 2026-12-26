p='site/chess-ui.js'; s=open(p,encoding='utf-8',newline='').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
# 2 terminal state survives a reload
r("solo: D.solo, pal: D.pal, t: Date.now()","solo: D.solo || G.over || me.hp <= 0 ? 1 : 0, pal: D.pal, t: Date.now()")
r("if (!G.over) G.start(); if (me.hp > 0 && !G.over) save(); sendS(his);","if (!G.over) G.start(); save(); sendS(his);")
r("names(); mark0(); if (me.hp > 0 && !G.over) save(); Duo.say('prep');","names(); mark0(); save(); Duo.say('prep');")
# 3 a finger still holding a knight lets go when the screen changes
r("  const uAt = id =>","  const undrag = () => { if (drag) { drag.g?.remove(); drag = null; root.classList.remove('dragging'); root.querySelectorAll('.hx.to').forEach(x => x.classList.remove('to')); } if (aimPid != null) aimPid = aimAt = null; hint(); };\n  const uAt = id =>")
r("function over(h, c = '') { const o","function over(h, c = '') { undrag(); const o")
r("D.ready[mi()] = 1; sel = item = peek = null;","undrag(); D.ready[mi()] = 1; sel = item = peek = null;")
r("    peek = sel = item = null; const m = G.view(me)","    undrag(); peek = sel = item = null; const m = G.view(me)")
r("$('#cov').hidden = true; if (drag) { drag.g?.remove(); drag = null; root.classList.remove('dragging'); } D.ready","$('#cov').hidden = true; D.ready")
# 5 leaving right after the last blow keeps the result
r("function close() {\n","function close(quit) {\n    if (quit !== 1 && f && f.over && !f.done && !linked()) { G.resolve(new Map([[f.m, f]])); if (me.hp > 0 && !G.over) G.start(); save(); }\n")
r("$('#lsave').onclick = close;","$('#lsave').onclick = () => close();")
r("put(D ? KEY + '-d' : KEY, null); close(); };","put(D ? KEY + '-d' : KEY, null); close(1); };")
r("const cnt = [0, 0]; f.U.forEach","f.m = m; const cnt = [0, 0]; f.U.forEach")
r("    const log = G.resolve(new Map([[m, f]])), x","    f.done = 1; const log = G.resolve(new Map([[m, f]])), x")
# 6 the partner left while his result is still waiting here
r("if (o.k === 'B') return D.end ? 0 : alone(TX.left);","if (o.k === 'B') return D.end ? 0 : D.next ? D.bye = 1 : alone(TX.left);")
r("else if (!D.solo && pal().hp <= 0) alone(TX.out); }","else if (!D.solo && pal().hp <= 0) alone(TX.out); else if (!D.solo && D.bye) alone(TX.left); }")
# 7 one finger aims; one request at a time
r("if (!$('#cov').hidden || !e.target.closest('#cb')) return; aimPid","if (aimPid != null || !$('#cov').hidden || !e.target.closest('#cb')) return; aimPid")
r("if (D && D.pvp && linked() && !D.role) { Duo.send(","if (D && D.pvp && linked() && !D.role) { const u = f.uses[1]; if (D.pend && D.pend.f === f && D.pend.u === u && Date.now() - D.pend.t < 2500) return true; D.pend = { f, u, t: Date.now() }; Duo.send(")
# 8 the bench can be sorted and sold during a battle
r("if (drag || f || locked() ||","if (drag || locked() ||")
r("if (!id) { const t = target(e.clientX","if (!id && !f) { const t = target(e.clientX")
r("root.querySelectorAll('.hx.to').forEach(x => x.classList.remove('to')); if (t && t.r != null) root.querySelector(","root.querySelectorAll('.hx.to').forEach(x => x.classList.remove('to')); if (f) return; if (t && t.r != null) root.querySelector(")
r("if (f || root.hidden || e.type !== 'pointerup') return; const t = target(e.clientX, e.clientY);","if (root.hidden || locked() || !$('#cov').hidden || e.type !== 'pointerup') return; let t = target(e.clientX, e.clientY); if (d.u && !me.units.includes(d.u)) d.u = null; if (sel && !me.units.includes(sel)) sel = null;\n    if (d.on && !d.u) return done(); if (f) { if (t && t.b == null && !t.sell) t = null; if (d.u && d.u.r != null) return; if (sel && sel.r != null) sel = null; }")
r("b.hidden = !u || !!f; if (b.hidden) return; const d","b.hidden = !u || !me.units.includes(u) || !!(f && u.r != null); if (b.hidden) return; const d")
r("$('#csell').onclick = () => { G.sell(me, u);","$('#csell').onclick = () => { if (f && u.r != null) return; G.sell(me, u);")
# 9 gifts: say what really happened
r(".map(g => g[1]) }; };",".map(g => [g[1], g[2] ? 1 : 0]) }; };")
r("(x.got || []).forEach(id => { Shell.toast(say('got', X.U[id].name));","(x.got || []).forEach(([id, sold]) => { Shell.toast(say(sold ? 'gotSold' : 'got', X.U[id].name)); if (sold) return;")
r("got: o.x.got.map(i => own(X.U, i))","got: o.x.got.map(g => [own(X.U, g[0]), g[1] ? 1 : 0])")
# 11 shared fights run at 1x: the button and the bodies too
r("  function open() {\n","  const speed = () => f && D && D.pvp ? 1 : Shell.prefs.cs || 1;\n  function open() {\n")
r("sp = () => $('#csp').textContent = (Shell.prefs.cs || 1) + '배속'; $('#csp').onclick = () => {","sp = () => $('#csp').textContent = speed() + '배속'; $('#csp').onclick = () => { if (f && D && D.pvp) return Shell.toast(TX.speed);")
r("sp = f ? (Shell.prefs.cs || 1) : 1;","sp = f ? speed() : 1;")
r("acc += dt * (pvp ? 1 : Shell.prefs.cs || 1);","acc += dt * speed();")
r("    lead();\n    if (prep) {","    lead(); $('#csp').textContent = speed() + '배속';\n    if (prep) {")
open(p,'w',encoding='utf-8',newline='').write(s)
p='site/chess.js'; s=open(p,encoding='utf-8',newline='').read()
r("const it = p.items[k]; if (!it) return false;","const it = p.items[k]; if (!it || !p.units.includes(u)) return false;")
r("    move(p, u, to) {\n","    move(p, u, to) {\n      if (!p.units.includes(u)) return false;\n")
r("b: this.slot(q) }; if (n.b < 0 &&","b: this.slot(q) }; let sold = 0; if (n.b < 0 &&")
r("{ q.gold += this.value(n);","{ sold = 1; q.gold += this.value(n);")
r("got.push([q.i, n.id]); }","got.push([q.i, n.id, sold]); }")
open(p,'w',encoding='utf-8',newline='').write(s)
