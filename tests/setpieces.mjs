// Nacvičené varianty standardek, penalty se směrem a rozhodování během zápasu. Spuštění: bash tests/build-engine.sh && node tests/setpieces.mjs
import * as E from './engine.mjs';
let err = 0;
const ok = (c, msg) => { if (!c) { err += 1; console.log('CHYBA:', msg); } };
const g = E.createGame('cze-001', 'T');
const lid = E.userLeague(g); const opp = g.leagues[lid].clubs.find((c) => c !== g.clubId);
const xi = g.lineup.map((id) => g.players[g.clubId].find((p) => p.id === id)).filter((p) => p.pos !== 'BR');
// varianty
ok(E.saveRoutine(g, { kind: 'corner', name: 'Zadní tyč', deliv: 'vysoky', zone: 'zadni', swing: 'ven', target: xi[1].id, blocker: xi[2].id, edge: xi[5].id, w: 3 }).ok, 'uložení varianty rohu');
ok(E.saveRoutine(g, { kind: 'fk', name: 'Přes zeď', fkType: 'strela', aim: 'pres', taker: xi[6].id }).ok, 'uložení varianty přímáku');
ok(E.setpOfG(g).routines.length === 2, 'dvě varianty');
for (let i = 0; i < 5; i++) E.saveRoutine(g, { kind: 'corner', name: `R${i}` });
ok(E.saveRoutine(g, { kind: 'corner', name: 'navíc' }).error, 'max 6 variant rohů');
const r0 = E.setpOfG(g).routines.find((r) => r.name === 'R0');
E.saveRoutine(g, { ...r0, name: 'Přejmenováno' });
ok(E.setpOfG(g).routines.some((r) => r.name === 'Přejmenováno') && !E.setpOfG(g).routines.some((r) => r.name === 'R0'), 'úprava varianty');
E.deleteRoutine(g, r0.id); ok(!E.setpOfG(g).routines.some((r) => r.id === r0.id), 'smazání varianty');
// zápasy s variantami: góly ze standardek s naší variantou
let spg = 0; let hits = 0;
for (let i = 0; i < 150; i++) { const m = E.simulateToEnd(E.createMatch(g, { home: g.clubId, away: opp }, true)); spg += m.goals.filter((x) => x.sp && x.side === 'home').length; }
ok(spg > 0, `góly ze standardek s variantami: ${spg}`);
// vynucená standardka: na zvoleného hráče
const m0 = E.createMatch(g, { home: g.clubId, away: opp });
m0.status = 'live';
for (let i = 0; i < 400; i++) {
  const m = JSON.parse(JSON.stringify(m0));
  E.resolveSetPiece(m, 'home', { kind: 'corner', deliv: 'vysoky', zone: 'zadni', target: xi[1].id });
  const ev = m.events.filter((e) => e.sp && ['goal', 'save', 'miss'].includes(e.kind));
  if (ev.some((e) => e.p === xi[1].id)) hits += 1;
}
ok(hits > 120, `zvolený hráč zakončuje (${hits}/400)`);
// penalta se směrem: brankář skočí správně častěji chytá
const pen = (F) => { let goals = 0; for (let i = 0; i < 600; i++) { const m = JSON.parse(JSON.stringify(m0)); E.resolvePenalty(m, 'home', F); goals += m.score.home; } return goals / 600; };
const same = pen({ dir: 'L', high: false, dive: 'L' }); const wrong = pen({ dir: 'L', high: false, dive: 'R' }); const mid = pen({ dir: 'C', dive: 'C' });
ok(same < 0.72 && wrong > 0.85 && mid < 0.35, `penalty: stejná strana ${same.toFixed(2)}, jiná ${wrong.toFixed(2)}, střed/stát ${mid.toFixed(2)}`);
const auto = pen({}); ok(auto > 0.6 && auto < 0.95, `penalta bez volby ${auto.toFixed(2)}`);
// rozhodování během zápasu: zastaví se a po volbě pokračuje
E.setSetp(g, { penAsk: true, askCorner: true, askFk: true });
let m = E.createMatch(g, { home: g.clubId, away: opp }); m.status = 'live';
let asked = 0; let n = 0;
while (m.status !== 'finished' && n < 400) {
  n += 1;
  const before = m.minute;
  m = E.simulateMinute(m);
  if (m.spAsk) {
    asked += 1;
    ok(m.minute === before && m.paused, 'při dotazu se minuta neodehraje');
    const k = m.spAsk.kind;
    const evs = m.events.length;
    m = E.decideSetPiece(m, k === 'pen' ? (m.spAsk.side === m.userSide ? { dir: 'R', high: true } : { dive: 'L' }) : { zone: 'predni', deliv: 'prudky' });
    ok(!m.spAsk && !m.paused && m.events.length > evs, `rozhodnutí odehraje standardku (${k})`);
  }
  if (m.status === 'halftime') m.status = 'live';
}
ok(m.status === 'finished' && asked > 0, `zápas doběhl, dotazů ${asked}`);
// „už se neptat"
E.setSetp(g, { penAsk: true, askCorner: true, askFk: true });
let after = 0; let stopped = false;
for (let k = 0; k < 5 && !stopped; k++) {
  m = E.createMatch(g, { home: g.clubId, away: opp }); m.status = 'live'; n = 0;
  while (m.status !== 'finished' && n < 400) { n += 1; m = E.simulateMinute(m); if (m.spAsk) { if (stopped) after += 1; m = E.decideSetPiece(m, { stop: true }); stopped = true; } if (m.status === 'halftime') m.status = 'live'; }
}
ok(stopped && after === 0, `po „neptat se" už žádný dotaz (${after})`);
// jen rohy: ptá se jen na rohy
E.setSetp(g, { penAsk: false, askCorner: true, askFk: false });
m = E.createMatch(g, { home: g.clubId, away: opp }); m.status = 'live'; const kinds = new Set(); n = 0;
while (m.status !== 'finished' && n < 400) { n += 1; m = E.simulateMinute(m); if (m.spAsk) { kinds.add(m.spAsk.kind); m = E.decideSetPiece(m, {}); } if (m.status === 'halftime') m.status = 'live'; }
ok(kinds.size <= 1 && (!kinds.size || kinds.has('corner')), `jen rohy → dotazy: ${[...kinds].join(',') || 'žádné'}`);
E.setSetp(g, { penAsk: false, askCorner: false, askFk: false });
m = E.createMatch(g, { home: g.clubId, away: opp }); m.status = 'live'; let any = 0; n = 0;
while (m.status !== 'finished' && n < 400) { n += 1; m = E.simulateMinute(m); if (m.spAsk) { any += 1; m = E.decideSetPiece(m, {}); } if (m.status === 'halftime') m.status = 'live'; }
ok(any === 0, `nic zaškrtnuto → žádný dotaz (${any})`);
// vždy se zeptat: dotaz s předotázkou i bez zaškrtnutých situací
E.setSetp(g, { penAsk: false, askCorner: false, askFk: false, askAlways: true });
m = E.createMatch(g, { home: g.clubId, away: opp }); m.status = 'live'; let prompts = 0; let bad = 0; n = 0;
while (m.status !== 'finished' && n < 400) { n += 1; m = E.simulateMinute(m); if (m.spAsk) { if (m.spAsk.prompt) prompts += 1; else bad += 1; m = E.decideSetPiece(m, {}); } if (m.status === 'halftime') m.status = 'live'; }
ok(prompts > 0 && bad === 0, `vždy se zeptat: předotázek ${prompts}, bez předotázky ${bad}`);
E.setSetp(g, { askCorner: true });
m = E.createMatch(g, { home: g.clubId, away: opp }); m.status = 'live'; let cornerPrompt = 0; n = 0;
while (m.status !== 'finished' && n < 400) { n += 1; m = E.simulateMinute(m); if (m.spAsk) { if (m.spAsk.kind === 'corner' && m.spAsk.prompt) cornerPrompt += 1; m = E.decideSetPiece(m, {}); } if (m.status === 'halftime') m.status = 'live'; }
ok(cornerPrompt === 0, 'zaškrtnuté rohy jdou rovnou do rady bez předotázky');
// obrázek v taktice: místa se zapínají klikem, hráč na místě platí i pro volbu v zápase
{
  const gs = E.createGame('cze-005', 'T'); const pl = gs.players[gs.clubId].filter((p) => gs.lineup.includes(p.id) && p.pos !== 'BR');
  E.setSetp(gs, { corner: 'zadni' }); ok(E.spSpots(E.setpOfG(gs), 'corner').join() === 'zadni', 'starší výchozí rozehrání není vidět na obrázku');
  E.toggleSpot(gs, 'corner', 'predni'); ok(E.spSpots(E.setpOfG(gs), 'corner').sort().join() === 'predni,zadni', 'přidání místa zahodilo to původní');
  E.setSpotTarget(gs, 'corner', 'predni', pl[0].id); E.toggleSpot(gs, 'corner', 'zadni'); ok(E.spSpots(E.setpOfG(gs), 'corner').join() === 'predni', 'vypnutí místa');
  ['kolem', 'pres', 'nakratko', 'penalta'].forEach((k) => E.toggleSpot(gs, 'fk', k)); ok(E.spSpots(E.setpOfG(gs), 'fk').length === 4, 'čtyři místa přímáku');
  ['corner', 'fk'].forEach((kind) => (kind === 'fk' ? ['kolem', 'pod', 'nakratko', 'zadni'] : ['predni', 'hranice', 'kratce', 'penalta']).forEach((k) => ok(E.spotOf({ kind, ...E.spChoice(kind, k) }) === k, `místo ${kind} ${k} se nevrátí stejné`)));
  const os = gs.leagues[E.userLeague(gs)].clubs.find((c) => c !== gs.clubId); const m1 = E.createMatch(gs, { home: gs.clubId, away: os }); m1.status = 'live';
  const hit = (ch) => { let t = 0; let n2 = 0; for (let i = 0; i < 500; i++) { const c = JSON.parse(JSON.stringify(m1)); E.resolveSetPiece(c, 'home', { kind: 'corner', ...ch }); const e = c.events.find((x) => x.sp && ['goal', 'save', 'miss'].includes(x.kind)); if (e) { n2 += 1; if (e.p === pl[0].id) t += 1; } } return t / n2; };
  const a = hit(E.spChoice('corner', 'predni')); const b = hit(E.spChoice('corner', 'zadni')); ok(a > 0.55 && b < 0.45, `hráč na místě: přední ${a.toFixed(2)}, zadní ${b.toFixed(2)}`);
}
// rohy „Mix“: střídají se různé varianty
{
  const gm = E.createGame('cze-005', 'T'); E.setSetp(gm, { corner: 'mix' });
  const om = gm.leagues[E.userLeague(gm)].clubs.find((c) => c !== gm.clubId);
  const zones = new Set();
  const mm0 = E.createMatch(gm, { home: gm.clubId, away: om }); mm0.status = 'live';
  for (let i = 0; i < 60; i++) { const mm = JSON.parse(JSON.stringify(mm0)); E.resolveSetPiece(mm, 'home', { kind: 'corner' }); mm.events.filter((e) => e.sp === 'corner' && e.spz).forEach((e) => zones.add(e.spz)); }
  ok(zones.size >= 3, `mix rohů: ${[...zones].join(', ')}`);
}
// nastavení standardek soupeřů je platné u všech klubů (dřív záporný posun → pád panelu)
const badAi = Object.keys(E.CLUB_BY_ID).filter((id) => { const s = E.aiSetp(id); return !E.SP_DEF[s.def] || !E.SP_CORNER[s.corner] || ![2, 3, 4].includes(s.back) || ![0, 1, 2].includes(s.posts) || ![0, 1, 2].includes(s.up); });
ok(!badAi.length, `platné nastavení standardek všech klubů (špatně ${badAi.length})`);
console.log(err ? `${err} chyb` : 'OK – 0 chyb');
process.exit(err ? 1 : 0);
