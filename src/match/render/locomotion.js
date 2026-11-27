/* Lokomoce: idle / chůze / klus / sprint z Universal Animation Library, váhy podle skutečné rychlosti
   a společná fáze kroku (nohy neklouzou: fáze postupuje o rychlost / délka cyklu).
   Délky cyklů změřené z root-motion verze knihovny: chůze 1,3 m / 1,333 s, klus 5,0 m / 0,933 s, sprint 5,5 m / 0,667 s. */
import * as THREE from 'three';

const GAITS = [
  { name: 'Walk_Loop', v: 1.0, len: 1.3 },
  { name: 'Jog_Fwd_Loop', v: 4.2, len: 5.0 },
  { name: 'Sprint_Loop', v: 7.6, len: 5.5 },
];

export function createLocomotion(mixer, clips, rng = Math.random) {
  const idle = mixer.clipAction(clips.Idle_Loop); idle.play();
  const gaits = GAITS.map((g) => {
    const a = mixer.clipAction(clips[g.name]); a.play(); a.setEffectiveWeight(0); a.timeScale = 0;
    return { ...g, a, dur: clips[g.name].duration };
  });
  idle.timeScale = 0.9 + rng() * 0.2; idle.time = rng() * clips.Idle_Loop.duration;
  let phase = rng(); let sv = 0; // vyhlazená rychlost
  const w = [0, 0, 0, 0];
  /** speed m/s (vodorovná), back = běh pozpátku (−1…1), dt s. Vrací celkovou váhu pohybu (0 = stojí). */
  const update = (dt, speed, back = 0) => {
    sv += (speed - sv) * Math.min(1, dt * 10);
    const s = Math.max(0, sv);
    // váhy: idle → chůze (0.15–1.0), chůze → klus (1.6–3.4), klus → sprint (5.4–7.2)
    const mv = THREE.MathUtils.clamp((s - 0.15) / 0.85, 0, 1);
    const wj = THREE.MathUtils.clamp((s - 1.6) / 1.8, 0, 1);
    const ws = THREE.MathUtils.clamp((s - 5.4) / 1.8, 0, 1);
    w[0] = 1 - mv; w[1] = mv * (1 - wj); w[2] = mv * wj * (1 - ws); w[3] = mv * wj * ws;
    // délka cyklu = vážený průměr (jen pohybové chody)
    const wm = w[1] + w[2] + w[3];
    const len = wm > 1e-4 ? (w[1] * GAITS[0].len + w[2] * GAITS[1].len + w[3] * GAITS[2].len) / wm : GAITS[0].len;
    // pomalý klus: kratší krok, ať kadence neklesne pod přirozenou míru
    const lenAdj = Math.min(len, Math.max(1.3, s * 0.95));
    const dir = back > 0.5 ? -1 : 1;
    if (s > 0.05) phase = (phase + dir * (s / lenAdj) * dt + 1) % 1;
    idle.setEffectiveWeight(w[0]);
    gaits.forEach((g, i) => { g.a.setEffectiveWeight(w[i + 1]); g.a.time = phase * g.dur; });
    return wm;
  };
  return { update, get phase() { return phase; } };
}
