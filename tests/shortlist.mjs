// Složka Zájem. Spuštění: bash tests/build-engine.sh && node tests/shortlist.mjs
import * as E from './engine.mjs';
let err = 0;
const ok = (c, msg) => { if (!c) { err += 1; console.log('CHYBA:', msg); } };
const g = E.createGame('cze-005', 'T');
const other = Object.keys(g.players).find((id) => id !== g.clubId && id !== g.reserveId && g.clubs[id]);
const p = g.players[other][3];
ok(E.toggleShortlist(g, p.id, other).ok && E.shortlistOf(g).length === 1, 'přidání do Zájmu');
ok(E.locatePlayer(g, p.id, other).cid === other, 'hráč se najde v klubu');
ok(E.toggleShortlist(g, g.players[g.clubId][0].id, g.clubId).error, 'vlastní hráč nejde přidat');
// hráč z nenačteného klubu (stínová databáze)
const lg = Object.keys(g.leagues).find((l) => E.LEAGUE_BY_ID[l].country === 'ENG' && E.LEAGUE_BY_ID[l].tier === 1);
const ec = g.leagues[lg].clubs[2]; E.shadowReady(g); const sp = E.shadowSquad(g, ec)[5];
ok(E.toggleShortlist(g, sp.id, ec).ok && E.locatePlayer(g, sp.id, ec).p.id === sp.id, 'hráč ze zahraniční ligy');
// přestup: hráč se najde i v novém klubu
const to = Object.keys(g.players).find((id) => id !== other && id !== g.clubId && id !== g.reserveId && g.clubs[id]);
g.players[other] = g.players[other].filter((x) => x.id !== p.id); g.players[to].push(p);
ok(E.locatePlayer(g, p.id, other).cid === to, 'po přestupu se najde v novém klubu');
ok(E.toggleShortlist(g, p.id, to).ok && E.shortlistOf(g).length === 1, 'odebrání ze Zájmu');
console.log(err ? `${err} chyb` : 'OK – 0 chyb');
process.exit(err ? 1 : 0);
