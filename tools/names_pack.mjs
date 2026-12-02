// Osobní balíček se skutečnými jmény klubů, soutěží a hráčů (+ loga a fotky z dalších balíčků).
// Zdroj: data/realita/realita-map.json (není v gitu). Výstup: data/pack/pro-postup-skutecna-jmena.json (není v gitu).
// Spuštění: node tools/names_pack.mjs [další-balíček.json ...]   (bez argumentů přibalí všechny data/pack/*-balicek*.json a loga-*.json)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MAP = path.join(ROOT, 'data/realita/realita-map.json');
const OUT = path.join(ROOT, 'data/pack/pro-postup-skutecna-jmena.json');
if (!fs.existsSync(MAP)) { console.error('Chybí data/realita/realita-map.json – skutečná data jsou jen u tebe v počítači.'); process.exit(1); }

const packKey = (name) => String(name || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); // stejné jako ve hře
const m = JSON.parse(fs.readFileSync(MAP, 'utf8'));
const players = {};
Object.entries(m.players).forEach(([k, real]) => { const fict = k.slice(k.indexOf('|') + 1); if (fict !== real) players[packKey(fict)] = real; });

// stejné slučování jako mergePack ve hře: pozdější balíček doplní/přepíše položky
const merge = (x, y) => { const o = { ...(x || {}) }; Object.entries(y || {}).forEach(([k, v]) => { o[k] = v && typeof v === 'object' && !Array.isArray(v) && typeof o[k] === 'object' ? { ...o[k], ...v } : v; }); return o; };
const args = process.argv.slice(2);
const extra = args.length ? args : fs.readdirSync(path.join(ROOT, 'data/pack'))
  .filter((f) => /\.json$/.test(f) && f !== path.basename(OUT) && /balicek|loga-/.test(f)).map((f) => path.join('data/pack', f));
const pack = { format: 'fotbalovy-manazer-pack', v: 1, meta: { name: 'PRO POSTUP! skutečná jména (osobní)', credits: [] }, comps: {}, leagues: {}, clubs: {}, players: {} };
extra.forEach((f) => {
  const p = JSON.parse(fs.readFileSync(path.resolve(ROOT, f), 'utf8'));
  if (p.format !== pack.format) { console.log('přeskočeno (není balíček):', f); return; }
  ['comps', 'leagues', 'clubs', 'players'].forEach((k) => { pack[k] = merge(pack[k], p[k]); });
  pack.meta.credits.push(...((p.meta && p.meta.credits) || []));
  console.log('přibaleno:', f);
});
pack.names = { clubs: m.clubs, leagues: m.leagues, players };
fs.writeFileSync(OUT, JSON.stringify(pack));
console.log(`Hotovo: ${path.relative(ROOT, OUT)} (${(fs.statSync(OUT).size / 1048576).toFixed(1)} MB): ${Object.keys(m.clubs).length} klubů, ${Object.keys(m.leagues).length} soutěží, ${Object.keys(players).length} hráčů, ${Object.keys(pack.clubs).length} log, ${Object.keys(pack.players).length} fotek.`);
