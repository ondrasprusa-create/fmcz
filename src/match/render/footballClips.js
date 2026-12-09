/* Fotbalové pohyby vytvořené v kódu (v CC0 knihovnách nejsou): přihrávka, střela, centr, zpracování, hlavička,
   odebrání, skluz, robinzonáda, chycení, výhoz/vhazování, oslava, připravený brankář.
   Póza = odchylky kostí od základní pózy (Idle, snímek 0) zadané ve stupních V PROSTORU POSTAVY:
     p = předklon/švih vpřed (osa doprava), r = úklon (+ = horní konec doprava), y = otočení (+ = doleva)
   Klip je řada klíčových póz v čase; mezi nimi plynulé (smoothstep) slerp. Kopy jsou napsané pro pravou nohu,
   levá se získá zrcadlením (_r ↔ _l, r → −r, y → −y). `root` = procedurální pohyb celé postavy kolem pánve
   (roll = pád do strany, pitch = záklon, lift = výskok, fwd/side = posun), aplikuje character.js. */
import * as THREE from 'three';

const D = Math.PI / 180;
const AX = { p: new THREE.Vector3(-1, 0, 0), r: new THREE.Vector3(0, 0, 1), y: new THREE.Vector3(0, 1, 0) };

// ——— definice klipů (pravá noha / pravá strana) ———
// t v sekundách; `contact` = okamžik dotyku míče (zarovná se s `wind` ze simulace)
const ARMS_OUT = { upperarm_l: [10, 40, 0], upperarm_r: [-10, -30, 0], lowerarm_l: [25, 0, 0], lowerarm_r: [25, 0, 0] };
const kick = (o) => ({
  contact: o.c, dur: o.end, mode: 'abs',
  keys: [
    { t: 0, b: { thigh_l: [5, 0, 0], calf_l: [-10, 0, 0] } },
    { t: o.c * 0.62, b: { ...ARMS_OUT, upperarm_l: [15, 45, 0], spine_01: [4, 0, 12], spine_03: [4, 0, 6], thigh_r: [-o.back, 0, o.yaw * 0.3], calf_r: [-o.knee, 0, 0], foot_r: [-10, 0, 0], thigh_l: [16, 0, 0], calf_l: [-26, 0, 0], foot_l: [10, 0, 0] }, pel: [0, -0.05, 0] },
    { t: o.c, b: { ...ARMS_OUT, spine_01: [o.lean, 0, -6], spine_03: [o.lean * 0.5, 0, -6], thigh_r: [o.hit, 0, o.yaw], calf_r: [-o.hitKnee, 0, 0], foot_r: [-o.toe, 0, 0], thigh_l: [18, 0, 0], calf_l: [-24, 0, 0], foot_l: [8, 0, 0] }, pel: [0, -0.06, 0.03] },
    { t: o.c + (o.end - o.c) * 0.45, b: { ...ARMS_OUT, spine_01: [o.lean + 4, 0, -12], spine_03: [o.lean * 0.5, 0, -8], thigh_r: [o.follow, 0, o.yaw * 0.6], calf_r: [-o.followKnee, 0, 0], foot_r: [-o.toe * 0.6, 0, 0], thigh_l: [10, 0, 0], calf_l: [-14, 0, 0] }, pel: [0, -0.03, 0.06], root: { lift: o.hop || 0 } },
    { t: o.end, b: {} },
  ],
});

