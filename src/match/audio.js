/* Zvuk stadionu syntetizovaný přes Web Audio (bez souborů):
   - dav: šum + „hlasové“ formantové pásmo, hlasitost a barva podle nadšení (šance = „ooo“, gól = řev, zahozená šance = „ach“),
   - chorály: buben + rytmické tleskání tisíců rukou v klidných pasážích,
   - píšťalka rozhodčího (s trylkem), kop do míče (síla podle rychlosti), šustnutí sítě.
   Všechno jde přes jeden master s kompresorem; ztlumení se pamatuje v prohlížeči. */

const KEY = 'fm-match-sound';
export const soundPref = {
  get() { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } },
  set(on) {
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* nic */ }
    try { window.dispatchEvent(new CustomEvent('fm-sound', { detail: on })); } catch (e) { /* nic */ }
  },
};

/** size = velikost publika 0–1 (vesnice ~0.12, velký stadion 1) */
export function createMatchAudio({ size = 1 } = {}) {
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  const ctx = new AC();
  const master = ctx.createGain(); master.gain.value = soundPref.get() ? 0.9 : 0;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
  master.connect(comp).connect(ctx.destination);

  // růžový šum (4 s, smyčka)
  const noiseBuf = (() => {
    const n = ctx.sampleRate * 4; const b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let b0 = 0; let b1 = 0; let b2 = 0;
      for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0527; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
    }
    return b;
  })();
  const whiteBuf = (() => { const n = ctx.sampleRate; const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; })();
  const loop = (buf, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.loopStart = Math.random(); s.start(0, Math.random() * 3); return s; };

  // ——— dav ———
  const crowdBus = ctx.createGain(); crowdBus.gain.value = 1; crowdBus.connect(master);
  // podklad: široké pásmo
  const bedF = ctx.createBiquadFilter(); bedF.type = 'bandpass'; bedF.frequency.value = 700; bedF.Q.value = 0.5;
  const bed = ctx.createGain(); bed.gain.value = 0.18;
  loop(noiseBuf).connect(bedF).connect(bed).connect(crowdBus);
  // „hlasy“: formanty s pomalu se měnící hlasitostí → šum davu místo větru
  const voices = [380, 820, 1350, 2400].map((f, i) => {
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 4.5;
    const g = ctx.createGain(); g.gain.value = 0.0;
    loop(noiseBuf, 0.97 + i * 0.02).connect(bp).connect(g).connect(crowdBus);
    return { g, bp, f, ph: Math.random() * 10 };
  });
  // řev (gól / velká šance): jasnější, hlasitější vrstva
  const roarF = ctx.createBiquadFilter(); roarF.type = 'lowpass'; roarF.frequency.value = 900;
  const roar = ctx.createGain(); roar.gain.value = 0;
  loop(noiseBuf, 1.03).connect(roarF).connect(roar).connect(crowdBus);
  // „ooo“ / „ach“: zpívaná samohláska (formant) se sklouznutím výšky
  const oohF1 = ctx.createBiquadFilter(); oohF1.type = 'bandpass'; oohF1.frequency.value = 450; oohF1.Q.value = 6;
  const oohF2 = ctx.createBiquadFilter(); oohF2.type = 'bandpass'; oohF2.frequency.value = 900; oohF2.Q.value = 6;
  const ooh = ctx.createGain(); ooh.gain.value = 0;
  const oohSrc = loop(noiseBuf, 1.0); oohSrc.connect(oohF1).connect(ooh); oohSrc.connect(oohF2).connect(ooh); ooh.connect(crowdBus);

  const now = () => ctx.currentTime;
  const ramp = (param, v, t) => { const n0 = now(); param.cancelScheduledValues(n0); param.setValueAtTime(param.value, n0); param.linearRampToValueAtTime(v, n0 + t); };

  // ——— jednorázové zvuky ———
  const burst = (dur, { f = 1000, type = 'bandpass', q = 1, gain = 0.5, at = 0, attack = 0.002, pan = 0, dest = master, rate = 1 } = {}) => {
    const t0 = now() + at;
    const s = ctx.createBufferSource(); s.buffer = whiteBuf; s.playbackRate.value = rate;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let out = g;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
    s.connect(fl).connect(g); out.connect(dest);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.05);
  };
  const tone = (f0, f1, dur, { gain = 0.5, at = 0, type = 'sine', pan = 0 } = {}) => {
    const t0 = now() + at;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let out = g;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
    o.connect(g); out.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  };
  /** kop: power 0–1 (přihrávka ~0.4, střela 1), pan −1…1, vol = útlum vzdáleností */
  const kick = (power, pan = 0, vol = 1) => {
    const p = Math.max(0.15, Math.min(1, power));
    tone(140 + p * 40, 55, 0.09 + p * 0.05, { gain: 0.55 * p * vol, pan });
    burst(0.05 + p * 0.03, { f: 900 + p * 900, type: 'lowpass', gain: 0.5 * p * vol, pan });
  };
  /** píšťalka: n = počet hvizdů (3 = konec poločasu), long = delší tón */
  const whistle = (n = 1, long = false) => {
    for (let k = 0; k < n; k++) {
      const t0 = now() + k * (long ? 0.85 : 0.32); const dur = long ? 0.7 : k === n - 1 ? 0.42 : 0.2;
      const o1 = ctx.createOscillator(); o1.frequency.value = 3150; const o2 = ctx.createOscillator(); o2.frequency.value = 3260;
      const trill = ctx.createOscillator(); trill.frequency.value = 27; const tg = ctx.createGain(); tg.gain.value = 0.35;
      const am = ctx.createGain(); am.gain.value = 0.65; trill.connect(tg).connect(am.gain);
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.13, t0 + 0.015); g.gain.setValueAtTime(0.13, t0 + dur - 0.04); g.gain.linearRampToValueAtTime(0, t0 + dur);
      o1.connect(am); o2.connect(am); am.connect(g).connect(master);
      [o1, o2, trill].forEach((o) => { o.start(t0); o.stop(t0 + dur + 0.05); });
    }
  };
  const net = (vol = 1) => { burst(0.45, { f: 3500, type: 'highpass', gain: 0.22 * vol, attack: 0.03 }); burst(0.25, { f: 400, type: 'lowpass', gain: 0.3 * vol }); };
  // tleskání tisíců rukou: jeden úder = desítky krátkých šumů s rozptylem
  const clapHit = (at, gain) => {
    for (let i = 0; i < 26; i++) burst(0.045, { f: 1200 + Math.random() * 1400, q: 1.2, gain: gain * (0.4 + Math.random() * 0.6), at: at + Math.random() * 0.05, pan: Math.random() * 1.6 - 0.8, dest: crowdBus });
  };
  const drum = (at, gain) => { const t = now() + at; const o = ctx.createOscillator(); o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.22); const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(g).connect(crowdBus); o.start(t); o.stop(t + 0.4); };

  // jednotlivý výkřik („hej!“, „do toho!“): pila přes dva formanty, výška a délka náhodně
  const shout = (at = 0, gain = 0.12) => {
    const t0 = now() + at; const f0 = 120 + Math.random() * 120; const dur = 0.28 + Math.random() * 0.45;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0 * 0.9, t0); o.frequency.linearRampToValueAtTime(f0 * 1.25, t0 + dur * 0.35); o.frequency.linearRampToValueAtTime(f0 * 0.8, t0 + dur);
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 600 + Math.random() * 250; f1.Q.value = 5;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1050 + Math.random() * 400; f2.Q.value = 6;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + 0.04); g.gain.setValueAtTime(gain, t0 + dur * 0.6); g.gain.linearRampToValueAtTime(0, t0 + dur);
    let out = g;
    if (ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = Math.random() * 1.6 - 0.8; g.connect(pn); out = pn; }
    o.connect(f1).connect(g); o.connect(f2).connect(g); out.connect(crowdBus);
    o.start(t0); o.stop(t0 + dur + 0.05);
  };
  // řídký potlesk malého publika
  const applause = (secs, hands) => { for (let i = 0; i < secs * 7; i++) { const at = i / 7 + Math.random() * 0.1; for (let k = 0; k < hands; k++) burst(0.04, { f: 1300 + Math.random() * 1500, q: 1.2, gain: 0.05 + Math.random() * 0.05, at: at + Math.random() * 0.12, pan: Math.random() * 1.6 - 0.8, dest: crowdBus }); } };
  const small = size < 0.6;
  let nextShout = 0;

  // ——— stav davu ———
  let level = 0.25; let lastChant = 0; let chantUntil = 0; let nextBeat = 0; let beatI = 0;
  /**
   * Volá se každý snímek. hype = { home, away } 0–1 (jako crowd.js), event = 'goalHome'|'goalAway'|'miss'|null, dt s
   */
  const update = (dt, hype, opts = {}) => {
    const h = Math.max(hype.home, hype.away * 0.6);
    level += (h - level) * Math.min(1, dt * (h > level ? 3 : 0.6));
    const tt = now();
    const sz = Math.pow(size, 0.8);
    bed.gain.value = (0.14 + level * 0.32) * sz;
    bedF.frequency.value = 600 + level * 700;
    voices.forEach((v) => { v.ph += dt * (0.35 + Math.random() * 0.2); v.g.gain.value = (0.05 + level * 0.18) * (0.6 + 0.4 * Math.sin(v.ph)) * sz; });
    const r = Math.max(0, (level - 0.55) / 0.45);
    roar.gain.value = r * 0.75 * sz; roarF.frequency.value = 800 + r * 1800;
    // chorál s bubnem v klidu
    // malé publikum: jednotlivé výkřiky místo hučení davu
    if (small && !opts.quiet && tt > nextShout) {
      shout(0, 0.08 + level * 0.1);
      if (level > 0.5 && Math.random() < 0.6) shout(0.15 + Math.random() * 0.3, 0.1);
      nextShout = tt + (level > 0.5 ? 0.5 + Math.random() * 1.2 : 2.5 + Math.random() * 5);
    }
    if (!small && !opts.quiet && level < 0.3 && tt > chantUntil + 25 && Math.random() < dt / 18) { chantUntil = tt + 10 + Math.random() * 8; nextBeat = tt; beatI = 0; lastChant = tt; }
    if (!opts.quiet && tt < chantUntil && tt >= nextBeat) {
      // rytmus: buch – buch – tlesk tlesk tlesk (pauza)
      const pat = [1, 1, 2, 2, 2, 0];
      const k = pat[beatI % pat.length];
      if (k === 1) drum(0, 0.5);
      if (k === 2) clapHit(0, 0.07);
      beatI++; nextBeat = tt + 0.36;
    }
    return lastChant;
  };
  const event = (ev, opts = {}) => {
    const og = 0.32 * Math.pow(size, 0.6);
    if (ev === 'chance') { ramp(ooh.gain, og, 0.6); oohF1.frequency.setTargetAtTime(520, now(), 0.4); setTimeout(() => ramp(ooh.gain, 0, 1.2), 1400); }
    if (ev === 'miss') { ramp(ooh.gain, og * 1.25, 0.15); oohF1.frequency.setValueAtTime(620, now()); oohF1.frequency.setTargetAtTime(330, now(), 0.5); setTimeout(() => ramp(ooh.gain, 0, 1.4), 900); }
    if (ev === 'goal') {
      level = Math.max(level, opts.home ? 1 : 0.5); chantUntil = 0;
      if (small) { const n = opts.home ? 6 : 2; for (let i = 0; i < n; i++) shout(Math.random() * 1.2, 0.16); applause(opts.home ? 3 : 1.5, Math.max(2, Math.round(size * 30))); }
    }
  };
  const setMuted = (m) => { master.gain.setTargetAtTime(m ? 0 : 0.9, now(), 0.05); };
  const setPaused = (p) => { if (p && ctx.state === 'running') ctx.suspend(); else if (!p && ctx.state === 'suspended') ctx.resume().catch(() => {}); };
  const dispose = () => { try { ctx.close(); } catch (e) { /* nic */ } };
  return { ctx, update, event, kick, whistle, net, setMuted, setPaused, dispose };
}
