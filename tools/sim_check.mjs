// Headless kontrola simulace hřiště (src/match/sim): odehraje desítky skutečných zápasů z enginu
// a změří rychlosti hráčů a míče, rozestavení, ofsajdy, teleporty a shodu každé minuty s událostmi enginu.
//
// Spuštění:  node tools/sim_check.mjs [--matches 24] [--seed 7] [--out <složka>] [--verbose]
// Engine se sestaví z fotbalovy-manazer.jsx přes esbuild (node_modules) do dočasné složky (jsx se nemění).
import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const N = +arg('matches', 24);
const SEED = +arg('seed', 7);
const OUT = path.resolve(arg('out', process.env.SIM_CHECK_OUT || path.join(os.tmpdir(), 'fm-sim-check')));
const VERBOSE = process.argv.includes('--verbose');
const GKUP = process.argv.includes('--gkup'); // náš tým od začátku prohrává 0:3 a ke každé standardce posílá brankáře do vápna
const DUMP_M = arg('only', null); const DUMP_T = (arg('dump', '') || '').split(',').filter(Boolean).map(Number);

/* ---------- deterministický Math.random pro engine ---------- */
let rs = SEED >>> 0;
Math.random = () => { rs = (rs + 0x6d2b79f5) >>> 0; let t = rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

/* ---------- sestavení enginu ---------- */
fs.mkdirSync(OUT, { recursive: true });
const enginePath = path.join(OUT, 'engine.mjs');
const src = `${fs.readFileSync(path.join(ROOT, 'fotbalovy-manazer.jsx'), 'utf8')}\nexport { createGame, createMatch, simulateMinute, decideSetPiece, CLUB_BY_ID };\n`;
await build({
  stdin: { contents: src, resolveDir: ROOT, sourcefile: 'engine-src.jsx', loader: 'jsx' },
  bundle: true, format: 'esm', platform: 'node', jsx: 'automatic', outfile: enginePath, logLevel: 'error',
  plugins: [{ name: 'stubs', setup(b) {
    b.onResolve({ filter: /(^three(\/.*)?$)|(src\/match\/(.*\.jsx|render\/portrait\.js)$)/ }, (a) => ({ path: a.path, namespace: 'stub' }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export default function Stub(){ return null; } export const portraitLook = Stub, portraitReady = Stub, requestPortrait = Stub;', loader: 'js' }));
  } }],
});
const E = await import(pathToFileURL(enginePath).href);
const { createPitchSim } = await import(pathToFileURL(path.join(ROOT, 'src/match/sim/sim.js')).href);

/* ---------- metriky ---------- */
const M = { acts: {}, actSeen: new Set(),
  speeds: [], maxSpeed: 0, kicks: {}, spreadIn: [], spreadOut: [], widthIn: [], teleports: [], offsideBad: [], offsidePlanMiss: [],
  minuteBad: [], phaseLong: [], doneBad: [], stalls: 0, mismatch: 0, fallback: 0, exceptions: [], headDist: [], saveReach: [], phaseDur: [],
  looseSpeed: [], looseNear: [], shotDist: [], hdrDist: [], defNear: [], alone: 0, recover: 0, missed: 0, repick: 0, matches: 0, minutes: 0, goals: 0, shots: 0, simTime: 0,
};
const push = (k, v) => { (M.kicks[k] = M.kicks[k] || []).push(v); };
const pct = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]; };
const f1 = (v) => (Number.isFinite(v) ? v.toFixed(1) : '–');
const OPEN_RESTART = new Set([null, undefined, 'free', 'kickoff', 'gk', 'penalty']);

const vmodes = ['key', 'full', 'ext'];
const speeds = [1, 1, 2, 4];
const g = E.createGame('cze-001', 'Test');
const fixtures = [];
for (let r = 0; r < (g.fixtures || []).length && fixtures.length < N; r++) (g.fixtures[r] || []).forEach((f) => { if (fixtures.length < N) fixtures.push(f); });

for (let mi = 0; mi < fixtures.length; mi++) {
  const f = fixtures[mi];
  const vmode = vmodes[mi % vmodes.length];
  const speed = speeds[mi % speeds.length];
  let m = E.createMatch(g, f);
  if (GKUP) m.score[m.userSide === 'home' ? 'away' : 'home'] = 3; // náš tým prohrává, brankář chodí do vápna
  let doneCalls = {};
  let want = false;
  const ctl = { running: true, speed, vmode, frozen: false, slow: null, done: () => { want = true; doneCalls[sim.state.tick] = (doneCalls[sim.state.tick] || 0) + 1; }, onHud: () => {} };
  let sim;
  try { sim = createPitchSim(m, { seed: SEED * 1000 + mi, trace: true }); } catch (e) { M.exceptions.push(`create: ${e.stack}`); continue; }
  const W = sim._world;
  // měření v každém vnitřním kroku
  let looseUntil = 0;
  let ti = 0; const prev = {}; let prevB = null; let cut = sim.state.cut; let sampleT = 0;
  const WATCH = DUMP_M !== null && +DUMP_M === mi && arg('watch', null) ? arg('watch').split(',').map(Number) : null; let wnx = 0;
  W.onTick = (W2, h) => {
    const S = W2.S;
    // obrana při střelách nohou ze hry: nejbližší obránce a jestli stojí někdo mezi střelcem a brankou
    for (; ti < sim.trace.length; ti++) {
      const x = sim.trace[ti];
      if (x.e === 'post' || (x.e === 'save' && !x.grab)) looseUntil = S.t + 1.5; // volný míč po tyči / vyražení
      const sh = x.e === 'shot' && !x.pen && !x.fk && !x.header && S.players[x.by];
      if (!sh) continue;
      const d = sh.side === 'home' ? 1 : -1; const u = sh.x * d;
      const opp = Object.values(S.players).filter((p) => p.side !== sh.side && p.slot !== 'BR');
      const near = Math.min(...opp.map((p) => Math.hypot(p.x - sh.x, p.z - sh.z)));
      M.defNear.push(near);
      if (near > 3 && !opp.some((p) => p.x * d > u - 0.5 && Math.abs(p.z - (sh.z * (52.5 - p.x * d)) / Math.max(1, 52.5 - u)) < 6)) M.alone++;
    }
    if (WATCH && S.t >= WATCH[0] && S.t <= WATCH[1] && S.t >= wnx) {
      wnx = S.t + 0.25; const B = S.ball; const bi = W2.bi; const pb = W2.plan && W2.plan.beats[W2.plan.i];
      console.log(S.t.toFixed(2), 'ball', B.x.toFixed(1), B.z.toFixed(1), B.y.toFixed(1), Math.hypot(B.vx, B.vz).toFixed(1), 'own', B.owner, B.owner && W2.A[B.owner] ? W2.A[B.owner].side : '', 'tgt', bi.target, 'nc', bi.noCollect, 'sp', W2.setpiece && W2.setpiece.type, 'beat', pb && pb.k, pb && (pb.phase || pb.st), 'relay', pb && pb.relay, 'w', pb && pb.w && W2.A[pb.w] ? [W2.A[pb.w].P.x.toFixed(1), W2.A[pb.w].P.z.toFixed(1), W2.A[pb.w].side] : '', 'o', B.owner && W2.A[B.owner] ? [W2.A[B.owner].P.x.toFixed(1), W2.A[B.owner].P.z.toFixed(1), W2.A[B.owner].tx.toFixed(1), W2.A[B.owner].tz.toFixed(1)] : '');
    }
    if (S.cut !== cut) { cut = S.cut; for (const k in prev) delete prev[k]; prevB = null; return; }
    for (const id in S.players) {
      const p = S.players[id];
      const q = prev[id];
      if (q) {
        const v = Math.hypot(p.x - q.x, p.z - q.z) / h;
        if (v > 11) M.teleports.push(`m${mi} t${S.tick} hráč ${p.name} ${v.toFixed(1)} m/s`);
      }
      prev[id] = { x: p.x, z: p.z };
      if (p.speed > M.maxSpeed) M.maxSpeed = p.speed;
      if (p.action && ['heel', 'bicycle', 'diveHeader'].includes(p.action.type)) { const k = `${mi}:${id}:${p.action.t0}`; if (!M.actSeen.has(k)) { M.actSeen.add(k); M.acts[p.action.type] = (M.acts[p.action.type] || 0) + 1; } }
    }
    for (const id in prev) if (!S.players[id]) delete prev[id];
    const b = S.ball;
    if (prevB) { const v = Math.hypot(b.x - prevB.x, b.y - prevB.y, b.z - prevB.z) / h; if (v > 45) M.teleports.push(`m${mi} t${S.tick} míč ${v.toFixed(1)} m/s (${b.kind || ''}, vlastník ${b.owner || '–'}, y ${b.y.toFixed(1)}, x ${b.x.toFixed(1)})`); }
    prevB = { x: b.x, y: b.y, z: b.z };
    if (S.t > sampleT) {
      sampleT = S.t + 0.25;
      Object.values(S.players).forEach((p) => M.speeds.push(p.speed));
      if (S.t < looseUntil && !S.setpiece) {
        const f = Object.values(S.players).filter((p) => p.slot !== 'BR' && !p.leaving);
        M.looseSpeed.push(f.reduce((a, p) => a + p.speed, 0) / (f.length || 1));
        M.looseNear.push(f.filter((p) => Math.hypot(p.x - S.ball.x, p.z - S.ball.z) < 10).length);
      }
      if (!S.setpiece && !S.celeb && W2.poss) {
        for (const side of ['home', 'away']) {
          const d = side === 'home' ? 1 : -1;
          const us = Object.values(S.players).filter((p) => p.side === side && p.slot !== 'BR' && !p.leaving).map((p) => p.x * d);
          const ls = Object.values(S.players).filter((p) => p.side === side && p.slot !== 'BR' && !p.leaving).map((p) => p.z);
          if (us.length < 8) continue;
          const spread = Math.max(...us) - Math.min(...us);
          if (W2.poss === side) { M.spreadIn.push(spread); M.widthIn.push(Math.max(...ls) - Math.min(...ls)); } else M.spreadOut.push(spread);
        }
      }
    }
  };
  let frames = 0;
  const FR = 1 / 60;
  try {
    while (frames < 60 * 60 * 120) {
      frames++;
      sim.step(FR, ctl);
      if (want) {
        want = false;
        m = E.simulateMinute(m);
        if (m.spAsk) m = E.decideSetPiece(m, m.spAsk.side === m.userSide && m.spAsk.kind !== 'pen' && m.score[m.userSide] <= m.score[m.userSide === 'home' ? 'away' : 'home'] ? { gkUp: true } : {}); // rozhodnutí i upozornění čekající na trenéra přeskočit
        if (m.paused) m = { ...m, paused: false, alert: null };
        if (m.status === 'halftime') m = { ...m, status: 'live' };
        sim.sync(m);
      }
      if (m.status === 'finished' && sim.state.done && sim.state.tick === (m.tick ?? m.minute)) break;
    }
  } catch (e) { M.exceptions.push(`m${mi} t${sim.state.tick}: ${e.stack}`); }
  if (m.status !== 'finished') M.exceptions.push(`m${mi}: zápas nedohrán (tick ${m.tick}, ${frames} snímků)`);
  M.matches++; M.simTime += sim.state.t;
  // ---- vyhodnocení trace ----
  const tr = sim.trace;
  const byTk = {};
  tr.forEach((x) => { (byTk[x.tk] = byTk[x.tk] || []).push(x); });
  for (const x of tr) {
    if (x.e === 'stall') M.stalls++;
    if (x.e === 'mismatch') M.mismatch++;
    if (x.e === 'fallbackShooter') M.fallback++;
    if (x.e === 'recoverOut') M.recover++;
    if (x.e === 'missed') M.missed++;
    if (x.e === 'repick') M.repick++;
    if (x.e === 'phaseEnd') { M.phaseDur.push(x.dur); if (x.dur > 60) M.phaseLong.push(`m${mi} t${x.tk} ${x.dur.toFixed(1)} s`); }
    if (x.e === 'save') M.saveReach.push(x.reach);
    if (x.e === 'kick') {
      if (x.kind === 'header') { M.headDist.push(x.headDist); push('header', x.speed); continue; }
      push(x.restart === 'relay' ? 'restart' : x.kind, x.speed);
      if (x.kind === 'lofted' && x.speed > 24.5) M.fastLong = (M.fastLong || []).concat(`m${mi} t${x.tk} ${x.speed.toFixed(1)} od ${x.x.toFixed(0)},${x.z.toFixed(0)} ${x.restart || ''} d=${(x.d || 0).toFixed(0)} y0=${(x.y0 || 0).toFixed(1)} ${x.slot} held=${x.held}`);
      if (x.planOff && !x.offside) M.offsidePlanMiss.push(`m${mi} t${x.tk}`);
      if (!x.planOff && x.offside && OPEN_RESTART.has(x.restart) && x.kind !== 'throw') M.offsideBad.push(`m${mi} t${x.tk} ${x.kind} → ${x.to}`);
    }
    if (x.e === 'emptyNet') M.emptyNet = (M.emptyNet || 0) + 1;
    if (x.e === 'shot') { if (x.how !== 'pulka') (x.header ? M.hdrDist : M.shotDist).push(x.dist); else M.pulka = (M.pulka || 0) + 1; M.shots++; push(x.header ? 'shotHeader' : x.pen ? 'shotPen' : x.fk ? 'shotFk' : 'shot', x.speed); }
  }
  if (DUMP_M !== null && +DUMP_M === mi) {
    for (const tk of DUMP_T) {
      console.log('--- tick', tk, m.events.filter((e) => (e.tick ?? e.minute) === tk).map((e) => `${e.kind} p=${e.p || ''} a=${e.a || ''}${e.hdr ? ' hdr' : ''}${e.ls ? ' ls' : ''}${e.pen ? ' pen' : ''}`).join(' | '));
      (byTk[tk] || []).forEach((x) => { const { t, tk: _, ...r } = x; console.log(t.toFixed(2), JSON.stringify(r).slice(0, 500)); });
    }
  }
  const evTk = {};
  m.events.forEach((e) => { const k = e.tick ?? e.minute; (evTk[k] = evTk[k] || []).push(e); });
  for (const tk of Object.keys(evTk).map(Number)) {
    M.minutes++;
    const ev = evTk[tk]; const T = byTk[tk] || [];
    const bad = (msg) => M.minuteBad.push(`m${mi} t${tk}: ${msg} [${ev.map((e) => e.kind).join(',')}]`);
    if (arg('dump') === `m${mi}t${tk}`) console.log(JSON.stringify(ev.map((e) => ({ k: e.kind, how: e.how, p: e.p }))), '\n' + T.map((x) => JSON.stringify(x)).join('\n'));
    if (!T.some((x) => x.e === 'phaseEnd') && !(m.status === 'finished' && tk === m.tick && T.some((x) => x.e === 'phase'))) bad('fáze nedoběhla');
    const last = (m.tick ?? m.minute);
    if (tk > 0 && tk < last && (doneCalls[tk] || 0) !== 1) M.doneBad.push(`m${mi} t${tk}: done ×${doneCalls[tk] || 0}`);
    const res = [...ev].reverse().find((e) => ['goal', 'save', 'miss', 'post'].includes(e.kind)); // poslední výsledek (po standardce může přijít brejk do prázdné)
    if (res) {
      // dorážka = dvě střely (poslední rozhoduje), neuznaný gól = míč v síti, ale v enginu bez gólu
      const shot = T.filter((x) => x.e === 'shot').pop();
      const end = T.filter((x) => x.e === 'shotEnd').pop();
      const want = res.how === 'nogoal' ? 'goal' : res.kind;
      if (!shot) bad('chybí střela');
      else {
        if (shot.by !== res.p) bad(`střílel ${shot.by}, engine ${res.p}`);
        if (shot.result !== want) bad(`výsledek ${shot.result} ≠ ${want}`);
        if (!end || end.result !== want) bad('střela neskončila');
        if (res.hdr && res.a && !shot.header && !res.pen) bad('měla to být hlavička');
        if (res.a && !res.pen) {
          const i = T.indexOf(shot);
          const k = [...T.slice(0, i)].reverse().find((x) => x.e === 'kick' && x.kind !== 'header' && x.to === res.p);
          if ((!k || k.by !== res.a) && res.dv !== 'kratce') bad(`asistence ${k ? k.by : '–'} ≠ ${res.a}`);
        }
      }
      if (ev.some((e) => e.gkUp)) M.gkUpSp = (M.gkUpSp || 0) + 1;
      if (res.kind === 'goal' && res.empty) M.emptyGoals = (M.emptyGoals || 0) + 1;
      if (res.kind === 'goal' && res.gkUp && res.p && ev.some((e) => e.gkUp)) M.gkGoals = (M.gkGoals || 0) + (/BRANKÁŘE/.test(res.text || '') ? 1 : 0);
      if (res.kind === 'goal') { M.goals++; if (!T.some((x) => x.e === 'goalline' && x.inNet)) bad('míč nebyl v síti'); }
      if (res.kind === 'save' && !T.some((x) => x.e === 'save' || x.e === 'lineClear')) bad('chybí zákrok');
      if (res.kind === 'post' && !T.some((x) => x.e === 'post')) bad('chybí tyč');
    }
    const off = ev.find((e) => e.kind === 'offside');
    if (off && !T.some((x) => x.e === 'offside' && x.p === off.p)) bad('chybí ofsajd');
    const pen = ev.find((e) => e.kind === 'penalty');
    if (pen && !T.some((x) => x.e === 'foul' && x.pen)) bad('chybí faul na penaltu');
  }
  if (VERBOSE) console.log(`zápas ${mi + 1}/${fixtures.length} (${vmode}, ${speed}×): ${m.score.home}:${m.score.away}, ${(sim.state.t / 60).toFixed(1)} min sim. času`);
}

/* ---------- řízení: zmražení, pauza, přeskok (střih), vysoká rychlost ---------- */
const ctlIssues = [];
try {
  const f = fixtures[0];
  let m = E.createMatch(g, f);
  let want = false;
  const ctl = { running: true, speed: 8, vmode: 'key', frozen: false, slow: null, done: () => { want = true; } };
  const sim = createPitchSim(m, { seed: 99 });
  const run = (sec) => { for (let i = 0; i < sec * 60; i++) { sim.step(1 / 60, ctl); if (want) { want = false; m = E.simulateMinute(m); if (m.spAsk) m = E.decideSetPiece(m, m.spAsk.side === m.userSide && m.spAsk.kind !== 'pen' && m.score[m.userSide] <= m.score[m.userSide === 'home' ? 'away' : 'home'] ? { gkUp: true } : {}); if (m.paused) m = { ...m, paused: false, alert: null }; if (m.status === 'halftime') m = { ...m, status: 'live' }; sim.sync(m); } } };
  run(40); // první minuta může být šance, ta běží zpomaleně
  if (sim.state.tick < 3) ctlIssues.push(`8× klíčové momenty: za 40 s jen ${sim.state.tick} minut`);
  ctl.frozen = true; const t0 = sim.state.t; const pos = JSON.stringify(sim.state.players); run(2);
  if (sim.state.t !== t0 || JSON.stringify(sim.state.players) !== pos) ctlIssues.push('frozen neposouvá čas ani hráče – porušeno');
  ctl.frozen = false; ctl.running = false; run(1);
  const tk0 = sim.state.tick; run(6);
  if (sim.state.tick !== tk0) ctlIssues.push('running=false: minuta pokračovala');
  const own = sim.state.ball.owner && sim.state.players[sim.state.ball.owner];
  const ox = own ? own.x : 0; run(5);
  if (own && sim.state.players[own.id] && Math.abs(sim.state.players[own.id].x - ox) > 4) ctlIssues.push('pauza: nositel míče dál běží');
  ctl.running = true;
  const cut0 = sim.state.cut;
  m = E.simulateMinute(E.simulateMinute(E.simulateMinute(m))); sim.sync(m); run(3); ctl.running = false; run(40); // dohrát rozehranou akci
  if (sim.state.cut !== cut0 + 1) ctlIssues.push('přeskok o víc minut neudělal střih');
  if (JSON.stringify(sim.state.shown) !== JSON.stringify(m.score) && sim.state.tick === m.tick && !sim.state.celeb) ctlIssues.push('po střihu nesedí skóre');
  ctl.running = true; run(400);
  if (m.status !== 'finished') ctlIssues.push(`zápas při 8× nedohrán (minuta ${m.minute})`);
} catch (e) { ctlIssues.push(`výjimka: ${e.stack}`); }

/* ---------- zpráva ---------- */
const lines = [];
const L = (s) => lines.push(s);
const ok = [];
const check = (name, pass, detail) => { ok.push(pass); L(`${pass ? 'OK  ' : 'CHYBA'} ${name}${detail ? ` – ${detail}` : ''}`); };
L(`Zvláštní zakončení (patička, nůžky, rybička): ${JSON.stringify(M.acts)}`);
L(`Brankář ve vápně: standardek ${M.gkUpSp || 0}, gólů brankáře ${M.gkGoals || 0}, střel na prázdnou branku ${M.emptyNet || 0}, z vlastní půlky ${M.pulka || 0}, gólů do prázdné ${M.emptyGoals || 0}`);
L(`Zápasů: ${M.matches}, minut s událostmi: ${M.minutes}, střel: ${M.shots}, gólů: ${M.goals}, simulační čas ${(M.simTime / 3600).toFixed(1)} h`);
L(`Rychlost hráčů: max ${f1(M.maxSpeed)} m/s, p99 ${f1(pct(M.speeds, 99))}, p90 ${f1(pct(M.speeds, 90))}, medián ${f1(pct(M.speeds, 50))}`);
for (const k of Object.keys(M.kicks).sort()) { const a = M.kicks[k]; L(`  ${k.padEnd(11)} n=${String(a.length).padStart(5)}  p5 ${f1(pct(a, 5))}  medián ${f1(pct(a, 50))}  p95 ${f1(pct(a, 95))}  max ${f1(pct(a, 100))} m/s`); }
L(`Délka týmu (u, bez brankáře): v držení medián ${f1(pct(M.spreadIn, 50))} (p10 ${f1(pct(M.spreadIn, 10))}–p90 ${f1(pct(M.spreadIn, 90))}), bez míče ${f1(pct(M.spreadOut, 50))} (p10 ${f1(pct(M.spreadOut, 10))}–p90 ${f1(pct(M.spreadOut, 90))}); šíře v držení ${f1(pct(M.widthIn, 50))}`);
L(`Délka fáze (minuty): medián ${f1(pct(M.phaseDur, 50))} s, p95 ${f1(pct(M.phaseDur, 95))} s, max ${f1(pct(M.phaseDur, 100))} s`);
L(`Vzdálenost střel od branky: medián ${f1(pct(M.shotDist, 50))} m, p95 ${f1(pct(M.shotDist, 95))}, max ${f1(pct(M.shotDist, 100))}; hlavičky medián ${f1(pct(M.hdrDist, 50))}, max ${f1(pct(M.hdrDist, 100))}`);
L(`Hlavička: vzdálenost hlavy od míče p95 ${f1(pct(M.headDist, 95))} m; zákrok: dosah brankáře p95 ${f1(pct(M.saveReach, 95))} m`);
L(`Volný míč po tyči / vyražení: průměrná rychlost hráčů v poli ${f1(pct(M.looseSpeed, 50))} m/s, hráčů do 10 m od míče ${f1(pct(M.looseNear, 50))} (${M.looseSpeed.length} vzorků)`);
L(`Zaseknuté beaty: ${M.stalls}, nesoulad držení: ${M.mismatch}, náhradní střelec: ${M.fallback}, nepřevzaté přihrávky: ${M.missed}, dohráno po autu: ${M.recover}, změna adresáta kvůli ofsajdu: ${M.repick}`);
const pass = [...(M.kicks.pass || []), ...(M.kicks.through || [])];
check('bez výjimek', M.exceptions.length === 0, M.exceptions.slice(0, 3).join(' | '));
check('bez teleportů', M.teleports.length === 0, M.teleports.slice(0, 5).join(' | '));
check('rychlost hráčů ≤ 9,6 m/s', M.maxSpeed <= 9.6, f1(M.maxSpeed));
check('přihrávky ~10–23 m/s (p5–p95)', pct(pass, 5) >= 10 && pct(pass, 95) <= 23, `${f1(pct(pass, 5))}–${f1(pct(pass, 95))}`);
check('dlouhé míče ≤ 25 m/s', pct(M.kicks.lofted || [0], 100) <= 25, `${f1(pct(M.kicks.lofted || [0], 100))} ${(M.fastLong || []).slice(0, 3).join(' | ')}`);
check('střely ~25–32 m/s', pct(M.kicks.shot || [], 5) >= 24.5 && pct(M.kicks.shot || [], 100) <= 32.5, `${f1(pct(M.kicks.shot || [], 5))}–${f1(pct(M.kicks.shot || [], 100))}`);
check('střely z rozumné vzdálenosti (≤ 36 m, hlavičky ≤ 18 m)', pct(M.shotDist, 100) <= 36 && pct(M.hdrDist, 100) <= 18, `${f1(pct(M.shotDist, 100))} / ${f1(pct(M.hdrDist, 100))}`);
check('délka týmu ~30–52 m', pct(M.spreadIn, 50) >= 33 && pct(M.spreadIn, 50) <= 52 && pct(M.spreadOut, 50) >= 28 && pct(M.spreadOut, 50) <= 46, `${f1(pct(M.spreadIn, 50))} / ${f1(pct(M.spreadOut, 50))}`);
const aloneP = (100 * M.alone) / Math.max(1, M.defNear.length);
check('střelec sám před brankářem ≤ 20 % střel ze hry', aloneP <= 20, `${f1(aloneP)} %`);
check('obránce u střelce (medián ≤ 3,5 m)', pct(M.defNear, 50) <= 3.5, `${f1(pct(M.defNear, 50))} m`);
check('žádný nechtěný ofsajd', M.offsideBad.length === 0, `${M.offsideBad.length} ${M.offsideBad.slice(0, 4).join(' | ')}`);
check('plánované ofsajdy jsou ofsajdy', M.offsidePlanMiss.length === 0, `${M.offsidePlanMiss.length} ${M.offsidePlanMiss.slice(0, 4).join(' | ')}`);
check('každá minuta skončí správnou událostí', M.minuteBad.length === 0, `${M.minuteBad.length} ${M.minuteBad.slice(0, 6).join(' | ')}`);
check('fáze ≤ 60 s simulačního času', M.phaseLong.length === 0, M.phaseLong.slice(0, 4).join(' | '));
check('done() právě jednou za minutu', M.doneBad.length === 0, M.doneBad.slice(0, 4).join(' | '));
check('alespoň 20 zápasů', M.matches >= 20, String(M.matches));
check('řízení (frozen / pauza / střih / 8×)', ctlIssues.length === 0, ctlIssues.join(' | '));
console.log(lines.join('\n'));
if (VERBOSE) { console.log('\nPodrobnosti:'); [...M.minuteBad, ...M.offsideBad, ...M.teleports].slice(0, 60).forEach((s) => console.log(' ', s)); }
process.exit(ok.every(Boolean) ? 0 : 1);
