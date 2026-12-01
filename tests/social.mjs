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
// příspěvky klubu a odpovědi
S.lastClub = null; S.mood = 40;
const r1 = E.clubPost(g, 'calm'); console.log('klub:', r1.ok || r1.error);
if (!r1.ok) fail('příspěvek klubu nešel poslat');
const r2 = E.clubPost(g, 'thanks'); if (!r2.error) fail('chybí odstup mezi příspěvky klubu');
const neg = S.posts.find((p) => p.kind === 'fan' && p.d < 0 && !p.replied) || (S.posts.unshift({ id: 'x', kind: 'fan', d: -1, a: 'Test', t: 'kritika', likes: 1, rp: 0, cm: 0, tags: [] }), S.posts[0]);
const m0 = S.mood; const r3 = E.replyPost(g, neg.id, 'klid'); if (!r3.ok || S.mood <= m0 - 0.5) fail('klidná odpověď nezvedla náladu');
if (!E.replyPost(g, neg.id, 'klid').error) fail('na příspěvek šlo odpovědět dvakrát');
console.log('sledující:', S.followers);
if (!(S.followers > 0)) fail('chybí počet sledujících');
console.log(errs ? `\n${errs} chyb` : '\nOK – 0 chyb');
process.exit(errs ? 1 : 0);
