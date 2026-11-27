// Převod databáze fotbalunas.cz (sezóna 2026/27) na datové soubory české pyramidy 3.–10. liga
import fs from 'fs';
import path from 'path';

const FU = '/home/claude/data/fu';
const DATA = '/home/claude/data';
const deacc = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const PREFIX = /^(1\.\s*|FK|SK|FC|AC|MFK|TJ|SFC|MAS|SC|FS|MSK|MŠK|SFK|FA|AFK|Sokol|TJ Sokol|Slezský FC|Slavoj|Spartak|Jiskra|Sokol|Tatran|Baník|Union|Junior|Loko|Lokomotiva|Meteor|Bohemia)\s+/i;
function nickOf(name) { let n = name; for (let i = 0; i < 3; i++) { const m = n.replace(PREFIX, ''); if (m === n) break; n = m; } return n.trim() || name; }
const core = (n) => deacc(n).toLowerCase().replace(/\b(1\.|fk|sk|fc|ac|mfk|tj|sfc|slezsky)\b/g, ' ').replace(/\s+/g, ' ').trim();
const isRes = (n) => / [BC]$/.test(n);
const stripRes = (n) => n.replace(/ [BC]$/, '');
const placeKey = (n) => core(nickOf(stripRes(n)).replace(/\s+o\.s\.$/, '').replace(/\s+(19|20)\d\d$/, '').replace(/^\d{4}\s+/, ''));

// --- čištění názvů: rozepsané zkratky obcí, uvozovky a zjevné překlepy v zobrazení databáze
const CLEAN = {
  'Jablonné v Podj.': 'Jablonné v Podještědí', 'Kr. Studánka': 'Krásná Studánka', 'Kr. Studánka B': 'Krásná Studánka B', 'St. Splavy': 'Staré Splavy',
  'Trh.Štěpánov': 'Trhový Štěpánov', 'D. Habartice': 'Dolní Habartice', 'D. Poustevna': 'Dolní Poustevna', 'TJ Slovan Jiřetín p./J.': 'TJ Slovan Jiřetín pod Jedlovou',
  'TJ Spartak Boletice n.L.': 'TJ Spartak Boletice nad Labem', 'TJ VESKO Nová Ves n.N.': 'TJ VESKO Nová Ves nad Nisou', 'H. Branná': 'Horní Branná',
  'TJ Sokol Lípa n. O.': 'TJ Sokol Lípa nad Orlicí', 'Vin. Šumice': 'Vinohradské Šumice', 'Charvátská N.V.': 'Charvátská Nová Ves', 'Moravská N.V.': 'Moravská Nová Ves',
  'V. Bílovice': 'Velké Bílovice', 'V.Němčice': 'Velké Němčice', 'Skalice n.Svitavou': 'Skalice nad Svitavou', 'Petrov-Sob.': 'Petrov-Sobotín', 'Ruda n.M.': 'Ruda nad Moravou',
  'Baník Staré Město p.Sněžníkem': 'Baník Staré Město pod Sněžníkem', 'TJ Hradec n/M': 'TJ Hradec nad Moravicí', 'Hradec n. Svitavou': 'Hradec nad Svitavou',
  'SK Novosedly n. Než': 'SK Novosedly nad Nežárkou', 'TJ Albrechtice v Jiz.horách/Jiřetín': 'TJ Albrechtice v Jizerských horách/Jiřetín',
  'TJ Cukrovar Hrušovany n. Jev.': 'TJ Cukrovar Hrušovany nad Jevišovkou', 'AFK Opatovice n. L.': 'AFK Opatovice nad Labem', 'TJ Slavoj Předměřice n. L.': 'TJ Slavoj Předměřice nad Labem',
  'Sokol Přerov n. Labem': 'Sokol Přerov nad Labem', 'SK Posázavan Poříčí n. S.': 'SK Posázavan Poříčí nad Sázavou', 'SK BUWOL METAL Luka n.Jihl.': 'SK BUWOL METAL Luka nad Jihlavou',
  'SK BUWOL METAL Luka n.Jihl. B': 'SK BUWOL METAL Luka nad Jihlavou B', 'Sokol Brodek u PV': 'Sokol Brodek u Prostějova', 'TJ Lokomotiva ČB': 'TJ Lokomotiva České Budějovice',
  'TJ Nová Ves u ČB': 'TJ Nová Ves u Českých Budějovic', 'SK Horní Suchá "B"': 'SK Horní Suchá B', 'Fk Střelice': 'FK Střelice', 'FK Žulová E': 'FK Žulová B',
  'TJ - Sokol Mistřice': 'TJ Sokol Mistřice', 'T.J. Star Tupadly': 'TJ Star Tupadly', 'TJ Sokol Trojanovice I.': 'TJ Sokol Trojanovice', 'V. Albrechtice': 'Velké Albrechtice',
  'Suchdol': 'Suchdol nad Odrou',
};
// --- rozlišení stejnojmenných klubů z různých obcí (soutěž|název)
const RENAME = {
  '265|TJ Sokol Herálec': 'TJ Sokol Herálec (HB)', '245|Hustopeče': 'Hustopeče nad Bečvou', '314|TJ Sokol Ústí': 'TJ Sokol Ústí (VS)', '92|TJ Sokol Březno': 'TJ Sokol Březno (MB)',
  '61|Struhařov': 'Struhařov (BN)', '377|Struhařov': 'Struhařov (PY)', '358|TJ Sokol Bernartice': 'TJ Sokol Bernartice (TC)', '349|TJ Sokol Lužany': 'TJ Sokol Lužany (PJ)',
  '267|TJ Sokol Leština': 'TJ Sokol Leština (HB)', '166|TJ Sokol Kobeřice': 'TJ Sokol Kobeřice u Brna', '134|FK METEOR Tábor': 'FK METEOR Tábor C', '388|TJ Sokol Kateřinice': 'TJ Sokol Kateřinice (NJ)',
  '248|TJ Sokol Bernartice B': 'TJ Sokol Bernartice B (JE)',
};
// ruční oprava přiřazení okresních přeborů pod I. B třídu tam, kde okresy klubů nejdou spolehlivě odvodit
const OP_PARENT = { NB: 'L7STCC', PZ: 'L7STCD', CR: 'L7PAKA' };

