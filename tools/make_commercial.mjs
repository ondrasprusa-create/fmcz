// Komerční data hry: ze skutečných dat (data/realita/world-real.js, mimo git) vyrobí
//   src/data/world.js              – data pro hru: vymyšlení hráči, neutrální názvy velkých a zahraničních klubů,
//                                    soutěží a stadionů, nová interní ID (amatérské české kluby a soutěže zůstávají),
//   data/realita/realita-map.json  – převodní tabulka pro balíček Realita (jen u tebe, mimo git).
// Spuštění: node tools/make_commercial.mjs   (výsledek je pokaždé stejný – vše je odvozené z pevného seedu)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const R = await import(path.join(ROOT, 'data/realita/world-real.js'));
const NEUTRAL = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/neutral-names.json'), 'utf8'));
const clone = (x) => JSON.parse(JSON.stringify(x));

/* ---------- pomocné ---------- */
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const abbr = (s) => norm(s).replace(/ /g, '').slice(0, 3).toUpperCase().padEnd(3, 'X');

/* ---------- ligy a úrovně ---------- */
const LEAGUES = clone(R.LEAGUE_DEFS);
const INIT = clone(R.INITIAL_LEAGUES);
const tierOf = {}; const lgOf = {};
LEAGUES.forEach((L) => (INIT[L.id] || []).forEach((id) => { tierOf[id] = L.tier; lgOf[id] = L; }));

/* ---------- kluby ---------- */
const parseRows = (s) => String(s || '').split('\n').filter(Boolean).map((r) => r.split('|'));
const czRows = [...parseRows(R.CLUB_ROWS), ...parseRows(R.FACR_CLUB_ROWS)];
const euroRows = parseRows(R.EURO_CLUB_ROWS);
const worldRows = parseRows(R.WORLD_CLUB_ROWS);
const CZ_IDS = new Set(czRows.map((r) => r[0]));
const nationOf = {};
euroRows.forEach((r) => { nationOf[r[0]] = r[4]; });
worldRows.forEach((r) => { nationOf[r[0]] = r[10] || nationOf[r[0]]; });
czRows.forEach((r) => { if (!nationOf[r[0]]) nationOf[r[0]] = 'CZE'; });
const RES = clone(R.RESERVE_PARENT);
const allRealClubNames = new Set([...czRows, ...euroRows, ...worldRows].flatMap((r) => [norm(r[1]), norm(r[2])]));

// které kluby dostanou neutrální název: česká 1. a 2. liga, jejich B/C týmy, všechny zahraniční
const renamed = new Set();
Object.keys(NEUTRAL).filter((k) => !k.startsWith('_')).forEach((id) => renamed.add(id));
Object.entries(RES).forEach(([b, a]) => { if (renamed.has(a)) renamed.add(b); });
[...euroRows, ...worldRows].forEach((r) => { if (r[0] && nationOf[r[0]] !== 'CZE') renamed.add(r[0]); });

// nová interní ID (stabilní: podle pořadí v datech)
const idMap = {}; const ctr = {};
const newId = (id) => {
  if (idMap[id]) return idMap[id];
  const cc = (nationOf[id] || 'CZE').toLowerCase();
  ctr[cc] = (ctr[cc] || 0) + 1;
  idMap[id] = `${cc}-${String(ctr[cc]).padStart(3, '0')}`;
  return idMap[id];
};
[...czRows, ...euroRows, ...worldRows].forEach((r) => { if (renamed.has(r[0])) newId(r[0]); });
const mapId = (id) => idMap[id] || id;

