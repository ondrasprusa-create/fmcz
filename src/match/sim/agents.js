// Pohyb hráče: řízení k cíli s omezením rychlosti a zrychlení (stejná funkce slouží i k předpovědi pohybu
// při plánování přihrávek, aby předstih přesně odpovídal tomu, kam hráč skutečně doběhne).
import { HL, HW, clamp, hyp, lerp } from './pitch.js';

/** Jeden krok řízení. st = {x, z, vx, vz} se mění na místě. a = parametry hráče (vmax, acc, dive). */
export function steer(st, a, tx, tz, urg, h) {
  const dx = tx - st.x; const dz = tz - st.z; const dist = hyp(dx, dz);
  const vmax = a.dive ? Math.min(a.vmax, 7) : a.vmax;
  const vcap = lerp(2.0, vmax, clamp(urg, 0, 1));
  const vdes = dist < 0.08 ? 0 : Math.min(vcap, Math.sqrt(2 * 4.2 * Math.max(0, dist - 0.08)));
  const dvx = dist > 1e-6 ? (dx / dist) * vdes : 0; const dvz = dist > 1e-6 ? (dz / dist) * vdes : 0;
  let ax = (dvx - st.vx) / h; let az = (dvz - st.vz) / h;
  const cur = hyp(st.vx, st.vz);
  const lim = a.dive ? 16 : (vdes < cur ? Math.max(a.acc, 6.5) : a.acc);
  const am = hyp(ax, az);
  if (am > lim) { ax *= lim / am; az *= lim / am; }
  st.vx += ax * h; st.vz += az * h;
  const s = hyp(st.vx, st.vz);
  if (s > vmax) { st.vx *= vmax / s; st.vz *= vmax / s; }
  st.x = clamp(st.x + st.vx * h, -HL - 4, HL + 4);
  st.z = clamp(st.z + st.vz * h, -HW - 4, HW + 4);
}

/** Kde bude hráč za čas T, když poběží k (tx, tz)? */
export function predictAgent(a, tx, tz, urg, T) {
  const st = { x: a.P.x, z: a.P.z, vx: a.P.vx, vz: a.P.vz };
  const h = 0.05;
  for (let t = 0; t < T - 1e-9; t += h) steer(st, a, tx, tz, urg, Math.min(h, T - t));
  return st;
}
/** Nejkratší čas, za který hráč doběhne do bodu (včetně brzdění z aktuální rychlosti), max. maxT. */
export function timeToReach(a, x, z, tol = 0.6, maxT = 4) {
  const st = { x: a.P.x, z: a.P.z, vx: a.P.vx, vz: a.P.vz };
  const h = 0.05;
  for (let t = 0; t <= maxT; t += h) {
    if (hyp(st.x - x, st.z - z) <= tol) return t;
    steer(st, a, x, z, 1, h);
  }
  return Infinity;
}
