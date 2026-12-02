// Týmové statistiky soutěže a pořadí (Soutěže → Statistiky). Spuštění: bash tests/build-engine.sh && node tests/teamstats.mjs
import * as E from './engine.mjs';
let err = 0;
const ok = (c, msg) => { if (!c) { err += 1; console.log('CHYBA:', msg); } };
const g = E.createGame('cze-005', 'T');
for (let i = 0; i < 8; i++) E.advanceRound(g, null);
const lg = E.userLeague(g);
ok(g.fixtures[0].some((f) => f.st), 'zápasy naší soutěže mají uložené statistiky');
const R = E.leagueStatRanks(g, lg);
const me = R.T[g.clubId];
ok(me && me.mp === 8, `odehrané zápasy ${me && me.mp}`);
const tbl = E.computeTable(g, lg);
ok(R.ids.every((id) => R.T[id].gf === tbl.find((r) => r.id === id).gf), 'góly sedí s tabulkou');
const D = (k) => E.TSTAT_DEFS.find((d) => d.k === k);
const avgPoss = R.ids.reduce((s, id) => s + D('poss').v(R.T[id]), 0) / R.ids.length;
ok(Math.abs(avgPoss - 50) < 1.5, `průměrné držení ${avgPoss.toFixed(1)} %`);
const pp = R.ids.map((id) => D('passPct').v(R.T[id]));
ok(Math.min(...pp) > 55 && Math.max(...pp) < 93, `úspěšnost přihrávek ${Math.min(...pp).toFixed(0)}–${Math.max(...pp).toFixed(0)} %`);
ok(E.TSTAT_DEFS.every((d) => R.out[d.k].length === R.ids.length && R.out[d.k].every((x) => Number.isFinite(x.v))), 'všechny statistiky mají hodnoty a pořadí');
const myRanks = E.TSTAT_DEFS.map((d) => [d.l, R.out[d.k].find((x) => x.id === g.clubId).rank]);
console.log('Liberec:', myRanks.slice(0, 8).map(([l, r]) => `${l} ${r}.`).join(', '));
// jiná liga (dopočtená)
const other = Object.keys(g.leagues).find((l) => E.LEAGUE_BY_ID[l].country === 'ENG' && E.LEAGUE_BY_ID[l].tier === 1);
const t0 = Date.now(); const R2 = E.leagueStatRanks(g, other);
ok(R2.ids.length >= 10 && R2.ids.every((id) => R2.T[id].mp > 0), `cizí liga má statistiky (${Date.now() - t0} ms)`);
const R3 = E.leagueStatRanks(g, other);
ok(JSON.stringify(R3.out.passPct.map((x) => x.id)) === JSON.stringify(R2.out.passPct.map((x) => x.id)), 'stejný výsledek při opakování');
console.log(err ? `${err} chyb` : 'OK – 0 chyb');
process.exit(err ? 1 : 0);