// generátor neutrálních názvů zahraničních klubů podle jazyka
const G = {
  en: { pre: ['North', 'South', 'East', 'West', 'King', 'Ash', 'Brook', 'Elm', 'Stone', 'Red', 'Black', 'Oak', 'Mill', 'Bridge', 'Green', 'High', 'Wood', 'Marsh', 'Hart', 'Thorn', 'Fair', 'Cold', 'Hollow', 'Lark'], suf: ['field', 'ham', 'bury', 'wick', 'ton', 'mouth', 'ford', 'ley', 'stead', 'worth', 'borough', 'gate', 'port', 'dale', 'combe', 'more'], club: ['United', 'Rovers', 'Athletic', 'Town', 'City', 'Albion', 'Wanderers', 'FC', 'County'], after: true, st: (p) => `${p} Park` },
  es: { pre: ['Villa', 'Monte', 'Puerto', 'Valle', 'Sierra', 'Río', 'Costa', 'Torre', 'Campo', 'Vega', 'Alameda', 'Peña'], suf: ['verde', 'alta', 'del Sol', 'nueva', 'real', 'dorada', 'blanca', 'del Mar', 'luna', 'roca', 'clara', 'serena'], club: ['CD', 'UD', 'Real', 'Atlético', 'CF', 'Deportivo', 'Racing', 'SD'], st: (p) => `Estadio Municipal ${p}` },
  pt: { pre: ['Vila', 'Porto', 'Monte', 'Ribeira', 'Campo', 'Serra', 'Praia', 'Vale', 'Torre'], suf: ['Nova', 'Alta', 'Verde', 'Real', 'do Sul', 'Dourada', 'Grande', 'Formosa', 'Bela'], club: ['SC', 'FC', 'Clube', 'Desportivo', 'Atlético', 'União'], st: (p) => `Estádio Municipal ${p}` },
  fr: { pre: ['Mont', 'Val', 'Bois', 'Port', 'Belle', 'Clair', 'Pont', 'Haut', 'Saint-Roch', 'Grand'], suf: ['-sur-Mer', 'rivière', 'fleur', 'lac', 'mont', 'ville', 'champs', 'vallon', 'roche'], club: ['FC', 'AS', 'Olympique', 'Stade', 'RC', 'US', 'SC'], st: (p) => `Stade Municipal ${p}` },
  de: { pre: ['Wald', 'Berg', 'Linden', 'Stein', 'Hohen', 'Neu', 'Eichen', 'Sonnen', 'Tal', 'Rosen', 'Birken', 'Grün'], suf: ['hausen', 'heim', 'feld', 'dorf', 'burg', 'stadt', 'bach', 'au', 'tal', 'brück'], club: ['FC', 'SV', 'VfB', 'TSV', 'SC', '1. FC', 'FSV', 'VfL'], st: (p) => `Stadion ${p}` },
  it: { pre: ['Monte', 'Villa', 'Porto', 'Castel', 'Valle', 'Borgo', 'Rocca', 'Colle', 'Pieve'], suf: ['verde', 'alto', 'nuovo', 'mare', 'fiore', 'chiaro', 'bello', 'sereno', 'antico'], club: ['AC', 'US', 'AS', 'SS', 'FC', 'Calcio'], st: (p) => `Stadio Comunale ${p}` },
  nl: { pre: ['Noord', 'Zuid', 'Oost', 'West', 'Hoog', 'Laag', 'Groen', 'Berg', 'Duin'], suf: ['veld', 'wijk', 'dam', 'dorp', 'hoven', 'broek', 'meer', 'horst', 'zand'], club: ['FC', 'SV', 'VV', 'SC', 'Sportclub'], st: (p) => `Sportpark ${p}` },
  no: { pre: ['Nord', 'Syd', 'Øst', 'Vest', 'Fjell', 'Strand', 'Skog', 'Elv', 'Lund', 'Sjø'], suf: ['by', 'vik', 'dal', 'holm', 'berg', 'sund', 'havn', 'nes', 'stad'], club: ['IF', 'FK', 'BK', 'IK', 'SK'], st: (p) => `${p} Stadion` },
  sl: { pre: ['Novo', 'Staro', 'Belo', 'Gorno', 'Dolno', 'Zlato', 'Krasno', 'Velko', 'Bistro', 'Jasno'], suf: ['grad', 'polje', 'selo', 'voda', 'gora', 'dol', 'most', 'brdo', 'lug'], club: ['FK', 'NK', 'KS', 'FC', 'SK'], st: (p) => `Gradski stadion ${p}` },
  tr: { pre: ['Yeni', 'Kara', 'Ak', 'Gök', 'Deniz', 'Dağ', 'Yıldız', 'Gül', 'Su'], suf: ['kent', 'tepe', 'köy', 'ova', 'yurt', 'pınar'], club: ['spor', 'SK', 'FK'], glue: true, st: (p) => `${p} Stadyumu` },
  gr: { pre: ['Neo', 'Ano', 'Kato', 'Agios', 'Palaio', 'Megalo'], suf: ['polis', 'chori', 'kastro', 'limani', 'vouno', 'kampos'], club: ['AO', 'PAE', 'FC', 'Athlitikos'], st: (p) => `Dimotiko Gipedo ${p}` },
  hu: { pre: ['Új', 'Kis', 'Nagy', 'Fehér', 'Arany', 'Zöld', 'Felső'], suf: ['falva', 'vár', 'hegy', 'völgy', 'kút', 'szeg'], club: ['FC', 'SE', 'TE', 'SC'], st: (p) => `${p} Stadion` },
  ro: { pre: ['Valea', 'Muntele', 'Lunca', 'Dealul', 'Câmpia', 'Izvorul'], suf: [' Verde', ' Mare', ' Nouă', ' Albă', ' Lungă', ' Mică'], club: ['FC', 'CS', 'ACS', 'Sportul'], st: (p) => `Stadionul Municipal ${p}` },
  xx: { pre: ['Nova', 'Port', 'Alta', 'Bel', 'Mar', 'San', 'Lan', 'Kor', 'Dar', 'Sol', 'Rio', 'Tal', 'Ken', 'Amar', 'Zan', 'Kai', 'Lumo', 'Oro', 'Vel', 'Ras', 'Ital', 'Mira', 'Sena', 'Tora'], suf: ['vista', 'ville', 'mar', 'dor', 'ena', 'ia', 'ova', 'ana', 'ito', 'umi', 'ara', 'oni', 'esh', 'abad', 'ura', 'ino'], club: ['FC', 'SC', 'Sporting', 'Athletic', 'United', 'City', 'Stars', 'Club'], after: true, st: (p) => `${p} Stadium` },
};
const LANG = {
  en: 'ENG SCO WAL NIR IRL USA AUS CAN NZL JAM', es: 'ESP MEX ARG COL CHI URU PER ECU PAR VEN BOL CRC HON', pt: 'POR BRA ANG CPV MOZ', fr: 'FRA BEL MAR ALG TUN SEN CIV CMR MLI COD GAB',
  de: 'GER AUT SUI', it: 'ITA', nl: 'NED SUR CUW', no: 'NOR DEN SWE FIN ISL', sl: 'POL CRO SRB SVK SVN BIH UKR RUS BUL MNE MKD KOS CZE KAZ BLR', tr: 'TUR AZE', gr: 'GRE CYP', hu: 'HUN', ro: 'ROU MDA',
};
const langOf = (cc) => Object.keys(LANG).find((k) => LANG[k].split(' ').includes(cc)) || 'xx';
const usedClubNames = new Set();
function genClub(id, cc, real) {
  const L = G[langOf(cc)];
  const r = rng(hash(`club:${id}`));
  for (let k = 0; k < 400; k++) {
    let place = pick(r, L.pre) + pick(r, L.suf);
    place = place.replace(/^./, (c) => c.toUpperCase());
    const club = pick(r, L.club);
    const name = L.glue ? `${place}${club === 'spor' ? 'spor' : ` ${club}`}` : L.after ? `${place} ${club}` : `${club} ${place}`;
    const n = norm(name);
    if (usedClubNames.has(n) || allRealClubNames.has(n) || allRealClubNames.has(norm(place)) || norm(real).includes(norm(place))) continue;
    usedClubNames.add(n);
    return { name, nick: place, short: abbr(place), stadium: L.st(place) };
  }
  throw new Error(`Nepodařilo se vymyslet název pro ${id}`);
}

