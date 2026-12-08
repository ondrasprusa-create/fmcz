// Brankář do vápna při standardce, když prohráváme: může dát gól, soupeř může skórovat do prázdné branky,
// obránce útočníka může dostihnout a soupeř může střílet z vlastní půlky.
// Spuštění: bash tests/build-engine.sh && node tests/gkup.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const fail = (m) => { errs++; console.log('CHYBA:', m); };
const g = E.createGame('cze-001', 'T');
const fx = g.schedule ? null : null;
const opp = Object.keys(g.players).find((id) => id !== g.clubId && id !== g.reserveId && g.players[id].length >= 16);
const mk = () => {
  const m = E.createMatch(g, { home: g.clubId, away: opp });
  m.minute = 88; m.score = { home: 0, away: 1 };
  return m;
};
const cnt = { gkGoal: 0, empty: 0, pulkaG: 0, pulkaM: 0, caught: 0, counter: 0, gkUpEv: 0 };
const N = 1500;
for (let i = 0; i < N; i++) {
  const m = mk();
  const before = m.events.length;
  E.resolveSetPiece(m, 'home', { kind: 'corner', gkUp: true });
  const ev = m.events.slice(before);
  if (ev.some((e) => e.gkUp)) cnt.gkUpEv++;
  ev.forEach((e) => {
    if (e.kind === 'goal' && e.side === 'home' && /BRANKÁŘE/.test(e.text)) cnt.gkGoal++;
    if (e.kind === 'goal' && e.side === 'away' && e.how === 'prazdna') cnt.empty++;
    if (e.kind === 'goal' && e.side === 'away' && e.how === 'pulka') cnt.pulkaG++;
    if (e.kind === 'miss' && e.side === 'away' && e.how === 'pulka') cnt.pulkaM++;
    if (e.kind === 'play' && e.side === 'home' && /dostihl/.test(e.text)) cnt.caught++;
    if (e.kind === 'counter' && /prázdnou/.test(e.text)) cnt.counter++;
  });
}
console.log(cnt);
if (cnt.gkUpEv < N * 0.5) fail('standardky s brankářem ve vápně se neoznačily');
for (const k of ['gkGoal', 'empty', 'pulkaG', 'pulkaM', 'caught']) if (!cnt[k]) fail(`chybí výsledek ${k}`);
if (cnt.counter < N * 0.15 || cnt.counter > N * 0.6) fail(`podíl protiútoků na prázdnou branku ${cnt.counter / N}`);
// bez prohry se brankář nehne
let leak = 0;
for (let i = 0; i < 300; i++) { const m = mk(); m.score = { home: 1, away: 1 }; const b = m.events.length; E.resolveSetPiece(m, 'home', { kind: 'corner', gkUp: true }); if (m.events.slice(b).some((e) => e.gkUp || /prázdnou/.test(e.text || ''))) leak++; }
if (leak) fail(`brankář šel do vápna i za nerozhodného stavu (${leak}×)`);
const ex = (re) => { for (let i = 0; i < 4000; i++) { const m = mk(); const b = m.events.length; E.resolveSetPiece(m, 'home', { kind: 'corner', gkUp: true }); const e = m.events.slice(b).find((x) => re.test(x.text || '')); if (e) return e.text; } return '–'; };
console.log('\n' + ex(/BRANKÁŘE/) + '\n' + ex(/PRÁZDNÉ/) + '\n' + ex(/VLASTNÍ PŮLKY/) + '\n' + ex(/dostihl/));
console.log(errs ? `\n${errs} chyb` : '\nOK – 0 chyb');
process.exit(errs ? 1 : 0);
