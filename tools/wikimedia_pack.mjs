// Grafický balíček z Wikimedia Commons (jen soubory s volnou licencí) pro Fotbalového manažera.
// Loga klubů (Wikidata P154) a fotky hráčů (P18 u hráčů klubu, P54) → data/pack/fm-wikimedia-balicek.json
// Spuštění: ./tests/build-engine.sh && node tools/wikimedia_pack.mjs   (průběh se ukládá, jde přerušit a spustit znovu)
import fs from 'node:fs';
import path from 'node:path';

globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const E = await import(path.join(ROOT, 'tests/engine.mjs'));
const OUT_DIR = path.join(ROOT, 'data/pack');
const CACHE = path.join(OUT_DIR, 'cache.json');
const OUT = path.join(OUT_DIR, 'fm-wikimedia-balicek.json');
fs.mkdirSync(OUT_DIR, { recursive: true });
const UA = 'fotbalovy-manazer-pack/1.0 (personal hobby project; uses Wikidata/Commons APIs)';
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : { club: {}, players: {}, img: {}, meta: {} };
const saveCache = () => fs.writeFileSync(CACHE, JSON.stringify(cache));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

async function get(url, as = 'json', tries = 6) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: as === 'json' ? 'application/sparql-results+json, application/json' : '*/*' } });
      if (r.status === 429 || r.status >= 500) { const ra = +(r.headers.get('retry-after') || 0); await sleep(Math.max(ra * 1000, 5000 * (i + 1))); continue; }
      if (!r.ok) return null;
      return as === 'json' ? await r.json() : Buffer.from(await r.arrayBuffer());
    } catch (e) { await sleep(1500 * (i + 1)); }
  }
  return null;
}
async function pool(items, n, fn) { let i = 0; const run = async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }; await Promise.all(Array.from({ length: n }, run)); }

/* 1) které kluby: se skutečnou soupiskou + 1.–2. ligy všech zemí + české kluby do 5. ligy */
const clubs = new Set([...Object.keys(E.REAL_SQUADS), ...Object.keys(E.EURO_SQUADS), ...Object.keys(E.WORLD_STARS)]);
E.LEAGUE_DEFS.forEach((L) => { if (L.tier <= 2 || (L.country === 'CZE' && L.tier <= 5)) (E.INITIAL_LEAGUES[L.id] || []).forEach((id) => clubs.add(id)); });
const ids = [...clubs].filter((id) => E.CLUB_BY_ID[id] && !E.RESERVE_PARENT[id]);
console.log(`Klubů ke zpracování: ${ids.length}`);