const clubNames = {}; // nové ID → { name, nick, short, stadium }
const realClubNames = {}; // nové ID → skutečné { name, nick, short, stadium } (pro balíček Realita)
const czById = Object.fromEntries(czRows.map((r) => [r[0], r]));
czRows.forEach((r) => {
  if (!renamed.has(r[0])) return;
  const parent = RES[r[0]];
  const base = NEUTRAL[parent || r[0]];
  if (!base) throw new Error(`Chybí neutrální název pro ${r[0]}`);
  const suffix = parent ? (/ C$/.test(r[1]) ? ' C' : ' B') : '';
  clubNames[idMap[r[0]]] = { name: base[0] + suffix, nick: base[1] + suffix, short: base[2], stadium: parent ? `${base[3]} – vedlejší hřiště` : base[3] };
  realClubNames[idMap[r[0]]] = { name: r[1], nick: r[2], short: r[3], stadium: r[7] };
});
[...euroRows, ...worldRows].forEach((r) => {
  const id = r[0]; const nid = idMap[id];
  if (!nid || clubNames[nid]) return;
  const cc = nationOf[id];
  const parent = RES[id];
  if (parent && clubNames[idMap[parent]]) { const p = clubNames[idMap[parent]]; clubNames[nid] = { name: `${p.name} B`, nick: `${p.nick} B`, short: p.short, stadium: `${p.stadium} – vedlejší hřiště` }; }
  else clubNames[nid] = genClub(id, cc, r[1]);
  realClubNames[nid] = { name: r[1], nick: r[2], short: r[3], stadium: r[7] };
});
// české amatérské kluby (3. liga a níž): ID zůstává (kvůli rozehraným kariérám), název bez značky klubu, jen obec
const BRAND = new Set('Sokol SOKOL Slavoj Spartak Jiskra Baník Slovan Tatran Slavia Sparta Čechie Union Lokomotiva Loko Viktoria Viktorie Start Dynamo Olympia Olympie Bohemia Bohemians Junior Družba Rapid Fotbalová Fotbal Akademie Meteor Lev Vltavan Hraničář Prague Motorlet Admira Aritma Unie Senco Okula Tempo Hvězda Slavie Sigma Zbrojovka Dukla Zenit Kotva Agro Agria Jednota Lokomotiva Spartak Sportovní Klub Klubu Slovanu Mládí Mládež Football Club Fotbalový Sportclub Sporting Arsenal Real Inter Calcio Stadion Hanácká Slovácko Atletico Partizán Spartakus Svornost Orel Dělnická Lokomotivy Montas Dosta Mikulášek Zálesí Fortuna Iskra Avia Viktorka Trnávka Turbo Draken Torpédo Victoria Vitality Energie Kovo Kovostroj Tesla Chemik Elektro Energetik Strojírny Rudá Hvězdy Sokola Viktorií Dynama Elko Football Club Huhtamaki Kofola Fatra Kovofiniš Hrtus & Partner Moravan Rozvoj Maraton Blaník Posázavan Jívan Dálnice Praga Raptors Partisan Galaksia Prosex Alexe Zbura Mezinárodní Svaz Mládeže Bospor Sport-Club Městský škola Povltavská Beskyd Malše Uhelné sklady Ambassadors International GORDIC Galaksia'.split(' '));
const czPrefixes = ['TJ', 'SK', 'FK', 'SC', 'AFK', 'FC'];
const amateurPlace = (nick) => nick.replace('Český Lev ', '').replace(/ [BC]$/, '').split(/\s+/).filter((t) => t && !BRAND.has(t) && !/\d/.test(t) && !/^\p{Lu}{2,}$/u.test(t) && !/^[A-Z]-?\d/.test(t)).join(' ').replace(/^- | -$/g, '').trim();
const PRAGUE = 'Kunratice Chodov Hostivař Radotín Zbraslav Modřany Řepy Stodůlky Letňany Kbely Ruzyně Suchdol Troja Libeň Karlín Smíchov Nusle Krč Michle Strašnice Malešice Hloubětín Čakovice Satalice Uhříněves Petrovice Lipence Slivenec Řeporyje Zličín Ďáblice Vinoř Běchovice Klánovice Koloděje Dubeč Benice Kolovraty Lochkov Komořany Braník Vysočany Prosek Střížkov Bohnice Kobylisy Bubeneč Břevnov Motol Košíře Jinonice Butovice Hlubočepy Záběhlice Vršovice Žižkov Holešovice Dejvice Vokovice Liboc'.split(' ');
const praguePick = {}; const usedPrague = new Set();
czRows.forEach((r) => {
  if (renamed.has(r[0]) || clubNames[r[0]]) return;
  const parent = RES[r[0]];
  const suffix = / C$/.test(r[1]) ? ' C' : / B$/.test(r[1]) || parent ? ' B' : '';
  let place = amateurPlace(r[2]) || amateurPlace(String(r[7] || '').replace(/^Hřiště /, ''));
  if (!place) { const w = r[2].replace(/ [BC]$/, '').split(/\s+/).find((t) => !/\d/.test(t) && !czPrefixes.includes(t) && /^\p{Lu}{2,}$/u.test(t)); if (w) place = w[0] + w.slice(1).toLowerCase(); else console.log('amatér bez obce:', r[1]); }
  // pražské kluby: obecné „Praha“ nahradí čtvrť, ať se nepletou
  if (!place || /^Praha( [IVX]+)?$/.test(place)) { const key = r[1].replace(/ [BC]$/, ''); praguePick[key] ??= PRAGUE.find((d, i) => i >= Math.floor(rng(hash(`pha:${key}`))() * PRAGUE.length) && !usedPrague.has(d)) || PRAGUE.find((d) => !usedPrague.has(d)); usedPrague.add(praguePick[key]); place = `Praha-${praguePick[key]}`; }
  const rr = rng(hash(`am:${r[1].replace(/ [BC]$/, "")}`)); const start = Math.floor(rr() * czPrefixes.length);
  let name = null;
  for (let k = 0; k < czPrefixes.length * 2 && !name; k++) {
    const n = `${czPrefixes[(start + k) % czPrefixes.length]} ${place}${k >= czPrefixes.length ? `-${['Sever', 'Jih', 'Západ', 'Východ', 'Střed', 'Město'][k % 6]}` : ''}${suffix}`;
    if (!usedClubNames.has(norm(n)) && !allRealClubNames.has(norm(n))) name = n;
  }
  if (!name) throw new Error(`Nepodařilo se vymyslet název pro ${r[0]}`);
  usedClubNames.add(norm(name));
  clubNames[r[0]] = { name, nick: place + suffix, short: r[3], stadium: r[7] ? `Hřiště ${place}` : r[7] };
  realClubNames[r[0]] = { name: r[1], nick: r[2], short: r[3], stadium: r[7] };
});
// kontrola: žádný neutrální název nesmí být skutečný
Object.values(clubNames).forEach((c) => { if (allRealClubNames.has(norm(c.name))) throw new Error(`Neutrální název koliduje se skutečným: ${c.name}`); });

