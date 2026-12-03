// MOL Cup: losování, průběh kol, zápasy uživatele, vítěz -> Evropská liga.
// Spuštění: ./tests/build-engine.sh && node tests/mol.mjs [klub] [sezóny]
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const E = await import('./engine.mjs');
const clubId = process.argv[2] || 'cze-001';
const seasons = +(process.argv[3] || 2);
let errs = 0;
const fail = (m) => { errs++; console.log('CHYBA:', m); };
const g = E.createGame(clubId, 'Test');
const name = (id) => (E.CLUB_BY_ID[id] ? E.CLUB_BY_ID[id].name : id);
for (let s = 0; s < seasons; s++) {
  const M = g.mol;
  if (!M) { console.log('bez MOL Cupu'); break; }
  console.log(`\nSezóna ${s + 1}: ${M.count} klubů, vstup ${M.entry.map((e) => e.length).join('/')}, cíle ${M.targets.join('/')}, my: ${M.user.in ? 've hře' : 'ne'}`);
  let n = 0;
  while (!g.seasonOver && n < 400) {
    n++;
    if (E.euroDue(g)) {
      const q = E.dueExtra(g);
      const f = E.euroFixture(g); const m = E.simulateToEnd(E.createMatch(g, { ...f, euro: true }));
      if (q.src === 'mol') console.log(`  ${q.label} (po ${q.after}. kole): ${name(m.homeId)} – ${name(m.awayId)} ${m.score.home}:${m.score.away}`);
      E.advanceEuro(g, m); continue;
    }
    if (g.round >= E.roundsOf(g)) { E.cupsTick(g); if (!E.dueExtra(g) && !g.seasonOver) E.endSeason(g); continue; }
    E.advanceRound(g, null);
  }
  if (!g.seasonOver) fail('sezóna neskončila');
  M.rounds.forEach((r) => {
    if (!r.done) fail(`kolo ${r.id} nedohráno`);
    const ids = [...r.byes, ...(r.ties || []).flatMap((t) => [t.h, t.a])];
    if (new Set(ids).size !== ids.length) fail(`kolo ${r.id}: klub dvakrát`);
    const up = (r.ties || []).filter((t) => t.w && E.CLUB_BY_ID[t.w] && t.w !== t.h && t.w !== t.a).length;
    if (up) fail(`kolo ${r.id}: vítěz mimo zápas`);
    const surprise = (r.ties || []).filter((t) => g.clubs[t.w] && g.clubs[t.h] && E.LEAGUE_BY_ID[g.clubs[t.w].lg].tier > E.LEAGUE_BY_ID[g.clubs[t.w === t.h ? t.a : t.h].lg].tier).length;
    console.log(`  ${r.label.padEnd(12)} po ${String(r.after).padStart(2)}. kole: ${String((r.ties || []).length).padStart(3)} zápasů, ${String(r.byes.length).padStart(3)} volný los, překvapení ${surprise}`);
  });
  const F = M.rounds[7].ties[0];
  console.log(`  Finále: ${name(F.h)} – ${name(F.a)} ${F.hg}:${F.ag}${F.pen ? ' pen.' : ''} → vítěz ${name(M.winner)}; náš výsledek: ${M.user.result || '-'}; vyděláno ${M.user.earned}`);
  E.startNewSeason(g);
  const ent = g.cups && g.cups.entrants && g.cups.entrants[M.winner];
  const L = g.clubs[M.winner] && E.LEAGUE_BY_ID[g.clubs[M.winner].lg];
  console.log(`  Vítěz v další sezóně v Evropě: ${ent ? ent.start : 'ne'} (${L ? L.short : '?'})`);
  if (!ent && L && L.tier <= 2) fail('vítěz poháru nedostal evropský pohár');
}
// penaltový rozstřel: platná pravidla, o postupu rozhodne přesně to, co hráč viděl
{
  const h = E.createGame('cze-005', 'T'); const opp = Object.keys(h.players).find((c) => c !== h.clubId && c !== h.reserveId && h.clubs[c]); const m = E.createMatch(h, { id: 'p', home: h.clubId, away: opp }, true); let wins = 0; let goals = 0; let shots = 0;
  for (let i = 0; i < 600; i++) {
    const so = E.shootout(m); const n = { home: 0, away: 0 }; so.kicks.forEach((k) => { n[k.s]++; shots++; if (k.ok) goals++; }); if (so.w === 'home') wins++;
    if (so.home === so.away || so[so.w] < so[so.w === 'home' ? 'away' : 'home'] || Math.abs(n.home - n.away) > 1 || (Math.max(n.home, n.away) > 5 && n.home !== n.away)) { fail(`rozstřel ${so.home}:${so.away} po ${n.home}/${n.away} kopech`); break; }
  }
  console.log(`rozstřel: proměněno ${Math.round((100 * goals) / shots)} %, vyhráli jsme ${Math.round(wins / 6)} %`); if (goals / shots < 0.62 || goals / shots > 0.88) fail('nereálná úspěšnost penalt');
  // hráčovy volby: náhodné klikání je férové, kopání pořád na jednu stranu se nevyplatí, čtení kopů soupeře pomáhá, nikdo nekope dvakrát před ostatními
  const oth = m.userSide === 'home' ? 'away' : 'home'; const r3 = () => Math.floor(Math.random() * 3);
  const play = (pick) => { let w = 0; let g = 0; let k = 0; for (let i = 0; i < 4000; i++) { let so = E.soStart(); while (!so.w) so = E.soKick(m, so, pick(so)); if (so.w === m.userSide) w++; so.kicks.forEach((x) => { if (x.s === m.userSide) { k++; if (x.ok) g++; } }); } return { w: Math.round(w / 40), g: Math.round((100 * g) / k) }; };
  const ours = (so) => E.soNext(so) === m.userSide;
  const R = { hra: play(() => ({})), nahoda: play((so) => (ours(so) ? { dir: r3() } : { dive: r3() })), porad: play((so) => (ours(so) ? { dir: 0 } : {})), stred: play((so) => (ours(so) ? { dir: 1 } : { dive: 1 })), cteni: play((so) => (ours(so) ? {} : { dive: E.soFav(E.soTakers(m, so, oth)[0]) ?? 0 })) };
  console.log('rozstřel podle voleb (výhry %, naše proměněné %):', Object.entries(R).map(([k, v]) => `${k} ${v.w}/${v.g}`).join(', '));
  if (Math.abs(R.nahoda.w - R.hra.w) > 7) fail('náhodné klikání má jinou šanci než hra sama');
  if (R.porad.g > R.hra.g) fail('kopat pořád na jednu stranu se vyplácí');
  if (R.cteni.w <= R.hra.w || R.cteni.w > R.hra.w + 18) fail('čtení kopů soupeře nepomáhá, nebo moc');
  if (R.stred.w > R.hra.w + 7) fail('střed je vždycky nejlepší volba');
  { let so = E.soStart(); for (let i = 0; i < 40 && !so.w; i++) { const L = E.soTakers(m, so, E.soNext(so)); so = E.soKick(m, so, { taker: L[L.length - 1].id }); } ['home', 'away'].forEach((s) => { const ids = so.kicks.filter((k) => k.s === s).map((k) => k.id).slice(0, 11); if (new Set(ids).size !== ids.length) fail('stejný hráč kopal dvakrát'); }); }
  { let so = E.soKick(m, E.soStart(), {}); const f = E.shootout({ ...m, so }); if (!f.w || f.kicks[0] !== so.kicks[0]) fail('rozehraný rozstřel se nedohrál od stejného místa'); }
  for (const w of ['home', 'away']) {
    let g2 = null; let q = null; for (let t = 0; t < 12 && !(q && q.src === 'mol'); t++) { g2 = E.createGame('cze-005', 'T'); let k = 0; while (k++ < 80 && !((q = E.dueExtra(g2)) && q.src === 'mol') && !g2.seasonOver) { if (q) E.advanceEuro(g2, E.simulateToEnd(E.createMatch(g2, { ...E.euroFixture(g2), euro: true }))); else E.advanceRound(g2, null); } }
    if (!q || q.src !== 'mol') { fail('nenašel se pohárový zápas'); break; }
    const c = E.simulateToEnd(E.createMatch(g2, { ...E.euroFixture(g2), euro: true })); c.score = { home: 1, away: 1 }; if (!E.needsShootout(g2, c)) fail('remíza v poháru nevyvolá penalty'); c.so = { ...E.shootout(c), home: w === 'home' ? 4 : 2, away: w === 'home' ? 2 : 4, w };
    E.advanceEuro(g2, c); if (g2.mol.user.alive !== (c.userSide === w) && g2.mol.user.result !== 'VÍTĚZ') fail('o postupu nerozhodl zobrazený rozstřel'); c.score = { home: 2, away: 1 }; if (E.needsShootout(g2, c) && c.score.home !== c.score.away) fail('penalty i bez remízy');
  }
}
console.log(errs ? `${errs} chyb` : 'OK – 0 chyb');
