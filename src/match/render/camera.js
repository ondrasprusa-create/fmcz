/* Klidná TV kamera pro nový přenos: jedna široká boční kamera, mrtvá zóna, předstih podle směru hry,
   pružinové vyhlazení bez překmitu, přiblížení jen při oslavě/velké šanci (plynule), pojistka „míč v záběru“. */
import * as THREE from 'three';

const PX = 52.5; const PZ = 34;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;

// kriticky tlumená pružina (bez překmitu) – T = časová konstanta v s
function smooth(cur, target, key, T, dt, vel) {
  const w = 2 / Math.max(0.05, T); const x = w * dt; const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const ch = cur - target; const tv = ((vel[key] || 0) + w * ch) * dt;
  vel[key] = ((vel[key] || 0) - w * tv) * e;
  return target + (ch + tv) * e;
}

export function createBroadcastCamera(camera) {
  const rig = { init: false, px: 0, py: 19, pz: 53, lx: 0, ly: 0.6, lz: 0, fov: 30, v: {}, ax: 0, az: 0, vx: 0, vz: 0, zw: 0, cw: 0, sw: 1, cut: false };
  const tmp = new THREE.Vector3();

  const fitFov = (half, dist, minV, maxV) => {
    // svislé FOV tak, aby byla vodorovně vidět polovina šířky `half` ve vzdálenosti `dist`
    // na výšku (mobil) se nesnaží udržet celou šířku – jinak by svislý úhel zabral hlavně tribuny
    const v = 2 * Math.atan(half / Math.max(1, dist) / Math.max(0.85, camera.aspect || 1.6)) * 180 / Math.PI;
    return clamp(v, minV, maxV);
  };

  /**
   * @param ball  {x,y,z,vx,vz}
   * @param o     { dt, mode:'tv'|'tactical'|'goal', speed, scorer:{x,z}|null, chance:{side}|null, attack:'home'|'away'|null }
   */
  const update = (ball, o) => {
    const dt = o.dt;
    const subj = o.scorer ? { x: o.scorer.x, y: 1.1, z: o.scorer.z } : { x: ball.x, y: ball.y, z: ball.z };
    let px; let py; let pz; let lx; let ly; let lz; let fov; let T = 1.3; let TL = 0.5;
    if (!rig.init || rig.cut) { rig.ax = ball.x; rig.az = ball.z; rig.vx = 0; rig.vz = 0; }
    // pomalý odhad směru hry (necuká při změně směru míče)
    const vk = Math.min(1, dt * 1.1);
    rig.vx += (clamp(ball.vx || 0, -20, 20) - rig.vx) * vk; rig.vz += (clamp(ball.vz || 0, -20, 20) - rig.vz) * vk;
    // mrtvá zóna
    const DZX = 5; const DZZ = 4;
    if (ball.x > rig.ax + DZX) rig.ax = ball.x - DZX; else if (ball.x < rig.ax - DZX) rig.ax = ball.x + DZX;
    if (ball.z > rig.az + DZZ) rig.az = ball.z - DZZ; else if (ball.z < rig.az - DZZ) rig.az = ball.z + DZZ;
    const ax = clamp(rig.ax + rig.vx * 0.65, -PX + 8, PX - 8); const az = clamp(rig.az + rig.vz * 0.2, -PZ + 4, PZ - 4);
    if (o.mode === 'replay') {
      // záznam: protější strana během akce, pak od brány na zakončení (úhly z dřívějšího záznamu)
      const side = o.goalSide || 1;
      if (rig.rpAngle !== o.angle) { rig.rpAngle = o.angle; rig.cut = true; }
      let half;
      if (o.angle === 'goal') { px = side * 57.5; py = 3.2; pz = 5.5; lx = ball.x; ly = Math.max(0.6, ball.y); lz = ball.z; half = 11; }
      else { lx = clamp(ball.x, -PX, PX); ly = 0.6; lz = clamp(ball.z, -PZ, PZ); px = clamp(ball.x * 0.7, -40, 40); py = 9; pz = -40; half = 13; }
      T = 0.5; TL = 0.12;
      fov = fitFov(half, Math.hypot(px - lx, py - ly, pz - lz), 14, 55);
    } else if (o.party) {
      // oslava titulu: kamera pomalu krouží kolem hloučku hráčů
      if (rig.orb == null) rig.orb = 0;
      rig.orb += dt * 0.16;
      const P = o.party;
      if (P.front) {
        rig.orb = Math.atan2(Math.sin(rig.orb), Math.cos(rig.orb));
        // trofej: kamera zepředu na kapitána a tým za ním, jen mírně se houpe do stran
        rig.orb += (Math.sin(rig.orb0 = (rig.orb0 || 0) + dt * 0.22) * 0.38 - rig.orb) * Math.min(1, dt * 0.8);
        const R = P.lift != null ? 11 : 16;
        px = P.x + Math.sin(rig.orb) * R; pz = P.z + Math.cos(rig.orb) * R; py = P.lift != null ? 2.6 : 4.5;
        lx = P.x; ly = P.lift != null ? 1.6 : 1.2; lz = P.lift != null ? P.z - 0.2 : P.z - 1.2; T = 1.4; TL = 0.7;
        fov = fitFov(P.lift != null ? 4.6 : 7.5, Math.hypot(px - lx, py - ly, pz - lz), 12, 50);
      } else {
        const R = 24;
        px = P.x + Math.sin(rig.orb) * R; pz = P.z + Math.cos(rig.orb) * R; py = 8.5;
        lx = P.x; ly = 1.2; lz = P.z; T = 1.6; TL = 0.8;
        fov = fitFov(9, Math.hypot(px - lx, py - ly, pz - lz), 16, 50);
      }
    } else if (o.mode === 'tactical') {
      lx = clamp(ax * 0.45, -24, 24); ly = 0; lz = clamp(az * 0.25, -8, 8);
      px = lx; py = 62; pz = lz + 46;
      fov = fitFov(46, Math.hypot(py, pz - lz), 34, 62);
    } else if (o.mode === 'goal') {
      let side = rig.goalSide || (ball.x >= 0 ? 1 : -1);
      if (o.attack) side = o.attack === 'home' ? 1 : -1; else if (ball.x * side < -14) side = -side;
      if (side !== rig.goalSide) { rig.goalSide = side; rig.cut = true; }
      px = side * 64; py = 11; pz = clamp(ball.z * 0.3, -9, 9);
      lx = mix(ax, side * PX, 0.18); ly = 0.6; lz = az * 0.8;
      const d = Math.hypot(px - lx, pz - lz);
      fov = fitFov(clamp(d * 0.32, 14, 30), d, 24, 58);
    } else {
      lx = ax; ly = 0.6; lz = az * 0.55 - 1.5;
      px = clamp(ax * 0.55, -28, 28); py = 19; pz = 53;
      rig.sw += (Math.max(1, o.speed || 1) - rig.sw) * Math.min(1, dt * 0.8);
      // `close` = bližší TV záběr (kamera níž a blíž, užší výřez)
      const close = o.mode === 'close';
      if (close) { px = clamp(ax * 0.7, -36, 36); py = 13; pz = 40; lz = az * 0.7 - 1; }
      // na výšku (mobil) kamera výš → strmější pohled, méně tribun v obraze
      const asp = camera.aspect || 1.6;
      if (asp < 1) py *= 1 + (1 - asp) * 1.6;
      let half = (close ? 19 : 29) + clamp((rig.sw - 1) * (close ? 3 : 4), 0, close ? 7 : 10);
      rig.zw += ((o.chance ? 1 : 0) - rig.zw) * Math.min(1, dt * 1.6);
      rig.cw += ((o.scorer ? 1 : 0) - rig.cw) * Math.min(1, dt * 1.4);
      if (rig.zw > 0.001 && o.chance) {
        const gx = (o.chance.side === 'home' ? 1 : -1) * PX; const w = rig.zw;
        lx = mix(lx, mix(ball.x, gx, 0.1), w); lz = mix(lz, ball.z * 0.7, w); ly = mix(ly, 0.9, w);
        px = mix(px, clamp(lx * 0.75, -36, 36), w); py = mix(py, 14, w); pz = mix(pz, 44, w); half = mix(half, 17, w);
      }
      if (rig.cw > 0.001 && (o.scorer || rig.lastScorer)) {
        const S = o.scorer || rig.lastScorer; const w = rig.cw;
        if (o.scorer) rig.lastScorer = o.scorer;
        lx = mix(lx, S.x, w); lz = mix(lz, S.z, w); ly = mix(ly, 1.1, w);
        px = mix(px, clamp(S.x * 0.8, -40, 40), w); py = mix(py, 11, w); pz = mix(pz, clamp(S.z + 32, 24, 58), w); half = mix(half, 11, w);
      } else rig.lastScorer = null;
      fov = fitFov(half, Math.hypot(px - lx, py - ly, pz - lz), 18, 56);
    }
    if (!rig.init || dt === 0 || rig.cut) Object.assign(rig, { px, py, pz, lx, ly, lz, fov, init: true, cut: false, v: {} });
    else {
      rig.px = smooth(rig.px, px, 'px', T, dt, rig.v); rig.py = smooth(rig.py, py, 'py', T, dt, rig.v); rig.pz = smooth(rig.pz, pz, 'pz', T, dt, rig.v);
      rig.lx = smooth(rig.lx, lx, 'lx', TL, dt, rig.v); rig.ly = smooth(rig.ly, ly, 'ly', TL, dt, rig.v); rig.lz = smooth(rig.lz, lz, 'lz', TL, dt, rig.v);
      rig.fov = smooth(rig.fov, fov, 'fov', 0.6, dt, rig.v);
    }
    camera.position.set(rig.px, rig.py, rig.pz);
    if (Math.abs(camera.fov - rig.fov) > 0.01) { camera.fov = rig.fov; camera.updateProjectionMatrix(); }
    camera.lookAt(tmp.set(rig.lx, rig.ly, rig.lz));
    // pojistka: subjekt aspoň ~25 % od okrajů, dorovnání plynulé
    for (let it = 0; it < 2; it++) {
      const pr = tmp.set(subj.x, subj.y, subj.z).project(camera);
      const mx = Math.max(Math.abs(pr.x), Math.abs(pr.y)); const ex = mx - 0.5;
      if (!(ex > 0) && pr.z < 1) break;
      const k = pr.z >= 1 ? 1 : mx > 0.9 ? 0.3 : clamp(ex / 0.35, 0, 1) * Math.min(1, dt * 4);
      rig.lx += (subj.x - rig.lx) * k; rig.lz += (subj.z - rig.lz) * k; rig.ly += (subj.y - rig.ly) * k * 0.5;
      camera.lookAt(tmp.set(rig.lx, rig.ly, rig.lz));
      if (mx <= 0.9 && pr.z < 1) break;
    }
  };
  return { update, rig, cut: () => { rig.cut = true; } };
}