/* 2) kluby po zemích: jeden dotaz na všechny fotbalové kluby země (štítky cs/en + logo), párování podle jména u nás */
const COUNTRY_Q = { CZE: 'Q213', ENG: 'Q145', SCO: 'Q145', NIR: 'Q145', WAL: 'Q145', ESP: 'Q29', GER: 'Q183', ITA: 'Q38', FRA: 'Q142', POR: 'Q45', NED: 'Q55', BEL: 'Q31', TUR: 'Q43', AUT: 'Q40', SUI: 'Q39', GRE: 'Q41', DEN: 'Q35', NOR: 'Q20', SWE: 'Q34', POL: 'Q36', CRO: 'Q224', SRB: 'Q403', SVK: 'Q214', HUN: 'Q28', UKR: 'Q212', ROU: 'Q218', BRA: 'Q155', ARG: 'Q414', USA: 'Q30', MEX: 'Q96', JPN: 'Q17', KSA: 'Q851', RUS: 'Q159', ISR: 'Q801', CYP: 'Q229', BUL: 'Q219', SVN: 'Q215', BIH: 'Q225', KAZ: 'Q232', AZE: 'Q227', IRL: 'Q27', FIN: 'Q33', ISL: 'Q189', GEO: 'Q230', ALB: 'Q222', ARM: 'Q399', KOR: 'Q884', CHN: 'Q148', AUS: 'Q408', QAT: 'Q846', UAE: 'Q878', IRN: 'Q794', EGY: 'Q79', MAR: 'Q1028', RSA: 'Q258', COL: 'Q739', CHI: 'Q298', URU: 'Q77', ECU: 'Q736', PAR: 'Q733', PER: 'Q419' };
const sparql = (q) => get(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(q)}`);
const STOPW = new Set('fk fc sk tj ac afc sfc mfk ofk sc sv cf cd ud rcd fsv vfl vfb tsv bk if ik ff club football fotbal fotbalovy sokol spartak slavoj jiskra dynamo lokomotiva tatran banik as zs os a s 1 de del la the of'.split(' '));
const core = (s) => norm(s).split(' ').filter((t) => t && !STOPW.has(t)).join(' ');
const byCountry = {};
ids.forEach((id) => { const cc = E.clubNation(id); (byCountry[cc] = byCountry[cc] || []).push(id); });
for (const [cc, list] of Object.entries(byCountry)) {
  const qc = COUNTRY_Q[cc];
  if (!qc || (cache.v2 && !list.some((id) => !(id in cache.club)))) continue;
  const res = await sparql(`SELECT ?c ?cs ?en ?logo ?cat ?links WHERE { ?c wdt:P31 wd:Q476028; wdt:P17 wd:${qc}; wikibase:sitelinks ?links. OPTIONAL { ?c rdfs:label ?cs FILTER(lang(?cs)="cs") } OPTIONAL { ?c rdfs:label ?en FILTER(lang(?en)="en") } OPTIONAL { ?c wdt:P154 ?logo } OPTIONAL { ?c wdt:P373 ?cat } }`);
  const rows = (res && res.results && res.results.bindings) || [];
  const idx = new Map(); const idxCore = new Map();
  rows.forEach((r) => {
    const q = r.c.value.split('/').pop();
    const logo = r.logo ? decodeURIComponent(r.logo.value.split('/').pop()) : null;
    [r.cs && r.cs.value, r.en && r.en.value].filter(Boolean).forEach((lab) => {
      if (/women|ženy|\bB$|reserve|U-?\d\d/i.test(lab)) return;
      const rec = { q, logo, cat: r.cat ? r.cat.value : null, links: +(r.links ? r.links.value : 0) };
      const better = (o) => !o || rec.links > o.links || (rec.links === o.links && logo && !o.logo);
      if (better(idx.get(norm(lab)))) idx.set(norm(lab), rec);
      const k = core(lab); if (k && better(idxCore.get(k))) idxCore.set(k, rec);
    });
  });
  let hit = 0;
  list.forEach((id) => {
    const c = E.CLUB_BY_ID[id];
    const rec = idx.get(norm(c.name)) || idx.get(norm(c.nick)) || idxCore.get(core(c.name)) || idxCore.get(core(c.nick));
    const q = rec ? rec.q : null;
    if (cache.club[id] !== q) delete cache.players[id]; // jiná položka → hráče načíst znovu
    cache.club[id] = q;
    cache.logo = cache.logo || {}; cache.cat = cache.cat || {};
    if (rec && rec.logo) cache.logo[id] = rec.logo; else if (cache.logo[id] && !String(cache.logo[id]).startsWith('cat:')) delete cache.logo[id];
    if (rec && rec.cat) cache.cat[id] = rec.cat;
    if (rec) hit++;
  });
  console.log(`  ${cc}: ${rows.length} klubů na Wikidatech, spárováno ${hit}/${list.length}`);
  saveCache();
  await sleep(1200);
}
cache.v2 = true; saveCache();
const found = ids.filter((id) => cache.club[id]);

/* 2b) chybí logo na Wikidatech → hledat znak v kategorii klubu na Commons (Commons má jen volné licence) */
const LOGO_RE = /(logo|crest|escudo|badge|emblem|wappen|stemma|blason|embl[eé]ma|herb|znak|simbolo|écusson)/i;
const BAD_RE = /(women|femen|feminin|frauen|ladies|kit|shirt|jersey|stadium|estadio|map|flag|\d{4}[-–]\d{2,4}|old|former|antiguo|historic|vintage|19\d\d|18\d\d)/i;
cache.catLogo = cache.catLogo || {};
const needLogo = found.filter((id) => !(cache.logo && cache.logo[id]) && cache.cat && cache.cat[id] && !(id in cache.catLogo));
console.log(`Loga z kategorií Commons: ${needLogo.length} klubů`);
let nl = 0;
await pool(needLogo, 2, async (id) => {
  const cats = [`Category:${cache.cat[id]}`];
  const pick = [];
  for (let d = 0; d < cats.length && d < 6; d++) {
    const j = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&list=categorymembers&cmlimit=200&cmtype=file|subcat&cmtitle=${encodeURIComponent(cats[d])}`);
    ((j && j.query && j.query.categorymembers) || []).forEach((m) => {
      if (m.ns === 14) { if (d === 0 && LOGO_RE.test(m.title) && !BAD_RE.test(m.title)) cats.push(m.title); }
      else if (m.ns === 6) { const f = m.title.replace(/^File:/, ''); if ((LOGO_RE.test(f) || d > 0) && !BAD_RE.test(f) && /\.(svg|png)$/i.test(f)) pick.push({ f, d }); }
    });
    await sleep(150);
  }
  pick.sort((a, b) => (/\.svg$/i.test(b.f) - /\.svg$/i.test(a.f)) || (LOGO_RE.test(b.f) - LOGO_RE.test(a.f)) || a.d - b.d || a.f.length - b.f.length);
  cache.catLogo[id] = pick.length ? pick[0].f : null;
  if (++nl % 50 === 0) { saveCache(); console.log(`  kategorie ${nl}/${needLogo.length}`); }
});
saveCache();
console.log(`Kluby nalezené na Wikidatech: ${found.length}/${ids.length}`);

