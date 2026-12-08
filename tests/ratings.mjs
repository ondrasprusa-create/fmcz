// Živá známka: záznam změn (m.rtLog) od výchozí známky (e.rt0) musí dát přesně konečnou známku,
// jinak by obrazovka zápasu (ratingOf s RT_VIEW) ukazovala jiná čísla než engine.
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; let n = 0;
const g = E.createGame('cze-009', 'T');
for (let i = 0; i < 8; i++) {
  const f = g.fixtures[i].find((x) => x.home === 'cze-009' || x.away === 'cze-009');
  const r = E.simulateToEnd(E.createMatch(g, f));
  if (!(r.rtLog || []).length) { errs++; console.log('CHYBA: zápas bez záznamu známek'); }
  if ((r.rtLog || []).some(([, , tk]) => !(tk >= 0))) { errs++; console.log('CHYBA: změna známky bez minuty'); }
  ['home', 'away'].forEach((s) => [...r.teams[s].onPitch, ...r.teams[s].out].forEach((e) => {
    let v = e.rt0 !== undefined ? e.rt0 : (e.rt ?? 6.5);
    if (e.rt0 !== undefined) r.rtLog.forEach(([id, d]) => { if (id === e.id) v = Math.round(Math.min(10, Math.max(3, v + d)) * 100) / 100; });
    n++; if (Math.abs(v - (e.rt ?? 6.5)) > 0.001) { errs++; console.log('CHYBA: známka ze záznamu nesedí', e.name, v, e.rt); }
  }));
}
console.log(`hráčů ${n}`);
console.log(errs ? `Chyb: ${errs}` : 'Hotovo, chyb: 0');
