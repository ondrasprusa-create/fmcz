// Skrytý zájem hráče: Nezjištěno → skaut sleduje → zpráva → zájem známý; nabídka naslepo.
// Spuštění: ./tests/build-engine.sh && node tests/scout.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0;
const fail = (m) => { errs++; console.log('CHYBA:', m); };
const g = E.createGame('hradec-kralove', 'Test');
E.ensureScouting(g);
const cid = 'sparta-praha';
const p = g.players[cid][0];
let it = E.seenInterest(g, p, cid);
if (it.known) fail('zájem hráče jiného klubu je vidět bez skauta');
console.log('před:', it.label);
const r = E.watchPlayer(g, p.id, cid);
console.log(r.ok || r.error);
if (!r.ok) fail('sledování nešlo zadat');
if (!E.watchPlayer(g, p.id, cid).error) fail('dvojí sledování téhož hráče');
it = E.seenInterest(g, p, cid);
if (it.label !== 'Skaut sleduje') fail('chybí stav Skaut sleduje');
const target = new Date(Date.parse(g.date) + 25 * 864e5).toISOString().slice(0, 10);
for (let i = 0; i < 30 && g.date < target; i++) E.advanceDays(g, target);
const g2 = g;
it = E.seenInterest(g2, (g2.players[cid] || []).find((x) => x.id === p.id) || p, cid);
console.log('po:', it.label, it.known);
if (!it.known) fail('po sledování zájem pořád neznámý');
if (!g2.inbox.some((m) => /^Skaut sledoval/.test(m.title))) fail('chybí zpráva skauta');
const m = g2.inbox.find((x) => /^Skaut sledoval/.test(x.title));
if (m) console.log('\n' + m.title + '\n' + m.body.slice(0, 500));
// všichni skauti zaneprázdnění
const g3 = E.createGame('hradec-kralove', 'Test'); E.ensureScouting(g3);
const many = g3.players['viktoria-plzen'].slice(0, 10).map((x) => E.watchPlayer(g3, x.id, 'viktoria-plzen'));
const ok = many.filter((x) => x.ok).length;
console.log(`\nzadáno ${ok} sledování při ${g3.scouting.staff.length} skautech`);
if (ok !== g3.scouting.staff.length) fail('počet sledování neodpovídá počtu skautů');
console.log(errs ? `\n${errs} chyb` : '\nOK – 0 chyb');
process.exit(errs ? 1 : 0);
