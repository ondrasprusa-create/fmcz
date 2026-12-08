// Výška dětí podle věku: děti mají reálnou výšku, rostou a liší se tempem dospívání.
// Spuštění: bash tests/build-engine.sh && node tests/height.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const fail = (m) => { errs++; console.log('CHYBA:', m); };
const g = E.createGame('cze-001', 'T');
const kids = Object.values(g.academy.sq || {}).flat();
if (kids.length < 20) fail(`málo dětí v akademii (${kids.length})`);
const byAge = {};
kids.forEach((p) => { (byAge[p.age] = byAge[p.age] || []).push(E.heightNow(p)); });
const avgRef = { 7: 126, 8: 132, 9: 137, 10: 142, 11: 147, 12: 153, 13: 160, 14: 167, 15: 173, 16: 177, 17: 179.5, 18: 181 };
Object.keys(byAge).sort((a, b) => a - b).forEach((a) => {
  const v = byAge[a].sort((x, y) => x - y); const avg = v.reduce((t, x) => t + x, 0) / v.length;
  console.log(`${a} let: ${v.length} hráčů, ${v[0]}–${v[v.length - 1]} cm, průměr ${avg.toFixed(0)}`);
  if (avgRef[a] && v.length >= 4 && Math.abs(avg - avgRef[a]) > 8) fail(`${a} let: průměr ${avg.toFixed(0)} daleko od ${avgRef[a]}`);
  if (a <= 11 && v[v.length - 1] > 165) fail(`${a}letý měří ${v[v.length - 1]} cm`);
});
// růst: stejný hráč o rok starší je vyšší, dospělý = p.h
const p = kids.find((x) => x.age <= 10) || kids[0];
const age0 = p.age; let prev = E.heightNow(p); const path = [prev];
for (let a = age0 + 1; a <= 22; a++) { p.age = a; const h = E.heightNow(p); path.push(h); if (h < prev) fail(`výška klesla v ${a} letech`); prev = h; }
console.log('růst', p.name, path.join(' → '), 'dospělý', p.h);
if (prev !== p.h) fail('dospělá výška neodpovídá p.h');
p.age = age0;
// stejný věk, různé tempo: aspoň 10 cm rozdíl mezi 13letými
const t13 = kids.map((x) => { const a = x.age; x.age = 13; const h = E.heightNow(x); x.age = a; return h; }).sort((a, b) => a - b);
console.log('13letí:', t13[0], '–', t13[t13.length - 1]);
if (t13[t13.length - 1] - t13[0] < 12) fail('malé rozdíly mezi vrstevníky');
// atributy: dítě nemá kvůli malé výšce zničené hlavičky
const kid = kids.find((x) => x.age <= 9) && { ...kids.find((x) => x.age <= 9), ovr: 60 };
if (kid) { const hea = E.playerAttrs(kid).hea; const adult = { ...kid, age: 25 }; const hea2 = E.playerAttrs(adult).hea; console.log('hlavičky dítě/dospělý', hea, hea2); if (Math.abs(hea - hea2) > 15) fail('výška dítěte rozbila atributy'); }
// editor: zadaná aktuální výška se ukáže zpátky
const ed = g.players[g.clubId].find((x) => x.age <= 18) || g.players[g.clubId][0];
const goal = E.heightNow(ed) + 5;
const r = E.editPlayer(g, ed.id, { h: goal }); const got = E.heightNow(ed);
console.log('editor', ed.age, 'let', r.ok || r.error, goal, '→', got, 'dospělý', ed.h);
if (Math.abs(got - goal) > 1) fail('editor neuložil aktuální výšku');
console.log(errs ? `Hotovo, chyb: ${errs}` : 'Hotovo, 0 chyb');
process.exit(errs ? 1 : 0);
