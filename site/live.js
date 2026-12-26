// A still painting that moves: hair and cloth in the wind, breath, embers, a lean toward the pointer, an answer to a tap.
const Live = (() => {
  const VS = 'attribute vec2 p;varying vec2 s;void main(){s=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 s;uniform sampler2D T,K;uniform vec4 R;uniform vec2 F,M,C;uniform float t,h,q,A;
  float n(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
  void main(){
    vec2 u=R.xy+s*R.zw;float d=distance(u*vec2(A,1.),F*vec2(A,1.));
    float near=exp(-d*d*5.);u-=M*(.004+.010*near);                       // the figure leans toward the pointer more than the far wall
    float b=sin(t*1.7);u.y+=b*.0022*smoothstep(.02,.22,u.y-F.y)*near;     // breath
    float hit=q<1.4?exp(-q*3.2)*sin(q*22.):0.;float r=distance(u*vec2(A,1.),C*vec2(A,1.));u+=normalize(u-C+1e-4)*hit*.012*exp(-r*6.); // a tap sends a small wave
    vec3 k;float g=1.+.9*exp(-q*1.6);
    if(h>.5){k=texture2D(K,u).rgb;
      u.x+=k.r*(.016*sin(t*1.5+u.x*17.-u.y*9.)+.006*sin(t*3.1+u.x*37.))*g;u.y+=k.r*(.013*sin(t*1.25+u.x*21.))*g;
      u.x+=k.g*(.012*sin(t*1.15+u.x*13.+u.y*10.))*g;u.y+=k.g*(.017*sin(t*1.4+u.x*19.))*g;
    }else{float w=smoothstep(.13,.42,d)*(1.-smoothstep(.5,.95,d));u.x+=w*(.0055*sin(t*1.3+u.y*11.+u.x*5.)+.0025*sin(t*2.7+u.y*23.))*g;u.y+=w*.0045*sin(t*1.1+u.x*13.)*g;k=vec3(0.);}
    vec3 c=texture2D(T,clamp(u,.001,.999)).rgb;
    if(h>.5){float m=texture2D(K,u).b;c+=c*m*(.16+.14*sin(t*2.3+u.x*22.)+.9*exp(-q*2.4));}
    c+=vec3(1.,.85,.6)*.10*exp(-q*5.);
    for(int i=0;i<14;i++){float f=float(i),z=.35+.65*n(vec2(f,3.));vec2 e=vec2(fract(n(vec2(f,1.))+t*.012*z+.03*sin(t*.7+f)),1.-fract(n(vec2(f,2.))+t*.035*z));float a=length((s-e)*vec2(1.6,1.));c+=vec3(1.,.62,.3)*smoothstep(.0045*z,.0,a)*.75*(.6+.4*sin(t*4.+f*2.));}
    gl_FragColor=vec4(c,1.);}`;
  const pics = {}, pic = u => pics[u] = pics[u] || new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete pics[u]; no(); }; i.src = u; });
  const on = new WeakMap();
  // cover: how the picture sits in its box, the same way CSS background-size / position did
  const rect = (i, w, h, hero) => { const zw = hero ? w * 1.42 : Math.max(w, h * i.width / i.height), zh = zw * i.height / i.width, k = Math.max(1, h / zh), W = zw * k, H = zh * k, px = hero ? .52 : .5, py = hero ? .14 : .16; return [(W - w) * px / W, (H - h) * py / H, w / W, h / H]; };
  async function show(cv, url, id) {
    if (!cv) return; let o = on.get(cv);
    if (!o) {
      const gl = cv.getContext('webgl', { alpha: false, antialias: false }); if (!gl) { cv.style.background = `url(${url}) 50% 16%/cover`; return; } // no WebGL: the still picture
      const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error('live', gl.getShaderInfoLog(x)); gl.attachShader(P, x); }
      gl.linkProgram(P); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'p'); const a = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      const U = {}; for (const k of ['T', 'K', 'R', 'F', 'M', 'C', 't', 'h', 'q', 'A']) U[k] = gl.getUniformLocation(P, k); gl.uniform1i(U.T, 0); gl.uniform1i(U.K, 1);
      o = { gl, U, m: [0, 0], to: [0, 0], c: [.5, .4], tap: -99, t: Math.random() * 20 }; on.set(cv, o); loop(cv, o);
      const host = cv.parentNode;
      host.addEventListener('pointermove', e => { const b = View.box(cv), [x, y] = View.at(e); o.to = [Math.max(-1, Math.min(1, (x - b.left) / b.width * 2 - 1)), Math.max(-1, Math.min(1, (y - b.top) / b.height * 2 - 1))]; });
      host.addEventListener('pointerleave', () => { o.to = [0, 0]; });
      cv.addEventListener('pointerdown', e => { const b = View.box(cv), [x, y] = View.at(e); if (!o.R) return; o.c = [o.R[0] + (x - b.left) / b.width * o.R[2], o.R[1] + (y - b.top) / b.height * o.R[3]]; o.tap = o.t; Sound.play('pick'); });
    }
    const want = o.want = url, hero = id === 'hero'; let i, k; try { [i, k] = await Promise.all([pic(url), hero ? pic('assets/ui/hero_mask.png') : null]); } catch { return; } if (o.want !== want || !cv.isConnected) return;
    const { gl, U } = o, put = (n, im) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); };
    if (o.tex) gl.deleteTexture(o.tex); put(0, i); o.tex = gl.getParameter(gl.TEXTURE_BINDING_2D); if (k) put(1, k); gl.uniform1f(U.h, k ? 1 : 0); gl.uniform1f(U.A, i.width / i.height); const f = hero ? [.572, .14] : typeof FACE !== 'undefined' && FACE[id] ? FACE[id].slice(2) : [.5, .25]; gl.uniform2f(U.F, f[0], f[1]); o.img = i; o.hero = hero; o.size = '';
  }
  function loop(cv, o) {
    let last = 0; const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(function go(n) {
      if (!cv.isConnected) { o.gl.getExtension('WEBGL_lose_context')?.loseContext(); return; } requestAnimationFrame(go);
      if (!o.img || document.hidden || n - last < 30) return; const dt = Math.min(.1, (n - last) / 1000); last = n; if (!document.querySelector('#fight').hidden || !document.querySelector('#chess').hidden) return;
      const { gl, U } = o, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const d = Math.min(2, (devicePixelRatio || 1) * View.scale), W = Math.round(w * d), H = Math.round(h * d), z = W + 'x' + H;
      if (o.size !== z) { o.size = z; cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); o.R = rect(o.img, w, h, o.hero); gl.uniform4f(U.R, ...o.R); }
      if (!quiet) o.t += dt; for (const i of [0, 1]) o.m[i] += (o.to[i] - o.m[i]) * Math.min(1, dt * 4);
      gl.uniform2f(U.M, quiet ? 0 : o.m[0], quiet ? 0 : o.m[1]); gl.uniform2f(U.C, ...o.c); gl.uniform1f(U.t, o.t); gl.uniform1f(U.q, quiet ? 99 : o.t - o.tap); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }
  return { show };
})();
