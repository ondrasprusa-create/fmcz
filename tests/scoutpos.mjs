// Skautské zadání na přesnou pozici (levý obránce, DZ, křídlo…): nálezy hrají tu pozici přirozeně.
// Spuštění: ./tests/build-engine.sh && node tests/scoutpos.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0;
const fail = (m) => { errs++; console.log('CHYBA:', m); };
for (const [pk, cat] of [['LO', 'OBR'], ['SO', 'OBR'], ['DZ', 'ZÁL'], ['PK', 'ZÁL'], ['OZ', 'ZÁL'], ['ÚT', 'ÚTO']]) {
  const g = E.createGame('cze-008', 'Test'); E.ensureScouting(g);
  const r = E.createScoutTask(g, { goal: 'vlastni', pk, pos: '', ageMin: 17, ageMax: 32 });
  if (!r.ok) { fail(`zadání ${pk} nešlo vytvořit: ${r.error}`); continue; }
  const t = g.scouting.tasks[0];
  if (t.pk !== pk || t.pos !== cat) fail(`${pk}: špatně uložené zadání (${t.pk}, ${t.pos})`);
  const sc = g.scouting.staff.find((x) => x.id === t.scout);
  let n = 0; let bad = 0;
  for (let i = 0; i < 25; i++) {
    const rep = E.scoutFind(g, t, sc);
    if (!rep) continue;
    const p = rep.entry && rep.entry.player;
    if (!p) continue;
    n++; if (E.natKey(p) !== pk) bad++;
  }
  console.log(`${pk}: ${E.scoutTaskLabel(t)} – nálezů ${n}, mimo pozici ${bad}`);
  if (!n) fail(`${pk}: skaut nenašel nikoho`);
  if (bad) fail(`${pk}: ${bad} nálezů mimo přesnou pozici`);
}
// neplatná přesná pozice se ignoruje, kategorie zůstává
const g = E.createGame('cze-008', 'Test'); E.ensureScouting(g);
E.createScoutTask(g, { pk: 'XX', pos: 'OBR' });
if (g.scouting.tasks[0].pk || g.scouting.tasks[0].pos !== 'OBR') fail('neplatná přesná pozice');
console.log(errs ? `\n${errs} chyb` : '\nOK – 0 chyb');
process.exit(errs ? 1 : 0);