const ids = fs.readFileSync(path.join(FU, 'ids.txt'), 'utf8').trim().split('\n').filter((l) => !l.startsWith('#')).map((l) => { const [kraj, okres, comp, id] = l.split('|'); return { kraj, okres, comp, id }; });
const teams = {};
fs.readFileSync(path.join(FU, 'teams.txt'), 'utf8').trim().split('\n').forEach((l) => {
  const i = l.indexOf('|'); const id = l.slice(0, i); const v = l.slice(i + 1);
  if (v.startsWith('#')) return;
  teams[id] = v.split(' ; ').map((x) => x.trim()).filter(Boolean).map((n) => RENAME[`${id}|${CLEAN[n] || n}`] || CLEAN[n] || n);
});
const comps = ids.filter((x) => teams[x.id]);
const dormant = ids.filter((x) => !teams[x.id]).map((x) => `${x.kraj}${x.okres ? `/${x.okres}` : ''} ${x.comp} (${x.id})`);

// --- kontrola duplicit napříč celou pyramidou (včetně 1. a 2. ligy)
const top = fs.readFileSync('/home/claude/gen/meta_t12.txt', 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('# ')).map((l) => l.split('|')[1]);
const seen = new Map(top.map((n) => [n.toLowerCase(), 'L1/L2']));
const dups = [];
comps.forEach((c) => teams[c.id].forEach((n) => { const k = n.toLowerCase(); if (seen.has(k)) dups.push(`${n}: ${seen.get(k)} + ${c.id}`); else seen.set(k, c.id); }));

