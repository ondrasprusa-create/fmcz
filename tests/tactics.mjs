// Herní plány, uložené taktiky, standardky a tréninkové dny. Spuštění: bash tests/build-engine.sh && node tests/tactics.mjs
import * as E from './engine.mjs';
let err = 0;
const ok = (c, msg) => { if (!c) { err += 1; console.log('CHYBA:', msg); } };

const g = E.createGame('cze-001', 'T');
// nová rozestavení
['4-5-1', '4-4-1-1', '4-3-1-2', '4-3-2-1', '5-4-1', '3-4-1-2'].forEach((k) => ok(E.FORMATIONS[k] && E.FORMATIONS[k].length === 11, `rozestavení ${k}`));
// herní plán
ok(E.applyTacPlan(g, 'gegen').ok && g.style === 'att' && g.tac.press === 88, 'herní plán gegenpressing');
ok(E.applyTacPlan(g, 'nic').error, 'neznámý plán');
// standardky
E.setSetp(g, { corner: 'predni', def: 'zona', back: 2 });
ok(E.setpOfG(g).corner === 'predni' && E.setpOfG(g).back === 2, 'nastavení standardek');
E.setSetp(g, { back: 7 }); ok(E.setpOfG(g).back === 3, 'neplatný počet vzadu → 3');
// uložené taktiky
E.applyTemplate(g, '5-4-1');
const shape = JSON.stringify(g.custom);
ok(E.saveTacSlot(g, 0, 'Venku').ok, 'uložení A');
E.applyTacPlan(g, 'kombinace'); E.applyTemplate(g, '4-3-3'); E.setSetp(g, { corner: 'kratce' });
ok(E.loadTacSlot(g, 0).ok, 'načtení A');
ok(JSON.stringify(g.custom) === shape && g.style === 'att' && E.setpOfG(g).corner === 'predni', 'načtená taktika = uložená');
ok(g.lineup.length === 11, 'sestava po načtení má 11 hráčů');
ok(E.loadTacSlot(g, 2).error, 'prázdné místo nejde načíst');
ok(E.clearTacSlot(g, 0).error, 'jediná taktika nejde smazat');
// verze taktik: přepínání a automatické ukládání
{
  const v = E.createGame('cze-005', 'T');
  ok(v.tacActive === 0 && E.tacSlotsOf(v)[0], 'nová hra má taktiku 1');
  E.applyTemplate(v, '4-4-2'); E.applyTacPlan(v, 'gegen'); E.syncTacActive(v);
  ok(/Gegenpressing/.test(E.tacSlotsOf(v)[0].name), `automatický název: ${E.tacSlotsOf(v)[0].name}`);
  ok(E.switchTac(v, 1).ok && v.tacActive === 1 && E.tacSlotsOf(v)[1], 'nová taktika 2 z aktuálního nastavení');
  E.applyTemplate(v, '4-3-3'); E.applyTacPlan(v, 'kombinace'); const lu2 = [...v.lineup]; E.syncTacActive(v);
  E.switchTac(v, 0);
  ok(v.style === 'att' && v.tac.press === 88 && E.tacSlotsOf(v)[1].tac.passing === 18, 'přepnutí zpět na taktiku 1 vrátí gegenpressing, taktika 2 zůstala');
  E.switchTac(v, 1);
  ok(v.tac.passing === 18 && JSON.stringify(v.lineup) === JSON.stringify(lu2), 'taktika 2 má svou sestavu i pokyny');
  ok(E.renameTac(v, 1, 'Doma').ok && E.tacSlotsOf(v)[1].name === 'Doma' && !E.tacSlotsOf(v)[1].auto, 'přejmenování');
  ok(E.clearTacSlot(v, 1).ok && v.tacActive === 0, 'smazání aktivní přepne na jinou');
}

// tréninkové dny
ok(E.trainNorm(g) === 5 && E.trainSessions(g) === 5, 'profi klub: 5 tréninků výchozí');
ok(Math.abs(E.trainLoadGrowth(g) - 1) < 1e-9, 'výchozí plán = beze změny růstu');
E.setTrainDay(g, 5, 2); ok(E.trainSessions(g) === 7 && E.trainLoadGrowth(g) > 1, 'dvoufázová sobota zvyšuje růst');
[0, 1, 2, 3, 4, 5, 6].forEach((i) => E.setTrainDay(g, i, 0)); ok(E.trainLoadGrowth(g) === 0, 'bez tréninku žádný růst');
const sq = g.players[g.clubId];
const tp0 = sq.map((p) => (p.tp || 0) + p.ovr);
E.trainingWeek(g);
ok(sq.every((p, i) => (p.tp || 0) + p.ovr === tp0[i]), 'týden bez tréninku: CA se nemění');
E.setTrainDaysPreset(g, 'naplno'); ok(E.trainSessions(g) === 7, 'plán naplno');
// únava ve dnech tréninku vs volno
const fit = () => sq.reduce((s, p) => s + p.fitness, 0) / sq.length;
sq.forEach((p) => { p.fitness = 90; });
g.training.int = 'high';
let d = '2026-09-01'; // úterý
const a0 = fit(); E.processDay(Object.assign(g, { date: d }), true); const a1 = fit();
ok(a1 < a0, `trénink unaví (${a0.toFixed(1)} → ${a1.toFixed(1)})`);
sq.forEach((p) => { p.fitness = 90; });
const b0 = fit(); E.processDay(Object.assign(g, { date: '2026-09-06' }), true); const b1 = fit(); // neděle = volno
ok(b1 >= b0, `volný den neunavuje (${b0.toFixed(1)} → ${b1.toFixed(1)})`);
// amatérský klub
const h = E.createGame('hejnice-1945-b', 'T');
ok(E.trainNorm(h) <= 3 && E.trainSessions(h) === E.trainNorm(h), `amatéři: ${E.trainSessions(h)} tréninky výchozí`);

