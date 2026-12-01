// Balíček se skutečnými jmény: přepíše kluby, soutěže a hráče (i v rozehrané hře) a po odebrání je vrátí.
// Spuštění: ./tests/build-engine.sh && node tests/packnames.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0;
const fail = (m) => { errs++; console.log('CHYBA:', m); };
const g = E.createGame('cze-001', 'Test');
const fict = E.CLUB_BY_ID['cze-001'].name;
const p0 = g.players['cze-001'][0]; const f0 = p0.name;
const key = (n) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
await E.setPack({ names: { clubs: { 'cze-001': { name: 'Skutečný klub' } }, leagues: { L1: { name: 'Skutečná liga', full: 'Skutečná liga', short: 'SL' } }, players: { [key(f0)]: 'Skutečný Hráč' } } }, false);
E.packRenameGame(g);
if (E.CLUB_BY_ID['cze-001'].name !== 'Skutečný klub') fail('klub nepřejmenován');
if (p0.name !== 'Skutečný Hráč') fail('hráč v rozehrané hře nepřejmenován');
await E.setPack({}, false);
E.packRenameGame(g);
if (E.CLUB_BY_ID['cze-001'].name !== fict) fail('klub se po odebrání balíčku nevrátil');
if (p0.name !== f0) fail('hráč se po odebrání balíčku nevrátil');
console.log(errs ? `${errs} chyb` : 'OK – 0 chyb');
process.exit(errs ? 1 : 0);