// --- okresy
const OKRES = {
  BN: 'Benešov', BE: 'Beroun', KD: 'Kladno', KO: 'Kolín', KH: 'Kutná Hora', ME: 'Mělník', MB: 'Mladá Boleslav', NB: 'Nymburk', PY: 'Praha-východ', PZ: 'Praha-západ', PB: 'Příbram', RA: 'Rakovník',
  CB: 'České Budějovice', CK: 'Český Krumlov', JH: 'Jindřichův Hradec', PI: 'Písek', PT: 'Prachatice', ST: 'Strakonice', TA: 'Tábor',
  DO: 'Domažlice', KT: 'Klatovy', PJ: 'Plzeň-jih', PM: 'Plzeň-město', PS: 'Plzeň-sever', RO: 'Rokycany', TC: 'Tachov', CH: 'Cheb', KV: 'Karlovy Vary', SO: 'Sokolov',
  CV: 'Chomutov', DC: 'Děčín', LT: 'Litoměřice', LN: 'Louny', MO: 'Most', TP: 'Teplice', UL: 'Ústí nad Labem', CL: 'Česká Lípa', JN: 'Jablonec nad Nisou', LB: 'Liberec', SM: 'Semily',
  HK: 'Hradec Králové', JC: 'Jičín', NA: 'Náchod', RK: 'Rychnov nad Kněžnou', TU: 'Trutnov', CR: 'Chrudim', PA: 'Pardubice', SY: 'Svitavy', UO: 'Ústí nad Orlicí',
  HB: 'Havlíčkův Brod', JI: 'Jihlava', PE: 'Pelhřimov', TR: 'Třebíč', ZR: 'Žďár nad Sázavou', BK: 'Blansko', BM: 'Brno', BI: 'Brno-venkov', BV: 'Břeclav', HO: 'Hodonín', VY: 'Vyškov', ZN: 'Znojmo',
  JE: 'Jeseník', OL: 'Olomouc', PV: 'Prostějov', PR: 'Přerov', SU: 'Šumperk', KM: 'Kroměříž', UH: 'Uherské Hradiště', VS: 'Vsetín', ZL: 'Zlín',
  BR: 'Bruntál', FM: 'Frýdek-Místek', KA: 'Karviná', NJ: 'Nový Jičín', OP: 'Opava', OV: 'Ostrava',
};
const OKRES_KRAJ = {};
[['STC', 'BN BE KD KO KH ME MB NB PY PZ PB RA'], ['JHC', 'CB CK JH PI PT ST TA'], ['PLK', 'DO KT PJ PM PS RO TC'], ['KVK', 'CH KV SO'], ['ULK', 'CV DC LT LN MO TP UL'], ['LBK', 'CL JN LB SM'], ['HKK', 'HK JC NA RK TU'], ['PAK', 'CR PA SY UO'], ['VYS', 'HB JI PE TR ZR'], ['JHM', 'BK BM BI BV HO VY ZN'], ['OLK', 'JE OL PV PR SU'], ['ZLK', 'KM UH VS ZL'], ['MSK', 'BR FM KA NJ OP OV']]
  .forEach(([k, s]) => s.split(' ').forEach((o) => { OKRES_KRAJ[o] = k; }));
const SEAT = Object.entries(OKRES).filter(([k]) => !['PY', 'PZ', 'BI', 'PJ', 'PS'].includes(k)).map(([k, v]) => [k, new RegExp(`(^|[^\\p{L}])${v}([^\\p{L}]|$)`, 'u')]).sort((a, b) => OKRES[b[0]].length - OKRES[a[0]].length);
SEAT.push(['PM', /(^|[^\p{L}])Plzeň/u]);

