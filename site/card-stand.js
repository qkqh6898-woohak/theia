// Standing figures for self-made cards. A picture that is already a cut-out, or that has a plain background, becomes a
// transparent figure like the ones in assets/stand (560 px high, feet on the bottom edge). Anything else stays a card.
// Everything runs here in the browser. make() never throws: whatever goes wrong, the answer is "this one stands as a card".
(() => {
  const WORK = 880, TALL = 560, WIDE = 400; // longest side while working; size of the finished figure
  const LIN = Float32Array.from({ length: 256 }, (_, v) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const card = why => ({ kind: 'card', why });

  // CIE Lab, 3 floats per pixel: equal steps look about equally different
  function toLab(px, n) {
    const lab = new Float32Array(n * 3), f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    for (let i = 0, p = 0, q = 0; i < n; i++, p += 4, q += 3) {
      if (i && px[p] === px[p - 4] && px[p + 1] === px[p - 3] && px[p + 2] === px[p - 2]) { lab[q] = lab[q - 3]; lab[q + 1] = lab[q - 2]; lab[q + 2] = lab[q - 1]; continue; }
      const r = LIN[px[p]], g = LIN[px[p + 1]], b = LIN[px[p + 2]];
      const x = f((.4124 * r + .3576 * g + .1805 * b) / .9505), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.089);
      lab[q] = 116 * y - 16; lab[q + 1] = 500 * (x - y); lab[q + 2] = 200 * (y - z);
    }
    return lab;
  }

  // The background is modelled as a smooth surface (1, x, y, xx, yy, xy) through the border pixels, so soft gradients count as plain.
  function solve(A, B) { // 6 x 6, several right-hand sides
    const n = A.length;
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]]; [B[c], B[p]] = [B[p], B[c]];
      for (let r = 0; r < n; r++) { if (r === c) continue; const k = A[r][c] / A[c][c]; for (let j = c; j < n; j++) A[r][j] -= k * A[c][j]; for (let j = 0; j < B[c].length; j++) B[r][j] -= k * B[c][j]; }
    }
    return B.map((row, i) => row.map(v => v / A[i][i]));
  }
  const basis = (x, y) => [1, x, y, x * x, y * y, x * y];
  const point = (i, side, w, h) => ({ i, side, b: basis(i % w / w - .5, Math.floor(i / w) / h - .5), k: 1 });
  function border(px, w, h) {
    const pts = [], step = Math.max(1, Math.round((w + h) / 700)), add = (x, y, side) => { const i = y * w + x; if (px[i * 4 + 3] > 200) pts.push(point(i, side, w, h)); };
    for (let d = 1; d < 4; d++) { for (let x = 0; x < w; x += step) { add(x, d, 1); add(x, h - 1 - d, 0); } for (let y = 0; y < h; y += step) { add(d, y, 1); add(w - 1 - d, y, 1); } }
    return pts;
  }
  function surface(pts, px, lab) {
    let m;
    for (let turn = 0; turn < 10; turn++) { // pixels that do not fit (a foot on the edge) lose their say
      const A = Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (_, c) => r === c ? 1e-3 : 0)), B = Array.from({ length: 6 }, () => [0, 0, 0, 0, 0, 0]);
      for (const { i, b, k } of pts) for (let r = 0; r < 6; r++) {
        const v = k * b[r]; for (let c = 0; c < 6; c++) A[r][c] += v * b[c];
        for (let c = 0; c < 3; c++) { B[r][c] += v * lab[i * 3 + c]; B[r][c + 3] += v * px[i * 4 + c]; }
      }
      m = solve(A, B);
      for (const p of pts) { let e = 0; for (let c = 0; c < 3; c++) { let v = -lab[p.i * 3 + c]; for (let r = 0; r < 6; r++) v += m[r][c] * p.b[r]; e += v * v; } p.e = Math.sqrt(e); p.k = 1 / (1 + (p.e / 3) ** 4); }
    }
    const good = pts.filter(p => p.e < 6), sides = pts.filter(p => p.side), noise = good.map(p => p.e).sort((a, b) => a - b)[good.length >> 1] ?? 99;
    return { m, noise, plain: good.length / pts.length, sides: sides.filter(p => p.e < 6).length / sides.length };
  }

  const frame = (on, w, h, need = 1) => { // the box around the pixels that are on
    let x0 = w, x1 = -1, y0 = h, y1 = -1, n = 0; const col = new Uint32Array(w);
    for (let y = 0, i = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++, i++) if (on[i]) { row++; col[x]++; } if (row >= need) { if (y0 === h) y0 = y; y1 = y; } n += row; }
    for (let x = 0; x < w; x++) if (col[x] >= need) { if (x0 === w) x0 = x; x1 = x; }
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, n };
  };

  // Steps outward through a mask: seeds are in `queue`, `pass(to, from)` says whether a neighbour joins.
  function spread(queue, seen, w, h, pass) {
    for (let at = 0; at < queue.length; at++) {
      const i = queue[at], x = i % w;
      if (x && !seen[i - 1] && pass(i - 1, i)) { seen[i - 1] = 1; queue.push(i - 1); }
      if (x < w - 1 && !seen[i + 1] && pass(i + 1, i)) { seen[i + 1] = 1; queue.push(i + 1); }
      if (i >= w && !seen[i - w] && pass(i - w, i)) { seen[i - w] = 1; queue.push(i - w); }
      if (i < w * (h - 1) && !seen[i + w] && pass(i + w, i)) { seen[i + w] = 1; queue.push(i + w); }
    }
    return queue;
  }

  // Works on raw pixels and rewrites them in place. Returns { kind: 'alpha' | 'plain' | 'card', box, ... }.
  function cut(px, w, h) {
    const n = w * h, solid = new Uint8Array(n); let clear = 0;
    for (let i = 0; i < n; i++) { const a = px[i * 4 + 3]; if (a < 24) clear++; solid[i] = a > 40 ? 1 : 0; }
    if (clear > n * .03) { // a cut-out already, unless what is left is a full rectangle or a round badge
      const box = frame(solid, w, h, 2); if (box.w < 24 || box.h < 48) return card('empty');
      const fill = box.n / (box.w * box.h);
      if (fill > .93) return { kind: 'again', box };
      let same = 0; for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) { const dx = (x + .5) / box.w * 2 - 1, dy = (y + .5) / box.h * 2 - 1; if ((dx * dx + dy * dy <= 1 ? 1 : 0) === solid[(y + box.y) * w + x + box.x]) same++; }
      return same > box.w * box.h * .97 ? card('badge') : { kind: 'alpha', box };
    }
    const lab = toLab(px, n), pts = border(px, w, h), off = new Float32Array(n); let slope;
    if (pts.length < 60) return card('empty');
    let bg = surface(pts, px, lab), near, gone, start;
    if (bg.sides < .9 || bg.plain < .75) return { ...card('busy'), plain: bg.plain, sides: bg.sides };
    for (let turn = 0; ; turn++) {
      const { m } = bg, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (let y = 0, i = 0; y < h; y++) { const v = y / h - .5;
        for (let x = 0; x < w; x++, i++) { const u = x / w - .5, uu = u * u, vv = v * v, uv = u * v; let e = 0;
          for (let c = 0; c < 3; c++) { const t = m[0][c] + m[1][c] * u + m[2][c] * v + m[3][c] * uu + m[4][c] * vv + m[5][c] * uv; if (t < lo[c]) lo[c] = t; if (t > hi[c]) hi[c] = t; const k = lab[i * 3 + c] - t; e += k * k; }
          off[i] = px[i * 4 + 3] < 24 ? 0 : Math.sqrt(e); } }
      near = Math.min(7.5, 3 + 2.5 * bg.noise); gone = new Uint8Array(n); start = [];
      slope = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) > 6; const creep = slope && (turn < 2 || hi[0] < 60) ? near * 1.7 : near; // on a gradient the first surfaces are a guess, and a dark one often has a glow behind the figure: a smooth step may go a little further
      for (let x = 0; x < w; x++) for (const i of [x, n - 1 - x]) if (!gone[i] && off[i] < near) { gone[i] = 1; start.push(i); }
      for (let y = 0; y < h; y++) for (const i of [y * w, y * w + w - 1]) if (!gone[i] && off[i] < near) { gone[i] = 1; start.push(i); }
      spread(start, gone, w, h, (to, from) => off[to] < near || (off[to] < creep && Math.abs(off[to] - off[from]) < .8));
      if (!slope || turn === 2) break;
      const more = [], step = Math.max(1, Math.floor(start.length / 2500)); // a gradient: what was found so far tells more about the middle than the border did
      for (let k = 0; k < start.length; k += step) more.push(point(start[k], 0, w, h));
      bg = { ...bg, ...surface([...pts, ...more], px, lab), sides: bg.sides, plain: bg.plain };
    }
    const { m } = bg;

    // background shut in by the figure (between arm and body): it has exactly the background's colour, while white cloth or black
    // hair is shaded. Flat drawings have no shading to go by, so there only a coloured background is taken out
    const ofBack = list => { let k = 0; for (const i of list) if (off[i] < bg.noise * 1.5 + 1.6) k++; return k / list.length; };
    let left = 0, even = 0;
    for (let i = w; i < n; i++) if (!gone[i]) { left++; const q = i * 3, up = q - w * 3; if (Math.abs(lab[q] - lab[up]) + Math.abs(lab[q + 1] - lab[up + 1]) + Math.abs(lab[q + 2] - lab[up + 2]) < .8) even++; }
    const tinted = Math.hypot(lab[start[0] * 3 + 1], lab[start[0] * 3 + 2]) > 14, flat = even > left * .7 && !tinted;
    const seenIn = new Uint8Array(gone);
    for (let i = 0; i < n; i++) if (!seenIn[i] && off[i] < near) {
      seenIn[i] = 1; const list = spread([i], seenIn, w, h, to => off[to] < near);
      if (flat || list.length < 5) continue;
      const rim = list.some(j => [6, 3].some(d => gone[j - d] || gone[j + d] || gone[j - d * w] || gone[j + d * w])); // between strands of hair; eyes and buttons lie deeper
      if (rim || list.length > left * .0008) if (tinted && !slope || ofBack(list) > (slope ? .7 : rim ? .25 : .35)) for (const j of list) gone[j] = 1;
    }
    // the noise a JPEG leaves around the figure: up to three rounds of rim pixels that are still close to the background
    for (let k = 0; k < 3; k++) {
      const peel = []; for (let i = w; i < n - w; i++) if (!gone[i] && off[i] < near * 2 && (gone[i - 1] || gone[i + 1] || gone[i - w] || gone[i + w])) peel.push(i);
      if (!peel.length) break; for (const i of peel) gone[i] = 1;
    }
    // what is left, piece by piece: crumbs go, a figure that fell apart is a sign that the fill ate into it
    const piece = new Uint8Array(gone), parts = [];
    for (let i = 0; i < n; i++) if (!piece[i]) { piece[i] = 1; parts.push(spread([i], piece, w, h, () => true)); }
    parts.sort((a, b) => b.length - a.length);
    if (!parts.length) return card('empty');
    const main = parts[0].length; let kept = 0, rest = 0;
    for (const p of parts) { if (p.length < Math.max(12, main * .0015)) for (const i of p) gone[i] = 1; else { kept += p.length; if (p !== parts[0]) rest += p.length; } }
    const keep = new Uint8Array(n); for (let i = 0; i < n; i++) keep[i] = gone[i] ? 0 : 1;
    const box = frame(keep, w, h, 2), info = { near, noise: bg.noise, share: kept / n, fill: kept / (box.w * box.h), rest: rest / kept };
    if (kept < n * .02 || box.h < 48 || box.w < 16) return { ...card('empty'), ...info };
    if (info.share > .9 || info.fill > .93) return { ...card('full'), ...info };

    // depth: 1 on the rim of the figure, growing inward (capped). gap: the same for the background, measured from the figure
    const depth = new Uint8Array(n), gap = new Uint8Array(n), R = Math.max(3, Math.round(box.h * .008));
    const measure = (to, on, cap) => { for (let i = 0; i < n; i++) if (keep[i] === on) { const x = i % w; to[i] = Math.min(cap, 1 + (x && i >= w ? Math.min(to[i - 1], to[i - w]) : x ? to[i - 1] : i >= w ? to[i - w] : cap)); } for (let i = n - 1; i >= 0; i--) if (keep[i] === on) { const x = i % w; to[i] = Math.min(to[i], 1 + Math.min(x < w - 1 ? to[i + 1] : cap, i < n - w ? to[i + w] : cap)); } };
    measure(depth, 1, 8); measure(gap, 0, R + 1);
    // a weak rim: just inside it the picture still has nearly the background's colour (white cloth on white)
    let rim = 0, weak = 0;
    for (let i = 0; i < n; i++) if (depth[i] === 3) { rim++; if (off[i] < near + 3) weak++; }
    info.weak = weak / (rim || 1);
    // pockets: background that the fill reached only through a narrow gap (a white shirt behind an open collar)
    const open = new Uint8Array(n), wide = []; for (const i of start) if (gap[i] > R) { const x = i % w; if (!x || x === w - 1 || i < w || i >= n - w) { open[i] = 1; wide.push(i); } }
    spread(wide, open, w, h, to => gap[to] > R);
    for (let k = 0, ring = wide; k < R + 2; k++) { const next = []; for (const i of ring) for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < n && !open[j] && !keep[j]) { open[j] = 1; next.push(j); } ring = next; }
    const seen = new Uint8Array(n); let pocket = 0;
    for (let i = 0; i < n; i++) seen[i] = open[i] | keep[i];
    for (let i = 0; i < n; i++) if (!seen[i]) { seen[i] = 1; const list = spread([i], seen, w, h, () => true); if (flat || !tinted && ofBack(list) < .4) pocket = Math.max(pocket, list.length); }
    info.pocket = pocket / kept; info.even = even / left;
    Object.assign(info, { box });
    const bad = cut.judge(info); if (bad) return { ...card(bad), ...info };

    // soft edge: a rim pixel is a mix of figure and background. The purest figure colour next to it tells how much of each, and the background's part is taken out
    const src = px.slice(), B = [0, 0, 0];
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const p = i * 4;
      if (keep[i] ? depth[i] > 2 : gap[i] !== 1) { if (!keep[i]) px[p + 3] = 0; continue; }
      let f = -1, best = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (keep[j] && off[j] > best) { best = off[j]; f = j * 4; } }
      if (f < 0) { px[p + 3] = 0; continue; }
      const u = x / w - .5, v = y / h - .5, b = basis(u, v); let num = 0, den = 0;
      for (let c = 0; c < 3; c++) { B[c] = 0; for (let r = 0; r < 6; r++) B[c] += m[r][c + 3] * b[r]; const k = src[f + c] - B[c]; num += (src[p + c] - B[c]) * k; den += k * k; }
      let a = den < 300 ? keep[i] : Math.min(1, Math.max(0, num / den));
      if (depth[i] === 2) a = a > .7 ? 1 : a + .3;
      if (a < .06) { px[p + 3] = 0; continue; }
      for (let c = 0; c < 3; c++) px[p + c] = a > .2 ? (src[p + c] - (1 - a) * B[c]) / a : src[f + c]; // a clamped array: no overflow
      px[p + 3] = Math.min(src[p + 3], a * 255);
    }
    return { kind: 'plain', ...info };
  }
  cut.judge = i => i.rest > .2 ? 'pieces' : i.weak > .15 ? 'weak' : i.pocket > .05 ? 'pocket' : '';

  // The finished picture: feet on the bottom edge, the usual height, not wider than its place in the line
  function finish(from, box, touches) {
    const out = canvas(1, TALL), g = out.getContext('2d'), tall = touches ? TALL * .86 : TALL; // a figure cut off by the picture's edge is a close-up: smaller, and it fades out below
    const k = Math.min(tall / box.h, WIDE / box.w), w = Math.max(1, Math.round(box.w * k)), h = Math.round(box.h * k);
    out.width = w; g.imageSmoothingQuality = 'high';
    g.drawImage(from, box.x, box.y, box.w, box.h, 0, TALL - h, w, h);
    if (touches) { const fade = g.createLinearGradient(0, TALL - h * .16, 0, TALL); fade.addColorStop(0, '#000'); fade.addColorStop(1, '#0000'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = fade; g.fillRect(0, 0, w, TALL); }
    return new Promise((yes, no) => out.toBlob(b => b ? yes(b) : no(Error('no picture')), 'image/webp', .9));
  }

  async function make(blob, moving) {
    const url = URL.createObjectURL(blob);
    try {
      if (moving || blob.type.startsWith('video/')) return card('moving');
      const img = new Image(); img.src = url; await img.decode();
      const t0 = performance.now(), k = Math.min(1, WORK / Math.max(img.naturalWidth, img.naturalHeight));
      let c = canvas(Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k)), g = c.getContext('2d', { willReadFrequently: true });
      if (c.width < 48 || c.height < 64) return card('small');
      g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
      let data = g.getImageData(0, 0, c.width, c.height), r = cut(data.data, c.width, c.height);
      if (r.kind === 'again') { // a rectangle inside a clear margin: look at the rectangle alone
        const b = r.box, d = canvas(b.w - 4, b.h - 4); if (d.width < 48 || d.height < 64) return card('small');
        const e = d.getContext('2d', { willReadFrequently: true }); e.drawImage(c, -b.x - 2, -b.y - 2);
        [c, g] = [d, e]; data = g.getImageData(0, 0, c.width, c.height); r = cut(data.data, c.width, c.height); if (r.kind === 'again') r = card('full');
      }
      if (r.kind === 'card') return { ...r, ms: performance.now() - t0 };
      g.putImageData(data, 0, 0);
      const { box } = r, last = (box.y + box.h - 3) * c.width; let foot = 0;
      for (let x = box.x; x < box.x + box.w; x++) if (data.data[(last + x) * 4 + 3] > 128) foot++;
      const touches = foot > box.w * (box.y + box.h > c.height - 3 ? .2 : .75);
      return { ...r, touches, blob: await finish(c, box, touches), ms: performance.now() - t0 };
    } catch (error) { console.warn('선 그림 만들기 실패', error); return card('error'); }
    finally { URL.revokeObjectURL(url); }
  }

  window.TheiaCardStand = { make, cut };
})();