/* 3) hráči s fotkou po skupinách 30 klubů (jen kluby, kde máme skutečná jména) */
const realClubs = new Set([...Object.keys(E.REAL_SQUADS), ...Object.keys(E.EURO_SQUADS), ...Object.keys(E.WORLD_STARS)]);
const todo = found.filter((id) => realClubs.has(id) && !(id in cache.players));
for (let i = 0; i < todo.length; i += 30) {
  const batch = todo.slice(i, i + 30);
  const res = await sparql(`SELECT ?club ?img ?cs ?en WHERE { VALUES ?club { ${batch.map((id) => `wd:${cache.club[id]}`).join(' ')} } ?p wdt:P54 ?club; wdt:P18 ?img. OPTIONAL { ?p rdfs:label ?cs FILTER(lang(?cs)="cs") } OPTIONAL { ?p rdfs:label ?en FILTER(lang(?en)="en") } }`);
  if (!res) { console.log('  dotaz na hráče selhal, zkusím znovu při dalším spuštění'); break; }
  const rows = res.results.bindings;
  batch.forEach((id) => { cache.players[id] = { logo: null, ppl: rows.filter((r) => r.club.value.endsWith(`/${cache.club[id]}`)).map((r) => ({ n: [r.cs && r.cs.value, r.en && r.en.value].filter(Boolean), f: decodeURIComponent(r.img.value.split('/').pop()) })) }; });
  saveCache();
  console.log(`  hráči ${Math.min(i + 30, todo.length)}/${todo.length}`);
  await sleep(1500);
}
found.forEach((id) => { if (!cache.players[id]) cache.players[id] = { logo: null, ppl: [] }; cache.players[id].logo = (cache.logo && cache.logo[id]) || (cache.catLogo && cache.catLogo[id]) || null; });