// a) rezervy v okresních soutěžích prozrazují okres mateřského klubu
const evid = new Map();
comps.forEach((c) => { if (!c.okres) return; teams[c.id].forEach((n) => { const k = core(stripRes(n)); if (!evid.has(k)) evid.set(k, c.okres); }); });
// b) okresy z dřívějších dat (kolo 18)
const ABBR = [['S.', 'TJ Sokol '], ['T.', 'TJ '], ['K.', 'SK '], ['F.', 'FK '], ['C.', 'FC '], ['O.', 'Sokol ']];
const old = new Map(); const oldSt = [];
fs.readdirSync(path.join(DATA, 'bak_r19/lower')).forEach((f) => {
  let dist = null; let kraj = null;
  fs.readFileSync(path.join(DATA, 'bak_r19/lower', f), 'utf8').split('\n').forEach((line) => {
    const l = line.trim(); if (!l || l.startsWith('#')) return;
    const m = l.match(/^\[(.+)\]$/);
    if (m) { const [, area] = m[1].split('|'); kraj = OKRES_KRAJ[area] || area; dist = OKRES[area] ? area : null; return; }
    if (l.startsWith('!')) { dist = l.slice(1).trim(); return; }
    let [name, st] = l.split('|').map((x) => x.trim());
    for (const [k, v] of ABBR) if (name.startsWith(k)) { name = v + name.slice(k.length); break; }
    if (dist && dist !== 'PHA') { const k = core(stripRes(name)); if (!old.has(k)) old.set(k, dist); const pk = placeKey(name); if (!old.has(`p:${pk}`)) old.set(`p:${pk}`, dist); }
    if (st) oldSt.push({ name, st, kraj, core: core(name), pk: placeKey(name) });
  });
});
const groupOf = {};
comps.forEach((c) => teams[c.id].forEach((n) => { groupOf[n] = c; }));
const okresOf = {}; const how = { res: 0, old: 0, seat: 0, grp: 0 };
function guess(n, kraj) {
  const k = core(stripRes(n));
  const ok = (o) => o && OKRES_KRAJ[o] === kraj;
  if (ok(evid.get(k))) { how.res++; return evid.get(k); }
  if (ok(old.get(k))) { how.old++; return old.get(k); }
  if (ok(old.get(`p:${placeKey(n)}`))) { how.old++; return old.get(`p:${placeKey(n)}`); }
  for (const [o, re] of SEAT) if (OKRES_KRAJ[o] === kraj && re.test(n)) { how.seat++; return o; }
  return null;
}
comps.forEach((c) => {
  if (c.kraj === 'PHA' || c.kraj === 'CZE') return;
  if (c.okres) { teams[c.id].forEach((n) => { okresOf[n] = c.okres; }); return; }
  const known = teams[c.id].map((n) => [n, guess(n, c.kraj)]);
  const cnt = {}; known.forEach(([, o]) => { if (o) cnt[o] = (cnt[o] || 0) + 1; });
  const maj = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  known.forEach(([n, o]) => { if (!o) how.grp++; okresOf[n] = o || (maj ? maj[0] : Object.keys(OKRES_KRAJ).find((x) => OKRES_KRAJ[x] === c.kraj)); });
});

