// Adventure extras (2.21.0): same-element squad bonus, summon count, duplicate and waiting-time texts. No DOM and no saved state;
// ui.js draws them. core.js is not changed: the bonus is laid over a Core.Battle right after it is made, on the player's side only.
window.AdvExtra = (() => {
  const C = Core;
  // ---- numbers to tune. Cards of the most common element -> what the whole squad gets.
  const RESONANCE = {
    2: { atk: .06, hp: 0 },
    3: { atk: .12, hp: .08 },
    4: { atk: .18, hp: .12 },
    5: { atk: .25, hp: .18 },
  };
  const SECOND_PAIR = .03;  // more attack when a second element also has 2 or more
  const PITY = 40;          // Core.pull gives an SSR for certain on this pull
  const MAX_PLUS = 10, SPARE_GOLD = 200; // Core.addCard: a copy past +10 becomes gold
  const REPEATS = [3, 5, 10], REPEAT_GAP = 1200; // auto-repeat: run counts on offer, pause between two runs (ms)
  const WAIT_MIN = .5;      // hours of idle income before the first screen mentions it

  const pct = x => Math.round(x * 100);
  function resonance(els) { // els: the element of every card in the squad. null = no bonus
    const count = new Map(); for (const el of els) count.set(el, (count.get(el) || 0) + 1);
    const list = [...count].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([el, n]) => ({ el, n })); // equal counts keep the squad order
    if (!list.length) return null;
    const { atk, hp } = RESONANCE[Math.min(5, list[0].n)];
    return { list, atk: atk + (list.length > 1 ? SECOND_PAIR : 0), hp };
  }
  function resonate(battle) { // once, at battle start. Foes are left alone
    const r = resonance(battle.A.map(u => u.el)); if (!r) return null;
    for (const u of battle.A) { u.atk = Math.round(u.atk * (1 + r.atk)); u.max = Math.round(u.max * (1 + r.hp)); u.hp = u.max; }
    return r;
  }
  const names = r => r.list.map((x, i) => `${C.ELN[x.el]}${i ? '' : ' 공명'} ${x.n}`).join(' · '); // "불 공명 3 · 물 2"
  const gains = r => `공격 +${pct(r.atk)}%${r.hp ? ` 체력 +${pct(r.hp)}%` : ''}`;
  const chip = r => `<span class="reso" role="img" aria-label="${names(r)}, ${gains(r)}">${r.list.map(x => `<i class="el-${x.el}">${ico('t-' + x.el)}</i>`).join('')}<b>${names(r)}</b><span>${gains(r)}</span></span>`;

  // the element most of a stage's strength has (a boss decides alone), and the element that beats it
  function counter(st) {
    const foes = C.STAGES[st].w.flat().map(id => C.MON[id]), boss = foes.find(m => m.boss), sum = {};
    for (const m of foes) sum[m.el] = (sum[m.el] || 0) + m.hp;
    const foe = boss ? boss.el : Object.keys(sum).sort((a, b) => sum[b] - sum[a])[0];
    return { foe, best: Object.keys(C.BEATS).find(el => C.BEATS[el] === foe) };
  }

  // ---- summon
  const pityLeft = s => Math.max(1, PITY - s.pity);
  function gotLabels(out, s) { // what each pulled card turned into; s is the save after the pull
    const later = {}, text = [];
    for (let i = out.length; i--;) {
      const { id, got } = out[i];
      if (got === 'plus') { const k = later[id] || 0; later[id] = k + 1; text[i] = `강화 +1 (총 ${s.cards[id].plus - k})`; }
      else text[i] = { new: '신규', copy: '사본 +1', gold: `골드 +${SPARE_GOLD}` }[got];
    }
    return text;
  }
  function gotSummary(out) {
    const n = k => out.filter(o => o.got === k).length;
    return [n('new') && `신규 ${n('new')}장`, n('copy') && `사본 ${n('copy')}장`, n('plus') && `강화 ${n('plus')}회`, n('gold') && `최대 강화 ${n('gold')}장은 골드 ${SPARE_GOLD}씩`].filter(Boolean).join(' · ');
  }
  function nextCopy(o) { // what one more copy of this knight will do, in the order Core.addCard checks it
    if (!o.evo) return o.copies < C.EVO_COPY ? `다음 사본: 진화 재료 ${o.copies + 1}/${C.EVO_COPY}` : '다음 사본: 진화 뒤 강화에 사용';
    if (o.plus >= MAX_PLUS) return `다음 사본: 골드 ${SPARE_GOLD}`;
    return o.copies >= 1 ? `다음 사본: 강화 +${o.plus + 1}` : '다음 사본: 보관, 그다음부터 강화';
  }

  // ---- idle income
  const waited = h => h < WAIT_MIN ? '' : h < 1 ? `${Math.floor(h * 60)}분` : `${Math.floor(h)}시간`;

  return { RESONANCE, SECOND_PAIR, PITY, REPEATS, REPEAT_GAP, resonance, resonate, names, gains, chip, counter, pityLeft, gotLabels, gotSummary, nextCopy, waited };
})();
