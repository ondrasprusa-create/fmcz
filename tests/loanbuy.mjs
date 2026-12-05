// Hostování s klauzulí na přestup (opce a povinný přestup). Spuštění: bash tests/build-engine.sh && node tests/loanbuy.mjs
import * as E from './engine.mjs';
let err = 0;
const ok = (c, msg) => { if (!c) { err += 1; console.log('CHYBA:', msg); } };
const setup = () => {
  const g = E.createGame('cze-005', 'T');
  g.balance = 1e9; g.budget.transfer = 1e9; g.budget.wage = 1e9;
  g.players[g.clubId] = [...g.players[g.clubId]].sort((a, b) => b.ovr - a.ovr).slice(0, 24);
  g.lineup = g.lineup.map((id) => (g.players[g.clubId].some((p) => p.id === id) ? id : null)); g.bench = g.bench.filter((id) => g.players[g.clubId].some((p) => p.id === id));
  return g;
};
const g = setup();
const others = Object.keys(g.players).filter((id) => id !== g.clubId && id !== g.reserveId && g.clubs[id] && !E.RESERVE_PARENT[id]);
// ochota: dobrá cena pomůže, nízká uškodí
const p0 = g.players[others[0]][20];
ok(E.loanBuyK(p0, { type: 'obl', price: E.loanBuyBase(p0) * 1.2 }) > 1.3, 'povinný přestup za dobrou cenu zvýší ochotu');
ok(E.loanBuyK(p0, { type: 'opt', price: E.loanBuyBase(p0) * 0.5 }) < 0.2, 'opce za polovinu hodnoty ochotu sníží');
// žádosti: jedna s opcí, jedna s povinným přestupem
const got = {};
for (const cid of others) {
  for (const p of [...g.players[cid]].sort((a, b) => b.ovr - a.ovr).slice(16)) {
    const type = !got.opt ? 'opt' : !got.obl ? 'obl' : null;
    if (!type) break;
    const r = E.requestLoan(g, p.id, 1, { type, price: E.loanBuyBase(p) * 1.3 });
    if (r.ok) got[type] = p.id;
  }
  if (got.opt && got.obl) break;
}
ok(got.opt && got.obl, 'přišel hráč s opcí i s povinným přestupem');
const sq = () => g.players[g.clubId];
const po = sq().find((p) => p.id === got.opt); const pb = sq().find((p) => p.id === got.obl);
ok(po.loan.buy.type === 'opt' && pb.loan.buy.type === 'obl', 'klauzule uložená u hráče');
// opce: uplatnit kdykoli
const bal = g.balance; const price = po.loan.buy.price; const full = po.loan.w;
ok(E.exerciseLoanBuy(g, po.id).ok, 'opce uplatněná');
ok(!po.loan && po.wage === full && g.balance === bal - price && po.ce > 0, 'po opci: bez hostování, plný plat, zaplaceno, smlouva');
ok(E.exerciseLoanBuy(g, po.id).error, 'podruhé to nejde');
// povinný přestup proběhne sám při návratu z hostování
E.returnLoans(g);
ok(sq().some((p) => p.id === pb.id && !p.loan), 'povinný přestup: hráč zůstal u nás natrvalo');
// opce bez uplatnění: hráč se vrátí
const h = setup();
const oh = Object.keys(h.players).filter((id) => id !== h.clubId && id !== h.reserveId && h.clubs[id] && !E.RESERVE_PARENT[id]);
let pid = null;
for (const cid of oh) { for (const p of [...h.players[cid]].sort((a, b) => b.ovr - a.ovr).slice(16)) { if (E.requestLoan(h, p.id, 1, { type: 'opt', price: E.loanBuyBase(p) * 1.4 }).ok) { pid = p.id; break; } } if (pid) break; }
ok(pid, 'hostování s opcí');
E.endSeason(h);
const msg = h.inbox.find((m) => m.loanBuy && m.loanBuy.pid === pid);
ok(msg && msg.loanBuy.status === 'pending', 'na konci sezóny přišla zpráva s opcí');
ok(E.respondLoanBuy(h, msg.id, false).ok, 'opci odmítnout');
E.returnLoans(h);
ok(!h.players[h.clubId].some((p) => p.id === pid), 'bez opce se hráč vrátil');
// naši hráči jinde: nabídka s povinným přestupem a návrat s penězi
const k = setup();
const pl = [...k.players[k.clubId]].sort((a, b) => a.ovr - b.ovr)[3];
E.toggleLoanListed(k, pl.id);
let off = null;
for (let i = 0; i < 200 && !off; i++) { const id = E.loanOutOfferTick(k, true); const m = id && k.inbox.find((x) => x.id === id); if (m && m.loanOutOffer.buy && m.loanOutOffer.buy.type === 'obl') off = m; else if (m) m.loanOutOffer.status = 'declined'; }
ok(off, 'přišla nabídka hostování s povinným přestupem');
if (off) {
  ok(E.respondLoanOutOffer(k, off.id, true).ok, 'hráč odešel na hostování');
  const b0 = k.balance;
  E.returnLoansOut(k);
  ok(k.players[off.loanOutOffer.cid].some((p) => p.id === pl.id && !p.loan) && k.balance === b0 + off.loanOutOffer.buy.price, 'po sezóně přestoupil a peníze přišly');
}
console.log(err ? `${err} chyb` : 'OK – 0 chyb');
process.exit(err ? 1 : 0);
