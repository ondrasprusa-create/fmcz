// Trenér soupeře: čte naši hru z minulých zápasů i během zápasu a reaguje na skóre.
let rs = 7; Math.random = () => { rs = (rs + 0x6d2b79f5) >>> 0; let t = rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const E = await import('./engine.mjs');
let err = 0; const ok = (c, t) => { if (!c) { err++; console.log('CHYBA:', t); } };
const g = E.createGame('cze-005', 'T');
const opp = Object.keys(g.players).find((i) => g.clubs[i] && g.clubs[i].lg === g.clubs[g.clubId].lg && i !== g.clubId);
const f = { id: 't', home: g.clubId, away: opp };
const snap = () => E.tacSnap(g.formation, g.style, g.tac);
const read = () => E.readOf(E.coachRead(g), snap());
// znalost naší hry roste s opakováním a klesne po změně plánu
ok(read() === 0, 'nová hra: soupeři nás neznají');
for (let i = 0; i < 7; i++) E.noteTac(g, { t0: snap() });
ok(g.tacHist.length === 5 && read() > 0.99, `pět stejných zápasů: ${read()}`);
E.applyTacPlan(g, 'gegen'); ok(read() < 0.3, `po změně plánu neznají: ${read().toFixed(2)}`);
E.applyTacPlan(g, 'vyvazena');
// každý herní plán má protitah a text bez chyb
Object.values(E.TAC_PLANS).forEach((P) => { const C = E.counterTac(E.tacSnap('4-4-2', P.style, P.tac)); ok(Object.keys(C.tac).length && C.text && !/undefined/.test(C.text), `protitah na ${P.label}`); });
// trenéři výš jsou lepší
ok(E.coachQ(g, opp) > 0.8, 'trenér v 1. lize je dobrý');
// v zápase: známou hru přečte (událost), soupeř se stejnými silami pak dostane méně šancí
const play = (hist, each) => { g.tacHist = hist; const m = E.createMatch(g, f); while (m.status !== 'finished') { m.paused = false; m.spAsk = null; if (m.status === 'halftime') m.status = 'live'; m.instant = true; if (each) each(m); E.stepMinute(m); } return m; };
const same = Array(5).fill(snap());
const m1 = play(same); ok(m1.events.some((e) => /přečetl/.test(e.text)), 'událost o přečtení hry'); ok(!m1.events.some((e) => /undefined|NaN/.test(e.text)), 'texty bez chyb');
ok(m1.teams.home.t0 && Number.isFinite(m1.stats.home.xg), 'statistiky bez NaN');
// rozehraný zápas ze starší verze (bez kvality trenéra)
const m2 = play(same, (m) => { delete m.teams.away.coach; }); ok(Number.isFinite(m2.stats.home.xg) && m2.stats.home.shots > 0, 'starý zápas se dohraje');
// reakce na skóre: prohrává → útočí, vede o gól → brání
const until = (min, h, a) => { g.tacHist = []; const m = E.createMatch(g, f); m.instant = true; while (m.minute < min) { if (m.status === 'halftime') m.status = 'live'; m.score = { home: h, away: a }; m.spAsk = null; E.stepMinute(m); } return m.teams.away; };
ok(until(71, 1, 0).style === 'att', 'prohrává → útočí'); ok(until(85, 1, 0).style === 'vabank', 'konec a prohrává o gól → vabank');
ok(until(81, 0, 1).style === 'def', 'vede o gól → brání');
let eleven = 0; for (let i = 0; i < 40; i++) { const T = until(75, 1, 0); if (T.onPitch.length === 11 && new Set(T.onPitch.map((e) => e.id)).size === 11 && T.onPitch.filter((e) => e.slot === 'BR').length === 1) eleven++; } ok(eleven === 40, `po přestavbě je na hřišti 11 hráčů (${eleven}/40)`);
// měření: pořád stejná hra dostane méně šancí než nečekaná, rozdíl ale není drtivý
const xg = (hist) => { let s = 0; for (let i = 0; i < 1500; i++) { g.tacHist = hist; const m = E.createMatch(g, f, true); while (m.status !== 'finished') E.stepMinute(m); s += m.stats.home.xg; } return s / 1500; };
const a = xg(same); const b = xg([]); console.log('xG stejná hra / neznámá:', a.toFixed(2), b.toFixed(2)); ok(a < b && a > b * 0.82, 'účinek v rozumných mezích');
console.log(err ? `${err} chyb` : 'OK – 0 chyb'); process.exit(err ? 1 : 0);
