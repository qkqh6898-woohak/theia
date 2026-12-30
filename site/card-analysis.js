// Use the same balance rules in the browser and in the card analysis endpoint.
(function (root) {
  'use strict';

  const roles = {
    vanguard: { atk: .92, hp: 1.30, title: '전열 수호자', skills: ['shield', 'stun'] },
    striker: { atk: 1.19, hp: .89, title: '전장 선봉', skills: ['nuke', 'exec'] },
    ranger: { atk: 1.13, hp: .93, title: '원거리 명사수', skills: ['multi', 'weaken'] },
    mage: { atk: 1.14, hp: .87, title: '원소 마도사', skills: ['aoe', 'cosmos'] },
    support: { atk: .86, hp: 1.17, title: '회복의 조력자', skills: ['heal', 'bless'] },
  };
  const skills = {
    shield: { name: '수호 결계', power: .28, description: '아군 전체에 보호막을 부여합니다.' },
    stun: { name: '충격 파동', power: 2.55, extra: 3, description: '적 하나에 피해를 주고 기절시킵니다.' },
    nuke: { name: '파열의 일격', power: 3.45, description: '적 하나에 큰 피해를 줍니다.' },
    exec: { name: '마무리 일격', power: 2.45, description: '체력이 절반 미만인 적에게 피해가 두 배가 됩니다.' },
    multi: { name: '연쇄 사격', power: .92, extra: 5, description: '무작위 적을 5회 공격합니다.' },
    weaken: { name: '관통 사격', power: 2.55, extra: .27, description: '적 하나에 피해를 주고 공격력을 낮춥니다.' },
    aoe: { name: '원소 폭발', power: 1.55, description: '적 전체에 원소 피해를 줍니다.' },
    cosmos: { name: '공명 폭발', power: 1.2, extra: 16, description: '적 전체를 공격하고 다른 아군의 스킬 게이지를 채웁니다.' },
    heal: { name: '치유의 숨결', power: .28, description: '아군 전체의 체력을 회복합니다.' },
    bless: { name: '여명의 축복', power: .19, extra: .24, description: '아군 전체를 회복하고 공격력을 올립니다.' },
  };
  const elements = { fire: '불꽃', water: '물결', wind: '질풍', light: '빛', dark: '그림자' };
  const roleCues = {
    support: /치유|의무|성녀|신관|약사|의사|가희|하프|heal|cleric|priest|medic|bard|nurse/i,
    vanguard: /방패|수호|갑주|중장|근위|파수|shield|sentinel|guardian|paladin|armor/i,
    ranger: /명사수|저격|사격|궁수|사냥꾼|활|총|bow|archer|sniper|marksman|rifle|ranger/i,
    mage: /마녀|마법|연금|술사|별자리|마도|사제|witch|mage|occult|alchemist|wizard|sorcer|magic/i,
    striker: /검사|칼잡이|암살|사무라이|검객|결투|창병|닌자|무사|용병|검|katana|duel|sword|blade|assassin|samurai/i,
  };
  const elementCues = {
    fire: /잿불|용암|화염|홍염|불꽃|태양|산타|용접|flame|fire|volcan|ember|sun/i,
    water: /빙하|설원|얼음|바다|해안|대양|항해|파도|함장|서리|ice|ocean|naval|sea|water|frost|winter/i,
    wind: /숲|바람|하늘|벚꽃|초원|정원|엘프|천공|forest|wind|airship|sakura|elf|breeze|grass/i,
    dark: /달빛|어둠|그림자|암흑|일식|보라|별밤|moon|dark|shadow|purple|nocturn|casino/i,
    light: /성녀|여명|신성|성광|축복|천사|황금|빛|holy|radiant|angel|gold|bless|light/i,
  };

  const clamp = (value, min, max, defaultValue) =>
    Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : defaultValue;
  const has = (object, key) => typeof key === 'string' && Object.hasOwn(object, key);
  const text = (value, max) => typeof value === 'string'
    ? Array.from(value.replace(/[^\p{L}\p{N}\p{M} .·_()\-]/gu, ' ').replace(/\s+/g, ' ').trim()).slice(0, max).join('')
    : '';

  function normalize(input) {
    const data = input && typeof input === 'object' ? input : {};
    const cues = data.appearance && typeof data.appearance === 'object' ? data.appearance : {};
    const tags = Array.isArray(data.tags) ? data.tags.slice(0, 14).map(tag => text(tag, 38)).filter(Boolean) : [];
    return {
      id: text(data.id, 96), name: text(data.name, 26), tags,
      appearance: {
        warmth: clamp(cues.warmth, -1, 1, 0),
        brightness: clamp(cues.brightness, 0, 1, .50),
        saturation: clamp(cues.saturation, 0, 1, .35),
      },
    };
  }

  function seedNumber(value) {
    let seed = 2166136261;
    for (const char of value) seed = Math.imul(seed ^ char.codePointAt(0), 16777619);
    return seed >>> 0;
  }

  function local(input, semantic) {
    const { id, name, tags, appearance } = normalize(input);
    const hints = [name, ...tags].join(' ');
    const explicit = tags.join(' ');
    const seed = seedNumber(id + '|' + hints);
    const { warmth, brightness, saturation } = appearance;
    const cue = (patterns, input) => Object.keys(patterns).find(key => patterns[key].test(input));
    const explicitRole = cue(roleCues, explicit), explicitElement = cue(elementCues, explicit);
    const matchedRole = explicitRole || cue(roleCues, name);
    const matchedElement = explicitElement || cue(elementCues, name);
    let role = matchedRole || Object.keys(roles)[seed % 5];
    if (!matchedRole && saturation >= .58 && warmth >= .15) role = 'striker';
    if (!matchedRole && saturation <= .18 && brightness >= .65) role = 'support';
    if (!matchedRole && brightness <= .3) role = 'mage';
    if (has(roles, semantic?.role) && !explicitRole) {
      role = semantic.role;
    }
    let element = matchedElement;
    if (!element && brightness <= .28) element = 'dark';
    if (!element && brightness >= .70 && saturation <= .40) element = 'light';
    if (!element && warmth >= .13) element = 'fire';
    if (!element && warmth <= -.12) element = 'water';
    if (has(elements, semantic?.element) && !explicitElement) {
      element = semantic.element;
    }
    element ||= Object.keys(elements)[(seed >>> 8) % 5];

    const profile = roles[role];
    const rarityRoll = (seed >>> 15) % 100;
    const rarity = rarityRoll < 9 ? 3 : rarityRoll < 38 ? 2 : 1;
    // Small attack/health trade-off. Rarity growth is applied by the game core.
    const drift = (((seed >>> 5) % 11) - 5) / 100;
    const atk = Math.round((profile.atk + drift) * 100) / 100;
    const hp = Math.round((profile.hp - drift * .8) * 100) / 100;
    const type = profile.skills.includes(semantic?.skillType)
      ? semantic.skillType : profile.skills[(seed >>> 26) % profile.skills.length];
    const skill = skills[type];
    return {
      name: name || `${elements[element]}의 ${profile.title}`, role, element, rarity, atk, hp,
      skill: {
        type, name: `${elements[element]} · ${skill.name}`, power: skill.power,
        extra: skill.extra ?? null, description: skill.description,
      },
      source: 'local',
    };
  }

  function thumbnailData(value) {
    if (typeof value !== 'string' || value.length > 120_000) return null;
    const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/u.exec(value);
    if (!match || match[2].length < 32 || match[2].length % 4 !== 0) return null;
    if (match[1] === 'jpeg' && !match[2].startsWith('/9j/')) return null;
    if (match[1] === 'png' && !match[2].startsWith('iVBORw0KGgo')) return null;
    if (match[1] === 'webp' && !match[2].startsWith('UklGR')) return null;
    return match[2];
  }

  async function analyze(input) {
    if (!['http:', 'https:'].includes(root.location?.protocol)) return local(input);
    const data = normalize(input);
    const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(root.location.hostname);
    // Send a thumbnail only to the PC's server, which controls the configured provider.
    if (loopback && thumbnailData(input?.thumbnail)) data.thumbnail = input.thumbnail;
    try {
      const response = await root.fetch('/api/card/analyze', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin', signal: AbortSignal.timeout(23_000), body: JSON.stringify(data),
      });
      if (!response.ok || !response.headers.get('Content-Type')?.startsWith('application/json')) return local(input);
      const result = await response.json();
      if (!has(roles, result?.role) || !has(elements, result?.element)) return local(input);
      const card = local(input, { role: result.role, element: result.element, skillType: result.skill?.type });
      card.source = ['ollama', 'claude'].includes(result.source) ? result.source : 'api';
      return card;
    } catch {
      return local(input);
    }
  }

  root.TheiaCardAnalysis = Object.freeze({ analyze, local, normalize, thumbnailData });
})(globalThis);
