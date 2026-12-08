// Editor: upravit jde i hráče cizího klubu, klubu jen ve stínové databázi (hledání na trhu) a volného hráče.
// Spuštění: ./tests/build-engine.sh && node tests/editother.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0;
const fail = (m) => { errs++; console.log('CHYBA:', m); };
const g = E.createGame('cze-008', 'Test');
// načtený cizí klub
const cid = Object.keys(g.players).find((id) => id !== g.clubId && id !== g.reserveId && g.players[id].length);
const p = g.players[cid][0];
let r = E.editorPlayer(g, p.id, { ovr: 77, age: 25 });
if (r.error || p.ovr !== 77 || p.age !== 25) fail('úprava hráče načteného cizího klubu');
// klub jen ve stínové databázi
E.SHADOW.key = E.shadowKey(g); E.SHADOW.players = {};
const sc = Object.keys(g.clubs).find((id) => !g.players[id]);
if (!sc) fail('chybí nenačtený klub');
else {
  const sq = E.shadowSquad(g, sc);
  const sp = sq[0];
  if (E.findAnyPlayer(g, sp.id)) fail('stínový hráč je vidět dřív, než se klub načte');
  r = E.editorAdopt(g, sp.id);
  if (r.error) fail('stínový klub se nenačetl: ' + r.error);
  const loc = E.findAnyPlayer(g, sp.id);
  if (!loc || loc.clubId !== sc) fail('stínový hráč po načtení nenalezen');
  else {
    E.editorPlayer(g, sp.id, { ovr: 66 });
    if (g.players[sc].find((x) => x.id === sp.id).ovr !== 66) fail('úprava stínového hráče se neuložila');
    if (g.players[sc].some((x) => x._shd)) fail('v soupisce zůstal příznak stínu');
  }
  console.log(`stínový klub ${sc}: ${g.players[sc] ? g.players[sc].length : 0} hráčů`);
}
// volný hráč
E.topUpFreeAgents(g, 30);
const fa = (g.freeAgents || [])[0];
if (!fa) fail('žádný volný hráč');
else {
  const loc = E.findAnyPlayer(g, fa.id);
  if (!loc || loc.where !== 'F') fail('volný hráč nenalezen');
  E.editorPlayer(g, fa.id, { age: 30, ovr: 70 });
  if (fa.age !== 30 || fa.ovr !== 70) fail('úprava volného hráče');
}
if (E.editorAdopt(g, 'neexistuje').ok !== undefined) fail('neexistující hráč');
console.log(errs ? `\n${errs} chyb` : '\nOK – 0 chyb');
process.exit(errs ? 1 : 0);
