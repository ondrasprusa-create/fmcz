// Oslava s trofejí po rozhodujícím zápase: druh oslavy a trofej podle soutěže.
// Spuštění: bash tests/build-engine.sh && node tests/trophy.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0; const fail = (m) => { errs++; console.log('CHYBA:', m); };
const g = E.createGame('cze-001', 'T');
const mk = (o) => ({ status: 'finished', userSide: 'home', score: { home: 2, away: 1 }, euro: true, fixtureId: 'x', ...o });
const eq = (name, got, want) => { const ok = want === null ? got === null : got && Object.entries(want).every(([k, v]) => got[k] === v); console.log(name, ok ? 'OK' : 'CHYBA', got ? `${got.kind} ${got.trophy} fx${got.fx} ${got.head}` : 'nic'); if (!ok) fail(name); };
eq('finále národního poháru', E.partyOf(g, mk({ xkind: 'mol', fixtureId: `x-${g.season}-mol-mol-${g.season}-F` })), { kind: 'pohar', trophy: 'pohar', fx: 2 });
eq('semifinále poháru', E.partyOf(g, mk({ xkind: 'mol', fixtureId: `x-${g.season}-mol-mol-${g.season}-SF` })), null);
eq('prohrané finále', E.partyOf(g, mk({ xkind: 'mol', fixtureId: 'x-mol-F', score: { home: 0, away: 1 } })), null);
eq('finále na penalty', E.partyOf(g, mk({ xkind: 'mol', fixtureId: 'x-mol-F', score: { home: 1, away: 1 }, so: { home: 4, away: 3, w: 'home' } })), { kind: 'pohar' });
eq('penalty prohrané', E.partyOf(g, mk({ xkind: 'mol', fixtureId: 'x-mol-F', score: { home: 1, away: 1 }, so: { home: 3, away: 4, w: 'away' } })), null);
g.cups = { user: { comp: 'LM', queue: [] } };
eq('finále Poháru mistrů', E.partyOf(g, mk({ xkind: 'cup', fixtureId: 'x-2026-cup-f0' })), { kind: 'euro', trophy: 'lm', fx: 3 });
g.cups.user.comp = 'KL';
eq('finále Poháru konference', E.partyOf(g, mk({ xkind: 'cup', fixtureId: 'x-2026-cup-f0' })), { kind: 'euro', trophy: 'kl' });
eq('osmifinále Evropy', E.partyOf(g, mk({ xkind: 'cup', fixtureId: 'x-2026-cup-r160' })), null);
eq('finále turnaje', E.partyOf(g, mk({ xkind: 'pre', fixtureId: 'x-2026-pre-abc-f', euroLabel: 'Letní pohár Liberec, finále' })), { kind: 'turnaj', trophy: 'turnaj', fx: 0, sub: 'Letní pohár Liberec' });
eq('hostující vítěz', E.partyOf(g, mk({ userSide: 'away', score: { home: 0, away: 3 }, xkind: 'mol', fixtureId: 'x-mol-F' })), { kind: 'pohar' });
eq('ligový zápas uprostřed sezóny', E.partyOf(g, mk({ euro: false })), null);
console.log(errs ? `Hotovo, chyb: ${errs}` : 'Hotovo, 0 chyb');
process.exit(errs ? 1 : 0);
