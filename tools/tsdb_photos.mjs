// Fotky hráčů z TheSportsDB (veřejný testovací klíč „123“, ~30 dotazů/min) → data/pack/fotky-tsdb-osobni.json
// Jen osobní balíček (licence fotek není volná) – data/pack/ je v .gitignore.
// Spuštění: ./tests/build-engine.sh && node tools/tsdb_photos.mjs   (průběh se ukládá, jde přerušit a pustit znovu)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const E = await import(path.join(ROOT, 'tests/engine.mjs'));
const OUT = path.join(ROOT, 'data/pack/fotky-tsdb-osobni.json');
const CACHE = path.join(ROOT, 'data/pack/tsdb-cache.json');
const TMP = path.join(ROOT, 'data/pack/.tsdb-tmp'); fs.mkdirSync(TMP, { recursive: true });
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : { q: {}, img: {} };
const save = () => fs.writeFileSync(CACHE, JSON.stringify(cache));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const API = 'https://www.thesportsdb.com/api/v1/json/123';
let gap = 3200; // ms mezi dotazy, při omezení se prodlouží
const FAIL = Symbol('fail');
async function get(url, as = 'json') {
  for (let i = 0; i < 8; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'fotbalovy-manazer-pack/1.0' } });
      if (r.status === 429) { const ra = +(r.headers.get('retry-after') || 60); gap = Math.min(8000, gap + 400); console.log(`  server žádá pauzu ${ra} s (nový odstup ${gap} ms)`); await sleep((ra + 3) * 1000); continue; }
      if (!r.ok) return null;
      return as === 'json' ? await r.json() : Buffer.from(await r.arrayBuffer());
    } catch { await sleep(3000 * (i + 1)); }
  }
  return FAIL;
}
const tierOf = (id) => { const L = E.LEAGUE_DEFS.find((x) => (E.INITIAL_LEAGUES[x.id] || []).includes(id)); return L ? L.tier : 9; };
const wanted = [];
const add = (src, filt = () => true) => Object.entries(src).forEach(([cid, rows]) => { if (!filt(cid)) return; rows.split(';').forEach((r) => { const n = r.split('|')[0]; if (n) wanted.push({ n, cid }); }); });
add(E.EURO_SQUADS); add(E.WORLD_STARS); add(E.REAL_SQUADS, (cid) => tierOf(cid) <= 2);
const uniq = [...new Map(wanted.map((w) => [norm(w.n), w])).values()];
console.log(`Hráčů ke hledání: ${uniq.length}`);
let i = 0;
for (const w of uniq) {
  const k = norm(w.n);
  i++;
  if (k in cache.q) continue;
  const j = await get(`${API}/searchplayers.php?p=${encodeURIComponent(w.n.replace(/ /g, '_'))}`);
  if (j === FAIL) { await sleep(gap); continue; } // nezapisovat – zkusí se při dalším spuštění
  const list = (j && j.player) || [];
  const soccer = list.filter((p) => p.strSport === 'Soccer' && norm(p.strPlayer) === k);
  const best = soccer.find((p) => p.strCutout) || soccer.find((p) => p.strThumb) || null;
  cache.q[k] = best ? { url: best.strCutout || best.strThumb, cut: !!best.strCutout, team: best.strTeam } : null;
  if (i % 25 === 0) { save(); console.log(`  hledání ${i}/${uniq.length} · nalezeno ${Object.values(cache.q).filter(Boolean).length}`); }
  await sleep(gap);
}
save();
const found = Object.entries(cache.q).filter(([, v]) => v);
console.log(`Nalezeno fotek: ${found.length}`);
let d = 0;
for (const [k, v] of found) {
  if (cache.img[k]) continue;
  const buf = await get(`${v.url}/tiny`, 'buf');
  if (buf && buf !== FAIL) {
    const ext = v.url.endsWith('.png') ? 'png' : 'jpg';
    const src = path.join(TMP, `s.${ext}`); const dst = path.join(TMP, `d.${ext}`);
    fs.writeFileSync(src, buf);
    try { execFileSync('sips', ['-Z', '140', src, '--out', dst], { stdio: 'ignore' }); cache.img[k] = `data:image/${ext === 'png' ? 'png' : 'jpeg'};base64,${fs.readFileSync(dst).toString('base64')}`; } catch { /* vynechat */ }
  }
  if (++d % 50 === 0) { save(); console.log(`  obrázky ${d}/${found.length}`); }
  await sleep(300);
}
save();
fs.rmSync(TMP, { recursive: true, force: true });
const players = {};
Object.entries(cache.img).forEach(([k, uri]) => { if (uri) players[k] = uri; });
fs.writeFileSync(OUT, JSON.stringify({ format: 'fotbalovy-manazer-pack', v: 1, meta: { name: 'Fotky hráčů TheSportsDB (osobní)', created: new Date().toISOString().slice(0, 10), credits: [{ what: `${Object.keys(players).length} fotek hráčů`, file: 'thesportsdb.com', artist: 'TheSportsDB (komunita)', license: 'jen pro osobní použití', page: 'https://www.thesportsdb.com' }] }, comps: {}, clubs: {}, players }));
console.log(`Hotovo: ${Object.keys(players).length} fotek → ${path.relative(ROOT, OUT)} (${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB)`);