// --- stavba skupin
const tierOf = (comp) => (comp === 'KP' ? 5 : comp.startsWith('IA') ? 6 : comp.startsWith('IB') ? 7 : comp.startsWith('OP') ? 8 : comp.startsWith('III') ? 9 : comp.startsWith('IV') ? 10 : 0);
const G = [];
comps.forEach((c) => { const t = tierOf(c.comp); if (t >= 6) G.push({ ...c, tier: t, area: c.okres || c.kraj, letter: (c.comp.match(/-([A-H])$/) || [])[1] || '', clubs: teams[c.id] }); });
// jedna aktivní skupina na úrovni a oblasti => bez písmene
const cntArea = {}; G.forEach((g) => { const k = `${g.tier}|${g.area}`; cntArea[k] = (cntArea[k] || 0) + 1; });
G.forEach((g) => { if (cntArea[`${g.tier}|${g.area}`] === 1) g.letter = ''; g.lid = `L${g.tier}${g.area}${g.letter}`; });
const byLid = Object.fromEntries(G.map((g) => [g.lid, g]));
const PHA_PARENT = { 370: 'L6PHAB', 371: 'L6PHAA', 367: 'L7PHAA', 372: 'L7PHAA', 373: 'L7PHAB', 375: 'L8PHAA', 376: 'L8PHAC', 430: 'L8PHAB' };
const countOk = (clubs) => { const m = {}; clubs.forEach((n) => { const o = okresOf[n]; if (o) m[o] = (m[o] || 0) + 1; }); return m; };
G.forEach((g) => { g.ok = countOk(g.clubs); });
// I.A -> KP
G.filter((g) => g.tier === 6).forEach((g) => { g.parent = `L5${g.kraj}`; });
// I.B -> I.A podle shody okresů
const KRAJE = [...new Set(G.map((g) => g.kraj))];
KRAJE.forEach((k) => {
  const ia = G.filter((g) => g.kraj === k && g.tier === 6);
  const ib = G.filter((g) => g.kraj === k && g.tier === 7);
  if (k === 'PHA') { ib.forEach((g) => { g.parent = PHA_PARENT[g.id]; }); return; }
  const score = (a, b) => Object.entries(a.ok).reduce((s, [o, n]) => s + n * (b.ok[o] || 0), 0);
  ib.forEach((g) => { g.parent = ia.reduce((best, x) => (score(g, x) > score(g, best) ? x : best), ia[0]).lid; });
  ia.forEach((a) => { if (!ib.some((g) => g.parent === a.lid) && ib.length > ia.length) { const take = ib.filter((g) => ib.filter((h) => h.parent === g.parent).length > 1).sort((x, y) => score(y, a) - score(x, a))[0]; if (take) take.parent = a.lid; } });
});
// OP -> I.B: okres, jehož kluby v I.B hrají nejčastěji
KRAJE.forEach((k) => {
  const ib = G.filter((g) => g.kraj === k && g.tier === 7);
  G.filter((g) => g.kraj === k && g.tier === 8).forEach((g) => {
    if (k === 'PHA') { g.parent = PHA_PARENT[g.id]; return; }
    if (OP_PARENT[g.area]) { g.parent = OP_PARENT[g.area]; return; }
    const o = g.area;
    const load = (b) => G.filter((x) => x.parent === b.lid && x.tier === 8).length;
    g.parent = ib.reduce((best, b) => ((b.ok[o] || 0) > (best.ok[o] || 0) || ((b.ok[o] || 0) === (best.ok[o] || 0) && load(b) < load(best)) ? b : best), ib[0]).lid;
  });
});
// III./IV. třída
G.filter((g) => g.tier >= 9).forEach((g) => {
  if (g.kraj === 'PHA') { g.parent = PHA_PARENT[g.id]; return; }
  if (g.tier === 9) g.parent = `L8${g.area}`;
  else g.parent = byLid[`L9${g.area}${g.letter}`] ? `L9${g.area}${g.letter}` : `L9${g.area}${G.find((x) => x.tier === 9 && x.area === g.area).letter}`;
});
// okresy skupin: vlastní kluby + okresy podřízených skupin
const order = (m) => Object.entries(m).sort((a, b) => b[1] - a[1]).map(([o]) => o);
[7, 6].forEach((t) => G.filter((g) => g.tier === t && g.kraj !== 'PHA').forEach((g) => {
  const m = { ...g.ok };
  G.filter((x) => x.parent === g.lid).forEach((x) => (x.dists || [x.area]).forEach((o) => { m[o] = (m[o] || 0) + 0.5; }));
  g.dists = order(m);
}));

// --- stadiony z dřívějších dat (jen jednoznačná shoda)
const allNew = comps.flatMap((c) => teams[c.id].map((n) => ({ n, kraj: c.kraj === 'CZE' ? null : c.kraj })));
const stad = {};
const placeOf = (n) => nickOf(stripRes(n)).replace(/\s+o\.s\.$/, '').replace(/\s+(19|20)\d\d$/, '').replace(/^\d{4}\s+/, '').replace(/\s*\([A-Z]{2}\)$/, '');
oldSt.forEach((o) => {
  let hit = allNew.filter((x) => !isRes(x.n) && core(x.n) === o.core);
  if (hit.length !== 1) hit = allNew.filter((x) => !isRes(x.n) && placeKey(x.n) === o.pk && (!x.kraj || x.kraj === o.kraj));
  if (hit.length === 1) stad[hit[0].n] = o.st === 'M' ? `Městský stadion ${placeOf(hit[0].n)}` : o.st;
});

