// Statistiky hráčů ve všech ligách (dopočtené z výsledků) a v načtených klubech. Spuštění: bash tests/build-engine.sh && node tests/allstats.mjs
import * as E from './engine.mjs';
let err = 0;
const ok = (c, msg) => { if (!c) { err += 1; console.log('CHYBA:', msg); } };
const g = E.createGame('cze-005', 'T');
for (let i = 0; i < 10; i++) E.advanceRound(g, null);
const lgs = Object.keys(g.leagues).filter((lg) => !E.isTracked(g, lg));
const cz4 = lgs.find((lg) => E.LEAGUE_BY_ID[lg].country === 'CZE' && E.LEAGUE_BY_ID[lg].tier === 4);
const eng = lgs.find((lg) => E.LEAGUE_BY_ID[lg].country === 'ENG' && E.LEAGUE_BY_ID[lg].tier === 1) || lgs.find((lg) => E.LEAGUE_BY_ID[lg].country !== 'CZE');
let t0 = Date.now();
const s1 = E.topScorers(g, 10, cz4);
console.log(`divize ${E.LEAGUE_BY_ID[cz4].full}: ${Date.now() - t0} ms`, s1.slice(0, 3).map((p) => `${p.name} ${p.goals} g, ${p.assists} a, ${p.apps} z`).join(' | '));
ok(s1.length >= 5 && s1[0].goals >= 3, 'střelci v divizi');
const tbl = E.computeTable(g, cz4); const goalsTbl = tbl.reduce((s, r) => s + r.gf, 0);
const goalsPl = Object.values(g.leagues[cz4].clubs).reduce((s, cid) => s, 0);
const s2 = E.topScorers(g, 10, eng);
ok(s2.length >= 5, `střelci v zahraniční lize ${E.LEAGUE_BY_ID[eng].full}`);
// stejné výsledky při novém výpočtu (deterministické)
const again = E.topScorers(g, 3, cz4).map((p) => `${p.id}:${p.goals}`).join(',');
ok(again === s1.slice(0, 3).map((p) => `${p.id}:${p.goals}`).join(','), 'opakovaný výpočet dá stejné statistiky');
// všechny ligy najednou – čas
t0 = Date.now(); E.shadowStatsAll(g); const tAll = Date.now() - t0;
console.log(`všechny ligy (${Object.keys(g.leagues).length}) za ${tAll} ms`);
ok(tAll < 15000, 'výpočet všech lig v rozumném čase');
// součet gólů hráčů = góly v tabulce (pro kluby se stínovou soupiskou)
const clubs = g.leagues[cz4].clubs.filter((cid) => !g.players[cid]);
const sumPl = clubs.reduce((s, cid) => s + E.shadowSquad(g, cid).reduce((t, p) => t + (p.goals || 0), 0), 0);
const sumT = tbl.filter((r) => clubs.includes(r.id)).reduce((s, r) => s + r.gf, 0);
ok(sumPl === sumT, `góly hráčů ${sumPl} = góly klubů v tabulce ${sumT}`);
// další kolo: statistiky přibydou
const before = E.shadowSquad(g, clubs[0]).reduce((t, p) => t + (p.apps || 0), 0);
E.advanceRound(g, null); E.shadowStatsLeague(g, cz4);
const after = E.shadowSquad(g, clubs[0]).reduce((t, p) => t + (p.apps || 0), 0);
ok(after > before, `po dalším kole přibyly zápasy (${before} → ${after})`);
// načtený B-tým (nesledovaná liga) má skutečné statistiky
const bs = Object.keys(g.players).filter((id) => g.clubs[id] && !E.isTracked(g, g.clubs[id].lg) && id !== g.reserveId);
ok(bs.length && bs.some((id) => g.players[id].some((p) => p.goals > 0)), `načtené kluby mimo sledované soutěže mají góly (${bs.length} klubů)`);
console.log(err ? `${err} chyb` : 'OK – 0 chyb');
process.exit(err ? 1 : 0);
