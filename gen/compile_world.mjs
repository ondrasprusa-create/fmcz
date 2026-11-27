import fs from 'fs';
import path from 'path';

const DIR = '/home/claude/gen/world';
const OUT = process.argv[2] || '/home/claude/build/gamedata.js';

const deacc = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const slug = (s) => deacc(s).toLowerCase().replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function hash(s) { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const PALETTE = [['#dc2626', '#f8fafc'], ['#1d4ed8', '#f8fafc'], ['#16a34a', '#f8fafc'], ['#facc15', '#1e293b'], ['#0f172a', '#f8fafc'], ['#7c3aed', '#f8fafc'], ['#ea580c', '#f8fafc'], ['#0891b2', '#f8fafc'], ['#be123c', '#fde68a'], ['#15803d', '#fde047'], ['#1e3a8a', '#facc15'], ['#f8fafc', '#dc2626']];
const PREFIX = /^(1\.|FC|CF|SC|AC|AS|SSC|US|CD|UD|SD|RCD|CA|CR|EC|SE|FK|NK|HNK|GNK|KS|MKS|GKS|IF|BK|IFK|SK|AFC|SV|VfB|VfL|TSV|FSV|RC|KV|KRC|KAA|RSC|OGC|ACF|SS|AJ|LOSC|GD|CS|CSM|CSA|ACS|FCV|MFK|MŠK|ŠK|FCSB)\s+/;
function nickOf(name) { let n = name; for (let i = 0; i < 3; i++) { const m = n.replace(PREFIX, ''); if (m === n) break; n = m; } return n.replace(/\s+(FC|CF|SC|AC|FK|IF|BK|SK|AFC|Club)$/, '').trim() || name; }
function shortOf(nick) {
  const w = nick.replace(/[^\p{L}\s-]/gu, ' ').split(/[\s-]+/).filter((x) => x.length > 1);
  if (!w.length) return nick.slice(0, 3).toUpperCase();
  return w[0].slice(0, 3).toUpperCase();
}

const countries = []; const leagues = []; const clubs = []; const stars = {}; const parents = {};
const ids = new Set();
let C = null; let L = null; let lastClub = null;
const files = fs.readdirSync(DIR).filter((f) => /^[a-z]_.*\.txt$/.test(f)).sort();
for (const f of files) {
  fs.readFileSync(path.join(DIR, f), 'utf8').split('\n').forEach((raw, ln) => {
    const line = raw.trim();
    if (!line) return;
    const where = `${f}:${ln + 1}`;
    if (line.startsWith('@')) {
      const [code, name, wage, access, local, abroad] = line.slice(1).split('|');
      C = { code, name, wage: wage.split(',').map(Number), access, local: +local, abroad: abroad.split(',') };
      countries.push(C); L = null; return;
    }
    if (line.startsWith('#')) {
      const [tier, full, short, ...rest] = line.slice(1).split('|');
      const opt = {}; let range = null;
      rest.forEach((t) => { if (/^\d+(\.\d+)?-\d+(\.\d+)?$/.test(t)) range = t.split('-').map(Number); else { const [k, v] = t.split('='); opt[k] = +v; } });
      L = { id: `${C.code}${tier}`, country: C.code, tier: +tier, name: full, full, short, rr: opt.rr || 2, up: opt.up || 0, range, clubs: [] };
      leagues.push(L); return;
    }
    if (line.startsWith('*')) {
      if (!lastClub) throw new Error(`stars without club ${where}`);
      const list = line.slice(1).split(';').map((s) => s.trim()).filter(Boolean).map((s) => {
        const [n, p, age, ca, nat] = s.split(',').map((x) => x.trim());
        if (!/^[GDMF]$/.test(p) || !(+age > 14) || !(+ca > 30)) throw new Error(`bad star ${s} at ${where}`);
        return [n, p, age, ca, nat || C.code].join('|');
      });
      stars[lastClub.id] = [...(stars[lastClub.id] ? stars[lastClub.id].split(';') : []), ...list].join(';');
      return;
    }
    const parts = line.split('|');
    const club = { name: parts[0].trim(), colors: [], base: null };
    parts.slice(1).forEach((t) => {
      t = t.trim();
      if (/^#[0-9a-fA-F]{6}$/.test(t)) club.colors.push(t.toLowerCase());
      else if (/^\d+(\.\d+)?$/.test(t)) club.base = +t;
      else if (t.startsWith('id=')) club.id = t.slice(3);
      else if (t.startsWith('w=')) club.wf = +t.slice(2);
      else if (t.startsWith('b=')) club.parent = t.slice(2);
      else if (t.startsWith('st=')) club.stadium = t.slice(3);
      else if (t.startsWith('n=')) club.nick = t.slice(2);
      else if (t.startsWith('s=')) club.short = t.slice(2);
      else if (t) throw new Error(`unknown token "${t}" at ${where}`);
    });
    club.nick = club.nick || nickOf(club.name);
    club.short = (club.short || shortOf(club.nick)).slice(0, 5);
    if (!club.id) {
      let id = `${C.code.toLowerCase()}-${slug(club.nick)}`.slice(0, 24);
      if (ids.has(id)) { let i = 2; while (ids.has(`${id}${i}`)) i++; id = `${id}${i}`; }
      club.id = id;
    }
    if (ids.has(club.id)) throw new Error(`duplicate id ${club.id} at ${where}`);
    ids.add(club.id);
    club.country = C.code; club.lg = L.id; club.tier = L.tier;
    if (club.parent) parents[club.id] = club.parent;
    L.clubs.push(club); clubs.push(club); lastClub = club;
  });
}

// strengths, colors, budgets
leagues.forEach((Lg) => {
  const n = Lg.clubs.length;
  const [hi, lo] = Lg.range || [70, 60];
  Lg.clubs.forEach((c, i) => {
    if (c.base == null) {
      const h = hash(c.name);
      const t = n > 1 ? i / (n - 1) : 0.5;
      c.base = Math.round((hi - (hi - lo) * t + ((h % 1000) / 1000 - 0.5) * 1.6) * 10) / 10;
    }
    if (c.colors.length < 2) {
      const [p1, p2] = PALETTE[hash(c.name) % PALETTE.length];
      if (!c.colors.length) c.colors = [p1, p2]; else c.colors.push(c.colors[0] === p2 ? p1 : p2);
    }
    const Cn = countries.find((x) => x.code === c.country);
    const mult = Cn.wage[c.tier - 1] * (c.wf || 1);
    const bill = 25 * 1800 * Math.pow(1.135, c.base - 50) * mult;
    const weeks = c.tier === 1 ? 32 : c.tier === 2 ? 26 : 22;
    c.budget = Math.max(100000, Math.round((bill * weeks * (0.8 + ((hash(c.id) >>> 8) % 1000) / 2500)) / 10000) * 10000);
  });
});
// validate parents & sizes
Object.entries(parents).forEach(([k, v]) => { if (!ids.has(v)) throw new Error(`unknown parent ${v} for ${k}`); });
leagues.forEach((Lg) => { if (Lg.clubs.length < 8) throw new Error(`league ${Lg.id} too small`); });

// name pools
const names = {};
fs.readFileSync(path.join(DIR, 'names.txt'), 'utf8').trim().split('\n').forEach((l) => {
  const [code, f, la] = l.split('|');
  names[code] = [f.split(','), la.split(',')];
});
const reset = [];
fs.readFileSync(path.join(DIR, 'names2.txt'), 'utf8').trim().split('\n').forEach((l) => {
  let [code, f, la] = l.split('|');
  if (code.startsWith('=')) { code = code.slice(1); reset.push(code); names[code] = [[], []]; }
  const cur = names[code] || [[], []];
  names[code] = [[...new Set([...cur[0], ...f.split(',')])], [...new Set([...cur[1], ...la.split(',')])]];
});

const leagueDefs = leagues.map((Lg) => ({
  id: Lg.id, name: Lg.name, full: Lg.full, short: Lg.short, tier: Lg.tier, up: Lg.up, rr: Lg.rr, country: Lg.country,
  pool: `P${Lg.id}`, target: Lg.clubs.length,
  upTo: Lg.tier > 1 ? `P${Lg.country}${Lg.tier - 1}` : undefined,
  downTo: leagues.some((x) => x.country === Lg.country && x.tier === Lg.tier + 1) ? `P${Lg.country}${Lg.tier + 1}` : undefined,
}));
const init = Object.fromEntries(leagues.map((Lg) => [Lg.id, Lg.clubs.map((c) => c.id)]));
const rows = clubs.map((c) => [c.id, c.name, c.nick, c.short, '', c.colors[0], c.colors[1], c.stadium || '', c.base, c.budget, c.country, c.wf || ''].join('|')).join('\n');

const out = `
/* ==========================================================================
   DATA: SVĚTOVÉ LIGY (${countries.length} zemí, ${leagues.length} soutěží, ${clubs.length} klubů)
   Složení lig: velké ligy podle sezóny 2026/27, ostatní přibližně podle 2025/26.
   Hvězdy klubů: skuteční hráči (stav cca jaro 2026), zbytek kádrů generovaný.
   ========================================================================== */
LEAGUE_DEFS.forEach((l) => { if (!l.country) l.country = 'CZE'; });
LEAGUE_DEFS.push(...${JSON.stringify(leagueDefs)});
Object.assign(INITIAL_LEAGUES, ${JSON.stringify(init)});
Object.assign(RESERVE_PARENT, ${JSON.stringify(parents)});
const WORLD_COUNTRIES = ${JSON.stringify(countries)};
const WORLD_CLUB_ROWS = ${JSON.stringify(rows)};
const WORLD_STARS = ${JSON.stringify(stars)};
const WORLD_NAMES = ${JSON.stringify(names)};
const WORLD_NAMES_RESET = ${JSON.stringify(reset)};
`;
fs.appendFileSync(OUT, out);
const nStars = Object.values(stars).reduce((s, v) => s + v.split(';').length, 0);
console.log(`world: countries ${countries.length}, leagues ${leagues.length}, clubs ${clubs.length}, star players ${nStars} in ${Object.keys(stars).length} clubs, parents ${Object.keys(parents).length}, bytes ${out.length}`);
leagues.forEach((Lg) => { if (Lg.clubs.length % 2) console.log('odd league', Lg.id, Lg.clubs.length); });