// --- zápis
const line = (n) => (stad[n] ? `${n}|${stad[n]}` : n);
const hdr = '# Zdroj: fotbalunas.cz – tabulky soutěží sezóny 2026/27 (staženo 25. 11. 2026)\n';
const pick = (comp) => teams[comps.find((c) => c.kraj === 'CZE' && c.comp === comp).id];
fs.writeFileSync(path.join(DATA, 'leagues_t3.txt'), `${hdr}[ČFL A]\n${pick('CFL-A').map(line).join('\n')}\n[ČFL B]\n${pick('CFL-B').map(line).join('\n')}\n[MSFL]\n${pick('MSFL').map(line).join('\n')}\n`);
fs.writeFileSync(path.join(DATA, 'leagues_t4.txt'), hdr + 'ABCDEF'.split('').map((L) => `[Divize ${L}]\n${pick(`DIV-${L}`).map(line).join('\n')}`).join('\n') + '\n');
const REG_KP = { PHA: 'Pražský přebor', STC: 'KP Středočeský', JHC: 'KP Jihočeský', PLK: 'KP Plzeňský', KVK: 'KP Karlovarský', ULK: 'KP Ústecký', LBK: 'KP Liberecký', HKK: 'KP Královéhradecký', PAK: 'KP Pardubický', VYS: 'KP Vysočina', JHM: 'KP Jihomoravský', OLK: 'KP Olomoucký', ZLK: 'KP Zlínský', MSK: 'KP Moravskoslezský' };
fs.writeFileSync(path.join(DATA, 'leagues_t5.txt'), hdr + comps.filter((c) => c.comp === 'KP').map((c) => `[${REG_KP[c.kraj]}]\n${teams[c.id].map(line).join('\n')}`).join('\n') + '\n');
let low = `${hdr}# [úroveň|oblast(kraj/okres)|skupina|nadřazená soutěž|okresy skupiny]; !XX = okres následujících klubů\n`;
const tierOrder = (a, b) => KRAJE.indexOf(a.kraj) - KRAJE.indexOf(b.kraj) || a.tier - b.tier || a.area.localeCompare(b.area) || a.letter.localeCompare(b.letter);
[...G].sort(tierOrder).forEach((g) => {
  const dists = g.kraj === 'PHA' ? '' : g.tier >= 8 ? g.area : g.dists.join(',');
  low += `# fotbalunas.cz/soutez/${g.id}\n[${g.tier}|${g.area}|${g.letter}|${g.parent}${dists ? `|${dists}` : ''}]\n`;
  let cur = g.kraj === 'PHA' ? 'PHA' : g.tier >= 8 ? g.area : g.dists[0];
  g.clubs.forEach((n) => {
    const o = g.kraj === 'PHA' || g.tier >= 8 ? cur : okresOf[n];
    if (o !== cur) { low += `!${o}\n`; cur = o; }
    low += `${line(n)}\n`;
  });
});
fs.writeFileSync(path.join(DATA, 'leagues_t6_10.txt'), low);

console.log('soutěží', comps.length, 'spících', dormant.length, '\n  ', dormant.join('\n   '));
console.log('klubů', comps.reduce((s, c) => s + teams[c.id].length, 0), 'okres:', how);
console.log('DUPLICITY', dups.length ? dups.join('\n  ') : 'žádné');
console.log('stadiony převzaty', Object.keys(stad).length, 'z', oldSt.length);
const tiers = {}; G.forEach((g) => { tiers[g.tier] = (tiers[g.tier] || 0) + 1; }); console.log('skupiny 6–10', tiers);
KRAJE.forEach((k) => console.log(k, G.filter((g) => g.kraj === k && g.tier >= 7).map((g) => `${g.lid}->${g.parent}`).join(' ')));
if (process.argv[2] === 'dbg') G.filter((g) => g.tier === 6 || g.tier === 7).forEach((g) => console.log(g.lid, g.id, JSON.stringify(g.ok), '|', g.clubs.map((n) => `${n}[${okresOf[n] || ''}]`).join(', ')));