/* 4) spárovat jména hráčů ve hře s fotkami */
const gameNames = new Map(); // norm(jméno) -> jméno ve hře
const addNames = (src) => Object.values(src).forEach((v) => v.split(';').forEach((row) => { const n = row.split('|')[0]; if (n) gameNames.set(norm(n), n); }));
addNames(E.REAL_SQUADS); addNames(E.EURO_SQUADS); addNames(E.WORLD_STARS);
const want = { clubs: {}, players: {} };
found.forEach((id) => {
  const d = cache.players[id];
  if (!d) return;
  if (d.logo) want.clubs[id] = d.logo;
  d.ppl.forEach((x) => { for (const n of x.n) { const k = norm(n); const alt = norm(n.split(' ').reverse().join(' ')); const hit = gameNames.has(k) ? k : gameNames.has(alt) ? alt : null; if (hit && !want.players[hit]) { want.players[hit] = x.f; break; } } });
});
console.log(`K stažení: ${Object.keys(want.clubs).length} log, ${Object.keys(want.players).length} fotek`);

/* 5) náhledy z Commons (logo 128 px, fotka 160 px) + autor a licence */
const files = [...new Set([...Object.values(want.clubs), ...Object.values(want.players)])].filter((f) => !(f in cache.meta));
for (let i = 0; i < files.length; i += 40) {
  const batch = files.slice(i, i + 40);
  const j = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata|url&iiurlwidth=160&titles=${encodeURIComponent(batch.map((f) => `File:${f}`).join('|'))}`);
  const pages = (j && j.query && j.query.pages) || {};
  const normMap = Object.fromEntries(((j && j.query && j.query.normalized) || []).map((x) => [x.to, x.from]));
  Object.values(pages).forEach((pg) => {
    const ii = pg.imageinfo && pg.imageinfo[0]; if (!ii) return;
    const from = (normMap[pg.title] || pg.title).replace(/^File:/, '');
    const m = ii.extmetadata || {};
    const strip = (h) => String((h && h.value) || '').replace(/<[^>]+>/g, '').trim();
    cache.meta[from] = { thumb: ii.thumburl, page: ii.descriptionurl, artist: strip(m.Artist).slice(0, 120), license: strip(m.LicenseShortName) };
  });
  if ((i / 40) % 10 === 0) { saveCache(); console.log(`  licence ${i + batch.length}/${files.length}`); }
  await sleep(200);
}
saveCache();
const toFetch = [...new Set([...Object.values(want.clubs), ...Object.values(want.players)])].filter((f) => cache.meta[f] && cache.meta[f].thumb && !(f in cache.img));
let done = 0;
await pool(toFetch, 2, async (f) => {
  const buf = await get(cache.meta[f].thumb, 'buf');
  const ext = (cache.meta[f].thumb.split('.').pop() || 'png').toLowerCase();
  const mime = ext.startsWith('jp') ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : ext === 'gif' ? 'image/gif' : 'image/png';
  cache.img[f] = buf && buf.length < 400000 ? `data:${mime};base64,${buf.toString('base64')}` : null;
  if (++done % 100 === 0) { saveCache(); console.log(`  obrázky ${done}/${toFetch.length}`); }
  await sleep(150);
});
saveCache();

/* 6) balíček */
const pack = { format: 'fotbalovy-manazer-pack', v: 1, meta: { name: 'Wikimedia Commons – volné licence', created: new Date().toISOString().slice(0, 10), credits: [] }, comps: {}, clubs: {}, players: {} };
Object.entries(want.clubs).forEach(([id, f]) => { if (cache.img[f]) { pack.clubs[id] = cache.img[f]; pack.meta.credits.push({ what: E.CLUB_BY_ID[id].name, file: f, ...pick(cache.meta[f]) }); } });
Object.entries(want.players).forEach(([k, f]) => { if (cache.img[f]) { pack.players[k] = cache.img[f]; pack.meta.credits.push({ what: gameNames.get(k), file: f, ...pick(cache.meta[f]) }); } });
function pick(m) { return { artist: m.artist, license: m.license, page: m.page }; }
fs.writeFileSync(OUT, JSON.stringify(pack));
console.log(`Hotovo: ${Object.keys(pack.clubs).length} log klubů, ${Object.keys(pack.players).length} fotek hráčů → ${path.relative(ROOT, OUT)} (${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB)`);
