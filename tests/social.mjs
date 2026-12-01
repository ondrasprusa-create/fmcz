// Sociální síť: příspěvky po zápasech, nálada fanoušků, vliv na vstupné.
// Spuštění: ./tests/build-engine.sh && node tests/social.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0;
const fail = (m) => { errs++; console.log('CHYBA:', m); };
const g = E.createGame('hradec-kralove', 'Test');
E.ensureSocial(g);
if (!g.social || g.social.posts.length < 2) fail('chybí úvodní příspěvky');
const moods = [];
for (let i = 0; i < 24 && !g.seasonOver; i++) {
  if (E.euroDue(g)) { const f = E.euroFixture(g); const m = E.simulateToEnd(E.createMatch(g, { ...f, euro: true })); E.advanceEuro(g, m); continue; }
  const f = (g.fixtures[g.round] || []).find((x) => x.home === g.clubId || x.away === g.clubId);
  E.advanceRound(g, f ? E.simulateToEnd(E.createMatch(g, f)) : null);
  moods.push(Math.round(g.social.mood));
}
const S = g.social;
console.log('nálada po kolech:', moods.join(' '));
console.log('příspěvků:', S.posts.length, '| druhy:', [...new Set(S.posts.map((p) => p.kind))].join(', '));
console.log('trendy:', Object.entries(S.tags).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([t, n]) => `${t} ${n}`).join(', '));
S.posts.slice(0, 6).forEach((p) => console.log(`  [${p.kind}] ${p.a}: ${p.t}`));
if (S.posts.length < 20) fail('po 12+ kolech málo příspěvků');
if (new Set(moods).size < 3) fail('nálada fanoušků se nemění');
if (S.posts.some((p) => /undefined|NaN|null/.test(p.t + p.a))) fail('v textu příspěvku je undefined/NaN');
S.mood = 90; const hi = E.fanK(g); S.mood = 20; const lo = E.fanK(g);
if (!(hi > 1.05 && lo < 0.95)) fail(`vliv na vstupné nefunguje (${hi}, ${lo})`);
console.log(errs ? `\n${errs} chyb` : '\nOK – 0 chyb');
process.exit(errs ? 1 : 0);