// zápasy: standardky padají a nastavení se projeví
const g2 = E.createGame('cze-001', 'T');
const lid = E.userLeague(g2); const opp = g2.leagues[lid].clubs.find((c) => c !== g2.clubId);
let sp = 0, goals = 0;
for (let i = 0; i < 150; i++) { const m = E.simulateToEnd(E.createMatch(g2, { home: g2.clubId, away: opp }, true)); goals += m.score.home + m.score.away; sp += m.goals.filter((x) => x.sp).length; }
ok(sp > 0 && sp / goals > 0.06 && sp / goals < 0.35, `podíl gólů ze standardek ${(100 * sp / goals).toFixed(1)} %`);
// vybraný exekutor penalty
const pk = g2.players[g2.clubId].find((p) => p.id === g2.lineup[1]);
E.setSetp(g2, { pk: pk.id });
let pens = 0, pkOk = 0;
for (let i = 0; i < 300 && pens < 5; i++) { const m = E.simulateToEnd(E.createMatch(g2, { home: g2.clubId, away: opp }, true)); m.goals.filter((x) => x.pen && x.side === 'home').forEach((x) => { pens += 1; if (x.playerId === pk.id) pkOk += 1; }); }
ok(pens === 0 || pkOk === pens, `penaltu kope vybraný hráč (${pkOk}/${pens})`);

// výměny mimo hřiště (lavička / mimo nominaci)
{
  const s = E.createGame('cze-005', 'T');
  const rest = s.players[s.clubId].filter((p) => !s.lineup.includes(p.id) && !s.bench.includes(p.id) && E.isAvailable(p)).map((p) => p.id);
  E.swapSquadSpots(s, rest[0], rest[2], rest); ok(s.restOrder[0] === rest[2] && s.restOrder[2] === rest[0], 'mimo nominaci ↔ mimo nominaci');
  const b0 = s.bench[0]; const b3 = s.bench[3]; E.swapSquadSpots(s, b0, b3); ok(s.bench[0] === b3 && s.bench[3] === b0, 'lavička ↔ lavička');
  const r1 = s.restOrder[1]; const bb = s.bench[1]; E.swapSquadSpots(s, bb, r1, s.restOrder); ok(s.bench[1] === r1 && s.restOrder[1] === bb, 'lavička ↔ mimo nominaci');
  ok(E.swapSquadSpots(s, s.lineup[3], r1).error, 'hráč ze základu se takto nemění');
  const o0 = [...s.restOrder]; E.swapSquadSpots(s, o0[4], o0[1], o0, true);
  ok(s.restOrder[1] === o0[4] && s.restOrder[2] === o0[1] && s.restOrder[4] === o0[3], 'přesun na místo jiného hráče (ostatní se posunou)');
  const bz = [...s.bench]; E.swapSquadSpots(s, bz[0], bz[5], [], true);
  ok(s.bench[5] === bz[0] && s.bench[0] === bz[1], 'přesun na lavičce');
}
// čísla dresů
{
  const s = E.createGame('cze-005', 'T');
  const sq = s.players[s.clubId];
  const nums = sq.map((p) => p.num);
  ok(nums.every((n) => n >= 1 && n <= 99) && new Set(nums).size === nums.length, 'každý hráč má jiné číslo 1–99');
  ok(sq.filter((p) => p.pos === 'BR').some((p) => p.num === 1), 'brankář má jedničku');
  const a = sq[3]; const b = sq[5]; const nb = b.num; const na = a.num;
  ok(E.setShirtNumber(s, a.id, nb).ok && a.num === nb && b.num === na, 'obsazené číslo se prohodí');
  ok(E.setShirtNumber(s, a.id, 120).error, 'číslo nad 99 nejde');
  E.setShirtNumber(s, a.id, 77);
  const opp = s.leagues[E.userLeague(s)].clubs.find((c) => c !== s.clubId);
  const m = E.createMatch(s, { home: s.clubId, away: opp });
  const e = [...m.teams.home.onPitch, ...m.teams.home.bench].find((x) => x.id === a.id);
  ok(!e || e.num === 77, 'v zápase hraje se svým číslem');
}
console.log(err ? `${err} chyb` : 'OK – 0 chyb');
process.exit(err ? 1 : 0);
