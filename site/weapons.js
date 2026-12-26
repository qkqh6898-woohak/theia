(() => {
  'use strict';

  // Hand space: +Y up, +Z forward. RGB values are unnormalized bytes.
  const steel = [164, 187, 207], edge = [226, 238, 241];
  const iron = [65, 83, 107], gold = [202, 151, 77];
  const wood = [107, 64, 53], grip = [59, 38, 47];
  const red = [244, 98, 57], amber = [255, 196, 86];
  const teal = [76, 194, 215], jade = [108, 222, 169], violet = [147, 97, 198];
  const ink = [47, 38, 72], paper = [237, 216, 171];
  const TAU = 2 * Math.PI;

  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
  const unit = v => {
    const length = Math.hypot(...v);
    return v.map(n => n / length);
  };

  function mesh() {
    const pos = [], nor = [], col = [], ix = [];
    function tri(a, b, c, color) {
      const normal = unit(cross(sub(b, a), sub(c, a)));
      for (const p of [a, b, c]) {
        ix.push(pos.length / 3);
        pos.push(...p);
        nor.push(...normal);
        col.push(...color);
      }
    }
    // Rings run CCW as seen from the positive end of the extrusion.
    function band(a, b, color) {
      for (let i = 0; i < a.length; i++) {
        const j = (i + 1) % a.length;
        tri(a[i], a[j], b[j], color);
        tri(a[i], b[j], b[i], color);
      }
    }
    function cap(ring, color, reverse) {
      for (let i = 1; i < ring.length - 1; i++) {
        if (reverse) tri(ring[0], ring[i + 1], ring[i], color);
        else tri(ring[0], ring[i], ring[i + 1], color);
      }
    }
    function tip(ring, point, color, reverse = false) {
      for (let i = 0; i < ring.length; i++) {
        const j = (i + 1) % ring.length;
        if (reverse) tri(ring[j], ring[i], point, color);
        else tri(ring[i], ring[j], point, color);
      }
    }
    function solid(a, b, color) {
      band(a, b, color);
      cap(a, color, true);
      cap(b, color, false);
    }
    function plate(outline, z0, z1, color, map = p => p) {
      solid(outline.map(([x, y]) => map([x, y, z0])),
        outline.map(([x, y]) => map([x, y, z1])), color);
    }
    function box(x0, y0, z0, x1, y1, z1, color) {
      plate([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1, color);
    }
    function rod(a, b, r0, r1, sides, color) {
      const axis = unit(sub(b, a));
      const basis = Math.abs(axis[1]) > .85 ? [0, 0, 1] : [0, 1, 0];
      const u = unit(cross(basis, axis)), v = cross(axis, u);
      function ring(point, radius) {
        return Array.from({ length: sides }, (_, i) => {
          const theta = TAU * i / sides;
          return point.map((p, k) => p + radius * (u[k] * Math.cos(theta) + v[k] * Math.sin(theta)));
        });
      }
      solid(ring(a, r0), ring(b, r1), color);
    }
    function finish() {
      return {
        pos: new Float32Array(pos), nor: new Float32Array(nor),
        col: new Uint8Array(col), ix: new Uint16Array(ix)
      };
    }
    return { band, cap, tip, plate, box, rod, finish };
  }

  const zRing = (n, x, y, z, rx, ry) => Array.from({ length: n }, (_, i) => {
    const angle = TAU * i / n;
    return [x + rx * Math.cos(angle), y + ry * Math.sin(angle), z];
  });
  const diamond = (x, y, z, w, d) => [
    [x + w, y, z], [x, y, z - d], [x - w, y, z], [x, y, z + d]
  ];

  function shaft(m, low, high, radius, color) {
    m.rod([0, low, 0], [0, high, 0], radius * .8, radius, 6, color);
  }
  function collar(m, y, half, radius, color) {
    m.rod([0, y - half, 0], [0, y + half, 0], radius, radius * .92, 6, color);
  }
  function chain(m, points, radii, color, sides = 4) {
    for (let i = 1; i < points.length; i++) {
      m.rod(points[i - 1], points[i], radii[i - 1], radii[i], sides, color);
    }
  }
  function jewel(m, x, y, z, w, d, down, up, color, highlight, lean = 0) {
    const ring = diamond(x, y, z, w, d);
    m.tip(ring, [x, y - down, z], color, true);
    m.tip(ring, [x + lean, y + up, z], highlight);
  }
  function blade(m, sections, point, face, pointColor) {
    const rings = sections.map(([x, y, w, d]) => diamond(x, y, 0, w, d));
    m.cap(rings[0], face, true);
    for (let i = 1; i < rings.length; i++) m.band(rings[i - 1], rings[i], face);
    m.tip(rings[rings.length - 1], [point[0], point[1], 0], pointColor);
  }

  function sword(m, large = false, night = false) {
    const bottom = large ? -.125 : -.091;
    const guardY = large ? .093 : .056;
    const bladeWidth = large ? .061 : night ? .047 : .033;
    const guardWidth = large ? .114 : .081;
    const face = night ? ink : steel;
    const trim = night ? violet : gold;
    shaft(m, bottom + .019, guardY, large ? .025 : .021, grip);
    collar(m, bottom + .014, .014, large ? .035 : .028, trim);
    for (const side of [-1, 1]) {
      m.rod([0, guardY, 0], [side * guardWidth, guardY + .026, 0], .027, .012, 4, trim);
    }
    blade(m, [
      [0, guardY, bladeWidth * .65, .021],
      [0, guardY + .052, bladeWidth, .024],
      [0, large ? .526 : night ? .364 : .348, bladeWidth * .73, .014]
    ], [0, large ? .625 : night ? .449 : .409], face, edge);
  }

  function dagger(m, curved = false) {
    shaft(m, -.045, .038, .018, grip);
    collar(m, -.044, .007, .023, gold);
    m.box(-.046, .021, -.019, .046, .043, .019, gold);
    blade(m, [
      [0, .036, .025, .018],
      [curved ? .014 : 0, .094, .039, .019],
      [curved ? .041 : 0, .151, .026, .012]
    ], [curved ? .081 : 0, .189], steel, edge);
  }

  function shield(m, round) {
    const outline = round ? zRing(12, 0, 0, 0, .21, .21).map(p => p.slice(0, 2)) : [
      [0, -.25], [.101, -.145], [.143, .038], [.141, .122],
      [.085, .17], [-.085, .17], [-.141, .122], [-.143, .038], [-.101, -.145]
    ];
    const ring = (scale, z) => outline.map(([x, y]) => [x * scale, y * scale, z]);
    const back = ring(.92, .037), rim = ring(1, .068), face = ring(.83, .09);
    m.cap(back, iron, true);
    m.band(back, rim, iron);
    m.band(rim, face, gold);
    m.tip(face, [0, 0, .113], round ? wood : iron);
    shaft(m, -.069, .069, .023, grip);
    for (const y of [-.063, .063]) m.box(-.029, y - .014, -.005, .029, y + .014, .046, wood);
    if (round) {
      m.rod([0, 0, .107], [0, 0, .152], .085, .049, 8, steel);
      for (let i = 0; i < 6; i++) {
        const t = TAU * i / 6;
        const x = .157 * Math.cos(t), y = .157 * Math.sin(t);
        m.rod([x, y, .09], [x, y, .111], .012, .008, 4, gold);
      }
    } else {
      const crest = [[0, -.131], [.047, .021], [0, .121], [-.047, .021]];
      m.plate(crest, .099, .118, steel);
      m.plate([[0, -.052], [.074, .021], [0, .074], [-.074, .021]], .117, .134, gold);
    }
  }

  function staff(m, element) {
    const trim = element === 'dark' ? iron : gold;
    shaft(m, -.41, .337, .023, element === 'dark' ? ink : wood);
    shaft(m, -.085, .085, .027, grip);
    collar(m, -.41375, .01375, .03, trim);
    collar(m, .307, .026, .037, trim);

    if (element === 'fire') {
      jewel(m, .006, .383, 0, .073, .058, .079, .1395, red, amber, .043);
      jewel(m, -.066, .362, -.037, .039, .04, .049, .102, red, amber, -.039);
      jewel(m, .079, .355, .038, .045, .046, .041, .103, red, amber, .063);
    } else if (element === 'water') {
      for (const side of [-1, 1]) {
        chain(m, [[0, .304, 0], [side * .084, .352, 0], [side * .11, .445, 0]],
          [.025, .022, .012], gold);
        jewel(m, side * .11, .448, 0, .023, .022, .029, .043, teal, edge);
      }
      jewel(m, 0, .425, 0, .038, .029, .097, .0975, teal, edge);
    } else if (element === 'wind') {
      const points = [[0, .31, 0], [-.091, .337, 0], [-.119, .414, 0],
        [-.063, .485, 0], [.022, .5055, 0], [.105, .46, 0], [.13, .397, 0]];
      chain(m, points, [.026, .025, .022, .021, .017, .014, .009], jade);
      m.plate([[.011, .379], [.152, .38], [.085, .445], [.04, .426]], -.016, .016, jade);
      jewel(m, -.008, .405, 0, .027, .022, .024, .036, gold, edge);
    } else if (element === 'light') {
      const rays = [
        [[0, .452, 0], [0, .5225, 0]], [[0, .376, 0], [0, .312, 0]],
        [[.041, .414, 0], [.153, .414, 0]], [[-.041, .414, 0], [-.153, .414, 0]],
        [[0, .414, -.035], [0, .414, -.112]], [[0, .414, .035], [0, .414, .112]]
      ];
      for (const [a, b] of rays) m.rod(a, b, .028, .008, 4, gold);
      m.rod([0, .414, -.042], [0, .414, .042], .06, .06, 8, gold);
      jewel(m, 0, .414, .044, .049, .031, .051, .051, amber, edge);
    } else {
      const points = [[0, .311, 0], [-.089, .322, 0], [-.118, .391, 0],
        [-.085, .464, 0], [-.009, .4995, 0], [.082, .486, 0]];
      chain(m, points, [.023, .034, .031, .029, .023, .008], ink);
      jewel(m, .016, .402, .003, .042, .036, .075, .064, violet, edge, -.015);
    }
  }

  function book(m) {
    const cover = [[.008, -.111], [.155, -.095], [.167, .091], [.016, .119]];
    const pages = [[.012, -.095], [.142, -.081], [.152, .079], [.018, .102]];
    for (const side of [-1, 1]) {
      const orient = points => side === 1 ? points : points.map(([x, y]) => [-x, y]).reverse();
      const bend = ([x, y, z]) => [x, y, z + .35 * Math.abs(x)];
      m.plate(orient(cover), -.019, .001, grip, bend);
      m.plate(orient(pages), -.001, .027, paper, bend);
      const inset = [[.034, -.053], [.114, -.046], [.119, -.034], [.035, -.041]];
      m.plate(orient(inset), .027, .030, gold, bend);
    }
    m.box(-.022, -.113, -.031, .022, .122, .009, wood);
    m.plate([[.049, -.114], [.075, -.095], [.082, .076], [.058, .081]], .027, .033, red,
      ([x, y, z]) => [x, y, z + .35 * x]);
  }

  function bow(m, crystal) {
    const limb = crystal ? teal : wood;
    const tips = crystal ? edge : gold;
    const nock = crystal ? -.137 : -.149;
    const bend = crystal ? -.124 : -.092;
    const rings = [
      [nock, -.31, .008], [bend, -.249, .024], [.006, -.145, .029],
      [.013, -.07, .027], [0, 0, .023], [.013, .07, .027],
      [.006, .145, .029], [bend, .249, .024], [nock, .31, .008]
    ].map(([curve, y, width]) => diamond(curve * .82, y, curve * .58, width, width * .83));
    for (let i = 1; i < rings.length; i++) {
      m.band(rings[i - 1], rings[i], i === 1 || i === rings.length - 1 ? tips : limb);
    }
    m.cap(rings[0], tips, true);
    m.cap(rings[rings.length - 1], tips, false);
    shaft(m, -.058, .058, .026, grip);
    m.rod([nock * .82, -.31, nock * .58], [nock * .82, .31, nock * .58], .005, .005, 4, paper);
  }

  // A side profile uses (forward, up). Rotate the extrusion into hand space.
  function gunProfile(m, outline, width, color) {
    m.plate(outline, -width, width, color, ([z, y, x]) => [-x, y, z]);
  }
  function crossbow(m) {
    gunProfile(m, [[-.13, -.028], [.162, -.025], [.176, .032], [-.12, .053]], .027, wood);
    gunProfile(m, [[-.053, -.077], [.005, -.077], [.048, .007], [-.037, .02]], .021, grip);
    for (const side of [-1, 1]) {
      const end = [side * .207, .076, .059];
      chain(m, [[0, .018, .145], [side * .119, .062, .136], end],
        [.032, .035, .013], gold);
      m.rod(end, [0, .061, -.096], .006, .006, 4, paper);
    }
    m.rod([0, .06, -.098], [0, .06, .19], .007, .007, 4, steel);
    m.rod([0, .06, .169], [0, .06, .224], .019, .004, 4, steel);
  }

  function rifle(m) {
    gunProfile(m, [[-.145, -.073], [-.114, -.077], [-.026, .013], [-.039, .048], [-.145, .043]], .035, wood);
    gunProfile(m, [[-.049, -.076], [-.014, -.08], [.037, .02], [-.016, .026]], .023, grip);
    m.box(-.04, .014, -.055, .04, .102, .068, iron);
    m.box(-.033, .019, .064, .033, .064, .125, gold);
    m.rod([0, .069, .053], [0, .069, .245], .022, .017, 6, steel);
    m.rod([0, .069, .205], [0, .069, .255], .025, .025, 6, iron);
    m.rod([0, .069, .252], [0, .069, .256], .014, .014, 6, grip);
    m.box(-.013, .1, -.017, .013, .136, .019, gold);
    m.box(-.01, .088, .216, .01, .107, .234, gold);
  }

  function pistol(m) {
    gunProfile(m, [[-.071, -.083], [-.021, -.094], [.04, .021], [-.039, .035]], .032, grip);
    gunProfile(m, [[-.07, .022], [.195, .022], [.217, .057], [.197, .107], [-.079, .107]], .035, iron);
    m.box(-.038, .073, -.053, .038, .11, .156, gold);
    m.rod([0, .065, .14], [0, .065, .227], .039, .045, 6, steel);
    m.rod([0, .065, .224], [0, .065, .23], .019, .019, 6, grip);
    chain(m, [[-.004, -.047, .003], [0, -.049, .066], [0, .022, .096]], [.01, .011, .012], gold);
  }

  function spear(m) {
    shaft(m, -.365, .348, .019, wood);
    shaft(m, -.059, .059, .025, grip);
    collar(m, -.352, .017, .028, gold);
    collar(m, .324, .03, .034, gold);
    blade(m, [[0, .347, .019, .021], [0, .398, .061, .027], [0, .456, .037, .018]],
      [0, .548], steel, edge);
  }

  function axe(m) {
    shaft(m, -.18, .306, .023, wood);
    shaft(m, -.072, .063, .027, grip);
    collar(m, .228, .058, .034, iron);
    m.plate([[.015, .169], [.155, .107], [.22, .15], [.231, .267], [.184, .351], [.015, .276]],
      -.031, .031, steel);
    m.plate([[.158, .118], [.214, .155], [.224, .263], [.182, .339], [.151, .204]],
      -.033, .033, edge);
    m.plate([[-.103, .229], [-.052, .194], [.022, .19], [.022, .268], [-.052, .267]],
      -.033, .033, iron);
  }

  function hammer(m) {
    shaft(m, -.167, .291, .024, wood);
    shaft(m, -.066, .067, .028, grip);
    collar(m, -.165, .014, .034, gold);
    m.box(-.145, .168, -.065, .145, .314, .065, iron);
    for (const side of [-1, 1]) {
      const end = side * .181;
      m.box(end - .034, .151, -.079, end + .034, .332, .079, steel);
    }
    m.plate([[0, .198], [.072, .24], [0, .288], [-.072, .24]], .063, .08, gold);
  }

  function scepter(m, form) {
    shaft(m, -.081, .228, .024, wood);
    shaft(m, -.056, .064, .028, grip);
    collar(m, -.078, .017, .034, gold);
    collar(m, .206, .029, .047, gold);
    if (form === 'flame') {
      jewel(m, 0, .277, 0, .051, .042, .064, .121, red, amber, .026);
      for (const side of [-1, 1]) {
        m.rod([0, .2, 0], [side * .075, .282, 0], .029, .011, 4, gold);
      }
    } else if (form === 'tide') {
      const points = [[-.111, .337, 0], [-.117, .264, 0], [-.061, .205, 0],
        [0, .19, 0], [.061, .205, 0], [.117, .264, 0], [.111, .337, 0]];
      chain(m, points, [.009, .019, .022, .023, .022, .019, .009], gold);
      jewel(m, 0, .273, 0, .053, .033, .08, .095, teal, edge);
    } else if (form === 'crossroads') {
      for (const side of [-1, 1]) {
        chain(m, [[0, .177, 0], [side * .095, .206, 0], [side * .095, .282, 0]],
          [.03, .02, .017], gold);
        jewel(m, side * .095, .292, 0, .032, .031, .04, .06, violet, amber);
      }
      jewel(m, 0, .299, 0, .042, .035, .08, .102, violet, amber);
    } else {
      m.rod([0, .291, -.032], [0, .291, .031], .093, .093, 8, gold);
      jewel(m, 0, .292, .03, .062, .029, .064, .064, jade, edge);
    }
  }

  const builders = {
    sword,
    greatsword: m => sword(m, true),
    sword_night: m => sword(m, false, true),
    shield: m => shield(m, false),
    roundshield: m => shield(m, true),
    staff_fire: m => staff(m, 'fire'),
    staff_water: m => staff(m, 'water'),
    staff_wind: m => staff(m, 'wind'),
    staff_light: m => staff(m, 'light'),
    staff_dark: m => staff(m, 'dark'),
    book,
    bow: m => bow(m, false),
    bow_crystal: m => bow(m, true),
    crossbow,
    rifle,
    pistol,
    dagger,
    dagger_hook: m => dagger(m, true),
    spear,
    axe,
    hammer,
    scepter,
    scepter_flame: m => scepter(m, 'flame'),
    scepter_tide: m => scepter(m, 'tide'),
    scepter_crossroads: m => scepter(m, 'crossroads')
  };

  // Right hand, left hand. Keep the resting knights available to previews.
  const roster = {
    guard: {
      flame: ['sword', 'roundshield'],
      ice: ['hammer', 'shield'],
      pri: ['sword', 'shield'],
      argo: ['hammer', 'roundshield'],
      zephyra: ['axe', 'shield'],
      athena: ['spear', 'roundshield'],
      nyx: ['sword_night', 'roundshield']
    },
    aim: {
      fw: ['pistol', null],
      elf: [null, 'bow'],
      eng: ['rifle', null],
      naura: ['crossbow', null],
      pyra: [null, 'bow'],
      galatea: [null, 'bow_crystal'],
      selene: ['pistol', null]
    },
    cast: {
      mage: ['staff_fire', null],
      star: ['staff_dark', null],
      puppet: ['book', null],
      iris: ['staff_wind', 'book'],
      tethys: ['staff_water', null],
      aulen: ['staff_wind', null],
      urania: ['staff_light', 'book']
    },
    pray: {
      sea: ['scepter_tide', null],
      flo: ['scepter', null],
      seraph: ['scepter', 'book'],
      hestia: ['scepter_flame', null],
      merkan: ['book', null],
      naiad: ['scepter_tide', 'book'],
      hecate: ['scepter_crossroads', null]
    },
    stalk: {
      adm: ['axe', null],
      sky: ['spear', null],
      ass: ['dagger_hook', 'dagger'],
      electra: ['dagger', 'dagger'],
      enyo: ['dagger_hook', 'dagger_hook'],
      atalan: ['greatsword', null],
      bellona: ['spear', null]
    }
  };
  const FOR = {}, STYLE = {};
  for (const [style, units] of Object.entries(roster)) {
    for (const [id, [r, l]] of Object.entries(units)) {
      FOR[id] = { r, l };
      STYLE[id] = style;
    }
  }

  function make(kind) {
    if (!Object.prototype.hasOwnProperty.call(builders, kind)) return null;
    const m = mesh();
    builders[kind](m);
    return m.finish();
  }
  window.Weapons = { make, FOR, STYLE };
})();
