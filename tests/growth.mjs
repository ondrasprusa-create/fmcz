// Růst hráčů: za sezónu nesmí běžný mladý hráč vyskočit o +15 (měří vlastní kádr i mladé v lize).
// Spuštění: bash tests/build-engine.sh && node tests/growth.mjs
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
let errs = 0;
const fail = (m) => { errs++; console.log('CHYBA:', m); };
const playSeason = (g) => {
  let n = 0;
  while (!g.seasonOver && n < 400) {
    n++;
    if (E.euroDue(g)) { const f = E.euroFixture(g); const m = E.simulateToEnd(E.createMatch(g, { ...f, euro: true })); E.advanceEuro(g, m); continue; }
    if (g.round >= E.roundsOf(g)) { E.cupsTick(g); if (!E.dueExtra(g) && !g.seasonOver) E.endSeason(g); continue; }
    E.advanceRound(g, null);
  }
  return E.startNewSeason(g) || g;
};
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p / 100 * s.length))] : NaN; };
const TRAIN = process.argv[2] || 'mid';
for (const id of ['cze-001', 'cze-020']) {
  if (!E.CLUB_BY_ID[id]) continue;
  let g = E.createGame(id, 'Test');
  g.training = { ...(g.training || {}), focus: 'taktika', int: TRAIN };
  const ids = [g.clubId, g.reserveId].filter(Boolean);
  const before = {};
  ids.forEach((c) => (g.players[c] || []).forEach((p) => { before[p.id] = { ovr: p.ovr, age: p.age, pa: p.pa, name: p.name }; }));
  g = playSeason(g);
  const rows = { '≤19': [], '20–21': [], '22–24': [], '25+': [] };
  let top = [];
  ids.forEach((c) => (g.players[c] || []).forEach((p) => {
    const b = before[p.id]; if (!b) return;
    const d = p.ovr - b.ovr;
    const k = b.age <= 19 ? '≤19' : b.age <= 21 ? '20–21' : b.age <= 24 ? '22–24' : '25+';
    rows[k].push(d); top.push({ d, ...b, now: p.ovr });
  }));
  top.sort((a, b) => b.d - a.d);
  console.log(`${id} (${TRAIN}, úroveň ${E.CLUB_BY_ID[id].tier ?? ''}): ` + Object.entries(rows).map(([k, a]) => `${k}: n${a.length} medián ${pct(a, 50)} max ${Math.max(...a)}`).join(' | '));
  console.log('  nejvíc:', top.slice(0, 5).map((x) => `${x.name} ${x.age} let ${x.ovr}→${x.now} (PA ${x.pa})`).join(', '));
  if (top[0] && top[0].d > 10) fail(`${id}: ${top[0].name} vyrostl za sezónu o ${top[0].d}`);
}
// nejhorší případ: velký talent (18 let, 68, potenciál 92), trenér Práce s mládeží, vysoká intenzita, hraje vše
{
  let g = E.createGame('cze-020', 'Test');
  g.training = { ...(g.training || {}), int: 'high' };
  g.manager = { ...(g.manager || {}), spec: 'mladez' };
  const p = g.players[g.clubId][0]; p.age = 18; p.ovr = 68; p.pa = 92; p.pos = p.pos || 'ZÁL';
  const o = p.ovr;
  g = playSeason(g);
  const q = (g.players[g.clubId] || []).find((x) => x.id === p.id);
  console.log(`talent: ${o} → ${q ? q.ovr : '?'} (zápasy ${q ? q.apps : '?'})`);
  if (q && q.ovr - o > 11) fail(`talent vyrostl za sezónu o ${q.ovr - o}`);
}
console.log(`Hotovo, chyb: ${errs}`);
process.exit(errs ? 1 : 0);
