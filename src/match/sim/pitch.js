// Rozměry hřiště, souřadnice a drobné matematické pomůcky simulace.
// Souřadnice v metrech: x ∈ [-52.5, 52.5] po délce (domácí útočí do +x), z ∈ [-34, 34] po šířce, y nahoru.
// „Týmové“ souřadnice: u = x·d (kladně = směr útoku týmu), l = z·d, kde d = +1 domácí / −1 hosté.

export const HL = 52.5; // polovina délky
export const HW = 34; // polovina šířky
export const GOAL_HW = 3.66; // polovina šířky branky
export const GOAL_H = 2.44;
export const NET_D = 1.9; // hloubka sítě
export const BOX_D = 16.5; // hloubka pokutového území
export const BOX_HW = 20.16;
export const SIX_D = 5.5;
export const SIX_HW = 9.16;
export const PEN_D = 11;
export const CIRCLE = 9.15;
export const BALL_R = 0.11;
export const G = 9.81;

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const hyp = Math.hypot;
export const other = (s) => (s === 'home' ? 'away' : 'home');
export const dirOf = (s) => (s === 'home' ? 1 : -1);
export const wrapAng = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// u/l (týmové) ↔ x/z (světové)
export const toW = (side, u, l) => { const d = dirOf(side); return { x: u * d, z: l * d }; };
export const uOf = (side, x) => x * dirOf(side);
export const lOf = (side, z) => z * dirOf(side);

/** Vzdálenost bodu od úsečky (2D) a parametr nejbližšího bodu. */
export function segDist(ax, az, bx, bz, px, pz) {
  const vx = bx - ax; const vz = bz - az;
  const L2 = vx * vx + vz * vz;
  const t = L2 > 1e-9 ? clamp(((px - ax) * vx + (pz - az) * vz) / L2, 0, 1) : 0;
  return { d: hyp(ax + vx * t - px, az + vz * t - pz), t };
}

/** Deterministický generátor (mulberry32). */
export function makeRng(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.pick = (arr) => arr[Math.floor(r() * arr.length) % Math.max(1, arr.length)];
  r.sign = () => (r() < 0.5 ? -1 : 1);
  return r;
}
