// Specializace trenéra, nové pokyny a výpomoc z A-týmu pro B-tým. Spuštění: bash tests/build-engine.sh && node tests/bteam.mjs
import * as E from './engine.mjs';
let err = 0;
const ok = (c, msg) => { if (!c) { err += 1; console.log('CHYBA:', msg); } };

// specializace
ok(Object.keys(E.MGR_SPECS).length >= 8, `specializací: ${Object.keys(E.MGR_SPECS).length}`);
const gd = E.createGame('cze-001', 'T', 'CZE', 'obrana');
ok(gd.manager.spec === 'obrana' && E.trainPrep(gd).def > 1.015, 'defenzivní specialista posílí obranu');
const gs = E.createGame('cze-001', 'T', 'CZE', 'standardy');
ok(E.trainPrep(gs).sp >= 1.15, 'specialista na standardky');

const g = E.createGame('cze-001', 'T');

// nové pokyny: tvrdé souboje = víc faulů
const lid = E.userLeague(g); const opp = g.leagues[lid].clubs.find((c) => c !== g.clubId);
const fouls = (tackle) => { g.tac = { ...g.tac, tackle }; let f = 0; for (let i = 0; i < 120; i++) { const m = E.simulateToEnd(E.createMatch(g, { home: g.clubId, away: opp }, true)); f += m.stats.home.fouls; } return f / 120; };
const fm = fouls('mirne'); const ft = fouls('tvrde');
ok(ft > fm * 1.2, `tvrdé souboje víc faulů (${fm.toFixed(1)} → ${ft.toFixed(1)})`);
g.tac = { ...g.tac, tackle: 'normal', through: 'kridla', ls: 'hodne', trap: true, waste: true };
for (let i = 0; i < 30; i++) E.simulateToEnd(E.createMatch(g, { home: g.clubId, away: opp }, true));

// B-tým: výpomoc z A-týmu
const bId = Object.keys(E.RESERVE_PARENT).find((id) => E.CLUB_BY_ID[id] && E.CLUB_BY_ID[E.RESERVE_PARENT[id]] && E.LEAGUE_BY_ID[E.CLUB_BY_ID[id].lg || ''] !== null);
let b = null;
for (const id of Object.keys(E.RESERVE_PARENT)) { try { const t = E.createGame(id, 'T'); if (t.clubs[E.RESERVE_PARENT[id]] && t.clubId === id) { b = t; break; } } catch (e) { /* další */ } }
ok(!!b, `hra za B-tým (${bId})`);
if (b) {
  const parent = E.RESERVE_PARENT[b.clubId];
  ok(E.loadParentSquad(b).ok && b.players[parent].length > 16, 'kádr A-týmu načten');
  // posunout datum na týden před zápasem
  let ev = E.nextEventInfo(b); let n = 0;
  while (ev && ev.date && n < 60 && Math.round((new Date(ev.date) - new Date(b.date)) / 864e5) > 5) { E.advanceDays(b, ev.date.slice(0, 8) + String(+ev.date.slice(8) - 5).padStart(2, '0')); ev = E.nextEventInfo(b); n += 1; b.inbox.forEach((m) => { m.read = true; }); }
  const I = E.aHelpInfo(b);
  ok(!I.reason, `lze žádat (${I.reason || 'ok'}, ${I.days} dní)`);
  b.aHelp = { rel: 100, asked: {}, key: null };
  const cands = [...b.players[parent]].filter(E.isAvailable).sort((x, y) => x.ovr - y.ovr);
  let got = 0;
  for (const p of cands) { if (got >= 3) break; const r = E.requestAPlayer(b, p.id); if (r.ok) got += 1; }
  ok(got >= 1, `získáno hráčů z A-týmu: ${got}`);
  const lent = b.players[b.clubId].filter((p) => p.aLoan);
  ok(lent.length === got && lent.every((p) => !b.players[parent].some((x) => x.id === p.id)), 'hráči jsou jen v B-týmu');
  const more = cands.find((p) => !p.aLoan && b.players[parent].some((x) => x.id === p.id));
  if (got >= 3 && more) ok(E.requestAPlayer(b, more.id).error, 'víc než 3 nejde');
  const top = [...b.players[parent]].sort((x, y) => y.ovr - x.ovr)[0];
  E.requestAPlayer(b, top.id); ok(E.requestAPlayer(b, top.id).error, 'o stejného hráče nejde žádat dvakrát');
  E.aHelpReturn(b, b.date, true);
  ok(!b.players[b.clubId].some((p) => p.aLoan) && lent.every((p) => b.players[parent].some((x) => x.id === p.id)), 'hráči se vrátili do A-týmu');
  ok(b.lineup.length === 11, 'sestava B-týmu je po návratu doplněná');
}
console.log(err ? `${err} chyb` : 'OK – 0 chyb');
process.exit(err ? 1 : 0);
