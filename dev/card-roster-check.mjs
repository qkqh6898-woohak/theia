// Prints how the adventure catalog spreads over roles, elements and ranks.  node dev/card-roster-check.mjs
import fs from 'node:fs';
import vm from 'node:vm';
const ctx = { console }; ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
vm.createContext(ctx);
for (const f of ['site/core.js', 'site/card-analysis.js', 'site/card-assets.js']) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
const A = ctx.TheiaCardAnalysis || ctx.CardAnalysis || Object.values(ctx).find(v => v && typeof v.local === 'function');
const cards = ctx.TheiaCardAssets.map(a => ({ a, c: A.local(a) }));
const count = k => Object.entries(cards.reduce((m, x) => (m[x.c[k]] = (m[x.c[k]] || 0) + 1, m), {})).sort().map(([n, v]) => n + ' ' + v).join(', ');
console.log(cards.length, 'cards, motion', cards.filter(x => x.a.motion).length);
console.log(Object.keys(cards[0].c).join(','));
for (const k of ['role', 'el', 'rar', 'rarity', 'grade']) if (k in cards[0].c) console.log(k + ':', count(k));
const long = cards.filter(x => x.a.name.length > 12).map(x => x.a.name);
if (long.length) console.log('long names:', long.join(' | '));
if (process.argv[2]) console.log(cards.filter(x => x.a.id.includes(process.argv[2])).map(x => JSON.stringify(x.c)).join('\n'));
