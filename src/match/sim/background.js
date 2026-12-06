/* Zápas běží dál i ve skryté kartě nebo okně.
   Prohlížeč ve skryté (nebo zakryté) kartě zastaví requestAnimationFrame, a s ním i simulaci
   (a tím celý zápas). Tenhle časovač pak simulaci posouvá sám, bez kreslení. Pozná to podle toho,
   že kreslení (frame) dlouho nepřišlo; na document.hidden se nedá spolehnout (zakryté okno, panel),
   a když kreslení běží, časovač nic nedělá, takže se simulace nikdy nekrokuje dvakrát.
   Časovače na pozadí prohlížeč zpomalí (1× za sekundu, po čase i 1× za minutu), proto se dohání
   skutečně uplynulý čas po krocích 0,1 s. Když simulace dohraje fázi a čeká na další minutu z jsx
   (setState), pokračuje se hned po jejím doručení přes MessageChannel, který se na pozadí nebrzdí. */
const STALL_MS = 700; // tak dlouho bez snímku = kreslení stojí
const MAX_DEBT = 120; // s: víc najednou nedoháníme (např. po uspání počítače)
const MAX_STEPS = 1500; // kroků v jednom běhu, ať se karta nezasekne
const MAX_RETRY = 40; // kolikrát hned zkusit, jestli už dorazila další minuta

/**
 * @param {object} o
 * @param {(dt:number) => void} o.step   jeden krok simulace bez kreslení (včetně sync se zápasem)
 * @param {() => boolean} o.waiting      true, když simulace dohrála fázi a čeká na další minutu z jsx
 * @param {() => any} o.version          objekt zápasu z jsx (mění se s každou minutou)
 * @param {() => boolean} o.active       false = zápas stojí (pauza, konec), čas se nenačítá
 * @returns {{ frame: () => void, stop: () => void }} frame() volá smyčka kreslení v každém snímku
 */
export function runWhileHidden({ step, waiting, version, active }) {
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  if (typeof setInterval === 'undefined') return { frame() {}, stop() {} };
  let lastFrame = now();
  let last = now();
  let debt = 0;
  let stopped = false;
  let waitVer = null; // verze zápasu, při které simulace čeká na další minutu
  let retry = 0;
  let ch = null;
  const again = () => { if (ch && retry < MAX_RETRY) { retry++; ch.port2.postMessage(0); } };
  const run = () => {
    if (stopped) return;
    const t = now();
    // počítá se jen čas od posledního snímku: co odehrálo kreslení, se nedohání
    const el = (t - Math.max(last, lastFrame)) / 1000; last = t;
    const stalled = t - lastFrame > STALL_MS;
    if (!stalled || !active()) { debt = 0; waitVer = null; return; }
    debt = Math.min(MAX_DEBT, debt + Math.max(0, el));
    if (waitVer !== null) {
      if (version() === waitVer) { if (debt > 0.02) again(); return; }
      waitVer = null;
    }
    retry = 0;
    let n = 0;
    while (debt > 0.02 && n++ < MAX_STEPS) {
      const d = Math.min(0.1, debt);
      step(d); debt -= d;
      if (waiting()) { waitVer = version(); break; }
    }
    if (waitVer !== null && debt > 0.02) again();
  };
  try { ch = new MessageChannel(); ch.port1.onmessage = run; } catch (e) { ch = null; }
  const timer = setInterval(run, 250);
  return {
    frame() { lastFrame = now(); debt = 0; waitVer = null; },
    stop() { stopped = true; clearInterval(timer); if (ch) { ch.port1.onmessage = null; ch.port1.close(); } },
  };
}
