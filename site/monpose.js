// How each painted monster moves (written by Codex): one picture, bent and pushed as a whole.
const monPose = (() => {
  const profile = (idle, breath, hover, stride, hop, squash, lean, reach, lift, wind, tilt, flat) =>
    ({ idle, breath, hover, stride, hop, squash, lean, reach, lift, wind, tilt, flat });

  const monsters = {
    slime:  profile(1.15, .026, 0,    .49, .19,  .22, .09, .31, .12,  .16, .12, .27), // 통통 튀고 넓게 퍼진다.
    wolf:   profile(1.35, .018, 0,    .34, .045, .11, .25, .45, .035, .14, 1.2, .65), // 낮고 빠르게 멀리 덮친다.
    golem:  profile(2.70, .010, 0,    .88, .028, .06, .12, .27, .018, .25, 1.1, .82), // 느린 발걸음으로 묵직하게 들이받는다.
    grif:   profile(1.65, .016, .085, .63, .09,  .08, .14, .36, .12,  .18, 1.3, .64), // 살짝 떠 있다가 위로 솟으며 덮친다.
    knight: profile(1.90, .009, 0,    .52, .035, .05, .16, .34, .028, .19, 1.4, .91), // 일정한 보폭과 짧은 찌르기가 절도 있다.
    mimic:  profile(1.20, .019, 0,    .58, .11,  .15, .13, .39, .075, .21, .86, .72), // 덜컹거리며 뛰다가 몸통을 내던진다.
    gold:   profile(3.10, .013, 0,    .98, .034, .09, .18, .35, .025, .25, 1.0, .67), // 크게 몸을 모은 뒤 묵직하게 밀고 나간다.
    ecl:    profile(3.60, .011, 0,   1.12, .020, .12, .22, .41, .012, .27, 1.2, .58), // 가장 느리게 걷고 지면 가까이 길게 돌진한다.
  };

  // painted knights move by their class (Codex)
  const knights = {
    knight: profile(2.25, .008, 0, .68, .017, .025, .095, .270, .012, .25, 1.30, .96),
    raider: profile(1.65, .010, 0, .46, .024, .021, .180, .300, .025, .19, 1.42, .95),
    mage:   profile(2.35, .009, 0, .61, .017, .016, .125, .018, .012, .27, 1.28, .97),
    archer: profile(1.95, .007, 0, .55, .018, .014, .095, .045, .006, .31, 1.38, .97),
    healer: profile(2.55, .008, 0, .64, .016, .014, .060, .014, .017, .18, 1.24, .98),
  };

  const ease = u => u * u * (3 - 2 * u);

  // 공격의 양 끝은 idle의 t=0 자세와 같다.
  return (id, st, t, dur) => {
    const m = monsters[id] || knights[Chess.U[id].cls];
    t = Math.max(0, t);
    let x = 0, y = m.hover, sx = 1, sy = 1, rot = 0, skew = 0;

    if (st === 'idle') {
      const breath = m.breath * (1 - Math.cos(2 * Math.PI * t / m.idle)) * .5;
      sx -= breath * .55;
      sy += breath;
      if (m.hover) y += breath;
    } else if (st === 'run') {
      const phase = 2 * Math.PI * t / m.stride;
      const air = (1 - Math.cos(phase)) * .5;
      const rattle = id === 'mimic' ? .055 * Math.sin(2 * phase) : 0;
      y += m.hop * air * air;
      sy += m.squash * (air - .55);
      sx -= (sy - 1) * .75;
      rot = m.lean * (.60 + .35 * air) + rattle;
      skew = rot * .5;
    } else if (st === 'attack') {
      const p = Math.min(1, t / (dur > 0 ? dur : .62));
      let prep = 0, hit = 0;
      if (p < m.wind) {
        prep = ease(p / m.wind);
      } else if (p < .35) {
        hit = ease((p - m.wind) / (.35 - m.wind));
        prep = 1 - hit;
      } else {
        hit = 1 - ease((p - .35) / .65);
      }
      x = m.reach * (hit - .24 * prep);
      y += m.lift * hit - m.hover * .35 * prep;
      sy += m.squash * (.65 * hit - prep);
      sx -= (sy - 1) * .8;
      rot = m.lean * (1.35 * hit - .8 * prep);
      skew = rot * .55;
    } else if (st === 'die') {
      const fall = ease(Math.min(1, t / (dur > 0 ? dur : 1.1)));
      y *= 1 - fall;
      sy += (m.flat - 1) * fall;
      sx += (1 - sy) * .28;
      rot = m.tilt * fall;
      x = rot * .08;
    }

    return { x, y, sx, sy, rot, skew };
  };
})();