const DEFS = {
  pass: kick({ c: 0.16, end: 0.55, back: 32, knee: 70, hit: 26, hitKnee: 14, toe: 4, follow: 48, followKnee: 22, yaw: -34, lean: 6 }),
  shot: kick({ c: 0.2, end: 0.7, back: 48, knee: 100, hit: 32, hitKnee: 8, toe: 38, follow: 82, followKnee: 30, yaw: -6, lean: 10, hop: 0.06 }),
  cross: kick({ c: 0.22, end: 0.7, back: 46, knee: 92, hit: 36, hitKnee: 10, toe: 25, follow: 92, followKnee: 20, yaw: -14, lean: -12, hop: 0.05 }),
  trap: {
    contact: 0.14, dur: 0.42, mode: 'abs',
    keys: [
      { t: 0, b: {} },
      { t: 0.14, b: { thigh_r: [38, 0, -25], calf_r: [-48, 0, 0], foot_r: [-5, 0, 0], thigh_l: [10, 0, 0], calf_l: [-18, 0, 0], ...ARMS_OUT, spine_01: [8, 0, 0] }, pel: [0, -0.05, 0] },
      { t: 0.26, b: { thigh_r: [22, 0, -15], calf_r: [-30, 0, 0], thigh_l: [8, 0, 0], calf_l: [-14, 0, 0], ...ARMS_OUT } },
      { t: 0.42, b: {} },
    ],
  },
  chest: {
    contact: 0.16, dur: 0.5, mode: 'abs',
    keys: [
      { t: 0, b: {} },
      { t: 0.16, b: { spine_01: [-14, 0, 0], spine_03: [-10, 0, 0], neck_01: [12, 0, 0], upperarm_l: [0, 55, 0], upperarm_r: [0, -55, 0], lowerarm_l: [20, 0, 0], lowerarm_r: [20, 0, 0], thigh_l: [12, 0, 0], calf_l: [-22, 0, 0], thigh_r: [12, 0, 0], calf_r: [-22, 0, 0] }, pel: [0, -0.06, -0.04] },
      { t: 0.5, b: {} },
    ],
  },
  header: {
    contact: 0.34, dur: 0.75, mode: 'abs',
    keys: [
      { t: 0, b: {} },
      { t: 0.12, b: { thigh_l: [34, 0, 0], calf_l: [-62, 0, 0], thigh_r: [34, 0, 0], calf_r: [-62, 0, 0], spine_01: [16, 0, 0], upperarm_l: [-30, 20, 0], upperarm_r: [-30, -20, 0] }, pel: [0, -0.16, 0] },
      { t: 0.26, b: { thigh_l: [-6, 0, 0], calf_l: [-30, 0, 0], thigh_r: [12, 0, 0], calf_r: [-50, 0, 0], spine_01: [-14, 0, 0], spine_03: [-10, 0, 0], neck_01: [-12, 0, 0], upperarm_l: [40, 70, 0], upperarm_r: [40, -70, 0], lowerarm_l: [40, 0, 0], lowerarm_r: [40, 0, 0] }, root: { lift: 0.32 } },
      { t: 0.34, b: { thigh_l: [-4, 0, 0], calf_l: [-34, 0, 0], thigh_r: [14, 0, 0], calf_r: [-50, 0, 0], spine_01: [14, 0, 0], spine_03: [12, 0, 0], neck_01: [18, 0, 0], Head: [14, 0, 0], upperarm_l: [20, 60, 0], upperarm_r: [20, -60, 0], lowerarm_l: [30, 0, 0], lowerarm_r: [30, 0, 0] }, root: { lift: 0.4 } },
      { t: 0.5, b: { thigh_l: [10, 0, 0], calf_l: [-24, 0, 0], thigh_r: [10, 0, 0], calf_r: [-24, 0, 0], spine_01: [10, 0, 0], ...ARMS_OUT }, root: { lift: 0.12 } },
      { t: 0.6, b: { thigh_l: [30, 0, 0], calf_l: [-56, 0, 0], thigh_r: [30, 0, 0], calf_r: [-56, 0, 0], spine_01: [12, 0, 0] }, pel: [0, -0.14, 0], root: { lift: 0 } },
      { t: 0.75, b: {} },
    ],
  },
  tackle: {
    contact: 0.22, dur: 0.55, mode: 'abs',
    keys: [
      { t: 0, b: {} },
      { t: 0.22, b: { thigh_r: [62, 0, -18], calf_r: [-8, 0, 0], foot_r: [-12, 0, 0], thigh_l: [34, 0, 0], calf_l: [-60, 0, 0], spine_01: [20, 0, 0], spine_03: [8, 0, 0], ...ARMS_OUT }, pel: [0, -0.2, -0.05] },
      { t: 0.36, b: { thigh_r: [50, 0, -10], calf_r: [-20, 0, 0], thigh_l: [26, 0, 0], calf_l: [-46, 0, 0], spine_01: [16, 0, 0], ...ARMS_OUT }, pel: [0, -0.14, 0] },
      { t: 0.55, b: {} },
    ],
  },
  slide: {
    contact: 0.3, dur: 0.9, mode: 'abs',
    keys: [
      { t: 0, b: {} },
      { t: 0.16, b: { thigh_l: [30, 0, 0], calf_l: [-60, 0, 0], thigh_r: [40, 0, 0], calf_r: [-30, 0, 0], spine_01: [10, 0, 0] }, pel: [0, -0.12, 0], root: { pitch: -20, drop: 0.2 } },
      { t: 0.3, b: { thigh_r: [80, 0, -6], calf_r: [-4, 0, 0], foot_r: [-14, 0, 0], thigh_l: [52, -10, 0], calf_l: [-118, 0, 0], spine_01: [22, 0, 0], spine_03: [12, 0, 0], neck_01: [18, 0, 0], upperarm_l: [-40, 30, 0], lowerarm_l: [10, 0, 0], upperarm_r: [-10, -50, 0] }, root: { pitch: -62, drop: 0.62, fwd: 0.45 } },
      { t: 0.62, b: { thigh_r: [76, 0, -6], calf_r: [-8, 0, 0], thigh_l: [52, -10, 0], calf_l: [-118, 0, 0], spine_01: [24, 0, 0], spine_03: [12, 0, 0], neck_01: [20, 0, 0], upperarm_l: [-40, 30, 0], upperarm_r: [-10, -50, 0] }, root: { pitch: -64, drop: 0.66, fwd: 0.3 } },
      { t: 0.9, b: { thigh_l: [40, 0, 0], calf_l: [-80, 0, 0], thigh_r: [40, 0, 0], calf_r: [-60, 0, 0], spine_01: [20, 0, 0] }, pel: [0, -0.2, 0], root: { pitch: -10, drop: 0.12 } },
    ],
  },
  // patička: zády k bráně, pravá noha kopne patou dozadu
  heel: {
    contact: 0.16, dur: 0.6, mode: 'abs',
    keys: [
      { t: 0, b: {} },
      { t: 0.08, b: { ...ARMS_OUT, thigh_r: [24, 0, 0], calf_r: [-12, 0, 0], thigh_l: [10, 0, 0], calf_l: [-20, 0, 0], spine_01: [6, 0, 0] }, pel: [0, -0.04, 0] },
      { t: 0.16, b: { ...ARMS_OUT, thigh_r: [-30, 0, 4], calf_r: [-30, 0, 0], foot_r: [24, 0, 0], thigh_l: [16, 0, 0], calf_l: [-26, 0, 0], spine_01: [18, 0, 0], spine_03: [8, 0, 0], neck_01: [-14, 8, 0] }, pel: [0, -0.06, 0] },
      { t: 0.32, b: { ...ARMS_OUT, thigh_r: [-20, 0, 0], calf_r: [-24, 0, 0], thigh_l: [12, 0, 0], calf_l: [-20, 0, 0], spine_01: [12, 0, 0], neck_01: [-10, 20, 0] } },
      { t: 0.6, b: {} },
    ],
  },
  // nůžky: zády k bráně odraz, záklon ve vzduchu, pravá noha přes hlavu, dopad na záda a zvednutí
  bicycle: {
    contact: 0.42, dur: 1.6, mode: 'abs',
    keys: [
      { t: 0, b: {} },
      { t: 0.12, b: { thigh_l: [30, 0, 0], calf_l: [-56, 0, 0], thigh_r: [30, 0, 0], calf_r: [-56, 0, 0], spine_01: [10, 0, 0], upperarm_l: [-20, 30, 0], upperarm_r: [-20, -30, 0] }, pel: [0, -0.12, 0] },
      { t: 0.27, b: { thigh_l: [70, 0, 0], calf_l: [30, 0, 0], thigh_r: [-6, 0, 0], calf_r: [-40, 0, 0], spine_01: [-8, 0, 0], neck_01: [14, 0, 0], upperarm_l: [-30, 70, 0], upperarm_r: [-30, -70, 0], lowerarm_l: [20, 0, 0], lowerarm_r: [20, 0, 0] }, root: { pitch: -55, lift: 0.55 } },
      { t: 0.42, b: { thigh_r: [100, 0, 0], calf_r: [104, 0, 0], foot_r: [-20, 0, 0], thigh_l: [4, 0, 0], calf_l: [-28, 0, 0], spine_01: [10, 0, 0], neck_01: [24, 0, 0], Head: [10, 0, 0], upperarm_l: [-50, 75, 0], upperarm_r: [-50, -75, 0], lowerarm_l: [10, 0, 0], lowerarm_r: [10, 0, 0] }, root: { pitch: -118, lift: 0.75 } },
      { t: 0.6, b: { thigh_r: [60, 0, 0], calf_r: [50, 0, 0], thigh_l: [46, 0, 0], calf_l: [20, 0, 0], spine_01: [16, 0, 0], neck_01: [24, 0, 0], upperarm_l: [-10, 70, 0], upperarm_r: [-10, -70, 0] }, root: { pitch: -120, lift: 0.4 } },
      { t: 0.82, b: { thigh_r: [50, 0, 0], calf_r: [-10, 0, 0], thigh_l: [44, 0, 0], calf_l: [-20, 0, 0], spine_01: [10, 0, 0], neck_01: [20, 0, 0], upperarm_l: [20, 60, 0], upperarm_r: [20, -60, 0], lowerarm_l: [30, 0, 0], lowerarm_r: [30, 0, 0] }, root: { pitch: -86, drop: 0.78, fwd: -0.35 } },
      { t: 1.15, b: { thigh_r: [60, 0, 0], calf_r: [-40, 0, 0], thigh_l: [56, 0, 0], calf_l: [-50, 0, 0], spine_01: [16, 0, 0], neck_01: [20, 0, 0], upperarm_l: [40, 40, 0], upperarm_r: [40, -40, 0] }, root: { pitch: -80, drop: 0.78, fwd: -0.35 } },
      { t: 1.4, b: { spine_01: [36, 0, 0], thigh_l: [90, 0, 0], calf_l: [-110, 0, 0], thigh_r: [80, 0, 0], calf_r: [-100, 0, 0], upperarm_l: [40, 0, 0], upperarm_r: [40, 0, 0] }, root: { pitch: -20, drop: 0.45, fwd: -0.2 } },
      { t: 1.6, b: {} },
    ],
  },
  // rybička: hlavička střemhlav vpřed, dopad na břicho a zvednutí
  diveHeader: {
    contact: 0.3, dur: 1.7, mode: 'abs',
    keys: [
      { t: 0, b: {} },
      { t: 0.1, b: { thigh_l: [34, 0, 0], calf_l: [-60, 0, 0], thigh_r: [34, 0, 0], calf_r: [-60, 0, 0], spine_01: [20, 0, 0], upperarm_l: [-20, 20, 0], upperarm_r: [-20, -20, 0] }, pel: [0, -0.16, 0] },
      { t: 0.3, b: { thigh_l: [-8, 0, 0], calf_l: [-20, 0, 0], thigh_r: [-14, 0, 0], calf_r: [-28, 0, 0], spine_01: [-6, 0, 0], neck_01: [-46, 0, 0], Head: [-14, 0, 0], upperarm_l: [70, 30, 0], upperarm_r: [70, -30, 0], lowerarm_l: [20, 0, 0], lowerarm_r: [20, 0, 0] }, root: { pitch: 78, lift: 0.3, fwd: 0.55 } },
      { t: 0.52, b: { thigh_l: [-4, 0, 0], calf_l: [-16, 0, 0], thigh_r: [-8, 0, 0], calf_r: [-22, 0, 0], neck_01: [-30, 0, 0], upperarm_l: [130, 25, 0], upperarm_r: [120, -25, 0], lowerarm_l: [40, 0, 0], lowerarm_r: [50, 0, 0] }, root: { pitch: 86, drop: 0.78, fwd: 1.0 } },
      { t: 1.1, b: { thigh_l: [10, 0, 0], calf_l: [-40, 0, 0], thigh_r: [4, 0, 0], calf_r: [-30, 0, 0], neck_01: [-20, 0, 0], upperarm_l: [90, 25, 0], upperarm_r: [90, -25, 0], lowerarm_l: [90, 0, 0], lowerarm_r: [90, 0, 0] }, root: { pitch: 84, drop: 0.78, fwd: 1.0 } },
      { t: 1.45, b: { spine_01: [36, 0, 0], thigh_l: [90, 0, 0], calf_l: [-110, 0, 0], thigh_r: [10, 0, 0], calf_r: [-95, 0, 0], upperarm_l: [40, 0, 0], upperarm_r: [40, 0, 0] }, root: { pitch: 10, drop: 0.45, fwd: 0.6 } },
      { t: 1.7, b: {} },
    ],
  },
  // faulovaný hráč: zakopne, dopadne na zem, chvíli leží a zvedne se
  fall: {
    contact: 0.45, dur: 2.6, mode: 'abs',
    keys: [
      { t: 0, b: {} },
      { t: 0.18, b: { spine_01: [30, 0, 0], spine_03: [14, 0, 0], upperarm_l: [70, 20, 0], upperarm_r: [80, -20, 0], lowerarm_l: [20, 0, 0], lowerarm_r: [20, 0, 0], thigh_l: [-30, 0, 0], calf_l: [-60, 0, 0], thigh_r: [20, 0, 0], calf_r: [-50, 0, 0] }, root: { pitch: 30, drop: 0.15 } },
      { t: 0.45, b: { upperarm_l: [130, 25, 0], upperarm_r: [120, -25, 0], lowerarm_l: [40, 0, 0], lowerarm_r: [50, 0, 0], neck_01: [-20, 0, 0], thigh_l: [6, 0, 0], calf_l: [-30, 0, 0], thigh_r: [0, 0, 0], calf_r: [-16, 0, 0] }, root: { pitch: 86, drop: 0.78, fwd: 0.3 } },
      { t: 0.9, b: { upperarm_l: [50, 25, 0], upperarm_r: [40, -20, 0], lowerarm_l: [90, 0, 0], lowerarm_r: [80, 0, 0], neck_01: [10, 0, 0], thigh_l: [60, 0, 0], calf_l: [-100, 0, 0], thigh_r: [24, 0, 0], calf_r: [-50, 0, 0] }, root: { pitch: 84, roll: 50, drop: 0.78, fwd: 0.3 } },
      { t: 1.8, b: { upperarm_l: [55, 25, 0], upperarm_r: [44, -20, 0], lowerarm_l: [95, 0, 0], lowerarm_r: [84, 0, 0], neck_01: [14, 0, 0], thigh_l: [70, 0, 0], calf_l: [-110, 0, 0], thigh_r: [30, 0, 0], calf_r: [-60, 0, 0] }, root: { pitch: 84, roll: 54, drop: 0.78, fwd: 0.3 } },
      { t: 2.25, b: { spine_01: [36, 0, 0], thigh_l: [90, 0, 0], calf_l: [-110, 0, 0], thigh_r: [10, 0, 0], calf_r: [-95, 0, 0], upperarm_l: [40, 0, 0], upperarm_r: [40, 0, 0] }, root: { pitch: 10, drop: 0.45 } },
      { t: 2.6, b: {} },
    ],
  },
  // robinzonáda na PRAVOU stranu brankáře (levá zrcadlením)
  dive: {
    contact: 0.42, dur: 1.1, mode: 'abs',
    keys: [
      { t: 0, b: {} },
      { t: 0.12, b: { thigh_l: [30, 0, 0], calf_l: [-56, 0, 0], thigh_r: [30, 0, 0], calf_r: [-56, 0, 0], spine_01: [14, 0, 0], upperarm_l: [30, 30, 0], upperarm_r: [30, -30, 0], lowerarm_l: [30, 0, 0], lowerarm_r: [30, 0, 0] }, pel: [0, -0.14, 0] },
      { t: 0.3, b: { upperarm_r: [10, -150, 0], upperarm_l: [10, 150, 0], lowerarm_l: [6, 0, 0], lowerarm_r: [6, 0, 0], spine_01: [0, -10, 0], spine_03: [0, -8, 0], neck_01: [0, 10, 0], thigh_l: [6, 10, 0], calf_l: [-20, 0, 0], thigh_r: [-6, -6, 0], calf_r: [-6, 0, 0] }, root: { roll: 58, lift: 0.28, side: 0.15 } },
      { t: 0.42, b: { upperarm_r: [14, -158, 0], upperarm_l: [14, 158, 0], lowerarm_l: [4, 0, 0], lowerarm_r: [4, 0, 0], spine_01: [0, -12, 0], spine_03: [0, -8, 0], neck_01: [0, 12, 0], thigh_l: [10, 14, 0], calf_l: [-28, 0, 0], thigh_r: [-4, -8, 0], calf_r: [-4, 0, 0] }, root: { roll: 78, lift: 0.22, side: 0.2 } },
      { t: 0.66, b: { upperarm_r: [30, -140, 0], upperarm_l: [30, 140, 0], lowerarm_l: [40, 0, 0], lowerarm_r: [40, 0, 0], spine_01: [10, -10, 0], thigh_l: [36, 10, 0], calf_l: [-60, 0, 0], thigh_r: [20, 0, 0], calf_r: [-30, 0, 0] }, root: { roll: 86, drop: 0.62, side: 0.1 } },
      { t: 0.86, b: { upperarm_r: [40, -60, 0], upperarm_l: [40, 60, 0], lowerarm_l: [60, 0, 0], lowerarm_r: [60, 0, 0], spine_01: [20, 0, 0], thigh_l: [50, 0, 0], calf_l: [-90, 0, 0], thigh_r: [40, 0, 0], calf_r: [-80, 0, 0] }, root: { roll: 60, drop: 0.5 } },
      { t: 1.1, b: { thigh_l: [30, 0, 0], calf_l: [-50, 0, 0], thigh_r: [30, 0, 0], calf_r: [-50, 0, 0], spine_01: [14, 0, 0] }, pel: [0, -0.12, 0] },
    ],
  },
  catch: {
    contact: 0.2, dur: 0.7, mode: 'abs',
    keys: [
      { t: 0, b: {} },
      { t: 0.2, b: { thigh_l: [22, 0, 0], calf_l: [-40, 0, 0], thigh_r: [22, 0, 0], calf_r: [-40, 0, 0], spine_01: [16, 0, 0], spine_03: [8, 0, 0], upperarm_l: [52, 10, 0], upperarm_r: [52, -10, 0], lowerarm_l: [22, 0, 0], lowerarm_r: [22, 0, 0], hand_l: [20, 0, 0], hand_r: [20, 0, 0] }, pel: [0, -0.1, 0] },
      { t: 0.42, b: { thigh_l: [16, 0, 0], calf_l: [-30, 0, 0], thigh_r: [16, 0, 0], calf_r: [-30, 0, 0], spine_01: [22, 0, 0], spine_03: [10, 0, 0], upperarm_l: [44, 10, 0], upperarm_r: [44, -10, 0], lowerarm_l: [110, 0, 0], lowerarm_r: [110, 0, 0] }, pel: [0, -0.06, 0] },
      { t: 0.7, b: { upperarm_l: [36, 6, 0], upperarm_r: [36, -6, 0], lowerarm_l: [100, 0, 0], lowerarm_r: [100, 0, 0], spine_01: [8, 0, 0] } },
    ],
  },
  catchHigh: {
    contact: 0.2, dur: 0.7, mode: 'abs',
    keys: [
      { t: 0, b: {} },
      { t: 0.2, b: { upperarm_l: [160, 10, 0], upperarm_r: [160, -10, 0], lowerarm_l: [16, 0, 0], lowerarm_r: [16, 0, 0], spine_01: [-8, 0, 0], neck_01: [-14, 0, 0], thigh_l: [10, 0, 0], calf_l: [-20, 0, 0] }, root: { lift: 0.15 } },
      { t: 0.45, b: { upperarm_l: [44, 10, 0], upperarm_r: [44, -10, 0], lowerarm_l: [110, 0, 0], lowerarm_r: [110, 0, 0], spine_01: [16, 0, 0] } },
      { t: 0.7, b: { upperarm_l: [36, 6, 0], upperarm_r: [36, -6, 0], lowerarm_l: [100, 0, 0], lowerarm_r: [100, 0, 0], spine_01: [8, 0, 0] } },
    ],
  },
  // výhoz brankáře zpoza hlavy pravou rukou
  gkThrow: {
    contact: 0.38, dur: 0.76, mode: 'abs',
    keys: [
      { t: 0, b: { upperarm_l: [36, 6, 0], upperarm_r: [36, -6, 0], lowerarm_l: [100, 0, 0], lowerarm_r: [100, 0, 0] } },
      { t: 0.28, b: { upperarm_r: [-70, -70, 0], lowerarm_r: [30, 0, 0], upperarm_l: [70, 20, 0], lowerarm_l: [10, 0, 0], spine_01: [-8, 0, -24], spine_03: [-6, 0, -12], thigh_l: [24, 0, 0], calf_l: [-20, 0, 0], thigh_r: [-10, 0, 0], calf_r: [-20, 0, 0] } },
      { t: 0.38, b: { upperarm_r: [140, -30, 0], lowerarm_r: [10, 0, 0], upperarm_l: [10, 30, 0], spine_01: [14, 0, 16], spine_03: [8, 0, 10], thigh_l: [28, 0, 0], calf_l: [-24, 0, 0], thigh_r: [-16, 0, 0], calf_r: [-30, 0, 0] } },
      { t: 0.56, b: { upperarm_r: [70, -10, 0], upperarm_l: [0, 30, 0], spine_01: [20, 0, 12], thigh_r: [10, 0, 0], calf_r: [-40, 0, 0] } },
      { t: 0.76, b: {} },
    ],
  },
  // vhazování (oběma rukama zpoza hlavy)
  throwIn: {
    contact: 0.38, dur: 0.76, mode: 'abs',
    keys: [
      { t: 0, b: { upperarm_l: [120, 10, 0], upperarm_r: [120, -10, 0], lowerarm_l: [60, 0, 0], lowerarm_r: [60, 0, 0] } },
      { t: 0.26, b: { upperarm_l: [175, 10, 0], upperarm_r: [175, -10, 0], lowerarm_l: [110, 0, 0], lowerarm_r: [110, 0, 0], spine_01: [-16, 0, 0], spine_03: [-10, 0, 0], neck_01: [-10, 0, 0], thigh_l: [20, 0, 0], calf_l: [-24, 0, 0] } },
      { t: 0.38, b: { upperarm_l: [150, 8, 0], upperarm_r: [150, -8, 0], lowerarm_l: [10, 0, 0], lowerarm_r: [10, 0, 0], spine_01: [12, 0, 0], spine_03: [8, 0, 0], thigh_l: [22, 0, 0], calf_l: [-24, 0, 0] } },
      { t: 0.56, b: { upperarm_l: [90, 8, 0], upperarm_r: [90, -8, 0], lowerarm_l: [0, 0, 0], spine_01: [18, 0, 0] } },
      { t: 0.76, b: {} },
    ],
  },
  // aditivní vrstvy (přičítají se k běhu/postoji)
  celebrate: {
    contact: 0, dur: 1.2, loop: true, mode: 'add', mask: /^(spine|neck|Head|clavicle|upperarm|lowerarm|hand)/,
    keys: [
      { t: 0, b: { upperarm_l: [0, 120, 0], upperarm_r: [0, -120, 0], lowerarm_l: [20, 0, 0], lowerarm_r: [20, 0, 0], spine_03: [-10, 0, 0], neck_01: [-14, 0, 0] } },
      { t: 0.6, b: { upperarm_l: [10, 135, 0], upperarm_r: [10, -135, 0], lowerarm_l: [30, 0, 0], lowerarm_r: [30, 0, 0], spine_03: [-14, 0, 0], neck_01: [-18, 0, 0] } },
      { t: 1.2, b: { upperarm_l: [0, 120, 0], upperarm_r: [0, -120, 0], lowerarm_l: [20, 0, 0], lowerarm_r: [20, 0, 0], spine_03: [-10, 0, 0], neck_01: [-14, 0, 0] } },
    ],
  },
  // kapitán zvedá trofej: nad hlavu, chvíli drží, spustí k hrudi a znovu nahoru (trofej drží render mezi dlaněmi)
  lift: {
    contact: 0, dur: 2.6, loop: true, mode: 'add', mask: /^(spine|neck|Head|clavicle|upperarm|lowerarm|hand)/,
    keys: [
      { t: 0, b: { upperarm_l: [34, 150, 0], upperarm_r: [34, -150, 0], lowerarm_l: [45, 0, 0], lowerarm_r: [45, 0, 0], spine_03: [-6, 0, 0], neck_01: [-12, 0, 0] } },
      { t: 0.5, b: { upperarm_l: [30, 172, 0], upperarm_r: [30, -172, 0], lowerarm_l: [-30, 0, 0], lowerarm_r: [-30, 0, 0], spine_03: [-12, 0, 0], neck_01: [-22, 0, 0] } },
      { t: 1.9, b: { upperarm_l: [32, 174, 0], upperarm_r: [32, -174, 0], lowerarm_l: [-30, 0, 0], lowerarm_r: [-30, 0, 0], spine_03: [-14, 0, 0], neck_01: [-24, 0, 0] } },
      { t: 2.6, b: { upperarm_l: [34, 150, 0], upperarm_r: [34, -150, 0], lowerarm_l: [45, 0, 0], lowerarm_r: [45, 0, 0], spine_03: [-6, 0, 0], neck_01: [-12, 0, 0] } },
    ],
  },
  gkReady: {
    contact: 0, dur: 1, loop: true, mode: 'add',
    keys: [
      { t: 0, b: { thigh_l: [26, 8, 0], calf_l: [-46, 0, 0], foot_l: [18, 0, 0], thigh_r: [26, -8, 0], calf_r: [-46, 0, 0], foot_r: [18, 0, 0], spine_01: [18, 0, 0], neck_01: [-12, 0, 0], upperarm_l: [26, 34, 0], upperarm_r: [26, -34, 0], lowerarm_l: [36, 0, 0], lowerarm_r: [36, 0, 0] }, pel: [0, -0.13, -0.03] },
      { t: 1, b: { thigh_l: [26, 8, 0], calf_l: [-46, 0, 0], foot_l: [18, 0, 0], thigh_r: [26, -8, 0], calf_r: [-46, 0, 0], foot_r: [18, 0, 0], spine_01: [18, 0, 0], neck_01: [-12, 0, 0], upperarm_l: [26, 34, 0], upperarm_r: [26, -34, 0], lowerarm_l: [36, 0, 0], lowerarm_r: [36, 0, 0] }, pel: [0, -0.13, -0.03] },
    ],
  },
  // míč v rukou brankáře (horní polovina)
  hold: {
    contact: 0, dur: 1, loop: true, mode: 'add', mask: /^(clavicle|upperarm|lowerarm|hand)/,
    keys: [
      { t: 0, b: { upperarm_l: [36, -14, 0], upperarm_r: [36, 14, 0], lowerarm_l: [96, 0, 0], lowerarm_r: [96, 0, 0] } },
      { t: 1, b: { upperarm_l: [36, -14, 0], upperarm_r: [36, 14, 0], lowerarm_l: [96, 0, 0], lowerarm_r: [96, 0, 0] } },
    ],
  },
};
export const CLIP_NAMES = Object.keys(DEFS);

