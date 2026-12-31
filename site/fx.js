// fx.js
window.FX = (() => {
  const $ = s => document.querySelector(s);

  const mq = matchMedia(
    '(prefers-reduced-motion: reduce)'
  );

  const live = new Map();
  const boards = new WeakMap();
  const totals = new WeakMap();
  const hits = new WeakMap();

  const stop = el => live.get(el)?.cancel();

  // 모션 줄이기 설정이 바뀌면 즉시 정지
  function reset() {
    for (const a of live.values()) a.cancel();
    live.clear();
  }

  if (mq.addEventListener) {
    mq.addEventListener('change', reset);
  } else {
    mq.addListener(reset);
  }

  // 같은 대상에서 진행 중인 동작을 정리하고 재생
  function move(el, frames, ms, delay = 0) {
    if (!el?.animate || mq.matches) return;

    stop(el);

    const a = el.animate(
      frames.map(transform => ({ transform })),
      {
        duration: ms,
        delay,
        easing: 'ease-out',
        fill: 'backwards'
      }
    );

    live.set(el, a);

    a.oncancel = a.onfinish = () => {
      if (live.get(el) === a) {
        live.delete(el);
      }
    };
  }

  // 화면 전환과 라운드 시작
  const lift = el => move(
    el,
    ['translateY(6px)', 'none'],
    175
  );

  // 카드 상세
  function detail() {
    move(
      $('#zoom'),
      [
        'scale(.935)',
        'scale(1.012)',
        'none'
      ],
      270
    );

    move(
      $('#modal .info'),
      ['translateY(9px)', 'none'],
      210,
      50
    );
  }

  // 왕국과 체스의 금화를 따로 비교한다.
  function gold(el, value) {
    const old = totals.get(el);

    totals.set(el, value);

    if (old == null || value === old) return;

    const d = value - old;
    const tag = document.createElement('b');

    $('.fx-money')?.remove();

    tag.className = d > 0
      ? 'fx-money'
      : 'fx-money fx-cost';

    tag.textContent =
      '골드 ' +
      (d > 0 ? '+' : '−') +
      Math.abs(d).toLocaleString('ko-KR');

    if (el.id === 'cgold') { const A = View.box($('#app')), g = View.box(el); tag.style.left = g.left - A.left + g.width / 2 + 'px'; tag.style.top = g.top - A.top - 25 + 'px'; } // over the gold in battle, away from the result line
    $('#app').append(tag);

    setTimeout(() => tag.remove(), 880);

    move(
      el,
      [
        'none',
        d > 0 ? 'scale(1.07)' : 'scale(.95)',
        'none'
      ],
      235
    );
  }

  // 체스 준비 화면의 이전 상태와 현재 상태 비교
  function board(me, traits, round, prep, els, circle) {
    const ct = $('#ct');
    const old = boards.get(ct);

    const now = {
      round,
      prep,
      levels: new Map(),
      units: new Map()
    };

    boards.set(ct, now);

    gold($('#cgold'), me.gold);

    // 라운드 시작과 전투 시작
    if (round !== old?.round || (old?.prep && !prep)) {
      lift($('#cr'));
    }

    // 전투 시작 시 남아 있던 배치 동작 정리
    // 좌표와 이동 경로는 건드리지 않는다.
    if (old?.prep && !prep) {
      for (const el of els.values()) {
        stop(el.querySelector('img'));
        stop(el.querySelector('em'));
        el.p.born = 0;
      }
    }

    // 시너지 단계가 올라갈 때만 강조
    for (const t of traits) {
      now.levels.set(t.k, t.lv);

      if (old && t.lv > (old.levels.get(t.k) || 0)) {
        const badge = ct.querySelector(
          '[data-t="' + t.k + '"]'
        );

        move(
          badge,
          [
            'scale(.92)',
            'scale(1.055)',
            'none'
          ],
          300
        );
      }
    }

    // 유닛별로 이전 칸과 별 개수를 비교
    for (const u of me.units) {
      const prev = old?.units.get(u.uid);
      const on = u.r != null;

      const slot = on
        ? u.r + ',' + u.c
        : 'b' + u.b;

      // 전투에 참가한 유닛은 전투 재생 코드가 관리
      if (on && !prep) {
        if (prev) now.units.set(u.uid, prev);
        continue;
      }

      now.units.set(u.uid, {
        slot,
        star: u.star
      });

      const up = prev && u.star > prev.star;

      // 다시 그리기만 한 경우에는 재생하지 않는다.
      if (!old || (!up && slot === prev?.slot)) {
        continue;
      }

      const el = on
        ? els.get('m' + u.uid)
        : $('#cn .bu[data-u="' + u.uid + '"]');

      if (!el) continue;

      // 판에 새로 등장하거나 합성된 경우
      if (on) {
        if (!prev || up) {
          circle(
            3 + u.r,
            u.c,
            Chess.U[u.id].el,
            u.star
          );
        }

        if (!mq.matches && Stage.has(u.id)) {
          el.p.born = .001;
        }
      }

      // 착지할 때 살짝 눌렸다가 돌아온다.
      move(
        el.querySelector('img'),
        [
          up ? 'scale(.85)' : 'translateY(-10px)',
          'scale(1.05,.94)',
          'none'
        ],
        up ? 320 : 240
      );

      // 별 상승
      if (up) {
        const x = on ? 'translateX(-50%) ' : '';

        move(
          el.querySelector('em'),
          [
            x + 'scale(.65)',
            x + 'translateY(-7px) scale(1.5)',
            x + 'scale(1)'
          ],
          460
        );
      }
    }
  }

  // 일반 전투와 체스가 함께 사용하는 유닛 동작
  function unit(el, kind, ms = 210) {
    if (!el) return;

    const pic = el.querySelector('.ally-art,img,.card'); // adventure heroes move as a whole

    if (kind === 'die') {
      return stop(pic);
    }

    if (mq.matches || el.classList.contains('dead')) {
      return;
    }

    if (kind === 'leap') {
      // 돌격대의 실제 도착 칸은 기존 코드에서 정한다.
      el.classList.add('fx-leap');

      setTimeout(
        () => el.classList.remove('fx-leap'),
        ms
      );

      move(
        pic,
        [
          'none',
          'translateY(-25px) scale(1.04)',
          'none'
        ],
        500
      );

    } else if (kind === 'ouch' || kind === 'shk') {
      // 피격
      move(
        pic,
        [
          'none',
          'translateX(3px) rotate(3deg)',
          'translateX(-1px)',
          'none'
        ],
        170
      );

    } else {
      // 공격 방향
      if (el.classList.contains('ally')) { // adventure heroes stand on the left and lunge right
        move(pic, ['none', 'translateX(12px) scale(1.03)', 'none'], ms);
        return;
      }

      const dir = el.classList.contains('foe')
        ? 1
        : -1;

      move(
        pic,
        [
          'none',
          'translateY(' + dir * 6 + 'px) scale(1.055)',
          'none'
        ],
        ms
      );
    }
  }

  // 모션 줄이기 상태에서 사용하는 3D 정지 자세
  function rest(e, list, fighting) {
    const p = e.p;

    p.leap = p.born = p.hurt = 0;

    if (p.st === 'die') {
      p.dead = 2;
      return;
    }

    list.push({
      id: p.id,
      x: p.w[0],
      z: p.w[1],
      size: .95 * p.big,

      yaw: p.side
        ? 0
        : fighting ? Math.PI : .35,

      a: ['idle', 0, true],
      alpha: 1,

      tint: e.classList.contains('stun')
        ? [.6, .85, 1, .45]
        : null,

      ring: e.classList.contains('sel')
        ? [1, .82, .18]
        : p.side
          ? [.95, .25, .2]
          : [.25, .6, 1]
    });
  }

  // 원거리 투사체
  function shot(el, x, y) {
    el.style.width = Math.hypot(x, y) + 'px';
    el.style.transform = 'rotate(' + Math.atan2(y, x) + 'rad)';
  }

  // 강한 타격 강조의 전역 간격
  let nextAccent = 0;

  // 체스 피해 및 회복 숫자
  const numberTier = (d, b) => d >= b.max * .22 ? '3' : d >= b.max * .10 ? '2' : '1';
  function number(fx, v, sp = 1) {
    const heal = v.t === 'heal';
    const adv = !heal && typeof v.crit === 'boolean' && Core.BEATS[v.a.el] === v.b.el; // strong element
    const prefix = heal ? '+' : adv ? '상성 ' : '';

    const cls = heal
      ? 'dm he'
      : 'dm' +
        (v.sk ? ' sk' : '') +
        (v.crit ? ' cr' : '') + (adv ? ' adv' : '');

    const t = performance.now();
    const last = hits.get(v.b);

    // 같은 대상의 같은 종류 연타만 합산
    if (
      last?.cls === cls &&
      last.el.isConnected &&
      t - last.t < 105 / Math.sqrt(sp)
    ) {
      last.d += v.d;

      last.el.textContent =
        prefix + last.d;
      if (!heal) last.el.dataset.tier = numberTier(last.d, v.b);

      return;
    }

    const el = fx(
      cls,
      v.b,
      prefix + v.d,
      Math.max(260, 700 / sp)
    );

    if (!el) return;
    if (!heal) el.dataset.tier = numberTier(v.d, v.b);

    // 숫자가 한 자리에 겹치지 않게 분산
    const lane = last && t - last.t < 500
      ? (last.lane + 1) % 3
      : 0;

    el.style.top =
      'max(68px,' + el.style.top + ')';

    el.style.left =
      'clamp(34px,' + el.style.left + ',100% - 34px)';

    el.style.marginLeft =
      [0, 13, -13][lane] + 'px';

    el.style.marginTop =
      -20 - lane * 8 + 'px';

    hits.set(v.b, {
      cls,
      el,
      t,
      lane,
      d: v.d
    });

    // 여러 유닛이 동시에 스킬을 써도 강조 효과 제한
    if ((v.crit || v.sk) && !mq.matches && t >= nextAccent) {
      nextAccent = t + 150;

      fx(
        'bo ' + (v.crit ? 'crit-impact' : v.a.el),
        v.b,
        null,
        260 / Math.sqrt(sp)
      );
    }
  }

  return {
    get reduced() {
      return mq.matches;
    },
    lift,
    detail,
    gold,
    board,
    unit,
    rest,
    shot,
    number
  };
})();