/* ---------- jména hráčů ---------- */
const CZ_FIRST = ['Jan', 'Tomáš', 'Lukáš', 'Jakub', 'Martin', 'Ondřej', 'Petr', 'David', 'Adam', 'Filip', 'Michal', 'Matěj', 'Vojtěch', 'Daniel', 'Pavel', 'Jiří', 'Marek', 'Josef', 'Radek', 'Roman', 'Patrik', 'Dominik', 'Šimon', 'Vít', 'Antonín', 'Libor', 'Zdeněk', 'Aleš', 'Václav', 'Karel', 'Stanislav', 'Milan', 'Denis', 'Kryštof', 'Štěpán', 'Richard', 'Robert', 'Michael', 'Erik', 'Viktor', 'Oskar', 'Matyáš', 'Tadeáš', 'Hynek', 'Bořek', 'Jaroslav', 'Miroslav', 'Vladimír', 'Ladislav', 'Luboš', 'Lubomír', 'Ivan', 'Igor', 'Jindřich', 'Kamil', 'Leoš', 'Lumír', 'Marcel', 'Mojmír', 'Norbert', 'Oldřich', 'Otakar', 'Přemysl', 'Radim', 'Radovan', 'René', 'Rostislav', 'Samuel', 'Sebastián', 'Silvestr', 'Šimon', 'Teodor', 'Tobiáš', 'Vilém', 'Vratislav', 'Zbyněk', 'Zikmund', 'Bohumil', 'Bohuslav', 'Dalibor', 'Drahomír', 'Emil', 'František', 'Hubert', 'Ignác', 'Jáchym', 'Jonáš', 'Kristián', 'Lukas', 'Mikuláš', 'Nikolas', 'Ondra', 'Prokop', 'Radoslav', 'Rudolf', 'Svatopluk', 'Tibor', 'Valentýn', 'Vavřinec', 'Viliam'];
const CZ_LAST = ['Novák', 'Svoboda', 'Novotný', 'Dvořák', 'Černý', 'Procházka', 'Kučera', 'Veselý', 'Horák', 'Němec', 'Pokorný', 'Pospíšil', 'Hájek', 'Jelínek', 'Král', 'Růžička', 'Beneš', 'Fiala', 'Sedláček', 'Doležal', 'Zeman', 'Kolář', 'Navrátil', 'Čermák', 'Vaněk', 'Urban', 'Blažek', 'Kříž', 'Kovář', 'Bartoš', 'Vlček', 'Polák', 'Musil', 'Kopecký', 'Šimek', 'Konečný', 'Malý', 'Holub', 'Štěpánek', 'Kadlec', 'Vávra', 'Matoušek', 'Bureš', 'Říha', 'Tichý', 'Hruška', 'Mach', 'Moravec', 'Hladík', 'Vacek', 'Šafránek', 'Pešek', 'Kratochvíl', 'Staněk', 'Janda', 'Hrubý', 'Soukup', 'Pavlík', 'Kubát', 'Brož', 'Sýkora', 'Mareš', 'Skála', 'Toman', 'Lang', 'Vojtíšek', 'Zelenka', 'Mikeš', 'Rybář', 'Hanák', 'Klíma', 'Ptáček', 'Dušek', 'Kalina', 'Machala', 'Stejskal', 'Hronek', 'Bílek', 'Chalupa', 'Nedoma', 'Adámek', 'Bednář', 'Beránek', 'Bláha', 'Boháč', 'Bouček', 'Brabec', 'Burian', 'Cibulka', 'Čech', 'Charvát', 'Chvátal', 'Dlouhý', 'Doubek', 'Dostál', 'Drábek', 'Dvorský', 'Fanta', 'Fišer', 'Formánek', 'Gregor', 'Havel', 'Havlíček', 'Holeček', 'Holý', 'Hora', 'Horký', 'Hrdina', 'Hromádka', 'Hudec', 'Husák', 'Jakeš', 'Janků', 'Jaroš', 'Ježek', 'Jireš', 'Kafka', 'Kaiser', 'Kalous', 'Kasal', 'Klement', 'Kohout', 'Kokeš', 'Koubek', 'Kozel', 'Krejčí', 'Krupička', 'Kuba', 'Kubíček', 'Kunc', 'Kupka', 'Kvasnička', 'Lebeda', 'Lukeš', 'Macek', 'Majer', 'Marek', 'Mašek', 'Matějka', 'Mazánek', 'Mládek', 'Mrázek', 'Nejedlý', 'Nosek', 'Ondráček', 'Paur', 'Petrů', 'Pivoňka', 'Plachý', 'Pokora', 'Prokeš', 'Pšenička', 'Rada', 'Rak', 'Rambousek', 'Rejha', 'Roubal', 'Rychtář', 'Šebek', 'Šindelář', 'Škoda', 'Šmíd', 'Šťastný', 'Štorek', 'Šulc', 'Šváb', 'Švec', 'Tesař', 'Tomek', 'Trnka', 'Tůma', 'Uher', 'Valenta', 'Vaculík', 'Vala', 'Večeřa', 'Vlk', 'Vojtěch', 'Vondra', 'Vrba', 'Vybíral', 'Zach', 'Zajíc', 'Zavadil', 'Zedník', 'Žák', 'Žižka', 'Bartůněk', 'Bárta', 'Bečka', 'Bělík', 'Borovička', 'Brázda', 'Cimbálek', 'Čapek', 'Čížek', 'Dohnal', 'Drozd', 'Duda', 'Fojtík', 'Fuchs', 'Gabriel', 'Hampl', 'Hanzlík', 'Hejda', 'Hloušek', 'Holík', 'Hošek', 'Hrabal', 'Hubáček', 'Jandera', 'Jedlička', 'Jindra', 'Kaňka', 'Kašpar', 'Klouda', 'Kocián', 'Kolman', 'Kopřiva', 'Kos', 'Krátký', 'Kroupa', 'Kudrna', 'Lacina', 'Lorenc', 'Malina', 'Mácha', 'Mertl', 'Michálek', 'Mlejnek', 'Mottl', 'Mynář', 'Novák', 'Oliva', 'Palouš', 'Panáček', 'Pazdera', 'Pecha', 'Pilař', 'Plíva', 'Polívka', 'Pražák', 'Pulkrábek', 'Rejman', 'Richter', 'Rosa', 'Rybka', 'Řezníček', 'Sadílek', 'Schejbal', 'Slanina', 'Slavík', 'Smetana', 'Sojka', 'Srb', 'Stibor', 'Strnad', 'Suchánek', 'Sviták', 'Šebesta', 'Šimáček', 'Škorpil', 'Šnajdr', 'Šustr', 'Talacko', 'Tauber', 'Teplý', 'Truhlář', 'Turek', 'Vágner', 'Vencl', 'Verner', 'Vích', 'Vitásek', 'Vodička', 'Volf', 'Vosátko', 'Vrána', 'Zahradník', 'Zápotocký', 'Zbořil', 'Zemánek', 'Zikán', 'Žemlička'];
const realPlayerNames = new Set();
const collect = (tbl) => Object.values(tbl || {}).forEach((rows) => rows.split(';').forEach((r) => { const n = r.split('|')[0]; if (n) realPlayerNames.add(norm(n)); }));
collect(R.REAL_SQUADS); collect(R.EURO_SQUADS); collect(R.WORLD_STARS);
Object.keys(R.KNOWN_PLAYERS || {}).forEach((n) => realPlayerNames.add(norm(n)));
const realLast = new Set([...realPlayerNames].map((n) => n.split(' ').slice(-1)[0]));
const poolFor = (nat) => {
  if (!nat || nat === 'CZE') return [CZ_FIRST, CZ_LAST];
  const W = R.WORLD_NAMES[nat] || R.WORLD_NAMES.MIX || R.WORLD_NAMES.ENG;
  return [W[0], W[1]];
};
const usedPlayer = new Set(); const nameMap = {}; // `${newClub}|${real}` → fictional
function fictional(real, nat, club) {
  const key = `${club}|${real}`;
  if (nameMap[key]) return nameMap[key];
  const [F, Ls] = poolFor(nat);
  const r = rng(hash(`pl:${club}:${real}`));
  for (let k = 0; k < 400; k++) {
    const n = `${pick(r, F)} ${pick(r, Ls)}`;
    const nn = norm(n);
    if (usedPlayer.has(nn) || realPlayerNames.has(nn)) continue;
    if (k < 200 && nn.split(' ').slice(-1)[0] === norm(real).split(' ').slice(-1)[0]) continue; // ne stejné příjmení jako originál
    usedPlayer.add(nn); nameMap[key] = n; return n;
  }
  // malý fond jmen (exotické národnosti): doplnit české příjmení
  for (let k = 0; k < 400; k++) { const n = `${pick(r, F)} ${pick(r, CZ_LAST)}`; const nn = norm(n); if (!usedPlayer.has(nn) && !realPlayerNames.has(nn)) { usedPlayer.add(nn); nameMap[key] = n; return n; } }
  throw new Error(`Nelze vymyslet jméno pro ${real}`);
}
const realRows = {}; // pro balíček Realita: tabulka → nové ID → skutečný řetězec
function convSquads(tbl, nameIdx, natIdx, label) {
  const out = {}; realRows[label] = {};
  Object.entries(tbl || {}).forEach(([cid, rows]) => {
    const nid = mapId(cid);
    realRows[label][nid] = rows;
    const cc = nationOf[cid] || 'CZE';
    out[nid] = rows.split(';').map((row) => {
      const a = row.split('|');
      if (!a[nameIdx]) return row;
      a[nameIdx] = fictional(a[nameIdx], a[natIdx] || cc, nid);
      return a.join('|');
    }).join(';');
  });
  return out;
}
const REAL_SQUADS = convSquads(R.REAL_SQUADS, 0, 3, 'REAL_SQUADS');
const EURO_SQUADS = convSquads(R.EURO_SQUADS, 0, 6, 'EURO_SQUADS');
const WORLD_STARS = convSquads(R.WORLD_STARS, 0, 4, 'WORLD_STARS');
// statistiky z fotbal.cz: jména stejně jako v soupiskách (podle klubu); bez soupisky → vymyšlené
const FACR_STATS = {}; realRows.FACR_STATS = {};
Object.entries(R.FACR_STATS || {}).forEach(([cid, s]) => {
  const nid = mapId(cid); realRows.FACR_STATS[nid] = s;
  const parts = s.split(';');
  FACR_STATS[nid] = [parts[0], ...parts.slice(1).map((row) => { const a = row.split('|'); if (a[0]) a[0] = fictional(a[0], nationOf[cid] || 'CZE', nid); return a.join('|'); })].join(';');
});

