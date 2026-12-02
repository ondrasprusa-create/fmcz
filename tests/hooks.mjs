// React hook za předčasným returnem komponenty = černá obrazovka (stalo se po výkopu zápasu). Projde jsx a nahlásí ho.
import fs from 'node:fs';
let errs = 0; let comps = 0;
for (const f of ['../fotbalovy-manazer.jsx', '../src/match/MatchPitch3D.jsx']) {
  let name = null; let ret = null;
  fs.readFileSync(new URL(f, import.meta.url), 'utf8').split('\n').forEach((l, i) => {
    const m = /^(?:export default )?function ([A-Z]\w*)\(/.exec(l);
    if (m) { name = m[1]; ret = null; comps++; return; }
    if (/^}/.test(l)) { name = null; return; }
    if (!name || !/^ {2}\S/.test(l)) return;
    if (ret && /(^|[^\w.])use[A-Z]\w*\(/.test(l.replace(/\/\/.*$/, ''))) { errs++; console.log(`CHYBA: ${name}, řádek ${i + 1}: hook až za return na řádku ${ret}`); }
    if (/^ {2}if \(.*\breturn\b/.test(l)) ret = ret || i + 1;
  });
}
console.log(`komponent ${comps}`); console.log(errs ? `${errs} chyb` : 'OK – 0 chyb'); process.exit(errs ? 1 : 0);
