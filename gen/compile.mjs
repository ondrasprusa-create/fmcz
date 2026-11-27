import fs from 'fs';
import path from 'path';

const DATA = '/home/claude/data';
const GEN = '/home/claude/gen';
const OUT = process.argv[2] || '/home/claude/build/gamedata.js';

const deacc = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const slug = (s) => deacc(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const PREFIX = /^(1\.\s*|FK|SK|FC|AC|MFK|TJ|SFC|MAS|SC|FS|MSK|MŠK|SFK|FA|AFK|Sokol|TJ Sokol|Slezský FC|Slavoj|Spartak|Jiskra|Sokol|Tatran|Baník|Union|Junior|Loko|Lokomotiva|Meteor|Bohemia)\s+/i;

function nickOf(name) {
  let n = name;
  for (let i = 0; i < 3; i++) { const m = n.replace(PREFIX, ''); if (m === n) break; n = m; }
  return n.trim() || name;
}
function shortOf(nick) {
  const w = nick.replace(/[^\p{L}\s-]/gu, ' ').split(/[\s-]+/).filter((x) => x.length > 1);
  if (!w.length) return nick.slice(0, 3).toUpperCase();
  if (w.length >= 3 && w[1].length <= 3) return (w[0][0] + w[2][0] + (w[2][1] || '')).toUpperCase();
  return w[0].slice(0, 3).toUpperCase();
}
function hash(s) { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const PALETTE = [['#dc2626', '#f8fafc'], ['#1d4ed8', '#f8fafc'], ['#16a34a', '#f8fafc'], ['#facc15', '#1e293b'], ['#0f172a', '#f8fafc'], ['#7c3aed', '#f8fafc'], ['#ea580c', '#f8fafc'], ['#0891b2', '#f8fafc'], ['#be123c', '#facc15'], ['#1e3a8a', '#facc15'], ['#15803d', '#facc15'], ['#475569', '#f8fafc'], ['#b91c1c', '#1e293b'], ['#0d9488', '#f8fafc'], ['#ca8a04', '#0f172a'], ['#db2777', '#f8fafc']];

// ---------------- leagues ----------------
const REG_KP = { PHA: 'Pražský přebor', STC: 'KP Středočeský', JHC: 'KP Jihočeský', PLK: 'KP Plzeňský', KVK: 'KP Karlovarský', ULK: 'KP Ústecký', LBK: 'KP Liberecký', HKK: 'KP Královéhradecký', PAK: 'KP Pardubický', VYS: 'KP Vysočina', JHM: 'KP Jihomoravský', OLK: 'KP Olomoucký', ZLK: 'KP Zlínský', MSK: 'KP Moravskoslezský' };
const KP_REG = Object.fromEntries(Object.entries(REG_KP).map(([k, v]) => [v, k]));

function readGroups(file) {
  const out = []; let cur = null;
  fs.readFileSync(path.join(DATA, file), 'utf8').split('\n').forEach((line) => {
    const l = line.trim();
    if (!l || l.startsWith('#')) return;
    const m = l.match(/^\[(.+)\]$/);
    if (m) { cur = { name: m[1], clubs: [] }; out.push(cur); } else cur.clubs.push(l);
  });
  return out;
}

const REGION_RULES = [
  [/Praha|Prague|Vyšehrad|Újezd|Kbely|Kolovraty|Radotín|Podolí|Praga|Raptors|Kopanina|Střešovice|Vršovice|Zličín|Jižní Město|Ďáblice|Vltavín|Aritma|Admira|Motorlet|Tempo|Meteor/, 'PHA'],
  [/Plzeň|Plzen|Domažlice|Rokycany|Nýrsko|Doubravka|Křimice|Klatovy|Tachov|Přeštice|Holýšov|Chotěšov|Horní Bříza|Horšovský|Kaznějov|Kolovec|Luby|Měcholupy|Mýto|Vejprnice/, 'PLK'],
  [/Budějovice|Písek|Tábor|Táborsko|Soběslav|Strakonice|Milevsko|Krumlov|Hluboká|Jindřichův|Sezimovo|Třeboň|Kaplice|Protivín|Dražice|Semice|Roudné|Mirovice|Olešník|Strunkovice|Osek|Zlatá Koruna|Dvořiště/, 'JHC'],
  [/Karlovy Vary|Sokolov|Ostrov|Cheb|Mariánské|Františkovy|Slavkov|Hroznětín|Poříčí|Skalná|Toužim|Trstenice|Sedlo/, 'KVK'],
  [/Ústí nad Labem|Teplice|Souš|Most|Varnsdorf|Brozany|Chomutov|Štětí|Bílina|Děčín|Klášterec|Ledvice|Litoměř|Louny|Modlany|Neštěmice|Oldřichov|Proboštov|Srbice|Kadaň|Žatec|Dobroměřice|Jiřetín/, 'ULK'],
  [/Liberec|Jablonec|Česká Lípa|Hamry|Přepeře|Pěnčín|Turnov|Chrastava|Hrádek|Bělá|Lomnice|Nový Bor|Rozstání|Sedmihorky|Semily|Vilémov|Šluknov|Stráž|Višňová|Železný Brod/, 'LBK'],
  [/Hradec Králové|Trutnov|Police|Chlumec|Dvůr Králové|Skalice|Bydžov|Dobruška|Hořice|Jaroměř|Jičín|Bělohrad|Náchod|Rychnov|Libčany|Roudnice|Třebeš|Týniště|Vrchlabí|Železnice/, 'HKK'],
  [/Pardubice|Pardubičky|Chrudim|Vysoké Mýto|Ústí nad Orlicí|Hlinsko|Letohrad|Svitavy|Třebová|Choceň|Újezd|Heřmanův|Holice|Lanškroun|Přelouč|Přelovice|Prosetín|Rozhovice|Skuteč/, 'PAK'],
  [/Jihlava|Třebíč|Havlíčkův|Pelhřimov|Chotěboř|Žďár|Humpolec|Meziříčí|Ždírec|Nové Město na Moravě|Bystřice nad Pern|Jemnicko|Kamenice nad Lipou|Ledeč|Luka nad|Nová Ves|Okříšky|Šebkovice|Polná|Špeřice|Říše|Žirovnice|Velká Bíteš/, 'VYS'],
  [/Brno|Zbrojovka|Artis|Blansko|Hodonín|Znojmo|Kuřim|Bohunice|Tasovice|Bystrc|Bedřichov|Lanžhot|Krumvíř|Břeclav|Bzenec|Boskovice|Bosonohy|Dobšice|Ivančice|Kohoutovice|Kunštát|Lednice|Knínice|Moravský Krumlov|Rájecko|Ratíškovice|Rohatec|Rosice|Rousínov|Čežava|Tišnov/, 'JHM'],
  [/Olomouc|Sigma|Hranice|Uničov|Prostějov|Šternberk|Nové Sady|Zábřeh|Šumperk|Bělotín|Brodek|Jeseník|Litovel|Loštice|Mohelnice|Olešnice|Postřelmov|Přerov|Rapotín|Slavonín|Bystřice|Losiny|Želatovice/, 'OLK'],
  [/Zlín|Slovácko|Kroměříž|Uherský Brod|Vsetín|Všechovice|Strání|Slavičín|Holešov|Hluk|Brumov|Baťov|Valašské|Slušovice|Bečva|Staré Město|Kunovice|Luhačovice|Mladcová|Morkovice|Napajedla|Nivnice|Osvětimany|Něvšová|Štítná|Karlovice|Vigantice/, 'ZLK'],
  [/Ostrava|Baník Ostrava|Karviná|Opava|Třinec|Frýdek|Havířov|Hlubina|Polanka|Vítkovice|Bohumín|Kravaře|Vratimov|Hlučín|Stonava|Rýmařov|Polom|Nový Jičín|Bílovec|Břidličná|Frýdlant|Kozlovice|Albrechtice|Brušperk|Těšín|Frenštát|Háj|Heřmanice|Jakubčovice|Kobeřice|Koblov|Krnov|Petrovice|SC Staré Město|Orlová|Vřesina/, 'MSK'],
  [/Příbram|Kladno|Vlašim|Boleslav|Králův Dvůr|Benešov|Povltavská|Zápy|Benátky|Čáslav|Neratovice|Hořovicko|Komárov|Psáry|Brandýs|Slaný|Velvary|Hostouň|Kosmonosy|Kolín|Vykan|Poděbrady|Čelákovice|Český Brod|Dobrovice|Kralupy|Kutná Hora|Libiš|Nespeky|Pořičany|Poříčí nad|Doksy|Tuchlovice|Tuchoměřice|Velim|Vestec/, 'STC'],
];
function regionOf(name, fallback) {
  if (/SC Staré Město/.test(name)) return 'MSK';
  if (/Jiskra Staré Město/.test(name)) return 'ZLK';
  if (/Petřín Plzeň|Rapid Plzeň|Smíchov Plzeň/.test(name)) return 'PLK';
  if (/Bystřice nad Pernštejnem/.test(name)) return 'VYS';
  if (/Velká Bystřice/.test(name)) return 'OLK';
  if (/Dolní Újezd/.test(name)) return 'PAK';
  if (/Újezd Praha/.test(name)) return 'PHA';
  if (/Královské Poříčí/.test(name)) return 'KVK';
  if (/Horní Ředice/.test(name)) return 'PAK';
  if (/Vysoké Mýto/.test(name)) return 'PAK';
  if (/Hořovice|Vykáň/.test(name)) return 'STC';
  if (/Nový Jičín/.test(name)) return 'MSK';
  if (/Valašské Meziříčí/.test(name)) return 'ZLK';
  if (/^FK Kozlovice/.test(name)) return 'OLK';
  if (/Bedřichov/.test(name)) return 'VYS';
  for (const [re, r] of REGION_RULES) if (re.test(name)) return r;
  return fallback;
}

const splitSt = (l) => { const [n, st = ''] = l.split('|'); return [n.trim(), st.trim()]; };
const LEAGUES = [];
const CLUBS = new Map();
const INIT = {};
const usedIds = new Set();
function addClub(name, lg, region, extra = {}) {
  let id = slug(nickOf(name)).slice(0, 18) || slug(name).slice(0, 18);
  if (usedIds.has(id)) { let i = 2; while (usedIds.has(`${id}${i}`)) i++; id = `${id}${i}`; }
  usedIds.add(id);
  const nick = extra.nick || nickOf(name);
  const [c1, c2] = extra.color ? [extra.color, extra.color2] : PALETTE[hash(name) % PALETTE.length];
  CLUBS.set(id, { id, name, nick, short: extra.short || shortOf(nick), region, color: c1, color2: c2, stadium: extra.stadium || '', base: extra.base, budget: extra.budget, file: extra.file });
  INIT[lg].push(id);
  return id;
}
function addLeague(def) { LEAGUES.push(def); INIT[def.id] = []; return def.id; }

// T1 + T2 from meta
addLeague({ id: 'L1', name: 'Chance Liga', short: '1. liga', tier: 1, up: 0, pool: 'P1', target: 16 });
addLeague({ id: 'L2', name: 'Chance Národní liga', short: '2. liga', tier: 2, up: 2, pool: 'P2', target: 16 });
fs.readFileSync(path.join(GEN, 'meta_t12.txt'), 'utf8').split('\n').forEach((line) => {
  if (!line.trim() || line.startsWith('# ')) return;
  const [file, name, nick, short, region, color, color2, base, budget, stadium] = line.split('|');
  const lg = file.startsWith('t1_') ? 'L1' : 'L2';
  addClub(name, lg, region, { nick, short, color, color2, base: +base, budget: +budget * 1e6, stadium, file: file.startsWith('#') ? null : file });
});

// T3
const t3 = readGroups('leagues_t3.txt');
t3.forEach((gr, i) => {
  const isM = gr.name === 'MSFL';
  const id = addLeague({ id: `L3${'ABM'[i]}`, name: isM ? 'MSFL' : gr.name, full: isM ? 'Moravskoslezská fotbalová liga' : `Česká fotbalová liga – sk. ${gr.name.slice(-1)}`, short: isM ? 'MSFL' : gr.name, tier: 3, up: 1, pool: isM ? 'P3M' : 'P3B', target: gr.clubs.length });
  gr.clubs.map(splitSt).forEach(([n, stadium]) => addClub(n, id, regionOf(n, isM ? 'JHM' : 'STC'), { stadium }));
});
// T4
const T4REG = { A: 'JHC', B: 'STC', C: 'HKK', D: 'JHM', E: 'ZLK', F: 'MSK' };
readGroups('leagues_t4.txt').forEach((gr) => {
  const L = gr.name.slice(-1);
  const id = addLeague({ id: `L4${L}`, name: gr.name, full: `Divize ${L}`, short: gr.name, tier: 4, up: 1, pool: `P4${L}`, target: gr.clubs.length, upTo: 'ABC'.includes(L) ? 'P3B' : 'P3M' });
  gr.clubs.map(splitSt).forEach(([n, stadium]) => addClub(n, id, regionOf(n, T4REG[L]), { stadium }));
});
// T5
const REG_DIV = { JHC: 'A', PLK: 'A', KVK: 'B', ULK: 'B', PHA: 'B', STC: 'B', LBK: 'C', HKK: 'C', PAK: 'C', VYS: 'D', JHM: 'D', ZLK: 'E', OLK: 'E', MSK: 'F' };
readGroups('leagues_t5.txt').forEach((gr) => {
  const reg = KP_REG[gr.name];
  if (!reg) throw new Error(`unknown KP ${gr.name}`);
  const id = addLeague({ id: `L5${reg}`, name: gr.name, full: gr.name === 'Pražský přebor' ? 'Pražský přebor' : `Krajský přebor – ${gr.name.slice(3)}`, short: gr.name, tier: 5, up: 1, pool: `P5${reg}`, target: gr.clubs.length, upTo: `P4${REG_DIV[reg]}`, region: reg });
  gr.clubs.map(splitSt).forEach(([n, stadium]) => addClub(n, id, reg, { stadium }));
});

// T6–T10: I. A třída, I. B třída, okresní přebory / II. třída, III. a IV. třída
const KRAJ_SHORT = { PHA: 'Praha', STC: 'Středočeský', JHC: 'Jihočeský', PLK: 'Plzeňský', KVK: 'Karlovarský', ULK: 'Ústecký', LBK: 'Liberecký', HKK: 'Královéhradecký', PAK: 'Pardubický', VYS: 'Vysočina', JHM: 'Jihomoravský', OLK: 'Olomoucký', ZLK: 'Zlínský', MSK: 'Moravskoslezský' };
const KRAJ_GEN = { PHA: 'Praha', STC: 'Středočeského kraje', JHC: 'Jihočeského kraje', PLK: 'Plzeňského kraje', KVK: 'Karlovarského kraje', ULK: 'Ústeckého kraje', LBK: 'Libereckého kraje', HKK: 'Královéhradeckého kraje', PAK: 'Pardubického kraje', VYS: 'kraje Vysočina', JHM: 'Jihomoravského kraje', OLK: 'Olomouckého kraje', ZLK: 'Zlínského kraje', MSK: 'Moravskoslezského kraje' };
const OKRES = {
  BN: 'Benešov', BE: 'Beroun', KD: 'Kladno', KO: 'Kolín', KH: 'Kutná Hora', ME: 'Mělník', MB: 'Mladá Boleslav', NB: 'Nymburk', PY: 'Praha-východ', PZ: 'Praha-západ', PB: 'Příbram', RA: 'Rakovník',
  CB: 'České Budějovice', CK: 'Český Krumlov', JH: 'Jindřichův Hradec', PI: 'Písek', PT: 'Prachatice', ST: 'Strakonice', TA: 'Tábor',
  DO: 'Domažlice', KT: 'Klatovy', PJ: 'Plzeň-jih', PM: 'Plzeň-město', PS: 'Plzeň-sever', RO: 'Rokycany', TC: 'Tachov',
  CH: 'Cheb', KV: 'Karlovy Vary', SO: 'Sokolov',
  CV: 'Chomutov', DC: 'Děčín', LT: 'Litoměřice', LN: 'Louny', MO: 'Most', TP: 'Teplice', UL: 'Ústí nad Labem',
  CL: 'Česká Lípa', JN: 'Jablonec nad Nisou', LB: 'Liberec', SM: 'Semily',
  HK: 'Hradec Králové', JC: 'Jičín', NA: 'Náchod', RK: 'Rychnov nad Kněžnou', TU: 'Trutnov',
  CR: 'Chrudim', PA: 'Pardubice', SY: 'Svitavy', UO: 'Ústí nad Orlicí',
  HB: 'Havlíčkův Brod', JI: 'Jihlava', PE: 'Pelhřimov', TR: 'Třebíč', ZR: 'Žďár nad Sázavou',
  BK: 'Blansko', BM: 'Brno-město', BI: 'Brno-venkov', BV: 'Břeclav', HO: 'Hodonín', VY: 'Vyškov', ZN: 'Znojmo',
  JE: 'Jeseník', OL: 'Olomouc', PV: 'Prostějov', PR: 'Přerov', SU: 'Šumperk',
  KM: 'Kroměříž', UH: 'Uherské Hradiště', VS: 'Vsetín', ZL: 'Zlín',
  BR: 'Bruntál', FM: 'Frýdek-Místek', KA: 'Karviná', NJ: 'Nový Jičín', OP: 'Opava', OV: 'Ostrava-město',
};
const OKRES_KRAJ = {};
[['STC', 'BN BE KD KO KH ME MB NB PY PZ PB RA'], ['JHC', 'CB CK JH PI PT ST TA'], ['PLK', 'DO KT PJ PM PS RO TC'], ['KVK', 'CH KV SO'], ['ULK', 'CV DC LT LN MO TP UL'], ['LBK', 'CL JN LB SM'], ['HKK', 'HK JC NA RK TU'], ['PAK', 'CR PA SY UO'], ['VYS', 'HB JI PE TR ZR'], ['JHM', 'BK BM BI BV HO VY ZN'], ['OLK', 'JE OL PV PR SU'], ['ZLK', 'KM UH VS ZL'], ['MSK', 'BR FM KA NJ OP OV']]
  .forEach(([k, s]) => s.split(' ').forEach((o) => { OKRES_KRAJ[o] = k; }));
const CITY_CUP = { BM: 'Městský přebor Brno', OV: 'Městský přebor Ostrava', PM: 'Městský přebor Plzeň' };
const ABBR = [['S.', 'TJ Sokol '], ['T.', 'TJ '], ['K.', 'SK '], ['F.', 'FK '], ['C.', 'FC '], ['O.', 'Sokol ']];
const CZ_DIST = {};
const LOWER_META = {};
const normName = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const lowerDup = []; const lowerWarn = [];
const lowerFile = path.join(DATA, 'leagues_t6_10.txt');
if (fs.existsSync(lowerFile)) {
  const known = new Map([...CLUBS.values()].map((c) => [normName(c.name), c.name]));
  const knownNick = new Map([...CLUBS.values()].filter((c) => !/ [BC]$/.test(c.name)).map((c) => [normName(c.nick).replace(/\s+\d{4}$/, ''), c.name]));
  let cur = null; let dist = null;
  fs.readFileSync(lowerFile, 'utf8').split('\n').forEach((line, ln) => {
    const l = line.trim();
    if (!l || l.startsWith('#')) return;
    const m = l.match(/^\[(.+)\]$/);
    if (m) {
      const [tierS, area, grp = '', parent, distsS] = m[1].split('|');
      const tier = +tierS;
      const id = `L${tier}${area}${grp}`;
      const P = LEAGUES.find((x) => x.id === parent);
      if (!P) throw new Error(`line ${ln + 1}: unknown parent ${parent} for ${id}`);
      const isKraj = !!KRAJ_SHORT[area];
      const region = isKraj ? area : OKRES_KRAJ[area];
      if (!region) throw new Error(`line ${ln + 1}: unknown area ${area}`);
      const place = isKraj ? KRAJ_SHORT[area] : OKRES[area];
      const sk = grp ? ` – sk. ${grp}` : '';
      let short; let full;
      if (tier === 6 || tier === 7) {
        const cls = tier === 6 ? 'I. A třída' : 'I. B třída';
        short = `${tier === 6 ? 'I.A' : 'I.B'} ${KRAJ_SHORT[area]}${grp ? ` ${grp}` : ''}`;
        full = `${cls} ${KRAJ_GEN[area]}${sk}`;
      } else if (tier === 8) {
        short = area === 'PHA' ? `II. tř. Praha${grp ? ` ${grp}` : ''}` : `${CITY_CUP[area] ? 'MP' : 'OP'} ${place}${grp ? ` ${grp}` : ''}`;
        full = area === 'PHA' ? `II. třída Praha${sk}` : `${CITY_CUP[area] || `Okresní přebor ${place}`}${sk}`;
      } else {
        const cls = tier === 9 ? 'III. třída' : 'IV. třída';
        short = `${tier === 9 ? 'III.' : 'IV.'} tř. ${place}${grp ? ` ${grp}` : ''}`;
        full = `${cls} ${place}${sk}`;
      }
      const dists = distsS ? distsS.split(',').map((x) => x.trim()) : [area === 'PHA' || isKraj ? 'PHA' : area];
      addLeague({ id, name: short, full, short, tier, up: 1, pool: `P${tier}${area}${grp}`, target: 0, upTo: P.pool, region, dists });
      cur = id; dist = dists[0];
      LOWER_META[id] = { dists };
      return;
    }
    if (l.startsWith('!')) { dist = l.slice(1).trim(); if (!OKRES[dist] && dist !== 'PHA') throw new Error(`line ${ln + 1}: bad dist ${dist}`); return; }
    if (!cur) throw new Error(`line ${ln + 1}: club before group`);
    const [raw, stRaw = ''] = l.split('|').map((x) => x.trim());
    let name = raw;
    for (const [k, v] of ABBR) if (name.startsWith(k)) { name = v + name.slice(k.length); break; }
    const nn = normName(name);
    if (known.has(nn)) { lowerDup.push(`${name} (${cur}) = ${known.get(nn)}`); return; }
    const nick = nickOf(name);
    const nk = normName(nick).replace(/\s+\d{4}$/, '');
    if (!/ [BC]$/.test(name) && knownNick.has(nk)) lowerWarn.push(`${name} (${cur}) ~ ${knownNick.get(nk)}`);
    known.set(nn, name);
    if (!/ [BC]$/.test(name)) knownNick.set(nk, name);
    const placeName = nick.replace(/\s+[BC]$/, '').replace(/\s+\d{4}$/, '').replace(/\s+\d{4}$/, '');
    const stadium = stRaw === 'M' ? `Městský stadion ${placeName}` : stRaw || `Hřiště ${placeName}`;
    const L = LEAGUES.find((x) => x.id === cur);
    const cid = addClub(name, cur, L.region, { stadium });
    if (!stRaw) CLUBS.get(cid).autoSt = true;
    if (dist !== L.dists[0]) CZ_DIST[cid] = dist;
  });
  LEAGUES.forEach((L) => { if (L.tier >= 6) L.target = INIT[L.id].length; });
  if (lowerDup.length) console.log(`LOWER DUP (skipped ${lowerDup.length}):\n  ${lowerDup.join('\n  ')}`);
  if (lowerWarn.length) console.log(`LOWER NICK WARN (${lowerWarn.length}):\n  ${lowerWarn.join('\n  ')}`);
  const small = LEAGUES.filter((L) => L.tier >= 6 && L.target < 10).map((L) => `${L.id}:${L.target}`);
  if (small.length) console.log('LOWER SMALL', small.join(' '));
}

// base strength / budget for lower tiers
const TIER_BASE = { 3: 51, 4: 46, 5: 41, 6: 38, 7: 35.5, 8: 31, 9: 28.5, 10: 26.5 };
const TIER_BUDGET = { 3: 2.5e6, 4: 0.8e6, 5: 0.3e6, 6: 150000, 7: 90000, 8: 50000, 9: 30000, 10: 20000 };
LEAGUES.forEach((L) => {
  if (L.tier < 3) return;
  INIT[L.id].forEach((id, idx) => {
    const c = CLUBS.get(id);
    const h = hash(c.name);
    if (L.tier >= 6) {
      const n = INIT[L.id].length;
      let b = TIER_BASE[L.tier] + (0.5 - idx / Math.max(1, n - 1)) * 2.4 + ((h % 1000) / 1000 - 0.5) * 2.4;
      if (/ [BC]$/.test(c.name)) b -= 0.6;
      c.base = Math.round(b * 10) / 10;
      c.budget = Math.round(TIER_BUDGET[L.tier] * (0.6 + ((h >>> 10) % 1000) / 1000 * 0.9) / 1000) * 1000;
      return;
    }
    let base = TIER_BASE[L.tier] + ((h % 1000) / 1000 - 0.5) * 5;
    if (/ [BC]$/.test(c.name)) {
      const big = /Slavia|Sparta|Plzeň|Baník Ostrava|Boleslav|Jablonec|Liberec|Hradec|Sigma|Zbrojovka|Slovácko|Teplice|Pardubice|Bohemians|Zlín|Artis|Karviná|Dukla|Příbram/.test(c.name);
      base += big ? 2 : -1;
    }
    c.base = Math.round(base * 10) / 10;
    c.budget = Math.round(TIER_BUDGET[L.tier] * (0.6 + ((h >>> 10) % 1000) / 1000 * 0.9) / 10000) * 10000;
  });
});

// reserve-team parents
const core = (n) => deacc(n).toLowerCase().replace(/\b(1\.|fk|sk|fc|ac|mfk|tj|sfc|slezsky)\b/g, ' ').replace(/\s+/g, ' ').trim();
const PARENT_OVERRIDE = { 'FC SILON Táborsko B': 'FC Silon Táborsko', 'SK Slavia Praha C': 'SK Slavia Praha', 'FK Baník Most - Souš B': 'FK Baník Most - Souš', 'FK Viagem Ústí nad Labem B': 'FK Ústí nad Labem', 'FC TRINITY Zlín B': 'FC Zlín', 'Pěnčín B': 'Pěnčín', 'SK Bělkovice B': 'SK Bělkovice-Lašťany',
  /* stejný název obce, jiný klub – bez mateřského klubu */ 'TJ Jiskra Sklo Union Hranice B': '-', 'SK Černovice B': '-', 'AFK LoKo Chomutov B': '-' };
const PARENT = {};
const all = [...CLUBS.values()];
all.forEach((c) => {
  const m = c.name.match(/^(.*) [BC]$/);
  if (!m) return;
  const ov = PARENT_OVERRIDE[c.name];
  const base = core(m[1]);
  const match = (x) => x.id !== c.id && !/ [BC]$/.test(x.name) && (core(x.name) === base || core(x.name).endsWith(` ${base}`) || base.endsWith(` ${core(x.name)}`));
  const exact = (x) => x.id !== c.id && !/ [BC]$/.test(x.name) && core(x.name) === base;
  const p = ov ? all.find((x) => x.name === ov) : (all.find((x) => x.region === c.region && exact(x)) || all.find(exact) || all.find((x) => x.region === c.region && match(x)) || all.find(match));
  if (p) { PARENT[c.id] = p.id; c.color = p.color; c.color2 = p.color2; c.short = p.short; if (c.autoSt && p.stadium) c.stadium = p.stadium; }
});

// real squads
const STARS = Object.fromEntries(fs.readFileSync(path.join(GEN, 'stars.txt'), 'utf8').trim().split('\n').map((l) => { const [n, b] = l.split('|'); return [n, +b]; }));
const SQUADS = {};
all.forEach((c) => {
  if (!c.file) return;
  const rows = fs.readFileSync(path.join(DATA, `${c.file}.txt`), 'utf8').trim().split('\n').map((l) => l.trim()).filter(Boolean);
  SQUADS[c.id] = rows.map((r) => {
    const [n, pos, age, nat] = r.split('|');
    const a = age.replace('~', '');
    const boost = STARS[n] || 0;
    return [n, pos, a === '?' ? '' : a, nat === 'CZE' ? '' : nat, boost || ''].join('|').replace(/\|+$/, '');
  }).join(';');
});

// output
const clubRows = all.map((c) => [c.id, c.name, c.nick, c.short, c.region, c.color, c.color2, c.stadium, c.base, c.budget].join('|')).join('\n');
const leagueDefs = LEAGUES.map((L) => ({ ...L, full: L.full || L.name }));
const out = `/* ==========================================================================
   DATA: ČESKÁ FOTBALOVÁ PYRAMIDA 2026/27 (1.–10. liga)
   Soupisky 1. a 2. ligy podle veřejných zdrojů k listopadu 2026, OVR je odhad.
   ========================================================================== */

const LEAGUE_DEFS = ${JSON.stringify(leagueDefs)};
const CLUB_ROWS = ${JSON.stringify(clubRows)};
const INITIAL_LEAGUES = ${JSON.stringify(INIT)};
const RESERVE_PARENT = ${JSON.stringify(PARENT)};
const REAL_SQUADS = ${JSON.stringify(SQUADS)};
const REG_DIVIZE = ${JSON.stringify(REG_DIV)};
const CZ_DIST = ${JSON.stringify(CZ_DIST)};
const REGION_NAMES = { PHA: 'Praha', STC: 'Středočeský kraj', JHC: 'Jihočeský kraj', PLK: 'Plzeňský kraj', KVK: 'Karlovarský kraj', ULK: 'Ústecký kraj', LBK: 'Liberecký kraj', HKK: 'Královéhradecký kraj', PAK: 'Pardubický kraj', VYS: 'Kraj Vysočina', JHM: 'Jihomoravský kraj', OLK: 'Olomoucký kraj', ZLK: 'Zlínský kraj', MSK: 'Moravskoslezský kraj' };
`;
// european clubs
const euroRows = []; const euroSquads = {}; let cur = null;
fs.readFileSync(path.join(GEN, 'euro.txt'), 'utf8').split('\n').forEach((line) => {
  const l = line.trim(); if (!l) return;
  if (l.startsWith('#')) { const f = l.slice(1).split('|'); cur = { id: `eu-${f[0]}`, f, players: [] }; euroRows.push(cur); return; }
  const [n, pos, age, h, ft, ca, nat, tr] = l.split('|');
  cur.players.push([n, pos, age, h, ft, ca, nat === 'CZE' ? '' : nat, tr || ''].join('|'));
});
const euroClubRows = euroRows.map((c) => {
  const cas = c.players.map((r) => +r.split('|')[5]).sort((a, b) => b - a).slice(0, 13);
  const base = Math.round((cas.reduce((x, y) => x + y, 0) / cas.length) * 10) / 10;
  euroSquads[c.id] = c.players.join(';');
  const [, name, nick, short, country, color, color2, stadium, pool] = c.f;
  return [c.id, name, nick, short, country, color, color2, stadium, pool, base].join('|');
}).join('\n');
const known = {};
fs.readFileSync(path.join(GEN, 'known.txt'), 'utf8').trim().split('\n').forEach((l) => { const [n, h, ft, tr] = l.split('|'); known[n] = [h ? +h : 0, ft || '', tr || '']; });
const outAll = out + `const EURO_CLUB_ROWS = ${JSON.stringify(euroClubRows)};
const EURO_SQUADS = ${JSON.stringify(euroSquads)};
const KNOWN_PLAYERS = ${JSON.stringify(known)};
`;
fs.writeFileSync(OUT, outAll);
console.log('euro clubs', euroRows.length, 'euro players', euroRows.reduce((s, c) => s + c.players.length, 0));
const nPlayers = Object.values(SQUADS).reduce((s, v) => s + v.split(';').length, 0);
console.log(`leagues ${LEAGUES.length}, clubs ${all.length}, real squads ${Object.keys(SQUADS).length}, players ${nPlayers}, parents ${Object.keys(PARENT).length}, bytes ${out.length}`);
console.log(Object.entries(PARENT).map(([a, b]) => `${CLUBS.get(a).name} -> ${CLUBS.get(b).name}`).join('\n'));
const regCount = {}; all.forEach((c) => { regCount[c.region] = (regCount[c.region] || 0) + 1; }); console.log(regCount);