function mirrorName(n) { return n.endsWith('_r') ? `${n.slice(0, -2)}_l` : n.endsWith('_l') ? `${n.slice(0, -2)}_r` : n; }
function mirrorDef(def) {
  return {
    ...def,
    keys: def.keys.map((k) => {
      const b = {}; Object.entries(k.b || {}).forEach(([n, [p, r, y]]) => { b[mirrorName(n)] = [p, -r, -y]; });
      const root = k.root ? { ...k.root, roll: -(k.root.roll || 0), side: -(k.root.side || 0) } : undefined;
      return { ...k, b, pel: k.pel ? [-k.pel[0], k.pel[1], k.pel[2]] : undefined, root };
    }),
  };
}

/**
 * Připraví klipy pro danou šablonu postavy. `bones` = pole kostí šablony v základní póze (už nastavené),
 * `modelRoot` = kořen šablony (prostor postavy).
 */
export function buildPoseClips(bones, modelRoot) {
  modelRoot.updateMatrixWorld(true);
  const rootInv = modelRoot.getWorldQuaternion(new THREE.Quaternion()).invert();
  const byName = {}; bones.forEach((b) => { byName[b.name] = b; });
  const Qw = {}; const base = {}; const parentInv = {};
  bones.forEach((b) => {
    Qw[b.name] = rootInv.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion()));
    base[b.name] = b.quaternion.clone();
    parentInv[b.name] = b.parent ? rootInv.clone().multiply(b.parent.getWorldQuaternion(new THREE.Quaternion())).invert() : new THREE.Quaternion();
  });
  const pelvisBase = byName.pelvis ? byName.pelvis.position.clone() : new THREE.Vector3();
  const tq = new THREE.Quaternion();
  // odchylka v prostoru postavy → místní odchylka kosti (konjugace základní orientací)
  const localDelta = (name, [p0, r, y]) => {
    // kosti mířící vzhůru (trup, krk, hlava): + = předklon; končetiny mířící dolů: + = švih vpřed
    const p = /^(spine|neck|Head|pelvis)/.test(name) ? -p0 : p0;
    const d =new THREE.Quaternion().setFromAxisAngle(AX.y, (y || 0) * D)
      .multiply(tq.setFromAxisAngle(AX.r, (r || 0) * D))
      .multiply(new THREE.Quaternion().setFromAxisAngle(AX.p, (p || 0) * D));
    const q = Qw[name];
    return q.clone().invert().multiply(d).multiply(q);
  };
  const compile = (def) => {
    const names = new Set();
    def.keys.forEach((k) => Object.keys(k.b || {}).forEach((n) => { if (byName[n]) names.add(n); }));
    const all = bones.map((b) => b.name).filter((n) => !/(index|middle|ring|pinky|thumb|leaf|^root$)/.test(n));
    const list = def.mode === 'abs' ? all : [...names];
    const keys = def.keys.map((k) => {
      const q = {};
      list.forEach((n) => { q[n] = k.b && k.b[n] ? localDelta(n, k.b[n]) : new THREE.Quaternion(); });
      const pel = new THREE.Vector3(...(k.pel || [0, 0, 0]));
      if (k.pel && parentInv.pelvis) pel.applyQuaternion(parentInv.pelvis);
      return { t: k.t, q, pel, root: { roll: 0, pitch: 0, lift: 0, drop: 0, fwd: 0, side: 0, ...(k.root || {}) } };
    });
    return { ...def, bones: list.filter((n) => !def.mask || def.mask.test(n)), keys };
  };
  const clips = {};
  Object.entries(DEFS).forEach(([name, def]) => {
    clips[name] = compile(def);
    clips[`${name}_L`] = compile(mirrorDef(def));
  });
  return { clips, base, pelvisBase };
}

