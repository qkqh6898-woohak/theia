// Small WebGL stage: perspective camera, skinned characters, cel shading with an outline. No library.
const Stage = (() => {
  const FOV = 26 * Math.PI / 180, GW = 13.4, GH = 10.05; // ground picture size in cells
  // attack clip of each character, and for each clip: board start, end, speed, then turntable start, end
  const HAS = { flame: 'attack', ice: 'attack', adm: 'attack', ass: 'attack', mage: 'cast', star: 'cast', flo: 'cast', seraph: 'cast', elf: 'shot', eng: 'shot', argo: 'attack', atalan: 'attack', athena: 'attack', aulen: 'cast', bellona: 'attack', electra: 'attack', enyo: 'attack', fw: 'shot', galatea: 'shot', hecate: 'cast', hestia: 'cast', iris: 'cast', merkan: 'cast', naiad: 'cast', naura: 'shot', nyx: 'attack', pri: 'attack', puppet: 'cast', pyra: 'shot', sea: 'cast', selene: 'shot', sky: 'attack', tethys: 'cast', urania: 'cast', zephyra: 'attack' };
  const KNIGHTS = Object.keys(HAS); // monsters and the painted knights come after them: one picture each, standing up on the board
  const BB = { slime: 1.05, wolf: 1.5, golem: 1.7, grif: 1.65, knight: 1.65, mimic: 1.2, gold: 2.9, ecl: 3.1 }, HT = {}; // picture side in cells; HT = height for the bars
  const DRAWN = Core.CARDS.map(c => c.id).filter(id => !HAS[id]); for (const i of DRAWN) BB[i] = { athena: 2.15, bellona: 2.2, hecate: 2.05, galatea: 1.98, argo: 2 }[i] || 1.9; // a raised weapon makes the picture taller than the body
  for (const i in BB) { HAS[i] = i + ':attack'; HT[i] = BB[i] * (BB[i] > 2 ? .84 : .92); }
  const TIME = { attack: [.4, 1.3, 1.9, .35, 1.7], cast: [.6, 2.1, 2.2, .1, 3.1], shot: [2.2, 3.7, 2.2, 1.1, 4.4] }, M = {}, CL = {}, PZ = {}; let PITCH = 50 * Math.PI / 180, cv, gl, P, U, W = 0, H = 0, VP, eye, dpr = 1, ok = false, easy = 0; // easy: 1 fewer pixels, 2 also no outline
  for (const i in BB) TIME[HAS[i]] = [0, .62, 1, 0, .62];
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const trs = (t, q, s) => { const [x, y, z, w] = q, [a, b, c] = s; return new Float32Array([(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, t[0], t[1], t[2], 1]); };
  const b64 = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
  function camera(w, h, dist, cz, pitch = PITCH, cy = 0) {
    const f = 1 / Math.tan(FOV / 2), n = 1, F = 80, p = new Float32Array([f * h / w, 0, 0, 0, 0, f, 0, 0, 0, 0, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0]), s = Math.sin(pitch), c = Math.cos(pitch);
    eye = [0, dist * s + cy, dist * c + cz]; const v = new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, -(c * eye[1] - s * eye[2]), -(s * eye[1] + c * eye[2]), 1]); return mul(p, v);
  }
  // screen position of a point above the ground; third value is pixels per cell there
  function project(x, z, y = 0) { const m = VP, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w * W / 2 + W / 2, H / 2 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * H / 2, m[0] / w * W / 2]; }
  function unproject(px, py) { const m = VP, X = px / W * 2 - 1, Y = 1 - py / H * 2, a = m[0] - X * m[3], b = m[8] - X * m[11], c = X * m[15] - m[12], d = m[1] - Y * m[3], e = m[9] - Y * m[11], f = Y * m[15] - m[13], D = a * e - b * d; return [(c * e - b * f) / D, (a * f - c * d) / D]; } // the ground point under a screen point
  let IN = [0, 0, 0, 0]; const lens = (w, h, d, cz) => { // the board is framed in the free middle; the ground fills the whole screen
    const [t, r, b, l] = IN, iw = w - l - r, ih = h - t - b, m = camera(iw, ih, d, cz), sx = iw / w, sy = ih / h, ox = (l - r) / w, oy = (b - t) / h; for (let i = 0; i < 16; i += 4) { m[i] = m[i] * sx + m[i + 3] * ox; m[i + 1] = m[i + 1] * sy + m[i + 3] * oy; } return m;
  };
  function fit(w, h, inset) {
    IN = inset || [0, 0, 0, 0]; // nearest camera that still shows every cell and the heads of the back row
    W = w; H = h; PITCH = (h / w > 1.2 ? 61 : w / h < 1.4 ? 58 : 39) * Math.PI / 180; let d = 7; for (; d < 40; d += .15) { let hit = null, gap = 1e9; for (let i = 0; i < 24; i++) { const cz = -.9 + i * .1; VP = lens(w, h, d, cz); const q = [project(-3.3, -2.6, 1.62), project(3.3, -2.6, 1.62), project(-3.3, 2.75), project(3.3, 2.75)]; if (q.every(p => p[0] >= 2 + IN[3] && p[0] <= w - 2 - IN[1] && p[1] >= 4 + IN[0] && p[1] <= h - IN[2] - (w / h > 1.4 ? 12 : 6))) { const g = Math.abs(q[0][1] - IN[0] - (h - IN[2] - q[2][1])); if (h / w <= 1.2) { hit = cz; break; } if (g < gap) { gap = g; hit = cz; } } } if (hit != null) { VP = lens(w, h, d, hit); break; } }
    if (cv) { dpr = Math.min(easy ? 1.4 : 2.5, (devicePixelRatio || 1) * View.scale); if (w * h * dpr * dpr > 1.5e6) dpr = Math.sqrt(1.5e6 / (w * h)); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  }
  function ground(el) { // the ground picture laid flat with the same camera
    let g = 1; while (g < 2.6 && (project(0, -GH * g / 2)[1] > 0 || project(0, GH * g / 2)[1] < H || project(-GW * g / 2, -GH * g / 2)[0] > 0 || project(GW * g / 2, -GH * g / 2)[0] < W)) g += .05; // a tall screen shows more ground
    const gw = GW * g, gh = GH * g, ew = 1400, eh = 1050, m = VP, a = gw / ew, b = gh / eh, col = (x, z, k) => [m[0] * x + m[8] * z + m[12] * k, m[1] * x + m[9] * z + m[13] * k, m[3] * x + m[11] * z + m[15] * k], px = ([x, y, w]) => [(x + w) * W / 2, (w - y) * H / 2, w];
    const u = px(col(a, 0, 0)), v = px(col(0, b, 0)), o = px(col(-gw / 2, -gh / 2, 1)), k = o[2]; el.style.cssText = `width:${ew}px;height:${eh}px;transform-origin:0 0;transform:matrix3d(${[u[0], u[1], 0, u[2], v[0], v[1], 0, v[2], 0, 0, 1, 0, o[0], o[1], 0, k].map(n => (n / k).toFixed(9)).join()})`;
  }
  const VS = `attribute vec3 p,n;attribute vec2 t;attribute vec4 j,w;uniform mat4 J[24];uniform mat4 V,O;uniform vec3 lo;uniform float sp,out1,hd;varying vec2 u;varying vec3 N;
  void main(){mat4 m=J[int(j.x+.5)]*w.x+J[int(j.y+.5)]*w.y+J[int(j.z+.5)]*w.z+J[int(j.w+.5)]*w.w;vec4 a=O*m*vec4(p*sp+lo,1.);N=normalize((O*m*vec4(n,0.)).xyz);float f=dot(w,vec4(1.)-step(.5,abs(j-hd)))*smoothstep(.0,.45,n.z)*step(out1,0.);N=normalize(mix(N,normalize((O*m*vec4(0.,.35,1.,0.)).xyz),f*.92));u=t;a.xyz+=N*out1;gl_Position=V*a;gl_Position.z+=step(.0001,out1)*.1/gl_Position.w;}`;
  // hd = head joint: faces get one even light instead of patchy shadows
  const FS = `precision mediump float;varying vec2 u;varying vec3 N;uniform sampler2D T;uniform vec4 tint;uniform float edge,al;uniform vec3 E;
  void main(){if(edge>.5){gl_FragColor=vec4(vec3(.12,.09,.11)*al,al);return;}vec3 c=texture2D(T,u).rgb,n=normalize(N);float d=dot(n,normalize(vec3(-.45,.8,.55)));float l=.74+.24*smoothstep(-.05,.05,d)+.08*smoothstep(.55,.62,d);float r=smoothstep(.62,.75,1.-max(0.,dot(n,E)));c=pow(c,vec3(.92));c=max(vec3(0.),mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.22))*1.04*l+r*.07;c=mix(c,tint.rgb,tint.a);gl_FragColor=vec4(c*al,al);}`;
  const SV = `attribute vec2 p;uniform mat4 V;uniform vec4 c;varying vec2 q;void main(){q=p;gl_Position=V*vec4(c.x+p.x*c.w,.01,c.z+p.y*c.w*.8,1.);}`, SF = `precision mediump float;varying vec2 q;uniform vec4 k;void main(){float d=dot(q,q);gl_FragColor=vec4(k.rgb,1.)*k.a*(1.-smoothstep(.35,1.,d));}`;
  // a picture facing the camera; its depth is the depth of the feet so it never cuts into a neighbour
  const BV = `attribute vec2 p;uniform mat4 V;uniform vec3 b,up;uniform vec4 k;uniform vec3 r;varying vec2 q;void main(){float h=p.y*.5+.5;q=vec2(r.z<0.?.5-p.x*.5:.5+p.x*.5,1.-h);vec2 a=vec2(p.x*.5*k.x*k.y+k.w*h,h*k.x*k.z);a=vec2(a.x*r.x+a.y*r.y,a.y*r.x-a.x*r.y);vec4 c=V*vec4(b,1.),g=V*vec4(b+vec3(a.x,0.,0.)+up*(a.y-.07*k.x),1.);g.z=c.z/c.w*g.w;gl_Position=g;}`;
  const BF = `precision mediump float;varying vec2 q;uniform sampler2D T;uniform vec4 tint;uniform float al;void main(){vec4 c=texture2D(T,q);if(c.a<.01)discard;c.rgb=mix(c.rgb,tint.rgb*c.a,tint.a);gl_FragColor=c*al;}`;
  let BP, BU, SP, SB, SU; const prog = (v, f, names) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }); names.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); return p; };
  const un = (p, L) => Object.fromEntries(L.map(n => [n, gl.getUniformLocation(p, n)]));
  function release(c = cv) { // give the graphics memory back
    if (c !== cv) return; const x = gl && gl.getExtension('WEBGL_lose_context'); cv = gl = P = U = BP = BU = SP = SU = SB = WP = null; ok = false; for (const k in M) delete M[k]; if (x) x.loseContext();
  }
  function init(c) {
    if (cv !== c) release(); WP = null;
    cv = c; ok = false; for (const k in M) delete M[k];
    try { gl = c.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return false; P = prog(VS, FS, ['p', 'n', 't', 'j', 'w']); U = un(P, ['J', 'V', 'O', 'lo', 'sp', 'out1', 'hd', 'T', 'tint', 'edge', 'al', 'E']); SP = prog(SV, SF, ['p']); SU = un(SP, ['V', 'c', 'k']); BP = prog(BV, BF, ['p']); BU = un(BP, ['V', 'b', 'up', 'k', 'r', 'T', 'tint', 'al']); SB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, SB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); } catch (e) { console.warn('3D off', e); gl = null; return false; }
    let ids = [];
    c.addEventListener('webglcontextlost', e => { if (cv !== c) return; e.preventDefault(); ok = false; ids = Object.keys(M); for (const k in M) delete M[k]; }, { once: true });
    c.addEventListener('webglcontextrestored', () => { if (cv !== c) return; if (init(c)) later(ids); }, { once: true }); ok = true; return true;
  }
  const J = u => fetch(u).then(r => { if (!r.ok) throw Error(u); return r.json(); });
  async function clip(n) { if (!CL[n]) CL[n] = J(`assets/m3d/clip_${n}.json`).then(c => { for (const k in c.rot) c.rot[k] = b64(c.rot[k], Int16Array); return CL[n] = c; }).catch(e => { delete CL[n]; throw e; }); return CL[n]; }
  async function load(id) {
    if (!ok || !HAS[id] || (M[id] && !M[id].bad)) return; const m = M[id] = { ready: false }, g = gl;
    try {
      const im = new Image();
      if (BB[id]) {
        const drawn = DRAWN.includes(id); im.src = drawn ? `assets/chibi/${id}.webp` : `assets/monsters/m_${id}.webp`; await im.decode(); if (g !== gl || M[id] !== m) return; let pic = im; if (drawn) { pic = document.createElement('canvas'); pic.width = pic.height = 512; pic.getContext('2d').drawImage(im, (512 - im.width) / 2, 512 - im.height); } m.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
        [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); m.ready = m.flat = true; return;
      }
      im.src = `assets/m3d/${id}.webp`; const [d] = await Promise.all([J(`assets/m3d/${id}.json`), im.decode(), ...['idle', 'run', HAS[id], 'die'].map(clip)]); if (g !== gl || M[id] !== m) return;
      const buf = (a, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, a, gl.STATIC_DRAW); return b; }, n = d.c, ix = b64(d.ix, Uint16Array), pad = (a, T) => { const o = new T(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) o[i * 4 + k] = a[i * 3 + k]; return o; };
      Object.assign(m, { d: { lo: d.lo, sp: d.sp, joints: d.joints }, n: ix.length, b: [[buf(pad(b64(d.pos, Uint16Array), Uint16Array)), 3, gl.UNSIGNED_SHORT, true, 8], [buf(pad(b64(d.nor, Int8Array), Int8Array)), 3, gl.BYTE, true, 4], [buf(b64(d.uv, Uint16Array)), 2, gl.UNSIGNED_SHORT, true, 0], [buf(b64(d.jo, Uint8Array)), 4, gl.UNSIGNED_BYTE, false, 0], [buf(b64(d.we, Uint8Array)), 4, gl.UNSIGNED_BYTE, true, 0]], ix: buf(ix, gl.ELEMENT_ARRAY_BUFFER), ibm: b64(d.ibm, Float32Array), root: trs(d.root.t, d.root.r, d.root.s) });
      let pic = im; if (cv.className !== 'fig' && matchMedia('(pointer: coarse)').matches) { pic = document.createElement('canvas'); pic.width = pic.height = 512; pic.getContext('2d').drawImage(im, 0, 0, 512, 512); } // small on the board: a quarter of the memory on phones
      m.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic); if (pic !== im) pic.width = pic.height = 0; gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      m.ready = true;
    } catch (e) { console.warn('model', id, e); m.bad = true; }
  }
  function later(first) { first.forEach(load); const q = KNIGHTS.filter(id => Chess.U[id] && !first.includes(id)), g = gl, next = async () => { while (q.length && ok && g === gl) await load(q.shift()); }; next(); next(); } // the needed ones at once, the others two at a time
  const has = id => !!(ok && M[id] && M[id].ready), q4 = (a, i, j, f) => { const o = [0, 0, 0, 0]; let s = 0; for (let k = 0; k < 4; k++) s += a[i * 4 + k] * a[j * 4 + k]; s = s < 0 ? -1 : 1; let l = 0; for (let k = 0; k < 4; k++) { o[k] = a[i * 4 + k] * (1 - f) + a[j * 4 + k] * f * s; l += o[k] * o[k]; } l = Math.sqrt(l) || 1; return o.map(x => x / l); };
  const mix = (a, b, f) => { let s = 0; for (let k = 0; k < 4; k++) s += a[k] * b[k]; s = s < 0 ? -1 : 1; const o = a.map((x, k) => x * (1 - f) + b[k] * f * s), l = Math.hypot(...o) || 1; return o.map(x => x / l); };
  function at(name, t, loop) { t = Math.max(0, t) || 0; const c = CL[name], x = (loop ? (t % c.d) / c.d : Math.min(1, t / c.d)) * (c.k - 1), i = Math.min(c.k - 2, Math.floor(x)); return { c, i, f: x - i }; }
  function pose(m, a, b, k, hs = 1) { // clip a, fading out of clip b
    const L = m.d.joints, G = [], out = m.out || (m.out = new Float32Array(24 * 16)), hip = p => p.c.hip[p.i].map((v, n) => v + (p.c.hip[p.i + 1][n] - v) * p.f);
    L.forEach((j, n) => { const g = p => p.c.rot[j.n] ? q4(p.c.rot[j.n], p.i, p.i + 1, p.f) : j.r; let r = g(a), t = j.t; if (b && k < 1) r = mix(g(b), r, k); let sc = hs !== 1 && j.n === 'Head' ? j.s.map(v => v * hs) : j.s; if (j.p < 0) { const z = p => p.c.scl ? p.c.scl[p.i].map((v, i) => v + (p.c.scl[p.i + 1][i] - v) * p.f) : null, S = z(a), Q = b && k < 1 ? z(b) : S; if (S) sc = Q ? S.map((v, i) => Q[i] + (v - Q[i]) * k) : S; const h = hip(a), e = b && k < 1 ? hip(b) : h, o = [0, 1, 2].map(i => e[i] + (h[i] - e[i]) * Math.min(1, k)); t = [j.t[0], o[1], j.t[2]]; } G[n] = mul(j.p < 0 ? m.root : G[j.p], trs(t, r, sc)); out.set(mul(G[n], m.ibm.subarray(n * 16, n * 16 + 16)), n * 16); }); m.G = G; return out;
  }
  const real = (id, a) => a[0] === 'attack' ? [HAS[id], a[1], a[2]] : a;
  // L: { id, x, z, y, yaw, size, a:[clip,time,loop], b:[...], k, alpha, tint, ring }
  function draw(L) {
    if (!ok) return; gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE);
    gl.useProgram(SP); gl.disable(gl.DEPTH_TEST); for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i); gl.bindBuffer(gl.ARRAY_BUFFER, SB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.uniformMatrix4fv(SU.V, false, VP);
    for (const u of L) { const c = u.ring || [0, 0, 0], a = (u.ring ? .46 : .38) * u.alpha; gl.uniform4f(SU.c, u.x, 0, u.z, (u.ring ? .52 : .4) * (u.wide || 1)); gl.uniform4f(SU.k, c[0], c[1], c[2], a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.useProgram(P); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.uniformMatrix4fv(U.V, false, VP); { const e = Math.hypot(eye[1], eye[2]); gl.uniform3f(U.E, 0, eye[1] / e, eye[2] / e); } gl.activeTexture(gl.TEXTURE0); gl.uniform1i(U.T, 0);
    for (const u of L) {
      const m = M[u.id]; if (!m || !m.ready || m.flat) continue; const s = u.size, c = Math.cos(u.yaw), n = Math.sin(u.yaw), v = Math.cos(u.lean || 0), l = Math.sin(u.lean || 0); // lean: tip back from the camera so the face shows
      const O = new Float32Array([c * s, -n * l * s, -n * v * s, 0, 0, v * s, -l * s, 0, n * s, c * l * s, c * v * s, 0, u.x, u.y || 0, u.z, 1]);
      gl.uniformMatrix4fv(U.J, false, pose(m, at(...real(u.id, u.a)), u.b && at(...real(u.id, u.b)), u.k ?? 1, u.hs)); gl.uniformMatrix4fv(U.O, false, O); if (window.Weapons) { const j = m.hands || (m.hands = ['RightHand', 'LeftHand'].map(n => m.d.joints.findIndex(j => j.n === n))), g = i => { const q = m.G[i], o = m.out, e = q[4], f = q[5], h = q[6], l = Math.hypot(e, f, h) || 1, d = Math.hypot(o[i * 16], o[i * 16 + 1], o[i * 16 + 2]) || 1; return [q[12] + e / l * .07, q[13] + f / l * .07, q[14] + h / l * .07, Array.from(o.subarray(i * 16, i * 16 + 12), v => v / d)]; }; u.O = O; u.hand = { r: g(j[0]), l: g(j[1]) }; } gl.uniform3fv(U.lo, m.d.lo); gl.uniform1f(U.sp, m.d.sp); gl.uniform1f(U.hd, m.d.joints.findIndex(j => j.n === 'Head')); gl.uniform1f(U.al, u.alpha); gl.uniform4fv(U.tint, u.tint || [0, 0, 0, 0]);
      m.b.forEach(([b, k, t, nz, st], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, t, nz, st, 0); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ix); gl.bindTexture(gl.TEXTURE_2D, m.tex);
      if (u.alpha > .95 && !u.plain && easy < 2) { gl.cullFace(gl.FRONT); gl.uniform1f(U.edge, 1); gl.uniform1f(U.out1, .0075 * s); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); }
      gl.disable(gl.CULL_FACE); gl.uniform1f(U.edge, 0); gl.uniform1f(U.out1, 0); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); gl.enable(gl.CULL_FACE);
    }
    arms(L); flats(L.filter(u => M[u.id]?.flat).sort((a, b) => a.z - b.z));
  }
  // weapons: small solid models held in the hands
  const WV = `attribute vec3 p,n,c;uniform mat4 V,O;uniform float o1;varying vec3 N,C;void main(){vec4 a=O*vec4(p,1.);N=normalize((O*vec4(n,0.)).xyz);a.xyz+=N*o1;C=c;gl_Position=V*a;gl_Position.z+=step(.0001,o1)*.06/gl_Position.w;}`, WF = `precision mediump float;varying vec3 N,C;uniform vec4 tint;uniform float al,edge;uniform vec3 E;void main(){if(edge>.5){gl_FragColor=vec4(vec3(.12,.09,.11)*al,al);return;}vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;float d=dot(n,normalize(vec3(-.45,.8,.55)));float l=.66+.3*smoothstep(-.1,.1,d)+.16*smoothstep(.5,.6,d);float r=smoothstep(.55,.8,1.-max(0.,dot(n,E)));vec3 c=pow(C,vec3(1.35))*l*1.02+r*.08;c=mix(c,tint.rgb,tint.a);gl_FragColor=vec4(c*al,al);}`;
  let WP = null, WU, WB = {}; const LEAN = { staff_fire: .1, staff_water: .1, staff_wind: .1, staff_light: .1, staff_dark: .1, spear: .12, scepter: .25, bow: .05, crossbow: .1, rifle: -.75, pistol: -.35, book: -.35, shield: 0, roundshield: 0 };
  function arms(L) {
    if (!window.Weapons) return; if (!WP) { WP = prog(WV, WF, ['p', 'n', 'c']); WU = un(WP, ['V', 'O', 'tint', 'al', 'E', 'o1', 'edge']); WB = {}; }
    gl.useProgram(WP); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.uniformMatrix4fv(WU.V, false, VP); { const e = Math.hypot(eye[1], eye[2]); gl.uniform3f(WU.E, 0, eye[1] / e, eye[2] / e); } gl.disableVertexAttribArray(3); gl.disableVertexAttribArray(4);
    for (const u of L) {
      const m = M[u.id], w = Weapons.FOR[u.id]; if (!m || !m.ready || m.flat || !w || !u.hand) continue;
      for (const s of ['r', 'l']) {
        const k = w[s]; if (!k) continue; const kind = LEAN[k] != null ? k : k.split('_')[0]; const b = WB[k] || (WB[k] = (() => { const g = Weapons.make(k), B = (a, t = gl.ARRAY_BUFFER) => { const o = gl.createBuffer(); gl.bindBuffer(t, o); gl.bufferData(t, a, gl.STATIC_DRAW); return o; }; return { p: B(g.pos), n: B(g.nor), c: B(g.col), i: B(g.ix, gl.ELEMENT_ARRAY_BUFFER), k: g.ix.length }; })());
        const [hx, hy, hz, r] = u.hand[s], z = 1.6 * ({ book: .72, hammer: .78, scepter: .88, sword: 1.2, greatsword: 1.15, rifle: 1.35, pistol: 1.3, crossbow: 1.2, dagger: 1.35, bow: 1.12, shield: 1, roundshield: .95 }[kind] || 1.05); let B;
        if (kind in LEAN) { const t = LEAN[kind] + (k.includes('shield') ? 0 : Math.max(0, Math.min(1, (hy - .85) * 1.6)) * (LEAN[kind] < 0 ? -LEAN[kind] : .75)), c = Math.cos(t), n = Math.sin(t), f = k.includes('shield') ? .1 : .03; B = new Float32Array([z, 0, 0, 0, 0, c * z, n * z, 0, 0, -n * z, c * z, 0, hx, hy, hz + f, 1]); } // carried upright, tipped forward as the hand goes up
        else { const v = (a, q) => [0, 1, 2].map(i => (r[i] * a[0] + r[4 + i] * a[1] + r[8 + i] * a[2]) * q), X = v([1, 0, 0], s === 'l' ? z : z), Y = v([0, 0, 1], z), Z = v([0, -1, 0], z); B = new Float32Array([...X, 0, ...Y, 0, ...Z, 0, hx, hy, hz, 1]); } // blades follow the wrist
        gl.uniformMatrix4fv(WU.O, false, mul(u.O, B)); gl.uniform1f(WU.al, u.alpha); gl.uniform4fv(WU.tint, u.tint || [0, 0, 0, 0]);
        gl.bindBuffer(gl.ARRAY_BUFFER, b.p); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b.n); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b.c); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.UNSIGNED_BYTE, true, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); if (u.alpha > .95 && easy < 2) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.uniform1f(WU.edge, 1); gl.uniform1f(WU.o1, .011 * u.size); gl.drawElements(gl.TRIANGLES, b.k, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE); gl.uniform1f(WU.edge, 0); gl.uniform1f(WU.o1, 0); }
        gl.drawElements(gl.TRIANGLES, b.k, gl.UNSIGNED_SHORT, 0);
      }
    }
  }
  function flats(L) {
    if (!L.length) return; gl.useProgram(BP); gl.disable(gl.CULL_FACE); gl.depthMask(false); for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i); gl.bindBuffer(gl.ARRAY_BUFFER, SB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.uniformMatrix4fv(BU.V, false, VP); gl.uniform1i(BU.T, 0); gl.uniform3f(BU.up, 0, Math.cos(PITCH), -Math.sin(PITCH));
    for (const u of L) {
      const dur = st => st === 'die' ? 1.1 : .62, P = a => monPose(u.id, a[0], Math.min(Math.max(0, a[1]) || 0, a[0] === 'die' ? 1.1 : 1e9), dur(a[0])), a = P(u.a), k = u.k ?? 1, o = u.b && k < 1 ? P(u.b) : a, m = n => o[n] + (a[n] - o[n]) * k, d = u.dir || -1, x = m('x'), t = m('rot') * d, s = u.size * BB[u.id];
      gl.uniform3f(BU.b, u.x + x * Math.sin(u.yaw || 0), (u.y || 0) + m('y'), u.z + x * Math.cos(u.yaw || 0)); gl.uniform4f(BU.k, s, m('sx'), m('sy'), m('skew') * d * u.size); gl.uniform3f(BU.r, Math.cos(t), Math.sin(t), -d); gl.uniform1f(BU.al, u.alpha); gl.uniform4fv(BU.tint, u.tint || [0, 0, 0, 0]); gl.bindTexture(gl.TEXTURE_2D, M[u.id].tex); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.depthMask(true);
  }
  // one character on a turntable: drag to turn, tap to attack
  async function figure(host, id, drop) {
    const c = document.createElement('canvas'); c.className = 'fig'; host.append(c); if (!init(c)) return c.remove(); await load(id); if (!c.isConnected || cv !== c || M[id]?.bad) return;
    let yaw = -.3, st = 'idle', t0 = 0, t = 0, k = 1, old = null, last = 0, in3 = drop ? 0 : 1, px = null, mv = 0, queued = false; const d = Math.min(2.5, (devicePixelRatio || 1) * View.scale);
    const go = n => { old = [st, t, st === 'idle']; k = 0; st = n; t = n === 'attack' ? TIME[HAS[id]][3] : 0; };
    let pid = null; c.onpointerdown = e => { if (!e.isPrimary) return; pid = e.pointerId; px = View.at(e)[0]; mv = 0; c.setPointerCapture(e.pointerId); }; c.onpointermove = e => { if (px == null || e.pointerId !== pid) return; const n = View.at(e)[0], x = n - px; px = n; mv += Math.abs(x); yaw += x * .012; }; c.onpointercancel = () => { px = null; mv = 99; }; c.onpointerup = e => { if (e.pointerId !== pid) return; px = null; if (mv < 6 && !drop && st === 'idle') queued = true; }; c.onclick = e => { if (!drop || mv > 6) e.stopPropagation(); };
    requestAnimationFrame(function loop(n) {
      if (!c.isConnected) return; requestAnimationFrame(loop); if (cv !== c) { if (!cv && n - last > 300 && c.clientWidth) { last = n; const e = c.cloneNode(); c.replaceWith(e); e.remove(); figure(host, id, 0); } else if (cv && !cv.isConnected) release(cv); return; } if (!has(id)) return; const dt = last ? Math.min(.1, (n - last) / 1000) : 0; last = n; W = c.clientWidth; H = c.clientHeight; if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
      VP = camera(W, H, Math.max(4.1, 2.1 * H / W), 0, .16, .64); t += dt * (st === 'attack' ? 1.2 : 1); k = Math.min(1, k + dt * 5); if (queued && k === 1) { queued = false; go('attack'); } if (st === 'attack' && t > TIME[HAS[id]][4]) go('idle'); if (FX.reduced) { in3 = 1; if (drop) st = 'idle'; if (st === 'idle') { t = 0; k = 1; } } if (in3 < 1) { in3 = Math.min(1, in3 + dt * .8); if (in3 === 1) go('attack'); } const g = 1 - (1 - in3) ** 3;
      draw([{ id, plain: 1, x: 0, z: 0, y: (1 - g) * 2, yaw: yaw + (1 - g) * 14, size: .86, a: [st, t, st === 'idle'], b: old, k, alpha: Math.min(1, in3 * 5 + (drop ? 0 : 1)), tint: null }]);
    });
  }
  return { relax() { if (!ok || easy > 1) return false; easy++; if (easy === 1) fit(W, H, IN); return true; }, get easy() { return easy; }, figure, init, release, fit, ground, project, unproject, load, later, has, solid: id => KNIGHTS.includes(id), draw, HAS, KNIGHTS, HT, TIME, get clips() { return CL; }, view(vp) { if (vp) { [VP, W, H] = vp; } return [VP, W, H]; }, camera };
})();