/* ---------- přemapování ID ve všech tabulkách ---------- */
const remapKeys = (o, f = (v) => v) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [mapId(k), f(v)]));
const INITIAL_LEAGUES = Object.fromEntries(Object.entries(INIT).map(([k, ids]) => [k, ids.map(mapId)]));
const RESERVE_PARENT = Object.fromEntries(Object.entries(RES).map(([k, v]) => [mapId(k), mapId(v)]));
const CZ_DIST = remapKeys(R.CZ_DIST);
const FACR_BASE = remapKeys(R.FACR_BASE);
const FACR_TABLE = remapKeys(R.FACR_TABLE);
const CUP_COEF = remapKeys(R.CUP_COEF);
const deepIds = (x) => (typeof x === 'string' ? mapId(x) : Array.isArray(x) ? x.map(deepIds) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [mapId(k), deepIds(v)])) : x);
const CUP_REAL = deepIds(R.CUP_REAL);
const rowOut = (r, cols) => cols.map((c) => r[c] ?? '').join('|');
const CLUB_ROWS = parseRows(R.CLUB_ROWS).map((r) => { const nid = mapId(r[0]); const c = clubNames[nid]; if (c) { r = [...r]; r[0] = nid; r[1] = c.name; r[2] = c.nick; r[3] = c.short; r[7] = c.stadium; } return r.join('|'); }).join('\n');
const FACR_CLUB_ROWS = '\n' + parseRows(R.FACR_CLUB_ROWS).map((r) => { const nid = mapId(r[0]); const c = clubNames[nid]; if (c) { r = [...r]; r[0] = nid; r[1] = c.name; r[2] = c.nick; r[3] = c.short; r[7] = c.stadium; } return r.join('|'); }).join('\n');
const convWorldRows = (rows) => rows.map((r) => { const nid = mapId(r[0]); const c = clubNames[nid]; r = [...r]; r[0] = nid; if (c) { r[1] = c.name; r[2] = c.nick; r[3] = c.short; r[7] = c.stadium; } return r.join('|'); }).join('\n');
const EURO_CLUB_ROWS = convWorldRows(euroRows);
const WORLD_CLUB_ROWS = convWorldRows(worldRows);

