// Pestřejší sociální sítě: hateři, hráč a trenér měsíce, milníky, hráč zápasu, série. Počet gólů se nové podoby akcí nemění.
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const fail = (m) => { errs++; console.log('CHYBA:', m); };
const cid = 'cze-009';
const g = E.createGame(cid, 'T'); E.ensureSocial(g);
const R = E.roundsOf(g); const seen = {};
let all = [];
while (g.round < R) {
  const f = g.fixtures[g.round].find((x) => x.home === cid || x.away === cid);
  const m = f ? E.simulateToEnd(E.createMatch(g, f)) : null;
  E.advanceRound(g, m);
  g.social.posts.forEach((p) => { if (!seen[p.id]) { seen[p.id] = 1; all.push(p); } });
}
const has = (re) => all.filter((p) => re.test(p.t) || (p.tags || []).some((t) => re.test(t)));
const kinds = {}; all.forEach((p) => { kinds[p.kind] = (kinds[p.kind] || 0) + 1; });
console.log('příspěvků za sezónu:', all.length, JSON.stringify(kinds));
[['hateři', (p) => p.kind === 'hater'], ['hráč měsíce', (p) => /hráč měsíce/i.test(p.t)], ['trenér měsíce', (p) => /Trenérem měsíce/.test(p.t)], ['hráč zápasu', (p) => /Hráč zápasu podle nás/.test(p.t)], ['série', (p) => (p.tags || []).includes('#serie') || /v řadě/.test(p.t)], ['konec okna', (p) => /okno je zavřené|Okno zavřené/.test(p.t)]].forEach(([l, f]) => {
  const n = all.filter(f).length; console.log(`  ${l}: ${n}`); if (!n && l !== 'série') fail(`za sezónu žádný příspěvek: ${l}`);
});
if (all.some((p) => /·/.test(p.t))) fail('oddělovač · v příspěvku');
if (all.some((p) => /undefined|NaN/.test(p.t))) fail(`rozbitý text: ${all.find((p) => /undefined|NaN/.test(p.t)).t}`);
console.log('ukázky:', has(/hráč měsíce|Trenérem měsíce/).slice(0, 2).map((p) => p.t).join(' | '));
console.log(errs ? `Chyb: ${errs}` : 'Hotovo, chyb: 0');
