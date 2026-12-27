// Optional preparation hints, one thing per round.
(() => {
  const key = 'theia-guide';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  const seen = new Set();
  let enabled = saved.enabled === true, lesson, sessionBoard;

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ enabled }));
    } catch {}
  }

  const cell = u => u.r == null ? '' : `${u.r},${u.c}`;
  const spot = (q, u) => u.r == null
    ? q(`#cn .bs[data-b="${u.b}"]`)
    : q(`#cg .hx[data-cell="${u.r + 3},${u.c}"]`);

  function hint(q, G, me, duo) {
    const units = me.units, board = G.board(me);
    const card = '#cshop button.sc[data-s]:enabled';

    switch (G.round) {
      case 1: {
        const buy = q(card);
        if (!board.length && units.length) {
          return [spot(q, units[0]), '이 기사를 판으로 끌어요'];
        }
        if (board.length < G.cap(me) && rect(buy)) {
          return [buy, units.length ? '기사를 한 명 더 사요' : '기사를 눌러 사요'];
        }
        return [q('#cgo2:enabled'), duo ? '둘 다 준비를 마치면 전투가 시작돼요' : '전투를 시작해요. 기사가 알아서 싸워요'];
      }

      case 2: {
        if (board.length && me.items.length && !units.some(u => u.items.length)) {
          return q('#ci .on') ? [spot(q, board[0]), '장착할 기사를 눌러요'] : [q('#ci button[data-i]'), '왼쪽 재료를 기사에게 끌어요'];
        }
        if (board.some(u => lesson.cells.has(u.uid) && lesson.cells.get(u.uid) !== cell(u))) return null;
        const u = board[0] || units[0];
        return u && [spot(q, u), board.length ? '이 기사를 빈 칸으로 끌어요' : '대기 중인 기사를 판으로 끌어요'];
      }

      case 3: {
        const upgraded = units.filter(u => u.star > 1);
        if (upgraded.some(u => u.star > (lesson.stars.get(u.uid) ?? 1) ||
            (q('#cinfo:not([hidden])') &&
             q(`#cu .cu.sel[data-u="${u.uid}"], #cn .bs.sel [data-u="${u.uid}"]`)))) {
          return null;
        }
        if (upgraded.length) {
          return [spot(q, upgraded[0]), '이 기사를 눌러 등급을 봐요'];
        }
        const match = G.slot(me) >= 0 &&
          [...q('#cshop').querySelectorAll('button.sc[data-s]:enabled')].find(b =>
            units.some(u => u.star === 1 && u.id === me.shop[+b.dataset.s]));
        return [q(card + '.up') || match, '이름과 등급이 같은 기사 3명을 모으면 승급해요'];
      }

      case 4: {
        const close = q('#cpan:not([hidden]) .px');
        if (close) return [close, '설명을 닫고 시너지를 봐요'];
        const list = q('#ct');
        const rows = [...list.querySelectorAll('.tr[data-t]:not(.ld, .lg)')];
        const visible = rows.find(rect);
        if (visible) return [visible, '시너지를 눌러 설명을 봐요'];
        if (rows.length) return [list, '왼쪽 목록을 내려 시너지를 찾아요'];
        return;
      }

      case 5:
        if (me.lv > lesson.lv || (me.lv === lesson.lv && me.xp > lesson.xp)) return null;
        return [q('#cxp:enabled'), '레벨이 오르면 더 많이 놓아요'];
    }
  }

  function rect(el) {
    if (!el || getComputedStyle(el).visibility !== 'visible') return;
    const r = View.box(el), clip = el.closest('#ct, #cb');
    if (!clip) return r.width > 0 && r.height > 0 ? r : undefined;
    const b = View.box(clip);
    const left = Math.max(r.left, b.left), top = Math.max(r.top, b.top);
    const width = Math.min(r.right, b.right) - left;
    const height = Math.min(r.bottom, b.bottom) - top;
    if (width > 0 && height > 0) return { left, top, width, height };
  }

  function position(root, layer, board, target) {
    const r = View.box(root), b = View.box(board), t = rect(target);
    layer.hidden = !t;
    if (!t) return false;

    const [ring, bubble] = layer.children;
    Object.assign(ring.style, {
      left: `${t.left - r.left}px`, top: `${t.top - r.top}px`,
      width: `${t.width}px`, height: `${t.height}px`
    });
    bubble.style.left = `${b.left - r.left + b.width / 2}px`;
    bubble.style.top = `${b.top - r.top + 3}px`;
    return true;
  }

  function mount(root, board, round) {
    const layer = document.createElement('div');
    layer.className = 'theia-guide';
    layer.dataset.round = round;
    layer.innerHTML =
      '<i aria-hidden="true"></i><div><span aria-live="polite"></span>' +
      '<button type="button">안내 끄기</button></div>';
    layer.querySelector('button').onclick = () => setEnabled(false);
    root.append(layer);

    return layer;
  }

  function setEnabled(value) {
    enabled = !!value;
    save();
    if (!enabled) document.querySelector('#chess .theia-guide')?.remove();
  }

  window.Guide = {
    get off() { return !enabled; },
    get enabled() { return enabled; },
    setEnabled,
    viewedTrait() {
      if (!enabled || lesson?.round !== 4 || lesson.done) return;
      lesson.done = true; seen.add(4);
    },
    step({ G, me, f, root, duo }) {
      if (!G || !me || !root || root.hidden) return;
      const q = s => root.querySelector(s);
      const round = G.round, board = q('#cb');
      let layer = q('.theia-guide');

      if (sessionBoard !== board) { sessionBoard = board; lesson = null; seen.clear(); }
      const active = enabled && !f && board && round >= 1 && round <= 5 && !G.over && me.hp > 0;
      if (!active || (layer && +layer.dataset.round !== round)) {
        if (layer) {
          layer.remove();
          layer = null;
        }
      }
      if (!active) return;

      if (!lesson || lesson.board !== board || lesson.round !== round || lesson.player !== me.i) {
        lesson = {
          board, round, player: me.i, done: seen.has(round), stars: new Map(me.units.map(u => [u.uid, u.star])),
          cells: new Map(me.units.map(u => [u.uid, cell(u)])), lv: me.lv, xp: me.xp
        };
      }
      if (lesson.done || root.matches('.locked, .dragging') ||
          q('#cov:not([hidden]), #cp .peek') || document.querySelector('#modal:not([hidden])')) {
        if (layer) layer.hidden = true;
        return;
      }

      if (round === 2) for (const u of me.units) {
        if (!lesson.cells.has(u.uid)) lesson.cells.set(u.uid, cell(u));
      }
      const next = hint(q, G, me, duo);
      if (next === null) { lesson.done = true; seen.add(round); }
      const [target, copy] = next || [];
      if (!rect(target)) {
        if (layer) layer.hidden = true;
        return;
      }

      lesson.target = target;
      layer ||= mount(root, board, round);
      const label = layer.querySelector('span');
      if (label.textContent !== copy) label.textContent = copy;
      position(root, layer, board, target);
    }
  };
})();