const smooth = (x) => x * x * (3 - 2 * x);
const tmpQ = new THREE.Quaternion();
const outRoot = { roll: 0, pitch: 0, lift: 0, drop: 0, fwd: 0, side: 0 };
/**
 * Vyhodnotí klip v čase t a přimíchá ho do kostí s vahou w. `kit` = výsledek buildPoseClips, `bones` = kosti instance (podle jména).
 * Vrací procedurální pohyb kořene (roll, pitch, lift, drop, fwd, side) už vynásobený vahou.
 */
export function applyPoseClip(kit, clip, t, w, boneMap) {
  const ks = clip.keys;
  let tt = clip.loop ? ((t % clip.dur) + clip.dur) % clip.dur : Math.max(0, Math.min(clip.dur, t));
  let i = 0; while (i < ks.length - 2 && tt > ks[i + 1].t) i++;
  const a = ks[i]; const b = ks[Math.min(i + 1, ks.length - 1)];
  const f = b.t > a.t ? smooth(Math.max(0, Math.min(1, (tt - a.t) / (b.t - a.t)))) : 0;
  clip.bones.forEach((n) => {
    const bone = boneMap[n]; if (!bone) return;
    tmpQ.copy(a.q[n]).slerp(b.q[n], f);
    if (clip.mode === 'abs') {
      const target = kit.base[n].clone().multiply(tmpQ);
      bone.quaternion.slerp(target, w);
    } else {
      if (w < 1) tmpQ.slerp(IDENT, 1 - w);
      bone.quaternion.multiply(tmpQ);
    }
  });
  const pel = boneMap.pelvis;
  if (pel && (a.pel.lengthSq() > 0 || b.pel.lengthSq() > 0)) {
    const dx = a.pel.x + (b.pel.x - a.pel.x) * f; const dy = a.pel.y + (b.pel.y - a.pel.y) * f; const dz = a.pel.z + (b.pel.z - a.pel.z) * f;
    pel.position.x += dx * w; pel.position.y += dy * w; pel.position.z += dz * w;
  }
  Object.keys(outRoot).forEach((k) => { outRoot[k] = (a.root[k] + (b.root[k] - a.root[k]) * f) * w; });
  return outRoot;
}
const IDENT = new THREE.Quaternion();

/** Čas v klipu podle uplynulého času akce: dotyk míče zarovnaný na `wind` ze simulace, zbytek natažený na `dur`. */
export function clipTime(clip, elapsed, wind, dur) {
  if (clip.loop) return elapsed;
  const c = clip.contact;
  if (wind != null && wind > 0 && c > 0) {
    if (elapsed <= wind) return (elapsed / wind) * c;
    const rest = Math.max(0.05, (dur || clip.dur) - wind);
    return c + ((elapsed - wind) / rest) * (clip.dur - c);
  }
  return (elapsed / Math.max(0.05, dur || clip.dur)) * clip.dur;
}
