// The game is always landscape. A phone held upright gets the stage turned by 90 degrees, a large window gets it enlarged.
// Everything inside #app works in stage pixels (340 to 430 tall); View.at and View.box turn screen positions into them.
const View = (() => {
  const app = document.getElementById('app'), q = matchMedia('(pointer:coarse)'); let rot = false, s = 1, tx = 0, ty = 0, W = 844, H = 390;
  function fit() {
    const w = innerWidth, h = innerHeight; if (!w || !h) return; rot = h > w && (q.matches || /[?&#]rot\b/.test(location.href)); const a = rot ? h : w, b = rot ? w : h;
    H = Math.min(430, Math.max(340, b)); s = b / H; W = a / s; if (W < 640) { s = a / 640; W = 640; H = Math.min(430, b / s); } if (W > H * 2.35) W = H * 2.35;
    const fw = W * s, fh = H * s, ox = (a - fw) / 2, oy = (b - fh) / 2; if (rot) { tx = w - oy; ty = ox; } else { tx = ox; ty = oy; }
    app.style.cssText = `width:${W}px;height:${H}px;transform:translate(${tx}px,${ty}px)${rot ? ' rotate(90deg)' : ''} scale(${s})`; document.documentElement.classList.toggle('rot', rot); document.documentElement.classList.toggle('large', s > 1.2);
  }
  const pt = (x, y) => rot ? [(y - ty) / s, (tx - x) / s] : [(x - tx) / s, (y - ty) / s];
  function box(el) { const r = el.getBoundingClientRect(), [a, b] = pt(r.left, r.top), [c, d] = pt(r.right, r.bottom), left = Math.min(a, c), top = Math.min(b, d), width = Math.abs(a - c), height = Math.abs(b - d); return { left, top, width, height, right: left + width, bottom: top + height }; }
  let was = ''; const again = () => { const k = innerWidth + 'x' + innerHeight; if (k !== was) { was = k; fit(); dispatchEvent(new Event('resize')); } };
  fit(); was = innerWidth + 'x' + innerHeight; addEventListener('resize', () => { was = innerWidth + 'x' + innerHeight; fit(); }); window.visualViewport?.addEventListener('resize', () => requestAnimationFrame(again)); q.addEventListener?.('change', () => { fit(); dispatchEvent(new Event('resize')); });
  return { fit, at: e => pt(e.clientX, e.clientY), pt, box, get scale() { return s; }, get rot() { return rot; }, get W() { return W; }, get H() { return H; } };
})();
const ico = (n, c = '') => `<svg class="icon ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const BLADE = '<span class="blade" aria-hidden="true"><svg data-blade-line viewBox="0 0 100 15" preserveAspectRatio="none" focusable="false"><path fill="currentColor" d="M0 10 100 8.5V10L0 12Z"/><g data-blade-sweep><path fill="#fff5e8" d="M0 11.6 9 9.7H20L11 11.4Z"/></g></svg><svg data-blade-head width="38" height="15" viewBox="-38 0 38 15" focusable="false"><g data-blade-press><g data-blade-tip><path fill="currentColor" d="M-36 8.6-20 8.5-15 6-18 2 0 7.5-15 14-13 10H-36Z"/><path data-blade-edge fill="#ffc5aa" d="M-20 8.5-15 6-7 7.6-21 9.6Z"/></g></g></svg></span>';
const cta = (id, big, small = '', cls = '', attr = '') => `<button class="cta ${cls}" id="${id}" ${attr}>${small ? `<small>${small}</small>` : ''}<strong>${big}</strong>${BLADE}</button>`;

// painted icons: one picture, 4 x 4
const pi = (() => { const N = ['castle', 'summon', 'shield', 'knight', 'compass', 'task', 'pal', 'gear', 'horn', 'up', 'reroll', 'sword', 'gem', 'coin', 'orb', 'help']; return k => { const n = Math.max(0, N.indexOf(k)); return `<i class="pi pi-${k}" style="--px:${n % 4};--py:${n >> 2}" aria-hidden="true"></i>`; }; })();
