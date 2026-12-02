// Standardky v přenosu: faul/roh se přehraje před výběrem a zahraje se přesně to, co trenér vybral.
// Spuštění: bash tests/build-engine.sh && node tools/sp_check.mjs [zápasů]
let rs = 11; Math.random = () => { rs = (rs + 0x6d2b79f5) >>> 0; let t = rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const E = await import('../tests/engine.mjs'); const { createPitchSim } = await import('../src/match/sim/sim.js');
const N = +(process.argv[2] || 14); const HL = 52.5; const C = {}; const bad = []; const add = (k) => { C[k] = (C[k] || 0) + 1; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const PLAY = { predni: 'prudky', stred: 'vysoky', zadni: 'vysoky', penalta: 'vysoky', hranice: 'zeme' };
const opt = (k, mine) => (k === 'pen' ? (mine ? pick([{ dir: 'L', high: true }, { dir: 'R', high: false }, { dir: 'C', high: false }]) : { dive: pick(['L', 'C', 'R']) })
  : k === 'fk' && Math.random() < 0.6 ? { fkType: 'strela', aim: pick(['kolem', 'pres', 'pod', 'brankar']) } : k === 'fk' && Math.random() < 0.4 ? { fkType: 'nakratko', zone: 'hranice' }
    : Math.random() < 0.15 && k === 'corner' ? { zone: 'penalta', deliv: 'kratce', swing: 'ven' } : (() => { const z = pick(k === 'fk' ? ['predni', 'stred', 'zadni', 'penalta'] : Object.keys(PLAY)); return { zone: z, deliv: PLAY[z], fkType: k === 'fk' ? 'centr' : undefined }; })());
const g = E.createGame('cze-001', 'T'); const opps = g.leagues[E.userLeague(g)].clubs.filter((c) => c !== g.clubId);
for (let i = 0; i < N; i++) {
  let m = E.createMatch(g, { id: `s${i}`, home: i % 2 ? opps[i % opps.length] : g.clubId, away: i % 2 ? g.clubId : opps[i % opps.length] });
  const vmode = ['key', 'ext', 'full'][i % 3]; let want = false; let ask = false; let cur = null; let ti = 0; let f = 0; let wait = 0;
  const ctl = { running: true, speed: 2, vmode, frozen: false, done: () => { want = true; }, onAsk: () => { ask = true; }, onHud() {} };
  const sim = createPitchSim(m, { seed: i + 3, trace: true });
  while (f++ < 400000) {
    sim.step(1 / 60, ctl);
    for (; ti < sim.trace.length; ti++) {
      const x = sim.trace[ti];
      if (x.e === 'stall') { add(`uvízl ${x.k}`); if (bad.length < 12) bad.push(`stall z${i} t${x.tk} ${JSON.stringify(x)}`.slice(0, 420)); }
      if (x.e === 'planError') bad.push(`planError ${x.msg}`);
      if (x.e === 'out' && x.next === 'corner' && !sim.trace.slice(Math.max(0, ti - 6), ti).some((y) => y.e === 'deflect')) C.rohMimoEngine = (C.rohMimoEngine || 0) + 1;
      if (!cur) continue;
      if (['foul', 'deflect'].includes(x.e) && !cur.asked) cur.lead = x.e;
      if (cur.choice && (x.e === 'shot' || x.e === 'deliver') && !cur.done && (x.pen || x.fk || x.e === 'deliver' || x.header || x.side === cur.side)) {
        cur.done = true; const c = cur.choice; let ok = true; let k = cur.kind;
        const P = sim._world.spSpot; const d = cur.side === 'home' ? 1 : -1;
        if (k === 'pen' && c.dir) { const s = Math.sign(x.zt) * d; ok = !!x.pen && (c.dir === 'C' ? Math.abs(x.zt) < 0.6 : s === (c.dir === 'R' ? 1 : -1)) && (c.dir === 'C' || x.result === 'miss' || (c.high ? x.yt > 1 : x.yt < 1)); }
        else if (k === 'pen') ok = !!x.pen && (c.dive === 'C' ? Math.abs(x.gkz) < 1 : Math.sign(x.gkz) * d === (c.dive === 'R' ? 1 : -1));
        else if (c.aim) { const n = Math.sign(x.zt) === x.near; ok = x.fk && (c.aim === 'brankar' ? !n || x.result === 'save' : x.result === 'save' || n) && (c.aim !== 'pod' || x.yt < 0.5) && (c.aim !== 'pres' || x.yt > 1.8); k += ' střela'; }
        else if (c.fkType === 'nakratko') { ok = !!x.ls; k += ' nakrátko'; }
        else { ok = !x.fk; if (c.deliv !== 'kratce' && c.zone !== 'hranice' && x.e === 'shot') ok = ok && x.header; k += ` ${c.zone}${c.deliv === 'kratce' ? ' krátce' : ''}`; const z = x.zone; if (x.e === 'deliver') ok = ok && z === c.zone; }
        add(`${ok ? 'sedí' : 'NESEDÍ'} ${k}`); if (!ok) bad.push(`z${i} t${x.tk} ${k} ${JSON.stringify(c)} → ${JSON.stringify(x)}`.slice(0, 330));
      }
    }
    if (ask) { ask = false; add('dotazů'); cur.asked = true; if (!cur.lead) { add('dotaz BEZ ukázky'); bad.push(`z${i} bez ukázky ${cur.kind}`); } if (!m.spAsk) bad.push('onAsk bez dotazu'); m = { ...m, spAsk: { ...m.spAsk, ready: true } }; sim.sync(m); wait = 60 + Math.floor(Math.random() * 500); }
    if (wait > 0 && --wait === 0) { cur.choice = opt(cur.kind, cur.side === m.userSide); m = E.decideSetPiece(m, cur.choice); if (m.paused) m = { ...m, paused: false, alert: null }; if (m.status === 'halftime') m = { ...m, status: 'live' }; sim.sync(m); }
    if (want) {
      want = false; if (cur && cur.choice && !cur.done) { add(`nezahráno ${cur.kind}`); bad.push(`z${i} t${m.tick} nezahráno ${cur.kind} ${JSON.stringify(cur.choice)}`); }
      cur = null; m = E.simulateMinute(m);
      if (m.spAsk) cur = { kind: m.spAsk.kind, side: m.spAsk.side }; else if (m.paused) m = { ...m, paused: false, alert: null };
      if (m.status === 'halftime') m = { ...m, status: 'live' }; sim.sync(m);
    }
    if (m.status === 'finished' && sim.state.done) break;
  }
  if (process.argv[3]) { const [zi, t] = process.argv[3].split(':').map(Number); if (zi === i) sim.trace.filter((x) => x.tk >= t - 1 && x.tk <= t && x.e !== 'recv').slice(0, 60).forEach((x) => console.log(JSON.stringify(x).slice(0, 260))); }
  if (m.status !== 'finished') bad.push(`z${i} nedohráno t${m.tick} ask ${!!m.spAsk} done ${sim.state.done}`);
}
Object.entries(C).sort().forEach(([k, v]) => console.log(String(v).padStart(4), k)); bad.slice(0, 14).forEach((b) => console.log('  !', b));
const fail = Object.keys(C).some((k) => /NESEDÍ|BEZ|nezahráno/.test(k)) || bad.some((b) => /nedohráno|planError/.test(b)); console.log(fail ? 'CHYBA' : 'OK – 0 chyb'); process.exit(fail ? 1 : 0);