/* ---------- soutěže ---------- */
const realLeagues = {};
const countryName = Object.fromEntries(R.WORLD_COUNTRIES.map((c) => [c.code, c.name]));
const groups = {};
LEAGUES.forEach((L) => { const k = `${L.country}|${L.tier}`; (groups[k] = groups[k] || []).push(L); });
const LEAGUE_DEFS = LEAGUES.map((L) => {
  const neutral = L.country !== 'CZE' || L.tier <= 3;
  if (!neutral) return L;
  realLeagues[L.id] = { name: L.name, full: L.full, short: L.short };
  const g = groups[`${L.country}|${L.tier}`]; const gi = g.indexOf(L);
  const grp = g.length > 1 ? ` – sk. ${String.fromCharCode(65 + gi)}` : '';
  const short = `${L.tier}. liga${grp}`;
  const full = L.country === 'CZE' ? short : `${countryName[L.country] || L.country} – ${short}`;
  return { ...L, name: full, full, short };
});

/* ---------- zápis ---------- */
const js = (v) => JSON.stringify(v);
const out = `/* KOMERČNÍ DATA – generuje tools/make_commercial.mjs ze skutečných dat (data/realita, mimo git). Needitovat ručně.
   Hráči velkých soutěží a zahraničních klubů jsou vymyšlení; české amatérské kluby mají vymyšlený název z obce,
   soutěže od 4. ligy mají obecné názvy (divize, přebory, třídy). Skutečná jména si uživatel vloží sám (soupiska z fotbal.cz) nebo balíčkem. */
const LEAGUE_DEFS = ${js(LEAGUE_DEFS)};
const CLUB_ROWS = ${js(CLUB_ROWS)};
const INITIAL_LEAGUES = ${js(INITIAL_LEAGUES)};
const RESERVE_PARENT = ${js(RESERVE_PARENT)};
const REAL_SQUADS = ${js(REAL_SQUADS)};
const REG_DIVIZE = ${js(R.REG_DIVIZE)};
const CZ_DIST = ${js(CZ_DIST)};
const REGION_NAMES = ${js(R.REGION_NAMES)};
const EURO_CLUB_ROWS = ${js(EURO_CLUB_ROWS)};
const EURO_SQUADS = ${js(EURO_SQUADS)};
const KNOWN_PLAYERS = {};
const FACR_CLUB_ROWS = ${js(FACR_CLUB_ROWS)};
const FACR_BASE = ${js(FACR_BASE)};
const FACR_STATS = ${js(FACR_STATS)};
const FACR_TABLE = ${js(FACR_TABLE)};
const WORLD_COUNTRIES = ${js(R.WORLD_COUNTRIES)};
const WORLD_CLUB_ROWS = ${js(WORLD_CLUB_ROWS)};
const WORLD_STARS = ${js(WORLD_STARS)};
const WORLD_NAMES = ${js(R.WORLD_NAMES)};
const WORLD_NAMES_RESET = ${js(R.WORLD_NAMES_RESET)};
const CUP_COEF = ${js(CUP_COEF)};
const CUP_REAL = ${js(CUP_REAL)};
const ADDED_PLAYERS = [];
export { LEAGUE_DEFS, CLUB_ROWS, INITIAL_LEAGUES, RESERVE_PARENT, REAL_SQUADS, REG_DIVIZE, CZ_DIST, REGION_NAMES, EURO_CLUB_ROWS, EURO_SQUADS, KNOWN_PLAYERS, FACR_CLUB_ROWS, FACR_BASE, FACR_STATS, FACR_TABLE, WORLD_COUNTRIES, WORLD_CLUB_ROWS, WORLD_STARS, WORLD_NAMES, WORLD_NAMES_RESET, CUP_COEF, CUP_REAL, ADDED_PLAYERS };
`;
fs.writeFileSync(path.join(ROOT, 'src/data/world.js'), out);
// osobní varianta: skutečná jména a názvy, ale nová ID (vývojový server ji použije místo komerční, viz vite.config.js)
const realRowsOut = (rows) => rows.map((r) => { r = [...r]; r[0] = mapId(r[0]); return r.join('|'); }).join('\n');
const realOut = out
  .replace(/^const LEAGUE_DEFS = .*$/m, `const LEAGUE_DEFS = ${js(LEAGUES)};`)
  .replace(/^const CLUB_ROWS = .*$/m, `const CLUB_ROWS = ${js(realRowsOut(parseRows(R.CLUB_ROWS)))};`)
  .replace(/^const FACR_CLUB_ROWS = .*$/m, `const FACR_CLUB_ROWS = ${js('\n' + realRowsOut(parseRows(R.FACR_CLUB_ROWS)))};`)
  .replace(/^const EURO_CLUB_ROWS = .*$/m, `const EURO_CLUB_ROWS = ${js(realRowsOut(euroRows))};`)
  .replace(/^const WORLD_CLUB_ROWS = .*$/m, `const WORLD_CLUB_ROWS = ${js(realRowsOut(worldRows))};`)
  .replace(/^const REAL_SQUADS = .*$/m, `const REAL_SQUADS = ${js(realRows.REAL_SQUADS)};`)
  .replace(/^const EURO_SQUADS = .*$/m, `const EURO_SQUADS = ${js(realRows.EURO_SQUADS)};`)
  .replace(/^const WORLD_STARS = .*$/m, `const WORLD_STARS = ${js(realRows.WORLD_STARS)};`)
  .replace(/^const FACR_STATS = .*$/m, `const FACR_STATS = ${js(realRows.FACR_STATS)};`)
  .replace(/^const KNOWN_PLAYERS = .*$/m, `const KNOWN_PLAYERS = ${js(R.KNOWN_PLAYERS)};`)
  .replace(/^const ADDED_PLAYERS = .*$/m, `const ADDED_PLAYERS = ${js(R.ADDED_PLAYERS || [])};`)
  .replace(/^\/\* KOMERČNÍ DATA/, '/* OSOBNÍ DATA (skutečná jména, nová ID) – nikdy nedistribuovat');
fs.writeFileSync(path.join(ROOT, 'data/realita/world-osobni.js'), realOut);
// převodní tabulka pro balíček Realita (fiktivní jméno → skutečné, podle klubu i globálně)
const fict2real = {};
Object.entries(nameMap).forEach(([k, f]) => { const [club, real] = k.split('|'); fict2real[`${club}|${f}`] = real; });
fs.writeFileSync(path.join(ROOT, 'data/realita/realita-map.json'), JSON.stringify({ idMap, clubs: realClubNames, leagues: realLeagues, players: fict2real, squads: realRows, known: R.KNOWN_PLAYERS, added: R.ADDED_PLAYERS || [] }));
console.log(`Kluby s neutrálním názvem: ${Object.keys(clubNames).length} (z toho české ${Object.keys(clubNames).filter((k) => k.startsWith('cze-')).length})`);
console.log(`Vymyšlení hráči: ${Object.keys(nameMap).length} · soutěže s neutrálním názvem: ${Object.keys(realLeagues).length}`);
console.log(`src/data/world.js: ${(out.length / 1024).toFixed(0)} KB`);
