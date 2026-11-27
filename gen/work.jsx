import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  Trophy, Users, Shirt, ArrowLeftRight, Calendar, LayoutDashboard, Play, Pause, FastForward,
  Inbox, Wallet, TrendingUp, TrendingDown, Shield, Swords, HeartPulse, Activity, RotateCcw, X, Check,
  CalendarDays, CalendarPlus, Plus, Handshake, Plane, Medal, Globe, Sun, Snowflake,
  House, Building2, PiggyBank, MailOpen, ChevronsRight, Gauge, Goal, ChartLine,
  Binoculars, Mic, Flame, Sprout, Hourglass, Lock, UserRound, SlidersHorizontal,
  ChevronRight, ChevronLeft, Star, Flag, AlertTriangle, Repeat, UserPlus, UserMinus, Clock, Crown,
  Newspaper, Stethoscope, Landmark, Target, Ban, Coins, CircleDot, Info, Sparkles, Save, Mail, MonitorPlay, Pencil, Layers, ArrowUp, ArrowDown,
  Megaphone, Rocket, Wind, Timer, Video, ChartColumn, ChevronDown, ChevronUp, Settings2, SkipForward,
  GripVertical, Undo2, Smile, Meh, Frown, Dumbbell, GraduationCap,
  Wrench, Camera, Upload, Link2, Palette, Trash2,
} from 'lucide-react';

/* ==========================================================================
   KONSTANTY A HERNÍ DATA
   ========================================================================== */

const SAVE_KEY = 'fotbalovy-manazer-cz';
const SAVE_VERSION = 3;
const MAX_SQUAD = 32;
const MIN_SQUAD = 16;
const BENCH_SIZE = 7;
const MAX_SUBS = 5;

const CLUB_LIST = CLUB_ROWS.split('\n').map((row) => {
  const [id, name, nick, short, region, color, color2, stadium, base, budget] = row.split('|');
  return { id, name, nick, short, region, color, color2, stadium: stadium || `hřiště ${nick}`, base: +base, budget: +budget };
});
const CLUB_BY_ID = Object.fromEntries(CLUB_LIST.map((c) => [c.id, c]));

WORLD_CLUB_ROWS.split('\n').forEach((row) => {
  const [id, name, nick, short, , color, color2, stadium, base, budget, country, wf] = row.split('|');
  const c = { id, name, nick, short, region: '', color, color2, stadium: stadium || `stadion ${nick}`, genStadium: !stadium, base: +base, budget: +budget, country, wf: wf ? +wf : 1, world: true };
  CLUB_LIST.push(c);
  CLUB_BY_ID[id] = c;
});
const COUNTRY_BY_CODE = Object.fromEntries(WORLD_COUNTRIES.map((c) => [c.code, c]));
COUNTRY_BY_CODE.CZE = { code: 'CZE', name: 'Česko', wage: [2.5, 1.6, 1.2, 0.7, 0.5], access: 'C', local: 0.8, abroad: ['SVK', 'POL', 'UKR', 'NGA', 'MIX'] };
const COUNTRY_LIST = ['CZE', ...WORLD_COUNTRIES.map((c) => c.code)];
/* Rusko má zákaz startu v pohárech UEFA (přístup X), ale v nabídce patří do Evropy */
const EURO_BANNED = new Set(['RUS']);
const AMERICAS = new Set(['BRA', 'ARG', 'USA', 'MEX', 'COL', 'CHI', 'URU', 'ECU', 'PAR', 'PER', 'BOL', 'VEN', 'CAN']);
const AFRICA = new Set(['EGY', 'MAR', 'RSA', 'TUN', 'ALG', 'NGA', 'GHA', 'SEN', 'CIV']);
const regionOf = (cc) => (COUNTRY_BY_CODE[cc].access !== 'X' || EURO_BANNED.has(cc) ? 'EU' : AMERICAS.has(cc) ? 'AM' : AFRICA.has(cc) ? 'AF' : 'AS');
const COUNTRY_GROUPS = [
  { label: 'Evropa', codes: COUNTRY_LIST.filter((cc) => regionOf(cc) === 'EU') },
  { label: 'Amerika', codes: COUNTRY_LIST.filter((cc) => regionOf(cc) === 'AM') },
  { label: 'Asie a Oceánie', codes: COUNTRY_LIST.filter((cc) => regionOf(cc) === 'AS') },
  { label: 'Afrika', codes: COUNTRY_LIST.filter((cc) => regionOf(cc) === 'AF') },
].filter((G) => G.codes.length);

const EURO_LIST = EURO_CLUB_ROWS.split('\n').map((row) => {
  const [id, name, nick, short, country, color, color2, stadium, pool, base] = row.split('|');
  return { id, name, nick, short, country, color, color2, stadium, pool, base: +base, budget: 0, region: null, euro: true };
});
EURO_LIST.forEach((c, i) => {
  const w = CLUB_BY_ID[c.id];
  if (w && w.world) { Object.assign(w, { pool: c.pool, base: c.base, euro: true }); EURO_LIST[i] = w; } else CLUB_BY_ID[c.id] = c;
});
const CUP_LITE_ROWS = `eu-betis|Real Betis Balompié|Betis|BET|ESP|#16a34a|#f8fafc|Estadio La Cartuja|78.5
eu-lille|LOSC Lille|Lille|LIL|FRA|#dc2626|#1e3a8a|Stade Pierre-Mauroy|78
eu-shakhtar|FK Šachtar Doněck|Šachtar|SHA|UKR|#f97316|#111827|Stadion Henryka Reymana (Krakov)|75
eu-aek|AEK Atény|AEK|AEK|GRE|#facc15|#111827|OPAP Arena|74
eu-lask|LASK Linz|LASK|LAS|AUT|#111827|#f8fafc|Raiffeisen Arena|71.5
eu-como|Como 1907|Como|COM|ITA|#1d4ed8|#f8fafc|Stadio Giuseppe Sinigaglia|78
eu-viking|Viking FK|Viking|VIK|NOR|#1e3a8a|#f8fafc|SR-Bank Arena|70.5
eu-sabah|Sabah FK|Sabah|SAB|AZE|#0ea5e9|#f8fafc|Bank Respublika Arena|69
eu-az|AZ Alkmaar|AZ|AZ|NED|#dc2626|#f8fafc|AFAS Stadion|76
eu-unionsg|Royale Union Saint-Gilloise|Union SG|USG|BEL|#facc15|#1e3a8a|Stade Joseph Marien|75.5
eu-rennes|Stade Rennais FC|Rennes|REN|FRA|#dc2626|#111827|Roazhon Park|77
eu-anderlecht|RSC Anderlecht|Anderlecht|RSCA|BEL|#7c3aed|#f8fafc|Lotto Park|75
eu-sturm|SK Sturm Graz|Sturm|STU|AUT|#111827|#f8fafc|Merkur Arena|73
eu-lech|Lech Poznań|Lech|LPO|POL|#1d4ed8|#f8fafc|Enea Stadion|72.5
eu-sunderland|Sunderland AFC|Sunderland|SUN|ENG|#dc2626|#f8fafc|Stadium of Light|77.5
eu-celje|NK Celje|Celje|CLJ|SVN|#facc15|#1e3a8a|Stadion Z'dežele|69.5
eu-jagiellonia|Jagiellonia Białystok|Jagiellonia|JAG|POL|#facc15|#dc2626|Stadion Miejski|70.5
eu-omonia|AC Omonia Nikósie|Omonia|OMO|CYP|#16a34a|#f8fafc|GSP Stadium|69.5
eu-celta|RC Celta de Vigo|Celta|CEL|ESP|#7dd3fc|#f8fafc|Abanca-Balaídos|77
eu-hoffenheim|TSG 1899 Hoffenheim|Hoffenheim|TSG|GER|#1d4ed8|#f8fafc|PreZero Arena|78
eu-besiktas|Beşiktaş JK|Beşiktaş|BJK|TUR|#111827|#f8fafc|Tüpraş Stadyumu|77
eu-torreense|SCU Torreense|Torreense|TOR|POR|#1e3a8a|#f8fafc|Estádio Manuel Marques|68
eu-beersheva|Hapoel Beer Ševa|H. Beer Ševa|HBS|ISR|#dc2626|#f8fafc|Turner Stadium|70
eu-nec|NEC Nijmegen|NEC|NEC|NED|#dc2626|#16a34a|Goffertstadion|74
eu-ofi|OFI Kréta|OFI|OFI|GRE|#111827|#f8fafc|Stadion Theodorose Vardinojannise|68.5
eu-lillestrom|Lillestrøm SK|Lillestrøm|LSK|NOR|#facc15|#111827|Åråsen Stadion|68
eu-levski|PFK Levski Sofia|Levski|LEV|BUL|#1d4ed8|#f8fafc|Stadion Georgi Asparuchov|69
eu-ararat|FC Ararat-Armenia|Ararat-Armenia|ARA|ARM|#facc15|#1e3a8a|Republikový stadion Vazgena Sargsjana|66
eu-braga|SC Braga|Braga|SCB|POR|#dc2626|#f8fafc|Estádio Municipal de Braga|76.5
eu-midtjylland|FC Midtjylland|Midtjylland|FCM|DEN|#111827|#dc2626|MCH Arena|74
eu-crvenazvezda|FK Crvena zvezda|Crvena zvezda|CZV|SRB|#dc2626|#f8fafc|Stadion Rajka Mitiće|74.5
eu-gent|KAA Gent|Gent|GNT|BEL|#1d4ed8|#f8fafc|Planet Group Arena|74
eu-panathinaikos|Panathinaikos FC|Panathinaikos|PAO|GRE|#16a34a|#f8fafc|Stadion Apostolose Nikolaidise|74
eu-pafos|Pafos FC|Pafos|PAF|CYP|#1e3a8a|#f8fafc|Stadion Steliose Kyriakidese|71
eu-lugano|FC Lugano|Lugano|LUG|SUI|#111827|#f8fafc|Stadio di Cornaredo|71
eu-getafe|Getafe CF|Getafe|GET|ESP|#1d4ed8|#f8fafc|Coliseum|76
eu-kups|Kuopion Palloseura|KuPS|KUP|FIN|#facc15|#111827|Väre Areena|66
eu-twente|FC Twente|Twente|TWE|NED|#dc2626|#f8fafc|De Grolsch Veste|74
eu-lincoln|Lincoln Red Imps FC|Lincoln Red Imps|LRI|GIB|#dc2626|#f8fafc|Europa Point Stadium|60
eu-borac|FK Borac Banja Luka|Borac|BOR|BIH|#dc2626|#1e3a8a|Gradski stadion Banja Luka|64
eu-sinttruiden|Sint-Truidense VV|Sint-Truiden|STV|BEL|#facc15|#1e3a8a|Stayen|71
eu-brann|SK Brann|Brann|BRA|NOR|#dc2626|#f8fafc|Brann Stadion|70
eu-hearts|Heart of Midlothian FC|Hearts|HEA|SCO|#7f1d1d|#f8fafc|Tynecastle Park|70
eu-kairat|FK Kajrat Almaty|Kajrat|KAI|KAZ|#facc15|#111827|Centrální stadion Almaty|67
eu-trabzonspor|Trabzonspor|Trabzonspor|TS|TUR|#7f1d1d|#38bdf8|Papara Park|76
eu-craiova|Universitatea Craiova|Craiova|UCV|ROU|#38bdf8|#f8fafc|Stadionul Ion Oblemenco|69.5
eu-riga|Riga FC|Riga|RIG|LVA|#1e3a8a|#f8fafc|Stadion Skonto|66
eu-hajduk|HNK Hajduk Split|Hajduk|HAJ|CRO|#f8fafc|#1e3a8a|Stadion Poljud|70
eu-nordsjaelland|FC Nordsjælland|Nordsjælland|FCN|DEN|#dc2626|#facc15|Right to Dream Park|71
eu-aarhus|Aarhus GF|AGF|AGF|DEN|#f8fafc|#111827|Ceres Park|70.5
eu-interescaldes|Inter Club d'Escaldes|Inter Escaldes|INE|AND|#facc15|#111827|Estadi Nacional|57
eu-thun|FC Thun|Thun|THU|SUI|#dc2626|#f8fafc|Stockhorn Arena|68
eu-cska|PFK CSKA Sofia|CSKA Sofia|CSK|BUL|#dc2626|#f8fafc|Stadion Balgarska armija|68.5
eu-zalgiris|FK Kauno Žalgiris|Kauno Žalgiris|KZA|LTU|#16a34a|#f8fafc|Stadion S. Dariuse a S. Girėnase|63
eu-mjallby|Mjällby AIF|Mjällby|MJA|SWE|#facc15|#111827|Strandvallen|67
eu-iberia|Iberia 1999 Tbilisi|Iberia|IBE|GEO|#dc2626|#f8fafc|Boris Paichadze Arena|63
eu-egnatia|KF Egnatia|Egnatia|EGN|ALB|#dc2626|#facc15|Arena Egnatia|61
eu-tromso|Tromsø IL|Tromsø|TIL|NOR|#dc2626|#f8fafc|Romssa Arena|67
eu-varazdin|NK Varaždin|Varaždin|VAR|CRO|#1d4ed8|#f8fafc|Stadion Varteks|66
eu-rfs|FK RFS|RFS|RFS|LVA|#1d4ed8|#f8fafc|LNK Sporta Parks|67
eu-rangers|Rangers FC|Rangers|RAN|SCO|#1d4ed8|#f8fafc|Ibrox Stadium|75.5`;
CUP_LITE_ROWS.split('\n').forEach((row) => {
  const [id, name, nick, short, country, color, color2, stadium, base] = row.split('|');
  const c = { id, name, nick, short, country, color, color2, stadium, pool: '-', base: +base, budget: 0, region: null, euro: true, lite: true };
  const w = CLUB_BY_ID[id];
  if (w && w.world) { Object.assign(w, { pool: '-', base: c.base, euro: true, lite: true }); EURO_LIST.push(w); } else { EURO_LIST.push(c); CLUB_BY_ID[id] = c; }
});

const UEFA_NATIONS = new Set(COUNTRY_LIST.filter((cc) => COUNTRY_BY_CODE[cc].access !== 'X'));
{
  const have = new Set(EURO_LIST.map((c) => c.id));
  CLUB_LIST.forEach((c) => {
    if (!c.world || have.has(c.id) || !UEFA_NATIONS.has(c.country)) return;
    if (!(INITIAL_LEAGUES[`${c.country}1`] || []).includes(c.id)) return;
    Object.assign(c, { euro: true, lite: true, pool: '-' });
    EURO_LIST.push(c);
  });
}
// přístupový klíč UEFA (zjednodušený) podle síly asociace: krok pro 1., 2., 3. … místo v lize
const ACCESS = {
  A: ['LM:LP', 'LM:LP', 'LM:LP', 'LM:LP', 'EL:LP', 'KL:PO'],
  F: ['LM:LP', 'LM:LP', 'LM:LP', 'LM:Q3', 'EL:LP', 'KL:PO'],
  N: ['LM:LP', 'LM:LP', 'LM:Q3', 'EL:LP', 'EL:Q3', 'KL:Q3'],
  P: ['LM:LP', 'LM:Q3', 'EL:LP', 'EL:Q3', 'KL:Q3'],
  B: ['LM:LP', 'LM:Q3', 'EL:PO', 'EL:Q3', 'KL:Q3'],
  C: ['LM:LP', 'LM:Q3', 'EL:PO', 'EL:Q2', 'KL:Q2'],
  T: ['LM:Q3', 'EL:PO', 'EL:Q2', 'KL:Q2'],
  M: ['LM:Q3', 'EL:Q2', 'KL:Q2', 'KL:Q2'],
  L: ['LM:Q3', 'KL:Q2', 'KL:Q2'],
  X: [],
};
const accessOf = (cc) => (COUNTRY_BY_CODE[cc] ? COUNTRY_BY_CODE[cc].access : 'X');

const EURO_COMPS = {
  LM: { name: 'Liga mistrů UEFA', acc: 'Ligu mistrů UEFA', short: 'Liga mistrů', abbr: 'LM', lp: 8, pots: 4, part: 465000000, win: 52000000, draw: 17000000, rank: 6900000, q: 12000000, ko: { po: 25000000, r16: 275000000, qf: 312000000, sf: 375000000, f: 460000000, champ: 160000000 }, venue: 'Riyadh Air Metropolitano, Madrid', tone: 'indigo' },
  EL: { name: 'Evropská liga UEFA', acc: 'Evropskou ligu UEFA', short: 'Evropská liga', abbr: 'EL', lp: 8, pots: 4, part: 108000000, win: 11250000, draw: 3750000, rank: 1900000, q: 7000000, ko: { po: 7500000, r16: 44000000, qf: 62000000, sf: 82000000, f: 150000000, champ: 100000000 }, venue: 'Stadion Frankfurt', tone: 'orange' },
  KL: { name: 'Konferenční liga UEFA', acc: 'Konferenční ligu UEFA', short: 'Konferenční liga', abbr: 'KL', lp: 6, pots: 6, part: 79000000, win: 10000000, draw: 3300000, rank: 700000, q: 5000000, ko: { po: 5000000, r16: 20000000, qf: 32000000, sf: 50000000, f: 87000000, champ: 60000000 }, venue: 'Beşiktaş Stadyumu, Istanbul', tone: 'emerald' },
};
const CUP_KEYS = ['LM', 'EL', 'KL'];
const QROUND = { Q2: { label: '2. předkolo', slots: [1, 2] }, Q3: { label: '3. předkolo', slots: [3, 4] }, PO: { label: 'Play-off předkola', slots: [5, 6] } };
const QNEXT = { 'LM:Q3': ['LM:PO', 'EL:LP'], 'LM:PO': ['LM:LP', 'EL:LP'], 'EL:Q2': ['EL:Q3', 'KL:Q3'], 'EL:Q3': ['EL:PO', 'KL:PO'], 'EL:PO': ['EL:LP', 'KL:LP'], 'KL:Q2': ['KL:Q3', null], 'KL:Q3': ['KL:PO', null], 'KL:PO': ['KL:LP', null] };
const QOPP_RANGE = { 'LM:Q3': [74, 81], 'LM:PO': [73, 80], 'EL:Q2': [65, 72], 'EL:Q3': [68, 76], 'EL:PO': [70, 78], 'KL:Q2': [62, 69], 'KL:Q3': [64, 71], 'KL:PO': [67, 75] };
const CZ_ACCESS = ['LM:LP', 'LM:Q3', 'EL:PO', 'EL:Q2', 'KL:Q2'];
const CUP_DRAW_AFTER = 6;
const LP_SLOTS = { LM: [7, 9, 10, 12, 13, 14, 15, 15], EL: [7, 9, 10, 12, 13, 14, 15, 15], KL: [9, 10, 12, 13, 14, 15] };
const EURO_KO = [
  { id: 'po', label: 'Play-off', slots: [17, 18] },
  { id: 'r16', label: 'Osmifinále', slots: [20, 21] },
  { id: 'qf', label: 'Čtvrtfinále', slots: [23, 24] },
  { id: 'sf', label: 'Semifinále', slots: [26, 27] },
  { id: 'f', label: 'Finále', slots: [30] },
];
const CUP_COEF = {
  'eu-psg': 132, 'eu-bayern': 141, 'eu-realmadrid': 138, 'eu-liverpool': 129, 'eu-inter': 126, 'eu-mancity': 124, 'eu-arsenal': 116, 'eu-barcelona': 112, 'eu-atletico': 101,
  'eu-dortmund': 98, 'eu-roma': 92, 'eu-sporting': 85, 'eu-astonvilla': 82, 'eu-porto': 80, 'eu-manutd': 78, 'eu-brugge': 76, 'eu-betis': 72, 'eu-psv': 70,
  'eu-feyenoord': 68, 'eu-lille': 66, 'eu-bodo': 64, 'eu-napoli': 62, 'eu-leipzig': 60, 'eu-villarreal': 58, 'eu-fenerbahce': 57, 'eu-shakhtar': 56, 'eu-galatasaray': 55,
  'eu-slovan': 33, 'eu-stuttgart': 30, 'eu-aek': 26, 'eu-lask': 22, 'eu-como': 17, 'eu-lens': 16, 'eu-viking': 12, 'eu-sabah': 9,
  'eu-leverkusen': 96, 'eu-benfica': 94, 'eu-juventus': 90, 'eu-milan': 77, 'eu-lyon': 75, 'eu-az': 72, 'eu-olympiacos': 70, 'eu-realsociedad': 64, 'eu-marseille': 62,
  'eu-ferencvaros': 60, 'eu-unionsg': 56, 'eu-dinamozagreb': 54, 'eu-salzburg': 52, 'eu-celtic': 51, 'eu-rennes': 46, 'eu-anderlecht': 44,
  'eu-sturm': 42, 'eu-lech': 40, 'eu-palace': 38, 'eu-bournemouth': 34, 'eu-sunderland': 30, 'eu-celje': 29, 'eu-jagiellonia': 28, 'eu-omonia': 27, 'eu-celta': 25,
  'eu-hoffenheim': 22, 'eu-besiktas': 21, 'eu-torreense': 19, 'eu-beersheva': 18, 'eu-nec': 17, 'eu-ofi': 15, 'eu-lillestrom': 13, 'eu-levski': 11, 'eu-ararat': 9,
  'eu-atalanta': 80, 'eu-braga': 66, 'eu-ajax': 64, 'eu-freiburg': 52, 'eu-monaco': 50, 'eu-kodan': 48, 'eu-midtjylland': 46, 'eu-crvenazvezda': 45, 'eu-gent': 40, 'eu-panathinaikos': 38, 'eu-pafos': 36, 'eu-brighton': 34,
  'eu-lugano': 30, 'eu-getafe': 28, 'eu-kups': 26, 'eu-twente': 25, 'eu-lincoln': 24, 'eu-borac': 23, 'eu-sinttruiden': 21, 'eu-brann': 20, 'eu-hearts': 19, 'eu-kairat': 18, 'eu-trabzonspor': 17, 'eu-craiova': 16,
  'eu-riga': 15, 'eu-hajduk': 14, 'eu-nordsjaelland': 12, 'eu-aarhus': 11, 'eu-interescaldes': 10, 'eu-thun': 9, 'eu-cska': 8.5, 'eu-zalgiris': 8, 'eu-mjallby': 7, 'eu-iberia': 6, 'eu-egnatia': 5,
  'eu-chelsea': 110, 'eu-tottenham': 86, 'eu-newcastle': 60, 'eu-youngboys': 45, 'eu-legia': 35, 'eu-rapid': 30, 'eu-rangers': 55, 'eu-tromso': 12, 'eu-varazdin': 6, 'eu-rfs': 18,
  'slavia-praha': 53, 'viktoria-plzen': 58, 'sparta-praha': 49, 'jablonec': 13, 'hradec-kralove': 9, 'ostrava': 12, 'slovan-liberec': 8, 'sigma-olomouc': 10, 'mlada-boleslav': 9,
};
const CUP_REAL = {
  fields: {
    LM: ['eu-psg', 'eu-bayern', 'eu-realmadrid', 'eu-liverpool', 'eu-inter', 'eu-mancity', 'eu-arsenal', 'eu-barcelona', 'eu-atletico', 'eu-dortmund', 'eu-roma', 'eu-sporting', 'eu-astonvilla', 'eu-porto', 'eu-manutd', 'eu-brugge', 'eu-betis', 'eu-psv', 'eu-feyenoord', 'eu-lille', 'eu-bodo', 'eu-napoli', 'eu-leipzig', 'eu-villarreal', 'eu-fenerbahce', 'eu-shakhtar', 'eu-galatasaray', 'slavia-praha', 'eu-slovan', 'eu-stuttgart', 'eu-aek', 'eu-lask', 'eu-como', 'eu-lens', 'eu-viking', 'eu-sabah'],
    EL: ['eu-leverkusen', 'eu-benfica', 'eu-juventus', 'eu-milan', 'eu-lyon', 'eu-az', 'eu-olympiacos', 'eu-realsociedad', 'eu-marseille', 'eu-ferencvaros', 'viktoria-plzen', 'eu-unionsg', 'eu-dinamozagreb', 'eu-salzburg', 'eu-celtic', 'sparta-praha', 'eu-rennes', 'eu-anderlecht', 'eu-sturm', 'eu-lech', 'eu-palace', 'eu-bournemouth', 'eu-sunderland', 'eu-celje', 'eu-jagiellonia', 'eu-omonia', 'eu-celta', 'eu-hoffenheim', 'eu-besiktas', 'eu-torreense', 'eu-beersheva', 'eu-nec', 'eu-ofi', 'eu-lillestrom', 'eu-levski', 'eu-ararat'],
    KL: ['eu-atalanta', 'eu-braga', 'eu-ajax', 'eu-freiburg', 'eu-monaco', 'eu-kodan', 'eu-midtjylland', 'eu-crvenazvezda', 'eu-gent', 'eu-panathinaikos', 'eu-pafos', 'eu-brighton', 'eu-lugano', 'eu-getafe', 'eu-kups', 'eu-twente', 'eu-lincoln', 'eu-borac', 'eu-sinttruiden', 'eu-brann', 'eu-hearts', 'eu-kairat', 'eu-trabzonspor', 'eu-craiova', 'eu-riga', 'eu-hajduk', 'jablonec', 'eu-nordsjaelland', 'eu-aarhus', 'eu-interescaldes', 'eu-thun', 'eu-cska', 'eu-zalgiris', 'eu-mjallby', 'eu-iberia', 'eu-egnatia'],
  },
  routes: {
    'slavia-praha': { step: 'LM:LP' },
    'sparta-praha': { step: 'LM:Q3', opps: { 'LM:Q3': 'eu-lyon', 'LM:PO': 'eu-fenerbahce' } },
    'viktoria-plzen': { step: 'EL:PO', opps: { 'EL:PO': 'eu-crvenazvezda' } },
    'hradec-kralove': { step: 'EL:Q2', opps: { 'EL:Q2': 'eu-tromso', 'EL:Q3': 'eu-besiktas', 'EL:PO': 'eu-levski', 'KL:Q3': 'eu-brann', 'KL:PO': 'eu-panathinaikos' } },
    jablonec: { step: 'KL:Q2', opps: { 'KL:Q2': 'eu-varazdin', 'KL:Q3': 'eu-rfs', 'KL:PO': 'eu-rangers' } },
  },
  lp: {
    'slavia-praha': [['eu-lens', 1], ['eu-sabah', 0], ['eu-fenerbahce', 0], ['eu-arsenal', 1], ['eu-villarreal', 1], ['eu-bayern', 0], ['eu-porto', 0], ['eu-astonvilla', 1]],
    'sparta-praha': [['eu-ararat', 0], ['eu-lillestrom', 1], ['eu-olympiacos', 0], ['eu-bournemouth', 1], ['eu-az', 1], ['eu-salzburg', 0], ['eu-palace', 0], ['eu-rennes', 1]],
    'viktoria-plzen': [['eu-unionsg', 1], ['eu-ferencvaros', 0], ['eu-levski', 1], ['eu-lillestrom', 0], ['eu-benfica', 1], ['eu-bournemouth', 0], ['eu-realsociedad', 0], ['eu-jagiellonia', 1]],
    jablonec: [['eu-freiburg', 0], ['eu-brighton', 1], ['eu-riga', 0], ['eu-lugano', 1], ['eu-trabzonspor', 0], ['eu-iberia', 1]],
  },
};
const CUP_NAMES = {
  ENG: [['Jack', 'Harry', 'George', 'Charlie', 'Oliver', 'Jacob', 'Callum', 'Lewis', 'Ben', 'Tom'], ['Smith', 'Walker', 'Hughes', 'Turner', 'Cooper', 'Ward', 'Palmer', 'Barnes', 'Hall', 'Wood']],
  SCO: [['Callum', 'Lewis', 'Ross', 'Kyle', 'Scott', 'Jamie', 'Craig', 'Liam'], ['Robertson', 'McGregor', 'Fraser', 'Henderson', 'Campbell', 'Murray', 'Stewart', 'Paterson']],
  ESP: [['Pablo', 'Sergio', 'Álvaro', 'Iker', 'Javier', 'Hugo', 'Unai', 'Adrián', 'Raúl', 'Marcos'], ['García', 'Fernández', 'López', 'Martínez', 'Sánchez', 'Romero', 'Navarro', 'Ruiz', 'Moreno', 'Iglesias']],
  FRA: [['Lucas', 'Hugo', 'Théo', 'Maxime', 'Enzo', 'Mathis', 'Nathan', 'Kylian', 'Rayan', 'Yanis'], ['Martin', 'Bernard', 'Dubois', 'Laurent', 'Moreau', 'Lefèvre', 'Fournier', 'Girard', 'Diallo', 'Camara']],
  GER: [['Lukas', 'Leon', 'Jonas', 'Felix', 'Niklas', 'Tim', 'Jan', 'Paul', 'Moritz', 'Luca'], ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Becker', 'Hoffmann', 'Wagner', 'Krämer', 'Vogt']],
  ITA: [['Lorenzo', 'Matteo', 'Andrea', 'Federico', 'Alessandro', 'Davide', 'Riccardo', 'Nicolò'], ['Rossi', 'Bianchi', 'Romano', 'Colombo', 'Ricci', 'Marino', 'Greco', 'Gallo', 'Conti', 'Esposito']],
  POR: [['João', 'Diogo', 'Rúben', 'Tiago', 'Gonçalo', 'Rafael', 'Pedro', 'André'], ['Silva', 'Santos', 'Ferreira', 'Pereira', 'Oliveira', 'Costa', 'Rodrigues', 'Martins', 'Sousa', 'Gomes']],
  NED: [['Daan', 'Sem', 'Thijs', 'Lars', 'Jesse', 'Bram', 'Ruben', 'Milan'], ['de Jong', 'Jansen', 'de Vries', 'van Dijk', 'Bakker', 'Visser', 'Smit', 'Meijer', 'de Boer', 'Mulder']],
  BEL: [['Arthur', 'Louis', 'Noah', 'Jules', 'Victor', 'Mathis', 'Senne', 'Wout'], ['Peeters', 'Janssens', 'Maes', 'Jacobs', 'Mertens', 'Willems', 'Claes', 'Goossens', 'Dupont', 'Lambert']],
  TUR: [['Emre', 'Burak', 'Mert', 'Kerem', 'Arda', 'Yusuf', 'Ozan', 'Cenk'], ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Aydın', 'Öztürk', 'Arslan', 'Doğan', 'Kılıç']],
  GRE: [['Giorgos', 'Dimitris', 'Kostas', 'Nikos', 'Giannis', 'Christos', 'Vasilis', 'Panagiotis'], ['Papadopoulos', 'Georgiou', 'Nikolaou', 'Karagounis', 'Vlachos', 'Ioannidis', 'Pappas', 'Makris']],
  AUT: [['Lukas', 'Florian', 'Tobias', 'Maximilian', 'Stefan', 'Johannes', 'Fabian', 'Elias'], ['Gruber', 'Huber', 'Bauer', 'Wagner', 'Pichler', 'Steiner', 'Moser', 'Hofer']],
  SUI: [['Luca', 'Noah', 'Nico', 'Fabian', 'Silvan', 'Yannick', 'Cédric', 'Dario'], ['Meier', 'Keller', 'Frei', 'Brunner', 'Baumann', 'Gerber', 'Widmer', 'Bianchi']],
  NOR: [['Jonas', 'Magnus', 'Sander', 'Henrik', 'Kristian', 'Ola', 'Eirik', 'Sondre'], ['Hansen', 'Johansen', 'Olsen', 'Larsen', 'Andersen', 'Berg', 'Haugen', 'Nilsen']],
  DEN: [['Mads', 'Mikkel', 'Rasmus', 'Oliver', 'Jonas', 'Frederik', 'Mathias', 'Emil'], ['Nielsen', 'Jensen', 'Hansen', 'Pedersen', 'Andersen', 'Christensen', 'Larsen', 'Sørensen']],
  SWE: [['Erik', 'Viktor', 'Oscar', 'Gustav', 'Albin', 'Hugo', 'Linus', 'Isak'], ['Johansson', 'Andersson', 'Karlsson', 'Nilsson', 'Eriksson', 'Larsson', 'Olsson', 'Persson']],
  FIN: [['Juho', 'Eetu', 'Joona', 'Aleksi', 'Onni', 'Veeti', 'Topi', 'Lauri'], ['Korhonen', 'Virtanen', 'Mäkinen', 'Nieminen', 'Hämäläinen', 'Laine', 'Heikkinen', 'Koskinen']],
  POL: [['Kamil', 'Bartosz', 'Wojciech', 'Mateusz', 'Kacper', 'Szymon', 'Michał', 'Piotr'], ['Nowak', 'Kowalczyk', 'Zieliński', 'Wiśniewski', 'Kamiński', 'Wójcik', 'Dąbrowski', 'Mazur']],
  HUN: [['Bence', 'Ádám', 'Máté', 'Levente', 'Dávid', 'Balázs', 'Gergő', 'Zsolt'], ['Kovács', 'Szabó', 'Tóth', 'Nagy', 'Horváth', 'Varga', 'Kiss', 'Molnár']],
  CRO: [['Luka', 'Ivan', 'Marko', 'Josip', 'Mateo', 'Ante', 'Domagoj', 'Filip'], ['Horvat', 'Kovačević', 'Babić', 'Marić', 'Jurić', 'Novak', 'Perić', 'Vuković']],
  SRB: [['Nikola', 'Stefan', 'Lazar', 'Marko', 'Aleksandar', 'Uroš', 'Miloš', 'Veljko'], ['Jovanović', 'Petrović', 'Nikolić', 'Marković', 'Đorđević', 'Stojanović', 'Ilić', 'Pavlović']],
  BIH: [['Amar', 'Edin', 'Haris', 'Adnan', 'Kenan', 'Mirza', 'Dino', 'Emir'], ['Hodžić', 'Begić', 'Delić', 'Mehić', 'Kovačević', 'Hadžić', 'Salihović', 'Mujić']],
  SVN: [['Luka', 'Žan', 'Jan', 'Nejc', 'Miha', 'Gal', 'Tilen', 'Matic'], ['Novak', 'Horvat', 'Krajnc', 'Zupan', 'Kovačič', 'Potočnik', 'Mlakar', 'Kos']],
  BUL: [['Georgi', 'Ivan', 'Dimitar', 'Martin', 'Nikolay', 'Petar', 'Kristian', 'Stefan'], ['Ivanov', 'Georgiev', 'Dimitrov', 'Petrov', 'Nikolov', 'Todorov', 'Kolev', 'Stoyanov']],
  ROU: [['Andrei', 'Alexandru', 'Ionuț', 'Florin', 'Mihai', 'Răzvan', 'Vlad', 'Cristian'], ['Popescu', 'Ionescu', 'Popa', 'Stan', 'Dumitru', 'Munteanu', 'Rusu', 'Matei']],
  UKR: [['Oleksandr', 'Andrij', 'Mykola', 'Dmytro', 'Taras', 'Bohdan', 'Vitalij', 'Jurij'], ['Kovalenko', 'Bondarenko', 'Tkačenko', 'Ševčenko', 'Kravčenko', 'Melnyk', 'Lysenko', 'Moroz']],
  AZE: [['Rauf', 'Elvin', 'Tural', 'Murad', 'Ramil', 'Emin', 'Kamran', 'Orhan'], ['Mammadov', 'Aliyev', 'Hasanov', 'Huseynov', 'Guliyev', 'Ismayilov', 'Abbasov', 'Babayev']],
  ARM: [['Artur', 'Tigran', 'Hovhannes', 'Narek', 'Davit', 'Arman', 'Gor', 'Vahan'], ['Hovhannisyan', 'Petrosyan', 'Grigoryan', 'Sargsyan', 'Harutyunyan', 'Avetisyan', 'Mkrtchyan', 'Khachatryan']],
  ISR: [['Omri', 'Itay', 'Eden', 'Yonatan', 'Dor', 'Liel', 'Shon', 'Gil'], ['Cohen', 'Levi', 'Mizrahi', 'Peretz', 'Biton', 'Dahan', 'Avraham', 'Friedman']],
  CYP: [['Andreas', 'Giorgos', 'Konstantinos', 'Marios', 'Christos', 'Panagiotis', 'Nikolas', 'Loizos'], ['Christodoulou', 'Charalambous', 'Georgiou', 'Ioannou', 'Kyriakou', 'Panayiotou', 'Savva', 'Theodorou']],
  KAZ: [['Nurlan', 'Askhat', 'Islam', 'Dastan', 'Arman', 'Yerkebulan', 'Ramazan', 'Bauyrzhan'], ['Zhaksybekov', 'Abdullin', 'Seydakhmet', 'Tagybergen', 'Kassymov', 'Nurgaliyev', 'Beisebekov', 'Ermekov']],
  LVA: [['Roberts', 'Kristers', 'Artūrs', 'Dāvis', 'Mārtiņš', 'Raivis', 'Jānis', 'Ēriks'], ['Bērziņš', 'Kalniņš', 'Ozoliņš', 'Jansons', 'Krūmiņš', 'Liepiņš', 'Zariņš', 'Vītols']],
  LTU: [['Lukas', 'Matas', 'Domantas', 'Justas', 'Paulius', 'Gvidas', 'Edvinas', 'Rokas'], ['Kazlauskas', 'Petrauskas', 'Jankauskas', 'Žukauskas', 'Butkus', 'Paulauskas', 'Vasiliauskas', 'Urbonas']],
  GIB: [['Liam', 'Lee', 'Kyle', 'Jayce', 'Ethan', 'Nicholas', 'Tjay', 'Graeme'], ['Walker', 'Casciaro', 'Torrilla', 'Bosio', 'Chipolina', 'Olivero', 'Santos', 'Pons']],
  AND: [['Marc', 'Jordi', 'Èric', 'Joan', 'Albert', 'Xavi', 'Max', 'Biel'], ['Vales', 'Pujol', 'Martínez', 'Rebés', 'García', 'Vieira', 'Llovera', 'Cervós']],
  ALB: [['Arbër', 'Ermir', 'Klaus', 'Elseid', 'Sokol', 'Endri', 'Rey', 'Ardian'], ['Hoxha', 'Gjoni', 'Kola', 'Shehu', 'Berisha', 'Leka', 'Daku', 'Krasniqi']],
  GEO: [['Giorgi', 'Luka', 'Saba', 'Levan', 'Nika', 'Otar', 'Zuriko', 'Lasha'], ['Beridze', 'Kapanadze', 'Gelashvili', 'Lomidze', 'Tsitaishvili', 'Gogia', 'Chakvetadze', 'Kvaratskhelia']],
  MIX: [['Gabriel', 'Lucas', 'Moussa', 'Samuel', 'Ibrahim', 'Kevin', 'Mohamed', 'David', 'Daniel', 'Junior'], ['Silva', 'Traoré', 'Mensah', 'Diallo', 'Okafor', 'Santos', 'Koné', 'Boateng', 'Sow', 'Pereira']],
};

Object.entries(WORLD_NAMES).forEach(([k, v]) => { const c = !WORLD_NAMES_RESET.includes(k) && CUP_NAMES[k]; CUP_NAMES[k] = c ? [[...new Set([...c[0], ...v[0]])], [...new Set([...c[1], ...v[1]])]] : v; });
const MIX_NATS = ['BRA', 'FRA', 'SEN', 'NGA', 'POR', 'GHA', 'CIV', 'ARG', 'COL', 'MAR', 'NED', 'ESP', 'CMR', 'MLI'];
const CUP_STATE_LABEL = { lp: 'Ligová fáze', po: 'Play-off', r16: 'Osmifinále', qf: 'Čtvrtfinále', sf: 'Semifinále', f: 'Finále' };
const LEAGUE_BY_ID = Object.fromEntries(LEAGUE_DEFS.map((l) => [l.id, l]));
const TIER_LABEL = { 1: '1. liga', 2: '2. liga', 3: '3. liga', 4: '4. liga – divize', 5: '5. liga – krajské přebory', 6: '6. liga – I. A třída', 7: '7. liga – I. B třída', 8: '8. liga – okresní přebory', 9: '9. liga – III. třída', 10: '10. liga – IV. třída' };
const TIER_MEAN = { 1: 67.5, 2: 57.5, 3: 51, 4: 46, 5: 41, 6: 38, 7: 35.5, 8: 31, 9: 28.5, 10: 26.5 };
const TIER_SPREAD = { 1: [61, 80], 2: [53, 64], 3: [46, 57], 4: [41, 52], 5: [36, 47], 6: [33, 43], 7: [31, 40], 8: [27, 36], 9: [24, 33], 10: [22, 31] };
const PRIZE_TOP = { 1: 25000000, 2: 5000000, 3: 1200000, 4: 400000, 5: 150000, 6: 60000, 7: 30000, 8: 15000, 9: 8000, 10: 5000 };
const REL_ZONE = { 1: 2, 2: 3, 3: 2, 4: 2, 5: 1, 6: 2, 7: 2, 8: 2, 9: 1, 10: 0 };
const MORAVIA = new Set(['VYS', 'JHM', 'OLK', 'ZLK', 'MSK']);
const WEST_SCORE = { PLK: 4, KVK: 4, JHC: 3, PHA: 1, STC: 0, ULK: -1, LBK: -3, HKK: -3, PAK: -4, VYS: -4, JHM: -5, OLK: -5, ZLK: -5, MSK: -5 };
const POOL_ORDER = ['P1', 'P2', 'P3B', 'P3M', 'P4A', 'P4B', 'P4C', 'P4D', 'P4E', 'P4F', ...LEAGUE_DEFS.filter((l) => l.tier === 5 && l.country === 'CZE').map((l) => l.pool), ...LEAGUE_DEFS.filter((l) => l.tier >= 6 && l.country === 'CZE').sort((a, b) => a.tier - b.tier).map((l) => l.pool), ...LEAGUE_DEFS.filter((l) => l.country !== 'CZE').sort((a, b) => a.tier - b.tier).map((l) => l.pool)];
/* Česká pyramida pod 5. ligou: podřízené skupiny (kam se sestupuje) a domovské okresy klubů */
const CZ_KIDS = {};
LEAGUE_DEFS.forEach((l) => { if (l.country === 'CZE' && l.tier >= 6) (CZ_KIDS[l.upTo] = CZ_KIDS[l.upTo] || []).push(l); });
const CZ_HOME = {};
LEAGUE_DEFS.forEach((l) => { if (l.country === 'CZE' && l.tier >= 6 && l.dists) (INITIAL_LEAGUES[l.id] || []).forEach((id) => { CZ_HOME[id] = CZ_DIST[id] || l.dists[0]; }); });
const czDist = (id) => CZ_HOME[id] || null;
/* Výsledky soutěží bez detailní simulace se ukládají úsporně jako řetězec číslic ("2103" = 2:1 a 0:3) */
const czRound = (round) => (typeof round === 'string' ? Array.from({ length: round.length >> 1 }, (_, i) => [+round[2 * i], +round[2 * i + 1]]) : round);
const resAt = (round, i) => (!round ? null : typeof round === 'string' ? (2 * i + 1 < round.length ? [+round[2 * i], +round[2 * i + 1]] : null) : round[i]);

const EXPECT = {
  titul: { label: 'Boj o titul', tone: 'text-rose-300 bg-rose-400/10 border-rose-400/30' },
  pohary: { label: 'Evropské poháry', tone: 'text-amber-300 bg-amber-400/10 border-amber-400/30' },
  postup: { label: 'Postup o soutěž výš', tone: 'text-fuchsia-300 bg-fuchsia-400/10 border-fuchsia-400/30' },
  horni: { label: 'Horní polovina', tone: 'text-sky-300 bg-sky-400/10 border-sky-400/30' },
  stred: { label: 'Klidný střed tabulky', tone: 'text-slate-200 bg-slate-400/10 border-slate-400/30' },
  zachrana: { label: 'Záchrana v soutěži', tone: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/30' },
};

EXPECT.spice = { label: 'Boj o špičku tabulky', tone: 'text-amber-300 bg-amber-400/10 border-amber-400/30' };

/* ==========================================================================
   SVĚT: SOUTĚŽE, POSTUPY A SESTUPY
   ========================================================================== */

const leagueOf = (g, id) => g.clubs[id].lg;
const userLeague = (g) => g.clubs[g.clubId].lg;
const tierOf = (g, id) => LEAGUE_BY_ID[g.clubs[id].lg].tier;
const roundsOf = (g) => g.fixtures.length;
const clubNation = (id) => (CLUB_BY_ID[id] && CLUB_BY_ID[id].country) || 'CZE';
const userNation = (g) => clubNation(g.clubId);
const countryName = (cc) => (COUNTRY_BY_CODE[cc] ? COUNTRY_BY_CODE[cc].name : cc);
const topLeagueOf = (cc) => (cc === 'CZE' ? 'L1' : `${cc}1`);
const isHome = (g, id) => !!id && clubNation(id) === userNation(g);
const isDetailed = (g, lg) => lg === userLeague(g) || (LEAGUE_BY_ID[lg].tier <= 2 && LEAGUE_BY_ID[lg].country === userNation(g));
const LG_STATS = {};
function lgStats(lg) {
  if (!LG_STATS[lg]) {
    const L = LEAGUE_BY_ID[lg];
    if (L.country === 'CZE') LG_STATS[lg] = { mean: TIER_MEAN[L.tier], lo: TIER_SPREAD[L.tier][0], hi: TIER_SPREAD[L.tier][1] };
    else {
      const b = (INITIAL_LEAGUES[lg] || []).map((id) => CLUB_BY_ID[id].base);
      LG_STATS[lg] = { mean: b.reduce((s, v) => s + v, 0) / Math.max(1, b.length), lo: Math.min(...b), hi: Math.max(...b) };
    }
  }
  return LG_STATS[lg];
}
function relZone(lg) {
  const L = LEAGUE_BY_ID[lg];
  if (L.country === 'CZE') {
    if (L.tier < 5) return REL_ZONE[L.tier];
    const kids = CZ_KIDS[L.pool] || [];
    return kids.length ? Math.max(1, Math.round(kids.reduce((s, x) => s + (x.up || 0), 0))) : 0;
  }
  return LEAGUE_DEFS.filter((x) => x.upTo === L.pool).reduce((s, x) => s + (x.up || 0), 0);
}
function prizeScale(lg) {
  const L = LEAGUE_BY_ID[lg];
  if (L.country === 'CZE') return 1;
  const C = COUNTRY_BY_CODE[L.country];
  return (C.wage[L.tier - 1] || 1) / ({ 1: 2.5, 2: 1.6, 3: 1.2 }[L.tier] || 1);
}
function natPick(cc, local) {
  const C = COUNTRY_BY_CODE[cc] || { local: 0.7, abroad: ['MIX'] };
  let nat = rnd() < (local ?? C.local) ? cc : pick(C.abroad);
  if (nat === 'MIX') nat = pick(MIX_NATS);
  if (nat === 'CZE') return { nat: 'CZE', first: FIRST_NAMES, last: LAST_NAMES };
  const P = CUP_NAMES[nat] || CUP_NAMES.MIX;
  return { nat, first: P[0], last: P[1] };
}
const leagueRounds = (n, lg) => (n % 2 ? n : n - 1) * ((lg && LEAGUE_BY_ID[lg] && LEAGUE_BY_ID[lg].rr) || 2);

function strHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function clubStrength(g, id) {
  const sq = g.players[id];
  if (!sq || sq.length < 11) return g.clubs[id] ? g.clubs[id].str : (CLUB_BY_ID[id] && CLUB_BY_ID[id].base) || 60;
  const top = sq.map((p) => p.ovr).sort((a, b) => b - a).slice(0, 13);
  return top.reduce((s, v) => s + v, 0) / top.length;
}

function roundRobin(ids) {
  const list = ids.length % 2 ? [...ids, null] : [...ids];
  const n = list.length;
  let arr = list;
  const last = {}; const homes = {};
  const first = [];
  for (let r = 0; r < n - 1; r++) {
    const matches = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i]; const b = arr[n - 1 - i];
      if (!a || !b) continue;
      const la = last[a]; const lb = last[b];
      let homeA;
      if (la === 'H' && lb !== 'H') homeA = false;
      else if (lb === 'H' && la !== 'H') homeA = true;
      else if (la === 'A' && lb !== 'A') homeA = true;
      else if (lb === 'A' && la !== 'A') homeA = false;
      else homeA = (homes[a] || 0) < (homes[b] || 0) || ((homes[a] || 0) === (homes[b] || 0) && (r + i) % 2 === 0);
      const [h, w] = homeA ? [a, b] : [b, a];
      last[h] = 'H'; last[w] = 'A'; homes[h] = (homes[h] || 0) + 1;
      matches.push([h, w]);
    }
    first.push(matches);
    arr = [arr[0], arr[n - 1], ...arr.slice(1, n - 1)];
  }
  return [...first, ...first.map((round) => round.map(([h, a]) => [a, h]))];
}

const RR_CACHE = new Map();
function pairingsFor(g, lg) {
  const rr = (LEAGUE_BY_ID[lg] && LEAGUE_BY_ID[lg].rr) || 2;
  const key = `${rr}:${g.leagues[lg].clubs.join(',')}`;
  if (!RR_CACHE.has(key)) {
    if (RR_CACHE.size > 900) RR_CACHE.clear();
    const full = roundRobin(g.leagues[lg].clubs);
    const half = full.length / 2;
    const first = full.slice(0, half); const second = full.slice(half);
    RR_CACHE.set(key, rr === 1 ? first : rr === 3 ? [...first, ...second, ...first] : rr === 4 ? [...full, ...full] : full);
  }
  return RR_CACHE.get(key);
}

function poisson(lambda) {
  const L = Math.exp(-lambda);
  let k = 0; let p = 1;
  do { k++; p *= rnd(); } while (p > L && k < 12);
  return k - 1;
}

function quickSim(g, h, a) {
  const d = (clubStrength(g, h) - clubStrength(g, a)) * 0.075;
  return [poisson(clamp(1.42 * Math.exp(d), 0.25, 4.5)), poisson(clamp(1.12 * Math.exp(-d), 0.2, 4.2))];
}

function simulateLeagueRound(g, lg, r) {
  const L = g.leagues[lg];
  const P = pairingsFor(g, lg)[r];
  if (!P || L.res[r]) return;
  const detailed = isDetailed(g, lg);
  const out = P.map(([h, a]) => {
    if (detailed && g.players[h] && g.players[a]) {
      const sm = simulateSilentMatch(g, { id: `${lg}-${r}-${h}`, home: h, away: a });
      applyMatchToPlayers(g, sm);
      return [sm.score.home, sm.score.away];
    }
    const res = quickSim(g, h, a);
    if (g.reserveId && (h === g.reserveId || a === g.reserveId)) reserveMatchEffects(g, h === g.reserveId ? res[0] : res[1], h === g.reserveId ? res[1] : res[0]);
    return res;
  });

  L.res[r] = !detailed ? out.map(([x, y]) => `${Math.min(9, x)}${Math.min(9, y)}`).join('') : out;
}

function computeTable(g, lg = userLeague(g)) {
  const L = g.leagues[lg];
  const P = pairingsFor(g, lg);
  const rows = {};
  L.clubs.forEach((id) => { rows[id] = { id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: [] }; });
  L.res.forEach((round, r) => {
    if (!round) return;
    czRound(round).forEach(([hg, ag], i) => {
      const pair = P[r] && P[r][i];
      if (!pair) return;
      const h = rows[pair[0]]; const a = rows[pair[1]];
      if (!h || !a) return;
      h.p++; a.p++; h.gf += hg; h.ga += ag; a.gf += ag; a.ga += hg;
      if (hg > ag) { h.w++; a.l++; h.pts += 3; h.form.push('V'); a.form.push('P'); } else if (hg < ag) { a.w++; h.l++; a.pts += 3; a.form.push('V'); h.form.push('P'); } else { h.d++; a.d++; h.pts++; a.pts++; h.form.push('R'); a.form.push('R'); }
    });
  });
  return Object.values(rows)
    .map((r) => ({ ...r, gd: r.gf - r.ga, form: r.form.slice(-5) }))
    .sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || CLUB_BY_ID[x.id].name.localeCompare(CLUB_BY_ID[y.id].name, 'cs'))
    .map((r, i) => ({ ...r, pos: i + 1 }));
}

function promoSpots(lg) {
  const L = LEAGUE_BY_ID[lg];
  return L.up || 0;
}

function canPromote(g, id, destTier) {
  const parent = RESERVE_PARENT[id];
  if (!parent || !g.clubs[parent]) return true;
  return tierOf(g, parent) < destTier;
}

function relegationTarget(g, id, fromPool) {
  const Lp = LEAGUE_DEFS.find((l) => l.pool === fromPool);
  if (Lp && Lp.country !== 'CZE') return Lp.downTo || null;
  const reg = CLUB_BY_ID[id].region;
  if (fromPool === 'P1') return 'P2';
  if (fromPool === 'P2') return MORAVIA.has(reg) ? 'P3M' : 'P3B';
  if (fromPool === 'P3B' || fromPool === 'P3M') return `P4${REG_DIVIZE[reg]}`;
  if (fromPool.startsWith('P4')) return `P5${reg}`;
  return null;
}

function computeMovements(g) {
  const tables = {};
  LEAGUE_DEFS.forEach((L) => { tables[L.id] = computeTable(g, L.id); });
  const promoted = {};
  const incoming = {};
  const relegated = {};
  const removed = [];
  const outKey = {};
  const promotedFrom = {};
  LEAGUE_DEFS.forEach((L) => {
    if (!L.up) return;
    const dest = L.country !== 'CZE' ? L.upTo : L.tier === 2 ? 'P1' : L.tier === 3 ? 'P2' : L.upTo;
    const destTier = L.tier - 1;
    const ups = [];
    for (const row of tables[L.id]) {
      if (ups.length >= L.up) break;
      if (canPromote(g, row.id, destTier)) ups.push(row.id);
    }
    ups.forEach((id) => { promoted[id] = dest; promotedFrom[id] = L.id; (incoming[dest] = incoming[dest] || []).push(id); });
  });
  const proj = (l) => tables[l.id].length - tables[l.id].filter((r) => promoted[r.id]).length + (incoming[l.pool] || []).length - l.target;
  const byPool = {};
  LEAGUE_DEFS.forEach((l) => { (byPool[l.pool] = byPool[l.pool] || []).push(l); });
  const newPools = {};
  POOL_ORDER.forEach((pool) => {
    const leagues = byPool[pool] || [];
    if (!leagues.length) return;
    const target = leagues.reduce((s, l) => s + l.target, 0);
    const staying = [];
    leagues.forEach((l) => tables[l.id].forEach((row) => { if (!promoted[row.id]) staying.push({ id: row.id, fromBottom: tables[l.id].length - row.pos }); }));
    const inc = incoming[pool] || [];
    let excess = staying.length + inc.length - target;
    const ranked = [...staying].sort((a, b) => a.fromBottom - b.fromBottom || clubStrength(g, a.id) - clubStrength(g, b.id));
    const down = [];
    const tier = leagues[0].tier;
    const cze = leagues[0].country === 'CZE';
    const kids = cze && tier >= 5 ? (CZ_KIDS[pool] || []) : [];
    if (cze && tier >= 5 && !kids.length) {
      excess = Math.max(0, excess);
      ranked.filter((x) => x.id !== g.clubId && x.id !== g.reserveId).slice(0, excess).forEach((x) => { removed.push(x.id); outKey[x.id] = pool; down.push(x.id); });
    } else if (kids.length) {
      ranked.slice(0, Math.max(0, excess)).forEach((x) => {
        const d = czDist(x.id);
        const reg = CLUB_BY_ID[x.id].region;
        let cand = d ? kids.filter((l) => l.dists && l.dists.includes(d)) : [];
        if (!cand.length) cand = kids.filter((l) => l.region === reg);
        if (!cand.length) cand = kids;
        const dest = cand.reduce((b, l) => (proj(l) < proj(b) ? l : b), cand[0]).pool;
        relegated[x.id] = dest;
        (incoming[dest] = incoming[dest] || []).push(x.id);
        down.push(x.id);
      });
    } else {
      ranked.slice(0, Math.max(0, excess)).forEach((x) => {
        let dest = relegationTarget(g, x.id, pool);
        if (!dest) return;
        if (pool.startsWith('P4')) {
          const div = pool.slice(2);
          const kidsD = LEAGUE_DEFS.filter((l) => l.tier === 5 && REG_DIVIZE[l.region] === div);
          if (!kidsD.some((l) => l.pool === dest)) dest = kidsD.reduce((b, l) => (proj(l) < proj(b) ? l : b), kidsD[0]).pool;
        }
        relegated[x.id] = dest;
        (incoming[dest] = incoming[dest] || []).push(x.id);
        down.push(x.id);
      });
    }
    const downSet = new Set(down);
    let members = [...staying.map((x) => x.id).filter((id) => !downSet.has(id)), ...inc];
    if (cze && tier >= 5 && members.length < target) {
      const reg = leagues[0].region;
      const keys = [pool, reg];
      if (tier === 5) Object.keys(REG_DIVIZE).forEach((r) => { if (r !== reg && REG_DIVIZE[r] === REG_DIVIZE[reg]) keys.push(r); });
      keys.forEach((k) => { const op = g.outPool[k] || []; while (members.length < target && op.length) { const id = op.shift(); if (CLUB_BY_ID[id] && !members.includes(id)) members.push(id); } });
      if (members.length < target && kids.length) {
        const extra = [];
        kids.forEach((l) => tables[l.id].forEach((row) => { if (!promoted[row.id] && canPromote(g, row.id, tier)) extra.push({ id: row.id, pos: row.pos, lg: l.id }); }));
        extra.sort((a, b) => a.pos - b.pos || clubStrength(g, b.id) - clubStrength(g, a.id));
        for (const c of extra) { if (members.length >= target) break; promoted[c.id] = pool; promotedFrom[c.id] = c.lg; members.push(c.id); }
      }
    }
    if (leagues.length === 1) newPools[leagues[0].id] = members;
    else {
      members = members.sort((a, b) => (WEST_SCORE[CLUB_BY_ID[b].region] || 0) - (WEST_SCORE[CLUB_BY_ID[a].region] || 0) || CLUB_BY_ID[a].name.localeCompare(CLUB_BY_ID[b].name, 'cs'));
      const half = Math.ceil(members.length / leagues.length);
      leagues.forEach((l, i) => { newPools[l.id] = members.slice(i * half, (i + 1) * half); });
    }
  });
  /* vyrovnání nejnižších skupin: kluby, které by z pyramidy vypadly, doplní neúplné skupiny (nejdřív stejný kraj a úroveň) */
  const isBottom = (L) => L.country === 'CZE' && L.tier >= 5 && !(CZ_KIDS[L.pool] || []).length;
  const shortL = Object.keys(newPools).map((id) => LEAGUE_BY_ID[id]).filter((L) => isBottom(L) && newPools[L.id].length < L.target);
  shortL.sort((a, b) => (newPools[a.id].length - a.target) - (newPools[b.id].length - b.target));
  shortL.forEach((L) => {
    while (newPools[L.id].length < L.target && removed.length) {
      const score = (id) => {
        const c = CLUB_BY_ID[id]; const fromL = LEAGUE_BY_ID[g.clubs[id] ? g.clubs[id].lg : L.id];
        return (c.region === L.region ? 4 : REG_DIVIZE[c.region] === REG_DIVIZE[L.region] ? 2 : 0) + (fromL && fromL.tier === L.tier ? 1 : 0);
      };
      let best = 0;
      for (let i = 1; i < removed.length; i++) if (score(removed[i]) > score(removed[best])) best = i;
      const id = removed.splice(best, 1)[0];
      delete outKey[id];
      relegated[id] = L.pool;
      newPools[L.id].push(id);
    }
  });
  const mv = { promoted, relegated, removed, outKey, newPools, promotedFrom };
  /* tabulky všech soutěží jsou potřeba jen v okamžiku vyhodnocení – do uložené hry se nezapisují */
  Object.defineProperty(mv, 'tables', { value: tables, enumerable: false, writable: true });
  return mv;
}

function applyMovements(g, mv) {
  mv.removed.forEach((id) => {
    const reg = (mv.outKey && mv.outKey[id]) || CLUB_BY_ID[id].region;
    (g.outPool[reg] = g.outPool[reg] || []).push(id);
    delete g.clubs[id];
    delete g.players[id];
    delete g.aiTactics[id];
  });
  Object.entries(mv.newPools).forEach(([lg, ids]) => {
    g.leagues[lg] = { clubs: shuffle(ids), res: [] };
    ids.forEach((id) => {
      if (!g.clubs[id]) g.clubs[id] = { lg, str: CLUB_BY_ID[id].base };
      g.clubs[id].lg = lg;
    });
  });
  Object.keys(g.clubs).forEach((id) => {
    const c = g.clubs[id];
    const tier = LEAGUE_BY_ID[c.lg].tier;
    if (g.players[id]) { c.str = clubStrength(g, id); return; }
    let s = c.str;
    if (mv.promoted[id]) s += rand(1.5, 3.5);
    if (mv.relegated[id]) s -= rand(0.5, 2);
    const ls = lgStats(c.lg);
    s += gauss() * 0.9 + (ls.mean - s) * 0.12;
    c.str = Math.round(clamp(s, ls.lo - 3, ls.hi + 3) * 10) / 10;
  });
}

function hashAge(name) { return 19 + (strHash(name) % 13); }

function realSquad(id, base, used) {
  const ageAdj = (a) => (a <= 18 ? -8 : a === 19 ? -5.5 : a === 20 ? -4 : a === 21 ? -2.5 : a === 22 ? -1.2 : a <= 25 ? 0 : a <= 29 ? 0.6 : a <= 31 ? 0 : a <= 33 ? -1.2 : -2.8);
  const POSMAP = { G: 'BR', D: 'OBR', M: 'ZÁL', F: 'ÚTO' };
  return REAL_SQUADS[id].split(';').map((row) => {
    const [name, pos, ageS, nat, boost] = row.split('|');
    const age = ageS ? +ageS : hashAge(name);
    const noise = ((strHash(name) % 1000) / 1000 - 0.5) * 9;
    const ovr = clamp(Math.round(base - 1.5 + ageAdj(age) + noise + (+boost || 0)), 30, 92);
    used.add(name);
    return makePlayer(POSMAP[pos] || 'ZÁL', base, used, { name, age, ovr, nat: nat || 'CZE' });
  });
}

const POSMAP_RT = { G: 'BR', D: 'OBR', M: 'ZÁL', F: 'ÚTO' };
function euroSquadOf(id, used) {
  return EURO_SQUADS[id].split(';').map((row) => {
    const [name, pos, age, h, ft, ca, nat, tr] = row.split('|');
    used.add(name);
    return makePlayer(POSMAP_RT[pos], +ca, used, { name, age: +age, ovr: +ca, nat: nat || 'CZE', h: +h, ft, tr: tr || '' });
  });
}
function starSquadOf(id, used) {
  return WORLD_STARS[id].split(';').map((row) => {
    const [name, pos, age, ca, nat] = row.split('|');
    used.add(name);
    return makePlayer(POSMAP_RT[pos] || 'ZÁL', +ca, used, { name, age: +age, ovr: +ca, nat: nat || clubNation(id) });
  });
}
const GEN_OFFSET = 2.1;
function generateSquadFor(cid, base, used, have = []) {
  const cc = clubNation(cid);
  const tmpl = { BR: 3, OBR: 8, ZÁL: 8, ÚTO: 5 };
  const squad = [...have];
  POSITIONS.forEach((pos) => {
    const need = tmpl[pos] - squad.filter((p) => p.pos === pos).length;
    for (let i = 0; i < need; i++) {
      const b = pos === 'BR' ? base + (i === 0 && !have.some((p) => p.pos === 'BR') ? 2 : -6) : base - (i >= need - 2 ? 3 : 0);
      squad.push(makePlayer(pos, b, used, natPick(cc)));
    }
  });
  return squad;
}
function materializeClub(g, id, used) {
  if (g.players[id]) return;
  const info = g.clubs[id];
  const base = info ? info.str : (CLUB_BY_ID[id] && CLUB_BY_ID[id].base) || 60;
  const cc = clubNation(id);
  let squad;
  if (EURO_SQUADS[id]) squad = euroSquadOf(id, used);
  else if (REAL_SQUADS[id]) squad = realSquad(id, base, used);
  else if (cc === 'CZE') squad = generateSquad({ strength: base }, used);
  else {
    const st = WORLD_STARS[id] ? starSquadOf(id, used) : [];
    squad = generateSquadFor(id, base - GEN_OFFSET - Math.min(2, st.length * 0.25), used, st);
  }
  if (squad.length > MAX_SQUAD) squad = squad.sort((a, b) => b.ovr - a.ovr).slice(0, MAX_SQUAD);
  g.players[id] = squad;
  const youthFill = !!EURO_SQUADS[id];
  while (squad.length < 20) squad.push(makePlayer(neededPosition(squad), youthFill ? base - 9 : base - 3, used, { age: youthFill ? randInt(17, 20) : randInt(18, 30), ...natPick(cc, youthFill ? 0.75 : undefined) }));
  const mean = info && LEAGUE_BY_ID[info.lg] ? lgStats(info.lg).mean : base;
  const style = base >= mean + 3 ? pick(['bal', 'att']) : base <= mean - 3 ? pick(['def', 'bal']) : pick(['def', 'bal', 'att']);
  g.aiTactics[id] = { formation: pick(PRESET_KEYS), style };
}

function materializeActive(g) {
  const used = allNames(g);
  Object.keys(g.clubs).forEach((id) => { if (isDetailed(g, g.clubs[id].lg)) materializeClub(g, id, used); });
}

function computeExpect(g, cid = g.clubId) {
  const lg = g.clubs[cid].lg;
  const L = LEAGUE_BY_ID[lg];
  const ids = g.leagues[lg].clubs;
  const n = ids.length;
  const rank = [...ids].sort((a, b) => clubStrength(g, b) - clubStrength(g, a)).indexOf(cid) + 1;
  let key; let target;
  if (L.tier === 1) {
    if (rank <= 2) { key = 'titul'; target = 2; } else if (rank <= 4) { key = accessOf(L.country) === 'X' ? 'spice' : 'pohary'; target = 4; } else if (rank <= 8) { key = 'horni'; target = 8; } else if (rank <= 11) { key = 'stred'; target = 12; } else { key = 'zachrana'; target = Math.max(rank, n - relZone(lg)); }
  } else {
    const up = Math.max(1, promoSpots(lg));
    const top = Math.ceil(n * 0.35); const mid = Math.ceil(n * 0.65);
    if (rank <= up) { key = 'postup'; target = up; } else if (rank <= top) { key = 'horni'; target = top + 1; } else if (rank <= mid) { key = 'stred'; target = mid + 1; } else { key = 'zachrana'; target = Math.max(mid + 1, n - relZone(lg)); }
  }
  return { key, label: EXPECT[key].label, tone: EXPECT[key].tone, target, rank };
}

function financeBase(g) {
  // referenční týdenní mzdový účet: férové mzdy 26 nejlepších hráčů A-týmu a B-týmu podle kvality kádru
  const mult = wageMult(g, g.clubId) || 1;
  const fair = (p, k) => 1800 * Math.pow(1.135, p.ovr - 50) * k;
  const A = [...g.players[g.clubId]].sort((a, b) => b.ovr - a.ovr).slice(0, 26);
  let s = A.reduce((t, p) => t + fair(p, mult), 0);
  if (A.length && A.length < 22) s *= 22 / A.length;
  const B = g.reserveId && g.players[g.reserveId] ? g.players[g.reserveId] : [];
  const bm = (g.reserveId && wageMult(g, g.reserveId)) || 0.5;
  s += B.reduce((t, p) => t + fair(p, bm), 0) * 0.85;
  return Math.max(2000, Math.round(s * WAGE_REF_K));
}

function prizeFor(tier, pos, n) {
  const q = tier >= 6 ? 1000 : 10000;
  return Math.round((PRIZE_TOP[tier] * (0.15 + 0.85 * (1 - (pos - 1) / Math.max(1, n - 1)))) / q) * q;
}

function initWorld() {
  const clubs = {};
  const leagues = {};
  LEAGUE_DEFS.forEach((L) => {
    leagues[L.id] = { clubs: shuffle(INITIAL_LEAGUES[L.id]), res: [] };
    INITIAL_LEAGUES[L.id].forEach((id) => { clubs[id] = { lg: L.id, str: CLUB_BY_ID[id].base }; });
  });
  return { clubs, leagues };
}

function leagueFixtures(g) {
  return pairingsFor(g, userLeague(g)).map((round) => round.map(([home, away]) => ({ id: uid(), home, away, played: false, hg: null, ag: null, scorers: [] })));
}

function finishWorldSeason(g) {
  const maxR = Math.max(...LEAGUE_DEFS.map((L) => (g.leagues[L.id] ? pairingsFor(g, L.id).length : 0)));
  for (let r = 0; r < maxR; r++) LEAGUE_DEFS.forEach((L) => { if (L.id !== userLeague(g) && g.leagues[L.id]) simulateLeagueRound(g, L.id, r); });
}

const FIRST_NAMES = ['Jan', 'Tomáš', 'Lukáš', 'Jakub', 'Martin', 'Ondřej', 'Petr', 'David', 'Adam', 'Filip', 'Michal', 'Matěj', 'Vojtěch', 'Daniel', 'Pavel', 'Jiří', 'Marek', 'Josef', 'Radek', 'Roman', 'Patrik', 'Dominik', 'Šimon', 'Vít', 'Antonín', 'Libor', 'Zdeněk', 'Aleš', 'Václav', 'Karel', 'Stanislav', 'Milan', 'Denis', 'Kryštof', 'Štěpán', 'Richard', 'Robert', 'Michael', 'Erik', 'Viktor', 'Oskar', 'Matyáš', 'Tadeáš', 'Hynek', 'Bořek'];
const LAST_NAMES = ['Novák', 'Svoboda', 'Novotný', 'Dvořák', 'Černý', 'Procházka', 'Kučera', 'Veselý', 'Horák', 'Němec', 'Pokorný', 'Pospíšil', 'Hájek', 'Jelínek', 'Král', 'Růžička', 'Beneš', 'Fiala', 'Sedláček', 'Doležal', 'Zeman', 'Kolář', 'Navrátil', 'Čermák', 'Vaněk', 'Urban', 'Blažek', 'Kříž', 'Kovář', 'Bartoš', 'Vlček', 'Polák', 'Musil', 'Kopecký', 'Šimek', 'Konečný', 'Malý', 'Holub', 'Štěpánek', 'Kadlec', 'Vávra', 'Matoušek', 'Bureš', 'Říha', 'Tichý', 'Hruška', 'Mach', 'Moravec', 'Hladík', 'Vacek', 'Šafránek', 'Pešek', 'Kratochvíl', 'Staněk', 'Janda', 'Hrubý', 'Soukup', 'Pavlík', 'Kubát', 'Brož', 'Sýkora', 'Mareš', 'Skála', 'Toman', 'Lang', 'Vojtíšek', 'Zelenka', 'Mikeš', 'Rybář', 'Hanák', 'Klíma', 'Ptáček', 'Dušek', 'Kalina', 'Machala', 'Stejskal', 'Hronek', 'Bílek', 'Chalupa', 'Nedoma'];

const FOREIGN = [
  { club: 'MŠK Dunajec', country: 'SVK', first: ['Marek', 'Matúš', 'Samuel', 'Patrik', 'Juraj', 'Ľubomír', 'Martin', 'Dávid'], last: ['Kováč', 'Baláž', 'Mikuš', 'Lukáč', 'Oravec', 'Hudák', 'Ďurica', 'Kollár'] },
  { club: 'Odra Opolany', country: 'POL', first: ['Kamil', 'Bartosz', 'Wojciech', 'Mateusz', 'Kacper', 'Szymon', 'Michał', 'Piotr'], last: ['Nowakowski', 'Kowalczyk', 'Zieliński', 'Wiśniewski', 'Kamiński', 'Wójcik', 'Dąbrowski', 'Mazur'] },
  { club: 'SV Alpenland', country: 'AUT', first: ['Lukas', 'Florian', 'Tobias', 'Maximilian', 'Stefan', 'Johannes', 'Fabian', 'Elias'], last: ['Gruber', 'Huber', 'Bauer', 'Wagner', 'Pichler', 'Steiner', 'Moser', 'Hofer'] },
  { club: 'FC Pannonia', country: 'HUN', first: ['Bence', 'Ádám', 'Máté', 'Levente', 'Dávid', 'Balázs', 'Gergő', 'Zsolt'], last: ['Kovács', 'Szabó', 'Tóth', 'Horváth', 'Varga', 'Kiss', 'Molnár', 'Farkas'] },
  { club: 'Tatran Liptovany', country: 'SVK', first: ['Lukáš', 'Šimon', 'Tomáš', 'Adrián', 'Erik', 'Richard', 'Roman', 'Filip'], last: ['Gajdoš', 'Hrnčiar', 'Kuruc', 'Bednár', 'Šulek', 'Kmeť', 'Ondruš', 'Repka'] },
];

const POSITIONS = ['BR', 'OBR', 'ZÁL', 'ÚTO'];
const POS_LABEL = { BR: 'Brankář', OBR: 'Obránce', ZÁL: 'Záložník', ÚTO: 'Útočník' };
const POS_PLURAL = { BR: 'Brankáři', OBR: 'Obránci', ZÁL: 'Záložníci', ÚTO: 'Útočníci' };
const POS_ORDER = { BR: 0, OBR: 1, ZÁL: 2, ÚTO: 3 };
const POS_STYLE = {
  BR: 'bg-amber-400 text-amber-950 border-amber-300',
  OBR: 'bg-sky-500 text-white border-sky-400',
  ZÁL: 'bg-emerald-500 text-emerald-950 border-emerald-400',
  ÚTO: 'bg-rose-500 text-white border-rose-400',
};
const POS_RING = { BR: '#fbbf24', OBR: '#38bdf8', ZÁL: '#34d399', ÚTO: '#fb7185' };
const SQUAD_TEMPLATE = { BR: 2, OBR: 7, ZÁL: 7, ÚTO: 4 };

const FORMATIONS = {
  '4-4-2': [
    { pos: 'BR', x: 50, y: 89 },
    { pos: 'OBR', x: 14, y: 68 }, { pos: 'OBR', x: 37, y: 72 }, { pos: 'OBR', x: 63, y: 72 }, { pos: 'OBR', x: 86, y: 68 },
    { pos: 'ZÁL', x: 14, y: 43 }, { pos: 'ZÁL', x: 37, y: 48 }, { pos: 'ZÁL', x: 63, y: 48 }, { pos: 'ZÁL', x: 86, y: 43 },
    { pos: 'ÚTO', x: 37, y: 18 }, { pos: 'ÚTO', x: 63, y: 18 },
  ],
  '4-3-3': [
    { pos: 'BR', x: 50, y: 89 },
    { pos: 'OBR', x: 14, y: 68 }, { pos: 'OBR', x: 37, y: 72 }, { pos: 'OBR', x: 63, y: 72 }, { pos: 'OBR', x: 86, y: 68 },
    { pos: 'ZÁL', x: 25, y: 47 }, { pos: 'ZÁL', x: 50, y: 53 }, { pos: 'ZÁL', x: 75, y: 47 },
    { pos: 'ÚTO', x: 16, y: 21 }, { pos: 'ÚTO', x: 50, y: 15 }, { pos: 'ÚTO', x: 84, y: 21 },
  ],
  '3-5-2': [
    { pos: 'BR', x: 50, y: 89 },
    { pos: 'OBR', x: 24, y: 71 }, { pos: 'OBR', x: 50, y: 74 }, { pos: 'OBR', x: 76, y: 71 },
    { pos: 'ZÁL', x: 10, y: 44 }, { pos: 'ZÁL', x: 30, y: 51 }, { pos: 'ZÁL', x: 50, y: 40 }, { pos: 'ZÁL', x: 70, y: 51 }, { pos: 'ZÁL', x: 90, y: 44 },
    { pos: 'ÚTO', x: 37, y: 17 }, { pos: 'ÚTO', x: 63, y: 17 },
  ],
};
const FORMATION_DESC = {
  '4-4-2': 'Klasika se dvěma hroty. Vyvážené pokrytí hřiště a pevná obrana.',
  '4-3-3': 'Tři útočníci a tlak na soupeře. Silnější útok, ale slabší kontrola středu.',
  '3-5-2': 'Přesila ve středu pole a vyšší držení míče, ale jen tři obránci vzadu.',
};

const ROLE_LABEL = { BR: 'Brankář', SO: 'Střední obránce', LO: 'Levý obránce', PO: 'Pravý obránce', DZ: 'Defenzivní záložník', SZ: 'Střední záložník', OZ: 'Ofenzivní záložník', LK: 'Levé křídlo', PK: 'Pravé křídlo', 'ÚT': 'Útočník' };
const SHOOT_ROLE = { BR: 0.02, SO: 0.45, LO: 0.6, PO: 0.6, DZ: 1.1, SZ: 2.1, OZ: 3.2, LK: 3, PK: 3, 'ÚT': 4.3 };
const ASSIST_ROLE = { BR: 0.1, SO: 0.6, LO: 1.7, PO: 1.7, DZ: 1.6, SZ: 2.6, OZ: 3.5, LK: 2.9, PK: 2.9, 'ÚT': 1.8 };
const ZONE_LINES_Y = [80, 60, 50, 36, 23];

function roleOf(x, y) {
  if (y >= 80) return 'BR';
  const flank = x < 26 ? 'L' : x > 74 ? 'P' : null;
  if (y >= 50) return flank ? `${flank}O` : y >= 60 ? 'SO' : 'DZ';
  if (y >= 23) return flank ? `${flank}K` : y >= 36 ? 'SZ' : 'OZ';
  return flank && (x < 18 || x > 82) ? `${flank}K` : 'ÚT';
}
function roleBase(role, y) {
  if (role === 'BR') return 'BR';
  if (role === 'SO' || role === 'LO' || role === 'PO') return 'OBR';
  if (role === 'ÚT') return 'ÚTO';
  if (role === 'LK' || role === 'PK') return y < 30 ? 'ÚTO' : 'ZÁL';
  return 'ZÁL';
}
function withRoles(slots) {
  return slots.map((s, i) => {
    const role = i === 0 ? 'BR' : roleOf(s.x, s.y);
    return { x: s.x, y: s.y, role, pos: i === 0 ? 'BR' : roleBase(role, s.y) };
  });
}
Object.assign(FORMATIONS, {
  '4-2-3-1': [{ x: 50, y: 89 }, { x: 13, y: 67 }, { x: 37, y: 73 }, { x: 63, y: 73 }, { x: 87, y: 67 }, { x: 38, y: 55 }, { x: 62, y: 55 }, { x: 15, y: 29 }, { x: 50, y: 31 }, { x: 85, y: 29 }, { x: 50, y: 14 }],
  '3-4-3': [{ x: 50, y: 89 }, { x: 25, y: 72 }, { x: 50, y: 75 }, { x: 75, y: 72 }, { x: 10, y: 45 }, { x: 38, y: 51 }, { x: 62, y: 51 }, { x: 90, y: 45 }, { x: 16, y: 20 }, { x: 50, y: 14 }, { x: 84, y: 20 }],
  '5-3-2': [{ x: 50, y: 89 }, { x: 8, y: 61 }, { x: 28, y: 73 }, { x: 50, y: 76 }, { x: 72, y: 73 }, { x: 92, y: 61 }, { x: 28, y: 45 }, { x: 50, y: 52 }, { x: 72, y: 45 }, { x: 38, y: 17 }, { x: 62, y: 17 }],
  '4-1-4-1': [{ x: 50, y: 89 }, { x: 13, y: 67 }, { x: 37, y: 73 }, { x: 63, y: 73 }, { x: 87, y: 67 }, { x: 50, y: 57 }, { x: 13, y: 40 }, { x: 37, y: 43 }, { x: 63, y: 43 }, { x: 87, y: 40 }, { x: 50, y: 15 }],
  '4-2-2-2': [{ x: 50, y: 89 }, { x: 13, y: 67 }, { x: 37, y: 73 }, { x: 63, y: 73 }, { x: 87, y: 67 }, { x: 37, y: 55 }, { x: 63, y: 55 }, { x: 30, y: 31 }, { x: 70, y: 31 }, { x: 38, y: 15 }, { x: 62, y: 15 }],
  '3-2-4-1': [{ x: 50, y: 89 }, { x: 25, y: 72 }, { x: 50, y: 75 }, { x: 75, y: 72 }, { x: 37, y: 55 }, { x: 63, y: 55 }, { x: 12, y: 32 }, { x: 37, y: 30 }, { x: 63, y: 30 }, { x: 88, y: 32 }, { x: 50, y: 14 }],
});
Object.keys(FORMATIONS).forEach((k) => { FORMATIONS[k] = withRoles(FORMATIONS[k]); });
const PRESET_KEYS = Object.keys(FORMATIONS);
const fslots = (f) => FORMATIONS[f] || FORMATIONS['4-4-2'];
function syncCustom(g) { if (g && g.custom) FORMATIONS['vlastní'] = withRoles(g.custom); }

function shapeName(slots) {
  const ys = slots.slice(1).map((s) => s.y).sort((a, b) => b - a);
  const groups = [];
  ys.forEach((y, i) => { if (i === 0 || ys[i - 1] - y > 8) groups.push(1); else groups[groups.length - 1] += 1; });
  return groups.join('-');
}
const formationLabel = (f) => (f === 'vlastní' ? `vlastní ${shapeName(fslots(f))}` : f);

const DEFAULT_TAC = { passing: 45, tempo: 50, width: 50, line: 50, press: 50, counter: false };
function aiTac(style) {
  if (style === 'def') return { passing: 60, tempo: 40, width: 45, line: 30, press: 35, counter: true };
  if (style === 'att') return { passing: 35, tempo: 65, width: 62, line: 65, press: 68, counter: false };
  return { ...DEFAULT_TAC };
}
const tacOf = (T) => T.tac || DEFAULT_TAC;
const drainMult = (t) => clamp(1 + (t.press - 50) / 150 + (t.tempo - 50) / 300 + (t.line - 50) / 500, 0.7, 1.7);

function footFit(role, ft) {
  if (!ft || !['LK', 'LO', 'PK', 'PO'].includes(role)) return null;
  const left = role[0] === 'L';
  if (ft === 'O') return { kind: 'ok', text: 'Obounohý – na kraji zvládne centr i zakončení.' };
  if ((left && ft === 'L') || (!left && ft === 'P')) return { kind: 'nat', text: `${ft === 'L' ? 'Levák' : 'Pravák'} na své straně – častěji a přesněji centruje.` };
  return { kind: 'inv', text: `${ft === 'L' ? 'Levák' : 'Pravák'} na opačné straně – bude si navádět míč do středu ke střele.` };
}

function moveSlot(g, i, x, y) {
  const c = (g.custom || fslots(g.formation)).map((s) => ({ x: s.x, y: s.y }));
  c[i] = { x: Math.round(clamp(x, 4, 96)), y: Math.round(clamp(y, 8, 79)) };
  c[0] = { x: 50, y: 89 };
  g.custom = c;
  g.formation = 'vlastní';
  syncCustom(g);
}

function applyTemplate(g, key) {
  g.custom = fslots(key).map((s) => ({ x: s.x, y: s.y }));
  g.formation = 'vlastní';
  syncCustom(g);
  g.lineup = arrangeLineup(g, 'vlastní');
  repairLineup(g);
  return { ok: `Načtena šablona ${key}. Hráče teď můžeš libovolně přetahovat.` };
}

const STYLES = {
  def: { label: 'Defenzivní', desc: 'Méně šancí na obou stranách, nižší únava, více faulů.', att: 0.8, conc: 0.8, drain: 0.9, poss: -0.03, cards: 1.15 },
  bal: { label: 'Vyvážený', desc: 'Rovnováha mezi útokem a obranou.', att: 1, conc: 1, drain: 1, poss: 0, cards: 1 },
  att: { label: 'Útočný', desc: 'Více střel a šancí, ale otevřená obrana a rychlejší únava.', att: 1.22, conc: 1.16, drain: 1.12, poss: 0.03, cards: 0.9 },
  vabank: { label: 'Vabank', desc: 'Všechno do útoku – nejvíc šancí, ale obrana zůstává dokořán a tým se rychle unaví.', att: 1.4, conc: 1.36, drain: 1.22, poss: 0.04, cards: 0.95 },
};

const MSG_TYPES = {
  vedeni: { label: 'Vedení', icon: Landmark, cls: 'text-violet-300 bg-violet-400/10' },
  liga: { label: 'Liga', icon: Newspaper, cls: 'text-sky-300 bg-sky-400/10' },
  zraneni: { label: 'Zdravotní úsek', icon: Stethoscope, cls: 'text-rose-300 bg-rose-400/10' },
  prestupy: { label: 'Přestupy', icon: ArrowLeftRight, cls: 'text-amber-300 bg-amber-400/10' },
  kadr: { label: 'Kádr', icon: Users, cls: 'text-emerald-300 bg-emerald-400/10' },
  nabidka: { label: 'Nabídka', icon: Coins, cls: 'text-amber-300 bg-amber-400/10' },
  skaut: { label: 'Skauting', icon: Binoculars, cls: 'text-cyan-300 bg-cyan-400/10' },
  media: { label: 'Média', icon: Mic, cls: 'text-pink-300 bg-pink-400/10' },
  finance: { label: 'Finance', icon: PiggyBank, cls: 'text-teal-300 bg-teal-400/10' },
  kariera: { label: 'Kariéra', icon: Crown, cls: 'text-amber-300 bg-amber-400/10' },
};

const SHOOT_W = { ÚTO: 4, ZÁL: 2.5, OBR: 0.8, BR: 0.02 };
const ASSIST_W = { ÚTO: 2, ZÁL: 3, OBR: 1, BR: 0.1 };
const FOUL_W = { OBR: 3, ZÁL: 2.5, ÚTO: 1.2, BR: 0.3 };
const PLAY_W = { ZÁL: 3, ÚTO: 2, OBR: 1.5, BR: 0.3 };
const CARD_REASONS = ['tvrdý zákrok', 'zdržování hry', 'podražení soupeře', 'protesty', 'taktický faul', 'nedovolené držení'];
const BODY_PARTS = ['koleno', 'kotník', 'stehno', 'lýtko', 'rameno', 'tříslo'];

const FILLER_T = [
  (d) => `${d.p} rozehrává ve středu pole a hledá volného spoluhráče.`,
  (d) => `${d.t} trpělivě kombinuje, obrana soupeře ale dobře zavírá prostor.`,
  (d) => `Dlouhý míč od hráče ${d.p} nenašel adresáta.`,
  (d) => `${d.p} se snaží prosadit po křídle, ${d.q} ho ale zastavuje.`,
  (d) => `Souboj ve středu hřiště vyhrává ${d.p}.`,
  (d) => `${d.t} drží míč a hledá skulinu v obranném bloku.`,
  (d) => `${d.p} posílá centr do vápna, ${d.q} hlavou odvrací.`,
  (d) => `Rychlý protiútok, ale ${d.p} byl v ofsajdu.`,
  (d) => `${d.p} padá na hranici vápna, rozhodčí ale nechává hrát.`,
  (d) => `${d.p} zkouší kličku, ale ${d.q} je pozorný.`,
  (d) => 'Tempo hry se na chvíli zpomaluje, oba týmy si přehazují míč ve středu pole.',
  (d) => `${d.p} hledá prostor mezi řadami, přihrávka je ale příliš dlouhá.`,
  (d) => `${d.t} vysoko napadá a nutí soupeře k chybě.`,
  (d) => `${d.p} si zpracovává míč na polovině soupeře a rozhlíží se.`,
  (d) => `Míč putuje po obranné řadě, ${d.p} ho vrací až k brankáři.`,
  (d) => `Nebezpečný průnik! ${d.p} se dostal do vápna, ${d.q} však odkopl míč na roh.`,
  (d) => `Přímý kop pro tým ${d.t}, ${d.p} ho ale posílá do zdi.`,
  (d) => `${d.q} odebírá míč, ${d.t} ho ale vzápětí získává zpět.`,
  (d) => `${d.p} mění stranu dlouhým diagonálním míčem.`,
  (d) => `Lavička týmu ${d.t} hlasitě diriguje hráče, ${d.p} posouvá řady dopředu.`,
];
const MISS_T = [
  (d) => `${d.p} pálí z dálky – míč letí vedle tyče.`,
  (d) => `${d.p} zakončuje z voleje, ale přestřelil.`,
  (d) => `Šance! ${d.p} se dostal do zakončení, ale branku netrefil.`,
  (d) => `${d.p} to zkouší hlavou po rohovém kopu – těsně nad!`,
  (d) => `${d.p} mířil k tyči, ale minul o pár centimetrů.`,
  (d) => `${d.p} zakončoval z otočky, míč skončil v náručí fanoušků za brankou.`,
];
const POST_T = [
  (d) => `Tyč! ${d.p} trefil aluminium, to byla obrovská šance.`,
  (d) => `Břevno! ${d.p} měl gól na kopačce.`,
];
const SAVE_T = [
  (d) => `${d.p} střílí na branku, ${d.gk} je na místě a chytá.`,
  (d) => `Skvělý zákrok! ${d.gk} vytáhl střelu, kterou vyslal ${d.p}.`,
  (d) => `${d.p} zkouší přízemní střelu, ${d.gk} ji bezpečně drží.`,
  (d) => `${d.gk} se natahuje a konečky prstů tečuje pokus, který vyslal ${d.p}, na roh.`,
];
const GOAL_T = [
  (d) => `GÓÓÓL! ${d.p} posílá míč do sítě a ${d.t} slaví!`,
  (d) => `GÓL! ${d.p} nedal brankáři nejmenší šanci!`,
  (d) => `GÓL! Skvělá akce zakončená přesnou střelou – skóruje ${d.p}!`,
  (d) => `GÓL! ${d.p} se prosadil hlavou po centru z křídla!`,
  (d) => `GÓL! ${d.p} si naběhl za obranu a chladnokrevně zakončil!`,
];

/* ==========================================================================
   POMOCNÉ FUNKCE
   ========================================================================== */

const rnd = () => Math.random();
const rand = (a, b) => a + rnd() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const other = (side) => (side === 'home' ? 'away' : 'home');
const clone = (o) => JSON.parse(JSON.stringify(o));
const uid = () => Math.random().toString(36).slice(2, 9) + Math.random().toString(36).slice(2, 5);
const tpl = (arr, d) => pick(arr)(d);
const plural = (n, one, few, many) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
const surname = (name) => name.split(' ').slice(-1)[0];
const shortName = (name) => { const parts = name.split(' '); return parts.length > 1 ? `${parts[0][0]}. ${parts.slice(1).join(' ')}` : name; };
const seasonLabel = (s) => `${2025 + s}/${String((26 + s) % 100).padStart(2, '0')}`;

function gauss() {
  let u = 0; let v = 0;
  while (u === 0) u = rnd();
  while (v === 0) v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function weightedPick(items, weightFn) {
  if (!items.length) return null;
  const ws = items.map((x) => Math.max(0, weightFn(x)));
  const total = ws.reduce((s, w) => s + w, 0);
  if (total <= 0) return items[0];
  let r = rnd() * total;
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}

function fmtMoney(v) {
  const abs = Math.abs(v);
  const sign = v < 0 ? '−' : '';
  if (abs >= 1e9) return `${sign}${(abs / 1e9).toLocaleString('cs-CZ', { maximumFractionDigits: abs >= 1e11 ? 0 : 1 })} mld. Kč`;
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} mil. Kč`;
  if (abs >= 1e3) return `${sign}${Math.round(abs / 1e3).toLocaleString('cs-CZ')} tis. Kč`;
  return `${sign}${Math.round(abs)} Kč`;
}
const fmtFull = (v) => `${v < 0 ? '−' : ''}${Math.round(Math.abs(v)).toLocaleString('cs-CZ')} Kč`;

const calcWage = (ovr) => Math.max(400, Math.round((2500 * Math.pow(1.105, ovr - 50)) / 100) * 100);
function calcValue(ovr, age) {
  const af = age <= 20 ? 1.45 : age <= 23 ? 1.3 : age <= 27 ? 1.1 : age <= 29 ? 0.95 : age <= 31 ? 0.75 : age <= 33 ? 0.5 : 0.3;
  // nad úrovní 70 roste cena strměji (světové hvězdy stojí stovky milionů až miliardy Kč)
  const v = 320000 * Math.pow(1.185, ovr - 50) * (ovr > 70 ? Math.pow(1.12, ovr - 70) : 1) * af;
  return Math.max(10000, Math.round(v / (v >= 1e6 ? 50000 : 5000)) * (v >= 1e6 ? 50000 : 5000));
}

const isAvailable = (p) => p.injury <= 0 && p.suspended <= 0;
const ovrTone = (v) => (v >= 80 ? 'text-emerald-300' : v >= 70 ? 'text-sky-300' : v >= 60 ? 'text-slate-100' : 'text-slate-400');
const fitTone = (v) => (v >= 80 ? 'bg-emerald-400' : v >= 60 ? 'bg-amber-400' : 'bg-rose-500');
function moraleInfo(v) {
  if (v >= 75) return { label: 'Výborná', cls: 'text-emerald-300' };
  if (v >= 55) return { label: 'Dobrá', cls: 'text-sky-300' };
  if (v >= 35) return { label: 'Nízká', cls: 'text-amber-300' };
  return { label: 'Mizerná', cls: 'text-rose-400' };
}
function boardInfo(v) {
  if (v >= 75) return { label: 'Nadšené', cls: 'text-emerald-300', bar: 'bg-emerald-400' };
  if (v >= 50) return { label: 'Spokojené', cls: 'text-sky-300', bar: 'bg-sky-400' };
  if (v >= 30) return { label: 'Nervózní', cls: 'text-amber-300', bar: 'bg-amber-400' };
  return { label: 'Kritické', cls: 'text-rose-400', bar: 'bg-rose-500' };
}

/* ==========================================================================
   HRÁČI A KÁDRY
   ========================================================================== */

const FOOT_LABEL = { P: 'Pravák', L: 'Levák', O: 'Obě nohy' };
const TRAITS = {
  dalka: { label: 'Rád střílí z dálky', desc: 'Častěji zakončuje, hodně ran ale letí z velké vzdálenosti.' },
  ofsajd: { label: 'Hraje na hraně ofsajdu', desc: 'Týmu přináší víc šancí, občas ale skončí v ofsajdu.' },
  tvurce: { label: 'Tvůrce hry', desc: 'Zvyšuje počet vytvořených šancí a často asistuje.' },
  tvrdy: { label: 'Tvrdý v soubojích', desc: 'Zpevňuje obranu, ale častěji fauluje a sbírá karty.' },
  sobec: { label: 'Sebecký v zakončení', desc: 'Raději zakončí sám, než aby přihrál spoluhráči.' },
  centr: { label: 'Často centruje', desc: 'Víc akcí končí centrem do vápna a hlavičkou.' },
  klicky: { label: 'Rád kličkuje', desc: 'Obchází soupeře driblinkem a vynucuje si fauly.' },
  vzduch: { label: 'Vyhledává hlavičkové souboje', desc: 'Hlavní cíl centrů a nebezpečný hlavičkář.' },
};
const ATTR_GROUPS = [
  { label: 'Technické', items: [['fin', 'Zakončení'], ['pas', 'Přihrávky'], ['dri', 'Driblink'], ['fir', 'První dotek'], ['cro', 'Centry']] },
  { label: 'Mentální', items: [['dec', 'Rozhodování'], ['ant', 'Předvídavost'], ['wor', 'Pracovitost'], ['lea', 'Vůdcovství']] },
  { label: 'Fyzické', items: [['pac', 'Rychlost'], ['sta', 'Vytrvalost'], ['str', 'Síla'], ['hea', 'Hlavičkování']] },
];
const ATTR_KEYS = ATTR_GROUPS.flatMap((gr) => gr.items.map(([k]) => k));
const POS_ATTR = {
  BR: { fin: -45, pas: -16, dri: -34, fir: -18, cro: -40, dec: 0, ant: 3, wor: -6, lea: 1, pac: -18, sta: -14, str: -2, hea: -28 },
  OBR: { fin: -22, pas: -6, dri: -12, fir: -6, cro: -8, dec: 0, ant: 4, wor: 0, lea: 1, pac: -3, sta: 0, str: 5, hea: 4 },
  'ZÁL': { fin: -6, pas: 5, dri: 2, fir: 3, cro: -2, dec: 3, ant: 0, wor: 3, lea: -2, pac: -2, sta: 3, str: -4, hea: -10 },
  'ÚTO': { fin: 7, pas: -4, dri: 3, fir: 3, cro: -6, dec: -2, ant: 2, wor: -3, lea: -4, pac: 4, sta: -2, str: 0, hea: 0 },
};
const TRAIT_ATTR = { dalka: { fin: 3 }, tvurce: { pas: 7, dec: 4 }, tvrdy: { str: 5, ant: 2 }, sobec: { fin: 3, pas: -5 }, centr: { cro: 11 }, klicky: { dri: 10, fir: 3 }, vzduch: { hea: 9, str: 2 }, ofsajd: { ant: 5, pac: 2 } };
const HEIGHT_MEAN = { BR: 189, OBR: 185, 'ZÁL': 179, 'ÚTO': 182 };

function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ensureProfile(p, opts = {}) {
  if (p.sd === undefined) p.sd = strHash(`${p.name}#${p.pos}`);
  const r = seeded(p.sd + 7);
  const known = KNOWN_PLAYERS[p.name];
  if (!p.h) p.h = opts.h || (known && known[0]) || Math.round(HEIGHT_MEAN[p.pos] + (r() + r() + r() - 1.5) * 7);
  if (!p.ft) p.ft = opts.ft || (known && known[1]) || (() => { const x = r(); return x < 0.21 ? 'L' : x < 0.26 ? 'O' : 'P'; })();
  if (!p.tr) {
    if (opts.tr !== undefined) p.tr = opts.tr ? opts.tr.split(',').filter(Boolean) : [];
    else if (known && known[2]) p.tr = known[2].split(',');
    else {
      const pool = p.pos === 'ÚTO' ? ['ofsajd', 'sobec', 'dalka', 'klicky', p.h >= 187 ? 'vzduch' : 'klicky'] : p.pos === 'ZÁL' ? ['tvurce', 'dalka', 'tvrdy', 'centr', 'klicky'] : p.pos === 'OBR' ? ['tvrdy', 'centr', p.h >= 188 ? 'vzduch' : 'tvrdy'] : [];
      const n = pool.length ? (r() < 0.45 ? 0 : r() < 0.82 ? 1 : 2) : 0;
      const out = [];
      for (let i = 0; i < n * 3 && out.length < n; i++) { const t = pool[Math.floor(r() * pool.length)]; if (!out.includes(t)) out.push(t); }
      p.tr = out;
    }
  }
  if (p.pa === undefined) {
    const a = p.age;
    let gap = a <= 17 ? 10 + r() * 18 : a <= 19 ? 7 + r() * 17 : a <= 21 ? 4 + r() * 12 : a <= 23 ? 2 + r() * 7 : a <= 26 ? r() * 4 : 0;
    if (a <= 20 && r() < 0.07) gap += 9;
    p.pa = clamp(Math.round(p.ovr + gap + (opts.paBoost || 0)), p.ovr, 96);
  }
  return p;
}

const ATTR_CACHE = new Map();
function playerAttrs(p) {
  const key = `${p.sd ?? p.name}|${p.ovr}|${p.age}|${p.pos}|${p.h}|${(p.tr || []).join(',')}|${p.ad ? ATTR_KEYS.map((k) => Math.round((p.ad[k] || 0) * 4)).join('.') : ''}`;
  const hit = ATTR_CACHE.get(key);
  if (hit) return hit;
  const r = seeded((p.sd ?? strHash(p.name)) + 101);
  const base = POS_ATTR[p.pos] || POS_ATTR['ZÁL'];
  const h = p.h || HEIGHT_MEAN[p.pos] || 182;
  const age = p.age || 25;
  const a = {};
  ATTR_KEYS.forEach((k) => { a[k] = p.ovr + base[k] + (r() - 0.5) * 14; });
  a.hea += (h - 182) * 0.9; a.str += (h - 182) * 0.45; a.pac -= (h - 182) * 0.35;
  a.pac -= Math.max(0, age - 29) * 1.6; a.sta -= Math.max(0, age - 31) * 1.3;
  a.lea += Math.min(12, Math.max(0, age - 24) * 1.1) - 4;
  a.dec += Math.min(6, Math.max(0, age - 23) * 0.7) - 2; a.ant += Math.min(6, Math.max(0, age - 23) * 0.7) - 2;
  (p.tr || []).forEach((t) => Object.entries(TRAIT_ATTR[t] || {}).forEach(([k, v]) => { a[k] += v; }));
  if (p.ad) ATTR_KEYS.forEach((k) => { a[k] += p.ad[k] || 0; });
  ATTR_KEYS.forEach((k) => { a[k] = clamp(Math.round(a[k]), 1, 100); });
  if (ATTR_CACHE.size > 6000) ATTR_CACHE.clear();
  ATTR_CACHE.set(key, a);
  return a;
}

/* Zobrazovaná škála atributů 0–50: vnitřní hodnota 1–100 je přesně 2× zobrazená (dříve 1–20 = vnitřní / 5) */
const ATTR_MAX = 50;
const attr50 = (v) => (v <= 1 ? 0 : clamp(Math.round(v / 2), 0, ATTR_MAX));
const attrRaw = (n) => clamp((Math.round(+n) || 0) * 2, 1, 100);

const hasT = (e, t) => !!(e && e.tr && e.tr.includes(t));
function AT(e) { return e.at || (e.at = playerAttrs(e)); }

function paEstimate(p) {
  const pa = p.pa || p.ovr;
  const spread = p.age <= 21 ? 5 : p.age <= 24 ? 3 : 1;
  const r = seeded((p.sd || 1) + 55);
  const mid = clamp(Math.round(pa + (r() - 0.5) * spread), p.ovr, 99);
  return [clamp(mid - spread, p.ovr, 99), clamp(mid + spread, p.ovr, 99)];
}

function seasonGrowth(p) {
  const gap = (p.pa || p.ovr) - p.ovr;
  const games = (p.apps || 0) + (p.bapps || 0);
  const play = games >= 20 ? 1.25 : games >= 10 ? 1 : games >= 4 ? 0.75 : 0.45;
  if (p.age <= 24 && gap > 0) {
    const base = p.age <= 19 ? rand(2, 6) : p.age <= 21 ? rand(1.5, 5) : rand(0.5, 3);
    return Math.max(0, Math.round(Math.min(gap, base * play * clamp(gap / 8, 0.4, 1.3))));
  }
  if (p.age <= 28) return gap > 0 ? randInt(0, 1) : randInt(-1, 1);
  return p.age <= 31 ? randInt(-2, 0) : randInt(-4, -1);
}

function developmentTick(g) {
  const ids = [g.clubId, g.reserveId].filter((id) => id && g.players[id]);
  const improved = [];
  ids.forEach((cid) => g.players[cid].forEach((p) => {
    const games = (p.apps || 0) + (p.bapps || 0);
    const recent = games - (p.tk || 0);
    p.tk = games;
    if (p.age > 23 || (p.pa || p.ovr) - p.ovr < 2) return;
    if (rnd() < clamp((0.12 + recent * 0.05) * (isSpec(g, 'mladez') && p.age <= 21 ? 1.6 : 1), 0, 0.7)) {
      p.ovr += 1;
      p.value = calcValue(p.ovr, p.age);
      if (cid === g.clubId || p.ovr >= clubStrength(g, g.clubId) - 6) improved.push(`${p.name}${cid === g.reserveId ? ' (B-tým)' : ''} → CA ${p.ovr}`);
    }
  }));
  if (improved.length) addMsg(g, 'kadr', 'Zpráva trenérů mládeže', `Talentovaní hráči udělali v posledních týdnech pokrok:\n${improved.slice(0, 12).join('\n')}\n\nPravidelné starty (i v B-týmu) urychlují růst hráčů s vysokým potenciálem.`);
}

/* ==========================================================================
   TRÉNINK (týdenní cyklus) A AKADEMIE MLÁDEŽE U14–U19
   ========================================================================== */
const TEAM_FOCUS = {
  utok: { label: 'Útočná fáze a zakončení', short: 'Útok', attrs: ['fin', 'dri', 'fir', 'cro'], att: 1.02, desc: 'Kombinace ve finální třetině a zakončení. V zápasech o kousek nebezpečnější útok.' },
  obrana: { label: 'Obranná organizace', short: 'Obrana', attrs: ['ant', 'str', 'hea', 'dec'], def: 1.02, desc: 'Posun obrany, napadání a krytí prostoru. V zápasech pevnější obrana.' },
  taktika: { label: 'Taktická souhra', short: 'Souhra', attrs: ['dec', 'pas', 'wor'], coh: 1.6, desc: 'Herní automatismy a pohyb bez míče. Taktická souhra týmu roste rychleji.' },
  fyzicka: { label: 'Fyzická příprava', short: 'Fyzička', attrs: ['pac', 'sta', 'str'], drain: 0.95, rec: 0.92, desc: 'Kondice a síla. V zápasech menší únava, mezi zápasy ale pomalejší zotavení.' },
  standardy: { label: 'Standardní situace', short: 'Standardky', attrs: ['cro', 'hea', 'fin'], att: 1.01, def: 1.01, desc: 'Rohy, volné kopy a jejich bránění. Drobný bonus v útoku i v obraně.' },
  regenerace: { label: 'Regenerace', short: 'Regenerace', attrs: [], rec: 1.3, inj: 0.4, growth: 0.35, desc: 'Lehký trénink, masáže a odpočinek. Rychlé zotavení a malé riziko zranění, hráči se ale skoro nezlepšují.' },
};
const TRAIN_INT = {
  low: { label: 'Nízká', growth: 0.7, inj: 0.5, rec: 1.12, tired: 0, desc: 'Šetří síly a snižuje riziko zranění, hráči se zlepšují pomaleji.' },
  mid: { label: 'Střední', growth: 1, inj: 1, rec: 1, tired: 1.5, desc: 'Vyvážený poměr mezi zlepšováním a únavou.' },
  high: { label: 'Vysoká', growth: 1.35, inj: 1.9, rec: 0.85, tired: 4, desc: 'Atributy rostou rychleji, hráči jsou ale unavenější a častěji se zraní.' },
};
const IND_FOCUS = {
  '': { label: 'Bez zaměření', attrs: [] },
  fin: { label: 'Zakončení', attrs: ['fin'] },
  pas: { label: 'Přihrávky', attrs: ['pas', 'dec'] },
  pac: { label: 'Rychlost', attrs: ['pac', 'sta'] },
  def: { label: 'Bránění', attrs: ['ant', 'str'] },
  dri: { label: 'Vedení míče', attrs: ['dri', 'fir'] },
  cro: { label: 'Centry', attrs: ['cro'] },
  hea: { label: 'Hlavičkování', attrs: ['hea', 'str'] },
  men: { label: 'Mentální síla', attrs: ['dec', 'ant', 'lea', 'wor'] },
};
const AD_CAP = 14;
const trainOf = (g) => g.training || { focus: 'taktika', int: 'mid' };
const focusOf = (g) => TEAM_FOCUS[trainOf(g).focus] || TEAM_FOCUS.taktika;
const intOf = (g) => TRAIN_INT[trainOf(g).int] || TRAIN_INT.mid;
function trainPrep(g) { const F = focusOf(g); return { att: F.att || 1, def: F.def || 1, drain: F.drain || 1 }; }
function trainRecovery(g) { return intOf(g).rec * (focusOf(g).rec || 1); }
function trainInjK(g) { return intOf(g).inj * (focusOf(g).inj || 1); }
function trainCohK(g) { return focusOf(g).coh || 1; }
function ageGrowthF(age) { return age <= 15 ? 1.6 : age <= 17 ? 1.4 : age <= 19 ? 1.2 : age <= 21 ? 1 : age <= 23 ? 0.7 : age <= 26 ? 0.35 : age <= 29 ? 0.15 : 0.05; }
function bumpAttr(p, k, d, iso) {
  if (!p.ad) p.ad = {};
  const cur = p.ad[k] || 0;
  const nv = Math.min(AD_CAP, cur + d);
  if (nv - cur > 0.001) { p.ad[k] = Math.round(nv * 100) / 100; if (!p.up) p.up = {}; p.up[k] = iso; }
}
function trainPlayer(g, p, opts = {}) {
  const I = intOf(g); const F = focusOf(g);
  const iso = g.date;
  const ageF = ageGrowthF(p.age);
  const gap = Math.max(0, (p.pa || p.ovr) - p.ovr);
  const injF = p.injury > 0 ? 0.25 : 1;
  if (gap > 0) {
    const pts = 0.045 * ageF * clamp(gap / 10, 0.15, 1.6) * I.growth * (F.growth || 1) * injF * (opts.youth ? 1.15 : 1) * (opts.mentor ? 1.15 : 1) * (isSpec(g, 'mladez') && p.age <= 21 ? 1.25 : 1) * rand(0.6, 1.4);
    p.tp = Math.round(((p.tp || 0) + pts) * 1000) / 1000;
    if (p.tp >= 1 && p.age <= 13 && p.ovr >= kidCap(p)) p.tp = 1;
    else if (p.tp >= 1) {
      p.tp -= 1;
      p.ovr = Math.min(p.pa || 99, p.ovr + 1);
      p.value = calcValue(p.ovr, p.age);
      if (!p.up) p.up = {};
      p.up.ca = iso;
    }
  }
  const step = 0.28 * Math.max(0.25, ageF) * I.growth * (F.growth || 1) * injF;
  (IND_FOCUS[p.tf] || IND_FOCUS['']).attrs.forEach((k) => bumpAttr(p, k, step * rand(0.6, 1.3), iso));
  const PL = opts.plan ? YPLANS[opts.plan] : null;
  ((PL && PL.attrs) || F.attrs || []).forEach((k) => { if (rnd() < (PL ? 0.65 : 0.5)) bumpAttr(p, k, step * (PL ? 0.45 : 0.35), iso); });
  if (PL && PL.morale) p.morale = clamp(p.morale + PL.morale, 5, 100);
  if (PL && PL.vs && rnd() < 0.35) p.vs = clamp(vsOf(p) + 1, 6, 96);
  if (opts.mentor) ['dec', 'ant', 'wor', 'lea'].forEach((k) => bumpAttr(p, k, step * 0.45, iso));
}
function trainingWeek(g) {
  if (!g.training) g.training = { focus: 'taktika', int: 'mid' };
  const I = intOf(g); const regen = trainOf(g).focus === 'regenerace';
  [g.clubId, g.reserveId].filter((id) => id && g.players[id]).forEach((cid) => g.players[cid].forEach((p) => {
    trainPlayer(g, p);
    if (cid === g.clubId && I.tired && !regen) p.fitness = clamp(Math.round(p.fitness - I.tired * rand(0.5, 1.2)), 40, 100);
  }));
  if (g.academy) {
    const first = g.players[g.clubId] || [];
    YCATS.forEach((c) => (g.academy.sq[c] || []).forEach((p) => {
      const m = p.mentor && first.some((x) => x.id === p.mentor);
      if (p.mentor && !m) delete p.mentor;
      trainPlayer(g, p, { youth: true, mentor: m, plan: (g.academy.plan || {})[c] });
    }));
  }
  retrainWeek(g);
  g.training.week = g.date;
}
function setTeamTraining(g, patch) {
  g.training = { ...trainOf(g), ...patch };
  const t = trainOf(g);
  return { ok: `Trénink na tento týden: ${focusOf(g).label}, intenzita ${intOf(g).label.toLowerCase()}.${t.focus === 'regenerace' ? '' : ''}` };
}

/* ---- Akademie ---- */
const YCATS = ['U21', 'U19', 'U18', 'U17', 'U16', 'U15', 'U14', 'U13', 'U11', 'U9'];
const KID_CATS = ['U13', 'U11', 'U9'];
const isKidCat = (c) => c === 'U13' || c === 'U11' || c === 'U9';
const KPOS = ['BR', 'OBR', 'OBR', 'OBR', 'OBR', 'ZÁL', 'ZÁL', 'ZÁL', 'ZÁL', 'ÚTO', 'ÚTO', 'ÚTO'];
// děti: jaký podíl potenciálu mají v daném věku (ve 14 letech zhruba 40 %)
const kidProg = (age) => clamp(0.2 + (age - 7) * 0.03, 0.18, 0.4);
const kidCap = (p) => Math.round((p.pa || p.ovr) * kidProg((p.age || 10) + 1)) + 1;
// YAGE = nejvyšší věk v kategorii (U21: hráči 19–21 let, přechodový stupeň mezi akademií a A/B-týmem)
const YAGE = { U9: 9, U11: 11, U13: 13, U14: 14, U15: 15, U16: 16, U17: 17, U18: 18, U19: 19, U21: 21 };
const YNEXT = { U9: 'U11', U11: 'U13', U13: 'U14', U14: 'U15', U15: 'U16', U16: 'U17', U17: 'U18', U18: 'U19', U19: 'U21', U21: null };
const YPOS = ['BR', 'BR', 'OBR', 'OBR', 'OBR', 'OBR', 'OBR', 'ZÁL', 'ZÁL', 'ZÁL', 'ZÁL', 'ZÁL', 'ÚTO', 'ÚTO', 'ÚTO'];
const ycatOfAge = (age) => (age <= 9 ? 'U9' : age <= 11 ? 'U11' : age <= 13 ? 'U13' : age <= 14 ? 'U14' : age >= 20 ? 'U21' : `U${age}`);
const yAgeLabel = (c) => (c === 'U21' ? '19–21 let' : c === 'U9' ? '6–9 let' : c === 'U11' ? '10–11 let' : c === 'U13' ? '12–13 let' : `${YAGE[c]} let`);
const YMAX = 26;
const ymaxOf = (c) => (c === 'U21' ? 36 : isKidCat(c) ? 24 : YMAX);
const ykeepOf = (c) => (c === 'U21' ? 30 : isKidCat(c) ? 22 : YMAX);
const yAgeFor = (c) => (c === 'U21' ? pick([19, 20, 20, 21, 21]) : c === 'U9' ? pick([7, 8, 8, 9, 9]) : c === 'U11' ? pick([10, 10, 11, 11]) : c === 'U13' ? pick([12, 12, 13, 13]) : YAGE[c]);
const academyWages = (g) => (g.academy ? YCATS.reduce((s, c) => s + (g.academy.sq[c] || []).reduce((t, p) => t + (p.wage || 0), 0), 0) : 0);
function academyQuality(g) { return clamp((clubStrength(g, g.clubId) - 45) / 35, 0, 1); }
function makeYouth(g, age, used, opts = {}) {
  const q = academyQuality(g);
  const wk = opts.wk !== undefined ? opts.wk : rnd() < (opts.wkChance ?? 0.03);
  const pos = opts.pos || pick(YPOS);
  const pa = wk ? randInt(90, 99) : clamp(Math.round(50 + q * 16 + gauss() * 9 + (isSpec(g, 'mladez') ? 3 : 0) + (opts.paBoost || 0)), 38, 93);
  const prog = age <= 13 ? kidProg(age) : clamp(0.4 + (age - 14) * 0.1, 0.4, age >= 20 ? 0.96 : 0.92);
  const ovr = clamp(Math.round(pa * prog * (wk ? 1.08 : 1) + gauss() * 3), 18, pa);
  const p = makePlayer(pos, ovr, used, { age, ovr, ...natPick(clubNation(g.clubId), 0.92) });
  Object.assign(p, { pa, wage: 0, value: calcValue(ovr, age), yapps: 0, ygoals: 0, yrs: 0, yrn: 0, morale: randInt(60, 80), sh: 80 });
  if (wk) p.wk = true;
  // děti mají CA i pod hranicí dospělých hráčů (makePlayer drží minimum 20)
  if (age <= 13) { p.ovr = clamp(Math.round(pa * prog * (wk ? 1.08 : 1) + gauss() * 2), 6, pa); p.value = calcValue(p.ovr, age); }
  p.j = { s: g.season || 1, ca: p.ovr };
  return p;
}
function youthTeams(g) {
  const lg = userLeague(g);
  let ids = shuffle(((g.leagues[lg] && g.leagues[lg].clubs) || []).filter((id) => id !== g.clubId && !RESERVE_PARENT[id])).slice(0, 11);
  if (ids.length < 11) {
    const more = Object.keys(g.clubs).filter((id) => id !== g.clubId && !ids.includes(id) && !RESERVE_PARENT[id] && clubNation(id) === userNation(g));
    ids = [...ids, ...shuffle(more).slice(0, 11 - ids.length)];
  }
  return [g.clubId, ...ids];
}
function youthPool(id) {
  const np = natPick(clubNation(id), 0.9);
  const used = new Set();
  return [0, 1, 2, 3].map(() => uniqueName(used, np.first, np.last));
}
const yProg = (c) => (c === 'U21' ? 0.97 : isKidCat(c) ? kidProg(YAGE[c] - 0.5) : clamp(0.4 + (YAGE[c] - 14) * 0.1, 0.4, 0.92));
function setupYouthLeague(g, c, ids) {
  const strOf = (id) => (g.clubs[id] && g.clubs[id].str) || 55;
  const rr = roundRobin(ids);
  g.academy.lg[c] = {
    teams: ids.map((id) => ({ id, s: id === g.clubId ? null : Math.round((50 + clamp((strOf(id) - 45) / 35, 0, 1) * 16) * yProg(c) + 3 + gauss() * 3) })),
    fx: (isKidCat(c) ? rr.slice(0, rr.length / 2) : rr).map((round) => round.map(([h, a]) => ({ h, a, hg: null, ag: null }))),
    r: 0,
    pool: Object.fromEntries(ids.filter((id) => id !== g.clubId).map((id) => [id, youthPool(id)])),
    sc: {},
  };
}
function setupYouthLeagues(g) {
  const ids = youthTeams(g);
  YCATS.forEach((c) => setupYouthLeague(g, c, ids));
}
function youthScorers(g, c, n = 10) {
  const L = g.academy && g.academy.lg[c];
  if (!L || !L.sc) return [];
  return Object.values(L.sc).map((x) => {
    const loc = x.id ? findUserPlayer(g, x.id) : null;
    return { ...x, n: loc ? loc.p.name : x.n };
  }).sort((a, b) => b.g - a.g || a.n.localeCompare(b.n, 'cs')).slice(0, n);
}
function u21Guests(g) {
  const A = g.academy;
  if (!A || !A.guests) return [];
  return A.guests.map((id) => { const l = findUserPlayer(g, id); return l && (l.where === 'A' || l.where === 'B') && !(l.p.injury > 0) ? l.p : null; }).filter(Boolean);
}
function nextYouthRound(g, c) {
  const L = g.academy && g.academy.lg[c];
  if (!L || L.r >= L.fx.length) return null;
  const R = Math.max(1, roundsOf(g));
  const k = Math.max(g.round + 1, Math.ceil(((L.r + 1) * R) / L.fx.length));
  return { round: k, date: k <= R ? roundDateISO(g, k) : null };
}
function toggleU21Guest(g, pid) {
  const loc = findUserPlayer(g, pid);
  if (!loc || (loc.where !== 'A' && loc.where !== 'B')) return { error: 'Do zápasu U21 lze poslat jen hráče A-týmu nebo B-týmu.' };
  const A = g.academy;
  if (!A) return { error: 'Akademie není k dispozici.' };
  if (!A.guests) A.guests = [];
  const p = loc.p;
  if (A.guests.includes(pid)) { A.guests = A.guests.filter((x) => x !== pid); return { ok: `${p.name} už nenastoupí za U21.` }; }
  if (p.injury > 0) return { error: `${p.name} je zraněný – za U21 může nastoupit až po uzdravení.` };
  if (A.guests.length >= 5) return { error: 'Do jednoho zápasu U21 lze poslat nejvýš 5 hráčů z A/B-týmu.' };
  A.guests.push(pid);
  const nx = nextYouthRound(g, 'U21');
  return { ok: `${p.name} nastoupí v příštím zápase U21${nx && nx.date ? ` (${fmtDateCz(nx.date)})` : ''} a nabere zápasovou kondici.` };
}
function initAcademy(g) {
  const used = allNames(g);
  const A = { sq: {}, lg: {}, intake: g.season, plan: {} };
  g.academy = A;
  YCATS.forEach((c) => { A.sq[c] = (c === 'U21' ? [...YPOS, 'OBR', 'ZÁL', 'ÚTO'] : isKidCat(c) ? KPOS : YPOS).map((pos) => makeYouth(g, yAgeFor(c), used, { pos, wkChance: 0.006 })); });
  A.guests = [];
  setupYouthLeagues(g);
  setupYouthTours(g, g.round || 0);
  const wks = YCATS.flatMap((c) => A.sq[c].filter((p) => p.wk).map((p) => `${p.name} (${c}, ${POS_LABEL[p.pos].toLowerCase()})`));
  addMsg(g, 'kadr', 'Akademie mládeže U9–U21', `Šéf akademie posílá přehled dětských kategorií (mladší přípravka U9, starší přípravka U11, mladší žáci U13), mládežnických kategorií U14 až U19 a přechodového týmu U21 (hráči 19–21 let). Každá kategorie hraje vlastní ligu souběžně s A-týmem, děti navíc během sezóny jezdí na turnaje. Jednou za sezónu (v létě až do konce října) můžeš uspořádat nábor dětí.\n\nV záložce Mládež můžeš talentům nastavit individuální trénink, přidělit jim mentora z A-týmu a posouvat je do vyšších kategorií až do B-týmu nebo A-týmu. Hráče A-týmu bez zápasové praxe nebo po zranění můžeš poslat odehrát zápas za U21.${wks.length ? `\n\nZvláštní pozornost si zaslouží zázračné dítě: ${wks.join(', ')}.` : ''}`);
}
function youthLineup(g, c) {
  const guests = c === 'U21' ? u21Guests(g) : [];
  const own = [...((g.academy && g.academy.sq[c]) || [])].filter((p) => !(p.injury > 0)).sort((a, b) => b.ovr - a.ovr);
  return [...guests, ...own].slice(0, 11);
}
function youthTeamStr(g, c) {
  const top = youthLineup(g, c).map((p) => p.ovr);
  while (top.length < 11) top.push(16);
  return top.reduce((s, v) => s + v, 0) / 11;
}
function youthTable(g, c) {
  const L = g.academy && g.academy.lg[c];
  if (!L) return [];
  const rows = {};
  L.teams.forEach((t) => { rows[t.id] = { id: t.id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: [] }; });
  L.fx.forEach((round) => round.forEach((f) => {
    if (f.hg === null || !rows[f.h] || !rows[f.a]) return;
    const H = rows[f.h]; const A2 = rows[f.a];
    H.p += 1; A2.p += 1; H.gf += f.hg; H.ga += f.ag; A2.gf += f.ag; A2.ga += f.hg;
    if (f.hg > f.ag) { H.w += 1; H.pts += 3; A2.l += 1; H.form.push('V'); A2.form.push('P'); } else if (f.hg < f.ag) { A2.w += 1; A2.pts += 3; H.l += 1; H.form.push('P'); A2.form.push('V'); } else { H.d += 1; A2.d += 1; H.pts += 1; A2.pts += 1; H.form.push('R'); A2.form.push('R'); }
  }));
  return Object.values(rows).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf).map((r, i) => ({ ...r, form: r.form.slice(-5), pos: i + 1 }));
}
function youthMatchStats(g, c, gf, ga) {
  const sq = youthLineup(g, c);
  if (!sq.length) return [];
  const L = g.academy.lg[c];
  const guestIds = new Set(c === 'U21' ? u21Guests(g).map((p) => p.id) : []);
  const avg = sq.reduce((s, p) => s + p.ovr, 0) / sq.length;
  const scored = {}; const gl = [];
  for (let i = 0; i < gf; i++) {
    const s = weightedPick(sq, (p) => ({ 'ÚTO': 5, 'ZÁL': 2.4, OBR: 0.6, BR: 0.02 }[p.pos] || 1) * Math.pow(1.04, p.ovr - avg));
    if (!s) continue;
    scored[s.id] = (scored[s.id] || 0) + 1;
    gl.push(s.name);
    if (L && L.sc) { const k = `p:${s.id}`; L.sc[k] = { id: s.id, n: s.name, t: g.clubId, g: ((L.sc[k] && L.sc[k].g) || 0) + 1 }; }
    if (!guestIds.has(s.id)) s.ygoals = (s.ygoals || 0) + 1;
  }
  rtYouthMatch(g, sq);
  const res = gf > ga ? 0.35 : gf < ga ? -0.35 : 0;
  const report = [];
  sq.forEach((p) => {
    if (guestIds.has(p.id)) {
      const sh0 = Math.round(p.sh ?? 70);
      p.sh = clamp(sh0 + randInt(14, 22), 0, 100);
      p.fitness = clamp(Math.round(p.fitness - randInt(6, 12)), 50, 100);
      p.gapps = (p.gapps || 0) + 1;
      if (scored[p.id]) p.ggoals = (p.ggoals || 0) + scored[p.id];
      report.push(`${p.name}: zápasová kondice ${sh0} % → ${Math.round(p.sh)} %${scored[p.id] ? `, ${scored[p.id]} ${scored[p.id] === 1 ? 'gól' : 'góly'}` : ''}`);
      return;
    }
    p.yapps = (p.yapps || 0) + 1;
    const r = clamp(6.5 + res + (scored[p.id] || 0) * 0.85 + (p.ovr - avg) / 25 + (p.pos === 'BR' || p.pos === 'OBR' ? (ga === 0 ? 0.4 : ga >= 3 ? -0.4 : 0) : 0) + gauss() * 0.35, 4.5, 9.8);
    p.yrs = Math.round(((p.yrs || 0) + r) * 100) / 100; p.yrn = (p.yrn || 0) + 1;
    p.morale = clamp(Math.round(p.morale + res * 6), 20, 100);
  });
  report.goals = gl;
  return report;
}
function aiYouthGoals(L, id, n) {
  const out = [];
  if (!n || id === undefined) return out;
  if (!L.pool[id]) L.pool[id] = youthPool(id);
  for (let i = 0; i < n; i++) {
    const x = rnd(); const idx = x < 0.36 ? 0 : x < 0.62 ? 1 : x < 0.82 ? 2 : 3;
    const k = `${id}:${idx}`;
    L.sc[k] = { n: L.pool[id][idx], t: id, g: ((L.sc[k] && L.sc[k].g) || 0) + 1 };
    out.push(L.pool[id][idx]);
  }
  return out;
}
function playYouthRound(g, c, ri) {
  const L = g.academy.lg[c];
  const round = L.fx[ri];
  if (!round) return;
  if (!L.pool) L.pool = {};
  if (!L.sc) L.sc = {};
  const sOf = (id) => (id === g.clubId ? youthTeamStr(g, c) : ((L.teams.find((t) => t.id === id) || {}).s || 40));
  let report = null;
  round.forEach((f) => {
    const d = (sOf(f.h) + 1.5 - sOf(f.a)) / 8;
    f.hg = Math.min(9, poisson(clamp(1.45 * Math.exp(d * 0.45), 0.2, 5)));
    f.ag = Math.min(9, poisson(clamp(1.45 * Math.exp(-d * 0.45), 0.2, 5)));
    const gh = f.h === g.clubId ? (report = youthMatchStats(g, c, f.hg, f.ag)).goals : aiYouthGoals(L, f.h, f.hg);
    const ga2 = f.a === g.clubId ? (report = youthMatchStats(g, c, f.ag, f.hg)).goals : aiYouthGoals(L, f.a, f.ag);
    if (f.h === g.clubId || f.a === g.clubId) f.ev = mkYouthEv(gh || [], ga2 || [], YLEN[c] || 70);
  });
  if (c === 'U21' && g.academy.guests && g.academy.guests.length) {
    const f = round.find((x) => x.h === g.clubId || x.a === g.clubId);
    if (report && report.length && f) {
      const opp = CLUB_BY_ID[f.h === g.clubId ? f.a : f.h];
      addMsg(g, 'kadr', 'Zápas U21: hráči A-týmu nabrali kondici', `Tým U21 hrál s ${opp ? opp.nick || opp.name : 'soupeřem'} ${f.h === g.clubId ? `${f.hg}:${f.ag}` : `${f.ag}:${f.hg}`}.\n\n${report.join('\n')}\n\nHráči jsou zpět k dispozici A-týmu.`);
    }
    g.academy.guests = [];
  }
  L.teams.forEach((t) => { if (t.s !== null && rnd() < 0.09) t.s += 1; });
}
function academyRounds(g) {
  if (!g.academy) return;
  const R = roundsOf(g);
  YCATS.forEach((c) => {
    const L = g.academy.lg[c];
    if (!L) return;
    const target = Math.min(L.fx.length, Math.floor((g.round * L.fx.length) / Math.max(1, R)));
    while (L.r < target) { playYouthRound(g, c, L.r); L.r += 1; }
  });
}
function seniorize(p) {
  p.wage = Math.max(400, Math.round((calcWage(p.ovr) * 0.45) / 100) * 100);
  Object.assign(p, { bench: 0, fitness: 100, sh: p.sh ?? 70, injury: p.injury || 0, suspended: 0 });
  delete p.mentor;
  return p;
}
function signYouth(g, p, from, target) {
  if (target === 'B' && !(g.reserveId && g.players[g.reserveId])) return { error: 'Klub nemá B-tým.' };
  if (target === 'B' && g.players[g.reserveId].length >= MAX_SQUAD) return { error: `B-tým je plný (maximálně ${MAX_SQUAD} hráčů).` };
  if (target === 'A' && g.players[g.clubId].length >= MAX_SQUAD) return { error: `A-tým je plný (maximálně ${MAX_SQUAD} hráčů).` };
  g.academy.sq[from] = g.academy.sq[from].filter((x) => x.id !== p.id);
  if (!p.wage) seniorize(p); else delete p.mentor;
  p.morale = clamp(p.morale + 8, 5, 100);
  (target === 'A' ? g.players[g.clubId] : g.players[g.reserveId]).push(p);
  youthDecMark(g, p, target);
  return { ok: `${p.name} (${p.age} let) podepsal profesionální smlouvu a míří do ${target === 'A' ? 'A-týmu' : 'B-týmu'}.` };
}
function youthDecMark(g, p, how) {
  if (!p.ydec) return;
  const m = g.inbox.find((x) => x.id === p.ydec);
  if (m && m.youthDec) { m.youthDec.done[p.id] = how; if (m.youthDec.ids.every((id) => m.youthDec.done[id])) m.youthDec.status = 'done'; }
  delete p.ydec;
}
function releaseYouth(g, p, from) {
  g.academy.sq[from] = g.academy.sq[from].filter((x) => x.id !== p.id);
  youthDecMark(g, p, 'release');
}
function youthDecide(g, mid, pid, action) {
  const m = g.inbox.find((x) => x.id === mid);
  if (!m || !m.youthDec || m.youthDec.status !== 'pending') return { error: 'O těchto smlouvách už je rozhodnuto.' };
  const D = m.youthDec;
  const ids = pid === 'all' ? D.ids.filter((id) => !D.done[id]) : [pid];
  const names = [];
  for (const id of ids) {
    const loc = findUserPlayer(g, id);
    if (!loc || !YAGE[loc.where]) { D.done[id] = D.done[id] || 'gone'; continue; }
    if (action === 'release') { releaseYouth(g, loc.p, loc.where); names.push(loc.p.name); continue; }
    const r = signYouth(g, loc.p, loc.where, action);
    if (r.error) return r;
    names.push(loc.p.name);
  }
  if (D.ids.every((id) => D.done[id])) D.status = 'done';
  if (!names.length) return {};
  if (action === 'release') return { ok: `${names.join(', ')} ${names.length === 1 ? 'opouští' : 'opouštějí'} klub.` };
  return { ok: `${names.join(', ')} ${names.length === 1 ? 'podepsal' : 'podepsali'} profesionální smlouvu (${action === 'A' ? 'A-tým' : 'B-tým'}).` };
}
function youthDecisionTick(g) {
  const m = g.inbox.find((x) => x.youthDec && x.youthDec.status === 'pending');
  if (!m || !g.date || g.date < m.youthDec.due) return;
  const left = m.youthDec.ids.filter((id) => !m.youthDec.done[id]).map((id) => findUserPlayer(g, id)).filter((l) => l && YAGE[l.where]);
  left.forEach((l) => releaseYouth(g, l.p, l.where));
  m.youthDec.status = 'done';
  if (left.length) addMsg(g, 'kadr', 'Mládežnické smlouvy vypršely', `Do ${fmtDateCz(m.youthDec.due)} jsi nerozhodl o budoucnosti těchto hráčů U21, a tak klub opustili: ${left.map((l) => l.p.name).join(', ')}.`);
}
function academySeason(g) {
  if (!g.academy) { initAcademy(g); return; }
  const A = g.academy;
  ensureU21(g);
  ensureKids(g);
  if (A.recruit && A.recruit.pool && A.recruit.pool.length) { addMsg(g, 'kadr', 'Děti z náboru odešly jinam', `O ${A.recruit.pool.length} ${plural(A.recruit.pool.length, 'dítěti', 'dětech', 'dětech')} z loňského náboru jsi nerozhodl, a tak začaly hrát za jiné kluby.`); A.recruit.pool = []; }
  const used = allNames(g);
  // nevyřízená rozhodnutí z minulé sezóny vyprší
  g.inbox.forEach((m) => { if (m.youthDec && m.youthDec.status === 'pending') m.youthDec.status = 'done'; });
  const lines = YCATS.map((c) => { const r = youthTable(g, c).find((x) => x.id === g.clubId); return r && r.p ? `${c}: ${r.pos}. místo, ${r.pts} b., skóre ${r.gf}:${r.ga}` : null; }).filter(Boolean);
  const tops = YCATS.map((c) => { const t = youthScorers(g, c, 1)[0]; return t ? `${c}: ${t.n} (${CLUB_BY_ID[t.t] ? CLUB_BY_ID[t.t].nick : ''}) ${t.g} g.` : null; }).filter(Boolean);
  const all = [];
  YCATS.forEach((c) => { (A.sq[c] || []).forEach((p) => all.push([c, p])); A.sq[c] = []; });
  const grads = [];
  all.forEach(([c, p]) => {
    delete p.ydec;
    p.age += 1;
    const gap = Math.max(0, (p.pa || p.ovr) - p.ovr);
    const dev = gap > 0 ? Math.min(gap, Math.round(rand(0.6, 2.6) * ageGrowthF(p.age) * clamp(gap / 15, 0.3, 1.2))) : 0;
    p.ovr += dev;
    if (p.age <= 13) p.ovr = Math.min(p.ovr, Math.max(p.ovr - dev, Math.round((p.pa || p.ovr) * kidProg(p.age)) + 1));
    p.value = calcValue(p.ovr, p.age);
    Object.assign(p, { yapps: 0, ygoals: 0, yrs: 0, yrn: 0, fitness: 100 });
    if (p.age > YAGE.U21) { grads.push(p); return; }
    const ci = Math.min(YCATS.indexOf(c), YCATS.indexOf(ycatOfAge(p.age)));
    A.sq[YCATS[ci]].push(p);
  });
  const cut = [];
  YCATS.forEach((c) => {
    if (A.sq[c].length <= ykeepOf(c)) return;
    const keep = [...A.sq[c]].sort((a, b) => (b.wk ? 1 : 0) - (a.wk ? 1 : 0) || (b.pa - a.pa) || (b.ovr - a.ovr));
    keep.slice(ykeepOf(c)).forEach((p) => cut.push(`${p.name} (${c})`));
    A.sq[c] = keep.slice(0, ykeepOf(c));
  });
  // absolventi starší 21 let: nejlepší rovnou do B/A-týmu, o ostatních rozhoduje trenér
  const moved = [];
  const B = g.reserveId && g.players[g.reserveId];
  const ref = [...(B || g.players[g.clubId])].map((x) => x.ovr).sort((a, b) => b - a);
  const bar = (ref[Math.min(ref.length - 1, 15)] || 40) - 2;
  const pend = [];
  [...grads].sort((a, b) => (b.ovr + (b.pa - b.ovr) * 0.5) - (a.ovr + (a.pa - a.ovr) * 0.5)).forEach((p) => {
    const good = p.wk || p.ovr >= bar;
    if (good && moved.length < 3 && B && B.length < MAX_SQUAD - 4) { B.push(p.wage ? p : seniorize(p)); delete p.mentor; moved.push(`${p.name} (CA ${p.ovr}) → B-tým`); return; }
    if (good && moved.length < 3 && !B && g.players[g.clubId].length < MAX_SQUAD) { g.players[g.clubId].push(p.wage ? p : seniorize(p)); delete p.mentor; moved.push(`${p.name} (CA ${p.ovr}) → A-tým`); return; }
    pend.push(p);
  });
  const n = Math.max(4, randInt(12, 15) - A.sq.U14.length);
  const fresh = [];
  for (let i = 0; i < n; i++) fresh.push(makeYouth(g, 14, used, { pos: i < 2 ? 'BR' : YPOS[2 + ((i - 2) % 13)], wkChance: 0.015 }));
  A.sq.U14.push(...fresh);
  const kn = randInt(4, 6);
  for (let i = 0; i < kn; i++) A.sq.U9.push(makeYouth(g, 7, used, { pos: KPOS[(i * 5) % KPOS.length], wkChance: 0.006 }));
  A.guests = [];
  A.intake = g.season;
  setupYouthLeagues(g);
  setupYouthTours(g);
  const wks = fresh.filter((p) => p.wk);
  const best = [...fresh].sort((a, b) => b.pa - a.pa).slice(0, 3);
  addMsg(g, 'kadr', wks.length ? `Zázračné dítě v akademii: ${wks[0].name}!` : 'Nový ročník akademie U14', `Do kategorie U14 nastoupilo ${n} nových čtrnáctiletých hráčů. Ročník U19 se posunul do týmu U21, mladší žáci z U13 do U14 a do mladší přípravky přišlo ${kn} sedmiletých dětí.${wks.length ? `\n\n${wks.map((p) => `${p.name} (${POS_LABEL[p.pos].toLowerCase()})`).join(', ')} je podle trenérů mimořádný talent – zázračné dítě s potenciálem na hráče světové úrovně.` : ''}\n\nNejvětší příslib: ${best.map((p) => `${p.name} (${p.pos})`).join(', ')}.${lines.length ? `\n\nMládežnické ligy v minulé sezóně:\n${lines.join('\n')}` : ''}${tops.length ? `\n\nNejlepší střelci soutěží:\n${tops.join('\n')}` : ''}${moved.length ? `\n\nAbsolventi U21 s profesionální smlouvou:\n${moved.join('\n')}` : ''}${cut.length ? `\n\nKvůli kapacitě kategorií akademii opouštějí: ${cut.join(', ')}.` : ''}`);
  if (pend.length) {
    A.sq.U21.push(...pend);
    const due = addDays(g.date || seasonStartISO(g), 21);
    addMsg(g, 'kadr', `Končí mládežnické smlouvy (${pend.length})`, `${pend.length === 1 ? 'Jeden hráč U21 překročil' : `${pend.length} hráčů U21 překročilo`} věk 21 let a končí ${pend.length === 1 ? 'mu' : 'jim'} mládežnická smlouva. Rozhodni, kdo dostane profesionální smlouvu v B-týmu nebo A-týmu a kdo klub opustí.\n\nDo ${fmtDateCz(due)} zůstávají v týmu U21. Hráči, o kterých do té doby nerozhodneš, z klubu odejdou.`, { imp: true, youthDec: { ids: pend.map((p) => p.id), names: Object.fromEntries(pend.map((p) => [p.id, p.name])), status: 'pending', due, done: {} } });
    const mid = g.inbox[0].id;
    pend.forEach((p) => { p.ydec = mid; });
  }
}
function findUserPlayer(g, pid) {
  if (!g) return null;
  const a = (g.players[g.clubId] || []).find((x) => x.id === pid);
  if (a) return { p: a, where: 'A' };
  const b = g.reserveId && (g.players[g.reserveId] || []).find((x) => x.id === pid);
  if (b) return { p: b, where: 'B' };
  if (g.academy) for (const c of YCATS) { const y = (g.academy.sq[c] || []).find((x) => x.id === pid); if (y) return { p: y, where: c }; }
  return null;
}
function promoteYouth(g, pid, dest) {
  const loc = findUserPlayer(g, pid);
  if (!loc || !YAGE[loc.where]) return { error: 'Hráč není v akademii.' };
  const A = g.academy; const p = loc.p; const c = loc.where;
  const target = dest || YNEXT[c] || (g.reserveId && g.players[g.reserveId] ? 'B' : 'A');
  if (YAGE[target]) {
    if (target === c) return {};
    if (p.age > YAGE[target]) return { error: `Za ${target} mohou hrát jen hráči do ${YAGE[target]} let.` };
    if (A.sq[target].length >= ymaxOf(target)) return { error: `Kategorie ${target} je plná (maximálně ${ymaxOf(target)} hráčů).` };
    A.sq[c] = A.sq[c].filter((x) => x.id !== pid);
    A.sq[target].push(p);
    const up = YCATS.indexOf(target) < YCATS.indexOf(c);
    if (up) p.morale = clamp(p.morale + 5, 5, 100);
    return { ok: up ? `${p.name} se posunul z ${c} do kategorie ${target}.` : `${p.name} přeřazen z ${c} do kategorie ${target}.` };
  }
  return signYouth(g, p, c, target);
}
function demoteToYouth(g, pid, cat) {
  const loc = findUserPlayer(g, pid);
  if (!loc || YAGE[loc.where]) return { error: 'Hráč nenalezen.' };
  const p = loc.p;
  if (p.loan) return { error: 'Hráče na hostování nelze přeřadit do akademie.' };
  if (p.age > YAGE.U21) return { error: 'Do akademie (U21) lze přeřadit jen hráče do 21 let. Starší hráče pošli za U21 jen na jeden zápas.' };
  const c = YAGE[cat] ? cat : ycatOfAge(p.age);
  if (p.age > YAGE[c]) return { error: `Za ${c} mohou hrát jen hráči do ${YAGE[c]} let.` };
  if (g.academy.sq[c].length >= ymaxOf(c)) return { error: `Kategorie ${c} je plná (maximálně ${ymaxOf(c)} hráčů).` };
  if (loc.where === 'A') {
    const Aq = g.players[g.clubId];
    if (Aq.length <= MIN_SQUAD) return { error: `V A-týmu musí zůstat alespoň ${MIN_SQUAD} hráčů.` };
    if (p.pos === 'BR' && Aq.filter((x) => x.pos === 'BR').length <= 1) return { error: 'V A-týmu musí zůstat alespoň jeden brankář.' };
    g.players[g.clubId] = Aq.filter((x) => x.id !== pid);
    g.lineup = g.lineup.map((id) => (id === pid ? null : id));
    g.bench = g.bench.filter((id) => id !== pid);
    repairLineup(g);
  } else {
    g.players[g.reserveId] = g.players[g.reserveId].filter((x) => x.id !== pid);
    refillSquad(g, g.reserveId, 16);
  }
  g.academy.sq[c].push(p);
  delete p.listed;
  if (g.academy.guests) g.academy.guests = g.academy.guests.filter((x) => x !== pid);
  g.inbox.forEach((m) => { if (m.offer && m.offer.playerId === pid && m.offer.status === 'pending') m.offer.status = 'expired'; });
  return { ok: `${p.name} se vrací do akademie (${c}).` };
}
function movePlayerTo(g, pid, dest) {
  const loc = findUserPlayer(g, pid);
  if (!loc) return { error: 'Hráč nenalezen.' };
  if (loc.where === dest) return {};
  if (YAGE[loc.where]) return promoteYouth(g, pid, dest);
  if (YAGE[dest]) return demoteToYouth(g, pid, dest);
  if (loc.where === 'A' && dest === 'B') return moveToReserve(g, pid);
  if (loc.where === 'B' && dest === 'A') return moveToFirst(g, pid);
  return { error: 'Tento přesun není možný.' };
}
function setTrainFocus(g, pid, key) {
  const loc = findUserPlayer(g, pid);
  if (!loc) return { error: 'Hráč nenalezen.' };
  if (key) loc.p.tf = key; else delete loc.p.tf;
  return { ok: `${loc.p.name}: individuální trénink – ${IND_FOCUS[key || ''].label.toLowerCase()}.` };
}
function setMentor(g, pid, mid) {
  const loc = findUserPlayer(g, pid);
  if (!loc || !YAGE[loc.where]) return { error: 'Mentora lze přidělit jen hráči akademie.' };
  if (!mid) { delete loc.p.mentor; return { ok: `${loc.p.name} už nemá mentora.` }; }
  const m = g.players[g.clubId].find((x) => x.id === mid);
  if (!m) return { error: 'Mentor musí být hráčem A-týmu.' };
  const load = YCATS.reduce((s, c) => s + g.academy.sq[c].filter((x) => x.mentor === mid && x.id !== pid).length, 0);
  if (load >= 3) return { error: `${m.name} už vede tři svěřence.` };
  loc.p.mentor = mid;
  return { ok: `${loc.p.name} má nového mentora: ${m.name}.` };
}
function toggleListed(g, pid) {
  const p = g.players[g.clubId].find((x) => x.id === pid);
  if (!p) return { error: 'Na přestupovou listinu lze dát jen hráče A-týmu.' };
  p.listed = !p.listed;
  return { ok: p.listed ? `${p.name} je na přestupové listině – kluby o něj budou mít větší zájem.` : `${p.name} už není na prodej.` };
}
function editPlayer(g, pid, patch) {
  const loc = findUserPlayer(g, pid);
  if (!loc) return { error: 'Hráč nenalezen.' };
  const p = loc.p;
  if (patch.name) p.name = String(patch.name).trim().replace(/\s+/g, ' ').slice(0, 40) || p.name;
  if (patch.h) p.h = clamp(Math.round(+patch.h), 150, 210);
  if (patch.ft && FOOT_LABEL[patch.ft]) p.ft = patch.ft;
  return { ok: `Údaje hráče ${p.name} uloženy.` };
}
function ensureU21(g) {
  const A = g.academy;
  if (!A || (A.sq.U21 && A.lg.U21)) return;
  const used = allNames(g);
  if (!A.sq.U21) A.sq.U21 = [...YPOS, 'OBR', 'ZÁL', 'ÚTO'].map((pos) => makeYouth(g, pick([20, 20, 21, 21, 19]), used, { pos, wkChance: 0.004 }));
  if (!A.lg.U21) {
    const ref = A.lg.U19 || A.lg[YCATS.find((c) => A.lg[c])];
    setupYouthLeague(g, 'U21', ref ? ref.teams.map((t) => t.id) : youthTeams(g));
  }
  if (!A.guests) A.guests = [];
}

/* ---- Dětské kategorie (U9–U13), tréninkové plány kategorií, nábor dětí a dětské turnaje ---- */
const KID_LABEL = { U9: 'Mladší přípravka', U11: 'Starší přípravka', U13: 'Mladší žáci' };
const YLEN = { U9: 40, U11: 50, U13: 60, U14: 70, U15: 70, U16: 80, U17: 80, U18: 90, U19: 90, U21: 90 };
const YPLANS = {
  '': { label: 'Podle A-týmu', short: 'Jako A-tým', desc: 'Kategorie trénuje stejné zaměření jako A-tým.' },
  tech: { label: 'Technika s míčem', short: 'Technika', attrs: ['dri', 'fir', 'pas'], desc: 'Vedení míče, první dotek a přihrávka – základ pro každý věk.' },
  koord: { label: 'Koordinace a pohyb', short: 'Koordinace', attrs: ['pac', 'sta', 'str'], vs: 1, desc: 'Rychlost, obratnost a všestrannost. Děti zvládnou víc pozic.' },
  hra: { label: 'Hra a radost', short: 'Hra', attrs: ['dec', 'ant', 'wor'], morale: 2, desc: 'Malé formy a hra bez tlaku. Zvedá morálku a herní myšlení.' },
  zakon: { label: 'Zakončení a 1 na 1', short: 'Zakončení', attrs: ['fin', 'dri'], desc: 'Střelba, kličky a souboje jeden na jednoho.' },
  takt: { label: 'Herní myšlení', short: 'Myšlení', attrs: ['dec', 'pas', 'ant'], desc: 'Pohyb bez míče, orientace na hřišti a rozhodování.' },
};
function setYouthPlan(g, c, key) {
  if (!g.academy || !YAGE[c]) return { error: 'Kategorie nenalezena.' };
  if (!g.academy.plan) g.academy.plan = {};
  if (key && YPLANS[key]) g.academy.plan[c] = key; else delete g.academy.plan[c];
  return { ok: `${c}: tréninkový plán – ${(YPLANS[key] || YPLANS['']).label.toLowerCase()}.` };
}
function ensureKids(g) {
  const A = g.academy;
  if (!A) return;
  if (!A.plan) A.plan = {};
  const used = allNames(g);
  let added = false;
  KID_CATS.forEach((c) => {
    if (!A.sq[c]) { A.sq[c] = KPOS.map((pos) => makeYouth(g, yAgeFor(c), used, { pos, wkChance: 0.006 })); added = true; }
    if (!A.lg[c]) {
      const ref = A.lg.U14 || A.lg[YCATS.find((x) => A.lg[x])];
      setupYouthLeague(g, c, ref ? ref.teams.map((t) => t.id) : youthTeams(g));
    }
  });
  if (!A.tours && !g.seasonOver && g.fixtures && g.fixtures.length) setupYouthTours(g, g.round);
  if (added) addMsg(g, 'kadr', 'Dětské kategorie v akademii', `Akademie nově vede i dětské kategorie: mladší přípravku (U9), starší přípravku (U11) a mladší žáky (U13). Každá hraje vlastní ligu a během sezóny i dětské turnaje.\n\nV záložce Mládež můžeš kategoriím nastavit tréninkový plán a jednou za sezónu (v létě až do konce října) uspořádat nábor dětí.`);
}
/* Nábor dětí: jednou za sezónu, od začátku sezóny do konce října */
const RECRUIT_PRESETS = [[6, 8, 'Nejmenší (6–8 let)'], [9, 11, 'Přípravka (9–11)'], [12, 13, 'Mladší žáci (12–13)'], [14, 15, 'Starší žáci (14–15)'], [16, 17, 'Dorost (16–17)'], [6, 17, 'Všechny věky']];
function recruitInfo(g) {
  const A = g.academy;
  const Y = seasonYear(g);
  const until = `${Y}-10-31`;
  const iso = g.date || seasonStartISO(g);
  const ref = Math.max(3000, roundMoney(financeBase(g) * 1.5));
  const R = A && A.recruit;
  const done = !!(R && R.season === g.season);
  const pending = !!(R && R.pool && R.pool.length);
  let why = '';
  if (!A) why = 'Akademie není k dispozici.';
  else if (pending) why = 'Nejdřív rozhodni o dětech z letošního náboru.';
  else if (done) why = `Letošní nábor už proběhl. Další bude možný od léta ${Y + 1}.`;
  else if (g.seasonOver) why = 'Sezóna skončila – nábor bude možný na startu nové sezóny.';
  else if (iso > until) why = `Nábor dětí probíhá jen od začátku sezóny do ${fmtDateCz(until, true)}. Další bude v létě ${Y + 1}.`;
  return { open: !why, why, until, ref, min: roundMoney(ref * 0.25), max: roundMoney(ref * 6), done, pending };
}
const recruitPower = (budget, ref) => clamp(Math.log2(1 + budget / Math.max(1, ref)), 0.2, 2.8);
function recruitPreview(g, budget) {
  const R = recruitInfo(g); const b = recruitPower(budget, R.ref); const q = academyQuality(g);
  const n = clamp(Math.round(4 + 4 * b), 3, 14);
  const wk = 0.004 + 0.01 * b + q * 0.004;
  return { lo: Math.max(3, n - 1), hi: Math.min(14, n + 1), wk, talent: clamp(0.08 + b * 0.09 + q * 0.12, 0.05, 0.6) };
}
function runRecruit(g, lo, hi, budget) {
  const R = recruitInfo(g);
  if (!R.open) return { error: R.why };
  lo = clamp(Math.round(+lo || 6), 6, 17); hi = clamp(Math.round(+hi || lo), lo, 17);
  budget = clamp(roundMoney(+budget || R.ref), R.min, R.max);
  if (g.balance < budget) return { error: 'V klubové pokladně není dost peněz na nábor.' };
  const b = recruitPower(budget, R.ref); const q = academyQuality(g);
  const n = clamp(Math.round(4 + 4 * b + rand(-1, 1)), 3, 14);
  const used = allNames(g);
  const pool = [];
  for (let i = 0; i < n; i++) {
    const age = randInt(lo, hi);
    const kid = makeYouth(g, age, used, { pos: i === 0 && n >= 6 ? 'BR' : pick(YPOS), wkChance: 0.004 + 0.01 * b + q * 0.004, paBoost: (b - 1) * 4 + q * 2 + gauss() * 2 });
    kid.rec = g.season;
    pool.push(kid);
  }
  g.balance -= budget;
  g.academy.recruit = { season: g.season, date: g.date, lo, hi, budget, n, pool };
  const top = [...pool].sort((a, x) => x.pa - a.pa).slice(0, 3);
  const wks = pool.filter((p) => p.wk);
  addMsg(g, 'kadr', wks.length ? `Nábor dětí: objevili jsme zázračné dítě!` : `Nábor dětí: ${n} ${plural(n, 'zájemce', 'zájemci', 'zájemců')}`, `Na nábor (${lo}–${hi} let) jsme vynaložili ${fmtFull(budget)}. Trenéři akademie vybrali ${n} ${plural(n, 'dítě', 'děti', 'dětí')}, které by u nás chtěly hrát.\n\nNejvětší příslib: ${top.map((p) => `${p.name} (${p.age} let, ${POS_LABEL[p.pos].toLowerCase()})`).join(', ')}.${wks.length ? `\n\n${wks.map((p) => p.name).join(', ')} je podle trenérů mimořádný talent!` : ''}\n\nV záložce Mládež si děti prohlédni a rozhodni, koho přijmeš a do které kategorie ho zařadíš.`);
  return { ok: `Nábor proběhl: ${n} ${plural(n, 'zájemce', 'zájemci', 'zájemců')} čeká na tvé rozhodnutí.` };
}
function signRecruits(g, picks = {}) {
  const A = g.academy; const R = A && A.recruit;
  if (!R || !R.pool || !R.pool.length) return { error: 'Žádné děti z náboru nečekají na zařazení.' };
  const cnt = {};
  for (const p of R.pool) {
    const c = picks[p.id];
    if (!c) continue;
    if (!YAGE[c] || p.age > YAGE[c]) return { error: `${p.name} (${p.age} let) nemůže hrát za ${c}.` };
    cnt[c] = (cnt[c] || 0) + 1;
    if (A.sq[c].length + cnt[c] > ymaxOf(c)) return { error: `Kategorie ${c} by byla přeplněná (maximálně ${ymaxOf(c)} hráčů).` };
  }
  const signed = [];
  R.pool.forEach((p) => { const c = picks[p.id]; if (!c) return; p.j = { s: g.season, ca: p.ovr }; A.sq[c].push(p); signed.push(`${p.name} → ${c}`); });
  const left = R.pool.length - signed.length;
  R.pool = [];
  R.signed = signed.length;
  if (!signed.length) return { ok: 'Z letošního náboru jsi nikoho nepřijal.' };
  return { ok: `Do akademie ${signed.length === 1 ? 'nastoupilo' : 'nastoupilo'} ${signed.length} ${plural(signed.length, 'dítě', 'děti', 'dětí')}${left ? `, ${left} ${plural(left, 'odešlo', 'odešly', 'odešlo')} jinam` : ''}.` };
}
/* Dětské turnaje: skupiny po 4 týmech, semifinále, finále a zápas o 3. místo */
const YT_PLAN = [
  { f: 0.12, cat: 'U9', name: 'Letní turnaj mladší přípravky' },
  { f: 0.3, cat: 'U13', name: 'Podzimní pohár mladších žáků' },
  { f: 'w', cat: 'U11', name: 'Halový turnaj starší přípravky' },
  { f: 0.74, cat: 'U9', name: 'Jarní turnaj přípravek' },
  { f: 0.88, cat: 'U13', name: 'Velká cena mladších žáků' },
];
const YT_LEN = { U9: 20, U11: 24, U13: 30 };
function youthStrFor(g, id, c) {
  const st = (g.clubs[id] && g.clubs[id].str) || 45;
  return Math.round((50 + clamp((st - 45) / 35, 0, 1) * 16) * yProg(c) + 3 + gauss() * 3);
}
function setupYouthTours(g, minGap = 0) {
  const A = g.academy;
  if (!A || !g.fixtures || !g.fixtures.length) return;
  const R = roundsOf(g); const Y = seasonYear(g);
  const pool = youthTeams(g).filter((id) => id !== g.clubId);
  A.tours = YT_PLAN.map((P, i) => {
    const after = P.f === 'w' ? winterGap(g) : clamp(Math.round(R * P.f), 1, R - 1);
    const date = P.f === 'w' ? `${Y + 1}-01-17` : addDays(roundDateISO(g, after), 1);
    const opp = shuffle(pool).slice(0, 7);
    return { id: `${g.season}-${i}`, season: g.season, name: P.name, cat: P.cat, after, date, teams: shuffle([g.clubId, ...opp]), s: Object.fromEntries(opp.map((id) => [id, youthStrFor(g, id, P.cat)])), m: [], gt: null, done: false, place: null, win: null };
  }).filter((t) => t.after >= minGap);
}
function mkYouthEv(hn, an, len) {
  const ev = [];
  const put = (side, names) => names.forEach((n) => ev.push({ m: randInt(1, len), s: side, k: 'goal', n }));
  put('h', hn); put('a', an);
  ['h', 'a'].forEach((side) => { const k = randInt(1, 4); for (let i = 0; i < k; i++) ev.push({ m: randInt(1, len), s: side, k: pick(['chance', 'chance', 'save', 'post']), n: '' }); });
  return ev.sort((x, y) => x.m - y.m || (x.k === 'goal' ? 1 : -1));
}
function tourScorers(g, c, n) {
  const sq = youthLineup(g, c);
  const out = [];
  if (!sq.length) return out;
  const avg = sq.reduce((s, p) => s + p.ovr, 0) / sq.length;
  for (let i = 0; i < n; i++) {
    const s = weightedPick(sq, (p) => ({ 'ÚTO': 5, 'ZÁL': 2.4, OBR: 0.6, BR: 0.02 }[p.pos] || 1) * Math.pow(1.04, p.ovr - avg));
    if (!s) continue;
    s.ygoals = (s.ygoals || 0) + 1;
    out.push(s.name);
  }
  return out;
}
function playYouthTour(g, T) {
  const c = T.cat; const len = YT_LEN[c] || 30; const me = g.clubId;
  const pools = {};
  const oppNames = (id, n) => { if (!pools[id]) pools[id] = youthPool(id); return Array.from({ length: n }, () => pick(pools[id])); };
  const sOf = (id) => (id === me ? youthTeamStr(g, c) : T.s[id] || 22);
  const lineup = youthLineup(g, c);
  const play = (h, a, st, ko) => {
    const d = (sOf(h) - sOf(a)) / 7;
    const x = { st, h, a, hg: Math.min(9, poisson(clamp(1.25 * Math.exp(d * 0.45), 0.15, 5))), ag: Math.min(9, poisson(clamp(1.25 * Math.exp(-d * 0.45), 0.15, 5))) };
    if (ko && x.hg === x.ag) x.pen = rnd() < 0.5 + clamp(d * 0.05, -0.15, 0.15) ? 'h' : 'a';
    if (h === me || a === me) {
      const hn = h === me ? tourScorers(g, c, x.hg) : oppNames(h, x.hg);
      const an = a === me ? tourScorers(g, c, x.ag) : oppNames(a, x.ag);
      x.ev = mkYouthEv(hn, an, len);
      lineup.forEach((p) => { p.yapps = (p.yapps || 0) + 1; });
    }
    T.m.push(x);
    return x;
  };
  const winner = (x) => (x.hg > x.ag || (x.hg === x.ag && x.pen === 'h') ? x.h : x.a);
  const loser = (x) => (winner(x) === x.h ? x.a : x.h);
  const groups = { A: T.teams.slice(0, 4), B: T.teams.slice(4, 8) };
  T.m = [];
  T.gt = {};
  Object.entries(groups).forEach(([k, ids]) => {
    const rows = Object.fromEntries(ids.map((id) => [id, { id, p: 0, pts: 0, gf: 0, ga: 0 }]));
    [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]].forEach(([i, j]) => {
      const x = play(ids[i], ids[j], k, false);
      const H = rows[x.h]; const Aw = rows[x.a];
      H.p += 1; Aw.p += 1; H.gf += x.hg; H.ga += x.ag; Aw.gf += x.ag; Aw.ga += x.hg;
      if (x.hg > x.ag) H.pts += 3; else if (x.hg < x.ag) Aw.pts += 3; else { H.pts += 1; Aw.pts += 1; }
    });
    T.gt[k] = Object.values(rows).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || sOf(b.id) - sOf(a.id));
  });
  const sf1 = play(T.gt.A[0].id, T.gt.B[1].id, 'SF', true);
  const sf2 = play(T.gt.B[0].id, T.gt.A[1].id, 'SF', true);
  play(loser(sf1), loser(sf2), '3', true);
  const fin = play(winner(sf1), winner(sf2), 'F', true);
  T.win = winner(fin);
  const third = T.m.find((x) => x.st === '3');
  let place;
  if (fin.h === me || fin.a === me) place = T.win === me ? 1 : 2;
  else if (third.h === me || third.a === me) place = winner(third) === me ? 3 : 4;
  else {
    const gk = T.gt.A.some((r) => r.id === me) ? 'A' : 'B';
    const gi = T.gt[gk].findIndex((r) => r.id === me);
    place = gi === 2 ? 5 : 7;
  }
  T.place = place;
  T.done = true;
  const boost = place === 1 ? 6 : place <= 3 ? 3 : place <= 4 ? 1 : -1;
  (g.academy.sq[c] || []).forEach((p) => { p.morale = clamp(p.morale + boost, 5, 100); });
  const nick = (id) => (CLUB_BY_ID[id] ? CLUB_BY_ID[id].nick : id);
  const line = (x) => `${nick(x.h)} ${x.hg}:${x.ag}${x.pen ? ` (pen. ${nick(x.pen === 'h' ? x.h : x.a)})` : ''} ${nick(x.a)}`;
  const mine = T.m.filter((x) => x.h === me || x.a === me);
  const sc = {};
  mine.forEach((x) => x.ev.filter((e) => e.k === 'goal' && e.s === (x.h === me ? 'h' : 'a')).forEach((e) => { sc[e.n] = (sc[e.n] || 0) + 1; }));
  const scl = Object.entries(sc).sort((a, b) => b[1] - a[1]).map(([n, k]) => `${n} ${k}`).join(', ');
  addMsg(g, 'kadr', `${T.name} (${c}): ${place === 1 ? 'vítězství!' : `${place}. místo`}`, `${KID_LABEL[c] || c} odehrála turnaj ${T.name}.${place === 1 ? ' Naše děti turnaj vyhrály!' : ` Turnaj vyhrál tým ${CLUB_BY_ID[T.win] ? CLUB_BY_ID[T.win].name : ''}.`}\n\nNaše zápasy:\n${mine.map((x) => `${x.st === 'F' ? 'Finále' : x.st === '3' ? 'O 3. místo' : x.st === 'SF' ? 'Semifinále' : `Skupina ${x.st}`}: ${line(x)}`).join('\n')}${scl ? `\n\nNaši střelci: ${scl}.` : ''}\n\nZápasy si můžeš přehrát v záložce Mládež → ${c} → Turnaje.`);
  return g.inbox[0].id;
}
function youthTourTick(g, iso) {
  const A = g.academy;
  if (!A || !A.tours) return null;
  let id = null;
  A.tours.forEach((T) => { if (!T.done && T.season === g.season && T.date <= iso) id = playYouthTour(g, T); });
  return id;
}
function ensureV8(g) {
  if (!g.training) g.training = { focus: 'taktika', int: 'mid', week: null };
  if (!g.academy) initAcademy(g); else ensureU21(g);
  ensureV9(g);
  ensureV10(g);
  ensureV11(g);
}
/* Starší uložené hry: doplnění 6.–10. ligy (I. A třída až IV. třída) */
function ensureV9(g) {
  if (g.v9) return;
  g.v9 = true;
  if (!g.outPool) g.outPool = {};
  const known = new Set([...Object.keys(g.clubs), ...Object.values(g.outPool).flat()]);
  LEAGUE_DEFS.forEach((L) => {
    if (g.leagues[L.id]) return;
    const ids = (INITIAL_LEAGUES[L.id] || []).filter((id) => !known.has(id));
    g.leagues[L.id] = { clubs: shuffle(ids), res: [] };
    ids.forEach((id) => { g.clubs[id] = { lg: L.id, str: CLUB_BY_ID[id].base }; });
    if (!g.seasonOver) {
      const R = Math.min(g.round, pairingsFor(g, L.id).length);
      for (let r = 0; r < R; r++) simulateLeagueRound(g, L.id, r);
    }
  });
}

/* Česká data 3.–10. ligy podle databáze fotbalunas.cz (sezóna 2026/27). Uložené hry ze starších verzí se převedou:
   kluby, které v nových datech nejsou, zůstanou jen jako „historické“ záznamy (kvůli starým zprávám a přátelákům),
   soutěže bez týmu hráče se sestaví znovu podle nové databáze, ve vlastní soutěži hráče se chybějící kluby nahradí
   novými na stejném místě rozpisu, takže odehrané výsledky i zbytek rozpisu zůstanou zachované. */
const CZ_DATA_VER = 'fu-2026-27';
function czGhostName(id) {
  const s = String(id).replace(/-/g, ' ').replace(/(\D)(\d+)$/, '$1 $2').trim();
  return s ? s.replace(/(^|\s)\S/g, (m) => m.toUpperCase()) : String(id);
}
function registerGhosts(g) {
  Object.entries(g.ghosts || {}).forEach(([id, name]) => {
    if (!CLUB_BY_ID[id]) CLUB_BY_ID[id] = { id, name, nick: name, short: name.slice(0, 3).toUpperCase(), region: 'PHA', color: '#475569', color2: '#f8fafc', stadium: `hřiště ${name}`, base: 30, budget: 20000, ghost: true };
  });
}
function ensureV10(g) {
  registerGhosts(g);
  if (g.czData === CZ_DATA_VER) return;
  g.czData = CZ_DATA_VER;
  if (!g.outPool) g.outPool = {};
  const isCz3 = (lid) => { const L = LEAGUE_BY_ID[lid]; return L ? L.country === 'CZE' && L.tier >= 3 : /^L([3-9]|10)[A-Z]/.test(lid); };
  /* 1) neznámé kluby -> historické záznamy */
  const seen = new Set([...Object.keys(g.clubs), ...Object.keys(g.players || {}), ...Object.values(g.outPool).flat()]);
  Object.values(g.leagues).forEach((l) => (l.clubs || []).forEach((id) => seen.add(id)));
  g.ghosts = g.ghosts || {};
  seen.forEach((id) => { if (!CLUB_BY_ID[id] || CLUB_BY_ID[id].ghost) g.ghosts[id] = (CLUB_BY_ID[id] && CLUB_BY_ID[id].name) || czGhostName(id); });
  registerGhosts(g);
  const ghost = (id) => !!(CLUB_BY_ID[id] && CLUB_BY_ID[id].ghost);
  const mine = [g.clubId, g.reserveId].filter(Boolean);
  const myLgs = new Set(mine.map((id) => g.clubs[id] && g.clubs[id].lg).filter(Boolean));
  const used = new Set(mine);
  const R = (lid) => (g.seasonOver ? pairingsFor(g, lid).length : Math.min(g.round, pairingsFor(g, lid).length));
  /* 2) vlastní soutěž hráče: chybějící kluby nahradit novými na stejném místě */
  const subst = {};
  myLgs.forEach((lid) => {
    const L = LEAGUE_BY_ID[lid];
    if (!L || !isCz3(lid)) return;
    const cl = g.leagues[lid].clubs;
    cl.forEach((id) => used.add(id));
    const fresh = (INITIAL_LEAGUES[lid] || []).filter((id) => !cl.includes(id) && !mine.includes(id));
    g.leagues[lid].clubs = cl.map((id) => {
      if (!ghost(id) || mine.includes(id)) return id;
      const n = fresh.find((x) => !used.has(x));
      if (!n) return id;
      used.add(n); subst[id] = n; return n;
    });
  });
  /* hráčův klub ve skupině, která v nové struktuře neexistuje: přesun do odpovídající skupiny stejné úrovně a kraje */
  const moved = {};
  mine.forEach((id) => {
    const lid = g.clubs[id] && g.clubs[id].lg;
    if (!lid || LEAGUE_BY_ID[lid] || !isCz3(lid)) return;
    const tier = +lid.match(/^L(\d+)/)[1];
    const reg = CLUB_BY_ID[id].region;
    const cand = LEAGUE_DEFS.filter((L) => L.country === 'CZE' && L.tier === Math.min(10, tier));
    const dest = cand.find((L) => (INITIAL_LEAGUES[L.id] || []).includes(id)) || cand.find((L) => L.region === reg) || cand[0];
    if (dest) moved[id] = dest.id;
  });
  /* 3) ostatní české soutěže 3.–10. ligy znovu podle nové databáze */
  Object.keys(g.leagues).forEach((lid) => { if (!LEAGUE_BY_ID[lid] && isCz3(lid)) delete g.leagues[lid]; });
  const rebuilt = [];
  LEAGUE_DEFS.forEach((L) => {
    if (L.country !== 'CZE' || L.tier < 3 || (myLgs.has(L.id) && g.leagues[L.id])) return;
    let ids = (INITIAL_LEAGUES[L.id] || []).filter((id) => !used.has(id));
    const mv = mine.filter((id) => moved[id] === L.id);
    if (mv.length) ids = [...mv, ...ids.slice(0, Math.max(0, ids.length - mv.length))];
    ids.forEach((id) => used.add(id));
    g.leagues[L.id] = { clubs: shuffle(ids), res: [] };
    rebuilt.push(L.id);
  });
  /* 4) evidence klubů */
  const where = {};
  LEAGUE_DEFS.forEach((L) => { if (g.leagues[L.id]) g.leagues[L.id].clubs.forEach((id) => { where[id] = L.id; }); });
  Object.keys(g.clubs).forEach((id) => {
    const lid = g.clubs[id].lg;
    if (where[id]) g.clubs[id].lg = where[id];
    else if (ghost(id) || isCz3(lid)) delete g.clubs[id];
  });
  Object.entries(where).forEach(([id, lid]) => { if (!g.clubs[id]) g.clubs[id] = { lg: lid, str: CLUB_BY_ID[id].base }; });
  Object.keys(g.outPool).forEach((k) => { g.outPool[k] = g.outPool[k].filter((id) => !where[id] && !ghost(id)); });
  if (g.fixtures && Object.keys(subst).length) g.fixtures.forEach((round) => round.forEach((f) => { if (subst[f.home]) f.home = subst[f.home]; if (subst[f.away]) f.away = subst[f.away]; }));
  if (Object.keys(moved).length && g.clubs[g.clubId]) g.fixtures = leagueFixtures(g);
  /* soupisky nahrazených klubů zůstanou do konce sezóny (rozehraný zápas, nabídky na trhu); na konci sezóny je hra smaže sama */
  const names = allNames(g);
  Object.values(subst).forEach((id) => { if (isDetailed(g, g.clubs[id].lg)) materializeClub(g, id, names); });
  rebuilt.forEach((lid) => { if (isDetailed(g, lid)) g.leagues[lid].clubs.forEach((id) => materializeClub(g, id, names)); });
  rebuilt.forEach((lid) => { const n = R(lid); for (let r = 0; r < n; r++) simulateLeagueRound(g, lid, r); });
  if (Object.keys(moved).length && g.clubs[g.clubId] && g.fixtures) {
    const lid = userLeague(g); const n = R(lid);
    g.fixtures.forEach((round, r) => { if (r >= n) return; round.forEach((f, i) => { const x = resAt(g.leagues[lid].res[r], i); if (x) Object.assign(f, { played: true, hg: x[0], ag: x[1] }); }); });
  }
  if (g.seasonOver && g.pending) g.pending = computeMovements(g);
}

/* ==========================================================================
   EDITOR – úpravy hráčů (kariéra) a klubů (databáze platná pro všechny kariéry)
   ========================================================================== */
const HEX_RE = /^#[0-9a-f]{6}$/i;
const cleanText = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
function splitName(name) {
  const t = cleanText(name, 60);
  const i = t.indexOf(' ');
  return i < 0 ? [t, ''] : [t.slice(0, i), t.slice(i + 1)];
}
function cleanImageSrc(s, max) {
  const v = String(s || '').trim();
  if (!v) return null;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i.test(v)) return v.length <= max ? v : null;
  if (/^https?:\/\/[^\s"'<>]+$/i.test(v) && v.length <= 2000) return v;
  return null;
}

/* Vzhled hráče: portrét (SVG) i 3D postava používají stejné hodnoty */
const AV_STYLES = [['short', 'Krátké'], ['buzz', 'Na ježka'], ['quiff', 'Patka'], ['spiky', 'Střapaté'], ['long', 'Dlouhé'], ['bun', 'Drdol'], ['afro', 'Afro'], ['mohawk', 'Číro'], ['bald', 'Holá']];
const AV_STYLE_KEYS = AV_STYLES.map(([k]) => k);
const AV_STYLE_LEGACY = ['short', 'buzz', 'quiff', 'afro', 'long', 'mohawk', 'bald', 'spiky'];
const AV_BEARDS = [['none', 'Oholený'], ['stubble', 'Strniště'], ['full', 'Plnovous']];
function sanitizeLook(L) {
  if (!L) return null;
  const out = {};
  ['skin', 'hair', 'beardC'].forEach((k) => { if (HEX_RE.test(L[k] || '')) out[k] = L[k].toLowerCase(); });
  if (AV_STYLE_KEYS.includes(L.style)) out.style = L.style;
  if (AV_BEARDS.some(([k]) => k === L.beard)) out.beard = L.beard;
  return Object.keys(out).length ? out : null;
}

function findAnyPlayer(g, pid) {
  if (!g || !pid) return null;
  const u = findUserPlayer(g, pid);
  if (u) return { ...u, clubId: u.where === 'B' ? g.reserveId : g.clubId };
  const ids = Object.keys(g.players);
  for (let i = 0; i < ids.length; i++) {
    const p = (g.players[ids[i]] || []).find((x) => x.id === pid);
    if (p) return { p, where: 'X', clubId: ids[i] };
  }
  return null;
}

function editorPlayer(g, pid, patch) {
  const loc = findAnyPlayer(g, pid);
  if (!loc) return { error: 'Hráč nenalezen.' };
  const p = loc.p;
  if ('first' in patch || 'last' in patch) {
    const [f0, l0] = splitName(p.name);
    const first = 'first' in patch ? cleanText(patch.first, 24) : f0;
    const last = 'last' in patch ? cleanText(patch.last, 32) : l0;
    const nm = cleanText(`${first} ${last}`, 50);
    if (nm && nm !== p.name) {
      if (!p.avk) p.avk = `av:${p.id || ''}:${p.name}`;
      p.name = nm;
    }
  }
  if ('age' in patch) p.age = clamp(Math.round(+patch.age) || p.age, 14, 45);
  if ('h' in patch) p.h = clamp(Math.round(+patch.h) || p.h, 150, 215);
  if ('ft' in patch && FOOT_LABEL[patch.ft]) p.ft = patch.ft;
  if ('pos' in patch && POSITIONS.includes(patch.pos)) p.pos = patch.pos;
  if ('nat' in patch && /^[A-Z]{3}$/.test(patch.nat || '')) p.nat = patch.nat;
  if ('ovr' in patch) { p.ovr = clamp(Math.round(+patch.ovr) || p.ovr, 1, 99); if ((p.pa || 0) < p.ovr) p.pa = p.ovr; }
  if ('pa' in patch) p.pa = clamp(Math.round(+patch.pa) || p.pa || p.ovr, p.ovr, 99);
  if ('value' in patch) p.value = Math.max(0, Math.round(+patch.value || 0));
  if ('wage' in patch) p.wage = Math.max(0, Math.round(+patch.wage || 0));
  if ('tr' in patch) p.tr = (patch.tr || []).filter((t, i, arr) => TRAITS[t] && arr.indexOf(t) === i);
  if ('wk' in patch) { if (patch.wk) p.wk = true; else delete p.wk; }
  if (patch.attrs) {
    const base = playerAttrs({ ...p, ad: undefined });
    if (!p.ad) p.ad = {};
    Object.entries(patch.attrs).forEach(([k, n]) => {
      if (!ATTR_KEYS.includes(k)) return;
      const v = attrRaw(n);
      p.ad[k] = Math.round((v - base[k]) * 100) / 100;
    });
  }
  if ('look' in patch) { const L = sanitizeLook(patch.look); if (L) p.look = L; else delete p.look; }
  if ('photo' in patch) {
    if (!patch.photo) delete p.photo;
    else {
      const src = cleanImageSrc(patch.photo, 400000);
      if (!src) return { error: 'Obrázek nelze použít. Nahraj PNG, JPG nebo WebP, případně vlož adresu začínající http:// nebo https://.' };
      p.photo = src;
    }
  }
  if ('np' in patch) {
    const nk0 = natKey(p);
    if (!patch.np) delete p.np;
    else if (PK_LABEL[patch.np]) {
      if (!PK_ALLOWED[patch.np].includes(p.pos)) p.pos = PK_ALLOWED[patch.np][0];
      p.np = patch.np;
      if (nk0 !== patch.np) { if (!p.pk) p.pk = {}; p.pk[nk0] = 100; delete p.pk[patch.np]; }
      if (p.rt && p.rt.to === patch.np) delete p.rt;
    }
  }
  if ('pos' in patch && p.np && !PK_ALLOWED[p.np].includes(p.pos)) delete p.np;
  if ('vs' in patch) p.vs = attrRaw(patch.vs);
  if (patch.pk) {
    if (!p.pk) p.pk = {};
    const nk = natKey(p);
    Object.entries(patch.pk).forEach(([k, v]) => {
      if (!PK_LABEL[k] || k === nk) return;
      if (v === null) delete p.pk[k];
      else p.pk[k] = clamp(Math.round(+v * 10) / 10 || 0, 0, 100);
    });
    if (!Object.keys(p.pk).length) delete p.pk;
  }
  if (patch.pkReset) { delete p.pk; delete p.np; delete p.vs; }
  if ('rt' in patch) {
    if (!findUserPlayer(g, p.id)) return { error: 'Aktivní přeučování lze nastavit jen hráčům vlastního klubu.' };
    const r = setRetrain(g, p.id, patch.rt || '');
    if (r.error) return r;
  }
  if (patch.recalc) { p.value = calcValue(p.ovr, p.age); p.wage = YAGE[loc.where] ? 0 : calcWage(p.ovr); }
  return {};
}

function editorCreatePlayer(g, clubId, where, pos, id) {
  const used = allNames(g);
  const ps = POSITIONS.includes(pos) ? pos : 'ZÁL';
  let p; let label;
  if (YAGE[where]) {
    if (!g.academy) return { error: 'Akademie není k dispozici.' };
    const sq = g.academy.sq[where];
    if (sq.length >= ymaxOf(where)) return { error: `Kategorie ${where} je plná (maximálně ${ymaxOf(where)} hráčů).` };
    p = makeYouth(g, yAgeFor(where), used, { pos: ps, wk: false });
    sq.push(p); label = `akademie ${where}`;
  } else {
    const cid = where === 'B' ? g.reserveId : clubId;
    if (!cid || !CLUB_BY_ID[cid]) return { error: 'Klub nenalezen.' };
    if (!g.players[cid]) materializeClub(g, cid, used);
    const sq = g.players[cid];
    if (sq.length >= MAX_SQUAD) return { error: `Kádr je plný (maximálně ${MAX_SQUAD} hráčů).` };
    const base = Math.round(sq.reduce((s, x) => s + x.ovr, 0) / Math.max(1, sq.length));
    p = makePlayer(ps, base, used, { age: 24, ...natPick(clubNation(cid)) });
    sq.push(p); label = CLUB_BY_ID[cid].name;
  }
  if (id) p.id = id;
  return { ok: `Nový hráč ${p.name} přidán (${label}).`, id: p.id };
}

/* ---- Kluby: přepisy se ukládají zvlášť a platí ve všech kariérách ---- */
const CLUB_EDIT_KEY = 'fotbalovy-manazer-cz-kluby';
const CLUB_EDIT_FIELDS = ['name', 'nick', 'short', 'stadium', 'color', 'color2', 'crest', 'logo', 'tb', 'wb'];
let CLUB_EDITS = {};
const CLUB_ORIG = {};
let CLUB_EDIT_VER = 0;
function clubOrig(id) {
  const c = CLUB_BY_ID[id];
  if (!c) return null;
  if (!CLUB_ORIG[id]) { const o = {}; CLUB_EDIT_FIELDS.forEach((k) => { o[k] = c[k]; }); CLUB_ORIG[id] = o; }
  return CLUB_ORIG[id];
}
function applyClubEdits() {
  new Set([...Object.keys(CLUB_ORIG), ...Object.keys(CLUB_EDITS)]).forEach((id) => {
    const c = CLUB_BY_ID[id];
    const o = clubOrig(id);
    if (!c || !o) return;
    CLUB_EDIT_FIELDS.forEach((k) => { if (o[k] === undefined) delete c[k]; else c[k] = o[k]; });
    Object.assign(c, CLUB_EDITS[id] || {});
  });
  CLUB_EDIT_VER += 1;
}
function loadClubEdits() {
  try {
    const raw = typeof window !== 'undefined' && window.localStorage ? window.localStorage.getItem(CLUB_EDIT_KEY) : null;
    const data = raw ? JSON.parse(raw) : {};
    CLUB_EDITS = data && typeof data === 'object' ? data : {};
  } catch (e) {
    CLUB_EDITS = {};
  }
  applyClubEdits();
}
function persistClubEdits() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return true;
    if (Object.keys(CLUB_EDITS).length) window.localStorage.setItem(CLUB_EDIT_KEY, JSON.stringify(CLUB_EDITS));
    else window.localStorage.removeItem(CLUB_EDIT_KEY);
    return true;
  } catch (e) {
    return false;
  }
}
const clubEdited = (id) => !!CLUB_EDITS[id];
function clubBudgets(g, id) {
  if (g && id === g.clubId) { const b = g.budget || { transfer: Math.max(0, g.balance), wage: wageBill(g) }; return { tb: b.transfer, wb: b.wage, est: false, own: true }; }
  const c = CLUB_BY_ID[id] || {};
  const str = (g && g.clubs[id] && g.clubs[id].str) || c.base || 55;
  const estT = Math.round((calcValue(str + 2, 26) * 2.5) / 100000) * 100000;
  const estW = Math.round((calcWage(str) * 22) / 1000) * 1000;
  return { tb: c.tb ?? estT, wb: c.wb ?? estW, est: c.tb === undefined || c.wb === undefined, own: false };
}
function clubCanAfford(id, p) {
  const c = CLUB_BY_ID[id];
  if (!c) return false;
  if (c.tb !== undefined && c.tb < p.value * 0.8) return false;
  if (c.wb !== undefined && p.wage > c.wb * 0.35) return false;
  return true;
}
function setClubEdit(g, id, patch) {
  const o = clubOrig(id);
  if (!o) return { error: 'Klub nenalezen.' };
  const e = { ...(CLUB_EDITS[id] || {}) };
  const put = (k, v) => { if (v === undefined || v === null || v === '' || JSON.stringify(v) === JSON.stringify(o[k])) delete e[k]; else e[k] = v; };
  if ('name' in patch) { const v = cleanText(patch.name, 40); if (v) put('name', v); }
  if ('nick' in patch) { const v = cleanText(patch.nick, 24); if (v) put('nick', v); }
  if ('short' in patch) { const v = String(patch.short || '').toUpperCase().replace(/[^0-9A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/g, '').slice(0, 3); if (v) put('short', v); }
  if ('stadium' in patch) { const v = cleanText(patch.stadium, 48); if (v) put('stadium', v); }
  ['color', 'color2'].forEach((k) => { if (k in patch && HEX_RE.test(patch[k] || '')) put(k, patch[k].toLowerCase()); });
  if ('crest' in patch) {
    if (!patch.crest) put('crest', null);
    else {
      const cr = { ...(e.crest || {}), ...patch.crest };
      const ok = {};
      if (CREST_SHAPES[cr.shape]) ok.shape = cr.shape;
      if (CREST_PATTERNS.includes(cr.pattern)) ok.pattern = cr.pattern;
      if (CREST_EMBLEMS.includes(cr.emblem)) ok.emblem = cr.emblem;
      put('crest', Object.keys(ok).length ? ok : null);
    }
  }
  if ('logo' in patch) {
    if (!patch.logo) put('logo', null);
    else {
      const src = cleanImageSrc(patch.logo, 300000);
      if (!src || !src.startsWith('data:')) return { error: 'Logo musí být obrázek (PNG nebo JPG) nahraný z počítače.' };
      put('logo', src);
    }
  }
  const money = (v) => Math.max(0, Math.round(+v || 0));
  if (g && id === g.clubId && ('tb' in patch || 'wb' in patch)) {
    if (!g.budget) g.budget = { transfer: Math.max(0, g.balance), wage: wageBill(g) };
    if ('tb' in patch) g.budget.transfer = money(patch.tb);
    if ('wb' in patch) g.budget.wage = money(patch.wb);
  } else {
    if ('tb' in patch) put('tb', patch.tb === null ? null : money(patch.tb));
    if ('wb' in patch) put('wb', patch.wb === null ? null : money(patch.wb));
  }
  if (Object.keys(e).length) CLUB_EDITS[id] = e; else delete CLUB_EDITS[id];
  applyClubEdits();
  if (!persistClubEdits()) return { error: 'Změna platí, ale nepodařilo se ji uložit – úložiště prohlížeče je plné. Zkus menší obrázek nebo odstraň některé logo.' };
  return {};
}
function resetClubEdit(id) {
  delete CLUB_EDITS[id];
  applyClubEdits();
  persistClubEdits();
  return { ok: `Klub ${CLUB_BY_ID[id] ? CLUB_BY_ID[id].name : ''} má zpět původní údaje.` };
}

function resetAllClubEdits() {
  const n = Object.keys(CLUB_EDITS).length;
  CLUB_EDITS = {};
  applyClubEdits();
  persistClubEdits();
  return { ok: n ? `Obnoveny původní údaje ${n} ${n === 1 ? 'klubu' : 'klubů'}.` : 'Žádné kluby nebyly upravené.' };
}
const clubEditCount = () => Object.keys(CLUB_EDITS).length;

/* Rejstřík fotek a vzhledů pro kopie hráčů (zápasové sestavy, přestupový trh) */
let LOOK_IDX = new Map();
let LOOK_SRC = null;
function syncLooks(g) {
  if (LOOK_SRC === g) return;
  LOOK_SRC = g;
  LOOK_IDX = new Map();
  const add = (p) => { if (p && (p.photo || p.look || p.avk)) LOOK_IDX.set(p.id, { photo: p.photo, look: p.look, avk: p.avk }); };
  Object.values(g.players || {}).forEach((arr) => (arr || []).forEach(add));
  if (g.academy) YCATS.forEach((c) => (g.academy.sq[c] || []).forEach(add));
}
const lookExtra = (p) => (p && p.id ? LOOK_IDX.get(p.id) : null);

function uniqueName(used, first = FIRST_NAMES, last = LAST_NAMES) {
  for (let i = 0; i < 150; i++) {
    const n = `${pick(first)} ${pick(last)}`;
    if (!used.has(n)) { used.add(n); return n; }
  }
  const n = `${pick(first)} ${pick(last)}-${pick(last)}`;
  used.add(n);
  return n;
}

function makePlayer(pos, base, used, opts = {}) {
  const age = opts.age ?? clamp(Math.round(25.5 + gauss() * 4.2), 17, 35);
  const ageAdj = age <= 19 ? -5 : age <= 21 ? -2.5 : age >= 33 ? -2 : 0;
  const ovr = clamp(Math.round(opts.ovr ?? base + gauss() * 5 + ageAdj), 20, 92);
  return ensureProfile({
    id: uid(),
    name: opts.name || uniqueName(used, opts.first, opts.last),
    pos, age, ovr,
    fitness: randInt(90, 100),
    morale: randInt(58, 78),
    wage: calcWage(ovr),
    value: calcValue(ovr, age),
    injury: 0, suspended: 0, goals: 0, assists: 0, apps: 0, yellows: 0, reds: 0, bench: 0, bapps: 0, eapps: 0, egoals: 0,
    nat: opts.nat || 'CZE',
  }, opts);
}

function generateSquad(club, used) {
  const squad = [];
  POSITIONS.forEach((pos) => {
    for (let i = 0; i < SQUAD_TEMPLATE[pos]; i++) {
      const base = pos === 'BR' ? club.strength + (i === 0 ? 1 : -5) : club.strength;
      squad.push(makePlayer(pos, base, used));
    }
  });
  const outfield = squad.filter((p) => p.pos !== 'BR');
  shuffle(outfield).slice(0, 2).forEach((p) => {
    p.ovr = clamp(p.ovr + randInt(5, 8), 30, 92);
    p.wage = calcWage(p.ovr);
    p.value = calcValue(p.ovr, p.age);
  });
  return squad;
}

function neededPosition(squad) {
  let best = 'ZÁL'; let gap = -Infinity;
  POSITIONS.forEach((pos) => {
    const g = SQUAD_TEMPLATE[pos] - squad.filter((p) => p.pos === pos).length;
    if (g > gap) { gap = g; best = pos; }
  });
  return best;
}

function allNames(g) {
  const s = new Set();
  Object.values(g.players).forEach((sq) => sq.forEach((p) => s.add(p.name)));
  return s;
}

function refillSquad(g, clubId, min = 18) {
  const squad = g.players[clubId];
  if (!squad) return;
  const used = allNames(g);
  const base = g.clubs[clubId] ? g.clubs[clubId].str : 50;
  while (squad.length < min) squad.push(makePlayer(neededPosition(squad), base - 6, used, { age: randInt(17, 20), ...natPick(clubNation(clubId), 0.85) }));
}

/* ==========================================================================
   SÍLA TÝMU A SESTAVY
   ========================================================================== */

/* ==========================================================================
   ZNALOST POZIC A PŘEUČOVÁNÍ HRÁČŮ
   Každý hráč má přirozenou pozici a úroveň znalosti ostatních pozic (0–100 %).
   Výchozí znalosti se dopočítávají z profilu hráče (přirozená pozice, všestrannost, noha, věk);
   ukládají se jen naučené nebo ručně upravené hodnoty (p.pk), přirozená pozice z editoru (p.np),
   všestrannost z editoru (p.vs) a aktivní přeučování (p.rt = { to, since, wk, min }).
   ========================================================================== */
const PK_KEYS = ['BR', 'SO', 'LO', 'PO', 'LWB', 'PWB', 'DZ', 'SZ', 'OZ', 'LK', 'PK', 'ÚT'];
const PK_LABEL = { BR: 'Brankář', SO: 'Střední obránce', LO: 'Levý obránce', PO: 'Pravý obránce', LWB: 'Levý wingback', PWB: 'Pravý wingback', DZ: 'Defenzivní záložník', SZ: 'Střední záložník', OZ: 'Ofenzivní záložník', LK: 'Levé křídlo', PK: 'Pravé křídlo', 'ÚT': 'Útočník' };
const PK_GEN = { BR: 'brankáře', SO: 'středního obránce', LO: 'levého obránce', PO: 'pravého obránce', LWB: 'levého wingbacka', PWB: 'pravého wingbacka', DZ: 'defenzivního záložníka', SZ: 'středního záložníka', OZ: 'ofenzivního záložníka', LK: 'levého křídla', PK: 'pravého křídla', 'ÚT': 'útočníka' };
// řady (BR/OBR/ZÁL/ÚTO), ke kterým se přirozená pozice hodí; první je výchozí
const PK_ALLOWED = { BR: ['BR'], SO: ['OBR'], LO: ['OBR'], PO: ['OBR'], LWB: ['OBR', 'ZÁL'], PWB: ['OBR', 'ZÁL'], DZ: ['ZÁL', 'OBR'], SZ: ['ZÁL'], OZ: ['ZÁL', 'ÚTO'], LK: ['ZÁL', 'ÚTO'], PK: ['ZÁL', 'ÚTO'], 'ÚT': ['ÚTO'] };
const PK_CAT = { BR: 'BR', SO: 'OBR', LO: 'OBR', PO: 'OBR', LWB: 'OBR', PWB: 'OBR', DZ: 'ZÁL', SZ: 'ZÁL', OZ: 'ZÁL', LK: 'ZÁL', PK: 'ZÁL', 'ÚT': 'ÚTO' };
const PK_XY = { BR: [50, 90], SO: [50, 76], LO: [15, 71], PO: [85, 71], LWB: [13, 53], PWB: [87, 53], DZ: [50, 61], SZ: [50, 46], OZ: [50, 31], LK: [16, 26], PK: [84, 26], 'ÚT': [50, 12] };
const PK_LVLS = [
  { min: 99.5, label: 'Přirozená', c: '#22c55e', mid: 100 },
  { min: 80, label: 'Výborná', c: '#a3e635', mid: 88 },
  { min: 60, label: 'Dobrá', c: '#facc15', mid: 68 },
  { min: 35, label: 'Základní', c: '#f59e0b', mid: 45 },
  { min: 0, label: 'Neznámá', c: '#ef4444', mid: 15 },
];
const pkLvlIdx = (k) => { const i = PK_LVLS.findIndex((l) => (k ?? 0) >= l.min); return i < 0 ? PK_LVLS.length - 1 : i; };
const pkLvl = (k) => PK_LVLS[pkLvlIdx(k)];
const pkNext = (k) => { const i = pkLvlIdx(k); return i > 0 ? PK_LVLS[i - 1] : null; };
const pkGoal = (L) => (L.min >= 99.5 ? 100 : L.min);
// výchozí znalost ostatních pozic podle přirozené pozice (před úpravou o všestrannost, nohu a zkušenost)
const PK_ADJ = {
  SO: { LO: 40, PO: 40, LWB: 15, PWB: 15, DZ: 45, SZ: 15, OZ: 4, LK: 4, PK: 4, 'ÚT': 8 },
  LO: { SO: 38, PO: 42, LWB: 65, PWB: 28, DZ: 18, SZ: 14, OZ: 6, LK: 40, PK: 14, 'ÚT': 5 },
  PO: { SO: 38, LO: 42, PWB: 65, LWB: 28, DZ: 18, SZ: 14, OZ: 6, PK: 40, LK: 14, 'ÚT': 5 },
  LWB: { LO: 65, PO: 30, PWB: 45, SO: 18, DZ: 18, SZ: 22, OZ: 12, LK: 55, PK: 25, 'ÚT': 8 },
  PWB: { PO: 65, LO: 30, LWB: 45, SO: 18, DZ: 18, SZ: 22, OZ: 12, PK: 55, LK: 25, 'ÚT': 8 },
  DZ: { SO: 45, SZ: 60, OZ: 25, LO: 15, PO: 15, LWB: 12, PWB: 12, LK: 8, PK: 8, 'ÚT': 5 },
  SZ: { DZ: 55, OZ: 55, LK: 25, PK: 25, SO: 12, LO: 10, PO: 10, LWB: 15, PWB: 15, 'ÚT': 15 },
  OZ: { SZ: 55, DZ: 20, LK: 42, PK: 42, 'ÚT': 42, SO: 4, LO: 5, PO: 5, LWB: 8, PWB: 8 },
  LK: { PK: 50, OZ: 40, LWB: 40, 'ÚT': 35, SZ: 20, LO: 25, PO: 8, PWB: 18, DZ: 8, SO: 4 },
  PK: { LK: 50, OZ: 40, PWB: 40, 'ÚT': 35, SZ: 20, PO: 25, LO: 8, LWB: 18, DZ: 8, SO: 4 },
  'ÚT': { OZ: 40, LK: 30, PK: 30, SZ: 12, DZ: 5, SO: 6, LO: 3, PO: 3, LWB: 4, PWB: 4 },
};
// postavení na hřišti -> pozice ve znalostech (krajní obránce výš než 64 % délky hřiště hraje roli wingbacka)
function posKeyAt(role, y) {
  if (!role) return null;
  if ((role === 'LO' || role === 'PO') && y !== undefined && y !== null && y < 64) return role === 'LO' ? 'LWB' : 'PWB';
  return role;
}
const slotKey = (s) => (s ? posKeyAt(s.role || (s.x !== undefined ? roleOf(s.x, s.y) : null), s.y) : null);
const PK_NAT = new Map();
function natKey(p) {
  if (!p) return 'SZ';
  if (p.np && PK_ALLOWED[p.np] && PK_ALLOWED[p.np].includes(p.pos)) return p.np;
  const sd = p.sd ?? strHash(`${p.name}#${p.pos}`);
  const ck = `${sd}|${p.pos}|${p.ft || ''}`;
  let k = PK_NAT.get(ck);
  if (k) return k;
  const r = seeded(sd + 211); const x = r();
  const side = () => (p.ft === 'L' ? 'L' : p.ft === 'O' ? (r() < 0.5 ? 'L' : 'P') : 'P');
  const flip = (s) => (s === 'L' ? 'P' : 'L');
  // krajní obránci: leváci vlevo, praváci většinou vpravo, ale část praváků hraje i vlevo (týmy potřebují obě strany)
  const back = () => (p.ft === 'L' ? 'L' : p.ft === 'O' ? (r() < 0.5 ? 'L' : 'P') : (r() < 0.32 ? 'L' : 'P'));
  if (p.pos === 'BR') k = 'BR';
  else if (p.pos === 'OBR') k = x < 0.55 ? 'SO' : x < 0.93 ? `${back()}O` : (back() === 'L' ? 'LWB' : 'PWB');
  else if (p.pos === 'ZÁL') { if (x < 0.24) k = 'DZ'; else if (x < 0.56) k = 'SZ'; else if (x < 0.74) k = 'OZ'; else { let s = side(); if (r() < 0.3) s = flip(s); k = `${s}K`; } }
  else if (x < 0.68) k = 'ÚT';
  else { let s = side(); if (r() < 0.5) s = flip(s); k = `${s}K`; }
  if (PK_NAT.size > 30000) PK_NAT.clear();
  PK_NAT.set(ck, k);
  return k;
}
// všestrannost (1–100, v rozhraní 0–50): jak dobře hráč zvládá cizí pozice a jak rychle se je učí
function vsOf(p) {
  if (p && p.vs != null) return p.vs;
  const r = seeded(((p && p.sd) ?? strHash((p && p.name) || '')) + 233);
  return clamp(Math.round(50 + (r() + r() + r() - 1.5) * 34 + ((p && p.age) >= 29 ? 4 : 0)), 6, 96);
}
const PK_DEF = new Map();
function pkDefaults(p) {
  const nk = natKey(p); const vs = vsOf(p); const sd = p.sd ?? strHash(p.name || '');
  const ck = `${sd}|${nk}|${p.ft || ''}|${p.age}|${vs}`;
  let m = PK_DEF.get(ck);
  if (m) return m;
  m = {};
  PK_KEYS.forEach((key, i) => {
    if (key === nk) { m[key] = 100; return; }
    if (nk === 'BR' || key === 'BR') { m[key] = 2; return; }
    const base = (PK_ADJ[nk] && PK_ADJ[nk][key]) || 5;
    const r = seeded(sd + 400 + i * 17);
    let v = base * (0.6 + vs / 125) * (0.85 + r() * 0.3) + (base >= 20 ? clamp(((p.age || 24) - 22) * 0.9, 0, 9) : 0);
    const left = key === 'LO' || key === 'LWB' || key === 'LK'; const right = key === 'PO' || key === 'PWB' || key === 'PK';
    if ((left && p.ft === 'P') || (right && p.ft === 'L')) v *= key === 'LK' || key === 'PK' ? 0.9 : 0.75;
    m[key] = clamp(Math.round(v), 0, 88);
  });
  if (PK_DEF.size > 30000) PK_DEF.clear();
  PK_DEF.set(ck, m);
  return m;
}
function knowOf(p, key) {
  if (!key || !p) return 0;
  if (key === natKey(p)) return 100;
  const o = p.pk && p.pk[key];
  return o != null ? o : pkDefaults(p)[key];
}
function knowMap(p) {
  const d = pkDefaults(p); const nk = natKey(p);
  return Object.fromEntries(PK_KEYS.map((k) => [k, k === nk ? 100 : (p.pk && p.pk[k] != null ? p.pk[k] : d[k])]));
}
// mírná penalizace rozhodování a postavení na méně známé pozici: ve stejné řadě nejvýš −8 %,
// mimo řadu platí dosavadní postih (−15 / −30 / −65 %), který se učením postupně ztrácí
const PK_MIN_PEN = 0.08;
function knowFactor(p, key, slotCat) {
  const k = knowOf(p, key);
  if (k >= 99.5) return 1;
  const base = posFactor(p.pos, slotCat || PK_CAT[key] || p.pos);
  return 1 - Math.max(1 - base, PK_MIN_PEN) * (1 - clamp(k, 0, 100) / 100);
}
function knowFactorC(p, key, slot) {
  if (p.role !== undefined) {
    const c = p._kf;
    if (c && c[0] === key && c[1] === slot && c[3] === p.pos) return c[2];
    const f = knowFactor(p, key, slot);
    p._kf = [key, slot, f, p.pos];
    return f;
  }
  return knowFactor(p, key, slot);
}

/* ---- tempo přeučování ---- */
const RT_BASE = 3.6;
function rtFactors(g, p, youth) {
  const t = trainOf(g);
  const fit = p.fitness ?? 100;
  const out = [
    ['Všestrannost', `${attr50(vsOf(p))}/50`, 0.55 + (vsOf(p) / 100) * 0.9],
    ['Věk', `${p.age} let`, p.age <= 19 ? 1.25 : p.age <= 23 ? 1.12 : p.age <= 27 ? 1 : p.age <= 30 ? 0.88 : p.age <= 33 ? 0.75 : 0.6],
    ['Intenzita tréninku', (TRAIN_INT[t.int] || TRAIN_INT.mid).label.toLowerCase(), { low: 1.05, mid: 1, high: 0.78 }[t.int] || 1],
    ['Zaměření týdne', (TEAM_FOCUS[t.focus] || TEAM_FOCUS.taktika).short, t.focus === 'taktika' ? 1.15 : t.focus === 'regenerace' ? 0.85 : 1],
    ['Kondice', `${Math.round(fit)} %`, fit < 60 ? 0.6 : fit < 75 ? 0.85 : 1],
  ];
  if (p.injury > 0) out.push(['Zranění', 'jen teorie a video', 0.35]);
  if (youth) out.push(['Trenéři mládeže', 'individuální péče', 1.1]);
  return out;
}
function rtWeekGain(g, p, k, youth) {
  const mult = rtFactors(g, p, youth).reduce((s, x) => s * x[2], 1);
  return RT_BASE * mult * (1.2 - (clamp(k, 0, 100) / 100) * 0.75);
}
const rtWeeksLabel = (w) => `${w} ${plural(w, 'týden', 'týdny', 'týdnů')}`;
// počet týdnů běžného tréninku (bez zápasů) k jednotlivým vyšším úrovním
function rtPlan(g, p, key, youth) {
  let v = knowOf(p, key); let w = 0; const out = [];
  PK_LVLS.slice().reverse().forEach((L) => {
    const goal = pkGoal(L);
    if (v >= goal) return;
    while (v < goal && w < 400) { v += rtWeekGain(g, p, v, youth); w += 1; }
    out.push({ L, w });
  });
  return out;
}
function rtEta(g, p, youth) {
  if (!p.rt) return null;
  const pl = rtPlan(g, p, p.rt.to, youth)[0];
  return pl ? { weeks: pl.w, label: rtWeeksLabel(pl.w), next: pl.L } : null;
}
function rtPct(k) {
  const L = pkLvl(k); const nx = pkNext(k);
  if (!nx) return 100;
  return clamp(Math.round(((k - L.min) / (pkGoal(nx) - L.min)) * 100), 0, 100);
}
function rtCountOf(g) {
  let n = 0;
  [g.clubId, g.reserveId].forEach((id) => { if (id && g.players[id]) n += g.players[id].filter((p) => p.rt).length; });
  if (g.academy) YCATS.forEach((c) => { n += (g.academy.sq[c] || []).filter((p) => p.rt).length; });
  return n;
}
function setRetrain(g, pid, key) {
  const loc = findUserPlayer(g, pid);
  if (!loc) return { error: 'Přeučovat lze jen hráče vlastního klubu (A-tým, B-tým a akademie).' };
  const p = loc.p;
  if (!key) {
    if (!p.rt) return {};
    const was = p.rt.to; delete p.rt;
    return { ok: `${p.name}: přeučování na pozici ${was} ukončeno. Dosaženou znalost (${pkLvl(knowOf(p, was)).label.toLowerCase()}) si ponechává.` };
  }
  if (!PK_LABEL[key]) return { error: 'Neznámá pozice.' };
  if (p.pos === 'BR' || key === 'BR') return { error: 'Brankáře nelze přeučit do pole a hráče z pole do branky.' };
  const k = knowOf(p, key);
  if (k >= 99.5) return { error: `${p.name} už pozici ${PK_GEN[key]} (${key}) ovládá přirozeně.` };
  p.rt = { to: key, since: g.date, wk: 0, min: 0 };
  if (!p.pk) p.pk = {};
  if (p.pk[key] == null) p.pk[key] = k;
  const eta = rtEta(g, p, !!YAGE[loc.where]);
  return { ok: `${p.name} se přeučuje na pozici ${PK_GEN[key]} (${key}). Teď: ${pkLvl(k).label.toLowerCase()} (${Math.round(k)} %)${eta ? `, úroveň ${eta.next.label.toLowerCase()} odhadem za ${eta.label}` : ''}.` };
}
function rtAdd(g, p, amt, ev, src, youth) {
  if (!p.rt || !(amt > 0)) return;
  const key = p.rt.to;
  const k0 = knowOf(p, key); const f0 = knowFactor(p, key);
  let k1 = Math.min(100, k0 + amt);
  if (k1 >= 99.5) k1 = 100;
  if (!p.pk) p.pk = {};
  p.pk[key] = Math.round(k1 * 10) / 10;
  const i0 = pkLvlIdx(k0); const i1 = pkLvlIdx(k1);
  const done = k1 >= 100;
  if (done) delete p.rt;
  if (i1 < i0) {
    const eta = !done ? rtEta(g, p, youth) : null;
    ev.push({ name: p.name, nat: natKey(p), key, lvl: PK_LVLS[i1], done, src, f0: Math.round(f0 * 100), f1: Math.round(knowFactor(p, key) * 100), eta: eta ? eta.label : null });
  }
}
function rtNotify(g, ev) {
  if (!ev || !ev.length) return;
  const how = (e) => (e.src === 'zapas' ? 'Rozhodly hlavně minuty, které na nové pozici odehrál v zápase.' : 'Pokrok přinesly cílené pokyny v tréninku.');
  if (ev.length > 2) {
    addMsg(g, 'kadr', 'Pokrok v přeučování pozic', `Trenéři hlásí pokrok hráčů, kteří se učí nové pozice:\n${ev.map((e) => `${e.name} (${e.nat} → ${e.key}): ${e.done ? 'pozici plně zvládl – přirozená znalost' : `úroveň ${e.lvl.label.toLowerCase()}, výkon na pozici ${e.f1} %`}`).join('\n')}\n\nPřehled najdeš v sekci Trénink → Přeučování pozic.`);
    return;
  }
  ev.forEach((e) => {
    if (e.done) addMsg(g, 'kadr', `${e.name} plně zvládl pozici ${e.key}`, `${e.name} už pozici ${PK_GEN[e.key]} (${e.key}) ovládá přirozeně. Na hřišti na ní podává stejný výkon jako na své původní pozici (${e.nat}).\n\n${how(e)} Přeučování je dokončeno a hráč se vrací k běžnému tréninkovému programu.`);
    else addMsg(g, 'kadr', `${e.name}: ${e.lvl.label.toLowerCase()} znalost pozice ${e.key}`, `${e.name} se na pozici ${PK_GEN[e.key]} (${e.key}) zlepšil na úroveň ${e.lvl.label.toLowerCase()}. Méně chybuje v rozhodování a postavení – výkon na této pozici ${e.f1} % (dříve ${e.f0} %).\n\n${how(e)}${e.eta ? ` Do další úrovně zbývá při běžném tréninku odhadem ${e.eta}.` : ''}`);
  });
}
function retrainWeek(g) {
  const ev = [];
  const visit = (p, youth) => {
    if (!p.rt) return;
    if (p.pos === 'BR' || p.rt.to === 'BR' || !PK_LABEL[p.rt.to]) { delete p.rt; return; }
    const gain = rtWeekGain(g, p, knowOf(p, p.rt.to), youth) * rand(0.85, 1.15);
    p.rt.wk = (p.rt.wk || 0) + 1;
    rtAdd(g, p, gain, ev, 'trenink', youth);
  };
  [g.clubId, g.reserveId].filter((id) => id && g.players[id]).forEach((cid) => g.players[cid].forEach((p) => visit(p, false)));
  if (g.academy) YCATS.forEach((c) => (g.academy.sq[c] || []).forEach((p) => visit(p, true)));
  rtNotify(g, ev);
}
// bonus za zápasovou praxi: celý soutěžní zápas na nové pozici ≈ ¾ týdne tréninku (B-tým a mládež ⅔, příprava ½)
function rtMatchAmt(g, p, mins, kind, youth) {
  if (!p.rt) return 0;
  const wk = rtWeekGain(g, { ...p, injury: 0, fitness: 100 }, knowOf(p, p.rt.to), youth);
  return wk * (clamp(mins, 0, 120) / 90) * (kind === 'prep' ? 0.5 : kind === 'res' || kind === 'y' ? 0.65 : 0.75);
}
function rtFromMatch(g, p, e, m, ev, prep, res) {
  const key = posKeyAt(e.role, e.sy);
  if (!key) return;
  const end = Math.max(90, m.minute || 90);
  const mins = clamp((e.outMin ?? end) - (e.inMin ?? 0), 0, 120);
  if (mins < 5) return;
  if (p.rt && p.rt.to === key) {
    p.rt.min = (p.rt.min || 0) + Math.round(mins);
    rtAdd(g, p, rtMatchAmt(g, p, mins, prep ? 'prep' : res ? 'res' : 'ofic', false), ev, 'zapas', false);
    return;
  }
  // i bez cíleného přeučování se hráč na cizí pozici trochu otrká (nejvýš do úrovně Základní)
  if (key === natKey(p) || key === 'BR' || p.pos === 'BR' || mins < 30 || prep) return;
  const k = knowOf(p, key);
  if (k >= 59) return;
  if (!p.pk) p.pk = {};
  p.pk[key] = Math.round(Math.min(59, k + (0.7 * mins) / 90) * 10) / 10;
}
function rtYouthMatch(g, sq) {
  const ev = [];
  sq.forEach((p) => { if (p.rt) { p.rt.min = (p.rt.min || 0) + 90; rtAdd(g, p, rtMatchAmt(g, p, 90, 'y', true), ev, 'zapas', true); } });
  rtNotify(g, ev);
}
// B-tým: hráči s aktivním přeučováním dostanou v zápasech místo na nové pozici
function rtPlace(squad, formation, lu) {
  const slots = fslots(formation);
  const byId = Object.fromEntries(squad.map((p) => [p.id, p]));
  const lineup = [...lu.lineup]; let bench = [...lu.bench];
  squad.filter((p) => p.rt && isAvailable(p)).sort((a, b) => b.ovr - a.ovr).forEach((p) => {
    const i = slots.findIndex((s, j) => j > 0 && slotKey(s) === p.rt.to && !(byId[lineup[j]] && byId[lineup[j]].rt && byId[lineup[j]].rt.to === p.rt.to && lineup[j] !== p.id));
    if (i < 0) return;
    const j = lineup.indexOf(p.id);
    if (j === i) return;
    if (j >= 0) { [lineup[i], lineup[j]] = [lineup[j], lineup[i]]; return; }
    const occ = byId[lineup[i]];
    if (occ && p.ovr < occ.ovr - 5) return;
    lineup[i] = p.id;
    bench = bench.filter((x) => x !== p.id);
    if (occ && bench.length < BENCH_SIZE) bench.push(occ.id);
  });
  return { lineup, bench };
}
function suitFor(e, t) {
  const tt = t || e;
  const key = posKeyAt(tt.role, tt.sy ?? tt.y);
  if (!key || !e) return suitOf(e ? e.pos : 'ZÁL', tt.slot);
  const k = knowOf(e, key); const L = pkLvl(k); const f = knowFactor(e, key, tt.slot);
  return { f, pct: Math.round(f * 100), label: k >= 99.5 ? `Přirozená pozice (${key})` : `${L.label} znalost pozice ${key}`, short: L.label, c: L.c, key, k };
}

function posFactor(nat, slot) {
  if (nat === slot) return 1;
  if (nat === 'BR' || slot === 'BR') return 0.35;
  return Math.abs(POS_ORDER[nat] - POS_ORDER[slot]) === 1 ? 0.85 : 0.7;
}

function effRating(p, slot, key) {
  const k = key !== undefined ? key : (p.role && p.slot === slot ? posKeyAt(p.role, p.sy) : null);
  const f = k ? knowFactorC(p, k, slot) : posFactor(p.pos, slot);
  return p.ovr * f * (0.55 + (0.45 * p.fitness) / 100) * (0.94 + (0.12 * p.morale) / 100) * (0.88 + (0.12 * (p.sh ?? 85)) / 100);
}

function linePowers(entries) {
  let gk = 0; let d = 0; let m = 0; let a = 0;
  entries.forEach(({ p, slot, factor = 1, key }) => {
    const e = effRating(p, slot, key) * factor;
    if (slot === 'BR') gk = Math.max(gk, e);
    else if (slot === 'OBR') d += e;
    else if (slot === 'ZÁL') m += e;
    else a += e;
  });
  if (!gk) gk = 25;
  return { gk, def: d + 0.35 * m + 1.2 * gk, mid: m + 0.25 * d + 0.25 * a, att: a + 0.45 * m + 0.1 * d };
}

function lineupRatings(entries) {
  const by = { BR: [], OBR: [], ZÁL: [], ÚTO: [] };
  const all = [];
  entries.forEach(({ p, slot, key }) => { const e = effRating(p, slot, key); by[slot].push(e); all.push(e); });
  const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
  return { gk: avg(by.BR), def: avg(by.OBR), mid: avg(by.ZÁL), att: avg(by.ÚTO), overall: avg(all) };
}

function autoLineup(players, formation) {
  const slots = fslots(formation);
  const avail = players.filter(isAvailable);
  const used = new Set();
  const lineup = Array(11).fill(null);
  for (let pass = 0; pass < 2; pass++) {
    slots.forEach((s, i) => {
      if (lineup[i]) return;
      const key = slotKey(s);
      const cands = avail.filter((p) => !used.has(p.id) && (pass === 1 || p.pos === s.pos || (p.pos !== 'BR' && s.pos !== 'BR' && knowOf(p, key) >= 60)));
      if (!cands.length) return;
      const best = cands.reduce((b, p) => (effRating(p, s.pos, key) > effRating(b, s.pos, key) ? p : b));
      lineup[i] = best.id;
      used.add(best.id);
    });
  }
  const rest = avail.filter((p) => !used.has(p.id)).sort((a, b) => b.ovr * (0.6 + 0.4 * b.fitness / 100) - a.ovr * (0.6 + 0.4 * a.fitness / 100));
  const bench = [];
  const gk = rest.find((p) => p.pos === 'BR');
  if (gk) bench.push(gk.id);
  ['OBR', 'ZÁL', 'ÚTO'].forEach((pos) => { const c = rest.find((p) => p.pos === pos && !bench.includes(p.id)); if (c) bench.push(c.id); });
  rest.forEach((p) => { if (bench.length < BENCH_SIZE && !bench.includes(p.id) && p.pos !== 'BR') bench.push(p.id); });
  return { lineup, bench };
}

function reassignSlots(entries, formation) {
  const remaining = fslots(formation).map((s) => s.pos);
  const result = new Map();
  const leftovers = [];
  [...entries].sort((a, b) => b.ovr - a.ovr).forEach((e) => {
    const i = remaining.indexOf(e.pos);
    if (i >= 0) { result.set(e.id, e.pos); remaining.splice(i, 1); } else leftovers.push(e);
  });
  leftovers.forEach((e) => {
    if (!remaining.length) { result.set(e.id, e.pos); return; }
    let bi = 0;
    remaining.forEach((s, i) => { if (posFactor(e.pos, s) > posFactor(e.pos, remaining[bi])) bi = i; });
    result.set(e.id, remaining[bi]);
    remaining.splice(bi, 1);
  });
  return result;
}

function arrangeLineup(g, formation) {
  const byId = Object.fromEntries(g.players[g.clubId].map((p) => [p.id, p]));
  const current = g.lineup.map((id) => byId[id]).filter(Boolean);
  const map = reassignSlots(current, formation);
  const used = new Set();
  return fslots(formation).map((s) => {
    const p = current.find((x) => !used.has(x.id) && map.get(x.id) === s.pos);
    if (p) { used.add(p.id); return p.id; }
    return null;
  });
}

function repairLineup(g) {
  const squad = g.players[g.clubId];
  const byId = Object.fromEntries(squad.map((p) => [p.id, p]));
  syncCustom(g);
  const slots = fslots(g.formation);
  let changed = false;
  const lineup = g.lineup.map((id) => {
    if (id && byId[id] && isAvailable(byId[id])) return id;
    if (id) changed = true;
    return null;
  });
  let bench = g.bench.filter((id) => byId[id] && isAvailable(byId[id]) && !lineup.includes(id));
  if (bench.length !== g.bench.length) changed = true;
  slots.forEach((s, i) => {
    if (lineup[i]) return;
    const cands = squad.filter((p) => isAvailable(p) && !lineup.includes(p.id));
    if (!cands.length) return;
    const best = cands.reduce((b, p) => (effRating(p, s.pos, slotKey(s)) > effRating(b, s.pos, slotKey(s)) ? p : b));
    lineup[i] = best.id;
    bench = bench.filter((id) => id !== best.id);
    changed = true;
  });
  const rest = squad.filter((p) => isAvailable(p) && !lineup.includes(p.id) && !bench.includes(p.id)).sort((a, b) => b.ovr - a.ovr);
  if (!bench.some((id) => byId[id].pos === 'BR')) { const gk = rest.find((p) => p.pos === 'BR'); if (gk && bench.length < BENCH_SIZE) bench.push(gk.id); }
  rest.forEach((p) => { if (bench.length < BENCH_SIZE && !bench.includes(p.id) && p.pos !== 'BR') bench.push(p.id); });
  g.lineup = lineup;
  g.bench = bench;
  return changed;
}

function lineupIssues(g) {
  const byId = Object.fromEntries(g.players[g.clubId].map((p) => [p.id, p]));
  const issues = [];
  const empty = g.lineup.filter((id) => !id || !byId[id]).length;
  if (empty) issues.push(`V základní sestavě chybí ${empty} ${plural(empty, 'hráč', 'hráči', 'hráčů')}.`);
  g.lineup.forEach((id) => {
    const p = byId[id];
    if (p && p.injury > 0) issues.push(`${p.name} je zraněný (ještě ${injLabel(p)}).`);
    else if (p && p.suspended > 0) issues.push(`${p.name} má disciplinární trest.`);
  });
  g.lineup.forEach((id) => {
    const p = byId[id];
    if (p && isAvailable(p) && p.fitness < 70) issues.push(`${p.name} má nízkou kondici (${Math.round(p.fitness)} %) – zvaž rotaci.`);
  });
  const gkId = g.lineup[0];
  if (gkId && byId[gkId] && byId[gkId].pos !== 'BR') issues.push(`V brance stojí hráč z pole (${byId[gkId].name}).`);
  return issues;
}

function userEntries(g) {
  const byId = Object.fromEntries(g.players[g.clubId].map((p) => [p.id, p]));
  syncCustom(g);
  const slots = fslots(g.formation);
  return g.lineup.map((id, i) => (id && byId[id] ? { p: byId[id], slot: slots[i].pos, key: slotKey(slots[i]) } : null)).filter(Boolean);
}

function clubEntries(g, clubId) {
  if (clubId === g.clubId) return userEntries(g);
  const squad = g.players[clubId];
  const byId = Object.fromEntries(squad.map((p) => [p.id, p]));
  const { formation } = g.aiTactics[clubId];
  const { lineup } = autoLineup(squad, formation);
  return lineup.map((id, i) => (id ? { p: byId[id], slot: fslots(formation)[i].pos, key: slotKey(fslots(formation)[i]) } : null)).filter(Boolean);
}

function assignToSlot(g, slotIdx, pid) {
  const lineup = [...g.lineup];
  const bench = [...g.bench];
  const prev = lineup[slotIdx];
  const cur = lineup.indexOf(pid);
  if (cur === slotIdx) return {};
  if (cur >= 0) { lineup[cur] = prev; lineup[slotIdx] = pid; } else {
    const bi = bench.indexOf(pid);
    lineup[slotIdx] = pid;
    if (bi >= 0) { if (prev) bench[bi] = prev; else bench.splice(bi, 1); }
  }
  g.lineup = lineup;
  g.bench = bench;
  return {};
}

function toggleBench(g, pid) {
  const p = g.players[g.clubId].find((x) => x.id === pid);
  if (!p) return { error: 'Hráč nenalezen.' };
  if (g.lineup.includes(pid)) return { error: 'Hráč je v základní sestavě.' };
  if (g.bench.includes(pid)) { g.bench = g.bench.filter((id) => id !== pid); return {}; }
  if (!isAvailable(p)) return { error: `${p.name} není k dispozici.` };
  if (g.bench.length >= BENCH_SIZE) return { error: `Lavička je plná (maximálně ${BENCH_SIZE} hráčů).` };
  g.bench = [...g.bench, pid];
  return {};
}

/* ==========================================================================
   LIGA, ROZPIS A TABULKA
   ========================================================================== */

function topScorers(g, limit = 10, lg = userLeague(g)) {
  const list = [];
  (g.leagues[lg] ? g.leagues[lg].clubs : []).forEach((cid) => (g.players[cid] || []).forEach((p) => { if (p.goals > 0) list.push({ ...p, clubId: cid }); }));
  return list.sort((a, b) => b.goals - a.goals || b.assists - a.assists || a.apps - b.apps).slice(0, limit);
}

/* ==========================================================================
   ZPRÁVY
   ========================================================================== */

function addMsg(g, type, title, body, extra = {}) {
  g.inbox.unshift({ id: uid(), season: g.season, round: g.round, date: g.date || null, type, title, body, read: false, ...extra });
  if (g.inbox.length > 80) {
    // nejdřív mizí nejstarší vyřízené zprávy – čekající rozhodnutí (smlouvy, nabídky, tiskovky) zůstávají
    const keep = (m) => (m.youthDec && m.youthDec.status === 'pending') || (m.job && m.job.status === 'pending') || (m.offer && m.offer.status === 'pending') || (m.press && m.press.status === 'pending');
    for (let i = g.inbox.length - 1; i >= 0 && g.inbox.length > 80; i--) if (!keep(g.inbox[i])) g.inbox.splice(i, 1);
  }
}

/* ==========================================================================
   PŘESTUPNÍ TRH
   ========================================================================== */

function userTierMean(g) { return lgStats(userLeague(g)).mean; }

function marketFree(g, used) {
  const pos = pick(['BR', 'OBR', 'OBR', 'ZÁL', 'ZÁL', 'ÚTO', 'ÚTO']);
  const young = rnd() < 0.35;
  const t = userTierMean(g);
  const p = makePlayer(pos, young ? rand(t - 9, t) : rand(t - 6, t + 5), used, { age: young ? randInt(18, 21) : randInt(29, 34), ...natPick(userNation(g), 0.75) });
  p.wage = Math.round((p.wage * 1.25) / 100) * 100;
  return { id: uid(), player: p, source: 'free', clubId: null, sourceName: 'Volný hráč', price: 0 };
}

function marketLeague(g, taken) {
  const myTier = LEAGUE_BY_ID[userLeague(g)].tier;
  const ai = Object.keys(g.players).filter((id) => id !== g.clubId && id !== g.reserveId && g.clubs[id] && clubNation(id) === userNation(g) && Math.abs(tierOf(g, id) - myTier) <= 1);
  if (!ai.length) return null;
  for (let tries = 0; tries < 30; tries++) {
    const cid = pick(ai);
    const squad = g.players[cid];
    if (squad.length <= 18) continue;
    const cands = squad.filter((p) => p.injury === 0 && !taken.has(p.id));
    if (!cands.length) continue;
    const p = pick(cands);
    taken.add(p.id);
    const mult = tierOf(g, cid) < myTier ? rand(1.3, 1.7) : rand(1.1, 1.4);
    return { id: uid(), player: clone(p), source: 'league', clubId: cid, sourceName: `${CLUB_BY_ID[cid].name} (${LEAGUE_BY_ID[g.clubs[cid].lg].short})`, price: Math.max(10000, Math.round((p.value * mult) / 10000) * 10000) };
  }
  return null;
}

function marketAbroad(g, used) {
  const uc = userNation(g);
  const t = userTierMean(g);
  const lo = t - 4; const hi = t + 11;
  const pos = pick(['BR', 'OBR', 'OBR', 'ZÁL', 'ZÁL', 'ÚTO', 'ÚTO']);
  const cands = Object.keys(g.clubs).filter((id) => clubNation(id) !== uc && !RESERVE_PARENT[id] && !EURO_SQUADS[id] && !REAL_SQUADS[id] && !WORLD_STARS[id] && g.clubs[id].str >= lo - 1 && g.clubs[id].str <= hi + 2);
  const src = cands.length ? pick(cands) : null;
  if (!src) {
    const f = pick(FOREIGN);
    const p = makePlayer(pos, rand(lo, hi), used, { first: f.first, last: f.last, nat: f.country });
    return { id: uid(), player: p, source: 'abroad', clubId: null, sourceName: `${f.club} (${f.country})`, price: Math.max(10000, Math.round((p.value * rand(1.15, 1.5)) / 10000) * 10000) };
  }
  const cc = clubNation(src);
  const p = makePlayer(pos, 0, used, { ...natPick(cc, 0.75), ovr: Math.round(clamp(rand(lo, hi), g.clubs[src].str - 8, g.clubs[src].str + 4)) });
  return { id: uid(), player: p, source: 'abroad', clubId: null, sourceName: `${CLUB_BY_ID[src].name} (${countryName(cc)})`, price: Math.max(10000, Math.round((p.value * rand(1.15, 1.5)) / 10000) * 10000) };
}

function generateMarket(g) {
  const used = allNames(g);
  const taken = new Set();
  const entries = [];
  for (let i = 0; i < 3; i++) entries.push(marketFree(g, used));
  for (let i = 0; i < 5; i++) { const e = marketLeague(g, taken); if (e) entries.push(e); }
  for (let i = 0; i < 4; i++) entries.push(marketAbroad(g, used));
  priceEntries(g, entries);
  return entries.sort((a, b) => b.player.ovr - a.player.ovr);
}

function refreshMarket(g) {
  g.market = g.market.filter((e) => e.source !== 'league' || g.players[e.clubId].some((p) => p.id === e.player.id));
  const drop = new Set(shuffle(g.market).slice(0, 4).map((e) => e.id));
  g.market = g.market.filter((e) => !drop.has(e.id));
  const used = allNames(g);
  const taken = new Set(g.market.map((e) => e.player.id));
  while (g.market.length < 12) {
    const r = rnd();
    const e = r < 0.25 ? marketFree(g, used) : r < 0.65 ? marketLeague(g, taken) : marketAbroad(g, used);
    if (e) g.market.push(e);
  }
  priceEntries(g, g.market);
  g.market.sort((a, b) => b.player.ovr - a.player.ovr);
}

function buyPlayer(g, entryId) {
  const e = g.market.find((x) => x.id === entryId);
  if (!e) return { error: 'Hráč už není k dispozici.' };
  const squad = g.players[g.clubId];
  if (squad.length >= MAX_SQUAD) return { error: `Kádr je plný (maximálně ${MAX_SQUAD} hráčů). Nejdřív někoho prodej.` };
  const tw = transferWindow(g);
  if (e.price > 0 && !tw.open) return { error: `Přestupní okno je zavřené. ${tw.text}` };
  if (g.budget && e.price > g.budget.transfer) return { error: `Přestupní částka převyšuje přestupový rozpočet (${fmtMoney(g.budget.transfer)}). Peníze můžeš přesunout z mzdového rozpočtu v sekci Klub a finance.` };
  if (g.budget && wageBill(g) + e.player.wage > g.budget.wage) return { error: `Plat ${fmtMoney(e.player.wage)} týdně se nevejde do mzdového rozpočtu (volno ${fmtMoney(Math.max(0, g.budget.wage - wageBill(g)))}). Uprav rozdělení rozpočtu v sekci Klub a finance.` };
  if (g.balance < e.price) return { error: 'V klubové pokladně není dost peněz.' };
  let p;
  if (e.source === 'league' || e.source === 'loan') {
    const src = g.players[e.clubId];
    const idx = src.findIndex((x) => x.id === e.player.id);
    if (idx < 0) { g.market = g.market.filter((x) => x.id !== entryId); return { error: 'Hráč mezitím změnil klub.' }; }
    p = src.splice(idx, 1)[0];
    if (e.loan) p.loan = { from: e.clubId, season: g.season, w: p.wage };
    p.wage = e.player.wage;
    refillSquad(g, e.clubId);
  } else p = clone(e.player);
  p.morale = Math.max(p.morale, 72);
  p.fitness = Math.max(p.fitness, 88);
  p.bench = 0;
  squad.push(p);
  g.balance -= e.price;
  if (g.budget) g.budget.transfer = Math.max(0, g.budget.transfer - e.price);
  finAdd(g, 'tout', e.price);
  g.souhra = clamp((g.souhra ?? 55) - (isSpec(g, 'taktik') ? 1.5 : 3), 20, 100);
  g.market = g.market.filter((x) => x.id !== entryId);
  addMsg(g, 'prestupy', `Nová posila: ${p.name}`, `${p.name} (${POS_LABEL[p.pos].toLowerCase()}, ${p.age} let, OVR ${p.ovr}) podepsal smlouvu. ${e.loan ? `Přichází na hostování z klubu ${CLUB_BY_ID[e.clubId] ? CLUB_BY_ID[e.clubId].name : ''} do konce sezóny${e.price ? ` (poplatek ${fmtFull(e.price)})` : ''}.` : e.price ? `Přestupní částka: ${fmtFull(e.price)}.` : 'Přišel jako volný hráč bez odstupného.'} Týdenní plat: ${fmtFull(p.wage)}.\n\nZařaď ho do sestavy nebo na lavičku v záložce Kádr a taktika.`);
  return { ok: `${p.name} je novou posilou týmu!` };
}

function sellPlayer(g, playerId, price, toClubId = null) {
  const tw = transferWindow(g);
  if (!tw.open) return { error: `Přestupní okno je zavřené. ${tw.text}` };
  const squad = g.players[g.clubId];
  const p = squad.find((x) => x.id === playerId);
  if (!p) return { error: 'Hráč nenalezen.' };
  if (p.loan) return { error: `${p.name} je u nás jen na hostování – prodat ho nelze.` };
  if (squad.length <= MIN_SQUAD) return { error: `V kádru musí zůstat alespoň ${MIN_SQUAD} hráčů.` };
  if (p.pos === 'BR' && squad.filter((x) => x.pos === 'BR').length <= 1) return { error: 'Nemůžeš prodat posledního brankáře.' };
  g.players[g.clubId] = squad.filter((x) => x.id !== playerId);
  g.lineup = g.lineup.map((id) => (id === playerId ? null : id));
  g.bench = g.bench.filter((id) => id !== playerId);
  let dest;
  const candidates = Object.keys(g.players).filter((id) => id !== g.clubId && g.clubs[id] && g.players[id].length < 28 && Math.abs(tierOf(g, id) - tierOf(g, g.clubId)) <= 1);
  const buyerId = toClubId && g.players[toClubId] ? toClubId : !toClubId && candidates.length && rnd() < 0.6 ? pick(candidates) : null;
  if (buyerId) { p.morale = 70; p.bench = 0; g.players[buyerId].push(p); dest = CLUB_BY_ID[buyerId].name; } else { const f = pick(FOREIGN); dest = toClubId ? CLUB_BY_ID[toClubId].name : `${f.club} (${f.country})`; }
  g.balance += price;
  if (g.budget) g.budget.transfer += Math.round(price * 0.75);
  finAdd(g, 'tin', price);
  repairLineup(g);
  g.inbox.forEach((m) => { if (m.offer && m.offer.playerId === playerId && m.offer.status === 'pending') m.offer.status = 'expired'; });
  g.market = g.market.filter((e) => e.player.id !== playerId);
  addMsg(g, 'prestupy', `${p.name} odchází`, `${p.name} přestoupil do klubu ${dest}. Do pokladny přibylo ${fmtFull(price)}.${g.budget ? ` Přestupový rozpočet se navýšil o ${fmtFull(Math.round(price * 0.75))}.` : ''}`);
  return { ok: `${p.name} prodán za ${fmtMoney(price)}.` };
}

function respondOffer(g, msgId, accept) {
  const m = g.inbox.find((x) => x.id === msgId);
  if (!m || !m.offer || m.offer.status !== 'pending') return { error: 'Nabídka už neplatí.' };
  m.read = true;
  if (!accept) {
    m.offer.status = 'declined';
    return { ok: 'Nabídku jsi odmítl.' };
  }
  const res = sellPlayer(g, m.offer.playerId, m.offer.amount, m.offer.clubId);
  if (res.error) return res;
  const msg = g.inbox.find((x) => x.id === msgId);
  if (msg) msg.offer.status = 'accepted';
  return res;
}

function maybeOffer(g, force = false) {
  if (!force && rnd() > 0.16) return null;
  if (!transferWindow(g).open) return null;
  const squad = g.players[g.clubId].filter((p) => p.injury === 0);
  if (squad.length <= MIN_SQUAD) return null;
  const p = weightedPick(squad, (x) => Math.pow(1.12, x.ovr - 60) * (x.age <= 25 ? 1.5 : 1) * (x.listed ? 6 : 1));
  if (!p || p.loan || g.inbox.some((m) => m.offer && m.offer.status === 'pending' && m.offer.playerId === p.id)) return null;
  const uc = userNation(g);
  const myTier = tierOf(g, g.clubId);
  const dom = Object.keys(g.players).filter((id) => id !== g.clubId && id !== g.reserveId && g.clubs[id] && clubNation(id) === uc && tierOf(g, id) <= myTier && tierOf(g, id) >= myTier - 1 && clubStrength(g, id) >= p.ovr - 6);
  const abroad = p.ovr >= 58 ? Object.keys(g.clubs).filter((id) => clubNation(id) !== uc && !RESERVE_PARENT[id] && g.clubs[id].str >= p.ovr + 1 && g.clubs[id].str <= p.ovr + 13) : [];
  const pool = [...dom, ...shuffle(abroad).slice(0, Math.max(2, Math.ceil(dom.length / 2)))].filter((id) => clubCanAfford(id, p));
  if (!pool.length) return null;
  const bid = pick(pool);
  const buyer = CLUB_BY_ID[bid];
  const foreign = clubNation(bid) !== uc;
  const amount0 = Math.max(10000, Math.round((p.value * rand(foreign ? 1.15 : 1.0, foreign ? 1.7 : 1.45)) / 10000) * 10000);
  const amount = buyer.tb !== undefined ? Math.max(10000, Math.min(amount0, Math.floor(buyer.tb / 10000) * 10000)) : amount0;
  const expDate = addDays(g.date || seasonStartISO(g), 5);
  addMsg(g, 'nabidka', `Nabídka na hráče: ${p.name}`, `${buyer.name}${foreign ? ` (${countryName(clubNation(bid))})` : ''} projevil zájem o hráče ${p.name} (${POS_LABEL[p.pos].toLowerCase()}, ${p.age} let, OVR ${p.ovr}, tržní hodnota ${fmtFull(p.value)}).\n\nNabízí ${fmtFull(amount)}. Nabídka platí do ${fmtDateCz(expDate)}.\n\nMůžeš ji přijmout, odmítnout, nebo zkusit vyjednat vyšší částku. Při přehnaném požadavku ale může klub od jednání odstoupit.`, { imp: true, offer: { playerId: p.id, clubId: bid, amount, status: 'pending', expires: 999, expDate } });
  return g.inbox[0].id;
}

/* ==========================================================================
   ZÁPASOVÝ ENGINE
   ========================================================================== */

const emptyStats = () => ({ poss: 0, shots: 0, onTarget: 0, corners: 0, fouls: 0, yellow: 0, red: 0, xg: 0 });
const active = (T) => T.onPitch.filter((e) => !e.sentOff);

function toMatchEntry(p, slot) {
  return { id: p.id, name: p.name, pos: p.pos, age: p.age, ovr: p.ovr, fitness: p.fitness, morale: p.morale, sh: p.sh ?? 85, slot, yellow: 0, sentOff: false, straightRed: false, injured: false, injuryWeeks: 0, goals: 0, assists: 0, subIn: false, sd: p.sd, h: p.h, ft: p.ft, np: p.np, vs: p.vs, pk: p.pk ? { ...p.pk } : undefined, nat: p.nat, tr: p.tr || [], at: playerAttrs(p), ...(p.look ? { look: p.look } : {}), ...(p.avk ? { avk: p.avk } : {}) };
}

function buildMatchTeam(g, clubId) {
  const club = CLUB_BY_ID[clubId];
  const squad = g.players[clubId];
  const byId = Object.fromEntries(squad.map((p) => [p.id, p]));
  const isUser = clubId === g.clubId;
  let formation; let style; let lineup; let bench;
  if (isUser) { formation = g.formation; style = g.style; lineup = g.lineup; bench = g.bench; } else {
    formation = g.aiTactics[clubId].formation;
    style = g.aiTactics[clubId].style;
    ({ lineup, bench } = autoLineup(squad, formation));
    if (clubId === g.reserveId) ({ lineup, bench } = rtPlace(squad, formation, { lineup, bench }));
  }
  if (isUser) syncCustom(g);
  const slots = fslots(formation);
  const onPitch = [];
  lineup.forEach((id, i) => { const p = byId[id]; if (p) onPitch.push({ ...toMatchEntry(p, slots[i].pos), role: slots[i].role, sx: slots[i].x, sy: slots[i].y }); });
  const benchE = bench.map((id) => byId[id]).filter((p) => p && isAvailable(p)).map((p) => toMatchEntry(p, null));
  if (!isUser) { const s = aiSharp(g); onPitch.forEach((e) => { e.sh = s; }); benchE.forEach((e) => { e.sh = s; }); }
  return { clubId, name: club.name, nick: club.nick, short: club.short, formation, style, onPitch, bench: benchE, out: [], subs: 0, isUser, coh: isUser ? cohFactor(g) : 1, prep: isUser ? trainPrep(g) : null, mgr: isUser && g.manager ? g.manager.spec : null, tac: isUser ? { ...DEFAULT_TAC, ...(g.tac || {}) } : aiTac(style) };
}

function teamPowers(T) {
  const act = active(T);
  const pw = linePowers(act.map((e) => ({ p: e, slot: e.slot, factor: e.injured ? 0.3 : 1 })));
  const hard = act.filter((e) => hasT(e, 'tvrdy') && e.slot !== 'ÚTO').length;
  const makers = act.filter((e) => hasT(e, 'tvurce')).length;
  const defs = act.filter((e) => e.slot === 'OBR');
  const antic = defs.length ? defs.reduce((s, e) => s + AT(e).ant - e.ovr, 0) / defs.length : 0;
  pw.def *= 1 + Math.min(0.05, hard * 0.015) + clamp(antic / 400, -0.015, 0.015);
  pw.mid *= 1 + Math.min(0.06, makers * 0.02);
  let toAtt = 0; let toDef = 0;
  act.forEach((e) => {
    if (e.sy === undefined || e.injured) return;
    const r = effRating(e, e.slot);
    if (e.slot === 'ZÁL' && e.sy < 36) toAtt += r * 0.25;
    if (e.slot === 'ZÁL' && e.sy >= 50) toDef += r * 0.25;
    if (e.slot === 'OBR' && e.sy < 60) toAtt += r * 0.15;
  });
  pw.att += toAtt; pw.def += toDef; pw.mid = Math.max(pw.mid * 0.5, pw.mid - (toAtt + toDef) * 0.9);
  if (T.coh && T.coh !== 1) { pw.att *= T.coh; pw.def *= T.coh; pw.mid *= T.coh; }
  if (T.prep) { pw.att *= T.prep.att || 1; pw.def *= T.prep.def || 1; }
  return pw;
}

function teamAvg(T) {
  const a = active(T);
  return a.length ? a.reduce((s, e) => s + effRating(e, e.slot), 0) / a.length : 0;
}

function pushEvent(m, kind, side, text, data = null) {
  if (m.silent) return;
  m.events.push({ id: m.events.length + 1, minute: m.minute, extra: m.extra || 0, tick: m.tick ?? m.minute, kind, side, text, ...(data || {}) });
}

/* ---- Živé hodnocení, nastavený čas, pokyny od postranní čáry ---- */
const mTick = (m) => (m.tick ?? m.minute);
const clockOf = (m) => (m.extra ? `${m.minute}+${m.extra}′` : `${m.minute}′`);
const evClock = (e) => (e.extra ? `${e.minute}+${e.extra}′` : `${e.minute}′`);
const ratingOf = (e) => clamp(e.rt ?? 6.5, 3, 10);
function rate(m, e, d) {
  if (!e || m.silent) return;
  e.rt = Math.round(clamp((e.rt ?? 6.5) + d, 3, 10) * 100) / 100;
}
const SHOUTS = {
  povzbudit: { label: 'Povzbudit', desc: 'Morálka +, větší nasazení', att: 1.03, def: 1.03, mid: 1.02, drain: 1.05, poss: 0, morale: 6, text: (n) => `${n}: trenér od postranní čáry povzbuzuje své hráče – tým dostal novou energii.` },
  zatlacit: { label: 'Zatlačit', desc: 'Víc hráčů do útoku, rychlejší únava', att: 1.08, def: 0.95, mid: 1.03, drain: 1.25, poss: 0.01, morale: 2, text: (n) => `${n}: trenér žene tým dopředu – zatlačit soupeře do vápna!` },
  zklidnit: { label: 'Zklidnit hru', desc: 'Držet míč, ubrat tempo a šetřit síly', att: 0.94, def: 1.05, mid: 1.04, drain: 0.85, poss: 0.03, morale: 0, text: (n) => `${n}: trenér gesty uklidňuje hru – držet míč a nepouštět soupeře do brejků.` },
};
const shoutOn = (m, T) => (T.shout && T.shout.until > mTick(m) ? SHOUTS[T.shout.k] : null);
function doShout(m, side, k) {
  const T = m.teams[side]; const S = SHOUTS[k];
  if (!S || m.status === 'finished') return false;
  if (shoutOn(m, T)) return false;
  T.shout = { k, until: mTick(m) + 10 };
  active(T).forEach((e) => { e.morale = clamp((e.morale ?? 60) + S.morale, 0, 100); });
  pushEvent(m, 'shout', side, S.text(T.nick));
  return true;
}
function numberTeam(T) {
  let n = 2;
  const avg = T.onPitch.reduce((s, e) => s + e.ovr, 0) / Math.max(1, T.onPitch.length);
  T.onPitch.forEach((e) => { e.num = e.slot === 'BR' ? 1 : n++; e.rt = Math.round((6.5 + clamp((e.ovr - avg) / 60, -0.25, 0.25)) * 100) / 100; });
  n = Math.max(n, 12);
  T.bench.forEach((e) => { e.num = n++; });
}
function addedTime(m, half) {
  const ev = m.events.filter((e) => (half === 1 ? e.minute <= 45 : e.minute > 45));
  const cnt = (k) => ev.filter((e) => e.kind === k).length;
  const x = cnt('goal') * 0.55 + cnt('sub') * 0.3 + cnt('injury') * 1.1 + (cnt('yellow') + cnt('red')) * 0.2;
  return clamp(Math.round((half === 1 ? 1 : 2.2) + x + rnd() * 1.6), half === 1 ? 1 : 2, half === 1 ? 5 : 8);
}

function createMatch(g, f, silent = false) {
  const home = buildMatchTeam(g, f.home);
  const away = buildMatchTeam(g, f.away);
  if (f.kind === 'fr' || f.kind === 'pre') { home.maxSubs = 9; away.maxSubs = 9; }
  const m = {
    fixtureId: f.id, round: g.round, homeId: f.home, awayId: f.away, euro: !!f.euro, euroLabel: f.label || null, xkind: f.kind || null, neutral: !!f.neutral,
    userSide: f.home === g.clubId ? 'home' : f.away === g.clubId ? 'away' : null,
    minute: 0, status: 'live', paused: false, silent, instant: false,
    score: { home: 0, away: 0 }, stats: { home: emptyStats(), away: emptyStats() },
    teams: { home, away }, events: [], goals: [], alert: null,
    strength: { home: teamAvg(home), away: teamAvg(away) },
  };
  numberTeam(home); numberTeam(away);
  Object.assign(m, { tick: 0, extra: 0, added: {} });
  pushEvent(m, 'whistle', null, `Úvodní hvizd! ${home.name} – ${away.name}. Dějiště: ${CLUB_BY_ID[f.home].stadium}.`);
  return m;
}

function bestBenchFor(T, slot) {
  if (!T.bench.length) return null;
  return T.bench.reduce((b, e) => (effRating(e, slot) > effRating(b, slot) ? e : b));
}

function doSub(m, side, outId, inId) {
  const T = m.teams[side];
  if (T.subs >= (T.maxSubs || MAX_SUBS) || m.status === 'finished') return false;
  const oi = T.onPitch.findIndex((e) => e.id === outId);
  const bi = T.bench.findIndex((e) => e.id === inId);
  if (oi < 0 || bi < 0) return false;
  const out = T.onPitch[oi];
  if (out.sentOff) return false;
  const inn = T.bench[bi];
  let slot = out.slot;
  if (inn.pos === 'BR' && !T.onPitch.some((e) => !e.sentOff && e.slot === 'BR' && e.id !== out.id)) slot = 'BR';
  inn.slot = slot;
  inn.role = slot === out.slot ? out.role : 'BR';
  inn.sx = slot === out.slot ? out.sx : 50;
  inn.sy = slot === out.slot ? out.sy : 89;
  inn.subIn = true;
  inn.inMin = m.minute || 0;
  out.outMin = m.minute || 0;
  T.onPitch.splice(oi, 1, inn);
  T.bench.splice(bi, 1);
  T.out.push(out);
  T.subs += 1;
  pushEvent(m, 'sub', side, `Střídání (${T.nick}): na hřiště přichází ${inn.name}, odchází ${out.name}.`);
  if (m.alert && out.injured) m.alert = null;
  return true;
}

function changeTactics(m, side, formation, style, tac = null) {
  const T = m.teams[side];
  if ((!formation || formation === T.formation) && (!style || style === T.style) && !tac) return;
  if (formation && formation !== T.formation) {
    const act = active(T);
    const map = reassignSlots(act, formation);
    const slots = fslots(formation).map((s) => ({ ...s, used: false }));
    act.forEach((e) => {
      e.slot = map.get(e.id);
      const s = slots.find((x) => !x.used && x.pos === e.slot);
      if (s) { s.used = true; e.role = s.role; e.sx = s.x; e.sy = s.y; }
    });
    T.formation = formation;
  }
  if (style) { T.style = style; if (!T.isUser) T.tac = aiTac(style); }
  if (tac) T.tac = { ...tacOf(T), ...tac };
  pushEvent(m, 'tactic', side, tac && !formation && !style ? `${T.nick} upravuje taktické pokyny.` : `${T.nick} mění taktiku: ${formationLabel(T.formation)}, ${STYLES[T.style].label.toLowerCase()} styl.`);
}

/* Potvrzení plánu z taktického okna: střídání, přeskupení hráčů, rozestavení i pokyny najednou. */
function applyMatchPlan(m, side, plan) {
  const T = m.teams[side];
  if (!plan || !T || m.status === 'finished') return { subs: 0, changed: false };
  let subs = 0;
  (plan.subs || []).forEach((s) => { if (doSub(m, side, s.out, s.in)) subs += 1; });
  let moved = false;
  const pos = plan.pos || {};
  T.onPitch.forEach((e) => {
    const p = pos[e.id];
    if (!p || e.sentOff) return;
    if (p.slot !== e.slot || p.sx !== e.sx || p.sy !== e.sy) moved = true;
    e.slot = p.slot; e.role = p.role; e.sx = p.sx; e.sy = p.sy;
  });
  const parts = [];
  if (plan.formation && plan.formation !== T.formation) { T.formation = plan.formation; parts.push(`rozestavení ${formationLabel(T.formation)}`); } else if (moved) parts.push('přeskupení hráčů');
  if (plan.style && plan.style !== T.style && STYLES[plan.style]) { T.style = plan.style; parts.push(`mentalita ${mentalityLabel(T.style).toLowerCase()}`); }
  if (plan.tac) {
    const t0 = tacOf(T);
    if (Object.keys(plan.tac).some((k) => plan.tac[k] !== t0[k])) { T.tac = { ...t0, ...plan.tac }; parts.push('nové pokyny k tempu a presinku'); }
  }
  if (parts.length) pushEvent(m, 'tactic', side, `${T.nick} upravuje taktiku: ${parts.join(', ')}.`);
  return { subs, changed: subs > 0 || parts.length > 0 };
}

function aiManage(m, side) {
  const T = m.teams[side];
  if (T.isUser && !m.instant) return;
  const inj = T.onPitch.find((e) => e.injured && !e.sentOff);
  if (inj && T.subs < (T.maxSubs || MAX_SUBS)) { const rep = bestBenchFor(T, inj.slot); if (rep) doSub(m, side, inj.id, rep.id); }
  const hasGK = T.onPitch.some((e) => !e.sentOff && e.slot === 'BR');
  if (!hasGK && T.subs < (T.maxSubs || MAX_SUBS)) {
    const gk = T.bench.find((e) => e.pos === 'BR');
    const weakest = active(T).filter((e) => e.slot !== 'BR').sort((a, b) => effRating(a, a.slot) - effRating(b, b.slot))[0];
    if (gk && weakest) doSub(m, side, weakest.id, gk.id);
  }
  if (T.isUser) return;
  if (m.minute >= 58 && T.subs < (T.maxSubs || MAX_SUBS) && rnd() < 0.12) {
    const tired = active(T).filter((e) => e.slot !== 'BR').sort((a, b) => a.fitness - b.fitness)[0];
    if (tired && tired.fitness < 72) {
      const rep = bestBenchFor(T, tired.slot);
      if (rep && rep.ovr >= tired.ovr - 10) doSub(m, side, tired.id, rep.id);
    }
  }
  const diff = m.score[side] - m.score[other(side)];
  if (m.minute === 70 && diff < 0 && T.style !== 'att') changeTactics(m, side, null, 'att');
  if (m.minute === 80 && diff === 1 && T.style !== 'def') changeTactics(m, side, null, 'def');
  if (!m.silent && !T.shout && m.minute >= 72 && diff < 0 && rnd() < 0.08) doShout(m, side, 'zatlacit');
  if (!m.silent && !T.shout && m.minute >= 80 && diff > 0 && rnd() < 0.06) doShout(m, side, 'zklidnit');
}

const HEAD_GOAL_T = [
  (d) => `GÓÓÓL! ${d.p} se vznesl nad obránce a hlavou to tam poslal!`,
  (d) => `Hlavička a gól! ${d.p} zakončil centr přesně k tyči.`,
  (d) => `GÓL! Po centru stoupl nejvýš ${d.p} a brankář neměl šanci.`,
];
const LONG_GOAL_T = [
  (d) => `PARÁDA! ${d.p} to zkusil z dálky a míč skončil v šibenici!`,
  (d) => `GÓÓÓL z 25 metrů! ${d.p} vypálil a brankář jen bezmocně sledoval.`,
  (d) => `Dělovka z dálky a gól! ${d.p} si to připravil a nekompromisně zakončil.`,
];
function scoreGoal(m, side, shooter, assist, pen, text, extra = {}) {
  m.score[side] += 1;
  shooter.goals += 1;
  if (assist) assist.assists += 1;
  m.goals.push({ minute: m.minute, extra: m.extra || 0, tick: m.tick ?? m.minute, side, playerId: shooter.id, name: shooter.name, assist: assist ? assist.name : null, pen });
  rate(m, shooter, pen ? 0.75 : 1.1); rate(m, assist, 0.65);
  active(m.teams[side]).forEach((e) => { if (e !== shooter && e !== assist) rate(m, e, 0.05); });
  active(m.teams[other(side)]).forEach((e) => rate(m, e, e.slot === 'BR' ? -0.35 : e.slot === 'OBR' ? -0.14 : -0.04));
  const T = m.teams[side];
  const base = text || tpl(extra.hdr ? HEAD_GOAL_T : extra.ls ? LONG_GOAL_T : GOAL_T, { p: shooter.name, t: T.nick });
  pushEvent(m, 'goal', side, `${base}${assist ? ` ${extra.hdr ? 'Centr' : 'Asistence'}: ${assist.name}.` : ''} Stav ${m.score.home}:${m.score.away}.`, { p: shooter.id, a: assist ? assist.id : null, pen, ...extra });
}

function onSentOff(m, side, pl) {
  const T = m.teams[side];
  if (!T.isUser || m.silent || m.instant) return;
  if (pl.slot === 'BR' && T.subs < (T.maxSubs || MAX_SUBS) && T.bench.some((e) => e.pos === 'BR')) {
    m.paused = true;
    m.alert = { kind: 'red', text: `Vyloučen brankář ${pl.name}! Stáhni hráče z pole a pošli do branky náhradního gólmana.` };
  } else m.alert = { kind: 'red', text: `${pl.name} byl vyloučen – tým dohrává v oslabení.` };
}

function giveYellow(m, side, pl, reason) {
  const T = m.teams[side];
  pl.yellow += 1;
  rate(m, pl, pl.yellow >= 2 ? -1.1 : -0.35);
  m.stats[side].yellow += 1;
  if (pl.yellow >= 2) {
    pl.sentOff = true;
    pl.outMin = m.minute || 0;
    m.stats[side].red += 1;
    pushEvent(m, 'red', side, `Druhá žlutá a tím i červená! ${pl.name} (${T.nick}) musí opustit hřiště.`, { p: pl.id });
    onSentOff(m, side, pl);
  } else pushEvent(m, 'yellow', side, `Žlutá karta: ${pl.name} (${T.nick}) za ${reason}.`, { p: pl.id });
}

function giveRed(m, side, pl) {
  const T = m.teams[side];
  pl.sentOff = true;
  pl.outMin = m.minute || 0;
  pl.straightRed = true;
  rate(m, pl, -1.4);
  m.stats[side].red += 1;
  pushEvent(m, 'red', side, `Červená karta! ${pl.name} (${T.nick}) byl vyloučen za surový zákrok.`, { p: pl.id });
  onSentOff(m, side, pl);
}

const INV_GOAL_T = [
  (d) => `GÓÓÓL! ${d.p} si navedl míč z křídla do středu a zavěsil k tyči!`,
  (d) => `Typický zásek do středu a rána – ${d.p} skóruje!`,
];
const COUNTER_GOAL_T = [
  (d) => `GÓL z protiútoku! ${d.p} dokončil bleskovou akci týmu ${d.t}!`,
  (d) => `Rychlý brejk a gól! ${d.p} nedal brankáři šanci.`,
];
function isNatSide(e) { return (e.role === 'LK' || e.role === 'LO') ? (e.ft === 'L' || e.ft === 'O') : (e.role === 'PK' || e.role === 'PO') ? (e.ft === 'P' || e.ft === 'O') : false; }
function isInverted(e) { return (e.role === 'LK' && e.ft === 'P') || (e.role === 'PK' && e.ft === 'L'); }

// vyložená (velká) šance: vysoké xG z bližší vzdálenosti – podle ní se při zrychleném přenosu zpomaluje i u střel mimo branku
const BIG_XG = 0.3;

function resolveShot(m, side, mode = null) {
  const T = m.teams[side]; const O = m.teams[other(side)];
  const t = tacOf(T); const o = tacOf(O);
  const act = active(T);
  if (!act.length) return;
  const field = act.filter((e) => e.slot !== 'BR');
  const pool = field.length ? field : act;
  const roleW = (e, table, fallback) => (e.role ? table[e.role] : fallback[e.slot]) || 1;
  const assist = pool.length > 1 && rnd() < (mode === 'counter' ? 0.85 : 0.74) ? weightedPick(pool, (e) => { const a = AT(e); return roleW(e, ASSIST_ROLE, ASSIST_W) * Math.pow((a.pas * 0.6 + a.dec * 0.4) / 70, 2) * (hasT(e, 'tvurce') ? 1.8 : 1) * (hasT(e, 'centr') ? 1.3 : 1) * (hasT(e, 'sobec') ? 0.55 : 1) * (isNatSide(e) ? 1.2 : 1) * (e.injured ? 0.3 : 1); }) : null;
  let pCross = 0;
  if (assist && mode !== 'counter') {
    pCross = 0.1 + (hasT(assist, 'centr') ? 0.3 : 0) + clamp((AT(assist).cro - 60) / 150, 0, 0.2) + (t.width - 50) / 250 + Math.max(0, t.passing - 50) / 400 + (o.line < 40 ? 0.05 : 0);
    if (isNatSide(assist)) pCross += 0.12;
    else if (isInverted(assist)) pCross -= 0.08;
    pCross = clamp(pCross, 0.02, 0.75);
  }
  const cross = rnd() < pCross;
  const cands = pool.filter((e) => !assist || e.id !== assist.id);
  const shooters = cands.length ? cands : pool;
  const central = (e) => ['SZ', 'OZ', 'ÚT'].includes(e.role);
  const shooter = cross
    ? weightedPick(shooters, (e) => ({ 'ÚTO': 3, 'ZÁL': 1.2, OBR: 0.8 }[e.slot] || 0.1) * Math.pow(AT(e).hea / 65, 2.2) * (hasT(e, 'vzduch') ? 1.8 : 1) * (e.injured ? 0.2 : 1))
    : weightedPick(shooters, (e) => roleW(e, SHOOT_ROLE, SHOOT_W) * Math.pow(AT(e).fin / 65, 2) * (hasT(e, 'dalka') ? 1.35 : 1) * (hasT(e, 'sobec') ? 1.3 : 1) * (hasT(e, 'klicky') ? 1.15 : 1) * (isInverted(e) ? 1.3 : 1) * (central(e) && t.width < 40 ? 1.2 : 1) * (mode === 'counter' ? Math.pow(AT(e).pac / 65, 1.5) : 1) * (e.injured ? 0.2 : 1));
  if (!shooter) return;
  const sa = AT(shooter);
  if (!cross && mode !== 'press') {
    const offP = (hasT(shooter, 'ofsajd') ? 0.17 : 0) + (o.line >= 60 ? (o.line - 55) / 300 : 0);
    if (rnd() < offP) {
      pushEvent(m, 'offside', side, o.line >= 60 && !hasT(shooter, 'ofsajd') ? `${O.nick} vysunul obranu a chytil ${shooter.name} do ofsajdové pasti.` : `${shooter.name} už byl sám před brankou, ale praporek jde nahoru – ofsajd.`, { p: shooter.id, a: assist ? assist.id : null });
      rate(m, shooter, -0.08);
      return;
    }
  }
  const inv = !cross && isInverted(shooter);
  const ls = !cross && mode !== 'counter' && rnd() < (hasT(shooter, 'dalka') ? 0.5 : inv ? 0.3 : shooter.slot === 'ZÁL' ? 0.18 : shooter.slot === 'OBR' ? 0.3 : 0.06) + (o.line < 40 ? 0.08 : 0);
  const gk = active(O).find((e) => e.slot === 'BR');
  const skill = cross ? sa.hea : ls ? (sa.fin * 0.7 + sa.str * 0.3) : (sa.fin * 0.75 + sa.fir * 0.25);
  const sEff = (effRating(shooter, shooter.slot) * 0.55 + skill * 0.45) * (shooter.injured ? 0.4 : 1);
  const gEff = gk ? effRating(gk, 'BR') * (gk.injured ? 0.4 : 1) : 25;
  m.stats[side].shots += 1;
  const throughBall = !cross && !ls && o.line > 55 ? ((o.line - 55) / 150) * clamp((sa.pac - 60) / 30, 0, 1) : 0;
  const onT = clamp(0.37 + (sEff - gEff) / 160 + (50 - t.passing) / 1600 + (mode ? 0.05 : 0), 0.22, 0.62) * (ls ? 0.78 : 1) * (cross ? 0.86 : 1);
  const extra = { hdr: cross || undefined, ls: ls || undefined, inv: inv || undefined, ca: mode || undefined };
  const xgP = clamp(0.25 * Math.pow(sEff / gEff, 1.05), 0.08, 0.58) * (ls ? 0.6 : 1) * (cross ? 1.05 : 1) * (1 + throughBall) * (mode === 'counter' ? 1.18 : mode === 'press' ? 1.1 : 1);
  m.stats[side].xg = (m.stats[side].xg || 0) + onT * xgP;
  if (!ls && xgP >= BIG_XG) extra.big = true;
  if (rnd() < onT) {
    m.stats[side].onTarget += 1;
    const pg = clamp(0.25 * Math.pow(sEff / gEff, 1.05), 0.08, 0.58) * (ls ? 0.6 : 1) * (cross ? 1.05 : 1) * (hasT(shooter, 'klicky') && !ls && !cross ? 1.06 : 1) * (hasT(shooter, 'sobec') ? 0.96 : 1) * (1 + throughBall) * (mode === 'counter' ? 1.18 : mode === 'press' ? 1.1 : 1);
    if (rnd() < pg) scoreGoal(m, side, shooter, assist, false, mode === 'counter' ? tpl(COUNTER_GOAL_T, { p: shooter.name, t: T.nick }) : inv && !ls ? tpl(INV_GOAL_T, { p: shooter.name }) : null, extra);
    else {
      const txt = cross ? `${shooter.name} hlavičkuje po centru, ale ${gk ? gk.name : 'brankář'} je na místě!` : ls ? `${shooter.name} pálí z dálky – ${gk ? gk.name : 'brankář'} míč vyráží!` : inv ? `${shooter.name} si navedl míč do středu a vystřelil, ${gk ? gk.name : 'brankář'} ale zasáhl.` : tpl(SAVE_T, { p: shooter.name, gk: gk ? gk.name : 'improvizovaný brankář' });
      pushEvent(m, 'save', side, txt, { p: shooter.id, a: assist ? assist.id : null, q: gk ? gk.id : null, ...extra });
      rate(m, shooter, 0.1); rate(m, gk, 0.42);
      if (rnd() < 0.35) m.stats[side].corners += 1;
    }
  } else {
    if (rnd() < 0.09) pushEvent(m, 'post', side, tpl(POST_T, { p: shooter.name }), { p: shooter.id, a: assist ? assist.id : null, ...extra });
    else pushEvent(m, 'miss', side, cross ? `${shooter.name} se dostal k hlavičce, ale mine branku.` : ls ? `${shooter.name} zkouší střelu z dálky – vysoko nad.` : inv ? `${shooter.name} se stočil do středu a zakroutil střelu těsně vedle.` : tpl(MISS_T, { p: shooter.name }), { p: shooter.id, a: assist ? assist.id : null, ...extra });
    if (rnd() < 0.15) m.stats[side].corners += 1;
    rate(m, shooter, -0.09);
  }
}

function resolvePenalty(m, side) {
  const T = m.teams[side]; const os = other(side); const O = m.teams[os];
  const defenders = active(O).filter((e) => e.slot !== 'BR');
  const takers = active(T).filter((e) => e.slot !== 'BR');
  if (!defenders.length || !takers.length) return;
  const fouler = weightedPick(defenders, (e) => FOUL_W[e.slot] || 1);
  const taker = takers.reduce((b, e) => ((SHOOT_W[e.slot] || 1) * effRating(e, e.slot) > (SHOOT_W[b.slot] || 1) * effRating(b, b.slot) ? e : b));
  const gk = active(O).find((e) => e.slot === 'BR');
  m.stats[os].fouls += 1;
  m.stats[side].shots += 1;
  pushEvent(m, 'penalty', side, `Penalta pro tým ${T.nick}! ${fouler.name} fauloval ve vápně.`, { p: taker.id, q: fouler.id });
  m.stats[side].xg = (m.stats[side].xg || 0) + 0.76;
  rate(m, fouler, -0.55);
  const p = clamp(0.78 + (effRating(taker, taker.slot) - (gk ? effRating(gk, 'BR') : 25)) / 200, 0.6, 0.92);
  const r = rnd();
  if (r < p) {
    m.stats[side].onTarget += 1;
    scoreGoal(m, side, taker, null, true, `GÓL z penalty! ${taker.name} se nemýlí a posílá míč k tyči.`);
  } else if (r < p + (1 - p) * 0.6) {
    m.stats[side].onTarget += 1;
    pushEvent(m, 'save', side, `${gk ? gk.name : 'Brankář'} penaltu chytá! ${taker.name} neuspěl.`, { p: taker.id, q: gk ? gk.id : null, pen: true });
    rate(m, gk, 0.9); rate(m, taker, -0.6);
  } else { pushEvent(m, 'miss', side, `${taker.name} poslal penaltu vedle branky!`, { p: taker.id, pen: true }); rate(m, taker, -0.7); }
  if (rnd() < 0.45) giveYellow(m, os, fouler, 'faul ve vápně');
}

const TRAIT_FILLER = {
  klicky: [(d) => `${d.p} si naťukl míč a kličkou poslal ${d.q} do protipohybu.`, (d) => `${d.p} se vydal do driblinku přes dva hráče, ${d.q} ho nakonec zastavil.`],
  tvurce: [(d) => `${d.p} rozdává míče a diriguje hru týmu ${d.t}.`, (d) => `Chytrá přihrávka mezi linie od ${d.p} – ${d.t} zrychluje hru.`],
  centr: [(d) => `${d.p} se dostal k lajně a posílá další centr do vápna.`],
  tvrdy: [(d) => `${d.p} jde tvrdě do souboje a vybojoval míč.`],
};
function filler(m, side) {
  const T = m.teams[side]; const O = m.teams[other(side)];
  const p = weightedPick(active(T), (e) => (PLAY_W[e.slot] || 1) * (hasT(e, 'tvurce') ? 1.6 : 1));
  const q = weightedPick(active(O), (e) => FOUL_W[e.slot] || 1);
  if (!p || !q) return;
  const tr = (p.tr || []).filter((t) => TRAIT_FILLER[t]);
  const arr = tr.length && rnd() < 0.55 ? TRAIT_FILLER[pick(tr)] : FILLER_T;
  pushEvent(m, 'play', side, tpl(arr, { p: surname(p.name), q: surname(q.name), t: T.nick }), { p: p.id, q: q.id });
  rate(m, p, 0.04); rate(m, q, 0.01);
  if (rnd() < 0.05) m.stats[side].corners += 1;
}

function resolveFoul(m, side) {
  const O = m.teams[other(side)];
  const dribblers = active(O).filter((e) => hasT(e, 'klicky')).length;
  if (rnd() >= 0.13 + dribblers * 0.012 + Math.max(0, tacOf(m.teams[side]).press - 50) / 2500) return;
  const T = m.teams[side];
  const act = active(T);
  if (!act.length) return;
  m.stats[side].fouls += 1;
  const pl = weightedPick(act, (e) => (FOUL_W[e.slot] || 1) * (e.yellow ? 0.3 : 1) * (hasT(e, 'tvrdy') ? 1.7 : 1));
  rate(m, pl, -0.06);
  if (!m.silent) m.fouls = [...(m.fouls || []).slice(-30), { minute: m.minute, side, p: pl.id }];
  const r = rnd();
  const hard = hasT(pl, 'tvrdy') ? 1.3 : 1;
  if (r < 0.0025 * hard) giveRed(m, side, pl);
  else if (r < 0.0025 * hard + 0.14 * STYLES[T.style].cards * (pl.yellow ? 0.5 : 1) * hard) giveYellow(m, side, pl, hasT(pl, 'tvrdy') ? 'tvrdý skluz' : pick(CARD_REASONS));
}

function resolveInjury(m, side) {
  const T = m.teams[side];
  const act = active(T).filter((e) => !e.injured);
  if (!act.length) return;
  const tiredF = act.reduce((s, e) => s + (e.fitness < 55 ? 2 : e.fitness < 65 ? 1.5 : 1), 0) / 11;
  if (rnd() >= 0.0014 * tiredF) return;
  const pl = weightedPick(act, (e) => 1 + (100 - e.fitness) / 25);
  pl.injured = true;
  pl.injuryWeeks = randInt(1, 3) + (rnd() < 0.3 ? randInt(1, 3) : 0);
  pushEvent(m, 'injury', side, `${pl.name} (${T.nick}) zůstal ležet na trávníku a drží se za ${pick(BODY_PARTS)}. Vypadá to na zranění.`, { p: pl.id });
  if (T.isUser && !m.silent && !m.instant) {
    if (T.subs < (T.maxSubs || MAX_SUBS) && T.bench.length) {
      m.paused = true;
      m.alert = { kind: 'injury', text: `${pl.name} se zranil a nemůže plnohodnotně pokračovat. Proveď střídání.` };
    } else m.alert = { kind: 'injury', text: `${pl.name} se zranil, střídat už ale nemůžeš.` };
  }
}

function drainFitness(T) {
  const dm = drainMult(tacOf(T));
  T.onPitch.forEach((e) => {
    if (e.sentOff) return;
    const a = AT(e);
    const ageF = e.age >= 31 ? 1.15 : e.age <= 21 ? 0.92 : 1;
    const staF = clamp(1.28 - a.sta / 190, 0.75, 1.15) * (a.wor >= 78 ? 1.05 : 1);
    const d = 0.24 * STYLES[T.style].drain * ageF * staF * dm * rand(0.8, 1.2) * (e.slot === 'BR' ? 0.35 : 1) * (1 + Math.max(0, 70 - (e.sh ?? 85)) / 180) * (T.shoutDrain || 1) * ((T.prep && T.prep.drain) || 1);
    e.fitness = Math.max(5, e.fitness - d);
  });
}

function stepMinute(m) {
  if (m.status === 'finished') return m;
  if (m.tick === undefined) m.tick = m.minute;
  if (!m.added) m.added = {};
  const ex = m.extra || 0;
  const stop1 = m.minute === 45 && ex < (m.added[1] || 0);
  const stop2 = m.minute === 90 && ex < (m.added[2] || 0);
  if (!stop1 && !stop2 && m.minute >= 90) return m;
  m.tick += 1;
  if (stop1 || stop2) m.extra = ex + 1; else { m.minute += 1; m.extra = 0; }
  const stoppage = stop1 || stop2;
  if (m.minute === 46 && !m.extra) pushEvent(m, 'whistle', null, 'Začíná druhý poločas!');
  aiManage(m, 'home');
  aiManage(m, 'away');
  const H = m.teams.home; const A = m.teams.away;
  const sH = shoutOn(m, H); const sA = shoutOn(m, A);
  H.shoutDrain = sH ? sH.drain : 1; A.shoutDrain = sA ? sA.drain : 1;
  const th = tacOf(H); const ta = tacOf(A);
  const boost = (pw, S) => (S ? { ...pw, att: pw.att * S.att, def: pw.def * S.def, mid: pw.mid * S.mid } : pw);
  const pw = { home: boost(teamPowers(H), sH), away: boost(teamPowers(A), sA) };
  const possBias = (t, o) => ((50 - t.passing) / 50) * 0.028 + ((50 - t.tempo) / 50) * 0.015 + ((t.press - 50) / 50) * 0.022 * (o.passing < 50 ? 1.2 : 0.7) - (t.counter ? 0.02 : 0);
  const mh = Math.pow(pw.home.mid, 1.4); const ma = Math.pow(pw.away.mid, 1.4);
  const possH = clamp(mh / (mh + ma) + (m.neutral ? 0 : 0.03) + STYLES[H.style].poss - STYLES[A.style].poss + possBias(th, ta) - possBias(ta, th) + (sH ? sH.poss : 0) - (sA ? sA.poss : 0), 0.2, 0.8);
  const side = rnd() < possH ? 'home' : 'away';
  const os = other(side);
  const T = m.teams[side]; const O = m.teams[os];
  const t = tacOf(T); const o = tacOf(O);
  m.stats[side].poss += 1;
  const ratio = (pw[side].att * (side === 'home' && !m.neutral ? 1.08 : 1) * (T.mgr === 'motivator' && m.minute >= 55 && m.score[side] < m.score[os] ? 1.12 : 1)) / (pw[os].def * 0.636);
  const atk = active(T);
  const offs = atk.filter((e) => hasT(e, 'ofsajd')).length;
  const fwd = atk.filter((e) => e.slot === 'ÚTO');
  const fast = T.style === 'def' ? clamp((fwd.reduce((s, e) => s + AT(e).pac, 0) / Math.max(1, fwd.length) - 65) / 300, -0.04, 0.08) : 0;
  const tacF = (1 + (t.tempo - 50) / 350) * (1 + (t.passing - 50) / 600) * (1 - (o.line - 50) / 700) * (1 - Math.max(0, o.press - 50) / 1400 * (t.passing < 50 ? 1.5 : 0.5));
  const chance = clamp(0.25 * Math.pow(ratio, 1.15) * STYLES[T.style].att * STYLES[O.style].conc * (1 + Math.min(0.08, offs * 0.04) + fast) * tacF, 0.04, 0.6) * (stoppage ? 0.6 : 1);
  const roll = rnd();
  if (roll < 0.0032 * (stoppage ? 0.6 : 1)) resolvePenalty(m, side);
  else if (roll < chance) resolveShot(m, side);
  else {
    filler(m, side);
    const oFwd = active(O).filter((e) => ['ÚTO', 'ZÁL'].includes(e.slot));
    const oPace = oFwd.length ? oFwd.reduce((s, e) => s + AT(e).pac, 0) / oFwd.length : 60;
    if (o.counter && rnd() < 0.03 * (1 + (oPace - 65) / 60) * (t.line > 60 ? 1.6 : t.line < 40 ? 0.6 : 1) * (pw[os].att / Math.max(1, pw[side].def * 0.636))) {
      pushEvent(m, 'counter', os, `Rychlý protiútok týmu ${O.nick}! Míč letí přes celé hřiště do volného prostoru.`, null);
      resolveShot(m, os, 'counter');
    } else if (o.press > 55 && rnd() < ((o.press - 50) / 100) * 0.03 * (t.passing < 45 ? 1.3 : 0.8)) {
      const presser = weightedPick(active(O).filter((e) => e.slot !== 'BR'), (e) => AT(e).wor * (e.slot === 'ÚTO' ? 1.5 : 1));
      if (presser) { pushEvent(m, 'press', os, `Vysoký presink ${O.nick} se vyplatil – ${presser.name} získal míč u vápna soupeře!`, { p: presser.id }); rate(m, presser, 0.3); }
      resolveShot(m, os, 'press');
    }
  }
  resolveFoul(m, 'home');
  resolveFoul(m, 'away');
  resolveInjury(m, 'home');
  resolveInjury(m, 'away');
  drainFitness(H);
  drainFitness(A);
  if (!m.silent && !m.extra && m.minute % 15 === 0) {
    ['home', 'away'].forEach((sd) => {
      const conceded = m.goals.some((g) => g.side !== sd && g.minute > m.minute - 15);
      if (!conceded) active(m.teams[sd]).forEach((e) => { if (e.slot === 'BR' || e.slot === 'OBR') rate(m, e, 0.06); });
    });
  }
  if (m.minute === 45 && !m.extra && m.added[1] === undefined) {
    m.added[1] = m.silent ? 0 : addedTime(m, 1);
    if (m.added[1]) pushEvent(m, 'added', null, `Čtvrtý rozhodčí ukazuje nastavení prvního poločasu: +${m.added[1]} ${plural(m.added[1], 'minuta', 'minuty', 'minut')}.`);
  }
  if (m.minute === 90 && !m.extra && m.added[2] === undefined) {
    m.added[2] = m.silent ? 0 : addedTime(m, 2);
    if (m.added[2]) pushEvent(m, 'added', null, `Na světelné tabuli čtvrtého rozhodčího svítí +${m.added[2]} – tolik minut se ještě nastaví.`);
  }
  if (m.minute === 45 && (m.extra || 0) === (m.added[1] || 0)) {
    [H, A].forEach((X) => active(X).forEach((e) => { e.fitness = Math.min(100, e.fitness + 4); }));
    pushEvent(m, 'whistle', null, `Konec prvního poločasu. Na tabuli svítí ${m.score.home}:${m.score.away}.`);
    if (!m.silent && !m.instant) m.status = 'halftime';
  }
  if (m.minute === 90 && (m.extra || 0) === (m.added[2] || 0)) {
    m.status = 'finished';
    pushEvent(m, 'whistle', null, `Konec zápasu! ${H.name} ${m.score.home}:${m.score.away} ${A.name}.`);
    if (!m.silent) {
      const d = m.score.home - m.score.away;
      active(H).forEach((e) => rate(m, e, d > 0 ? 0.2 : d < 0 ? -0.15 : 0));
      active(A).forEach((e) => rate(m, e, d < 0 ? 0.2 : d > 0 ? -0.15 : 0));
    }
  }
  return m;
}

function simulateMinute(prev) {
  const m = clone(prev);
  stepMinute(m);
  return m;
}

function simulateToEnd(prev) {
  const m = clone(prev);
  m.instant = true;
  m.paused = false;
  m.alert = null;
  if (m.status === 'halftime') m.status = 'live';
  for (let i = 0; i < 160 && m.status !== 'finished'; i++) stepMinute(m);
  m.instant = false;
  return m;
}

function simulateSilentMatch(g, f) {
  const m = createMatch(g, f, true);
  for (let i = 0; i < 160 && m.status !== 'finished'; i++) stepMinute(m);
  return m;
}

function playerOfMatch(m) {
  let best = null; let bestScore = -Infinity;
  ['home', 'away'].forEach((side) => {
    const T = m.teams[side];
    const won = m.score[side] > m.score[other(side)];
    const clean = m.score[other(side)] === 0;
    [...T.onPitch, ...T.out].forEach((e) => {
      if (e.sentOff) return;
      const s = e.rt !== undefined ? e.rt * 3 + e.goals * 0.4 + (won ? 0.3 : 0) + e.ovr / 2000 : e.goals * 3 + e.assists * 2 + (won ? 1.2 : 0) + (clean && (e.slot === 'BR' || e.slot === 'OBR') ? 1.2 : 0) + e.ovr / 40 + rnd() * 0.6;
      if (s > bestScore) { bestScore = s; best = { ...e, side, club: T.name }; }
    });
  });
  return best;
}

/* ==========================================================================
   HERNÍ CYKLUS: NOVÁ HRA, KOLO, SEZÓNA
   ========================================================================== */

function findReserve(g) {
  const kids = Object.keys(RESERVE_PARENT).filter((id) => RESERVE_PARENT[id] === g.clubId && g.clubs[id]);
  return kids.sort((a, b) => (CLUB_BY_ID[a].name.endsWith(' B') ? 0 : 1) - (CLUB_BY_ID[b].name.endsWith(' B') ? 0 : 1))[0] || null;
}

function setupReserve(g) {
  g.reserveId = findReserve(g);
  if (!g.reserveId || g.players[g.reserveId]) return;
  const used = allNames(g);
  const base = g.clubs[g.reserveId].str;
  const squad = [];
  POSITIONS.forEach((pos) => { for (let i = 0; i < SQUAD_TEMPLATE[pos]; i++) squad.push(makePlayer(pos, base + 1, used, { age: i === 0 && pos === 'BR' ? randInt(24, 31) : randInt(17, 23) })); });
  g.players[g.reserveId] = squad;
  g.aiTactics[g.reserveId] = { formation: '4-3-3', style: 'att' };
}

function reserveMatchEffects(g, gf, ga) {
  const squad = g.players[g.reserveId];
  if (!squad) return;
  const { lineup } = autoLineup(squad, (g.aiTactics[g.reserveId] || {}).formation || '4-3-3');
  const xi = lineup.map((id) => squad.find((p) => p.id === id)).filter(Boolean);
  xi.forEach((p) => {
    p.bapps = (p.bapps || 0) + 1;
    p.sh = clamp((p.sh ?? 70) + 8, 0, 100);
    p.fitness = Math.max(40, p.fitness - randInt(10, 18));
    p.morale = clamp(p.morale + (gf > ga ? 4 : gf === ga ? 1 : -2), 5, 100);
    if (rnd() < 0.015 && p.injury === 0) injurePlayer(g, p, g.reserveId, 'reserve');
  });
  for (let i = 0; i < gf; i++) {
    const s = weightedPick(xi, (p) => (SHOOT_W[p.pos] || 1) * Math.pow(playerAttrs(p).fin / 60, 2));
    if (s) s.bgoals = (s.bgoals || 0) + 1;
  }
}

function moveToReserve(g, pid) {
  const A = g.players[g.clubId]; const B = g.players[g.reserveId];
  if (!B) return { error: 'Klub nemá rezervní tým.' };
  const p = A.find((x) => x.id === pid);
  if (!p) return { error: 'Hráč nenalezen.' };
  if (A.length <= MIN_SQUAD) return { error: `V A-týmu musí zůstat alespoň ${MIN_SQUAD} hráčů.` };
  if (p.pos === 'BR' && A.filter((x) => x.pos === 'BR').length <= 1) return { error: 'V A-týmu musí zůstat alespoň jeden brankář.' };
  g.players[g.clubId] = A.filter((x) => x.id !== pid);
  B.push(p);
  p.bench = 0;
  g.lineup = g.lineup.map((id) => (id === pid ? null : id));
  g.bench = g.bench.filter((id) => id !== pid);
  repairLineup(g);
  g.inbox.forEach((m) => { if (m.offer && m.offer.playerId === pid && m.offer.status === 'pending') m.offer.status = 'expired'; });
  return { ok: `${p.name} přesunut do B-týmu (${CLUB_BY_ID[g.reserveId].short} B).` };
}

function moveToFirst(g, pid) {
  const A = g.players[g.clubId]; const B = g.players[g.reserveId];
  if (!B) return { error: 'Klub nemá rezervní tým.' };
  const p = B.find((x) => x.id === pid);
  if (!p) return { error: 'Hráč nenalezen.' };
  if (A.length >= MAX_SQUAD) return { error: `A-tým je plný (maximálně ${MAX_SQUAD} hráčů).` };
  g.players[g.reserveId] = B.filter((x) => x.id !== pid);
  A.push(p);
  p.bench = 0;
  p.morale = clamp(p.morale + 6, 5, 100);
  refillSquad(g, g.reserveId, 16);
  return { ok: `${p.name} se připojil k A-týmu.` };
}

function reserveWages(g) {
  return g.reserveId && g.players[g.reserveId] ? g.players[g.reserveId].reduce((s, p) => s + p.wage, 0) : 0;
}

function materializeEuro(g, id) {
  if (g.players[id]) return;
  materializeClub(g, id, allNames(g));
}

const cupNation = (id) => (CLUB_BY_ID[id] && CLUB_BY_ID[id].country) || 'CZE';
const cupCoef = (g, id) => ((g.coef && g.coef[id] !== undefined) ? g.coef[id] : (CUP_COEF[id] ?? (CLUB_BY_ID[id] && CLUB_BY_ID[id].euro ? 5 : 3)));
const stepComp = (s) => s.split(':')[0];
const stepRnd = (s) => s.split(':')[1];
const stepLabel = (s) => `${EURO_COMPS[stepComp(s)].short} · ${stepRnd(s) === 'LP' ? 'ligová fáze' : QROUND[stepRnd(s)].label}`;
const inAnyField = (C, id) => CUP_KEYS.some((k) => C.fields[k].includes(id));

function generateFields(g) {
  const W = g.cupWinners || {};
  const uc = userNation(g);
  const taken = new Set();
  const fields = { LM: [], EL: [], KL: [] };
  const ok = (id) => !!id && !!CLUB_BY_ID[id] && clubNation(id) !== uc && (UEFA_NATIONS.has(clubNation(id)) || CLUB_BY_ID[id].euro);
  const cnt = {}; let capped = true;
  const capOf = (cc) => (COUNTRY_BY_CODE[cc] ? (ACCESS[accessOf(cc)] || []).length : 3);
  const add = (k, id, force) => {
    if (!ok(id) || taken.has(id) || fields[k].length >= 36) return;
    const cc = clubNation(id);
    if (!force && capped && (cnt[cc] || 0) >= capOf(cc)) return;
    fields[k].push(id); taken.add(id); cnt[cc] = (cnt[cc] || 0) + 1;
  };
  add('LM', W.LM, true); add('LM', W.EL, true); add('EL', W.KL, true);
  const direct = { LM: [], EL: [], KL: [] }; const quals = { LM: [], EL: [], KL: [] };
  COUNTRY_LIST.forEach((cc) => {
    if (cc === uc) return;
    const acc = ACCESS[accessOf(cc)] || [];
    const order = (g.lastTop && g.lastTop[cc]) || (cc === 'CZE' ? g.lastL1 : null);
    if (!acc.length || !order) return;
    order.slice(0, acc.length).forEach((id, i) => { const s = acc[i]; (stepRnd(s) === 'LP' ? direct : quals)[stepComp(s)].push(id); });
  });
  CUP_KEYS.forEach((k) => [...direct[k]].sort((a, b) => cupCoef(g, b) - cupCoef(g, a)).forEach((id) => add(k, id)));
  const sc = {};
  const score = (id) => (sc[id] ??= clubStrength(g, id) - (clubNation(id) === 'CZE' ? CZ_CUP_PENALTY : 0) + cupCoef(g, id) * 0.03 + rnd() * 4);
  CUP_KEYS.forEach((k, ki) => {
    const cands = quals[k].filter((id) => !taken.has(id)).sort((a, b) => score(b) - score(a));
    const room = Math.max(0, Math.round((36 - fields[k].length) * 0.75));
    cands.slice(0, room).forEach((id) => add(k, id));
    const nx = CUP_KEYS[ki + 1];
    if (nx) cands.filter((id) => !taken.has(id)).forEach((id) => quals[nx].push(id));
  });
  const scored = EURO_LIST.filter((c) => ok(c.id) && !taken.has(c.id)).map((c) => ({ id: c.id, s: c.base + cupCoef(g, c.id) * 0.035 + rnd() * 4.5 })).sort((a, b) => b.s - a.s);
  CUP_KEYS.forEach((k) => scored.forEach((x) => add(k, x.id)));
  capped = false;
  CUP_KEYS.forEach((k) => scored.forEach((x) => add(k, x.id)));
  return fields;
}

function sortByCoef(g, ids, holder) {
  return [...ids].sort((a, b) => (b === holder) - (a === holder) || cupCoef(g, b) - cupCoef(g, a));
}

function pickQualOpp(g, step, exclude) {
  const [lo, hi] = QOPP_RANGE[step];
  const C = g.cups;
  const lp = new Set(C.fields.LM);
  let cands = EURO_LIST.filter((c) => c.base >= lo && c.base <= hi && !exclude.has(c.id) && c.country !== userNation(g) && (stepComp(step) !== 'LM' || !lp.has(c.id) || stepRnd(step) === 'PO'));
  if (cands.length < 3) cands = EURO_LIST.filter((c) => !exclude.has(c.id) && c.country !== userNation(g)).sort((a, b) => Math.abs(a.base - (lo + hi) / 2) - Math.abs(b.base - (lo + hi) / 2)).slice(0, 6);
  return pick(cands).id;
}

function cupMsg(g, title, body) { addMsg(g, 'liga', title, body); }

function createQualTie(g, club, step) {
  const C = g.cups;
  const rnd2 = stepRnd(step);
  const ent = C.entrants[club];
  const used = new Set([club, ...C.quals.filter((t) => !t.done).map((t) => t.opp), ...C.quals.filter((t) => t.club === club).map((t) => t.opp)]);
  let opp = C.real && ent.opps && ent.opps[step];
  if (!opp || used.has(opp)) opp = pickQualOpp(g, step, used);
  const tie = { club, step, opp, slots: QROUND[rnd2].slots, legs: [], sa: 0, sb: 0, done: false, w: null, note: '' };
  C.quals.push(tie);
  ent.last = opp;
  if (club === g.clubId) {
    const U = C.user;
    const homeSecond = clubStrength(g, club) >= clubStrength(g, opp);
    U.queue.push(...tie.slots.map((after, i) => ({ key: `${step}-${i}`, after, kind: 'q', step, leg: i + 1, opp, home: i === 1 ? homeSecond : !homeSecond, label: `${stepLabel(step)}, ${i + 1}. zápas` })));
    U.tie = { kind: 'q', step, opp, us: 0, them: 0 };
    cupMsg(g, `${stepLabel(step)}: ${CLUB_BY_ID[opp].name}`, `Los nám ve fázi ${stepLabel(step).toLowerCase()} přisoudil soupeře ${CLUB_BY_ID[opp].name} (${cupNation(opp)}, síla ${Math.round(clubStrength(g, opp))}). Hraje se na dva zápasy po ${tie.slots[0]}. a ${tie.slots[1]}. ligovém kole.`);
  }
  return tie;
}

function qualStepDone(g, club, step, won) {
  const C = g.cups;
  const ent = C.entrants[club];
  const nx = QNEXT[step][won ? 0 : 1];
  ent.step = nx;
  if (!nx) { ent.dest = 'out'; return null; }
  if (stepRnd(nx) === 'LP') { ent.dest = stepComp(nx); return nx; }
  createQualTie(g, club, nx);
  return nx;
}

function setupEuro(g) {
  if (!g.coef) g.coef = { ...CUP_COEF };
  g.euro = null;
  const real = g.season === 1;
  const C = {
    season: g.season, real, drawn: false, quals: [], entrants: {}, comps: null, champions: {}, czech: [],
    fields: real ? { LM: [...CUP_REAL.fields.LM], EL: [...CUP_REAL.fields.EL], KL: [...CUP_REAL.fields.KL] } : generateFields(g),
    user: { comp: null, step: null, alive: false, queue: [], log: [], earned: 0, result: null, tie: null },
  };
  g.cups = C;
  let routes = [];
  if (real) routes = userNation(g) === 'CZE' ? Object.entries(CUP_REAL.routes).map(([club, r]) => ({ club, step: r.step, opps: r.opps || {} })) : CUP_KEYS.flatMap((k) => CUP_REAL.fields[k].filter((id) => clubNation(id) === userNation(g)).map((club) => ({ club, step: `${k}:LP`, opps: {} })));
  else {
    const uc = userNation(g);
    const acc = ACCESS[accessOf(uc)] || [];
    const order = (g.lastTop && g.lastTop[uc] && g.lastTop[uc].length ? g.lastTop[uc] : null) || (uc === 'CZE' ? g.lastL1 : null) || [...INITIAL_LEAGUES[topLeagueOf(uc)]];
    routes = order.slice(0, acc.length).map((club, i) => ({ club, step: acc[i], opps: {} }));
    const W = g.cupWinners || {};
    routes.forEach((r) => { if (r.club === W.LM || r.club === W.EL) r.step = 'LM:LP'; else if (r.club === W.KL && !r.step.startsWith('LM')) r.step = 'EL:LP'; });
  }
  routes.forEach(({ club, step, opps }) => {
    if (!CLUB_BY_ID[club]) return;
    C.entrants[club] = { club, step, start: step, opps, dest: stepRnd(step) === 'LP' ? stepComp(step) : null, last: null };
    C.czech.push(club);
  });
  const me = C.entrants[g.clubId];
  if (me) {
    C.user.alive = true;
    C.user.step = me.start;
    C.user.first = me.start;
    const C0 = EURO_COMPS[stepComp(me.start)];
    if (me.dest) {
      C.user.comp = me.dest;
      addMsg(g, 'vedeni', `Hrajeme ${C0.acc}!`, `Díky loňskému umístění jdeme přímo do ligové fáze soutěže ${C0.name}. Los ligové fáze proběhne po ${CUP_DRAW_AFTER}. ligovém kole, kdy skončí předkola. Za účast UEFA vyplatí ${fmtFull(C0.part)}.`);
    } else addMsg(g, 'vedeni', `Evropské poháry: začínáme v předkole`, `Podle přístupového klíče UEFA pro kluby z naší země začínáme ve fázi ${stepLabel(me.start).toLowerCase()}. ${stepComp(me.start) === 'LM' ? 'I při neúspěchu máme jistotu ligové fáze Evropské ligy.' : stepRnd(me.start) === 'PO' ? 'Při neúspěchu nás čeká ligová fáze Konferenční ligy.' : 'Každé vypadnutí nás posune o soutěž níž.'}`);
  }
  Object.values(C.entrants).forEach((e) => { if (!e.dest) createQualTie(g, e.club, e.start); });
}

function resolveQualTies(g, force = false) {
  const C = g.cups;
  let changed = true;
  while (changed) {
    changed = false;
    C.quals.forEach((t) => {
      if (t.done || t.club === g.clubId && !force) return;
      if (!force && t.slots[1] > g.round) return;
      const r = koWinner(g, t.club, t.opp, 2);
      Object.assign(t, { sa: r.sa, sb: r.sb, w: r.w, note: r.note, done: true });
      const won = r.w === t.club;
      const nx = qualStepDone(g, t.club, t.step, won);
      const name = CLUB_BY_ID[t.club].name;
      if (t.club !== g.clubId) cupMsg(g, `${CLUB_BY_ID[t.club].nick} ${won ? 'postupuje' : 'končí'} (${stepLabel(t.step)})`, `${name} ${won ? 'přešel' : 'nestačil na'} ${CLUB_BY_ID[t.opp].name} celkovým skóre ${r.sa}:${r.sb}${r.note}. ${nx ? `Dál hraje: ${stepLabel(nx).toLowerCase()}.` : 'Pro letošek v Evropě končí.'}`);
      changed = true;
    });
  }
}

function lpDraw(g, k, club) {
  const E = g.cups.comps[k];
  const Cdef = EURO_COMPS[k];
  if (g.cups.real && CUP_REAL.lp[club] && CUP_REAL.lp[club].every(([id]) => E.teams.includes(id))) return CUP_REAL.lp[club].map(([opp, h]) => ({ opp, home: !!h }));
  const size = 36 / Cdef.pots;
  const res = [];
  for (let p = 0; p < Cdef.pots; p++) {
    const pot = E.teams.slice(p * size, (p + 1) * size).filter((id) => id !== club && cupNation(id) !== cupNation(club));
    const per = Cdef.lp / Cdef.pots;
    shuffle(pot).slice(0, per).forEach((opp, i) => res.push({ opp, home: per === 2 ? i === 0 : null }));
  }
  const free = res.filter((x) => x.home === null);
  const homes = new Set(shuffle(free).slice(0, Math.floor(free.length / 2)));
  free.forEach((x) => { x.home = homes.has(x); });
  let order = shuffle(res);
  for (let tries = 0; tries < 30; tries++) {
    let bad = false;
    for (let i = 2; i < order.length; i++) if (order[i].home === order[i - 1].home && order[i].home === order[i - 2].home) bad = true;
    if (!bad) break;
    order = shuffle(res);
  }
  return order;
}

function doCupDraw(g) {
  const C = g.cups;
  if (C.drawn) return;
  resolveQualTies(g, true);
  const Czech = Object.values(C.entrants);
  Czech.forEach((e) => {
    if (!e.dest || e.dest === 'out' || C.fields[e.dest].includes(e.club)) return;
    const F = C.fields[e.dest];
    let idx = e.last ? F.indexOf(e.last) : -1;
    if (idx < 0) {
      let low = -1;
      F.forEach((id, i) => { if (!C.czech.includes(id) && (low < 0 || cupCoef(g, id) < cupCoef(g, F[low]))) low = i; });
      idx = low;
    }
    F[idx] = e.club;
  });
  Czech.forEach((e) => {
    CUP_KEYS.forEach((k) => {
      const F = C.fields[k];
      const i = F.indexOf(e.club);
      if (i < 0 || e.dest === k) return;
      let filler = e.last && !inAnyField(C, e.last) && !C.czech.includes(e.last) ? e.last : null;
      if (!filler) {
        const base = CLUB_BY_ID[e.club].base || clubStrength(g, e.club);
        const free = EURO_LIST.filter((c) => !inAnyField(C, c.id)).sort((a, b) => Math.abs(a.base - base) - Math.abs(b.base - base));
        filler = free[0].id;
      }
      F[i] = filler;
    });
  });
  const holder = (g.cupWinners || {}).LM;
  C.comps = {};
  CUP_KEYS.forEach((k) => {
    const teams = C.real ? C.fields[k] : sortByCoef(g, C.fields[k], k === 'LM' ? holder : null);
    const tab = {};
    teams.forEach((id) => { tab[id] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }; });
    C.comps[k] = { teams: [...teams], tab, md: 0, ko: null, stage: 'lp', rank: null, champion: null };
  });
  C.drawn = true;
  const U = C.user;
  if (U.alive && U.comp) {
    const k = U.comp;
    const Cdef = EURO_COMPS[k];
    const opps = lpDraw(g, k, g.clubId);
    U.queue = opps.map((o, i) => ({ key: `lp${i}`, after: LP_SLOTS[k][i], kind: 'lp', md: i, opp: o.opp, home: o.home, label: `${Cdef.short} · ${i + 1}. kolo ligové fáze` }));
    U.lpOpps = opps.map((o) => o.opp);
    g.balance += Cdef.part; U.earned += Cdef.part;
    g.finances.push({ season: g.season, round: g.round, sponsor: 0, tv: Cdef.part, gate: 0, wages: 0, balance: g.balance, euro: true });
    addMsg(g, 'vedeni', `Los ligové fáze: ${Cdef.short}`, `Jsme v ligové fázi soutěže ${Cdef.name}! UEFA vyplácí za účast ${fmtFull(Cdef.part)}.\n\nNaši soupeři (${Cdef.lp} zápasů, z každého koše ${Cdef.lp / Cdef.pots === 2 ? 'dva – jeden doma, jeden venku' : 'jeden'}):\n${opps.map((o, i) => `${i + 1}. kolo: ${CLUB_BY_ID[o.opp].name} (${cupNation(o.opp)}, ${o.home ? 'doma' : 'venku'})`).join('\n')}\n\nPrvních 8 týmů postupuje přímo do osmifinále, 9.–24. místo hraje play-off, týmy na 25.–36. místě končí.`);
  }
  const lines = CUP_KEYS.map((k) => { const cz = C.comps[k].teams.filter((id) => isHome(g, id)); return cz.length ? `${EURO_COMPS[k].short}: ${cz.map((id) => CLUB_BY_ID[id].name).join(', ')}` : null; }).filter(Boolean);
  cupMsg(g, 'Los ligových fází evropských pohárů', `Ligové fáze Ligy mistrů, Evropské ligy a Konferenční ligy jsou rozlosované. Koše byly sestaveny podle koeficientů UEFA.\n\nKluby z naší země v ligových fázích:\n${lines.length ? lines.join('\n') : 'Letos žádný.'}`);
}

const euroTableOf = (g, k) => {
  const E = g.cups.comps[k];
  return E.teams.map((id) => ({ id, ...E.tab[id], gd: E.tab[id].gf - E.tab[id].ga }))
    .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || b.w - a.w || cupCoef(g, b.id) - cupCoef(g, a.id))
    .map((r, i) => ({ ...r, pos: i + 1 }));
};
function euroTable(g) { return g.cups && g.cups.user.comp && g.cups.comps ? euroTableOf(g, g.cups.user.comp) : []; }

function euroRecord(E, h, a, hg, ag) {
  [[h, hg, ag], [a, ag, hg]].forEach(([id, f, x]) => {
    const t = E.tab[id];
    if (!t) return;
    t.p++; t.gf += f; t.ga += x;
    if (f > x) { t.w++; t.pts += 3; } else if (f === x) { t.d++; t.pts++; } else t.l++;
  });
}

function lpMatchday(g, k, skip = []) {
  const E = g.cups.comps[k];
  let rest = shuffle(E.teams.filter((id) => !skip.includes(id)));
  const pairs = [];
  while (rest.length > 1) {
    const a = rest.shift();
    let j = rest.findIndex((b) => cupNation(b) !== cupNation(a));
    if (j < 0) j = 0;
    const b = rest.splice(j, 1)[0];
    pairs.push(rnd() < 0.5 ? [a, b] : [b, a]);
  }
  pairs.forEach(([h, a]) => { const [hg, ag] = cupSim(g, h, a); euroRecord(E, h, a, hg, ag); });
  E.md += 1;
}

const CZ_CUP_PENALTY = 3;
const cupStr = (g, id) => clubStrength(g, id) - (clubNation(id) === 'CZE' ? CZ_CUP_PENALTY : 0);
function cupSim(g, h, a) {
  const d = (cupStr(g, h) - cupStr(g, a)) * 0.075;
  return [poisson(clamp(1.42 * Math.exp(d), 0.25, 4.5)), poisson(clamp(1.12 * Math.exp(-d), 0.2, 4.2))];
}

function koWinner(g, a, b, legs) {
  let sa = 0; let sb = 0;
  if (legs === 2) { const [x1, y1] = cupSim(g, a, b); const [y2, x2] = cupSim(g, b, a); sa = x1 + x2; sb = y1 + y2; } else { const d = (cupStr(g, a) - cupStr(g, b)) * 0.075; sa = poisson(clamp(1.25 * Math.exp(d), 0.2, 4)); sb = poisson(clamp(1.25 * Math.exp(-d), 0.2, 4)); }
  let w = sa > sb ? a : sb > sa ? b : null;
  let note = '';
  if (!w) { const pa = clamp(0.5 + (cupStr(g, a) - cupStr(g, b)) / 40, 0.25, 0.75); w = rnd() < pa ? a : b; note = ' (pen.)'; }
  return { a, b, sa, sb, w, note };
}

function buildKO(g, k) {
  const E = g.cups.comps[k];
  const t = euroTableOf(g, k);
  E.rank = Object.fromEntries(t.map((r) => [r.id, r.pos]));
  const at = (p) => t[p - 1].id;
  const pair = (s1, s2, u1, u2) => { const [x, y] = shuffle([u1, u2]); return [[at(s1), at(x)], [at(s2), at(y)]]; };
  const G1 = pair(9, 10, 23, 24); const G2 = pair(11, 12, 21, 22); const G3 = pair(13, 14, 19, 20); const G4 = pair(15, 16, 17, 18);
  const poPairs = [G4[0], G1[0], G3[0], G2[0], G4[1], G1[1], G3[1], G2[1]];
  const s12 = shuffle([at(1), at(2)]); const s78 = shuffle([at(7), at(8)]); const s34 = shuffle([at(3), at(4)]); const s56 = shuffle([at(5), at(6)]);
  const seeds = [s12[0], s78[0], s34[0], s56[0], s12[1], s78[1], s34[1], s56[1]];
  const tie = (a, b, st) => ({ a, b, legs: [], sa: 0, sb: 0, w: null, note: '', done: false, stage: st });
  E.ko = {
    po: poPairs.map(([a, b]) => tie(b, a, 'po')),
    r16: seeds.map((s) => tie(null, s, 'r16')),
    qf: [0, 1, 2, 3].map(() => tie(null, null, 'qf')),
    sf: [0, 1].map(() => tie(null, null, 'sf')),
    f: [tie(null, null, 'f')],
  };
  E.stage = 'po';
}

function koStageIdx(id) { return EURO_KO.findIndex((s) => s.id === id); }

function koSetUserTie(g, k, st, i) {
  const E = g.cups.comps[k];
  const T = E.ko[st][i];
  const U = g.cups.user;
  if (!U.alive || U.comp !== k || (T.a !== g.clubId && T.b !== g.clubId) || T.done || T.queued) return;
  T.queued = true;
  const S = EURO_KO[koStageIdx(st)];
  const Cdef = EURO_COMPS[k];
  const opp = T.a === g.clubId ? T.b : T.a;
  const rank = E.rank || {};
  const homeSecond = (rank[g.clubId] || 99) < (rank[opp] || 99);
  U.tie = { kind: 'ko', comp: k, stage: st, idx: i, opp, us: 0, them: 0, legs: S.slots.length };
  U.queue.push(...S.slots.map((after, li) => ({ key: `${st}${li}`, after, kind: 'ko', stage: st, idx: i, leg: li + 1, opp, home: S.slots.length === 1 ? true : li === 1 ? homeSecond : !homeSecond, neutral: S.slots.length === 1, label: `${Cdef.short} · ${S.label}${S.slots.length > 1 ? `, ${li + 1}. zápas` : ` (${Cdef.venue})`}` })));
  cupMsg(g, `${Cdef.short}: ${S.label} proti ${CLUB_BY_ID[opp].name}`, `Ve fázi ${S.label.toLowerCase()} nás čeká ${CLUB_BY_ID[opp].name} (${cupNation(opp)}).${S.slots.length > 1 ? ` Hraje se na dva zápasy (po ${S.slots[0]}. a ${S.slots[1]}. ligovém kole), rozhoduje celkové skóre. ${homeSecond ? 'Díky lepšímu umístění v ligové fázi hrajeme odvetu doma.' : 'Odvetu hrajeme venku.'}` : ` Finále se hraje na jeden zápas na neutrální půdě: ${Cdef.venue}.`}`);
}

function koFill(g, k) {
  const E = g.cups.comps[k];
  const K = E.ko;
  const feed = (prev, next, map) => next.forEach((T, i) => {
    const [ia, ib] = map(i);
    if (T.a === null && ia !== null && prev[ia].done) T.a = prev[ia].w;
    if (T.b === null && ib !== null && prev[ib].done) T.b = prev[ib].w;
  });
  feed(K.po, K.r16, (i) => [i, null]);
  feed(K.r16, K.qf, (i) => [2 * i, 2 * i + 1]);
  feed(K.qf, K.sf, (i) => [2 * i, 2 * i + 1]);
  feed(K.sf, K.f, () => [0, 1]);
  EURO_KO.forEach((S) => K[S.id].forEach((T, i) => { if (T.a && T.b) koSetUserTie(g, k, S.id, i); }));
}

function koTick(g, k, force = false) {
  const E = g.cups.comps[k];
  if (!E.ko || E.champion) return;
  let progress = true;
  while (progress) {
    progress = false;
    koFill(g, k);
    EURO_KO.forEach((S) => {
      E.ko[S.id].forEach((T) => {
        if (T.done || !T.a || !T.b) return;
        const userTie = T.a === g.clubId || T.b === g.clubId;
        if (userTie && !force) return;
        if (!force && S.slots[S.slots.length - 1] > g.round) return;
        const r = koWinner(g, T.a, T.b, S.slots.length);
        Object.assign(T, { sa: r.sa, sb: r.sb, w: r.w, note: r.note, done: true });
        progress = true;
      });
    });
    const st = EURO_KO.find((S) => E.ko[S.id].some((T) => !T.done));
    E.stage = st ? st.id : 'done';
    if (E.ko.f[0].done && !E.champion) {
      E.champion = E.ko.f[0].w;
      g.cups.champions[k] = E.champion;
      const cz = isHome(g, E.champion);
      if (E.champion !== g.clubId) cupMsg(g, `${EURO_COMPS[k].short}: vítězem je ${CLUB_BY_ID[E.champion].name}`, `Finále ročníku ${seasonLabel(g.season)} soutěže ${EURO_COMPS[k].name} (${EURO_COMPS[k].venue}) skončilo ${E.ko.f[0].sa}:${E.ko.f[0].sb}${E.ko.f[0].note}. Trofej zvedá ${CLUB_BY_ID[E.champion].name}${cz ? ' – obrovský úspěch pro fotbal naší země!' : '.'}`);
    }
  }
}

function finishLP(g, k) {
  const E = g.cups.comps[k];
  if (E.ko) return;
  buildKO(g, k);
  const U = g.cups.user;
  const t = euroTableOf(g, k);
  const Cdef = EURO_COMPS[k];
  const cz = t.filter((r) => isHome(g, r.id) && r.id !== g.clubId).map((r) => `${CLUB_BY_ID[r.id].name}: ${r.pos}. místo (${r.pts} b.) – ${r.pos <= 8 ? 'osmifinále' : r.pos <= 24 ? 'play-off' : 'konec'}`);
  if (cz.length) cupMsg(g, `${Cdef.short}: konec ligové fáze`, `Ligová fáze soutěže ${Cdef.name} skončila. Vede ${CLUB_BY_ID[t[0].id].name} (${t[0].pts} b.).\n\n${cz.join('\n')}`);
  if (U.comp !== k || !U.alive) return;
  const me = t.find((r) => r.id === g.clubId);
  const bonus = (37 - me.pos) * Cdef.rank;
  let prize = bonus;
  let txt;
  if (me.pos > 24) {
    U.alive = false; U.result = `Ligová fáze (${me.pos}. místo)`;
    txt = `Ligovou fázi jsme zakončili na ${me.pos}. místě s ${me.pts} body. Do vyřazovací části to bohužel nestačilo.`;
  } else if (me.pos <= 8) {
    prize += Cdef.ko.r16;
    g.board = clamp(g.board + 6, 0, 100);
    txt = `Skvělá ligová fáze – ${me.pos}. místo s ${me.pts} body znamená přímý postup do osmifinále! Prémie za postup ${fmtFull(Cdef.ko.r16)}.`;
  } else {
    prize += Cdef.ko.po;
    g.board = clamp(g.board + 3, 0, 100);
    txt = `Ligovou fázi jsme zakončili na ${me.pos}. místě (${me.pts} b.) a čeká nás play-off o osmifinále. Prémie ${fmtFull(Cdef.ko.po)}.`;
  }
  g.balance += prize; U.earned += prize;
  g.finances.push({ season: g.season, round: g.round, sponsor: 0, tv: prize, gate: 0, wages: 0, balance: g.balance, euro: true });
  cupMsg(g, `${Cdef.short}: ${me.pos}. místo v ligové fázi`, `${txt}\n\nBonus UEFA za umístění v tabulce: ${fmtFull(bonus)}.`);
}

function cupsTick(g, force = false) {
  const C = g.cups;
  if (!C) return;
  resolveQualTies(g, force);
  const userPending = C.quals.some((t) => t.club === g.clubId && !t.done);
  if (!C.drawn && (force || (g.round >= CUP_DRAW_AFTER && !userPending))) doCupDraw(g);
  if (!C.drawn) return;
  CUP_KEYS.forEach((k) => {
    const E = C.comps[k];
    const n = EURO_COMPS[k].lp;
    const userIn = C.user.alive && C.user.comp === k && E.md < n;
    if (!userIn) while (E.md < n && (force || LP_SLOTS[k][E.md] <= g.round)) lpMatchday(g, k);
    if (E.md >= n && !E.ko) finishLP(g, k);
    if (E.ko) koTick(g, k, force);
  });
}

function finishCups(g) {
  const C = g.cups;
  if (!C || C.finished) return;
  cupsTick(g, true);
  if (C.user.alive) { C.user.alive = false; if (!C.user.result) C.user.result = 'Vyřazení'; }
  C.user.queue = [];
  const pts = {};
  CUP_KEYS.forEach((k) => {
    const E = C.comps[k];
    const base = { LM: 4, EL: 2, KL: 1 }[k];
    E.teams.forEach((id) => { const t = E.tab[id]; pts[id] = (pts[id] || 0) + base + t.w * 2 + t.d; });
    if (E.ko) EURO_KO.forEach((S) => E.ko[S.id].forEach((T) => { if (T.done && S.id !== 'po') pts[T.w] = (pts[T.w] || 0) + 1; }));
  });
  const ids = new Set([...Object.keys(g.coef), ...Object.keys(pts)]);
  ids.forEach((id) => { g.coef[id] = Math.round((cupCoef(g, id) * 0.8 + (pts[id] ?? 1)) * 10) / 10; });
  if (C.user.comp || C.user.first) g.cupHist = [...(g.cupHist || []), { season: C.season, comp: C.user.comp || stepComp(C.user.first), result: C.user.result || 'Účast' }].slice(-12);
  g.cupWinners = { ...C.champions };
  g.cupChamps = [...(g.cupChamps || []), { season: C.season, ...C.champions }].slice(-12);
  C.finished = true;
}

function extraItems(g) {
  const out = [];
  if (g.pre && g.pre.status === 'accepted' && g.pre.queue.length) out.push({ src: 'pre', ord: 0, ...g.pre.queue[0] });
  if (g.cups && g.cups.user.queue.length) out.push({ src: 'cup', ord: 1, ...g.cups.user.queue[0] });
  (g.friendlies || []).filter((f) => !f.played).forEach((f) => out.push({ src: 'fr', ord: 2, ...f }));
  return out.sort((a, b) => a.after - b.after || a.ord - b.ord);
}
function dueExtra(g) {
  if (!g || g.gameOver) return null;
  const it = extraItems(g)[0];
  return it && it.after <= g.round ? it : null;
}
const euroDue = (g) => !!dueExtra(g);

function euroFixture(g) {
  const q = dueExtra(g);
  materializeEuro(g, q.opp);
  const home = q.home ? g.clubId : q.opp;
  return { id: `x-${g.season}-${q.src}-${q.key}`, home, away: home === g.clubId ? q.opp : g.clubId, euro: true, kind: q.src, label: q.label, neutral: !!q.neutral };
}

function playedMinutes(T) {
  const mins = {};
  T.onPitch.forEach((e) => { mins[e.id] = e.subIn ? 30 : 90; });
  T.out.forEach((e) => { mins[e.id] = e.subIn ? 15 : 60; });
  return mins;
}

function gainSharpness(g, m, per90) {
  const us = m.userSide;
  if (!us) return;
  const mins = playedMinutes(m.teams[us]);
  g.players[g.clubId].forEach((p) => {
    if (p.sh === undefined) p.sh = 80;
    const mm = mins[p.id] || 0;
    if (mm) p.sh = clamp(Math.round(p.sh + (per90 * mm) / 90 * (p.sh > 85 ? 0.6 : 1)), 0, 100);
  });
}

function advanceCupMatch(g, m, q) {
  const C = g.cups;
  const U = C.user;
  const us = m.userSide;
  const gf = m.score[us]; const ga = m.score[other(us)];
  const verdict = gf > ga ? 'Výhra' : gf < ga ? 'Prohra' : 'Remíza';
  const gate = q.home && !q.neutral ? Math.round((financeBase(g) * 1.6) / 1000) * 1000 : 0;
  let prize = gate;
  U.log.push({ label: q.label, home: m.homeId, away: m.awayId, hg: m.score.home, ag: m.score.away, kind: q.kind, after: q.after });
  U.queue.shift();
  g.board = clamp(g.board + (gf > ga ? 2 : gf === ga ? 0.5 : -0.5), 0, 100);
  if (q.kind === 'lp') {
    const k = U.comp;
    const Cdef = EURO_COMPS[k];
    const E = C.comps[k];
    prize += gf > ga ? Cdef.win : gf === ga ? Cdef.draw : 0;
    euroRecord(E, m.homeId, m.awayId, m.score.home, m.score.away);
    lpMatchday(g, k, [g.clubId, q.opp]);
    const pos = euroTableOf(g, k).find((r) => r.id === g.clubId).pos;
    cupMsg(g, `${q.label}: ${verdict} ${gf}:${ga} – ${CLUB_BY_ID[q.opp].name}`, `${verdict} ${m.score.home}:${m.score.away} (${CLUB_BY_ID[m.homeId].name} – ${CLUB_BY_ID[m.awayId].name}). Prémie UEFA a vstupné: ${fmtFull(prize)}.\n\nV tabulce ligové fáze jsme na ${pos}. místě.`);
    if (E.md >= Cdef.lp) finishLP(g, k);
  } else {
    const T = U.tie;
    T.us += gf; T.them += ga;
    const legs = q.kind === 'q' ? 2 : T.legs;
    if (q.leg < legs) {
      cupMsg(g, `${q.label}: ${verdict} ${gf}:${ga}`, `První zápas s týmem ${CLUB_BY_ID[q.opp].name} skončil ${m.score.home}:${m.score.away}. O postupu rozhodne odveta.`);
    } else {
      let won = T.us > T.them;
      let extra = '';
      if (T.us === T.them) {
        const pa = clamp(0.5 + (clubStrength(g, g.clubId) - clubStrength(g, q.opp)) / 40, 0.3, 0.7);
        won = rnd() < pa;
        extra = won ? ' Rozhodl penaltový rozstřel v náš prospěch!' : ' V penaltovém rozstřelu jsme bohužel neuspěli.';
      }
      const agg = legs > 1 ? `Celkové skóre ${T.us}:${T.them}.` : `Finále skončilo ${gf}:${ga}.`;
      if (q.kind === 'q') {
        const tie = C.quals.find((t) => t.club === g.clubId && t.step === q.step && !t.done);
        Object.assign(tie, { sa: T.us, sb: T.them, w: won ? g.clubId : q.opp, note: extra ? ' (pen.)' : '', done: true });
        prize += EURO_COMPS[stepComp(q.step)].q;
        U.tie = null;
        const nx = qualStepDone(g, g.clubId, q.step, won);
        U.step = nx;
        if (!nx) {
          U.alive = false; U.result = `${EURO_COMPS[stepComp(q.step)].short}: ${QROUND[stepRnd(q.step)].label}`;
          cupMsg(g, `Konec v předkole (${stepLabel(q.step)})`, `${agg}${extra} ${CLUB_BY_ID[q.opp].name} postupuje dál a my pro letošek v Evropě končíme.`);
        } else if (stepRnd(nx) === 'LP') {
          U.comp = stepComp(nx);
          g.board = clamp(g.board + (won ? 5 : 0), 0, 100);
          cupMsg(g, won ? `Postup do ligové fáze: ${EURO_COMPS[U.comp].short}!` : `Pokračujeme v soutěži ${EURO_COMPS[U.comp].short}`, `${agg}${extra} ${won ? 'Postupujeme' : 'Z kvalifikace jsme vypadli, ale máme jistotu'} – čeká nás ligová fáze soutěže ${EURO_COMPS[U.comp].name}. Los proběhne po ${CUP_DRAW_AFTER}. ligovém kole.`);
        } else if (!won) cupMsg(g, `Přesun do soutěže ${EURO_COMPS[stepComp(nx)].short}`, `${agg}${extra} Ze soutěže ${EURO_COMPS[stepComp(q.step)].short} jsme vypadli, ale pokračujeme ve fázi ${stepLabel(nx).toLowerCase()}.`);
        else cupMsg(g, `Postup: ${stepLabel(nx)}`, `${agg}${extra} Postupujeme do další fáze předkol.`);
      } else {
        const k = U.comp;
        const Cdef = EURO_COMPS[k];
        const E = C.comps[k];
        const KT = E.ko[q.stage][q.idx];
        Object.assign(KT, { sa: KT.a === g.clubId ? T.us : T.them, sb: KT.a === g.clubId ? T.them : T.us, w: won ? g.clubId : q.opp, note: extra ? ' (pen.)' : '', done: true });
        U.tie = null;
        const S = EURO_KO[koStageIdx(q.stage)];
        if (!won) {
          U.alive = false; U.result = S.id === 'f' ? 'Finále' : S.label;
          cupMsg(g, `${Cdef.short}: konec ve fázi ${S.label.toLowerCase()}`, `${agg}${extra} ${CLUB_BY_ID[q.opp].name} postupuje dál.`);
        } else if (S.id === 'f') {
          U.alive = false; U.result = 'VÍTĚZ';
          prize += Cdef.ko.champ;
          g.board = clamp(g.board + 25, 0, 100);
          addMsg(g, 'vedeni', `VYHRÁLI JSME ${Cdef.acc.toUpperCase()}!`, `Historický úspěch! Ve finále (${Cdef.venue}) jsme porazili ${CLUB_BY_ID[q.opp].name}${extra}. Prémie za vítězství: ${fmtFull(Cdef.ko.champ)}.`);
        } else {
          const nst = EURO_KO[koStageIdx(q.stage) + 1];
          prize += Cdef.ko[nst.id];
          g.board = clamp(g.board + 4, 0, 100);
          cupMsg(g, `${Cdef.short}: postup do fáze ${nst.label.toLowerCase()}!`, `${agg}${extra} Postupujeme! Prémie ${fmtFull(Cdef.ko[nst.id])}.`);
        }
      }
    }
  }
  g.balance += prize;
  U.earned += prize;
  g.finances.push({ season: g.season, round: g.round, sponsor: 0, tv: prize - gate, gate, wages: 0, balance: g.balance, euro: true });
  if (g.finances.length > 40) g.finances = g.finances.slice(-40);
}

function advanceEuro(g, m) {
  const q = dueExtra(g);
  if (!q) return;
  catchUpTo(g, extraDateISO(g, q));
  applyMatchToPlayers(g, m);
  const us = m.userSide;
  const gf = m.score[us]; const ga = m.score[other(us)];
  const played = new Set([...m.teams[us].onPitch, ...m.teams[us].out].map((e) => e.id));
  const friendly = q.src !== 'cup';
  if (!friendly) resolvePress(g, `X${g.season}-${q.src}-${q.key}`, gf, ga);
  g.players[g.clubId].forEach((p) => {
    if (played.has(p.id)) p.morale = clamp(p.morale + (friendly ? (gf > ga ? 2 : gf === ga ? 1 : -1) : gf > ga ? 6 : gf === ga ? 1 : -4), 5, 100);
    p.fitness = clamp(Math.round(p.fitness + (100 - p.fitness) * 0.45 + 4), 0, 100);
  });
  gainSharpness(g, m, q.src === 'pre' ? 22 : q.src === 'fr' ? 16 : 10);
  cohesionAfterMatch(g, m, us, q.src === 'cup' ? 3 : 4);
  if (q.src === 'cup') advanceCupMatch(g, m, q);
  else if (q.src === 'pre') advancePre(g, m, q);
  else advanceFriendly(g, m, q);
  cupsTick(g);
  if (g.round >= roundsOf(g) && !g.seasonOver && !g.gameOver && !dueExtra(g)) endSeason(g);
}

function migrateV2(g) {
  Object.values(g.players).forEach((sq) => sq.forEach((p) => { ensureProfile(p); if (p.bapps === undefined) Object.assign(p, { bapps: 0, eapps: 0, egoals: 0 }); }));
  setupReserve(g);
  g.euro = null;
  g.version = SAVE_VERSION;
  return g;
}

const PRE_NAMES_TOP = ['Alpský letní pohár (Rakousko)', 'Turnaj v Tyrolsku (Rakousko)', 'Salcburský letní pohár (Rakousko)', 'Letní turnaj v Korutanech (Rakousko)'];
const aiSharp = (g) => clamp(70 + g.round * 2.5, 70, 96);
const winterGap = (g) => Math.floor(roundsOf(g) / 2);

function initSharpness(g) {
  [g.clubId, g.reserveId].forEach((id) => (g.players[id] || []).forEach((p) => { p.sh = randInt(42, 56); }));
}

function decaySharpness(g, played) {
  g.players[g.clubId].forEach((p) => {
    if (p.sh === undefined) p.sh = 80;
    if (!played.has(p.id)) p.sh = Math.max(30, p.sh - (p.injury > 0 ? 5 : 3));
  });
}

function sharpInfo(v) {
  if (v >= 85) return { label: 'Ve formě', cls: 'text-emerald-300' };
  if (v >= 70) return { label: 'Dobrá', cls: 'text-lime-300' };
  if (v >= 55) return { label: 'Rozehrává se', cls: 'text-amber-300' };
  return { label: 'Bez zápasů', cls: 'text-rose-300' };
}

function setupPre(g) {
  const L = LEAGUE_BY_ID[userLeague(g)];
  const our = clubStrength(g, g.clubId);
  const tier = L.tier;
  const used = new Set([g.clubId, g.reserveId]);
  const near = (ids, n, spread) => shuffle(ids.filter((id) => !used.has(id) && Math.abs(clubStrength(g, id) - our) <= spread)).slice(0, n);
  const domestic = Object.keys(g.clubs).filter((id) => CLUB_BY_ID[id] && !RESERVE_PARENT[id] && clubNation(id) === userNation(g) && Math.abs(LEAGUE_BY_ID[g.clubs[id].lg].tier - tier) <= 1);
  const picks = [];
  const take = (arr) => arr.forEach((id) => { if (picks.length < 3 && !used.has(id)) { picks.push(id); used.add(id); } });
  if (tier <= 2) {
    const foreign = EURO_LIST.filter((c) => c.country !== userNation(g)).map((c) => c.id);
    take(near(foreign, 2, 5));
    if (picks.length < 2) take(foreign.filter((id) => !used.has(id)).sort((a, b) => Math.abs(clubStrength(g, a) - our) - Math.abs(clubStrength(g, b) - our)).slice(0, 2 - picks.length));
  }
  take(near(domestic.filter((id) => g.clubs[id].lg !== userLeague(g)), 3, 6));
  take(near(domestic, 3, 10));
  take(near(domestic, 3, 25));
  const bill = financeBase(g);
  const prize = [1.2, 0.8, 0.5, 0.3].map((x) => roundMoney(bill * x));
  const abroad = tier <= 2;
  const name = abroad ? pick(PRE_NAMES_TOP) : `Letní pohár ${CLUB_BY_ID[g.clubId].nick === CLUB_BY_ID[g.clubId].name ? CLUB_BY_ID[g.clubId].short : CLUB_BY_ID[g.clubId].nick}`;
  const order = [g.clubId, ...shuffle(picks)];
  g.pre = { season: g.season, status: 'offer', name, abroad, teams: order, sf: [[order[0], order[1]], [order[2], order[3]]], res: {}, prize, place: null, queue: [] };
  addMsg(g, 'vedeni', `Pozvánka: ${name}`, `Před startem sezóny nás pořadatelé zvou na přípravný turnaj čtyř týmů${abroad ? ' během soustředění v Rakousku' : ' na našem stadionu'}.\n\nÚčastníci: ${order.map((id) => CLUB_BY_ID[id].name).join(', ')}.\nSemifinále: ${CLUB_BY_ID[order[0]].nick} – ${CLUB_BY_ID[order[1]].nick} a ${CLUB_BY_ID[order[2]].nick} – ${CLUB_BY_ID[order[3]].nick}, potom finále a zápas o 3. místo.\n\nOdměny: vítěz ${fmtFull(prize[0])}, 2. místo ${fmtFull(prize[1])}, 3. místo ${fmtFull(prize[2])}, 4. místo ${fmtFull(prize[3])}.\n\nTurnajové zápasy nabírají zápasovou kondici zhruba dvakrát rychleji než mistrovská utkání a nezapočítávají se do statistik. Přihlásit se můžeš na Přehledu nebo v Kalendáři – nabídka platí do 1. ligového kola.`);
}

function respondPre(g, accept) {
  const P = g.pre;
  if (!P || P.status !== 'offer' || g.round > 0) return { error: 'Nabídka už neplatí.' };
  if (!accept) { P.status = 'declined'; return { ok: 'Účast v přípravném turnaji jsi odmítl.' }; }
  P.status = 'accepted';
  P.queue = [{ key: 'sf', after: 0, stage: 'sf', opp: P.sf[0][1], home: true, neutral: P.abroad, label: `${P.name} · semifinále` }];
  return { ok: `Přihlášeno: ${P.name}. Semifinále se hraje ještě před 1. ligovým kolem.` };
}

function preResult(g, q, m) {
  const us = m.userSide; const gf = m.score[us]; const ga = m.score[other(us)];
  let won = gf > ga; let note = '';
  if (gf === ga) { won = rnd() < clamp(0.5 + (clubStrength(g, g.clubId) - clubStrength(g, q.opp)) / 40, 0.3, 0.7); note = ' (pen.)'; }
  return { a: g.clubId, b: q.opp, sa: gf, sb: ga, w: won ? g.clubId : q.opp, note };
}

function advancePre(g, m, q) {
  const P = g.pre;
  P.queue.shift();
  const rec = preResult(g, q, m);
  const won = rec.w === g.clubId;
  if (q.stage === 'sf') {
    P.res.sf1 = rec;
    const [c, d] = P.sf[1];
    P.res.sf2 = koWinner(g, c, d, 1);
    const w2 = P.res.sf2.w; const l2 = w2 === c ? d : c;
    const stage = won ? 'f' : 't';
    P.queue.push({ key: stage, after: 0, stage, opp: won ? w2 : l2, home: true, neutral: P.abroad, label: `${P.name} · ${won ? 'finále' : 'zápas o 3. místo'}` });
    addMsg(g, 'kadr', `${P.name}: ${won ? 'jsme ve finále' : 'hrajeme o 3. místo'}`, `Semifinále: ${CLUB_BY_ID[g.clubId].nick} – ${CLUB_BY_ID[q.opp].nick} ${rec.sa}:${rec.sb}${rec.note}. Druhé semifinále: ${CLUB_BY_ID[c].nick} – ${CLUB_BY_ID[d].nick} ${P.res.sf2.sa}:${P.res.sf2.sb}${P.res.sf2.note}.\n\n${won ? `Ve finále nás čeká ${CLUB_BY_ID[w2].name}.` : `O 3. místo zabojujeme s týmem ${CLUB_BY_ID[l2].name}.`}`);
    return;
  }
  const sf1 = P.res.sf1; const sf2 = P.res.sf2;
  const L1 = sf1.w === sf1.a ? sf1.b : sf1.a; const L2 = sf2.w === sf2.a ? sf2.b : sf2.a;
  if (q.stage === 'f') { P.res.f = rec; P.res.t = koWinner(g, L1, L2, 1); } else { P.res.t = rec; P.res.f = koWinner(g, sf1.w, sf2.w, 1); }
  const lose = (r) => (r.w === r.a ? r.b : r.a);
  P.order = [P.res.f.w, lose(P.res.f), P.res.t.w, lose(P.res.t)];
  P.place = P.order.indexOf(g.clubId) + 1;
  P.status = 'done';
  const prize = P.prize[P.place - 1];
  g.balance += prize;
  g.finances.push({ season: g.season, round: g.round, sponsor: prize, tv: 0, gate: 0, wages: 0, balance: g.balance, euro: true });
  if (P.place === 1) g.board = clamp(g.board + 2, 0, 100);
  addMsg(g, 'vedeni', P.place === 1 ? `Vyhráli jsme turnaj ${P.name}!` : `${P.name}: ${P.place}. místo`, `${q.stage === 'f' ? 'Finále' : 'Zápas o 3. místo'}: ${CLUB_BY_ID[g.clubId].nick} – ${CLUB_BY_ID[q.opp].nick} ${rec.sa}:${rec.sb}${rec.note}.\n\nKonečné pořadí:\n${P.order.map((id, i) => `${i + 1}. ${CLUB_BY_ID[id].name}`).join('\n')}\n\nOdměna od pořadatelů: ${fmtFull(prize)}. Hráči, kteří nastoupili, výrazně zlepšili zápasovou kondici.`);
}

function cupReservedSlots(g) {
  const C = g.cups;
  const s = new Set();
  if (!C || !C.user.alive) return s;
  const U = C.user;
  if (!U.comp) { const ord = ['Q2', 'Q3', 'PO']; const from = U.step ? Math.max(0, ord.indexOf(stepRnd(U.step))) : 0; ord.slice(from).forEach((r) => QROUND[r].slots.forEach((x) => s.add(x))); CUP_KEYS.forEach((k) => LP_SLOTS[k].forEach((x) => s.add(x))); } else if (!C.comps || C.comps[U.comp].md < EURO_COMPS[U.comp].lp) LP_SLOTS[U.comp].forEach((x) => s.add(x));
  EURO_KO.forEach((S) => S.slots.forEach((x) => s.add(x)));
  return s;
}

function friendlyCapacity(g, gap) {
  const R = roundsOf(g);
  if (gap < g.round || gap >= R || g.seasonOver) return 0;
  const used = (g.friendlies || []).filter((f) => f.after === gap && !f.played).length + (g.friendlies || []).filter((f) => f.after === gap && f.played).length;
  const base = gap === 0 ? 2 : gap === winterGap(g) ? 3 : 1;
  const queued = g.cups ? g.cups.user.queue.filter((q) => q.after === gap).length : 0;
  const blocked = Math.max(queued, cupReservedSlots(g).has(gap) ? 1 : 0);
  return Math.max(0, base - used - blocked);
}

function friendlyMoney(g, opp, home) {
  const bill = financeBase(g);
  const diff = clubStrength(g, opp) - clubStrength(g, g.clubId);
  if (home) {
    const gate = Math.round((bill * 0.35 * (1 + clamp(diff / 8, 0, 3))) / 1000) * 1000;
    const fee = diff > 4 ? Math.round((bill * 0.3 * (diff - 4)) / 1000) * 1000 : 0;
    return { gate, fee, net: gate - fee };
  }
  const fee = Math.round((bill * 0.12 * (1 + clamp(-diff / 8, 0, 2))) / 1000) * 1000;
  return { gate: 0, fee: -fee, net: fee };
}

function scheduleFriendly(g, gap, opp, home) {
  if (!CLUB_BY_ID[opp] || opp === g.clubId || opp === g.reserveId || RESERVE_PARENT[opp] === g.clubId) return { error: 'Tohoto soupeře nelze vyzvat.' };
  if (friendlyCapacity(g, gap) <= 0) return { error: 'V tomto termínu už není volné místo.' };
  g.friendlies = g.friendlies || [];
  if (g.friendlies.some((f) => !f.played && f.opp === opp)) return { error: 'S tímto klubem už máš přátelák domluvený.' };
  const money = friendlyMoney(g, opp, home);
  if (money.net < 0 && g.balance + money.net < 0) return { error: 'Na startovné soupeře nemáš v pokladně dost peněz.' };
  g.friendlies.push({ key: `fr-${uid()}`, season: g.season, after: gap, opp, home, label: `Přátelské utkání · ${CLUB_BY_ID[opp].name}`, played: false, money });
  return { ok: `Přátelák s týmem ${CLUB_BY_ID[opp].name} je domluvený ${gap === 0 ? 'před 1. ligovým kolem' : `po ${gap}. ligovém kole`}.` };
}

function cancelFriendly(g, key) {
  const f = (g.friendlies || []).find((x) => x.key === key);
  if (!f || f.played) return { error: 'Zápas už nelze zrušit.' };
  g.friendlies = g.friendlies.filter((x) => x.key !== key);
  return { ok: `Přátelák s týmem ${CLUB_BY_ID[f.opp].name} byl zrušen.` };
}

function advanceFriendly(g, m, q) {
  const f = g.friendlies.find((x) => x.key === q.key);
  if (!f) return;
  f.played = true; f.hg = m.score.home; f.ag = m.score.away;
  const money = f.money || friendlyMoney(g, q.opp, q.home);
  g.balance += money.net;
  g.finances.push({ season: g.season, round: g.round, sponsor: 0, tv: money.net - money.gate, gate: money.gate, wages: 0, balance: g.balance, euro: true });
  if (g.finances.length > 40) g.finances = g.finances.slice(-40);
  const us = m.userSide; const gf = m.score[us]; const ga = m.score[other(us)];
  addMsg(g, 'kadr', `Přátelák: ${CLUB_BY_ID[m.homeId].nick} ${m.score.home}:${m.score.away} ${CLUB_BY_ID[m.awayId].nick}`, `${gf > ga ? 'Výhra' : gf < ga ? 'Prohra' : 'Remíza'} v přátelském utkání s týmem ${CLUB_BY_ID[q.opp].name}. Výsledek se nezapočítává do tabulky ani statistik hráčů.\n\nFinance zápasu: ${money.net >= 0 ? '+' : ''}${fmtFull(money.net)}${money.fee > 0 ? ` (vstupné ${fmtFull(money.gate)}, startovné soupeři ${fmtFull(money.fee)})` : ''}. Hráči, kteří nastoupili, si zlepšili zápasovou kondici.`);
}

function ensureV5(g) {
  if (!g.coef) g.coef = { ...CUP_COEF };
  if (!g.friendlies) g.friendlies = [];
  if (g.pre === undefined) g.pre = null;
  Object.values(g.players).forEach((sq) => sq.forEach((p) => { if (p.sh === undefined) p.sh = 80; }));
  if (!g.cups) { setupEuro(g); cupsTick(g); }
  if (!g.date) g.date = g.round > 0 ? roundDateISO(g, Math.min(g.round, roundsOf(g))) : seasonStartISO(g);
  ensureV6(g);
  ensureV7(g);
  ensureV8(g);
}

/* ---- Herní kalendář po dnech ---- */
const DAY_MS = 86400000;
const CZ_DAYS = ['Neděle', 'Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota'];
const isoOf = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
const dOf = (iso) => new Date(`${iso}T12:00:00Z`);
const addDays = (iso, n) => isoOf(new Date(dOf(iso).getTime() + n * DAY_MS));
const daysBetween = (a, b) => Math.round((dOf(b) - dOf(a)) / DAY_MS);
const seasonYear = (g) => 2025 + g.season;
const seasonStartISO = (g) => isoOf(new Date(Date.UTC(seasonYear(g), 6, 1, 12)));
const nextSatUTC = (y, m, d) => { const t = new Date(Date.UTC(y, m, d, 12)); return new Date(t.getTime() + ((6 - t.getUTCDay() + 7) % 7) * DAY_MS); };
function fmtDateCz(iso, short) {
  if (!iso) return '';
  const d = dOf(iso);
  return `${short ? CZ_DAYS[d.getUTCDay()].slice(0, 2) : CZ_DAYS[d.getUTCDay()]} ${d.getUTCDate()}. ${d.getUTCMonth() + 1}. ${d.getUTCFullYear()}`;
}

function spreadDates(firstSat, weeks, n) {
  if (n <= 1) return [isoOf(firstSat)];
  let offs;
  if (n <= weeks + 1) offs = Array.from({ length: n }, (_, i) => Math.round((i * weeks) / (n - 1)) * 7);
  else {
    const cands = [];
    for (let w = 0; w <= weeks; w++) { cands.push(w * 7); if (w < weeks) cands.push(w * 7 + 4); }
    offs = Array.from({ length: n }, (_, i) => cands[Math.min(cands.length - 1, Math.round((i * (cands.length - 1)) / (n - 1)))]);
  }
  return offs.map((d) => isoOf(new Date(firstSat.getTime() + d * DAY_MS)));
}
function roundDateISO(g, r) {
  const R = roundsOf(g); const Y = seasonYear(g); const A = Math.floor(R / 2);
  if (r <= A) return spreadDates(nextSatUTC(Y, 6, 25), 20, A)[clamp(r - 1, 0, A - 1)];
  return spreadDates(nextSatUTC(Y + 1, 1, 6), 16, R - A)[clamp(r - A - 1, 0, R - A - 1)];
}

function extraDateISO(g, q) {
  const R = roundsOf(g); const Y = seasonYear(g); const gap = q.after;
  const played = (g.friendlies || []).filter((f) => f.played && f.after === gap).length
    + (g.cups ? g.cups.user.log.filter((l) => l.after === gap).length : 0)
    + (gap === 0 && g.pre && g.pre.season === g.season && g.pre.res && g.pre.res.sf1 ? (g.pre.status === 'done' ? 2 : 1) : 0);
  let base; let step = 1;
  if (gap === 0) { base = isoOf(nextSatUTC(Y, 6, 8)); step = 3; }
  else if (gap >= R) base = addDays(roundDateISO(g, R), 4);
  else if (gap === Math.floor(R / 2)) { base = isoOf(new Date(Date.UTC(Y + 1, 0, 20, 12))); step = 3; }
  else base = addDays(roundDateISO(g, gap), 3);
  return addDays(base, played * step);
}

function nextEventInfo(g) {
  if (!g || g.gameOver) return null;
  if (g.seasonOver) return { kind: 'season', date: null, label: 'Konec sezóny' };
  const q = dueExtra(g);
  if (q) return { kind: q.src, date: extraDateISO(g, q), opp: q.opp, home: q.home, neutral: !!q.neutral, label: q.label };
  if (g.round >= roundsOf(g)) return { kind: 'wait', date: g.date, label: 'Čeká se na konec sezóny' };
  const f = g.fixtures[g.round].find((x) => x.home === g.clubId || x.away === g.clubId);
  return { kind: 'league', date: roundDateISO(g, g.round + 1), opp: f ? (f.home === g.clubId ? f.away : f.home) : null, home: f ? f.home === g.clubId : false, label: `${LEAGUE_BY_ID[userLeague(g)].full} · ${g.round + 1}. kolo` };
}

/* ---- Realismus: profil trenéra, souhra, rozpočty, dny, skauting a média ---- */
const MGR_SPECS = {
  taktik: { label: 'Taktik', icon: Target, tone: 'text-sky-300', desc: 'Tým rychleji pochopí tvé taktické pokyny a lépe funguje jako celek.', perks: ['Taktická souhra roste o 50 % rychleji', 'Vyšší startovní souhra a menší propad po změně rozestavení', 'Bonus 1,5 % k výkonu týmu v zápase'] },
  motivator: { label: 'Motivátor', icon: Flame, tone: 'text-amber-300', desc: 'Udržíš kabinu nahoře a umíš tým vyburcovat k obratu.', perks: ['Výhry zvedají morálku víc, prohry jí berou méně', 'Silnější účinek odpovědí na tiskových konferencích', 'Víc šancí, když tým po 55. minutě prohrává'] },
  mladez: { label: 'Práce s mládeží', icon: Sprout, tone: 'text-emerald-300', desc: 'Talenti pod tvým vedením rychleji dorůstají ke svému potenciálu.', perks: ['Hráči do 21 let se během sezóny zlepšují rychleji', 'Silnější letní růst mladíků v A i B-týmu', 'Akademie posílá talenty s vyšším potenciálem'] },
};
const MGR_NATS = [['CZE', 'Česko'], ['SVK', 'Slovensko'], ['POL', 'Polsko'], ['GER', 'Německo'], ['AUT', 'Rakousko'], ['HUN', 'Maďarsko'], ['CRO', 'Chorvatsko'], ['SRB', 'Srbsko'], ['SLO', 'Slovinsko'], ['UKR', 'Ukrajina'], ['NED', 'Nizozemsko'], ['BEL', 'Belgie'], ['DEN', 'Dánsko'], ['NOR', 'Norsko'], ['SWE', 'Švédsko'], ['ENG', 'Anglie'], ['SCO', 'Skotsko'], ['IRL', 'Irsko'], ['FRA', 'Francie'], ['ESP', 'Španělsko'], ['POR', 'Portugalsko'], ['ITA', 'Itálie'], ['BRA', 'Brazílie'], ['ARG', 'Argentina']];
const NAT_NAME = Object.fromEntries(MGR_NATS);
const isSpec = (g, s) => !!(g && g.manager && g.manager.spec === s);
const specOf = (g) => MGR_SPECS[(g.manager || {}).spec] || MGR_SPECS.taktik;
const initials = (n) => String(n || 'T').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const MONTHS_CZ = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const signed = (v) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(Math.round(v))}`;

/* Mzdy podle reality české ligy (týdně): velká trojka > zbytek 1. ligy > FNL > ČFL/MSFL > divize > kraj */
const BIG3 = new Set(['slavia-praha', 'sparta-praha', 'viktoria-plzen']);
const TIER_WAGE = { 1: 2.5, 2: 1.6, 3: 1.2, 4: 0.7, 5: 0.5, 6: 0.35, 7: 0.25, 8: 0.18, 9: 0.13, 10: 0.1 };
const WAGE_REF_K = 0.97;
function wageMult(g, cid) {
  const c = g.clubs && g.clubs[cid];
  const L = c && LEAGUE_BY_ID[c.lg];
  if (!L) return null;
  if (L.country === 'CZE') {
    const big = BIG3.has(cid) || BIG3.has(RESERVE_PARENT[cid]);
    if (L.tier === 1) return big ? 4.5 : TIER_WAGE[1];
    return (TIER_WAGE[L.tier] || 0.5) * (big ? 1.6 : 1);
  }
  const C = COUNTRY_BY_CODE[L.country];
  const par = RESERVE_PARENT[cid] ? CLUB_BY_ID[RESERVE_PARENT[cid]] : null;
  const wf = par ? Math.max(1, Math.sqrt(par.wf || 1)) : (CLUB_BY_ID[cid] && CLUB_BY_ID[cid].wf) || 1;
  return (C.wage[L.tier - 1] || C.wage[C.wage.length - 1]) * wf;
}
const roundWage = (v) => (v >= 20000 ? Math.round(v / 500) * 500 : v >= 2000 ? Math.round(v / 100) * 100 : Math.round(v / 10) * 10);
const roundMoney = (v) => (Math.abs(v) >= 1e6 ? Math.round(v / 10000) * 10000 : Math.abs(v) >= 1e4 ? Math.round(v / 1000) * 1000 : Math.round(v / 10) * 10);
function fairWage(p, mult) {
  const h = ((strHash(`w:${p.id}`) >>> 0) % 1000) / 1000;
  const exp = p.age >= 30 ? 1.1 : p.age <= 20 ? 0.75 : p.age <= 22 ? 0.9 : 1;
  return Math.max(100, roundWage(1800 * Math.pow(1.135, p.ovr - 50) * mult * (0.85 + h * 0.3) * exp));
}
function applyClubWages(g, cid, mode = 'fair') {
  const mult = wageMult(g, cid);
  if (!mult || !g.players[cid]) return;
  g.players[cid].forEach((p) => {
    const f = fairWage(p, mult);
    p.wage = mode === 'blend' && p.wage > 0 ? roundWage(clamp((p.wage + f) / 2, f * 0.8, f * 1.3)) : f;
  });
}
function applyAllWages(g, userMode = 'fair') {
  Object.keys(g.players).forEach((cid) => applyClubWages(g, cid, cid === g.clubId || cid === g.reserveId ? userMode : 'fair'));
}
const wageBill = (g) => g.players[g.clubId].reduce((s, p) => s + p.wage, 0) + reserveWages(g) + academyWages(g);
function priceEntries(g, entries) {
  const mult = wageMult(g, g.clubId) || 1;
  entries.forEach((e) => {
    const src = e.source === 'league' && g.players[e.clubId] ? g.players[e.clubId].find((x) => x.id === e.player.id) : null;
    const k = e.source === 'free' ? 1.15 : e.source === 'abroad' ? 1.25 : 1.1;
    e.player.wage = roundWage(Math.max(fairWage(e.player, mult) * k, src ? src.wage * 1.05 : 0));
  });
}
function monthlyIncome(g) {
  const bill = financeBase(g);
  const tier = LEAGUE_BY_ID[userLeague(g)].tier;
  const tvK = tier === 1 ? 1.5 : tier === 2 ? 0.6 : 0.1;
  return { sponsor: roundMoney(bill * (3.4 - tvK) * (0.9 + g.board / 650)), tv: roundMoney(bill * tvK) };
}
const homeGateK = (g) => 18.75 / Math.max(6, roundsOf(g) / 2);
function finAdd(g, k, v) {
  if (!v) return;
  if (!g.finAcc) g.finAcc = { sponsor: 0, tv: 0, gate: 0, wages: 0 };
  if (k in g.finAcc) g.finAcc[k] += v;
  if (!g.sfin || g.sfin.season !== g.season) g.sfin = { season: g.season, sponsor: 0, tv: 0, gate: 0, wages: 0, tin: 0, tout: 0 };
  g.sfin[k] = (g.sfin[k] || 0) + v;
  if (k === 'wages') { if (!g.mAcc) g.mAcc = { wages: 0 }; g.mAcc.wages += v; }
}

/* Přestupní okna: léto 1. 7. – 1. 9., zima 7. 1. – 20. 2. */
function transferWindow(g, iso) {
  const d = iso || g.date || seasonStartISO(g); const Y = seasonYear(g);
  const sumEnd = `${Y}-09-01`; const winStart = `${Y + 1}-01-07`; const winEnd = `${Y + 1}-02-20`;
  if (d <= sumEnd) return { open: true, until: sumEnd, text: `Letní přestupní okno je otevřené do ${fmtDateCz(sumEnd, true)}.` };
  if (d < winStart) return { open: false, opens: winStart, text: `Přestupní okno je zavřené, zimní okno se otevře ${fmtDateCz(winStart, true)}. Volné hráče lze podepsat kdykoli.` };
  if (d <= winEnd) return { open: true, until: winEnd, text: `Zimní přestupní okno je otevřené do ${fmtDateCz(winEnd, true)}.` };
  return { open: false, opens: null, text: 'Přestupní okno je zavřené až do léta. Volné hráče lze podepsat kdykoli.' };
}
function windowNews(g, iso) {
  const Y = seasonYear(g);
  if (iso === `${Y}-09-02`) addMsg(g, 'prestupy', 'Letní přestupní okno je zavřené', `Až do otevření zimního okna (${fmtDateCz(`${Y + 1}-01-07`)}) už nelze kupovat ani prodávat hráče s platnou smlouvou. Volné hráče bez klubu můžeš podepsat kdykoli.`);
  else if (iso === `${Y + 1}-01-07`) { refreshMarket(g); addMsg(g, 'prestupy', 'Zimní přestupní okno je otevřené', `Okno potrvá do ${fmtDateCz(`${Y + 1}-02-20`)}. Skauti aktualizovali přestupní listinu.`); }
  else if (iso === `${Y + 1}-02-21`) addMsg(g, 'prestupy', 'Zimní přestupní okno je zavřené', 'Do konce sezóny už nelze kupovat ani prodávat hráče s platnou smlouvou. Volní hráči jsou k dispozici i nadále.');
}

/* Fáze sezóny pro horní lištu */
function seasonPhase(g) {
  const R = roundsOf(g); const Y = seasonYear(g); const A = Math.floor(R / 2);
  if (g.seasonOver) return { key: 'end', label: 'Sezóna skončila' };
  if (g.round >= R) return { key: 'end', label: 'Po posledním kole' };
  if (g.round === 0) return { key: 'pre', label: `Přípravné období (Léto ${Y})` };
  if (g.round === A) return { key: 'winter', label: `Zimní přestávka (${Y}/${String(Y + 1).slice(2)}) · jaro začíná ${fmtDateCz(roundDateISO(g, A + 1), true)}` };
  return { key: g.round < A ? 'autumn' : 'spring', label: `${g.round < A ? 'Podzimní' : 'Jarní'} část · ${g.round + 1}. kolo z ${R}` };
}

/* Zranění po dnech (1–4 týdny) */
const INJURIES = [
  { t: 'natažený sval', d: [7, 14], w: 6 },
  { t: 'natažený zadní stehenní sval', d: [10, 21], w: 4 },
  { t: 'výron kotníku', d: [10, 24], w: 4 },
  { t: 'pohmožděné koleno', d: [7, 14], w: 3 },
  { t: 'natržený lýtkový sval', d: [14, 28], w: 2 },
  { t: 'zhmožděné stehno', d: [7, 10], w: 3 },
  { t: 'zánět achillovy šlachy', d: [10, 21], w: 2 },
  { t: 'podvrtnuté koleno', d: [14, 28], w: 2 },
  { t: 'otřes mozku', d: [7, 12], w: 1 },
  { t: 'naražená žebra', d: [7, 14], w: 2 },
  { t: 'přetížená třísla', d: [7, 12], w: 3 },
];
const injLabel = (p) => (p.injDays > 0 ? `${p.injDays} ${plural(p.injDays, 'den', 'dny', 'dní')}` : `${p.injury} ${plural(p.injury, 'týden', 'týdny', 'týdnů')}`);
const injShort = (p) => (p.injDays > 0 ? `${p.injDays} d.` : `${p.injury} t.`);
function gamesUntil(g, back) {
  let n = 0;
  for (let r = g.round + 1; r <= roundsOf(g); r += 1) { const dt = roundDateISO(g, r); if (dt > back) break; if (dt > g.date) n += 1; }
  return n;
}
function injurePlayer(g, p, cid, src = 'match', imp = false) {
  const it = weightedPick(INJURIES, (x) => x.w);
  const hi = src === 'match' ? it.d[1] : Math.min(it.d[1], 14);
  const days = randInt(it.d[0], Math.max(it.d[0], hi));
  const own = cid === g.clubId || cid === g.reserveId;
  if (!own) { p.injury = Math.max(p.injury, Math.ceil(days / 7)); return null; }
  if ((p.injDays || 0) >= days) return null;
  p.injDays = days; p.injury = Math.ceil(days / 7); p.injType = it.t;
  if (cid !== g.clubId) return null;
  const back = addDays(g.date || seasonStartISO(g), days);
  const games = gamesUntil(g, back);
  const where = src === 'training' ? 'v tréninku' : 'v zápase';
  addMsg(g, 'zraneni', `Lékařská zpráva: ${p.name}`, `${p.name} si ${where} přivodil zranění.\n\nDiagnóza: ${it.t}\nPředpokládaná doba léčby: ${days} dní (${Math.ceil(days / 7)} ${plural(Math.ceil(days / 7), 'týden', 'týdny', 'týdnů')})\nOčekávaný návrat do tréninku: ${fmtDateCz(back)}\n\n${games ? `Hráč pravděpodobně vynechá ${games} ${plural(games, 'ligové kolo', 'ligová kola', 'ligových kol')}.` : 'Do dalšího ligového kola by měl být fit.'} Do uzdravení ho nelze postavit do sestavy.`, { imp, med: { pid: p.id, type: it.t, days, back } });
  return g.inbox[0].id;
}

/* Taktická souhra */
function cohFactor(g) { const s = g.souhra ?? 60; return (0.965 + s * 0.00045) * (isSpec(g, 'taktik') ? 1.015 : 1); }
const cohInfo = (v) => (v >= 80 ? { label: 'Výborná', bar: 'bg-emerald-400' } : v >= 65 ? { label: 'Dobrá', bar: 'bg-lime-400' } : v >= 50 ? { label: 'Průměrná', bar: 'bg-amber-400' } : { label: 'Slabá', bar: 'bg-rose-500' });
function cohesionAfterMatch(g, m, side, gain) {
  const T = side && m.teams ? m.teams[side] : null;
  if (!T) return;
  syncCustom(g);
  const shape = T.formation === 'vlastní' ? `v:${shapeName(fslots('vlastní'))}` : T.formation;
  const tk = isSpec(g, 'taktik');
  let s = g.souhra ?? 55;
  if (g.cohForm && g.cohForm !== shape) s -= tk ? 5 : 9;
  g.cohForm = shape;
  s += gain * (tk ? 1.5 : 1) * Math.max(0, 100 - s) / 55;
  g.souhra = clamp(Math.round(s * 10) / 10, 20, 100);
}
function youthGrowth(g, cid, p) {
  const dev = seasonGrowth(p);
  if (dev > 0 && p.age <= 22 && (cid === g.clubId || cid === g.reserveId) && isSpec(g, 'mladez')) return Math.min(Math.max(0, (p.pa || p.ovr) - p.ovr), Math.round(dev * 1.4 + 0.4));
  return dev;
}
const mgrMorale = (g, d) => (isSpec(g, 'motivator') ? (d > 0 ? Math.round(d * 1.3) : Math.round(d * 0.7)) : d);

/* Skautské zprávy */
function eventKey(g) {
  const q = dueExtra(g);
  return q ? `X${g.season}-${q.src}-${q.key}` : `L${g.season}-${g.round}`;
}
function clubForm(g, cid, n = 5) {
  const out = [];
  for (let r = g.round - 1; r >= 0 && out.length < n; r -= 1) {
    const f = (g.fixtures[r] || []).find((x) => x.home === cid || x.away === cid);
    if (!f || !f.played) continue;
    const gf = f.home === cid ? f.hg : f.ag; const ga = f.home === cid ? f.ag : f.hg;
    out.push(gf > ga ? 'V' : gf < ga ? 'P' : 'R');
  }
  return out.reverse();
}
function teamRatings(players, formation, ids) {
  const slots = fslots(formation);
  const byId = Object.fromEntries(players.map((p) => [p.id, p]));
  const lineup = ids || autoLineup(players, formation).lineup;
  return lineupRatings(lineup.map((id, i) => (byId[id] && slots[i] ? { p: byId[id], slot: slots[i].pos, key: slotKey(slots[i]) } : null)).filter(Boolean));
}
function scoutReport(g, ev) {
  const opp = ev.opp; const oc = CLUB_BY_ID[opp];
  if (!oc) return null;
  if (!g.players[opp] && ev.kind === 'cup') materializeEuro(g, opp);
  const sq = g.players[opp];
  if (!sq || sq.length < 11) return null;
  const tac = g.aiTactics[opp] || { formation: '4-4-2', style: 'bal' };
  syncCustom(g);
  const r1 = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 10) / 10]));
  const th = r1(teamRatings(sq, tac.formation));
  const ou = r1(teamRatings(g.players[g.clubId], g.formation, g.lineup));
  const league = ev.kind === 'league';
  const table = league ? computeTable(g) : null;
  const pos = table && g.round > 0 ? (table.find((r) => r.id === opp) || {}).pos || null : null;
  const form = league ? clubForm(g, opp, 5) : [];
  const dang = sq.filter((p) => isAvailable(p) && p.pos !== 'BR').map((p) => ({ p, s: (p.goals || 0) * 4 + (p.assists || 0) * 2 + (p.ovr - 55) * 1.3 + (p.pos === 'ÚTO' ? 4 : p.pos === 'ZÁL' ? 1.5 : 0) })).sort((a, b) => b.s - a.s).slice(0, 2).map((x) => x.p);
  const missing = sq.filter((p) => !isAvailable(p) && p.ovr >= th.overall).length;
  const diff = ou.overall - th.overall;
  const verdict = diff >= 4 ? 'jsme jasnými favority' : diff >= 1.5 ? 'mírnými favority jsme my' : diff > -1.5 ? 'čeká nás vyrovnaný souboj' : diff > -4 ? 'soupeř je mírným favoritem' : 'soupeř je výrazně silnější';
  const st = STYLES[tac.style] || STYLES.bal;
  const R = Math.round;
  const tips = [];
  if (th.att > ou.def + 2) tips.push(`Jejich útok (${R(th.att)}) je silnější než naše obrana (${R(ou.def)}). Pomůže nižší obranná linie a méně riskantní rozehrávka.`);
  if (th.mid > ou.mid + 2) tips.push(`Ve středu pole budou silnější (${R(th.mid)} vs. ${R(ou.mid)}). Zvaž formaci se třemi středními záložníky.`);
  else if (ou.mid > th.mid + 2) tips.push('Záloha je naší výhodou. Držme míč a diktujme tempo hry.');
  if (th.def + 2 < ou.att) tips.push(`Jejich obrana (${R(th.def)}) je zranitelná. Vyšší tempo a presink mohou přinést šance.`);
  if (tac.style === 'att') tips.push('Soupeř hraje útočně a vysoko postavenou obranou. Za jeho zády bude prostor pro rychlé protiútoky.');
  else if (tac.style === 'def') tips.push('Soupeř zatáhne do hlubokého bloku. Trpělivá kombinace a hra do šířky pomohou obranu otevřít.');
  if (dang[0]) tips.push(`Pozor na hráče ${dang[0].name}${dang[0].goals ? ` (${dang[0].goals} ${plural(dang[0].goals, 'gól', 'góly', 'gólů')} v sezóně)` : ''}. Je to jejich nejnebezpečnější muž.`);
  if (missing) tips.push(`Soupeři chybí ${missing} ${plural(missing, 'opora', 'opory', 'opor')} kvůli zranění nebo trestu.`);
  if (!tips.length) tips.push('Síly jsou vyrovnané. Rozhodne forma dne, standardní situace a zápasová kondice.');
  const body = `Skautské oddělení připravilo rozbor soupeře před zápasem ${ev.label} (${ev.home ? 'doma' : 'venku'}, ${fmtDateCz(ev.date)}).\n\nRozestavení: ${tac.formation}, styl: ${st.label.toLowerCase()}${pos ? `\nV tabulce: ${pos}. místo` : ''}${form.length ? `\nForma: ${form.join(' ')}` : ''}\nSíla sestavy: soupeř ${R(th.overall)}, my ${R(ou.overall)}, takže ${verdict}.\n\nNejnebezpečnější hráči: ${dang.map((p) => `${p.name} (${p.pos}, OVR ${p.ovr})`).join(', ') || '—'}\n\nDoporučení:\n${tips.map((t) => `• ${t}`).join('\n')}`;
  addMsg(g, 'skaut', `Skautská zpráva: ${oc.name}`, body, { imp: true, scout: { opp, home: !!ev.home, label: ev.label, date: ev.date, formation: tac.formation, style: tac.style, ours: ou, theirs: th, verdict, danger: dang.map((p) => ({ id: p.id, name: p.name, pos: p.pos, ovr: p.ovr, age: p.age, nat: p.nat, goals: p.goals || 0 })), form, pos, tips } });
  return g.inbox[0].id;
}

/* Tiskové konference */
const PRESS_WHO = ['Redaktor deníku Sport', 'Reportérka iSport.cz', 'Redaktor ČT sport', 'Reportér Blesku', 'Redaktorka webu Sport.cz', 'Reportér regionálního Deníku'];
const PRESS = {
  start: { q: (o) => `Sezóna začíná zápasem s týmem ${o}. Jaké jsou ambice mužstva?`, a: [
    { tone: 'Sebevědomě', t: 'Chceme hrát o nejvyšší příčky a ukázat to hned v prvním zápase.', mor: 4, board: 1, promise: 'win' },
    { tone: 'Věcně', t: 'Půjdeme zápas od zápasu. Cíl, který nám dalo vedení, chceme splnit.', mor: 1, board: 3 },
    { tone: 'Opatrně', t: 'Tým se teprve sehrává, na velké řeči je brzy.', mor: 2, board: -2 },
  ] },
  derby: { q: (o) => `Blíží se derby s týmem ${o}. Co vzkážete fanouškům?`, a: [
    { tone: 'Bojovně', t: 'Derby se nehraje, derby se vyhrává. Tři body zůstanou u nás.', mor: 5, board: 1, promise: 'win' },
    { tone: 'Klidně', t: 'Je to zápas jako každý jiný, hraje se o tři body.', mor: -1, board: 1 },
    { tone: 'S respektem', t: 'Soupeře respektujeme, ale fanouškům chceme udělat radost. Prohrát nechceme.', mor: 2, board: 1, promise: 'nolose' },
  ] },
  top: { q: (o) => `Zápas s týmem ${o} je soubojem o špičku tabulky. Bude rozhodovat?`, a: [
    { tone: 'Sebevědomě', t: 'Chceme soupeři odskočit. Jdeme vyhrát.', mor: 4, board: 1, promise: 'win' },
    { tone: 'Klidně', t: 'Do konce sezóny je daleko, rozhodovat se teď nic nebude.', mor: 1, board: 0 },
    { tone: 'Odvést tlak', t: 'Favoritem je soupeř, tlak je na něm.', mor: 2, board: -2 },
  ] },
  outsider: { q: (o) => `${o} je jasným favoritem. S čím do zápasu jdete?`, a: [
    { tone: 'Sebevědomě', t: 'Nikoho se nebojíme a chceme bodovat.', mor: 4, board: 1, promise: 'nolose' },
    { tone: 'Takticky', t: 'Budeme kompaktní a počkáme si na svou šanci.', mor: 1, board: 1 },
    { tone: 'Realisticky', t: 'Bude to hodně těžké, každý bod bude úspěch.', mor: -2, board: 0 },
  ] },
  krize: { q: (o, n) => `Tým nevyhrál ${n} ${plural(n, 'zápas', 'zápasy', 'zápasů')} v řadě a teď ho čeká ${o}. Cítíte tlak vedení?`, a: [
    { tone: 'Zastat se hráčů', t: 'Za kabinou si stojím. Hráči makají a sérii zlomíme.', mor: 5, board: -2 },
    { tone: 'Kriticky', t: 'Výkony nebyly dobré a přidat musíme všichni, já první.', mor: -2, board: 3 },
    { tone: 'Hledat důvody', t: 'Chybí nám zranění hráči a nemáme štěstí. Otočí se to.', mor: 1, board: -3 },
  ] },
  serie: { q: (o, n) => `Máte za sebou ${n} ${plural(n, 'výhru', 'výhry', 'výher')} v řadě, teď přijde ${o}. Kam až to může dojít?`, a: [
    { tone: 'Sebevědomě', t: 'Tenhle tým dnes může porazit kohokoli, i {opp}.', mor: 4, board: 0, promise: 'win' },
    { tone: 'Pokorně', t: 'Nohy na zemi. Další zápas je vždycky ten nejtěžší.', mor: 1, board: 2 },
    { tone: 'Ambiciózně', t: 'Chceme v sérii pokračovat a zůstat neporažení.', mor: 2, board: 1, promise: 'nolose' },
  ] },
  finis: { q: (o) => `Sezóna vrcholí a čeká vás ${o}. Co rozhodne závěr ročníku?`, a: [
    { tone: 'Sebevědomě', t: 'Hlava a srdce. Jdeme si pro tři body.', mor: 4, board: 1, promise: 'win' },
    { tone: 'Věcně', t: 'Kvalita a zdraví hráčů. Připravujeme se jako vždy.', mor: 1, board: 1 },
    { tone: 'Uvolněně', t: 'Hráči si mají závěr užít, tlak jim nepomůže.', mor: 3, board: -2 },
  ] },
  euro: { q: (o, n, label) => `Čeká vás evropský zápas (${label}) s týmem ${o}. Co pro klub znamená?`, a: [
    { tone: 'Ambiciózně', t: 'Chceme ukázat, že náš fotbal do Evropy patří. Jdeme vyhrát.', mor: 4, board: 2, promise: 'win' },
    { tone: 'Užít si to', t: 'Je to odměna za ligu. Užijeme si atmosféru a uvidíme.', mor: 2, board: -1 },
    { tone: 'Priorita liga', t: 'Prioritou zůstává liga, šanci dostanou i další hráči.', mor: -1, board: -2 },
  ] },
};
function pressConference(g, ev, key) {
  const opp = CLUB_BY_ID[ev.opp]; const us = CLUB_BY_ID[g.clubId];
  if (!opp) return null;
  const R = roundsOf(g);
  const form = clubForm(g, g.clubId, 6);
  let won = 0; for (let i = form.length - 1; i >= 0 && form[i] === 'V'; i -= 1) won += 1;
  let dry = 0; for (let i = form.length - 1; i >= 0 && form[i] !== 'V'; i -= 1) dry += 1;
  const tier = LEAGUE_BY_ID[userLeague(g)].tier;
  let ctx = null;
  if (ev.kind === 'cup') ctx = 'euro';
  else {
    const table = computeTable(g);
    const pos = (id) => (table.find((r) => r.id === id) || {}).pos || 99;
    if (tier <= 2 && us.region && us.region === opp.region) ctx = 'derby';
    else if (g.round === 0) ctx = 'start';
    else if (g.round >= 4 && pos(g.clubId) <= 3 && pos(ev.opp) <= 4) ctx = 'top';
    else if (dry >= 3) ctx = 'krize';
    else if (won >= 3) ctx = 'serie';
    else if (R - g.round <= 3) ctx = 'finis';
    else if (clubStrength(g, ev.opp) >= clubStrength(g, g.clubId) + 3 && rnd() < 0.5) ctx = 'outsider';
  }
  if (!ctx) return null;
  if (g.lastPress && daysBetween(g.lastPress, g.date) < 6 && !['derby', 'euro', 'top'].includes(ctx)) return null;
  g.lastPress = g.date;
  const P = PRESS[ctx];
  const q = P.q(opp.name, ctx === 'krize' ? dry : won, ev.label);
  const who = pick(PRESS_WHO);
  const opts = P.a.map((a) => ({ ...a, t: a.t.replace('{opp}', opp.nick) }));
  addMsg(g, 'media', `Tisková konference před zápasem s týmem ${opp.nick}`, `${who} se ptá:\n\n„${q}“\n\nZvol odpověď. Tvoje slova ovlivní morálku kabiny i důvěru vedení a média si je zapamatují.`, { imp: true, press: { key, opp: ev.opp, ctx, q, who, opts, status: 'pending' } });
  return g.inbox[0].id;
}
function respondPress(g, msgId, idx) {
  const m = g.inbox.find((x) => x.id === msgId);
  if (!m || !m.press || m.press.status !== 'pending') return { error: 'Na tuto otázku už odpovědět nelze.' };
  const o = m.press.opts[idx];
  if (!o) return { error: 'Neplatná odpověď.' };
  const mor = o.mor > 0 && isSpec(g, 'motivator') ? Math.round(o.mor * 1.5) : o.mor;
  g.players[g.clubId].forEach((p) => { p.morale = clamp(p.morale + mor, 5, 100); });
  g.board = clamp(g.board + o.board, 0, 100);
  m.press.status = 'answered'; m.press.pick = idx; m.press.eff = { mor, board: o.board, promise: o.promise || null };
  m.read = true;
  if (o.promise) g.promise = { key: m.press.key, type: o.promise, opp: m.press.opp };
  return { ok: `Odpověď zazněla v médiích. Morálka týmu ${signed(mor)}, důvěra vedení ${signed(o.board)}.` };
}
function resolvePress(g, key, gf, ga) {
  g.inbox.forEach((m) => { if (m.press && m.press.key === key && m.press.status === 'pending') m.press.status = 'expired'; });
  if (!g.promise || g.promise.key !== key) return;
  const pr = g.promise; g.promise = null;
  const opp = CLUB_BY_ID[pr.opp];
  const win = gf > ga; const lose = gf < ga;
  let mor = 0; let board = 0; let txt = '';
  if (pr.type === 'win') {
    if (win) { mor = 3; board = 3; txt = `Před zápasem jste slíbil výhru nad týmem ${opp ? opp.nick : 'soupeře'} a slovo jste dodržel. Fanoušci i vedení oceňují sebevědomí.`; }
    else if (lose) { mor = -3; board = -4; txt = `Před zápasem jste sliboval výhru, tým ale prohrál ${gf}:${ga}. Média vám vaše slova připomínají a vedení je nespokojené.`; }
    else { board = -1; txt = `Slibovaná výhra nepřišla, remíza ${gf}:${ga} je pro fanoušky zklamáním.`; }
  } else if (lose) { mor = -2; board = -3; txt = `Tvrdil jste, že tým neprohraje, ale prohra ${gf}:${ga} vaše slova vyvrátila.`; }
  else { mor = 2; board = 2; txt = `Tým dodržel vaše slova a neprohrál (${gf}:${ga}). Média chválí, že jste mužstvo dobře připravil.`; }
  g.players[g.clubId].forEach((p) => { p.morale = clamp(p.morale + mor, 5, 100); });
  g.board = clamp(g.board + board, 0, 100);
  addMsg(g, 'media', win || (!lose && pr.type === 'nolose') ? 'Média: slovo dodrženo' : 'Média připomínají vaše slova', `${txt}\n\nDůvěra vedení ${signed(board)}, morálka týmu ${signed(mor)}.`);
}

/* Vyjednávání o přestupní částce */
function negotiateOffer(g, msgId, pct) {
  const m = g.inbox.find((x) => x.id === msgId);
  if (!m || !m.offer || m.offer.status !== 'pending') return { error: 'Nabídka už neplatí.' };
  const o = m.offer;
  if ((o.neg || 0) >= 2) return { error: 'Klub už o ceně dál jednat nechce.' };
  const p = g.players[g.clubId].find((x) => x.id === o.playerId);
  if (!p) return { error: 'Hráč už v kádru není.' };
  m.read = true;
  const buyer = CLUB_BY_ID[o.clubId];
  const ask = Math.round((o.amount * (1 + pct)) / 10000) * 10000;
  const r = ask / Math.max(10000, p.value);
  const prob = clamp(1.6 - r * 0.72, 0.04, 0.9) * (o.neg ? 0.75 : 1);
  o.neg = (o.neg || 0) + 1;
  if (rnd() < prob) {
    o.amount = ask; o.expDate = addDays(g.date, 3);
    o.note = `${buyer.name} přistoupil na tvůj požadavek ${fmtFull(ask)}. Stačí prodej potvrdit.`;
    return { ok: `${buyer.nick} souhlasí s částkou ${fmtMoney(ask)}.` };
  }
  if (rnd() < 0.55) {
    const mid = Math.round((o.amount + ask) / 2 / 10000) * 10000;
    if (mid > o.amount) {
      o.amount = mid; o.neg = 2; o.expDate = addDays(g.date, 3);
      o.note = `${buyer.name} tvůj požadavek odmítl, ale poslal protinávrh ${fmtFull(mid)}. Víc už nabídnout nechce.`;
      return { ok: `Protinávrh od klubu ${buyer.nick}: ${fmtMoney(mid)}.` };
    }
  }
  o.status = 'withdrawn';
  o.note = `${buyer.name} považuje požadavek za přehnaný a od jednání odstoupil.`;
  return { ok: `${buyer.nick} od jednání odstoupil.` };
}

/* Simulace jednoho dne */
function processDay(g, quiet = false) {
  const stops = [];
  const iso = g.date;
  const d = dOf(iso);
  const user = g.clubId;
  [user, g.reserveId].filter((id) => id && g.players[id]).forEach((cid) => g.players[cid].forEach((p) => {
    if (p.injury > 0 && !(p.injDays > 0)) p.injDays = p.injury * 7;
    if (p.injDays > 0) {
      p.injDays -= 1;
      p.injury = Math.ceil(p.injDays / 7);
      if (p.injDays === 0) {
        if (cid === user) addMsg(g, 'zraneni', `${p.name} je zpět v tréninku`, `Zdravotní úsek uvolnil hráče ${p.name} do plného tréninku${p.injType ? ` po zranění (${p.injType})` : ''}. Je k dispozici pro další zápas, zápasovou kondici ale bude teprve nabírat.`, { med: { pid: p.id, type: p.injType || null, days: 0, back: iso } });
        p.injType = null;
      }
    }
  }));
  if (g.souhra !== undefined) g.souhra = clamp(Math.round((g.souhra + (isSpec(g, 'taktik') ? 0.15 : 0.1) * trainCohK(g) * Math.max(0, 100 - g.souhra) / 55) * 100) / 100, 20, 100);
  if (d.getUTCDay() === 1) { const w = wageBill(g); g.balance -= w; finAdd(g, 'wages', w); trainingWeek(g); }
  youthDecisionTick(g);
  const yt = youthTourTick(g, iso);
  if (yt) stops.push(yt);
  scoutTick(g, iso);
  if (d.getUTCDate() === 1) {
    const inc = monthlyIncome(g);
    g.balance += inc.sponsor + inc.tv;
    finAdd(g, 'sponsor', inc.sponsor); finAdd(g, 'tv', inc.tv);
    const mw = (g.mAcc && g.mAcc.wages) || 0;
    g.mAcc = { wages: 0 };
    if (mw > 0) addMsg(g, 'finance', `Finanční přehled za ${MONTHS_CZ[(d.getUTCMonth() + 11) % 12]}`, `Sponzorské smlouvy: +${fmtFull(inc.sponsor)}\nTV práva a centrální příjmy: +${fmtFull(inc.tv)}\nVyplacené mzdy za uplynulý měsíc: −${fmtFull(mw)}\n\nStav pokladny: ${fmtFull(g.balance)}${g.budget ? `\nPřestupový rozpočet: ${fmtFull(g.budget.transfer)}\nMzdy: ${fmtFull(wageBill(g))} z ${fmtFull(g.budget.wage)} týdně` : ''}`);
  }
  windowNews(g, iso);
  const tw = transferWindow(g, iso);
  g.inbox.forEach((m) => { if (m.offer && m.offer.status === 'pending' && m.offer.expDate && (iso > m.offer.expDate || !tw.open)) m.offer.status = 'expired'; });
  const ev = nextEventInfo(g);
  const matchDay = !!(ev && ev.date === iso);
  if (tw.open && !matchDay && !g.seasonOver && rnd() < (tw.until && daysBetween(iso, tw.until) <= 5 ? 0.07 : 0.03) * (g.players[user].some((p) => p.listed) ? 2 : 1)) { const id = maybeOffer(g, true); if (id) stops.push(id); }
  if (!matchDay && g.round < roundsOf(g) && !g.seasonOver && rnd() < 0.0045 * trainInjK(g)) {
    const cands = g.players[user].filter(isAvailable);
    if (cands.length) { const id = injurePlayer(g, pick(cands), user, 'training', true); if (id) stops.push(id); }
  }
  if (!quiet && ev && ev.date && ev.opp && (ev.kind === 'league' || ev.kind === 'cup')) {
    const left = daysBetween(iso, ev.date);
    const key = eventKey(g);
    if (left >= 0 && left <= 2 && g.scoutKey !== key) { g.scoutKey = key; const id = scoutReport(g, ev); if (id) stops.push(id); }
    if (left >= 0 && left <= 1 && g.pressKey !== key) { g.pressKey = key; const id = pressConference(g, ev, key); if (id) stops.push(id); }
  }
  g.inbox.forEach((m) => { if (m.job && m.job.status === 'pending' && m.job.expDate && iso > m.job.expDate) m.job.status = 'expired'; });
  if (!quiet) { const jid = jobOfferTick(g, iso); if (jid) stops.push(jid); }
  return stops;
}
function advanceDays(g, target) {
  let stop = null; let n = 0;
  if (!g.date) g.date = seasonStartISO(g);
  while (g.date < target && n < 400) {
    n += 1;
    g.date = addDays(g.date, 1);
    const ids = processDay(g);
    if (ids.length) { const m = g.inbox.find((x) => x.id === ids[0]); if (m) stop = { id: m.id, title: m.title }; break; }
  }
  return { stop, days: n };
}
function catchUpTo(g, target) {
  if (!target) return;
  if (!g.date) { g.date = target; return; }
  let n = 0;
  while (g.date < target && n < 400) { n += 1; g.date = addDays(g.date, 1); processDay(g, true); }
}

/* Přestupový a mzdový rozpočet */
function budgetWeeks(g) { return Math.max(8, Math.round(daysBetween(g.date || seasonStartISO(g), `${seasonYear(g) + 1}-05-31`) / 7)); }
function wageBudgetRange(g) {
  const b = g.budget; const bill = wageBill(g); const weeks = budgetWeeks(g);
  const lo = Math.min(b.wage, Math.ceil(bill / 100) * 100);
  const hi = Math.max(lo, Math.floor((b.wage + b.transfer / weeks) / 100) * 100);
  return { lo, hi, weeks, bill };
}
function setWageBudget(g, w) {
  if (!g.budget) return { error: 'Rozpočty zatím nejsou nastavené.' };
  const { lo, hi, weeks } = wageBudgetRange(g);
  const nw = clamp(Math.round(w / 100) * 100, lo, hi);
  const delta = nw - g.budget.wage;
  g.budget.transfer = Math.max(0, Math.round(g.budget.transfer - delta * weeks));
  g.budget.wage = nw;
  return { ok: `Rozpočty upraveny: přestupový ${fmtMoney(g.budget.transfer)}, mzdový ${fmtMoney(nw)} týdně.` };
}
function seasonSetup(g) {
  const fresh = !g.budget;
  applyAllWages(g, fresh ? 'fair' : 'blend');
  priceEntries(g, g.market || []);
  const bill = wageBill(g); const ref = financeBase(g);
  const share = g.board >= 70 ? 0.35 : g.board >= 45 ? 0.3 : 0.2;
  g.budget = { transfer: Math.max(0, roundMoney(g.balance * share)), wage: roundMoney(Math.max(bill * 1.08, ref * 1.1)) };
  g.finAcc = { sponsor: 0, tv: 0, gate: 0, wages: 0 };
  g.sfin = { season: g.season, sponsor: 0, tv: 0, gate: 0, wages: 0, tin: 0, tout: 0 };
  g.mAcc = { wages: 0 };
  const tk = isSpec(g, 'taktik');
  g.souhra = fresh || g.souhra === undefined ? (tk ? 62 : 50) : clamp(Math.round(g.souhra * 0.75 + (tk ? 10 : 0)), 35, 100);
  Object.assign(g, { cohForm: null, scoutKey: null, pressKey: null, promise: null, lastPress: null });
  g.inbox.forEach((m) => { if (!m.date && m.season === g.season) m.date = g.date; });
  if (!fresh) addMsg(g, 'vedeni', `Rozpočty na sezónu ${seasonLabel(g.season)}`, `Představenstvo schválilo rozpočty na novou sezónu.\n\nPřestupový rozpočet: ${fmtFull(g.budget.transfer)}\nMzdový rozpočet: ${fmtFull(g.budget.wage)} týdně (aktuálně vyplácíme ${fmtFull(bill)})\n\nPoměr mezi přestupy a platy můžeš upravit posuvníkem v sekci Klub a finance. Hráči s platnou smlouvou si letos řekli o úpravu platů podle své aktuální kvality.`);
}
function setManagerSpec(g, spec) {
  if (!g.manager || !g.manager.legacy || !MGR_SPECS[spec]) return { error: 'Specializaci už nelze změnit.' };
  g.manager.spec = spec;
  delete g.manager.legacy;
  return { ok: `Specializace trenéra: ${MGR_SPECS[spec].label}.` };
}
function ensureV6(g) {
  if (!g.manager) g.manager = { name: g.managerName && g.managerName !== 'Neznámý trenér' ? g.managerName : 'Trenér', nat: 'CZE', spec: 'taktik', legacy: true };
  if (g.managerName === 'Neznámý trenér') g.managerName = g.manager.name;
  if (g.v6) return;
  g.v6 = true;
  Object.values(g.players).forEach((sq) => sq.forEach((p) => { p.value = calcValue(p.ovr, p.age); }));
  applyAllWages(g, 'fair');
  g.market = generateMarket(g);
  const bill = wageBill(g); const ref = financeBase(g);
  g.budget = { transfer: Math.max(0, roundMoney(g.balance * 0.3)), wage: roundMoney(Math.max(bill * 1.08, ref * 1.1)) };
  g.finAcc = { sponsor: 0, tv: 0, gate: 0, wages: 0 };
  g.sfin = { season: g.season, sponsor: 0, tv: 0, gate: 0, wages: 0, tin: 0, tout: 0 };
  g.mAcc = { wages: 0 };
  if (g.souhra === undefined) g.souhra = 60;
  g.inbox.forEach((m) => { if (m.offer && m.offer.status === 'pending') m.offer.status = 'expired'; });
  addMsg(g, 'vedeni', 'Nová pravidla hospodaření klubu', `Klub přešel na realistické hospodaření: mzdy se vyplácejí každé pondělí, sponzoři a TV platí měsíčně a hráčské platy odpovídají české lize.\n\nPřestupový rozpočet: ${fmtFull(g.budget.transfer)}\nMzdový rozpočet: ${fmtFull(g.budget.wage)} týdně\n\nV sekci Klub a finance si jednou můžeš zvolit trenérskou specializaci.`);
}

function ensureV7(g) {
  if (g.v7) return;
  g.v7 = true;
  LEAGUE_DEFS.forEach((L) => {
    if (g.leagues[L.id]) return;
    g.leagues[L.id] = { clubs: shuffle(INITIAL_LEAGUES[L.id]), res: [] };
    INITIAL_LEAGUES[L.id].forEach((id) => { if (!g.clubs[id]) g.clubs[id] = { lg: L.id, str: CLUB_BY_ID[id].base }; });
    const R = Math.min(g.round, pairingsFor(g, L.id).length);
    for (let r = 0; r < R; r++) simulateLeagueRound(g, L.id, r);
  });
  if (g.seasonOver && g.pending) { finishWorldSeason(g); g.pending = computeMovements(g); }
  Object.values(g.players).forEach((sq) => sq.forEach((p) => { p.value = calcValue(p.ovr, p.age); }));
  priceEntries(g, g.market || []);
}

function createGame(clubId, managerName = '', nat = 'CZE', spec = 'taktik') {
  const { clubs, leagues } = initWorld();
  const g = {
    version: SAVE_VERSION, managerName: String(managerName || '').trim() || 'Trenér', manager: { name: String(managerName || '').trim() || 'Trenér', nat: NAT_NAME[nat] ? nat : 'CZE', spec: MGR_SPECS[spec] ? spec : 'taktik' }, v6: true, clubId, season: 1, round: 0,
    clubs, leagues, players: {}, aiTactics: {}, outPool: {}, formation: '4-4-2', style: 'bal', lineup: [], bench: [], tac: { ...DEFAULT_TAC }, custom: null,
    fixtures: [], balance: CLUB_BY_ID[clubId].budget, finances: [], board: 65, inbox: [], market: [], history: [],
    seasonOver: false, gameOver: null, pending: null, expect: null, czData: CZ_DATA_VER,
  };
  materializeActive(g);
  setupReserve(g);
  Object.keys(g.players).forEach((id) => { if (!g.clubs[id]) return; g.clubs[id].str = Math.round(clubStrength(g, id) * 10) / 10; });
  g.fixtures = leagueFixtures(g);
  ({ lineup: g.lineup, bench: g.bench } = autoLineup(g.players[clubId], '4-4-2'));
  g.market = generateMarket(g);
  g.expect = computeExpect(g);
  setupEuro(g);
  g.friendlies = [];
  initSharpness(g);
  setupPre(g);
  g.date = seasonStartISO(g);
  seasonSetup(g);
  ensureV8(g);
  const club = CLUB_BY_ID[clubId];
  const L = LEAGUE_BY_ID[userLeague(g)];
  const exp = g.expect;
  const best = [...g.players[clubId]].sort((a, b) => b.ovr - a.ovr)[0];
  const first = g.fixtures[0].find((f) => f.home === clubId || f.away === clubId);
  const opp = first ? CLUB_BY_ID[first.home === clubId ? first.away : first.home] : null;
  addMsg(g, 'kadr', 'Plán letní přípravy', `Letní příprava startuje ${fmtDateCz(g.date)}. Během července nás čekají přípravné zápasy${g.pre ? ' a pozvánka na přípravný turnaj' : ''}. První ligové kolo se hraje ${fmtDateCz(roundDateISO(g, 1))}.\n\nTlačítkem Pokračovat posouváš hru den po dni. Hra se zastaví, když přijde důležitá zpráva (skautská zpráva, tisková konference, nabídka na hráče, zranění) nebo když je den zápasu. Přátelská utkání domluvíš v Kalendáři.\n\nTvoje specializace: ${specOf(g).label}. ${specOf(g).desc}`);
  addMsg(g, 'kadr', 'Zpráva od asistenta trenéra', `Připravil jsem základní sestavu v rozestavení 4-4-2. Nejlepším hráčem kádru je ${best.name} (${POS_LABEL[best.pos].toLowerCase()}, OVR ${best.ovr}). Sestavu i taktiku můžeš kdykoli upravit v záložce Kádr a taktika. Jména hráčů lze opravit tužkou u každého hráče.`);
  addMsg(g, 'liga', `Los soutěže ${L.full} ${seasonLabel(1)} je hotový`, `Ročník má ${roundsOf(g)} kol a hraje se v něm ${g.leagues[userLeague(g)].clubs.length} týmů.${opp ? ` V úvodním kole nás čeká ${opp.name} (${first.home === clubId ? 'doma' : 'venku'}).` : ''}\n\n${L.tier > 1 ? `Nejlepší ${promoSpots(userLeague(g)) === 1 ? 'tým postupuje' : `${promoSpots(userLeague(g))} týmy postupují`} do vyšší soutěže.` : 'Mistr ligy získá titul, poslední dva týmy sestupují.'}`);
  addMsg(g, 'vedeni', `Vítejte v klubu ${club.name}!`, `Představenstvo vás jmenovalo hlavním trenérem. Pro sezónu ${seasonLabel(1)} v soutěži ${L.full} očekáváme: ${exp.label} (alespoň ${exp.target}. místo).\n\nKlubová pokladna: ${fmtFull(g.balance)}.\nPřestupový rozpočet: ${fmtFull(g.budget.transfer)}\nMzdový rozpočet: ${fmtFull(g.budget.wage)} týdně (aktuálně vyplácíme ${fmtFull(wageBill(g))}). Hospodařte rozumně – trvale záporný zůstatek vedení nebude tolerovat.`);
  return g;
}

function boardEvaluation(g, pos) {
  const exp = g.expect;
  const b = g.board;
  const posText = pos <= exp.target ? `Aktuální ${pos}. místo odpovídá cíli (${exp.label}).` : `Aktuální ${pos}. místo zaostává za cílem (${exp.label}, alespoň ${exp.target}. místo).`;
  if (b >= 75) return `${posText} Představenstvo je s vaší prací nadmíru spokojeno a fanoušci jsou nadšení.`;
  if (b >= 50) return `${posText} Vedení je spokojené, ale očekává, že tým udrží výkonnost.`;
  if (b >= 30) return `${posText} Vedení začíná být nervózní. Potřebujeme lepší výsledky.`;
  return `${posText} Vaše pozice je vážně ohrožena. Další série neúspěchů může znamenat konec.`;
}

function fireManager(g, reason) {
  if (g.gameOver) return;
  if (g.jobMove && g.clubs[g.jobMove.clubId]) {
    g.board = Math.max(g.board, 5);
    if (!g.jobMoveWarn) { g.jobMoveWarn = true; addMsg(g, 'vedeni', 'Vedení je nespokojené', `Představenstvo s výsledky není spokojené. Protože ale po sezóně stejně odcházíš do klubu ${CLUB_BY_ID[g.jobMove.clubId].name}, nechává tě sezónu dokončit.`); }
    return;
  }
  repAdd(g, -8);
  g.gameOver = { reason, season: g.season, round: Math.min(g.round + 1, roundsOf(g)) };
  addMsg(g, 'vedeni', 'Odvolání z funkce', reason);
}

function applyMatchToPlayers(g, m) {
  const rtEv = [];
  ['home', 'away'].forEach((side) => {
    const T = m.teams[side];
    const isUser = T.clubId === g.clubId;
    const byId = Object.fromEntries(g.players[T.clubId].map((p) => [p.id, p]));
    [...T.onPitch, ...T.out].forEach((e) => {
      const p = byId[e.id];
      if (!p) return;
      const prep = m.xkind === 'fr' || m.xkind === 'pre';
      if (isUser || T.clubId === g.reserveId) rtFromMatch(g, p, e, m, rtEv, prep, T.clubId === g.reserveId);
      if (prep) { p.fapps = (p.fapps || 0) + 1; } else if (m.euro) { p.eapps = (p.eapps || 0) + 1; p.egoals = (p.egoals || 0) + e.goals; } else if (T.clubId === g.reserveId) { p.bapps = (p.bapps || 0) + 1; p.bgoals = (p.bgoals || 0) + e.goals; } else {
        p.apps += 1;
        p.goals += e.goals;
        p.assists += e.assists;
        if (e.rt !== undefined) { p.rs = Math.round(((p.rs || 0) + e.rt) * 100) / 100; p.rn = (p.rn || 0) + 1; }
      }
      const oldY = p.yellows;
      if (e.yellow >= 1 && !m.euro) p.yellows += 1;
      if (e.sentOff && !prep && !m.euro) {
        p.reds += 1;
        p.suspended = Math.max(p.suspended, 1);
        if (isUser) addMsg(g, 'kadr', `Stopka pro hráče ${p.name}`, `${p.name} byl ${e.straightRed ? 'vyloučen přímou červenou kartou' : 'vyloučen po druhé žluté kartě'}. Disciplinární komise mu udělila zákaz startu na 1 soutěžní zápas, v příštím ligovém kole tedy nemůže nastoupit.`);
      } else if (e.sentOff && !prep) {
        p.reds += 1;
        if (isUser) addMsg(g, 'kadr', `Červená karta v poháru: ${p.name}`, `${p.name} byl vyloučen v evropském poháru. Trest se týká jen pohárových soutěží, v lize nastoupit může.`);
      } else if (!m.euro && Math.floor(p.yellows / 4) > Math.floor(oldY / 4)) {
        p.suspended = Math.max(p.suspended, 1);
        if (isUser) addMsg(g, 'kadr', `${p.name} si odpyká stopku za karty`, `${p.name} obdržel v sezóně už ${p.yellows}. žlutou kartu. Za každé 4 žluté karty následuje stop na 1 zápas, a tak příští ligové kolo vynechá.`);
      }
      if (e.injured && (!prep || rnd() < 0.5)) injurePlayer(g, p, T.clubId, 'match');
      p.fitness = Math.round(e.fitness);
    });
  });
  rtNotify(g, rtEv);
}

function advanceRound(g, m) {
  const ri = g.round;
  if (ri < roundsOf(g)) catchUpTo(g, roundDateISO(g, ri + 1));
  if (g.pre && g.pre.status === 'offer') { g.pre.status = 'declined'; addMsg(g, 'vedeni', 'Přípravný turnaj bez nás', `Na turnaj ${g.pre.name} jsme se nepřihlásili a sezóna už začala.`); }
  const fixtures = g.fixtures[ri];
  const user = g.clubId;
  const ulg = userLeague(g);
  const uf = m ? fixtures.find((f) => f.id === m.fixtureId) : null;
  const userSide = uf ? (uf.home === user ? 'home' : 'away') : null;

  const sims = fixtures.filter((f) => !uf || f.id !== uf.id).map((f) => ({ f, sm: simulateSilentMatch(g, f) }));
  LEAGUE_DEFS.forEach((L) => { if (L.id !== ulg) simulateLeagueRound(g, L.id, ri); });

  Object.entries(g.players).forEach(([cid, squad]) => squad.forEach((p) => {
    if (p.suspended > 0) p.suspended -= 1;
    if (p.injury > 0 && cid !== user && cid !== g.reserveId) p.injury -= 1;
  }));

  const record = (f, mm) => {
    f.played = true;
    f.hg = mm.score.home;
    f.ag = mm.score.away;
    f.scorers = mm.goals.map((x) => ({ minute: x.minute, side: x.side, name: x.name, pen: x.pen }));
  };
  if (uf) { record(uf, m); applyMatchToPlayers(g, m); }
  sims.forEach(({ f, sm }) => { record(f, sm); applyMatchToPlayers(g, sm); });
  g.leagues[ulg].res[ri] = fixtures.map((f) => [f.hg, f.ag]);

  const gf = uf ? m.score[userSide] : 0; const ga = uf ? m.score[other(userSide)] : 0;
  const result = !uf ? 'X' : gf > ga ? 'V' : gf < ga ? 'P' : 'R';
  if (uf) resolvePress(g, `L${g.season}-${ri}`, gf, ga);
  const played = new Set(uf ? [...m.teams[userSide].onPitch, ...m.teams[userSide].out].map((e) => e.id) : []);
  const squad = g.players[user];
  const avgOvr = squad.reduce((s, p) => s + p.ovr, 0) / squad.length;
  squad.forEach((p) => {
    const inMatch = played.has(p.id);
    let d = 0;
    if (result === 'X') d = 0;
    else if (result === 'V') d = inMatch ? 7 + (gf - ga >= 3 ? 3 : 0) : 2;
    else if (result === 'R') d = inMatch ? 1 : -1;
    else d = inMatch ? -6 : -3;
    if (inMatch) p.bench = 0; else if (result !== 'X' && (isAvailable(p) || p.suspended > 0)) p.bench += 1;
    if (!inMatch && p.ovr >= avgOvr + 2 && isAvailable(p)) d -= 2;
    p.morale = clamp(Math.round(p.morale + mgrMorale(g, d) + (60 - p.morale) * 0.05), 5, 100);
    if (p.bench === 3 && p.ovr >= avgOvr && p.morale < 50 && isAvailable(p)) addMsg(g, 'kadr', `${p.name} je nespokojený`, `${p.name} si stěžuje, že už třikrát za sebou nedostal příležitost. Jeho morálka klesá – zvaž, zda mu dát šanci, nebo ho prodat.`);
  });
  if (uf) { gainSharpness(g, m, 10); cohesionAfterMatch(g, m, userSide, 3); }
  decaySharpness(g, played);
  const recK = trainRecovery(g);
  Object.entries(g.players).forEach(([cid, sq]) => { const k = cid === user || cid === g.reserveId ? recK : 1; sq.forEach((p) => { p.fitness = clamp(Math.round(p.fitness + ((100 - p.fitness) * 0.5 + 5) * k), 0, 100); }); });

  const table = computeTable(g);
  const row = table.find((r) => r.id === user);
  const bill = financeBase(g);
  const derbyK = uf && CLUB_BY_ID[uf.home].region && CLUB_BY_ID[uf.home].region === CLUB_BY_ID[uf.away].region ? 1.25 : 1;
  const gateNow = userSide === 'home' ? roundMoney(bill * homeGateK(g) * derbyK * rand(0.85, 1.15) * (1 + (table.length / 2 + 0.5 - row.pos) / 30)) : 0;
  g.balance += gateNow;
  finAdd(g, 'gate', gateNow);
  const acc = g.finAcc || { sponsor: 0, tv: 0, gate: 0, wages: 0 };
  g.finAcc = { sponsor: 0, tv: 0, gate: 0, wages: 0 };
  g.finances.push({ season: g.season, round: ri + 1, sponsor: acc.sponsor, tv: acc.tv, gate: acc.gate, wages: acc.wages, balance: g.balance });
  if (g.finances.length > 40) g.finances = g.finances.slice(-40);

  const exp = g.expect;
  const R = roundsOf(g);
  if (uf) {
    const pts = result === 'V' ? 3 : result === 'R' ? 1 : 0;
    const expected = clamp(1.35 + (m.strength[userSide] - m.strength[other(userSide)]) * 0.09 + (userSide === 'home' ? 0.15 : -0.15), 0.3, 2.6);
    g.board = clamp(g.board + (pts - expected) * 1.8 + (55 - g.board) * 0.04, 0, 100);
    repAdd(g, (pts - expected) * 0.08);
  }
  if (g.balance < 0) g.board = clamp(g.board - 3, 0, 100);
  if ((ri + 1) % 4 === 0 && ri + 1 < R) {
    if (row.pos <= exp.target) g.board = clamp(g.board + 3, 0, 100);
    else if (row.pos > exp.target + 3) g.board = clamp(g.board - 5, 0, 100);
    repAdd(g, row.pos <= exp.target ? 0.4 : row.pos > exp.target + 3 ? -0.6 : 0);
    addMsg(g, 'vedeni', 'Hodnocení představenstva', `${boardEvaluation(g, row.pos)}\n\nDůvěra vedení: ${Math.round(g.board)} %. Stav pokladny: ${fmtFull(g.balance)}.`);
  }

  const leader = CLUB_BY_ID[table[0].id];
  const lines = fixtures.map((f) => `${CLUB_BY_ID[f.home].name} ${f.hg}:${f.ag} ${CLUB_BY_ID[f.away].name}`).join('\n');
  if (uf) {
    const opp = CLUB_BY_ID[userSide === 'home' ? uf.away : uf.home];
    const scorers = m.goals.filter((x) => x.side === userSide).map((x) => `${x.name} (${x.minute}.${x.pen ? ', pen.' : ''})`).join(', ');
    const verdict = result === 'V' ? 'Výhra' : result === 'R' ? 'Remíza' : 'Prohra';
    addMsg(g, 'liga', `${ri + 1}. kolo: ${verdict} ${gf}:${ga} s týmem ${opp.name}`, `${scorers ? `Naši střelci: ${scorers}.\n` : ''}Po ${ri + 1}. kole jsme na ${row.pos}. místě s ${row.pts} ${plural(row.pts, 'bodem', 'body', 'body')}. Tabulku vede ${leader.name} (${table[0].pts} b.).\n\nVýsledky kola:\n${lines}`);
  } else addMsg(g, 'liga', `${ri + 1}. kolo: volný los`, `V tomto kole jsme podle rozpisu nehráli. Po ${ri + 1}. kole jsme na ${row.pos}. místě s ${row.pts} ${plural(row.pts, 'bodem', 'body', 'body')}.\n\nVýsledky kola:\n${lines}`);

  g.inbox.forEach((msg) => { if (msg.offer && msg.offer.status === 'pending' && ri + 1 > msg.offer.expires) msg.offer.status = 'expired'; });
  if ((ri + 1) % 6 === 0) developmentTick(g);
  if ((ri + 1) % 3 === 0 && ri + 1 < R) {
    refreshMarket(g);
    addMsg(g, 'prestupy', 'Aktualizace přestupního trhu', 'Skauti zmapovali trh – na přestupní listině se objevili noví hráči. Podívej se do záložky Přestupy.');
  }
  Object.keys(g.players).forEach((id) => { if (id !== user) refillSquad(g, id); });

  if (g.balance < -Math.max(1000000, bill * 25)) fireManager(g, `Klub je v hluboké finanční krizi (${fmtFull(g.balance)}). Představenstvo vás odvolalo z funkce hlavního trenéra.`);
  else if (g.board <= 0) fireManager(g, 'Představenstvo ztratilo důvěru ve vaši práci a s okamžitou platností vás odvolalo z funkce hlavního trenéra.');

  g.round = ri + 1;
  academyRounds(g);
  cupsTick(g);
  if (g.round >= R && !g.gameOver && !dueExtra(g)) endSeason(g);
}

function endSeason(g) {
  finishCups(g);
  finishWorldSeason(g);
  const lg = userLeague(g);
  const L = LEAGUE_BY_ID[lg];
  const table = computeTable(g, lg);
  const row = table.find((r) => r.id === g.clubId);
  const exp = g.expect;
  const prize = roundMoney(prizeFor(L.tier, row.pos, table.length) * prizeScale(lg));
  g.balance += prize;
  const mv = computeMovements(g);
  g.pending = mv;
  g.lastL1 = mv.tables.L1.map((r) => r.id);
  g.lastTop = Object.fromEntries(COUNTRY_LIST.map((cc) => [cc, (mv.tables[topLeagueOf(cc)] || []).map((r) => r.id)]));
  const up = mv.promoted[g.clubId]; const down = mv.relegated[g.clubId];
  let delta; let verdict;
  if (row.pos <= exp.target) { delta = 18; verdict = `Cíl sezóny (${exp.label}) jste splnil. Představenstvo je nadšené a pevně za vámi stojí.`; } else if (row.pos <= exp.target + 2) { delta = -6; verdict = `Cíl (${exp.label}) se těsně nepodařilo splnit. Vedení v příští sezóně očekává zlepšení.`; } else { delta = -18; verdict = `Sezóna skončila hluboko pod očekáváním (${exp.label}). Vaše pozice je vážně ohrožena.`; }
  if (up) { delta += 15; verdict += ` Tým navíc slaví POSTUP do vyšší soutěže!`; }
  if (down) { delta -= 15; verdict += ' Tým bohužel sestupuje o soutěž níž.'; }
  g.board = clamp(g.board + delta, 0, 100);
  const champion = CLUB_BY_ID[table[0].id];
  const t1 = mv.tables[topLeagueOf(userNation(g))][0];
  g.history.push({ season: g.season, club: g.clubId, league: L.short, tier: L.tier, pos: row.pos, pts: row.pts, w: row.w, d: row.d, l: row.l, gf: row.gf, ga: row.ga, champion: champion.name, move: up ? 'up' : down ? 'down' : null });
  g.seasonOver = true;
  const best = topScorers(g, 1, lg)[0];
  const ups = table.filter((r) => mv.promoted[r.id]).map((r) => CLUB_BY_ID[r.id].name);
  const downs = table.filter((r) => mv.relegated[r.id] || mv.removed.includes(r.id)).map((r) => CLUB_BY_ID[r.id].name);
  addMsg(g, 'liga', `${champion.name} vyhrál soutěž ${L.short}!`, `${champion.name} ovládl ročník ${seasonLabel(g.season)} se ziskem ${table[0].pts} bodů.${best ? ` Králem střelců se stal ${best.name} (${CLUB_BY_ID[best.clubId].name}) s ${best.goals} ${plural(best.goals, 'gólem', 'góly', 'góly')}.` : ''}\n\n${ups.length ? `Postupují: ${ups.join(', ')}.` : ''}${downs.length ? `\nSestupují: ${downs.join(', ')}.` : ''}${L.tier > 1 ? `\n\nMistrem soutěže ${LEAGUE_BY_ID[topLeagueOf(userNation(g))].short} se stal ${CLUB_BY_ID[t1.id].name} (${t1.pts} b.).` : ''}`);
  addMsg(g, 'vedeni', `Hodnocení sezóny ${seasonLabel(g.season)}`, `Konečné umístění: ${row.pos}. místo (${row.pts} b., skóre ${row.gf}:${row.ga}). Prémie za umístění: ${fmtFull(prize)}.\n\n${verdict}\n\nDůvěra vedení: ${Math.round(g.board)} %.`);
  if (g.board <= 0) fireManager(g, 'Po nepovedené sezóně se představenstvo rozhodlo s vámi ukončit spolupráci.');
  careerSeasonEnd(g, row, exp, up, down, L);
}
function careerSeasonEnd(g, row, exp, up, down, L) {
  const M = g.manager;
  if (!M || M.rep === undefined) return;
  const r0 = M.rep;
  const { d, avg } = seasonRepDelta(g, row, exp, up, down, L);
  repAdd(g, d);
  M.repLog = [...(M.repLog || []), { s: g.season, v: M.rep }].slice(-12);
  const h = g.history[g.history.length - 1];
  if (h) { h.rep = Math.round(M.rep); h.avg = Math.round(avg * 100) / 100; }
  const ri = repInfo(M.rep);
  const diff = Math.round((M.rep - r0) * 10) / 10;
  addMsg(g, 'kariera', `Reputace trenéra: ${ri.label} (${Math.round(M.rep)})`, `Hodnocení tvé práce za sezónu ${seasonLabel(g.season)}: reputace ${diff >= 0 ? 'vzrostla' : 'klesla'} o ${Math.abs(diff).toLocaleString('cs-CZ')} na ${Math.round(M.rep)} bodů (${ri.label.toLowerCase()} úroveň).\n\nDo hodnocení se počítá umístění vůči očekávání vedení, postupy a sestupy, tituly, pohárové úspěchy i průměrná známka týmu (${avg.toFixed(2).replace('.', ',')}). Úspěchy ve větších klubech váží víc. S rostoucí reputací ti budou chodit nabídky z vyšších soutěží a ambicióznějších klubů.`);
  if (g.jobMove && !g.gameOver && g.clubs[g.jobMove.clubId]) { performJobMove(g, g.jobMove.clubId, g.jobMove); return; }
  delete g.jobMove;
  if (g.gameOver) return;
  const good = row.pos <= exp.target || up;
  const n = good ? (rnd() < 0.85 ? 1 : 0) + (rnd() < 0.4 ? 1 : 0) : rnd() < 0.25 ? 1 : 0;
  for (let i = 0; i < n; i++) makeJobOffer(g);
}

function startNewSeason(g) {
  returnLoans(g);
  g.inbox.forEach((m) => { if (m.job && m.job.status === 'pending') m.job.status = 'expired'; });
  delete g.jobMoveWarn;
  const oldLg = userLeague(g);
  if (g.pending) applyMovements(g, g.pending);
  g.pending = null;
  Object.keys(g.players).forEach((id) => {
    if (id !== g.clubId && id !== g.reserveId && (!g.clubs[id] || !isDetailed(g, g.clubs[id].lg))) { delete g.players[id]; delete g.aiTactics[id]; }
  });
  g.season += 1;
  g.round = 0;
  g.seasonOver = false;
  const used = allNames(g);
  Object.keys(g.players).forEach((cid) => {
    if (!g.clubs[cid]) { delete g.players[cid]; return; }
    const isUser = cid === g.clubId;
    const base = g.clubs[cid].str;
    const kept = [];
    g.players[cid].forEach((p) => {
      p.age += 1;
      ensureProfile(p);
      const dev = youthGrowth(g, cid, p);
      p.ovr = clamp(p.ovr + dev, 20, 95);
      if (dev < 0) p.pa = Math.max(p.ovr, p.pa + dev);
      p.pa = Math.max(p.pa, p.ovr);
      p.value = calcValue(p.ovr, p.age);
      Object.assign(p, { rs: 0, rn: 0, goals: 0, assists: 0, apps: 0, bapps: 0, eapps: 0, egoals: 0, tk: 0, yellows: 0, reds: 0, suspended: 0, injury: 0, injDays: 0, injType: null, fitness: 100, bench: 0, morale: Math.round((p.morale + 65) / 2) });
      const retire = p.age >= 37 || (p.age >= 34 && rnd() < (p.age - 32) * 0.2);
      if (retire) { if (isUser) addMsg(g, 'kadr', `${p.name} ukončil kariéru`, `${p.name} (${p.age} let) se rozhodl pověsit kopačky na hřebík. Děkujeme za odvedenou práci!`); } else kept.push(p);
    });
    g.players[cid] = kept;
    let youth = isUser ? 0 : Math.max(0, 21 - kept.length);
    if (isUser && kept.length + youth > MAX_SQUAD) youth = Math.max(0, MAX_SQUAD - kept.length);
    if (isUser && kept.length + youth < MIN_SQUAD + 2) youth = MIN_SQUAD + 2 - kept.length;
    for (let i = 0; i < youth; i++) {
      const y = makePlayer(neededPosition(kept), base - 7, used, { age: randInt(17, 19), ...natPick(clubNation(cid), 0.9) });
      if (isUser && isSpec(g, 'mladez')) y.pa = clamp((y.pa || y.ovr) + randInt(3, 8), y.ovr, 95);
      kept.push(y);
      if (isUser) addMsg(g, 'kadr', `Talent z akademie: ${y.name}`, `Do A-týmu se z juniorky posunul ${y.name} (${POS_LABEL[y.pos].toLowerCase()}, ${y.age} let, OVR ${y.ovr}).`);
    }
    if (!isUser && g.aiTactics[cid] && rnd() < 0.4) g.aiTactics[cid].formation = pick(PRESET_KEYS);
  });
  materializeActive(g);
  setupReserve(g);
  Object.keys(g.players).forEach((id) => { if (g.clubs[id]) g.clubs[id].str = Math.round(clubStrength(g, id) * 10) / 10; });
  g.fixtures = leagueFixtures(g);
  g.market = generateMarket(g);
  repairLineup(g);
  g.expect = computeExpect(g);
  setupEuro(g);
  g.friendlies = [];
  initSharpness(g);
  setupPre(g);
  g.date = seasonStartISO(g);
  seasonSetup(g);
  const L = LEAGUE_BY_ID[userLeague(g)];
  const moved = oldLg !== userLeague(g) ? (L.tier < LEAGUE_BY_ID[oldLg].tier ? `Po postupu nás čeká soutěž ${L.full}. ` : `Po sestupu hrajeme soutěž ${L.full}. `) : '';
  academySeason(g);
  if (g.scouting) syncScouts(g);
  addMsg(g, 'vedeni', `Startuje sezóna ${seasonLabel(g.season)}`, `${moved}Hráči prošli letní přípravou, mladíci se zlepšili a zkušení borci o kousek zestárli. Cíl vedení: ${g.expect.label} (alespoň ${g.expect.target}. místo). Důvěra vedení: ${Math.round(g.board)} %.`);
}

/* ==========================================================================
   KARIÉRA TRENÉRA: reputace, nabídky z vyšších soutěží a přestup do nového klubu
   ========================================================================== */
// prestiž klubu 0–100: síla kádru + finanční síla (pokladna)
function clubPrestige(g, id) {
  const c = CLUB_BY_ID[id];
  if (!c || !g.clubs[id]) return 0;
  const str = clubStrength(g, id);
  const cash = Math.max(10000, c.budget || 100000);
  return clamp(Math.round((str - 24) * 1.25 + Math.log10(cash / 1e5) * 6), 0, 100);
}
const mgrWage = (pr) => roundMoney(1500 * Math.pow(1.058, pr));
const REP_LEVELS = [[80, 'Světová', 'text-amber-300', 'bg-amber-400'], [65, 'Mezinárodní', 'text-violet-300', 'bg-violet-400'], [50, 'Uznávaná', 'text-sky-300', 'bg-sky-400'], [32, 'Národní', 'text-emerald-300', 'bg-emerald-400'], [15, 'Regionální', 'text-slate-200', 'bg-slate-300'], [0, 'Místní', 'text-slate-400', 'bg-slate-500']];
function repInfo(v) {
  const r = REP_LEVELS.find(([m]) => v >= m) || REP_LEVELS[REP_LEVELS.length - 1];
  return { label: r[1], cls: r[2], bar: r[3] };
}
function ensureCareer(g) {
  const M = g.manager;
  if (!M || !g.clubs[g.clubId]) return;
  if (M.rep === undefined) {
    const pr = clubPrestige(g, g.clubId);
    const good = (g.history || []).filter((h) => h.move === 'up' || h.pos <= 3).length;
    M.rep = clamp(Math.round(pr * 0.75 + good * 3), 3, 85);
    M.wage = mgrWage(pr);
  }
  if (!M.clubs) M.clubs = [{ id: g.clubId, from: 1, to: null }];
  if (!M.wage) M.wage = mgrWage(clubPrestige(g, g.clubId));
}
// změna reputace: úspěchy ve větším klubu váží víc, v malém klubu reputace nevyroste nad jeho úroveň + 32
function repAdd(g, d) {
  const M = g.manager;
  if (!M || M.rep === undefined || !d) return;
  const pr = clubPrestige(g, g.clubId);
  if (d > 0) {
    const k = (0.55 + (pr / 100) * 0.35) * (M.rep > pr ? Math.max(0.3, 1 - (M.rep - pr) / 40) : 1);
    M.rep = Math.min(M.rep + d * k, Math.max(M.rep, Math.min(100, pr + 32)));
  } else M.rep = Math.max(1, M.rep + d);
  M.rep = Math.round(M.rep * 10) / 10;
}
function seasonRepDelta(g, row, exp, up, down, L) {
  let d = 0;
  if (row.pos <= exp.target) d += 2 + Math.min(3, (exp.target - row.pos) * 0.8);
  else if (row.pos <= exp.target + 2) d -= 2;
  else d -= 6;
  if (row.pos === 1) d += L.tier === 1 ? 5 : 2.5;
  if (up) d += 5;
  if (down) d -= 7;
  const sq = g.players[g.clubId] || [];
  const rs = sq.reduce((s, p) => s + (p.rs || 0), 0); const rn = sq.reduce((s, p) => s + (p.rn || 0), 0);
  const avg = rn ? rs / rn : 6.8;
  d += clamp((avg - 6.8) * 6, -3, 3);
  const cu = g.cups && g.cups.user;
  if (cu && cu.result) d += cu.result === 'VÍTĚZ' ? 10 : cu.result === 'Finále' ? 6 : cu.result === 'Semifinále' ? 4 : cu.result === 'Čtvrtfinále' ? 2.5 : cu.comp ? 1 : 0;
  if (g.pre && g.pre.season === g.season && g.pre.place === 1) d += 0.5;
  return { d, avg };
}
function jobCandidates(g) {
  const M = g.manager;
  const cur = clubPrestige(g, g.clubId); const uc = userNation(g); const ct = tierOf(g, g.clubId);
  const seen = new Set((M.offered || []).filter((x) => x.s === g.season).map((x) => x.id));
  const out = [];
  Object.keys(g.clubs).forEach((id) => {
    if (id === g.clubId || id === g.reserveId || RESERVE_PARENT[id] || seen.has(id)) return;
    const c = CLUB_BY_ID[id];
    if (!c || c.ghost || !LEAGUE_BY_ID[g.clubs[id].lg]) return;
    const foreign = clubNation(id) !== uc;
    if (foreign && M.rep < 38) return;
    const pr = clubPrestige(g, id);
    if (pr < cur + 4 || pr > M.rep + 10) return;
    let w = Math.exp(-Math.pow(pr - Math.min(M.rep + 4, cur + 22), 2) / 220);
    if (!foreign) w *= 3;
    if (!foreign && tierOf(g, id) < ct) w *= 1.6;
    out.push({ id, pr, w });
  });
  return out;
}
function makeJobOffer(g) {
  const cands = jobCandidates(g);
  if (!cands.length) return null;
  const x = weightedPick(cands, (c) => c.w);
  const id = x.id; const c = CLUB_BY_ID[id]; const lg = g.clubs[id].lg; const L = LEAGUE_BY_ID[lg];
  const M = g.manager;
  const exp = computeExpect(g, id);
  const b = clubBudgets(g, id);
  const wage = roundMoney(mgrWage(x.pr) * rand(0.92, 1.15));
  const now = !!g.seasonOver;
  const expDate = now ? null : addDays(g.date || seasonStartISO(g), 10);
  const years = randInt(2, 3);
  M.offered = [...(M.offered || []).filter((o) => o.s >= g.season - 1), { id, s: g.season }];
  M.lastOffer = g.date || null;
  const foreign = clubNation(id) !== userNation(g);
  const myL = LEAGUE_BY_ID[userLeague(g)];
  const step = foreign ? `zahraniční soutěž (${countryName(clubNation(id))})` : L.tier < myL.tier ? `o ${myL.tier - L.tier} ${plural(myL.tier - L.tier, 'soutěž', 'soutěže', 'soutěží')} výš` : 'ambicióznější klub';
  const body = `Vedení klubu ${c.name} (${L.full}${foreign ? `, ${countryName(clubNation(id))}` : ''}) pozorně sleduje tvou práci a nabízí ti místo hlavního trenéra – ${step}. Rozpočty, očekávání vedení i plat najdeš níže.`;
  addMsg(g, 'kariera', `Nabídka trenérského místa: ${c.name}`, body, { imp: true, job: { clubId: id, lg, pr: x.pr, wage, cur: M.wage || 0, cash: c.budget || 0, tb: b.tb, wb: b.wb, est: b.est, exp: { label: exp.label, target: exp.target, key: exp.key }, years, status: 'pending', expDate, now } });
  return g.inbox[0].id;
}
// denní kontrola: nabídky během sezóny (od poloviny ročníku), když se daří a reputace převyšuje klub
function jobOfferTick(g, iso) {
  const M = g.manager;
  if (!M || M.rep === undefined || g.gameOver || g.seasonOver || g.jobMove) return null;
  const R = roundsOf(g);
  if (g.round < Math.ceil(R * 0.45) || g.round >= R) return null;
  if (g.inbox.some((m) => m.job && m.job.status === 'pending')) return null;
  if (M.lastOffer && daysBetween(M.lastOffer, iso) < 28) return null;
  if (rnd() > 0.05) return null;
  const row = computeTable(g).find((r) => r.id === g.clubId); const exp = g.expect;
  const form = !row || !exp ? 0.5 : row.pos <= exp.target ? 1.2 : row.pos <= exp.target + 2 ? 0.5 : 0.12;
  if (rnd() > form * (M.rep >= clubPrestige(g, g.clubId) + 4 ? 0.75 : 0.25)) return null;
  return makeJobOffer(g);
}
function respondJob(g, mid, accept) {
  const m = g.inbox.find((x) => x.id === mid);
  if (!m || !m.job || m.job.status !== 'pending') return { error: 'Nabídka už neplatí.' };
  m.read = true;
  const J = m.job; const c = CLUB_BY_ID[J.clubId];
  if (!accept) {
    J.status = 'declined';
    g.board = clamp(g.board + 2, 0, 100);
    return { ok: `Nabídku klubu ${c.name} jsi odmítl. Vedení oceňuje tvou loajalitu.` };
  }
  if (g.gameOver) return { error: 'Kariéra v tomto klubu už skončila.' };
  if (!g.clubs[J.clubId] || J.clubId === g.clubId) { J.status = 'expired'; return { error: 'Klub svou nabídku stáhl.' }; }
  J.status = 'accepted';
  g.inbox.forEach((x) => { if (x.job && x.job.status === 'pending') x.job.status = 'expired'; });
  if (g.seasonOver) {
    performJobMove(g, J.clubId, J);
    return { ok: `Jsi novým hlavním trenérem klubu ${c.name}!` };
  }
  g.jobMove = { clubId: J.clubId, wage: J.wage, years: J.years };
  g.board = clamp(g.board - 4, 0, 100);
  addMsg(g, 'kariera', `Po sezóně odcházíš do klubu ${c.name}`, `Smlouva s klubem ${c.name} je podepsaná. Současné vedení tvé rozhodnutí respektuje a očekává, že sezónu dotáhneš se ctí až do posledního kola.\n\nPo skončení ročníku převezmeš ${c.name} (${LEAGUE_BY_ID[g.clubs[J.clubId].lg].full}). Kádr, rozpočty, B-tým i akademie se ti přepnou automaticky.`);
  return { ok: `Dohodnuto: po skončení sezóny přebíráš ${c.name}.` };
}
// rozpis uživatelovy ligy z uložených výsledků (po změně klubu v létě)
function fixturesFromRes(g) {
  const lg = userLeague(g); const P = pairingsFor(g, lg); const res = g.leagues[lg].res || [];
  return P.map((round, r) => {
    const rr = res[r] ? czRound(res[r]) : null;
    return round.map(([home, away], i) => {
      const x = rr && rr[i];
      return { id: uid(), home, away, played: !!x, hg: x ? x[0] : null, ag: x ? x[1] : null, scorers: [] };
    });
  });
}
// hráči na hostování se vracejí do mateřských klubů
function returnLoans(g, quiet = false) {
  const back = [];
  [g.clubId, g.reserveId].filter((id) => id && g.players[id]).forEach((cid) => {
    const keep = [];
    g.players[cid].forEach((p) => {
      if (!p.loan) { keep.push(p); return; }
      const from = p.loan.from;
      if (p.loan.w) p.wage = p.loan.w;
      delete p.loan;
      if (g.players[from]) g.players[from].push(p);
      back.push(`${p.name} → ${CLUB_BY_ID[from] ? CLUB_BY_ID[from].name : 'mateřský klub'}`);
    });
    g.players[cid] = keep;
  });
  if (!back.length) return;
  const ids = new Set((g.players[g.clubId] || []).map((p) => p.id));
  g.lineup = g.lineup.map((id) => (ids.has(id) ? id : null));
  g.bench = g.bench.filter((id) => ids.has(id));
  if (!quiet) addMsg(g, 'prestupy', 'Konec hostování', `Hráči na hostování se vrátili do svých klubů:\n${back.join('\n')}`);
}
function performJobMove(g, newId, J = {}) {
  const oldId = g.clubId; const old = CLUB_BY_ID[oldId]; const nc = CLUB_BY_ID[newId];
  returnLoans(g, true);
  g.aiTactics[oldId] = { formation: PRESET_KEYS.includes(g.formation) ? g.formation : '4-4-2', style: g.style || 'bal' };
  (g.players[oldId] || []).forEach((p) => { delete p.listed; });
  g.inbox.forEach((m) => {
    if (m.offer && m.offer.status === 'pending') m.offer.status = 'expired';
    if (m.youthDec && m.youthDec.status === 'pending') m.youthDec.status = 'done';
  });
  if (!g.players[newId]) materializeClub(g, newId, allNames(g));
  g.clubId = newId;
  const T = g.aiTactics[newId] || {};
  g.formation = PRESET_KEYS.includes(T.formation) ? T.formation : '4-4-2';
  g.style = T.style || 'bal';
  g.tac = { ...DEFAULT_TAC };
  g.custom = null;
  ({ lineup: g.lineup, bench: g.bench } = autoLineup(g.players[newId], g.formation));
  g.reserveId = null;
  setupReserve(g);
  g.balance = Math.max(0, nc.budget || 0);
  g.finances = [];
  g.finAcc = { sponsor: 0, tv: 0, gate: 0, wages: 0 };
  g.sfin = { season: g.season, sponsor: 0, tv: 0, gate: 0, wages: 0, tin: 0, tout: 0 };
  g.mAcc = { wages: 0 };
  applyClubWages(g, newId, 'fair');
  if (g.reserveId) applyClubWages(g, g.reserveId, 'fair');
  g.academy = null;
  initAcademy(g);
  g.budget = { transfer: Math.max(0, roundMoney(g.balance * 0.3)), wage: roundMoney(Math.max(wageBill(g) * 1.08, financeBase(g) * 1.1)) };
  g.board = 62;
  g.souhra = isSpec(g, 'taktik') ? 58 : 48;
  Object.assign(g, { cohForm: null, scoutKey: null, pressKey: null, promise: null, lastPress: null });
  if (g.seasonOver) { g.fixtures = fixturesFromRes(g); g.round = roundsOf(g); }
  g.expect = computeExpect(g);
  g.market = generateMarket(g);
  initSharpness(g);
  repairLineup(g);
  if (g.scouting) syncScouts(g);
  const M = g.manager;
  if (M) {
    (M.clubs || []).forEach((x) => { if (!x.to) x.to = g.season; });
    M.clubs = [...(M.clubs || []), { id: newId, from: g.season + 1, to: null }];
    M.wage = J.wage || mgrWage(clubPrestige(g, newId));
  }
  delete g.jobMove;
  const L = LEAGUE_BY_ID[userLeague(g)];
  const best = [...g.players[newId]].sort((a, b) => b.ovr - a.ovr).slice(0, 3);
  addMsg(g, 'kariera', `Vítejte v klubu ${nc.name}!`, `Rozloučil ses s klubem ${old ? old.name : ''} a převzal jsi ${nc.name} (${L.full}${clubNation(newId) !== 'CZE' ? `, ${countryName(clubNation(newId))}` : ''}).\n\nOčekávání vedení: ${g.expect.label} (alespoň ${g.expect.target}. místo)\nPokladna: ${fmtFull(g.balance)}\nPřestupový rozpočet: ${fmtFull(g.budget.transfer)}\nMzdový rozpočet: ${fmtFull(g.budget.wage)} týdně\nTvůj plat: ${fmtFull(M ? M.wage : 0)} týdně\n\nOpory kádru: ${best.map((p) => `${p.name} (${p.pos}, CA ${p.ovr})`).join(', ')}.${g.reserveId ? `\nB-tým: ${CLUB_BY_ID[g.reserveId].name}.` : ''}\nAkademie a dětské kategorie klubu jsou ti k dispozici v záložce Mládež.`);
}

/* ==========================================================================
   SKAUTING: vlastní zadání pro skauty a skautské reporty
   ========================================================================== */
const SC_GOALS = {
  mladez: { label: 'Talenty do akademie', short: 'Mládež', desc: 'Mladí hráči s vysokým potenciálem – mohou rovnou do akademie.', age: [14, 18], pa: 66 },
  zaklad: { label: 'Posila do základu', short: 'Základ', desc: 'Hráči, kteří okamžitě zvednou kvalitu základní sestavy A-týmu.', age: [21, 30] },
  rotace: { label: 'Rotace a šířka kádru', short: 'Rotace', desc: 'Spolehliví hráči na střídání a do rotace za rozumné peníze.', age: [20, 32] },
  vlastni: { label: 'Vlastní zadání', short: 'Vlastní', desc: 'Všechny filtry nastavíš sám.', age: [17, 30] },
};
const SC_SRC = { vse: 'Kdekoli', domaci: 'Domácí soutěže', zahranici: 'Zahraničí', volni: 'Volní hráči', host: 'Hostování' };
const SC_DUR = [[2, '2 týdny'], [4, 'Měsíc'], [8, '2 měsíce'], [0, 'Průběžně']];
const SC_REC = [{ label: 'Nekupovat', cls: 'bg-rose-500/15 text-rose-300 ring-rose-500/30' }, { label: 'Zvážit', cls: 'bg-amber-400/15 text-amber-200 ring-amber-400/30' }, { label: 'Koupit', cls: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30' }];
const scoutStaffBase = (g) => clamp(5 - Math.ceil(tierOf(g, g.clubId) / 2), 1, 4);
const scoutWage = (g) => roundMoney(clamp(financeBase(g) * 0.03, 300, 60000));
function natNames(nat) {
  if (nat === 'CZE') return { first: FIRST_NAMES, last: LAST_NAMES };
  const P = CUP_NAMES[nat] || CUP_NAMES.MIX;
  return { first: P[0], last: P[1] };
}
function ensureScouting(g) {
  if (!g.scouting) g.scouting = { staff: [], extra: 0, tasks: [], reports: [] };
  syncScouts(g);
}
function syncScouts(g) {
  const S = g.scouting;
  if (!S || !g.clubs[g.clubId]) return;
  const base = scoutStaffBase(g);
  S.extra = clamp(S.extra || 0, 0, 2);
  const want = base + S.extra;
  const used = new Set(S.staff.map((x) => x.name));
  while (S.staff.length < want) {
    const name = uniqueName(used); used.add(name);
    const q = clamp(0.5 + clubPrestige(g, g.clubId) / 300 + rand(-0.06, 0.12), 0.45, 0.9);
    S.staff.push({ id: uid(), name, q: Math.round(q * 100) / 100 });
  }
  if (S.staff.length > want) S.staff = S.staff.slice(0, want);
  S.tasks.forEach((t) => {
    if (!t.active || S.staff.some((x) => x.id === t.scout)) return;
    const free = S.staff.find((x) => !S.tasks.some((y) => y.active && y.scout === x.id));
    if (free) t.scout = free.id; else t.active = false;
  });
}
function hireScout(g, on) {
  ensureScouting(g);
  const S = g.scouting;
  if (on) {
    if (S.extra >= 2) return { error: 'Víc skautů vedení nepovolí (maximálně 2 navíc).' };
    S.extra += 1; syncScouts(g);
    const sc = S.staff[S.staff.length - 1];
    return { ok: `Najal jsi skauta ${sc.name} (${fmtMoney(scoutWage(g))} týdně).` };
  }
  if (!S.extra) return { error: 'Základní skautský tým klubu propustit nelze.' };
  const gone = S.staff[S.staff.length - 1];
  S.extra -= 1; syncScouts(g);
  return { ok: `${gone.name} už pro klub nepracuje.` };
}
function scoutTaskLabel(t) {
  return `${SC_GOALS[t.goal] ? SC_GOALS[t.goal].label : 'Zadání'}${t.pos ? ` · ${POS_PLURAL[t.pos].toLowerCase()}` : ''} · ${t.ageMin}–${t.ageMax} let${t.src && t.src !== 'vse' ? ` · ${SC_SRC[t.src].toLowerCase()}` : ''}`;
}
function createScoutTask(g, o = {}) {
  ensureScouting(g);
  const S = g.scouting;
  const busy = new Set(S.tasks.filter((t) => t.active).map((t) => t.scout));
  const sc = S.staff.find((x) => !busy.has(x.id));
  if (!sc) return { error: 'Všichni skauti mají práci. Ukonči některé zadání nebo najmi dalšího skauta.' };
  const goal = SC_GOALS[o.goal] ? o.goal : 'vlastni';
  const ageMin = clamp(Math.round(+o.ageMin || SC_GOALS[goal].age[0]), 14, 38);
  const ageMax = clamp(Math.round(+o.ageMax || SC_GOALS[goal].age[1]), ageMin, 40);
  const weeks = [0, 2, 4, 8].includes(+o.weeks) ? +o.weeks : 4;
  const iso = g.date || seasonStartISO(g);
  const t = {
    id: uid(), goal, pos: POSITIONS.includes(o.pos) ? o.pos : '', ageMin, ageMax,
    minCa: clamp(Math.round(+o.minCa || 0), 0, 95), minPa: clamp(Math.round(+o.minPa || 0), 0, 99),
    maxPrice: Math.max(0, Math.round(+o.maxPrice || 0)), maxWage: Math.max(0, Math.round(+o.maxWage || 0)),
    src: SC_SRC[o.src] ? o.src : 'vse', country: COUNTRY_BY_CODE[o.country] ? o.country : '', nat: o.nat && (CUP_NAMES[o.nat] || o.nat === 'CZE') ? o.nat : '',
    weeks, scout: sc.id, created: iso, until: weeks ? addDays(iso, weeks * 7) : null, prog: randInt(2, 4), found: 0, miss: 0, active: true, seen: [],
  };
  S.tasks.unshift(t);
  S.tasks = S.tasks.filter((x, i) => x.active || i < 14);
  return { ok: `${sc.name} se pustil do práce: ${scoutTaskLabel(t)}.` };
}
function stopScoutTask(g, id) {
  const t = g.scouting && g.scouting.tasks.find((x) => x.id === id);
  if (!t) return { error: 'Zadání nenalezeno.' };
  if (t.active) { t.active = false; return { ok: 'Zadání ukončeno, skaut je volný pro novou práci.' }; }
  g.scouting.tasks = g.scouting.tasks.filter((x) => x.id !== id);
  return { ok: 'Zadání odstraněno.' };
}
const xiAvg = (g) => {
  const byId = Object.fromEntries((g.players[g.clubId] || []).map((p) => [p.id, p]));
  const xi = (g.lineup || []).map((id) => byId[id]).filter(Boolean);
  const src = xi.length ? xi : [...(g.players[g.clubId] || [])].sort((a, b) => b.ovr - a.ovr).slice(0, 11);
  return src.length ? src.reduce((s, p) => s + p.ovr, 0) / src.length : 50;
};
function scoutCrit(g, t) {
  const xi = xiAvg(g);
  let minCa = t.minCa || 0;
  if (!minCa && t.goal === 'zaklad') minCa = Math.round(xi + 1);
  if (!minCa && t.goal === 'rotace') minCa = Math.round(xi - 6);
  const minPa = t.minPa || (t.goal === 'mladez' ? SC_GOALS.mladez.pa : 0);
  const maxCa = t.goal === 'rotace' && !t.minCa ? Math.round(xi + 3) : 99;
  return { minCa, minPa, maxCa, xi };
}
function scoutEntryOk(t, e) {
  if (t.maxPrice && e.price > t.maxPrice) return false;
  if (t.maxWage && e.player.wage > t.maxWage) return false;
  return true;
}
function scoutFromClubs(g, t, cr, loan) {
  const uc = userNation(g); const cc = t.country || uc; const myT = tierOf(g, g.clubId);
  const seen = new Set(t.seen || []);
  const cands = [];
  Object.keys(g.players).forEach((cid) => {
    if (cid === g.clubId || cid === g.reserveId || !g.clubs[cid] || clubNation(cid) !== cc) return;
    const sq = g.players[cid];
    if (sq.length <= 18 || (loan && tierOf(g, cid) > myT + 1)) return;
    const top = loan ? new Set([...sq].sort((a, b) => b.ovr - a.ovr).slice(0, 11).map((p) => p.id)) : null;
    sq.forEach((p) => {
      if (seen.has(p.id) || p.injury > 0 || p.loan) return;
      if ((t.pos && p.pos !== t.pos) || p.age < t.ageMin || p.age > t.ageMax || (t.nat && p.nat !== t.nat)) return;
      if (p.ovr < cr.minCa || p.ovr > cr.maxCa || (cr.minPa && (p.pa || p.ovr) < cr.minPa)) return;
      if (loan && top.has(p.id) && p.age > 21) return;
      cands.push({ p, cid });
    });
  });
  for (const { p, cid } of shuffle(cands).slice(0, 30)) {
    const L = LEAGUE_BY_ID[g.clubs[cid].lg];
    const mult = tierOf(g, cid) < myT ? rand(1.3, 1.7) : rand(1.1, 1.4);
    const fee = loan ? Math.round((p.value * rand(0.04, 0.11)) / 10000) * 10000 : Math.max(10000, Math.round((p.value * mult) / 10000) * 10000);
    const e = { id: uid(), player: clone(p), source: loan ? 'loan' : 'league', clubId: cid, sourceName: `${CLUB_BY_ID[cid].name} (${L.short})`, price: fee };
    priceEntries(g, [e]);
    if (loan) { const share = rand(0.5, 1); e.player.wage = roundWage(Math.max(100, e.player.wage * share)); e.loan = { share: Math.round(share * 100), fee }; }
    if (scoutEntryOk(t, e)) return e;
  }
  return null;
}
function scoutGenerate(g, t, cr, kind) {
  const uc = userNation(g);
  const used = allNames(g);
  for (let tries = 0; tries < 16; tries++) {
    const pos = t.pos || pick(['BR', 'OBR', 'OBR', 'ZÁL', 'ZÁL', 'ÚTO', 'ÚTO']);
    const age = randInt(t.ageMin, Math.max(t.ageMin, Math.min(t.ageMax, kind === 'free' ? 36 : 34)));
    let ovr; let pa;
    if (cr.minPa || t.goal === 'mladez') {
      const p0 = Math.max(cr.minPa || 60, 52);
      pa = randInt(p0, Math.min(95, p0 + 16));
      const prog = age <= 13 ? kidProg(age) : clamp(0.4 + (age - 14) * 0.1, 0.4, 0.97);
      ovr = clamp(Math.round(pa * prog + gauss() * 3), 20, pa);
      if (ovr < cr.minCa) ovr = Math.min(pa, cr.minCa + randInt(0, 3));
      if (ovr > cr.maxCa) continue;
    } else {
      const base = Math.max(cr.minCa || 0, Math.round(userTierMean(g) - 6));
      ovr = clamp(Math.round(base + rand(0, 7)), 25, Math.max(25, Math.min(cr.maxCa, 92)));
    }
    let cc = uc; let src = null;
    if (kind === 'abroad' || kind === 'dom') {
      const want = kind === 'dom' ? uc : t.country && t.country !== uc ? t.country : null;
      const clubs = Object.keys(g.clubs).filter((id) => (want ? clubNation(id) === want : clubNation(id) !== uc) && id !== g.clubId && id !== g.reserveId && !(kind === 'dom' && g.players[id]) && !RESERVE_PARENT[id] && !EURO_SQUADS[id] && !REAL_SQUADS[id] && !WORLD_STARS[id] && CLUB_BY_ID[id] && !CLUB_BY_ID[id].ghost && Math.abs(g.clubs[id].str - ovr) <= (pa ? 18 : 9));
      if (!clubs.length) continue;
      src = pick(clubs); cc = clubNation(src);
    }
    if (kind === 'free' && ovr > userTierMean(g) + 6) continue;
    const np = t.nat ? { nat: t.nat, ...natNames(t.nat) } : natPick(cc, kind === 'free' ? 0.75 : 0.8);
    const p = makePlayer(pos, ovr, used, { age, ovr, nat: np.nat, first: np.first, last: np.last });
    if (pa) p.pa = Math.max(pa, p.ovr);
    const e = kind === 'free'
      ? { id: uid(), player: p, source: 'free', clubId: null, sourceName: 'Volný hráč', price: 0 }
      : { id: uid(), player: p, source: 'abroad', clubId: null, sourceName: kind === 'dom' ? `${CLUB_BY_ID[src].name} (${LEAGUE_BY_ID[g.clubs[src].lg].short})` : `${CLUB_BY_ID[src].name} (${countryName(cc)})`, price: Math.max(10000, Math.round((p.value * rand(1.15, 1.5)) / 10000) * 10000) };
    priceEntries(g, [e]);
    if (scoutEntryOk(t, e)) return e;
  }
  return null;
}
function scoutEstimate(p, q) {
  const A = playerAttrs(p); const young = p.age <= 19;
  const w = Math.max(1, Math.round((1 - q) * 7 + (young ? 1.5 : 0)));
  const rng = (c, ww) => { const off = Math.round(rand(-ww / 2, ww / 2)); return [clamp(c + off - ww, 0, 99), clamp(c + off + ww, 0, 99)]; };
  const a = {};
  ATTR_KEYS.forEach((k) => { const v = attr50(A[k]); const [lo, hi] = rng(v, w); a[k] = [Math.min(lo, ATTR_MAX), Math.min(hi, ATTR_MAX)]; });
  const ca = rng(p.ovr, Math.max(1, Math.round(w * 0.8)));
  const pa = rng(Math.max(p.ovr, p.pa || p.ovr), w + (young ? 4 : 2));
  pa[0] = Math.max(pa[0], ca[0]);
  return { a, ca, pa, w };
}
function scoutRecommend(g, t, e, est) {
  const p = e.player;
  const ca = (est.ca[0] + est.ca[1]) / 2; const pa = (est.pa[0] + est.pa[1]) / 2;
  const sq = g.players[g.clubId] || [];
  const xi = xiAvg(g);
  const same = sq.filter((x) => x.pos === p.pos).map((x) => x.ovr).sort((a, b) => b - a);
  const need = { BR: 1, OBR: 4, 'ZÁL': 4, 'ÚTO': 2 }[p.pos] || 3;
  const starter = same.length ? same[Math.min(same.length - 1, need - 1)] : 0;
  let lvl; let why;
  if (t.goal === 'mladez' || (p.age <= 19 && t.goal !== 'zaklad')) {
    lvl = pa >= 74 ? 2 : pa >= 64 ? 1 : 0;
    why = lvl === 2 ? 'Výjimečný potenciál – za pár let může hrát základ A-týmu.' : lvl === 1 ? 'Slušný potenciál, vyplatí se ho rozvíjet v akademii.' : 'Potenciál je spíš průměrný.';
  } else if (t.goal === 'zaklad') {
    lvl = ca >= starter + 2 ? 2 : ca >= starter - 1 ? 1 : 0;
    why = lvl === 2 ? `Byl by okamžitou posilou základu (nejslabší člen základu na této pozici má CA ${starter}).` : lvl === 1 ? `Kvalitou odpovídá současnému základu (CA ${starter}) a o místo by se popral.` : `Na základní sestavu zatím nestačí (základ na této pozici má CA ${starter}).`;
  } else {
    lvl = ca >= xi - 3 ? 2 : ca >= xi - 7 ? 1 : 0;
    why = lvl === 2 ? 'Spolehlivá alternativa do rotace, kvalitou se blíží základní sestavě.' : lvl === 1 ? 'Použitelný hráč na doplnění kádru.' : 'Kvalitou zaostává za kádrem A-týmu.';
  }
  const bud = g.budget || { transfer: g.balance, wage: wageBill(g) };
  const room = bud.wage - wageBill(g);
  const notes = [];
  if (e.price > bud.transfer) notes.push('Cena teď převyšuje přestupový rozpočet.');
  else if (p.wage > room) notes.push('Plat se teď nevejde do mzdového rozpočtu.');
  if ((e.price > bud.transfer || p.wage > room) && lvl > 0) lvl -= 1;
  if (e.source === 'free') notes.push('Volný hráč – bez odstupného.');
  if (e.loan) notes.push(`Hostování do konce sezóny, platíme ${e.loan.share} % platu.`);
  return { lvl, label: SC_REC[lvl].label, why: [why, ...notes].join(' ') };
}
function scoutFind(g, t, sc) {
  const S = g.scouting; const uc = userNation(g); const cr = scoutCrit(g, t);
  let src = t.src;
  if (src === 'vse') src = pick(['domaci', 'domaci', 'zahranici', 'zahranici', 'volni']);
  if (t.country && t.country !== uc && src === 'domaci') src = 'zahranici';
  if (t.country === uc && src === 'zahranici') src = 'domaci';
  let e = null;
  if (src === 'domaci' || src === 'host') e = scoutFromClubs(g, t, cr, src === 'host');
  if (!e && src === 'domaci') e = scoutGenerate(g, t, cr, 'dom');
  if (!e && (src === 'zahranici' || src === 'volni')) e = scoutGenerate(g, t, cr, src === 'volni' ? 'free' : 'abroad');
  if (!e) return null;
  t.seen = [...(t.seen || []), e.player.id].slice(-80);
  const est = scoutEstimate(e.player, sc.q);
  const rec = scoutRecommend(g, t, e, est);
  const r = { id: uid(), task: t.id, goal: t.goal, scout: sc.name, date: g.date, entry: e, est, rec, status: 'new' };
  S.reports.unshift(r);
  if (S.reports.length > 40) S.reports = S.reports.slice(0, 40);
  const p = e.player;
  addMsg(g, 'skaut', `Skautský report: ${p.name} (${p.pos}, ${p.age} let)`, `${sc.name} posílá report k zadání „${scoutTaskLabel(t)}“. Doporučení: ${rec.label.toLowerCase()}.`, { sreport: r.id });
  return r;
}
function scoutTick(g, iso) {
  const S = g.scouting;
  if (!S) return;
  if (dOf(iso).getUTCDay() === 1 && S.extra) { const c = scoutWage(g) * S.extra; g.balance -= c; finAdd(g, 'wages', c); }
  S.tasks.forEach((t) => {
    if (!t.active) return;
    const sc = S.staff.find((x) => x.id === t.scout) || { q: 0.6, name: 'Skaut' };
    t.prog = (t.prog || 0) + 1;
    if (t.prog >= Math.round(6 + (1 - sc.q) * 8)) {
      t.prog = 0;
      if (scoutFind(g, t, sc)) t.found += 1;
      else {
        t.miss += 1;
        if (t.miss === 3 && !t.found) addMsg(g, 'skaut', 'Skaut zatím nikoho nenašel', `${sc.name} ani po několika týdnech nenašel hráče pro zadání „${scoutTaskLabel(t)}“. Zkus uvolnit filtry – věk, minimální kvalitu, cenu nebo plat.`);
      }
    }
    if (t.until && iso >= t.until) {
      t.active = false;
      addMsg(g, 'skaut', 'Skautské zadání skončilo', `${sc.name} uzavřel zadání „${scoutTaskLabel(t)}“. Celkem poslal ${t.found} ${plural(t.found, 'report', 'reporty', 'reportů')}. Skaut je volný pro další práci.`);
    }
  });
  S.reports.forEach((r) => { if ((r.status === 'new' || r.status === 'seen') && daysBetween(r.date || iso, iso) > 75) r.status = 'expired'; });
}
function buyScouted(g, rid, dest = 'A') {
  const S = g.scouting; const r = S && S.reports.find((x) => x.id === rid);
  if (!r || (r.status !== 'new' && r.status !== 'seen')) return { error: 'Report už neplatí.' };
  const e = r.entry;
  if ((e.source === 'league' || e.source === 'loan') && !(g.players[e.clubId] || []).some((x) => x.id === e.player.id)) { r.status = 'gone'; return { error: 'Hráč mezitím změnil klub.' }; }
  if (e.loan && !transferWindow(g).open) return { error: `Hostování lze domluvit jen v přestupním okně. ${transferWindow(g).text}` };
  if (dest === 'Y') {
    const p0 = e.player;
    if (e.loan) return { error: 'Hráče na hostování nelze zařadit do akademie.' };
    if (p0.age > YAGE.U21) return { error: 'Do akademie lze přivést jen hráče do 21 let.' };
    const tw = transferWindow(g);
    if (e.price > 0 && !tw.open) return { error: `Přestupní okno je zavřené. ${tw.text}` };
    if (g.budget && e.price > g.budget.transfer) return { error: `Cena převyšuje přestupový rozpočet (${fmtMoney(g.budget.transfer)}).` };
    if (g.balance < e.price) return { error: 'V klubové pokladně není dost peněz.' };
    const c = ycatOfAge(p0.age);
    if (g.academy.sq[c].length >= ymaxOf(c)) return { error: `Kategorie ${c} je plná (maximálně ${ymaxOf(c)} hráčů).` };
    let p;
    if (e.source === 'league') {
      const src = g.players[e.clubId]; const idx = src.findIndex((x) => x.id === p0.id);
      p = src.splice(idx, 1)[0];
      refillSquad(g, e.clubId);
    } else p = clone(p0);
    Object.assign(p, { wage: 0, yapps: 0, ygoals: 0, yrs: 0, yrn: 0, morale: Math.max(p.morale, 72), j: { s: g.season, ca: p.ovr } });
    delete p.listed;
    g.academy.sq[c].push(p);
    g.balance -= e.price;
    if (g.budget) g.budget.transfer = Math.max(0, g.budget.transfer - e.price);
    finAdd(g, 'tout', e.price);
    r.status = 'bought';
    addMsg(g, 'prestupy', `Nový talent v akademii: ${p.name}`, `${p.name} (${POS_LABEL[p.pos].toLowerCase()}, ${p.age} let) přichází do kategorie ${c}. ${e.price ? `Odstupné: ${fmtFull(e.price)}.` : 'Bez odstupného.'} Hraje na mládežnickou smlouvu.`);
    return { ok: `${p.name} posílí akademii (${c}).` };
  }
  g.market.push(e);
  const res = buyPlayer(g, e.id);
  if (res.error) { g.market = g.market.filter((x) => x.id !== e.id); return res; }
  r.status = 'bought';
  return res;
}
function dismissReport(g, rid) {
  const r = g.scouting && g.scouting.reports.find((x) => x.id === rid);
  if (!r) return { error: 'Report nenalezen.' };
  if (r.status === 'new' || r.status === 'seen') r.status = 'dismissed'; else g.scouting.reports = g.scouting.reports.filter((x) => x.id !== rid);
  return {};
}
function ensureV11(g) {
  ensureCareer(g);
  ensureKids(g);
  ensureScouting(g);
}

/* ==========================================================================
   UI – SDÍLENÉ KOMPONENTY
   ========================================================================== */

const GLOBAL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600;700&display=swap');
.fm-root{font-family:'Barlow',ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums;--c1:#10b981;--c2:#0f172a;--acc:#10b981;--acc-ink:#04140d;--acc-rgb:16,185,129;--c1-rgb:16,185,129;--c2-rgb:15,23,42}
.fm-display{font-family:'Barlow Condensed','Barlow',ui-sans-serif,system-ui,sans-serif;letter-spacing:.01em}
.fm-bg{background:radial-gradient(900px 520px at -8% -14%,rgba(var(--c1-rgb),.17),transparent 60%),radial-gradient(760px 460px at 108% -10%,rgba(var(--acc-rgb),.06),transparent 60%),#0b0f17}
.fm-card{background:rgba(15,23,42,.8);border:1px solid rgba(255,255,255,.1);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:inset 0 1px 0 rgba(255,255,255,.05),0 2px 4px -2px rgba(0,0,0,.7),0 14px 28px -16px rgba(0,0,0,.95)}
.fm-card-hero{background:linear-gradient(135deg,rgba(var(--c1-rgb),.32),rgba(var(--c1-rgb),.07) 46%,rgba(15,23,42,0) 75%),rgba(15,23,42,.86);border:1px solid rgba(255,255,255,.1);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 2px 4px -2px rgba(0,0,0,.7),0 14px 28px -16px rgba(0,0,0,.95)}
.fm-app{height:100vh;height:100dvh;overflow:hidden}
.fm-sidebar{width:190px}
.fm-topbar-h{height:52px;min-height:52px}
.fm-mini-xi{aspect-ratio:3/4;width:100%;max-width:240px}
@media (min-width:640px){.fm-mini-xi{width:46%;max-width:none;align-self:center}}
@media (min-width:1024px){.fm-mini-xi{width:auto;height:100%;max-width:60%}}
.fm-ghost{box-shadow:0 18px 40px -10px rgba(0,0,0,.9),0 0 0 1px rgba(255,255,255,.18)}
.fm-sticky-head{background:rgba(15,23,42,.97)}
.fm-btn-primary{background:var(--acc);color:var(--acc-ink);box-shadow:0 8px 22px -10px rgba(var(--acc-rgb),.85)}
.fm-btn-primary:hover:not(:disabled){filter:brightness(1.1)}
.fm-acc{color:var(--acc)}
.fm-acc-bg{background:var(--acc);color:var(--acc-ink)}
.fm-acc-soft{background:rgba(var(--acc-rgb),.16);color:#fff}
.fm-side{background:linear-gradient(180deg,rgba(var(--c1-rgb),.16),rgba(8,12,20,0) 240px),#080c14;border-right:1px solid rgba(255,255,255,.07)}
.fm-nav{color:#94a3b8}
.fm-nav svg{color:#64748b;transition:color .15s}
.fm-nav:hover{background:rgba(255,255,255,.05);color:#f1f5f9}
.fm-nav:hover svg{color:#cbd5e1}
.fm-nav-on,.fm-nav-on:hover{background:rgba(var(--acc-rgb),.15);color:#fff;box-shadow:inset 3px 0 0 var(--acc)}
.fm-nav-on svg,.fm-nav-on:hover svg{color:var(--acc)}
.fm-topbar{position:relative;background:rgba(10,14,22,.94);border-bottom:1px solid rgba(255,255,255,.08);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.fm-topbar::after{content:'';position:absolute;left:0;right:0;bottom:-1px;height:2px;background:linear-gradient(90deg,var(--c1),var(--acc) 35%,rgba(var(--acc-rgb),0) 80%);pointer-events:none}
.fm-continue{background:linear-gradient(180deg,rgba(255,255,255,.18),rgba(255,255,255,0) 55%),var(--acc);color:var(--acc-ink);box-shadow:0 10px 28px -10px rgba(var(--acc-rgb),.95),inset 0 -2px 0 rgba(0,0,0,.18)}
.fm-continue:hover:not(:disabled){filter:brightness(1.08)}
.fm-pitch{background:repeating-linear-gradient(180deg,#14532d 0,#14532d 10%,#166534 10%,#166534 20%)}
.fm-mini-pitch{background:repeating-linear-gradient(180deg,#1b6b34 0,#1b6b34 12.5%,#1f7a3b 12.5%,#1f7a3b 25%)}
.fm-scroll::-webkit-scrollbar{height:6px;width:6px}.fm-scroll::-webkit-scrollbar-thumb{background:#334155;border-radius:9px}.fm-scroll::-webkit-scrollbar-track{background:transparent}
@keyframes fmPulse{0%,100%{opacity:1}50%{opacity:.3}}.fm-live{animation:fmPulse 1.2s ease-in-out infinite}
@keyframes fmGoal{0%{background-color:rgba(52,211,153,.35)}100%{background-color:rgba(52,211,153,.07)}}.fm-goal{animation:fmGoal 1.8s ease-out}
@keyframes fmTick{0%{transform:translateY(-3px);opacity:.4}100%{transform:none;opacity:1}}.fm-tick{animation:fmTick .14s ease-out}
@media (prefers-reduced-motion:reduce){.fm-live,.fm-goal,.fm-tick{animation:none}}
`;

const cardCls = 'fm-card rounded-xl';
const btnPrimary = 'fm-btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-not-allowed disabled:opacity-40';
const btnGhost = 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-700/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 disabled:cursor-not-allowed disabled:opacity-40';
const btnDanger = 'inline-flex items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 py-2.5 font-semibold text-white transition-colors hover:bg-rose-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 disabled:cursor-not-allowed disabled:opacity-40';
const thCls = 'px-2 py-2 text-left text-xs font-semibold text-slate-400';
const tdCls = 'px-2 py-2';

const SHIELD = 'polygon(50% 0, 100% 12%, 100% 60%, 50% 100%, 0 60%, 0 12%)';

const hexLum = (c) => { const [r, g, b] = hexRgb(c); return r * 0.299 + g * 0.587 + b * 0.114; };
const hexSat = (c) => { const v = hexRgb(c); return Math.max(...v) - Math.min(...v); };
const mixHex = (a, b, t) => { const x = hexRgb(a); const y = hexRgb(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
const rgbStr = (c) => hexRgb(c).join(',');

function clubTheme(club) {
  if (!club) return {};
  const c1 = club.color || '#10b981';
  let c2 = club.color2 || '#f8fafc';
  if (colorDist(c1, c2) < 40) c2 = hexLum(c1) > 128 ? '#0f172a' : '#f8fafc';
  let acc = c1;
  if (hexLum(c1) < 70) acc = hexSat(c2) > 80 && hexLum(c2) > 70 && hexLum(c2) < 225 ? c2 : mixHex(c1, '#ffffff', 0.42);
  else if (hexLum(c1) > 215 || (hexSat(c1) < 30 && hexLum(c1) > 170)) acc = hexSat(c2) > 60 && hexLum(c2) > 55 ? c2 : '#38bdf8';
  const tint = hexLum(c1) > 205 ? c2 : c1;
  return { '--c1': c1, '--c2': c2, '--acc': acc, '--acc-ink': hexLum(acc) > 150 ? '#0b1220' : '#ffffff', '--acc-rgb': rgbStr(acc), '--c1-rgb': rgbStr(tint), '--c2-rgb': rgbStr(c2) };
}

const CREST_SHAPES = {
  shield: 'M8 6 H92 V52 C92 80 70 98 50 108 C30 98 8 80 8 52 Z',
  modern: 'M10 6 H90 V68 L50 106 L10 68 Z',
  crest: 'M50 4 C66 4 80 8 92 14 V58 C92 84 72 100 50 108 C28 100 8 84 8 58 V14 C20 8 34 4 50 4 Z',
  round: 'M50 10 A46 46 0 1 1 49.9 10 Z',
  pointed: 'M8 10 L28 4 L50 10 L72 4 L92 10 V60 C92 84 72 100 50 108 C28 100 8 84 8 60 Z',
};
const CREST_PATTERNS = ['stripes', 'sash', 'halves', 'border', 'band', 'chevron', 'quarters', 'plain'];

const CREST_EMBLEMS = ['star', 'ball', 'stars', 'none'];
function crestDesign(club) {
  const h = strHash(`crest:${club.id}`) >>> 0;
  const shapes = Object.keys(CREST_SHAPES);
  const ov = club.crest || {};
  const shape = CREST_SHAPES[ov.shape] ? ov.shape : shapes[h % shapes.length];
  const pattern = CREST_PATTERNS.includes(ov.pattern) ? ov.pattern : CREST_PATTERNS[Math.floor(h / 7) % CREST_PATTERNS.length];
  const emblem = CREST_EMBLEMS.includes(ov.emblem) ? ov.emblem : ['star', 'ball', 'none', 'stars', 'none'][Math.floor(h / 61) % 5];
  let c1 = club.color || '#334155';
  let c2 = club.color2 || '#f8fafc';
  if (colorDist(c1, c2) < 40) c2 = hexLum(c1) > 128 ? '#0f172a' : '#f8fafc';
  if (hexLum(c1) > 215 && hexLum(c2) < 200) { const t = c1; c1 = c2; c2 = t; }
  return { shape, pattern, emblem, c1, c2 };
}

/* Erb jako samostatný SVG řetězec – pro vykreslení do canvasu (obrazovka na stadionu) */
function crestSvgString(club) {
  const d = crestDesign(club);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const txt = esc((club.short || '?').slice(0, 4));
  const n = (club.short || '?').slice(0, 4).length;
  const ink = hexLum(d.c1) > 150 ? '#0b1220' : '#ffffff';
  const halo = ink === '#ffffff' ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.7)';
  const round = d.shape === 'round';
  const pat = {
    stripes: [1, 3, 5].map((k) => `<rect x="${k * 14.3}" y="0" width="14.3" height="112" fill="${d.c2}"/>`).join(''),
    sash: `<path d="M-8 30 L22 -2 L112 86 L82 118 Z" fill="${d.c2}"/>`,
    halves: `<rect x="50" y="0" width="50" height="112" fill="${d.c2}"/>`,
    border: '',
    band: `<rect x="0" y="40" width="100" height="24" fill="${d.c2}"/>`,
    chevron: `<path d="M0 34 L50 66 L100 34 L100 54 L50 86 L0 54 Z" fill="${d.c2}"/>`,
    quarters: `<g fill="${d.c2}"><rect x="50" y="0" width="50" height="56"/><rect x="0" y="56" width="50" height="56"/></g>`,
    plain: `<path d="M0 84 L100 84 L100 112 L0 112 Z" fill="${d.c2}" opacity=".9"/>`,
  }[d.pattern];
  const sh = CREST_SHAPES[d.shape];
  const emb = d.emblem === 'star' ? `<path d="M50 17 L53.5 26 L63 26 L55.5 31.5 L58.5 40.5 L50 35 L41.5 40.5 L44.5 31.5 L37 26 L46.5 26 Z" fill="${ink}" stroke="${halo}" stroke-width="1.5"/>`
    : d.emblem === 'stars' ? [36, 50, 64].map((x) => `<circle cx="${x}" cy="27" r="3.6" fill="${ink}" stroke="${halo}" stroke-width="1.2"/>`).join('')
      : d.emblem === 'ball' ? '<circle cx="50" cy="28" r="9" fill="#fff" stroke="#0b1220" stroke-width="2"/><path d="M50 22.5 L54.5 26 L52.8 31.2 L47.2 31.2 L45.5 26 Z" fill="#0b1220"/>' : '';
  const ty = round ? 66 : d.emblem === 'none' ? 64 : 72;
  const fs = n > 3 ? 22 : n === 3 ? 27 : 32;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 112" width="200" height="224"><defs><clipPath id="c"><path d="${sh}"/></clipPath></defs><g clip-path="url(#c)"><rect width="100" height="112" fill="${d.c1}"/>${pat}${round ? `<circle cx="50" cy="56" r="33" fill="${d.c1}" stroke="${d.c2}" stroke-width="5"/>` : ''}</g><path d="${sh}" fill="none" stroke="${d.pattern === 'border' ? d.c2 : 'rgba(255,255,255,.28)'}" stroke-width="${d.pattern === 'border' ? 9 : 2}" clip-path="url(#c)"/><path d="${sh}" fill="none" stroke="#0b1220" stroke-width="3.5" stroke-linejoin="round"/>${emb}<text x="50" y="${ty}" text-anchor="middle" font-family="Arial Narrow, Arial, sans-serif" font-weight="700" font-size="${fs}" fill="${ink}" stroke="${halo}" stroke-width="3" paint-order="stroke">${txt}</text></svg>`;
}
const CREST_IMG = new Map();
function crestImage(club) {
  if (!club || typeof Image === 'undefined' || typeof document === 'undefined') return null;
  const key = `${club.id}|${club.logo ? `${club.logo.length}:${club.logo.slice(-32)}` : ''}|${club.color}|${club.color2}|${club.short}|${JSON.stringify(club.crest || {})}`;
  let e = CREST_IMG.get(key);
  if (!e) {
    const img = new Image();
    e = { img, ok: false };
    img.onload = () => {
      try {
        const t = document.createElement('canvas'); t.width = 4; t.height = 4;
        const cx = t.getContext('2d'); cx.drawImage(img, 0, 0, 4, 4); cx.getImageData(0, 0, 1, 1);
        e.ok = true;
      } catch (err) { e.ok = false; }
    };
    img.src = club.logo && club.logo.startsWith('data:image/') ? club.logo : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(crestSvgString(club))}`;
    CREST_IMG.set(key, e);
    if (CREST_IMG.size > 48) CREST_IMG.delete(CREST_IMG.keys().next().value);
  }
  return e;
}

function ClubBadge({ club, size = 'md' }) {
  const w = { sm: 26, md: 40, lg: 60, xl: 84, xxl: 120 }[size] || size;
  const [bad, setBad] = useState(null);
  if (club.logo && bad !== club.logo) {
    return <img src={club.logo} alt="" aria-hidden="true" width={w} height={Math.round(w * 1.12)} className="shrink-0" style={{ width: w, height: Math.round(w * 1.12), objectFit: 'contain', filter: w >= 40 ? 'drop-shadow(0 2px 3px rgba(0,0,0,.45))' : undefined }} onError={() => setBad(club.logo)} />;
  }
  const d = crestDesign(club);
  const cid = `cr-${d.shape}`;
  const txt = (club.short || '?').slice(0, 4);
  const ink = hexLum(d.c1) > 150 ? '#0b1220' : '#ffffff';
  const halo = ink === '#ffffff' ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.7)';
  const round = d.shape === 'round';
  const pat = {
    stripes: [0, 1, 2, 3, 4, 5, 6].map((k) => (k % 2 ? <rect key={k} x={k * 14.3} y="0" width="14.3" height="112" fill={d.c2} /> : null)),
    sash: <path d="M-8 30 L22 -2 L112 86 L82 118 Z" fill={d.c2} />,
    halves: <rect x="50" y="0" width="50" height="112" fill={d.c2} />,
    border: null,
    band: <rect x="0" y="40" width="100" height="24" fill={d.c2} />,
    chevron: <path d="M0 34 L50 66 L100 34 L100 54 L50 86 L0 54 Z" fill={d.c2} />,
    quarters: <g fill={d.c2}><rect x="50" y="0" width="50" height="56" /><rect x="0" y="56" width="50" height="56" /></g>,
    plain: <path d="M0 84 L100 84 L100 112 L0 112 Z" fill={d.c2} opacity=".9" />,
  }[d.pattern];
  return (
    <svg viewBox="0 0 100 112" width={w} height={Math.round(w * 1.12)} className="shrink-0" aria-hidden="true" style={{ filter: w >= 40 ? 'drop-shadow(0 2px 3px rgba(0,0,0,.45))' : undefined }}>
      <defs>
        <clipPath id={cid}><path d={CREST_SHAPES[d.shape]} /></clipPath>
        <linearGradient id="cr-gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".32" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <g clipPath={`url(#${cid})`}>
        <rect width="100" height="112" fill={d.c1} />
        {pat}
        {round && <circle cx="50" cy="56" r="33" fill={d.c1} stroke={d.c2} strokeWidth="5" />}
        <rect width="100" height="112" fill="url(#cr-gloss)" />
      </g>
      <path d={CREST_SHAPES[d.shape]} fill="none" stroke={d.pattern === 'border' ? d.c2 : 'rgba(255,255,255,.28)'} strokeWidth={d.pattern === 'border' ? 9 : 2} clipPath={`url(#${cid})`} />
      <path d={CREST_SHAPES[d.shape]} fill="none" stroke="#0b1220" strokeWidth="3.5" strokeLinejoin="round" />
      {d.emblem === 'star' && <path d="M50 17 L53.5 26 L63 26 L55.5 31.5 L58.5 40.5 L50 35 L41.5 40.5 L44.5 31.5 L37 26 L46.5 26 Z" fill={ink} stroke={halo} strokeWidth="1.5" />}
      {d.emblem === 'stars' && [36, 50, 64].map((x) => <circle key={x} cx={x} cy="27" r="3.6" fill={ink} stroke={halo} strokeWidth="1.2" />)}
      {d.emblem === 'ball' && <g><circle cx="50" cy="28" r="9" fill="#fff" stroke="#0b1220" strokeWidth="2" /><path d="M50 22.5 L54.5 26 L52.8 31.2 L47.2 31.2 L45.5 26 Z" fill="#0b1220" /></g>}
      <text x="50" y={round ? 66 : d.emblem === 'none' ? 64 : 72} textAnchor="middle" fontFamily="'Barlow Condensed', Arial, sans-serif" fontWeight="700" fontSize={txt.length > 3 ? 22 : txt.length === 3 ? 27 : 32} fill={ink} stroke={halo} strokeWidth="3" paintOrder="stroke" letterSpacing=".5">{txt}</text>
    </svg>
  );
}

const AV_SKIN = ['#f6d6bd', '#eec4a2', '#e2ad86', '#cf9467', '#ad7349', '#865633', '#5e3b24'];
const AV_HAIR = ['#17120e', '#2b1d14', '#4a2f1b', '#6b4423', '#9a6a2f', '#d1a55a', '#8b8f96', '#7c2d12'];
const DARK_NATS = new Set(['NGA', 'GHA', 'SEN', 'CIV', 'CMR', 'MLI', 'GAM', 'GUI', 'BFA', 'COD', 'ANG', 'CPV', 'TOG', 'BEN', 'ZAM', 'ZIM', 'KEN', 'HAI', 'JAM', 'SLE', 'GNB', 'GAB', 'CGO', 'NIG', 'MAD', 'TAN', 'UGA', 'RSA', 'SUD', 'ETH', 'CTA', 'LBR', 'EQG', 'MTN', 'BDI', 'RWA']);
const MIXED_NATS = new Set(['BRA', 'COL', 'VEN', 'ECU', 'URU', 'PAR', 'PER', 'MEX', 'CUW', 'SUR', 'MAR', 'ALG', 'TUN', 'EGY', 'TUR', 'FRA', 'POR', 'NED', 'BEL', 'ENG', 'USA', 'CAN', 'DOM', 'CRC', 'PAN', 'HON']);
const HAIR_PATHS = [
  'M19.5 25 C19 12 45 12 44.5 25 C42 18 22 18 19.5 25 Z',
  'M19.5 25 C19 12 45 12 44.5 25 C42 18 22 18 19.5 25 Z',
  'M19 27 C17.5 11 46.5 10.5 45 25 C41.5 17 31 15.5 26 19 C23.5 21 21 23 19 27 Z',
  null,
  'M19 25 C18 11 46 11 45 25 L46.5 39 C44 35 43.5 30 42.5 25 C39.5 18 24.5 18 21.5 25 C20.5 30 20 35 17.5 39 Z',
  'M28.5 9.5 C30 7 34 7 35.5 9.5 L35.5 21 L28.5 21 Z',
  null,
  'M19 25 C19 11 45 11 45 25 L41.5 20.5 L38.5 24 L35.5 19.5 L32 23.5 L29 19.5 L26 23.5 L22.5 20.5 Z',
];

const AV_SKIN_ALL = [...AV_SKIN, '#ecc79f'];
const AV_HAIR_ALL = [...AV_HAIR, '#e6c88a', '#e5e7eb', '#b4532a', '#1d4ed8', '#be185d'];
function avatarLook(p) {
  const ex = lookExtra(p);
  const h = strHash(p.avk || (ex && ex.avk) || `av:${p.id || ''}:${p.name}`) >>> 0;
  const pickN = (k, n) => Math.floor(h / k) % n;
  const dark = DARK_NATS.has(p.nat);
  const mixed = MIXED_NATS.has(p.nat);
  const skin = dark ? AV_SKIN[4 + pickN(7, 3)] : mixed ? AV_SKIN[pickN(7, 6)] : AV_SKIN[pickN(7, 4)];
  const style = AV_STYLE_LEGACY[pickN(11, 8)];
  const hair = dark ? AV_HAIR[pickN(13, 2)] : (p.age || 25) >= 33 && pickN(17, 3) === 0 ? AV_HAIR[6] : AV_HAIR[pickN(13, 7)];
  const beard = (p.age || 25) >= 20 ? ['full', 'stubble', 'none', 'none', 'stubble', 'none'][pickN(19, 6)] : 'none';
  const def = { skin, hair, style, beard, beardC: hair };
  const L = p.look || (ex && ex.look);
  return L ? { ...def, ...L, beardC: L.beardC || L.hair || hair } : def;
}

function PlayerAvatar({ p, club, size = 40, gk, look }) {
  const [bad, setBad] = useState(null);
  const ex = lookExtra(p);
  const photo = look ? null : p.photo || (ex && ex.photo);
  const kitC = gk || (club ? club.color : '#475569');
  const trim = club ? (colorDist(club.color, club.color2) < 40 ? '#f8fafc' : club.color2) : '#94a3b8';
  const bg = club ? mixHex(club.color, '#0b1220', 0.62) : '#1e293b';
  if (photo && bad !== photo) {
    return <img src={photo} alt={`Fotka hráče ${p.name}`} width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size, background: bg, boxShadow: '0 0 0 1.5px rgba(255,255,255,.14)' }} onError={() => setBad(photo)} />;
  }
  const L = look ? { ...avatarLook(p), ...look } : avatarLook(p);
  const skin = L.skin;
  const hair = L.hair;
  const st = L.style;
  const legacy = { short: 0, buzz: 1, quiff: 2, long: 4, mohawk: 5, spiky: 7, bun: 0 }[st];
  const shade = mixHex(skin, '#000000', 0.18);
  const cid = 'av-clip';
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className="shrink-0 rounded-full" role="img" aria-label={`Portrét hráče ${p.name}`} style={{ boxShadow: '0 0 0 1.5px rgba(255,255,255,.14)' }}>
      <defs><clipPath id={cid}><circle cx="32" cy="32" r="32" /></clipPath></defs>
      <g clipPath={`url(#${cid})`}>
        <rect width="64" height="64" fill={bg} />
        <circle cx="32" cy="18" r="26" fill="#fff" opacity=".05" />
        <path d="M4 66 C6 51 17 45.5 32 45.5 C47 45.5 58 51 60 66 Z" fill={kitC} />
        <path d="M4 66 C6 51 17 45.5 32 45.5 L32 66 Z" fill="#000" opacity=".12" />
        <rect x="27" y="35.5" width="10" height="12" rx="3.5" fill={shade} />
        <path d="M24.5 45.8 L32 53.5 L39.5 45.8" fill="none" stroke={trim} strokeWidth="2.6" strokeLinejoin="round" />
        <ellipse cx="20.2" cy="28.5" rx="2.4" ry="3.6" fill={shade} />
        <ellipse cx="43.8" cy="28.5" rx="2.4" ry="3.6" fill={shade} />
        <ellipse cx="32" cy="27" rx="12.2" ry="14.2" fill={skin} />
        {st === 'afro' ? (
          <g fill={hair}>{[[22, 17, 6.2], [28, 12.5, 6.5], [36, 12.5, 6.5], [42, 17, 6.2], [19.8, 23, 4.6], [44.2, 23, 4.6], [32, 11, 6]].map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}</g>
        ) : legacy !== undefined && HAIR_PATHS[legacy] ? (
          <path d={HAIR_PATHS[legacy]} fill={hair} opacity={st === 'buzz' ? 0.6 : 1} />
        ) : null}
        {st === 'mohawk' && <path d="M19.5 25 C19 13 45 13 44.5 25 C42 18 22 18 19.5 25 Z" fill={hair} opacity=".35" />}
        {st === 'bun' && <circle cx="32" cy="9.6" r="5.4" fill={hair} />}
        <rect x="24" y="22.6" width="6.2" height="1.7" rx=".85" fill={hair} opacity=".9" />
        <rect x="33.8" y="22.6" width="6.2" height="1.7" rx=".85" fill={hair} opacity=".9" />
        <circle cx="27.2" cy="27.4" r="1.45" fill="#111827" />
        <circle cx="36.8" cy="27.4" r="1.45" fill="#111827" />
        <path d="M32 28.5 L30.4 32.8 L33.2 32.8" fill="none" stroke={shade} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
        {L.beard && L.beard !== 'none' && <path d="M20.5 30 C21 38 26 41.5 32 41.5 C38 41.5 43 38 43.5 30 C42 35 39 37.5 32 37.6 C25 37.5 22 35 20.5 30 Z" fill={L.beardC || hair} opacity={L.beard === 'full' ? 0.92 : 0.32} />}
        <path d="M28.6 35.6 Q32 37.6 35.4 35.6" fill="none" stroke="#7f1d1d" strokeWidth="1.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function PosBadge({ pos }) {
  return <span className={`inline-flex w-11 shrink-0 justify-center rounded-md border px-1 py-0.5 text-xs font-bold shadow-sm ${POS_STYLE[pos]}`}>{pos}</span>;
}

/* Pozice v tabulkách: řada + přirozená pozice a případný cíl přeučování */
function PosKeyCell({ p }) {
  const nk = natKey(p);
  return (
    <div className="flex flex-col items-start gap-0.5">
      <PosBadge pos={p.pos} />
      <span className="whitespace-nowrap text-[10px] font-bold leading-none text-slate-400" title={`Přirozená pozice: ${PK_LABEL[nk]}${p.rt ? ` · přeučuje se na: ${PK_LABEL[p.rt.to].toLowerCase()}` : ''}`}>{nk}{p.rt ? <span className="text-violet-300"> → {p.rt.to}</span> : null}</span>
    </div>
  );
}
function PosLegend({ className = '' }) {
  return (
    <span className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-400 ${className}`} aria-label="Znalost pozice">
      {PK_LVLS.map((L) => <span key={L.label} className="flex items-center gap-1"><span className="h-1.5 w-3 rounded-full" style={{ background: L.c }} />{L.label.toLowerCase()}</span>)}
    </span>
  );
}
/* Mapa znalosti všech pozic na malém hřišti */
function PosKnowMap({ p, target, onPick, height = 170 }) {
  const km = knowMap(p); const nk = natKey(p);
  const compact = height < 165;
  return (
    <div className="fm-pitch relative w-full shrink-0 overflow-hidden rounded-lg ring-1 ring-emerald-950" style={{ height }} role="group" aria-label={`Znalost pozic – ${p.name}`}>
      <div className="pointer-events-none absolute inset-1.5 rounded-sm border border-white/20" />
      <div className="pointer-events-none absolute left-1.5 right-1.5 top-1/2 border-t border-white/20" />
      <div className="pointer-events-none absolute bottom-1.5 left-1/2 h-[14%] w-[44%] -translate-x-1/2 border border-b-0 border-white/20" />
      {PK_KEYS.map((key) => {
        const k = km[key]; const L = pkLvl(k); const [x, y] = PK_XY[key];
        const on = target === key; const nat = key === nk;
        const cls = `absolute -translate-x-1/2 -translate-y-1/2 rounded-md px-1 text-center text-[10px] font-extrabold leading-[1.05] shadow ${on ? 'ring-2 ring-violet-300 ring-offset-1 ring-offset-slate-900' : nat ? 'ring-2 ring-white/85' : ''}`;
        const inner = compact ? <>{key} <span className="text-[9px] font-bold opacity-80">{nat ? '✓' : Math.round(k)}</span></> : <>{key}<span className="block text-[9px] font-bold opacity-80">{nat ? 'přir.' : `${Math.round(k)}`}</span></>;
        const style = { left: `${x}%`, top: `${y}%`, background: L.c, color: '#0f172a', minWidth: 30, paddingTop: 1, paddingBottom: 1, whiteSpace: 'nowrap' };
        const title = `${PK_LABEL[key]} – ${nat ? 'přirozená pozice' : `${L.label.toLowerCase()} znalost (${Math.round(k)} %)`}${on ? ' · cíl přeučování' : ''}`;
        return onPick
          ? <button key={key} type="button" aria-pressed={on} aria-label={title} title={title} onClick={() => onPick(key)} className={`${cls} hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white`} style={style}>{inner}</button>
          : <span key={key} title={title} className={cls} style={style}>{inner}</span>;
      })}
    </div>
  );
}
/* Cílová pozice a průběh učení (detail hráče, editor) */
function RetrainBox({ game, act, p, youth, onMore }) {
  const nk = natKey(p);
  const key = p.rt ? p.rt.to : '';
  const k = key ? knowOf(p, key) : 0; const L = key ? pkLvl(k) : null; const nx = key ? pkNext(k) : null;
  const eta = key ? rtEta(game, p, youth) : null;
  const opts = PK_KEYS.filter((x) => x !== 'BR' && x !== nk);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <span className="shrink-0 text-xs text-slate-400">Přeučit na</span>
        <select aria-label={`Cílová pozice přeučování – ${p.name}`} disabled={p.pos === 'BR'} value={key} onChange={(e) => { const v = e.target.value; act((g) => setRetrain(g, p.id, v)); }} className="min-w-0 flex-1 rounded-md border border-white/15 bg-slate-950 px-1.5 py-1 text-xs text-white disabled:opacity-50">
          <option value="">{p.pos === 'BR' ? 'Brankáře nelze přeučit' : 'Bez přeučování'}</option>
          {opts.map((x) => { const kk = knowOf(p, x); return <option key={x} value={x} disabled={kk >= 99.5}>{x} – {PK_LABEL[x]} ({pkLvl(kk).label.toLowerCase()})</option>; })}
        </select>
        {onMore && <button type="button" onClick={onMore} title="Podrobnosti přeučování" aria-label="Podrobnosti přeučování" className="shrink-0 rounded-md bg-violet-500/15 p-1 text-violet-200 ring-1 ring-violet-400/30 hover:bg-violet-500/25"><Repeat className="h-3.5 w-3.5" /></button>}
      </div>
      {key ? (
        <>
          <div className="flex items-center justify-between gap-2 text-xs"><span className="text-slate-300"><b style={{ color: L.c }}>{L.label}</b> ({Math.round(k)} %){nx ? <span className="text-slate-500"> → {nx.label.toLowerCase()}</span> : null}</span><b className="whitespace-nowrap tabular-nums text-violet-200">{eta ? `≈ ${eta.label}` : ''}</b></div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Průběh k další úrovni" aria-valuenow={rtPct(k)} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-violet-400" style={{ width: `${rtPct(k)}%` }} /></div>
          <div className="text-[11px] text-slate-500">{rtWeeksLabel(p.rt.wk || 0)} tréninku · {p.rt.min || 0} min na nové pozici v zápasech</div>
        </>
      ) : <p className="text-[11px] text-slate-500">{p.pos === 'BR' ? 'Brankáři se na jiné pozice nepřeučují.' : 'Vyber pozici na mapě nebo v seznamu. Učení běží v týdenním tréninku, minuty na nové pozici v zápasech ho zrychlí.'}</p>}
    </div>
  );
}
/* Rychlé okno přeučování – z detailu hráče, Tréninku, taktiky i pauzy v zápase */
function RetrainDialog({ game, act, pid, preset, onClose }) {
  const loc = findUserPlayer(game, pid);
  const p = loc ? loc.p : null;
  const [pick, setPick] = useState(preset || (p && p.rt ? p.rt.to : '') || '');
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); } };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, []);
  if (!p) return null;
  const youth = !!YAGE[loc.where];
  const nk = natKey(p);
  const k = pick ? knowOf(p, pick) : null;
  const L = pick ? pkLvl(k) : null;
  const f = pick ? knowFactor(p, pick) : null;
  const active = p.rt ? p.rt.to : null;
  const can = !!pick && pick !== 'BR' && p.pos !== 'BR' && k < 99.5;
  const plan = can ? rtPlan(game, p, pick, youth) : [];
  const fx = rtFactors(game, p, youth);
  const mult = fx.reduce((s, x) => s * x[2], 1);
  const where = loc.where === 'A' ? 'A-tým' : loc.where === 'B' ? 'B-tým' : `akademie ${loc.where}`;
  const start = () => { const ok = act((g) => setRetrain(g, p.id, pick)); if (ok) onClose(); };
  const stop = () => { act((g) => setRetrain(g, p.id, '')); };
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-2 text-left text-sm font-normal normal-case tracking-normal text-slate-200 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Přeučování pozice – ${p.name}`} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/10 shadow-2xl" style={{ background: 'rgba(11,15,23,.98)' }}>
        <header className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-500/15 text-violet-300"><Repeat className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1 leading-tight">
            <h2 className="fm-display truncate text-lg font-bold text-white">Přeučování pozice – {p.name}</h2>
            <div className="truncate text-xs text-slate-400">{where} · přirozená pozice <b className="text-slate-200">{nk} ({PK_LABEL[nk].toLowerCase()})</b> · všestrannost <b className="text-slate-200">{attr50(vsOf(p))}/50</b> · {p.age} let</div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Zavřít okno přeučování"><X className="h-5 w-5" /></button>
        </header>
        <div className="fm-scroll grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="min-w-0">
            <PosKnowMap p={p} target={pick || null} onPick={(x) => setPick(x)} height={268} />
            <PosLegend className="mt-1.5" />
            <p className="mt-1 text-[11px] text-slate-500">Klikni na pozici na hřišti. Číslo udává znalost v %, bílý rámeček je přirozená pozice, fialový cíl přeučování.</p>
          </div>
          <div className="min-w-0 space-y-2.5">
            {pick ? (
              <div className="rounded-xl border border-white/10 bg-black/25 p-2.5">
                <div className="flex items-center justify-between gap-2"><b className="text-white">{pick} – {PK_LABEL[pick]}</b><span className="rounded-md px-1.5 py-0.5 text-xs font-bold text-slate-950" style={{ background: L.c }}>{L.label}</span></div>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 text-xs">
                  <div className="rounded-lg bg-black/30 px-2 py-1"><div className="text-slate-500">Znalost</div><b className="tabular-nums text-white">{Math.round(k)} %</b></div>
                  <div className="rounded-lg bg-black/30 px-2 py-1"><div className="text-slate-500">Výkon na pozici</div><b className="tabular-nums" style={{ color: L.c }}>{Math.round(f * 100)} %</b></div>
                </div>
                {pick === nk && <p className="mt-1.5 text-xs text-emerald-300">Přirozená pozice hráče.</p>}
                {pick !== nk && k >= 99.5 && <p className="mt-1.5 text-xs text-emerald-300">Tuto pozici už hráč ovládá přirozeně.</p>}
                {(pick === 'BR' || p.pos === 'BR') && pick !== nk && <p className="mt-1.5 text-xs text-amber-300">Brankáře nelze přeučit do pole a hráče z pole do branky.</p>}
                {can && (
                  <div className="mt-2">
                    <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">Odhad při běžném tréninku</div>
                    <div className="space-y-1">
                      {plan.map(({ L: Lv, w }) => (
                        <div key={Lv.label} className="flex items-center justify-between text-xs"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: Lv.c }} />{Lv.label}</span><b className="tabular-nums text-slate-200">≈ {rtWeeksLabel(w)}</b></div>
                      ))}
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500">Každý celý zápas na této pozici urychlí učení: soutěžní zápas zhruba o ¾ týdne tréninku, B-tým a mládež o ⅔, přípravný zápas o ½.</p>
                  </div>
                )}
              </div>
            ) : <p className="rounded-xl border border-white/10 bg-black/25 p-3 text-xs text-slate-400">Vyber na hřišti pozici, na kterou chceš hráče přeučit.</p>}
            <div className="rounded-xl border border-white/10 bg-black/25 p-2.5">
              <div className="mb-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-slate-400"><span>Tempo učení</span><span className={`normal-case tracking-normal ${mult >= 1 ? 'text-emerald-300' : 'text-amber-300'}`}>×{mult.toFixed(2)}</span></div>
              <div className="grid grid-cols-1 gap-x-3 gap-y-0.5 text-xs sm:grid-cols-2">
                {fx.map(([lab, val, x]) => <div key={lab} className="flex items-center justify-between gap-2"><span className="truncate text-slate-400">{lab} <span className="text-slate-500">({val})</span></span><b className={`tabular-nums ${x > 1.001 ? 'text-emerald-300' : x < 0.999 ? 'text-amber-300' : 'text-slate-300'}`}>×{x.toFixed(2)}</b></div>)}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">Velmi těžký týmový trénink a únava učení zpomalují, zaměření na taktickou souhru ho zrychluje.</p>
            </div>
            {active && (
              <div className="rounded-xl border border-violet-400/30 bg-violet-500/10 p-2.5 text-xs text-violet-100">
                Právě se přeučuje na <b>{active} ({PK_LABEL[active].toLowerCase()})</b> – {pkLvl(knowOf(p, active)).label.toLowerCase()} ({Math.round(knowOf(p, active))} %), {rtWeeksLabel(p.rt.wk || 0)} tréninku, {p.rt.min || 0} min v zápasech.
              </div>
            )}
          </div>
        </div>
        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-white/10 px-4 py-2.5">
          {active && <button type="button" onClick={stop} className="mr-auto rounded-lg bg-white/5 px-3 py-1.5 text-sm font-semibold text-slate-200 ring-1 ring-white/10 hover:bg-white/10">Ukončit přeučování</button>}
          <button type="button" onClick={onClose} className="rounded-lg bg-white/5 px-3 py-1.5 text-sm font-semibold text-slate-200 ring-1 ring-white/10 hover:bg-white/10">Zavřít</button>
          <button type="button" disabled={!can || pick === active} onClick={start} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-500 px-3 py-1.5 text-sm font-bold text-white hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-40"><Repeat className="h-4 w-4" />{active && pick !== active ? `Změnit cíl na ${pick || '…'}` : pick === active && active ? 'Už se přeučuje' : `Přeučit na ${pick || '…'}`}</button>
        </footer>
      </div>
    </div>
  );
}

function Bar({ value, cls = 'bg-emerald-400', track = 'bg-slate-800', h = 'h-1.5' }) {
  return (
    <div className={`${h} w-full overflow-hidden rounded-full ${track}`}>
      <div className={`h-full rounded-full ${cls} transition-all duration-500`} style={{ width: `${clamp(value, 0, 100)}%` }} />
    </div>
  );
}

function FitnessCell({ value }) {
  return (
    <div className="flex items-center gap-2" style={{ minWidth: 92 }}>
      <div className="flex-1"><Bar value={value} cls={fitTone(value)} /></div>
      <span className="w-9 text-right text-xs tabular-nums text-slate-300">{Math.round(value)}%</span>
    </div>
  );
}

function FormChips({ form }) {
  const cls = { V: 'bg-emerald-500 text-slate-950', R: 'bg-slate-500 text-white', P: 'bg-rose-500 text-white' };
  if (!form.length) return <span className="text-xs text-slate-500">–</span>;
  return (
    <div className="flex gap-1">
      {form.map((f, i) => <span key={i} className={`grid h-5 w-5 place-items-center rounded text-xs font-bold ${cls[f]}`}>{f}</span>)}
    </div>
  );
}

function SectionTitle({ icon: Icon, children, right }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="fm-display flex items-center gap-2 text-lg font-bold text-slate-100">
        {Icon && <Icon className="fm-acc h-5 w-5" />}
        {children}
      </h2>
      {right}
    </div>
  );
}

function Segmented({ options, value, onChange, disabled }) {
  return (
    <div className={`${options.length >= 4 ? 'grid grid-cols-2 sm:flex sm:flex-wrap' : 'flex flex-wrap'} gap-1 rounded-xl border border-slate-800 bg-slate-950/60 p-1`}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          disabled={disabled}
          onClick={() => onChange(o.value)}
          className={`flex-1 whitespace-nowrap rounded-lg px-2 py-2 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:px-3 sm:text-sm ${value === o.value ? 'fm-acc-bg' : 'text-slate-300 hover:bg-white/5'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Modal({ title, children, onClose, actions, wide }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && onClose) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className={`w-full ${wide ? 'max-w-2xl' : 'max-w-md'} rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl`}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className="fm-display text-xl font-bold text-white">{title}</h3>
          {onClose && <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white" aria-label="Zavřít"><X className="h-5 w-5" /></button>}
        </div>
        <div className="text-sm leading-relaxed text-slate-300">{children}</div>
        {actions && <div className="mt-5 flex flex-wrap justify-end gap-2">{actions}</div>}
      </div>
    </div>
  );
}

function Toast({ toast }) {
  const tone = toast.kind === 'error' ? 'border-rose-500/50 bg-rose-950/90 text-rose-100' : toast.kind === 'ok' ? 'border-emerald-500/50 bg-emerald-950/90 text-emerald-100' : 'border-slate-600 bg-slate-900/95 text-slate-100';
  const Icon = toast.kind === 'error' ? AlertTriangle : toast.kind === 'ok' ? Check : Info;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      <div className={`pointer-events-auto flex max-w-lg items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium shadow-2xl ${tone}`} role="status">
        <Icon className="h-4 w-4 shrink-0" />
        <span>{toast.text}</span>
      </div>
    </div>
  );
}

function StatTile({ label, value, sub, icon: Icon, tone = 'text-white' }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3">
      <div className="flex items-center gap-1.5 text-xs text-slate-400">{Icon && <Icon className="h-3.5 w-3.5" />}{label}</div>
      <div className={`fm-display mt-1 text-2xl font-bold tabular-nums ${tone}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-500">{sub}</div>}
    </div>
  );
}

/* ==========================================================================
   ÚVODNÍ OBRAZOVKA – VÝBĚR KLUBU
   ========================================================================== */

function previewExpect(lgId, clubId) {
  const L = LEAGUE_BY_ID[lgId];
  const ids = INITIAL_LEAGUES[lgId];
  const n = ids.length;
  const rank = [...ids].sort((a, b) => CLUB_BY_ID[b].base - CLUB_BY_ID[a].base).indexOf(clubId) + 1;
  if (L.tier === 1) return rank <= 2 ? 'titul' : rank <= 4 ? (accessOf(L.country) === 'X' ? 'spice' : 'pohary') : rank <= 8 ? 'horni' : rank <= 11 ? 'stred' : 'zachrana';
  const up = Math.max(1, L.up || 1);
  return rank <= up ? 'postup' : rank <= Math.ceil(n * 0.35) ? 'horni' : rank <= Math.ceil(n * 0.65) ? 'stred' : 'zachrana';
}

const squadKind = (id) => (EURO_SQUADS[id] || REAL_SQUADS[id] ? 'skutečný' : WORLD_STARS[id] ? 'hvězdy' : 'generovaný');
const leaguesOf = (cc) => LEAGUE_DEFS.filter((l) => l.country === cc);
function tierName(cc, t) {
  if (cc === 'CZE') return TIER_LABEL[t];
  const L = LEAGUE_DEFS.find((l) => l.country === cc && l.tier === t);
  return L ? `${t}. · ${L.short}` : `${t}. liga`;
}
function clubPlace(c) {
  if (!c.world) return `${REGION_NAMES[c.region] || ''}${c.stadium.startsWith('hřiště') ? '' : ` · ${c.stadium}`}`;
  return `${countryName(c.country)}${c.genStadium ? '' : ` · ${c.stadium}`}`;
}
function StartScreen({ onStart }) {
  const [name, setName] = useState('');
  const [nat, setNat] = useState('CZE');
  const [spec, setSpec] = useState('taktik');
  const [cc, setCc] = useState('CZE');
  const [tier, setTier] = useState(1);
  const [lg, setLg] = useState('L1');
  const [sel, setSel] = useState(null);
  const club = sel ? CLUB_BY_ID[sel] : null;
  const tiers = [...new Set(leaguesOf(cc).map((l) => l.tier))].sort((a, b) => a - b);
  const tierLeagues = leaguesOf(cc).filter((l) => l.tier === tier);
  const ids = [...INITIAL_LEAGUES[lg]].sort((a, b) => CLUB_BY_ID[b].base - CLUB_BY_ID[a].base);
  const chooseCountry = (x) => { setCc(x); setTier(1); setLg(topLeagueOf(x)); setSel(null); };
  const chooseTier = (t) => { setTier(t); const first = leaguesOf(cc).find((l) => l.tier === t); setLg(first.id); setSel(null); };
  const nameOk = name.trim().length >= 2;
  const ready = !!sel && nameOk;
  const start = () => { if (ready) onStart(sel, name.trim(), nat, spec); };
  const S = MGR_SPECS[spec];
  const L = LEAGUE_BY_ID[lg];
  const nRounds = (ids.length % 2 ? ids.length : ids.length - 1) * (L.rr || 2);
  const access = ACCESS[accessOf(cc)] || [];
  const chip = (on) => `rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${on ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/60' : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700/70 hover:text-white'}`;
  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6">
      <div className="mb-6">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-sm font-medium text-emerald-300">
          <Trophy className="h-4 w-4" /> Kariérní režim · {COUNTRY_LIST.length} zemí · {LEAGUE_DEFS.length} soutěží · 2026/27
        </div>
        <h1 className="fm-display text-5xl font-bold leading-none text-white sm:text-6xl">Fotbalový manažer</h1>
        <p className="mt-3 max-w-3xl text-base text-slate-400">Vytvoř si trenéra, vyber si jeden z {CLUB_LIST.length.toLocaleString('cs-CZ')} skutečných klubů – od Premier League, LaLigy a Bundesligy přes Chance Ligu až po krajské přebory – a veď ho den po dni: letní příprava, liga, poháry, přestupní okna i tiskové konference. Hra se průběžně ukládá do prohlížeče.</p>
      </div>

      <section className={`${cardCls} mb-7 p-4 sm:p-5`} aria-labelledby="mgr-title">
        <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 id="mgr-title" className="fm-display flex items-center gap-2 text-2xl font-bold text-white"><UserRound className="h-5 w-5 text-emerald-300" />Profil trenéra</h2>
          <span className="text-sm text-slate-400">Krok 1 ze 2</span>
        </div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-4">
            <div>
              <label htmlFor="manager-name" className="mb-1.5 block text-sm font-medium text-slate-300">Jméno a příjmení</label>
              <input id="manager-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={28} placeholder="např. Karel Brückner ml." autoComplete="off" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-base text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none" />
            </div>
            <div>
              <label htmlFor="manager-nat" className="mb-1.5 block text-sm font-medium text-slate-300">Národnost</label>
              <select id="manager-nat" value={nat} onChange={(e) => setNat(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-base text-white focus:border-emerald-500 focus:outline-none">
                {MGR_NATS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-black/30 p-3">
              <span className="fm-display grid h-12 w-12 shrink-0 place-items-center rounded-full bg-emerald-500 text-lg font-bold text-slate-950">{nameOk ? initials(name) : '?'}</span>
              <div className="min-w-0">
                <div className="truncate font-semibold text-white">{nameOk ? name.trim() : 'Nový trenér'}</div>
                <div className="truncate text-xs text-slate-400">{NAT_NAME[nat]} · {S.label}</div>
              </div>
            </div>
          </div>
          <div className="lg:col-span-8">
            <div className="mb-1.5 text-sm font-medium text-slate-300" id="spec-label">Trenérská specializace</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-labelledby="spec-label">
              {Object.entries(MGR_SPECS).map(([k, s]) => {
                const Icon = s.icon; const on = spec === k;
                return (
                  <button key={k} type="button" role="radio" aria-checked={on} onClick={() => setSpec(k)} className={`flex flex-col rounded-xl border p-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${on ? 'border-emerald-400 bg-emerald-500/10 ring-2 ring-emerald-400/30' : 'border-slate-700 bg-slate-900/60 hover:border-slate-500'}`}>
                    <span className="flex items-center gap-2"><span className={`grid h-9 w-9 place-items-center rounded-lg bg-white/5 ${s.tone}`}><Icon className="h-5 w-5" /></span><span className="fm-display text-lg font-bold text-white">{s.label}</span>{on && <Check className="ml-auto h-4 w-4 text-emerald-400" />}</span>
                    <span className="mt-2 block text-xs text-slate-400">{s.desc}</span>
                    <span className="mt-2 block space-y-1 text-xs text-slate-300">{s.perks.map((x) => <span key={x} className="flex gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />{x}</span>)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="fm-display text-2xl font-bold text-white">Výběr klubu</h2>
        <span className="text-sm text-slate-400">Krok 2 ze 2</span>
      </div>
      <section className={`${cardCls} mb-4 space-y-3 p-3 sm:p-4`} aria-label="Země a soutěž">
        {COUNTRY_GROUPS.map((G) => (
          <div key={G.label} className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3">
            <div className="flex shrink-0 items-center gap-1.5 pt-1.5 text-xs font-bold uppercase tracking-wide text-slate-500 sm:w-28"><Globe className="h-3.5 w-3.5 shrink-0" />{G.label}</div>
            <div className="flex flex-wrap gap-1.5">
              {G.codes.map((x) => (
                <button key={x} type="button" onClick={() => chooseCountry(x)} aria-pressed={cc === x} className={chip(cc === x)}>{countryName(x)}</button>
              ))}
            </div>
          </div>
        ))}
        <div className="flex flex-wrap gap-2 border-t border-white/5 pt-3">
          {tiers.map((t) => (
            <button key={t} type="button" onClick={() => chooseTier(t)} className={`rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${tier === t ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200' : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'}`}>
              {tierName(cc, t)}
            </button>
          ))}
        </div>
        {tierLeagues.length > 1 && <GroupPicker leagues={tierLeagues} value={lg} onPick={(id) => { setLg(id); setSel(null); }} />}
      </section>
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className="fm-display text-xl font-bold text-white">{L.full}</h3>
        <span className="text-sm text-slate-400">{countryName(cc)} · {tier}. úroveň · {ids.length} týmů · {nRounds} kol{L.up ? ` · postupuje ${L.up === 1 ? 'vítěz' : `${L.up} nejlepších`}` : ''}{tier === 1 && !access.length ? ' · bez evropských pohárů' : ''}{L.up === 0 && tier > 1 ? ' · uzavřená soutěž bez postupu' : ''}</span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {ids.map((id) => {
          const c = CLUB_BY_ID[id];
          const ek = previewExpect(lg, id);
          const exp = EXPECT[ek];
          const isSel = sel === id;
          const kind = squadKind(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSel(id)}
              aria-pressed={isSel}
              className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${isSel ? 'border-emerald-400 bg-slate-800/80 ring-2 ring-emerald-400/40' : 'border-slate-800 bg-slate-900/70 hover:border-slate-600 hover:bg-slate-800/60'}`}
            >
              <div className="absolute inset-y-0 left-0 w-1" style={{ background: c.color }} />
              <div className="flex items-start gap-3">
                <ClubBadge club={c} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="fm-display truncate text-lg font-bold leading-tight text-white">{c.name}</div>
                  <div className="truncate text-xs text-slate-400">{clubPlace(c)}</div>
                </div>
                {isSel && <Check className="h-5 w-5 shrink-0 text-emerald-400" />}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-slate-950/60 py-1.5"><div className="text-xs text-slate-500">Pokladna</div><div className="fm-display text-base font-bold text-emerald-300">{fmtMoney(c.budget).replace(' Kč', '')}</div></div>
                <div className="rounded-lg bg-slate-950/60 py-1.5"><div className="text-xs text-slate-500">Síla</div><div className="fm-display text-base font-bold text-sky-300">{Math.round(c.base)}</div></div>
                <div className="rounded-lg bg-slate-950/60 py-1.5"><div className="text-xs text-slate-500">Kádr</div><div className={`fm-display text-sm font-bold leading-6 ${kind === 'generovaný' ? 'text-slate-300' : 'text-amber-300'}`}>{kind}</div></div>
              </div>
              <div className={`mt-3 inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${exp.tone}`}><Flag className="h-3 w-3" />{exp.label}</div>
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-slate-500">Kádr „skutečný“ = celá soupiska podle reality, „hvězdy“ = skutečné klíčové hráče doplňují generovaní hráči odpovídající národnosti, „generovaný“ = celý kádr je vytvořený hrou. Mzdy, rozpočty a příjmy odpovídají úrovni dané země a soutěže, peníze se počítají v Kč.</p>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          {club ? <ClubBadge club={club} size="md" /> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/5"><Shield className="h-5 w-5 text-slate-500" /></span>}
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold text-white">{nameOk ? name.trim() : 'Zadej jméno trenéra'} · {S.label}</div>
            <div className="truncate text-xs text-slate-400">{NAT_NAME[nat]} · {club ? `${club.name} (${L.short}, ${countryName(cc)})` : 'zatím bez klubu'}</div>
          </div>
          <button type="button" disabled={!ready} onClick={start} className={`${btnPrimary} shrink-0`}>
            <Play className="h-4 w-4" /><span className="hidden sm:inline">{!nameOk ? 'Nejdřív zadej jméno' : !club ? 'Vyber si klub' : `Převzít ${club.name}`}</span><span className="sm:hidden">{ready ? 'Převzít klub' : !nameOk ? 'Zadej jméno' : 'Vyber klub'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   HLAVIČKA A NAVIGACE
   ========================================================================== */

const NAV = [
  { id: 'prehled', label: 'Domů', icon: House },
  { id: 'schranka', label: 'Schránka', icon: Inbox },
  { id: 'kadr', label: 'Kádr', icon: Users },
  { id: 'taktika', label: 'Taktika', icon: Target },
  { id: 'trenink', label: 'Trénink', icon: Dumbbell },
  { id: 'rezerva', label: 'A/B tým', icon: Repeat },
  { id: 'mladez', label: 'Mládež', icon: Sprout },
  { id: 'kalendar', label: 'Kalendář', icon: CalendarDays },
  { id: 'liga', label: 'Soutěže', icon: Trophy, also: ['pohary'] },
  { id: 'prestupy', label: 'Přestupy', icon: ArrowLeftRight },
  { id: 'klub', label: 'Klub a finance', icon: Landmark },
  { id: 'editor', label: 'Editor', icon: Wrench },
];
const PAGE_TITLE = { editor: 'Editor hráčů a klubů', trenink: 'Trénink', mladez: 'Mládež – akademie', prehled: 'Domů', schranka: 'Schránka', kadr: 'Kádr', taktika: 'Taktika', rezerva: 'A-tým a B-tým', kalendar: 'Kalendář', liga: 'Soutěže', pohary: 'Soutěže', prestupy: 'Přestupy', klub: 'Klub a finance', zapas: 'Zápas' };
const TABS = NAV;
const navOn = (t, tab) => t.id === tab || (t.also && t.also.includes(tab));

function Sidebar({ game, tab, setTab, match, onRestart, storageOk, unread }) {
  const live = match && match.teams && match.status !== 'finished';
  const items = match ? [{ id: 'zapas', label: 'Zápas', icon: Swords }, ...NAV] : NAV;
  const L = LEAGUE_BY_ID[userLeague(game)];
  return (
    <aside className="fm-side fm-sidebar hidden h-full shrink-0 flex-col md:flex">
      <div className="fm-topbar-h flex items-center gap-2 border-b border-white/5 px-3">
        <span className="fm-acc-bg grid h-7 w-7 shrink-0 place-items-center rounded-lg shadow-lg"><Trophy className="h-4 w-4" /></span>
        <div className="min-w-0 leading-tight">
          <div className="fm-display truncate text-sm font-bold text-white">Fotbalový manažer</div>
          <div className="truncate text-xs text-slate-400">{L.short} · {seasonLabel(game.season)}</div>
        </div>
      </div>
      <nav className="fm-scroll flex-1 space-y-0.5 overflow-y-auto px-2 py-2.5" aria-label="Hlavní navigace">
        {items.map((t) => {
          const Icon = t.icon;
          const on = navOn(t, tab);
          return (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-current={on ? 'page' : undefined} className={`fm-nav flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-semibold transition-colors ${on ? 'fm-nav-on' : ''}`}>
              <Icon className="h-4 w-4 shrink-0" />
              <span className="min-w-0 flex-1 truncate">{t.label}</span>
              {t.id === 'schranka' && unread > 0 && <span className="fm-acc-bg rounded-full px-1.5 text-xs font-bold tabular-nums">{unread}</span>}
              {t.id === 'zapas' && live && <span className="fm-live h-2 w-2 rounded-full bg-rose-500" />}
            </button>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-2 text-xs text-slate-400">
        <button type="button" onClick={() => setTab('klub')} className="flex w-full items-center gap-2 rounded-lg p-1.5 text-left hover:bg-white/5" title="Profil trenéra">
          <span className="fm-acc-bg grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold">{initials(game.managerName)}</span>
          <span className="min-w-0"><span className="block truncate font-semibold text-slate-200">{game.managerName}</span><span className="block truncate">{specOf(game).label}</span></span>
        </button>
        <div className="mt-1 flex items-center justify-between gap-1 px-1">
          <span className={`flex items-center gap-1 ${storageOk ? '' : 'text-amber-400'}`} title={storageOk ? 'Hra se automaticky ukládá do prohlížeče' : 'Prohlížeč nepovoluje ukládání'}><Save className="h-3.5 w-3.5" />{storageOk ? 'Uloženo' : 'Neukládá se'}</span>
          <button type="button" onClick={onRestart} className="flex items-center gap-1 rounded-md px-1.5 py-1 text-slate-300 hover:bg-white/10" title="Začít novou kariéru"><RotateCcw className="h-3.5 w-3.5" />Nová</button>
        </div>
      </div>
    </aside>
  );
}

function MobileNav({ tab, setTab, match, unread }) {
  const live = match && match.teams && match.status !== 'finished';
  const items = match ? [{ id: 'zapas', label: 'Zápas', icon: Swords }, ...NAV] : NAV;
  return (
    <nav className="fm-scroll flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 bg-slate-950/90 px-2 py-1.5 md:hidden" aria-label="Hlavní navigace">
      {items.map((t) => {
        const Icon = t.icon;
        const on = navOn(t, tab);
        return (
          <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${on ? 'fm-acc-bg' : 'text-slate-300 hover:bg-white/5'}`}>
            <Icon className="h-4 w-4" />{t.label}
            {t.id === 'schranka' && unread > 0 && <span className={`rounded-full px-1 text-xs font-bold ${on ? 'bg-black/20' : 'fm-acc-bg'}`}>{unread}</span>}
            {t.id === 'zapas' && live && <span className="fm-live h-2 w-2 rounded-full bg-rose-500" />}
          </button>
        );
      })}
    </nav>
  );
}

function TopBar({ game, tab, setTab, match, shownDate, onContinue, advancing }) {
  const club = CLUB_BY_ID[game.clubId];
  const live = match && match.teams && match.status !== 'finished';
  const ev = nextEventInfo(game);
  const bi = boardInfo(game.board);
  const dayCount = ev && ev.date && shownDate ? daysBetween(shownDate, ev.date) : null;
  let label = 'POKRAČOVAT';
  let sub = '';
  if (advancing) { label = 'POKRAČUJI…'; sub = 'Den po dni ke zápasu'; } else if (game.gameOver) { label = 'KONEC KARIÉRY'; } else if (match && match.status !== 'finished') { label = match.status === 'pre' ? 'NA ZÁPAS' : 'ZPĚT K ZÁPASU'; sub = 'Zápas čeká'; } else if (match) { label = 'POKRAČOVAT'; sub = 'Dokončit zápas'; } else if (game.seasonOver) { label = 'NOVÁ SEZÓNA'; sub = `Start ${seasonLabel(game.season + 1)}`; } else if (ev && dayCount !== null && dayCount <= 0) { label = ev.kind === 'league' ? 'ZÁPASOVÝ DEN' : ev.kind === 'fr' ? 'PŘÁTELÁK DNES' : ev.kind === 'pre' ? 'TURNAJ DNES' : 'POHÁROVÝ VEČER'; sub = ev.opp ? `vs ${CLUB_BY_ID[ev.opp].nick}` : 'volné kolo'; } else if (ev && dayCount !== null) { sub = ev.opp ? `${CLUB_BY_ID[ev.opp].nick} za ${dayCount} ${plural(dayCount, 'den', 'dny', 'dní')}` : `kolo za ${dayCount} ${plural(dayCount, 'den', 'dny', 'dní')}`; }
  return (
    <header className="fm-topbar fm-topbar-h z-30 flex shrink-0 items-center gap-2.5 px-3 sm:gap-4 sm:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <ClubBadge club={club} size="md" />
        <div className="hidden min-w-0 leading-tight sm:block">
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="fm-display truncate text-lg font-bold text-white">{club.name}</span>
            <span className="hidden shrink-0 text-sm font-semibold text-slate-400 sm:inline">/ {PAGE_TITLE[tab] || 'Domů'}</span>
          </div>
          <div className="truncate text-xs text-slate-400">{LEAGUE_BY_ID[userLeague(game)].short} · {seasonLabel(game.season)} · {seasonPhase(game).label}</div>
        </div>
      </div>
      {live && tab !== 'zapas' && (
        <button type="button" onClick={() => setTab('zapas')} className="hidden shrink-0 items-center gap-2 rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-1 text-sm font-semibold tabular-nums text-rose-100 xl:flex">
          <span className="fm-live h-2 w-2 rounded-full bg-rose-500" />{match.teams.home.short} {match.score.home}:{match.score.away} {match.teams.away.short} · {match.status === 'halftime' ? 'poločas' : clockOf(match)}
        </button>
      )}
      <div className="hidden shrink-0 items-center gap-4 border-r border-white/10 pr-4 lg:flex">
        <div className="text-right leading-tight">
          <div className="text-xs text-slate-400">Pokladna</div>
          <div className={`fm-display text-base font-bold tabular-nums ${game.balance < 0 ? 'text-rose-300' : 'text-white'}`}>{fmtMoney(game.balance)}</div>
        </div>
        <div className="w-28 leading-tight" title={`Spokojenost vedení: ${bi.label}`}>
          <div className="flex justify-between text-xs"><span className="text-slate-400">Vedení</span><span className={`font-bold tabular-nums ${bi.cls}`}>{Math.round(game.board)} %</span></div>
          <div className="mt-1.5"><Bar value={game.board} cls={bi.bar} track="bg-white/10" /></div>
        </div>
      </div>
      <div className="min-w-0 shrink-0 text-right leading-tight">
        <div key={shownDate} className="fm-tick fm-display whitespace-nowrap text-base font-bold tabular-nums text-white"><span className="hidden sm:inline">{fmtDateCz(shownDate)}</span><span className="sm:hidden">{fmtDateCz(shownDate, true)}</span></div>
        <div className="hidden truncate text-xs text-slate-400 sm:block" style={{ maxWidth: 190 }}>{sub || 'Herní datum'}</div>
      </div>
      {!(tab === 'zapas' && match && match.status !== 'finished') && (
        <button type="button" onClick={onContinue} disabled={advancing || game.gameOver} className="fm-continue fm-display flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-base font-bold tracking-wide sm:h-10 sm:px-4 sm:text-lg">
          <span className="hidden sm:inline">{label}</span><span className="sm:hidden">{label.split(' ')[0]}</span><ChevronsRight className="h-5 w-5" />
        </button>
      )}
    </header>
  );
}

function Header() { return null; }

/* ---- Pevné rozložení na výšku okna (desktop) ---- */
const FILL_TABS = new Set(['prehled', 'taktika', 'kadr', 'schranka', 'trenink', 'mladez', 'editor']);
function useBoxSize(ref) {
  const [s, setS] = useState(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => { const r = el.getBoundingClientRect(); setS({ w: r.width, h: r.height, lg: window.innerWidth >= 1024 }); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return s;
}
const fitBox = (box, ratio) => (box && box.lg && box.h > 120 && box.w > 80 ? { width: Math.floor(Math.min(box.w, box.h * ratio)), height: Math.floor(Math.min(box.h, box.w / ratio)) } : null);
function FormDots({ form, size = 10 }) {
  const col = { V: '#22c55e', R: '#94a3b8', P: '#f43f5e' };
  const word = { V: 'výhra', R: 'remíza', P: 'prohra' };
  if (!form || !form.length) return <span className="text-xs text-slate-500">–</span>;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Forma: ${form.map((f) => word[f]).join(', ')}`}>
      {form.map((f, i) => <span key={i} title={word[f]} className="inline-block rounded-full" style={{ width: size, height: size, background: col[f], boxShadow: '0 0 0 1px rgba(0,0,0,.35)' }} />)}
    </span>
  );
}
function upcomingItems(game) {
  const items = [];
  calendarRows(game).forEach((row) => {
    if (items.length >= 6) return;
    if (row.kind === 'round') {
      if (row.r <= game.round) return;
      const f = (game.fixtures[row.r - 1] || []).find((x) => x.home === game.clubId || x.away === game.clubId);
      items.push({ key: `r${row.r}`, opp: f ? (f.home === game.clubId ? f.away : f.home) : null, sub: `${row.r}. kolo · ${f ? (f.home === game.clubId ? 'doma' : 'venku') : 'volno'}`, date: roundDateISO(game, row.r) });
      return;
    }
    if (row.gap < game.round) return;
    row.ev.forEach((e) => {
      if (e.type === 'cup' && !e.c.played) items.push({ key: `c${e.c.key}`, opp: e.c.opp, sub: e.c.label });
      if (e.type === 'fr' && !e.f.played) items.push({ key: e.f.key, opp: e.f.opp, sub: `Přátelák · ${e.f.home ? 'doma' : 'venku'}` });
      if (e.type === 'pre' && game.pre.status === 'accepted') game.pre.queue.forEach((q) => items.push({ key: `p${q.key}`, opp: q.opp, sub: q.label }));
    });
  });
  return items;
}
function userForm(game, n = 5) {
  const res = [];
  game.fixtures.forEach((round) => round.forEach((f) => {
    if (f.played && (f.home === game.clubId || f.away === game.clubId)) {
      const home = f.home === game.clubId; const gf = home ? f.hg : f.ag; const ga = home ? f.ag : f.hg;
      res.push(gf > ga ? 'V' : gf < ga ? 'P' : 'R');
    }
  }));
  return res.slice(-n);
}

/* ==========================================================================
   PŘEHLED (DASHBOARD)
   ========================================================================== */

function CompareRow({ label, a, b }) {
  const floor = Math.max(0, Math.min(a, b) - 15);
  const max = Math.max(a, b, floor + 1) - floor;
  const wa = Math.max(4, ((a - floor) / max) * 100);
  const wb = Math.max(4, ((b - floor) / max) * 100);
  return (
    <div className="grid grid-cols-12 items-center gap-2 text-sm">
      <span className={`col-span-2 text-right font-bold tabular-nums ${a >= b ? 'text-emerald-300' : 'text-slate-300'}`}>{Math.round(a)}</span>
      <div className="col-span-3 flex justify-end"><div className="h-2 rounded-full bg-emerald-400 transition-all duration-500" style={{ width: `${wa}%` }} /></div>
      <span className="col-span-2 text-center text-xs text-slate-400">{label}</span>
      <div className="col-span-3"><div className="h-2 rounded-full bg-sky-400 transition-all duration-500" style={{ width: `${wb}%` }} /></div>
      <span className={`col-span-2 font-bold tabular-nums ${b >= a ? 'text-sky-300' : 'text-slate-300'}`}>{Math.round(b)}</span>
    </div>
  );
}

function InboxPanel({ game, onRead, onOffer, limit = 8 }) {
  const [filter, setFilter] = useState('vse');
  const [openId, setOpenId] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const filters = [{ value: 'vse', label: 'Vše' }, { value: 'vedeni', label: 'Vedení' }, { value: 'liga', label: 'Liga' }, { value: 'zraneni', label: 'Zranění' }, { value: 'prestupy', label: 'Přestupy' }, { value: 'kadr', label: 'Kádr' }];
  const list = game.inbox.filter((m) => filter === 'vse' || m.type === filter || (filter === 'prestupy' && m.type === 'nabidka'));
  const shown = showAll ? list : list.slice(0, limit);
  const squad = game.players[game.clubId];
  return (
    <div>
      <div className="fm-scroll mb-3 flex gap-1 overflow-x-auto">
        {filters.map((f) => (
          <button key={f.value} type="button" onClick={() => setFilter(f.value)} className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold ${filter === f.value ? 'bg-slate-200 text-slate-900' : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'}`}>{f.label}</button>
        ))}
      </div>
      {!shown.length && <p className="py-6 text-center text-sm text-slate-500">Žádné zprávy v této kategorii.</p>}
      <ul className="divide-y divide-slate-800/80">
        {shown.map((m) => {
          const t = MSG_TYPES[m.type] || MSG_TYPES.liga;
          const Icon = t.icon;
          const open = openId === m.id;
          const offerPlayer = m.offer ? squad.find((p) => p.id === m.offer.playerId) : null;
          return (
            <li key={m.id}>
              <button type="button" onClick={() => { setOpenId(open ? null : m.id); if (!m.read) onRead(m.id); }} className="flex w-full items-start gap-3 py-2.5 text-left">
                <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${t.cls}`}><Icon className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-sm ${m.read ? 'text-slate-300' : 'font-bold text-white'}`}>{m.title}</span>
                  <span className="block text-xs text-slate-500">{t.label} · {seasonLabel(m.season)} · {m.round + 1}. kolo</span>
                </span>
                {!m.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />}
                {m.offer && m.offer.status === 'pending' && <span className="shrink-0 rounded-md bg-amber-400/15 px-1.5 py-0.5 text-xs font-semibold text-amber-300">Čeká</span>}
                <ChevronRight className={`mt-1.5 h-4 w-4 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-90' : ''}`} />
              </button>
              {open && (
                <div className="mb-3 ml-11 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-sm leading-relaxed text-slate-300">
                  <p className="whitespace-pre-line">{m.body}</p>
                  {m.offer && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {m.offer.status === 'pending' && offerPlayer ? (
                        <>
                          <button type="button" onClick={() => onOffer(m.id, true)} className={`${btnPrimary} py-1.5 text-sm`}><Check className="h-4 w-4" />Přijmout {fmtMoney(m.offer.amount)}</button>
                          <button type="button" onClick={() => onOffer(m.id, false)} className={btnGhost}><X className="h-4 w-4" />Odmítnout</button>
                        </>
                      ) : (
                        <span className="text-xs font-semibold text-slate-400">{m.offer.status === 'accepted' ? 'Nabídka přijata – hráč odešel.' : m.offer.status === 'declined' ? 'Nabídka odmítnuta.' : 'Nabídka vypršela.'}</span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {list.length > limit && (
        <button type="button" onClick={() => setShowAll(!showAll)} className="mt-2 w-full rounded-lg py-2 text-sm font-semibold text-sky-300 hover:bg-slate-800/60">{showAll ? 'Zobrazit méně' : `Zobrazit všech ${list.length} zpráv`}</button>
      )}
    </div>
  );
}

function matchOdds(g, oppId, home, neutral) {
  const adv = neutral ? 0 : home ? 1.6 : -1.6;
  const d = (clubStrength(g, g.clubId) - clubStrength(g, oppId) + adv) * 0.042;
  const lh = clamp(1.38 * Math.exp(d), 0.2, 4); const la = clamp(1.12 * Math.exp(-d), 0.2, 4);
  const pmf = (l) => { const out = []; let f = Math.exp(-l); for (let k = 0; k < 10; k++) { out.push(f); f *= l / (k + 1); } return out; };
  const a = pmf(lh); const b = pmf(la);
  let w = 0; let dr = 0; let ls = 0;
  a.forEach((x, i) => b.forEach((y, j) => { if (i > j) w += x * y; else if (i === j) dr += x * y; else ls += x * y; }));
  const s = w + dr + ls;
  const pr = [w / s, dr / s, ls / s];
  return { p: pr, odds: pr.map((x) => Math.max(1.03, 0.93 / x).toFixed(2)) };
}

function DashCard({ title, icon, right, children, className = '', pad = 'p-4' }) {
  return (
    <section className={`${cardCls} flex h-full min-h-0 min-w-0 flex-col ${pad} ${className}`}>
      {title && <SectionTitle icon={icon} right={right}>{title}</SectionTitle>}
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  );
}

const linkCls = 'text-xs font-semibold text-sky-300 hover:underline';

function MiniFormation({ game }) {
  const slots = fslots(game.formation);
  const squad = game.players[game.clubId];
  const club = CLUB_BY_ID[game.clubId];
  const ink = hexLum(club.color) > 150 ? '#0b1220' : '#fff';
  return (
    <div className="fm-mini-pitch relative mx-auto w-full overflow-hidden rounded-xl border border-white/15" style={{ aspectRatio: '3 / 4', maxWidth: 220 }}>
      <div className="absolute inset-x-3 top-1/2 h-px bg-white/30" />
      <div className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/30" />
      <div className="absolute bottom-0 left-1/2 h-8 w-24 -translate-x-1/2 border border-b-0 border-white/30" />
      <div className="absolute left-1/2 top-0 h-8 w-24 -translate-x-1/2 border border-t-0 border-white/30" />
      {slots.map((s, i) => {
        const p = squad.find((x) => x.id === game.lineup[i]);
        return (
          <div key={i} className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: `${8 + s.x * 0.84}%`, top: `${s.y}%` }}>
            <span className="grid h-5 w-5 place-items-center rounded-full border border-white/70 text-xs font-bold shadow" style={{ background: s.pos === 'BR' ? '#fbbf24' : club.color, color: s.pos === 'BR' ? '#0b1220' : ink, fontSize: 9 }}>{s.role || s.pos[0]}</span>
            <span className="mt-0.5 whitespace-nowrap rounded bg-black/45 px-1 text-white" style={{ fontSize: 9, lineHeight: '12px' }}>{p ? surname(p.name).slice(0, 10) : '—'}</span>
          </div>
        );
      })}
    </div>
  );
}

function NextMatchCard({ game, match, onPlay, onFixLineup, onNewSeason, setTab, shownDate, className }) {
  const club = CLUB_BY_ID[game.clubId];
  const ev = nextEventInfo(game);
  const issues = lineupIssues(game);
  const matchActive = match && match.status !== 'pre';
  if (game.seasonOver || !ev) {
    const last = game.history[game.history.length - 1];
    return (
      <section className={`fm-card-hero fm-scroll flex min-h-0 flex-col justify-between gap-4 overflow-y-auto rounded-xl p-5 ${className}`}>
        <div className="flex items-center gap-4">
          <ClubBadge club={club} size="lg" />
          <div>
            <div className="text-sm font-semibold text-white/75">Sezóna {seasonLabel(game.season)} skončila</div>
            <div className="fm-display text-3xl font-bold text-white">{last ? `${last.pos}. místo · ${last.pts} bodů` : 'Konec sezóny'}</div>
            {last && <div className="mt-1 text-sm text-white/80">{last.league}{last.move === 'up' ? ' · POSTUP!' : last.move === 'down' ? ' · sestup' : ''}</div>}
          </div>
        </div>
        <p className="max-w-xl text-sm text-white/75">Vedení vyhodnotilo sezónu. Před startem nové sezóny proběhnou postupy a sestupy, hráči zestárnou a mladí se zlepší. Novou sezónu spustíš i tlačítkem POKRAČOVAT vpravo nahoře.</p>
        <div><button type="button" onClick={onNewSeason} className={btnPrimary}><Sparkles className="h-4 w-4" />Zahájit sezónu {seasonLabel(game.season + 1)}</button></div>
      </section>
    );
  }
  const opp = ev.opp ? CLUB_BY_ID[ev.opp] : null;
  const homeC = ev.home || ev.neutral ? club : opp;
  const awayC = ev.home || ev.neutral ? opp : club;
  const days = ev.date && shownDate ? daysBetween(shownDate, ev.date) : null;
  const venue = ev.neutral ? 'neutrální hřiště' : homeC && homeC.stadium ? homeC.stadium : '';
  const oppTac = opp && game.aiTactics && game.aiTactics[ev.opp];
  const kindLabel = { league: 'Ligový zápas', cup: 'Evropské poháry', fr: 'Přátelské utkání', pre: 'Přípravný turnaj', wait: '' }[ev.kind] || '';
  const playLabel = match ? (match.status === 'finished' ? 'Dokončit zápas' : match.status === 'pre' ? 'Přejít k zápasu' : 'Zpět k zápasu') : 'Odehrát zápas';
  const form = userForm(game);
  const bodyRef = useRef(null);
  const bodyBox = useBoxSize(bodyRef);
  const tight = !!(bodyBox && bodyBox.lg && bodyBox.h < 300);
  const roomy = !!(bodyBox && bodyBox.lg && bodyBox.h > 400);
  const next = upcomingItems(game).filter((it) => it.opp && !(it.opp === ev.opp && (!it.date || !ev.date || it.date === ev.date))).slice(0, 3);
  const showNext = next.length > 0 && !tight;
  const team = (c) => (
    <div className="col-span-3 flex min-w-0 flex-col items-center gap-1.5 text-center">
      <ClubBadge club={c} size={tight ? 'md' : roomy ? 'xl' : 'lg'} />
      <div className="fm-display w-full truncate text-lg font-bold leading-tight text-white">{c.name}</div>
      <div className="text-xs text-white/60">{c.id === game.clubId ? 'náš tým' : `síla ${Math.round(clubStrength(game, c.id))}`}</div>
    </div>
  );
  return (
    <section className={`fm-card-hero flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl ${className}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-white/10 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-white"><CalendarDays className="fm-acc h-4 w-4 shrink-0" /><span className="truncate">Příští zápas · {kindLabel}{ev.label ? ` · ${ev.label}` : ''}</span></div>
        <div className="text-xs font-semibold tabular-nums text-white/75">{ev.date ? fmtDateCz(ev.date) : ''}{days !== null && days > 0 ? ` · za ${days} ${plural(days, 'den', 'dny', 'dní')}` : days === 0 ? ' · DNES' : ''}</div>
      </div>
      <div ref={bodyRef} className="fm-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-3">
        {opp ? (
          <div className="grid grid-cols-7 items-center gap-2">
            {team(homeC)}
            <div className="col-span-1 text-center"><div className="fm-display text-2xl font-bold text-white/45">VS</div><div className="text-xs text-white/60">{ev.neutral ? 'neutr.' : ev.home ? 'doma' : 'venku'}</div></div>
            {team(awayC)}
          </div>
        ) : <div className="fm-display py-4 text-center text-2xl font-bold text-white">Volné kolo</div>}
        {opp && venue && <div className="-mt-1 flex min-w-0 items-center justify-center gap-1.5 text-xs text-white/60"><Landmark className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{venue}</span></div>}
        {issues.length > 0 && !matchActive && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-sm text-amber-100">
            <div className="flex min-w-0 items-center gap-2"><AlertTriangle className="h-4 w-4 shrink-0" /><span className="truncate">{issues[0]}{issues.length > 1 ? ` (+${issues.length - 1})` : ''}</span></div>
            <button type="button" onClick={onFixLineup} className="shrink-0 rounded-md bg-black/20 px-2 py-1 text-xs font-bold hover:bg-black/30">Opravit</button>
          </div>
        )}
        {showNext && (
          <div className="mt-auto">
            <div className="mb-1 text-xs font-semibold text-white/60">Další program</div>
            <div className="grid grid-cols-3 gap-1.5">
              {next.map((it) => (
                <div key={it.key} className="flex min-w-0 items-center gap-1.5 rounded-md bg-black/25 px-2 py-1 text-xs">
                  <ClubBadge club={CLUB_BY_ID[it.opp]} size={20} />
                  <span className="min-w-0"><span className="block truncate font-semibold text-white">{CLUB_BY_ID[it.opp].nick}</span><span className="block truncate text-white/50">{it.date ? `${fmtDateCz(it.date, true).replace(/ \d{4}$/, '')} · ` : ''}{it.sub}</span></span>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className={`${showNext ? '' : 'mt-auto '}flex flex-wrap items-center gap-2`}>
          <button type="button" onClick={onPlay} className={`${btnPrimary} px-5`}><Play className="h-4 w-4" />{playLabel}</button>
          <button type="button" onClick={() => setTab('taktika')} className={btnGhost}><Target className="h-4 w-4" />Taktika</button>
          <div className="ml-auto flex flex-col items-end gap-1 text-xs text-white/60">
            {opp && <span>Soupeř hraje {oppTac ? formationLabel(oppTac.formation) : '—'}</span>}
            {form.length > 0 && <span className="flex items-center gap-1.5">Naše forma <FormDots form={form} /></span>}
          </div>
        </div>
      </div>
    </section>
  );
}

function LineupStatusCard({ game, setTab, className }) {
  const club = CLUB_BY_ID[game.clubId];
  const squad = game.players[game.clubId];
  const byId = Object.fromEntries(squad.map((p) => [p.id, p]));
  const slots = fslots(game.formation);
  const xi = game.lineup.map((id) => byId[id]).filter(Boolean);
  const avg = (k, d) => (xi.length ? Math.round(xi.reduce((s, p) => s + (p[k] ?? d), 0) / xi.length) : 0);
  const fit = avg('fitness', 80); const mor = avg('morale', 60); const sh = avg('sh', 80);
  const inj = squad.filter((p) => p.injury > 0).sort((a, b) => b.injury - a.injury);
  const sus = squad.filter((p) => p.suspended > 0);
  const tired = xi.filter((p) => isAvailable(p) && p.fitness < 75).sort((a, b) => a.fitness - b.fitness);
  const ink = hexLum(club.color) > 150 ? '#0b1220' : '#ffffff';
  const mi = moraleInfo(mor);
  const pRef = useRef(null);
  const pBox = useBoxSize(pRef);
  const small = !!(pBox && pBox.h < 250);
  const keys = [...xi].sort((a, b) => b.ovr - a.ovr).slice(0, 3);
  return (
    <DashCard className={className} title="Základní sestava" icon={Shirt} right={<span className="flex items-center gap-3"><span className="fm-display text-base font-bold text-white">{formationLabel(game.formation)}</span><button type="button" onClick={() => setTab('taktika')} className={linkCls}>Taktika</button></span>}>
      <div className="flex min-h-0 flex-1 flex-col gap-3 sm:flex-row">
        <div ref={pRef} className="fm-mini-pitch fm-mini-xi relative mx-auto shrink-0 overflow-hidden rounded-lg border border-white/15 shadow-inner">
          <div className="absolute inset-x-2 top-1/2 h-px bg-white/30" />
          <div className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/30" />
          <div className="absolute bottom-0 left-1/2 h-6 w-20 -translate-x-1/2 border border-b-0 border-white/30" />
          <div className="absolute left-1/2 top-0 h-6 w-20 -translate-x-1/2 border border-t-0 border-white/30" />
          {slots.map((s, i) => {
            const p = byId[game.lineup[i]];
            const un = p && !isAvailable(p);
            const ring = !p ? 'rgba(255,255,255,.45)' : un ? '#f43f5e' : fitHex(p.fitness);
            return (
              <div key={i} className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: `${6 + s.x * 0.88}%`, top: `${3 + s.y * 0.9}%` }} title={p ? `${p.name} · kondice ${Math.round(p.fitness)} %${un ? ' · není k dispozici' : ''}` : 'Neobsazená pozice'}>
                <span className="relative grid place-items-center rounded-full font-bold shadow" style={{ width: small ? 19 : 24, height: small ? 19 : 24, fontSize: small ? 8 : 9, background: s.pos === 'BR' ? '#fbbf24' : club.color, color: s.pos === 'BR' ? '#0b1220' : ink, border: `2.5px solid ${ring}` }}>
                  {s.role || s.pos[0]}
                  {un && <span className="absolute -right-1 -top-1 grid place-items-center rounded-full bg-rose-500 text-white" style={{ width: 11, height: 11 }}><HeartPulse style={{ width: 8, height: 8 }} /></span>}
                </span>
                <span className="mt-0.5 truncate rounded bg-black/55 px-1 text-white" style={{ fontSize: small ? 9 : 10, lineHeight: small ? '11px' : '13px', maxWidth: small ? 52 : 66 }}>{p ? surname(p.name) : '—'}</span>
              </div>
            );
          })}
        </div>
        <div className="fm-scroll flex min-h-0 min-w-0 flex-1 flex-col gap-2.5 overflow-y-auto">
          {[['Kondice XI', fit, `${fit} %`, fitHex(fit)], ['Morálka', mor, mi.label, mor >= 70 ? '#22c55e' : mor >= 50 ? '#f59e0b' : '#ef4444'], ['Zápasová kondice', sh, `${sh} %`, sh >= 75 ? '#22c55e' : sh >= 55 ? '#f59e0b' : '#ef4444']].map(([l, v, txt, c]) => (
            <div key={l}>
              <div className="flex justify-between text-xs"><span className="text-slate-400">{l}</span><span className="font-semibold tabular-nums text-slate-100">{txt}</span></div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${clamp(v, 0, 100)}%`, background: c }} /></div>
            </div>
          ))}
          <div className="border-t border-white/10 pt-2">
            <div className="mb-1 flex items-center justify-between text-xs font-semibold"><span className="flex items-center gap-1 text-rose-300"><Stethoscope className="h-3.5 w-3.5" />Zranění ({inj.length})</span>{sus.length > 0 && <span className="flex items-center gap-1 text-amber-300"><Ban className="h-3.5 w-3.5" />Tresty ({sus.length})</span>}</div>
            {!inj.length && !sus.length && <div className="text-xs text-slate-500">Všichni hráči jsou k dispozici.</div>}
            {[...inj, ...sus.filter((p) => !p.injury)].slice(0, 4).map((p) => (
              <div key={p.id} className="flex items-center gap-2 py-0.5 text-xs">
                <PosBadge pos={p.pos} />
                <span className="min-w-0 flex-1 truncate text-slate-200">{p.name}</span>
                <span className={`shrink-0 font-semibold ${p.injury > 0 ? 'text-rose-300' : 'text-amber-300'}`}>{p.injury > 0 ? injLabel(p) : `trest ${p.suspended} z.`}</span>
              </div>
            ))}
          </div>
          {keys.length > 0 && (
            <div className="border-t border-white/10 pt-2">
              <div className="mb-1 text-xs font-semibold text-slate-300">Opory sestavy</div>
              {keys.map((p) => (
                <div key={p.id} className="flex items-center gap-2 py-0.5 text-xs"><PosBadge pos={p.pos} /><span className="min-w-0 flex-1 truncate text-slate-200">{p.name}</span><span className={`fm-display text-sm font-bold tabular-nums ${ovrTone(p.ovr)}`}>{p.ovr}</span></div>
              ))}
            </div>
          )}
          {tired.length > 0 && (
            <div className="border-t border-white/10 pt-2">
              <div className="mb-1 text-xs font-semibold text-amber-300">Unavení v základu</div>
              {tired.slice(0, 3).map((p) => (
                <div key={p.id} className="flex items-center gap-2 py-0.5 text-xs"><span className="min-w-0 flex-1 truncate text-slate-200">{p.name}</span><span className="font-bold tabular-nums" style={{ color: fitHex(p.fitness) }}>{Math.round(p.fitness)} %</span></div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashCard>
  );
}

function InboxFinanceCard({ game, openMsg, setTab, className }) {
  const ref = useRef(null);
  const box = useBoxSize(ref);
  const n = box && box.lg ? clamp(Math.floor((box.h + 4) / 46), 1, 8) : 4;
  const todo = game.inbox.filter(needsAction);
  const msgs = [...todo.slice(0, 2), ...game.inbox.filter((m) => !needsAction(m))].slice(0, n);
  const unread = game.inbox.filter((m) => !m.read).length;
  const bi = boardInfo(game.board);
  const squad = game.players[game.clubId];
  const wages = squad.reduce((s, p) => s + p.wage, 0) + reserveWages(game);
  const wb = game.budget ? game.budget.wage : 0;
  return (
    <DashCard className={className} title="Schránka a finance" icon={Inbox} right={<button type="button" onClick={() => setTab('schranka')} className={linkCls}>{todo.length ? `${todo.length} čeká na odpověď` : unread ? `${unread} nepřečtených` : 'Otevřít schránku'}</button>}>
      <ul ref={ref} className="min-h-0 flex-1 space-y-1 overflow-hidden">
        {!msgs.length && <li className="py-3 text-sm text-slate-500">Žádné zprávy.</li>}
        {msgs.map((m) => {
          const t = MSG_TYPES[m.type] || MSG_TYPES.liga; const Icon = t.icon;
          const need = needsAction(m);
          return (
            <li key={m.id}>
              <button type="button" onClick={() => openMsg(m.id)} className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-white/5 ${need ? 'bg-amber-400/5 ring-1 ring-amber-400/25' : ''}`}>
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${t.cls}`}><Icon className="h-3.5 w-3.5" /></span>
                <span className="min-w-0 flex-1"><span className={`block truncate text-sm ${m.read ? 'text-slate-300' : 'font-bold text-white'}`}>{m.title}</span><span className="block truncate text-xs text-slate-500">{t.label} · {m.date ? fmtDateCz(m.date, true) : `${m.round + 1}. kolo`}</span></span>
                {need ? <span className="shrink-0 rounded-md bg-amber-400/15 px-1.5 py-0.5 text-xs font-semibold text-amber-300">{m.press ? 'Odpověz' : 'Rozhodni'}</span> : !m.read && <span className="fm-acc-bg h-2 w-2 shrink-0 rounded-full" />}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-2 shrink-0 border-t border-white/10 pt-2.5">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-black/25 px-3 py-1.5"><div className="text-xs text-slate-400">Pokladna</div><div className={`fm-display text-xl font-bold tabular-nums ${game.balance < 0 ? 'text-rose-400' : 'text-emerald-300'}`}>{fmtMoney(game.balance)}</div></div>
          <div className="rounded-lg bg-black/25 px-3 py-1.5"><div className="text-xs text-slate-400">Přestupový rozpočet</div><div className="fm-display text-xl font-bold tabular-nums text-sky-300">{fmtMoney((game.budget || {}).transfer || 0)}</div></div>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-3 text-xs">
          <div>
            <div className="flex justify-between gap-1"><span className="text-slate-400">Mzdy / týden</span><span className="truncate font-semibold tabular-nums text-slate-200">{fmtMoney(wages)}{wb ? ` z ${fmtMoney(wb)}` : ''}</span></div>
            <div className="mt-1"><Bar value={wb ? Math.min(100, (wages / Math.max(1, wb)) * 100) : 0} cls={wb && wages > wb ? 'bg-rose-500' : 'bg-amber-400'} track="bg-white/10" /></div>
          </div>
          <div>
            <div className="flex justify-between gap-1"><span className="text-slate-400">Důvěra vedení</span><span className={`font-semibold tabular-nums ${bi.cls}`}>{bi.label} · {Math.round(game.board)} %</span></div>
            <div className="mt-1"><Bar value={game.board} cls={bi.bar} track="bg-white/10" /></div>
          </div>
        </div>
        <button type="button" onClick={() => setTab('klub')} className={`${linkCls} mt-1.5`}>Klub a finance →</button>
      </div>
    </DashCard>
  );
}

function PreseasonBanner({ game, onPre }) {
  const P = game.pre;
  return (
    <section className={`${cardCls} flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 xl:flex-nowrap`}>
      <span className="flex shrink-0 items-center gap-2 text-sm font-semibold text-amber-200"><Sun className="h-4 w-4" />Pozvánka na turnaj</span>
      <span className="fm-display shrink-0 text-lg font-bold text-white">{P.name}</span>
      <span className="min-w-0 flex-1 truncate text-xs text-slate-400">{P.sf.map((pair) => pair.map((id) => CLUB_BY_ID[id].nick).join(' – ')).join(' · ')} · vítěz <b className="text-emerald-300">{fmtMoney(P.prize[0])}</b> · zápasová kondice XI <b className={sharpInfo(xiSharp(game)).cls}>{xiSharp(game)} %</b></span>
      <div className="ml-auto flex shrink-0 gap-2">
        <button type="button" onClick={() => onPre(false)} className={`${btnGhost} py-1.5`}>Odmítnout</button>
        <button type="button" onClick={() => onPre(true)} className={`${btnPrimary} py-1.5`}><Medal className="h-4 w-4" />Přihlásit se na turnaj</button>
      </div>
    </section>
  );
}

function LeagueMiniCard({ game, table, setTab, className }) {
  const L = LEAGUE_BY_ID[userLeague(game)];
  const ref = useRef(null);
  const box = useBoxSize(ref);
  const n = box && box.lg ? clamp(Math.floor((box.h - 30) / 31), 4, 18) : 8;
  const row = table.find((r) => r.id === game.clubId);
  const idx = row ? table.indexOf(row) : 0;
  const start = clamp(idx - Math.floor((n - 1) / 2), 0, Math.max(0, table.length - n));
  const rows = table.slice(start, start + n);
  const th = 'py-1 font-semibold';
  return (
    <DashCard className={className} title="Ligová tabulka" icon={Trophy} right={<span className="flex min-w-0 items-center gap-3"><span className="hidden truncate text-xs text-slate-400 xl:inline">{L.full}</span><button type="button" onClick={() => setTab('liga')} className={linkCls}>Celá tabulka</button></span>}>
      <div ref={ref} className="min-h-0 flex-1 overflow-hidden">
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="border-b border-white/10 text-xs text-slate-500"><th className={`${th} w-8 text-left`}>#</th><th className={`${th} text-left`}>Klub</th><th className={`${th} w-8 text-right`}>Z</th><th className={`${th} hidden w-8 text-right sm:table-cell`}>V</th><th className={`${th} hidden w-8 text-right sm:table-cell`}>R</th><th className={`${th} hidden w-8 text-right sm:table-cell`}>P</th><th className={`${th} w-16 text-right`}>Skóre</th><th className={`${th} w-10 text-right`}>B</th><th className={`${th} w-24 pl-3 text-right`}>Forma</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const c = CLUB_BY_ID[r.id]; const me = r.id === game.clubId;
              return (
                <tr key={r.id} className={me ? 'fm-acc-soft' : 'border-b border-white/5'} style={me ? { boxShadow: 'inset 3px 0 0 var(--acc)' } : undefined}>
                  <td className="py-1 pl-1.5 text-xs text-slate-400">{r.pos}</td>
                  <td className="max-w-0 py-1"><div className="flex items-center gap-2"><ClubBadge club={c} size={20} /><span className={`truncate ${me ? 'font-bold text-white' : 'text-slate-200'}`}>{c.name}</span></div></td>
                  <td className="py-1 text-right text-slate-400">{r.p}</td>
                  <td className="hidden py-1 text-right text-slate-400 sm:table-cell">{r.w}</td>
                  <td className="hidden py-1 text-right text-slate-400 sm:table-cell">{r.d}</td>
                  <td className="hidden py-1 text-right text-slate-400 sm:table-cell">{r.l}</td>
                  <td className="whitespace-nowrap py-1 text-right text-slate-300">{r.gf}:{r.ga}</td>
                  <td className="fm-display py-1 text-right text-base font-bold text-white">{r.pts}</td>
                  <td className="py-1 pl-3"><div className="flex justify-end"><FormDots form={r.form} /></div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </DashCard>
  );
}

function InboxPreviewCard({ game, openMsg, setTab, className }) {
  const todo = game.inbox.filter(needsAction);
  const msgs = [...todo.slice(0, 2), ...game.inbox.filter((m) => !needsAction(m))].slice(0, 5);
  const unread = game.inbox.filter((m) => !m.read).length;
  return (
    <DashCard className={className} title="Schránka" icon={Inbox} right={<button type="button" onClick={() => setTab('schranka')} className={linkCls}>{todo.length ? `${todo.length} čeká na odpověď` : unread ? `${unread} nepřečtených` : 'Otevřít'}</button>}>
      {!msgs.length && <p className="py-4 text-sm text-slate-500">Žádné zprávy.</p>}
      <ul className="space-y-1.5">
        {msgs.map((m) => {
          const t = MSG_TYPES[m.type] || MSG_TYPES.liga; const Icon = t.icon;
          const need = needsAction(m);
          return (
            <li key={m.id}>
              <button type="button" onClick={() => openMsg(m.id)} className={`flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-white/5 ${need ? 'bg-amber-400/5 ring-1 ring-amber-400/25' : ''}`}>
                <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg ${t.cls}`}><Icon className="h-3.5 w-3.5" /></span>
                <span className="min-w-0 flex-1"><span className={`block truncate text-sm ${m.read ? 'text-slate-300' : 'font-bold text-white'}`}>{m.title}</span><span className="block truncate text-xs text-slate-500">{t.label} · {m.date ? fmtDateCz(m.date, true) : `${m.round + 1}. kolo`}</span></span>
                {need ? <span className="mt-0.5 shrink-0 rounded-md bg-amber-400/15 px-1.5 py-0.5 text-xs font-semibold text-amber-300">{m.press ? 'Odpověz' : 'Rozhodni'}</span> : !m.read && <span className="fm-acc-bg mt-2 h-2 w-2 shrink-0 rounded-full" />}
              </button>
            </li>
          );
        })}
      </ul>
    </DashCard>
  );
}

function SquadStatusCard({ game, setTab, className }) {
  const club = CLUB_BY_ID[game.clubId];
  const squad = game.players[game.clubId];
  const avg = (k, d = 80) => Math.round(squad.reduce((s, p) => s + (p[k] ?? d), 0) / squad.length);
  const fit = avg('fitness'); const mor = avg('morale'); const sh = avg('sh');
  const coh = Math.round(game.souhra ?? 60); const ci = cohInfo(coh);
  const inj = squad.filter((p) => p.injury > 0).sort((a, b) => b.injury - a.injury);
  const sus = squad.filter((p) => p.suspended > 0);
  const top = [...squad].sort((a, b) => b.goals - a.goals || b.assists - a.assists || b.ovr - a.ovr)[0];
  const mi = moraleInfo(mor);
  return (
    <DashCard className={className} title="Stav kádru" icon={Users} right={<button type="button" onClick={() => setTab('kadr')} className={linkCls}>Kádr</button>}>
      <div className="space-y-2 text-sm">
        {[['Kondice', fit, fitTone(fit), `${fit} %`], ['Morálka', mor, mor >= 70 ? 'bg-emerald-400' : mor >= 50 ? 'bg-amber-400' : 'bg-rose-500', mi.label], ['Zápasová kondice', sh, sh >= 75 ? 'bg-emerald-400' : sh >= 55 ? 'bg-amber-400' : 'bg-rose-500', `${sh} %`], ['Taktická souhra', coh, ci.bar, `${ci.label} · ${coh} %`]].map(([l, v, cls, txt]) => (
          <div key={l}><div className="flex justify-between text-xs"><span className="text-slate-400">{l}</span><span className="font-semibold text-slate-200">{txt}</span></div><div className="mt-1"><Bar value={v} cls={cls} /></div></div>
        ))}
      </div>
      {top && (
        <div className="mt-3 flex items-center gap-3 rounded-xl bg-black/25 p-2.5">
          <PlayerAvatar p={top} club={club} size={40} />
          <div className="min-w-0 flex-1"><div className="text-xs text-slate-400">Nejlepší střelec</div><div className="truncate font-semibold text-white">{top.name}</div></div>
          <div className="text-right"><div className="fm-display text-2xl font-bold leading-none text-white">{top.goals}</div><div className="text-xs text-slate-500">{top.assists} as.</div></div>
        </div>
      )}
      <div className="mt-3 flex-1">
        <div className="mb-1 flex items-center justify-between text-xs"><span className="flex items-center gap-1 font-semibold text-rose-300"><Stethoscope className="h-3.5 w-3.5" />Zranění ({inj.length})</span>{sus.length > 0 && <span className="flex items-center gap-1 font-semibold text-amber-300"><Ban className="h-3.5 w-3.5" />Tresty: {sus.length}</span>}</div>
        {!inj.length ? <div className="text-xs text-slate-500">Všichni hráči jsou zdraví.</div> : (
          <div className="space-y-1">
            {inj.slice(0, 3).map((p) => (
              <div key={p.id} className="flex items-center gap-2 text-sm"><PlayerAvatar p={p} club={club} size={24} /><span className="min-w-0 flex-1 truncate text-slate-200">{p.name}</span><span className="shrink-0 text-xs font-semibold text-rose-300" title={p.injType || ''}>{injLabel(p)}</span></div>
            ))}
          </div>
        )}
      </div>
    </DashCard>
  );
}

function ClubMiniCard({ game, setTab, className }) {
  const bi = boardInfo(game.board);
  const exp = game.expect;
  const squad = game.players[game.clubId];
  const wages = squad.reduce((s, p) => s + p.wage, 0) + reserveWages(game);
  return (
    <DashCard className={className} title="Klub a vedení" icon={Landmark} right={<button type="button" onClick={() => setTab('klub')} className={linkCls}>Detail</button>}>
      <div className="flex items-center justify-between text-sm"><span className="text-slate-400">Důvěra vedení</span><span className={`font-bold ${bi.cls}`}>{bi.label} · {Math.round(game.board)} %</span></div>
      <div className="mt-1.5"><Bar value={game.board} cls={bi.bar} h="h-2.5" /></div>
      <div className={`mt-3 inline-flex w-fit items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${exp.tone}`}><Flag className="h-3 w-3" />Očekávání: {exp.label}</div>
      <div className="mt-3 grid flex-1 grid-cols-2 gap-2">
        <StatTile label="Pokladna" value={fmtMoney(game.balance)} tone={game.balance < 0 ? 'text-rose-400' : 'text-emerald-300'} />
        <StatTile label="Přestupový rozpočet" value={fmtMoney((game.budget || {}).transfer || 0)} tone="text-sky-300" />
      </div>
      {game.budget && (
        <div className="mt-2">
          <div className="flex justify-between text-xs"><span className="text-slate-400">Mzdy / týden</span><span className="font-semibold text-slate-200">{fmtMoney(wages)} z {fmtMoney(game.budget.wage)}</span></div>
          <div className="mt-1"><Bar value={Math.min(100, (wages / Math.max(1, game.budget.wage)) * 100)} cls={wages > game.budget.wage ? 'bg-rose-500' : 'bg-amber-400'} /></div>
        </div>
      )}
    </DashCard>
  );
}

function ProgramCard({ game, setTab, className }) {
  const rows = calendarRows(game);
  const items = [];
  rows.forEach((row) => {
    if (items.length >= 5) return;
    if (row.kind === 'round') {
      if (row.r <= game.round) return;
      const f = (game.fixtures[row.r - 1] || []).find((x) => x.home === game.clubId || x.away === game.clubId);
      items.push({ key: `r${row.r}`, opp: f ? (f.home === game.clubId ? f.away : f.home) : null, sub: `${row.r}. kolo · ${f ? (f.home === game.clubId ? 'doma' : 'venku') : 'volno'}`, date: roundDateISO(game, row.r), icon: Trophy });
      return;
    }
    if (row.gap < game.round) return;
    row.ev.forEach((e) => {
      if (e.type === 'cup' && !e.c.played) items.push({ key: `c${e.c.key}`, opp: e.c.opp, sub: e.c.label, icon: Star });
      if (e.type === 'fr' && !e.f.played) items.push({ key: e.f.key, opp: e.f.opp, sub: `Přátelák · ${e.f.home ? 'doma' : 'venku'}`, icon: Handshake });
      if (e.type === 'pre' && game.pre.status === 'accepted') game.pre.queue.forEach((q) => items.push({ key: `p${q.key}`, opp: q.opp, sub: q.label, icon: Medal }));
    });
  });
  return (
    <DashCard className={className} title="Program" icon={CalendarDays} right={<button type="button" onClick={() => setTab('kalendar')} className={linkCls}>Kalendář</button>}>
      <div className="space-y-1.5">
        {items.slice(0, 5).map((it) => {
          const Icon = it.icon;
          return (
            <div key={it.key} className="flex items-center gap-2.5 rounded-lg bg-black/20 px-2.5 py-1.5 text-sm">
              {it.opp ? <ClubBadge club={CLUB_BY_ID[it.opp]} size="sm" /> : <Icon className="h-5 w-5 text-slate-500" />}
              <div className="min-w-0 flex-1"><div className="truncate font-semibold text-slate-100">{it.opp ? CLUB_BY_ID[it.opp].name : 'Volné kolo'}</div><div className="truncate text-xs text-slate-500">{it.sub}</div></div>
              {it.date && <span className="shrink-0 text-xs tabular-nums text-slate-400">{fmtDateCz(it.date, true).replace(/ \d{4}$/, '')}</span>}
            </div>
          );
        })}
        {!items.length && <p className="text-sm text-slate-500">Sezóna je u konce.</p>}
      </div>
    </DashCard>
  );
}

function MiniPlayerRow({ p, club, right, sub }) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg bg-black/20 px-2.5 py-1.5 text-sm">
      <PlayerAvatar p={p} club={club} size={28} />
      <PosBadge pos={p.pos} />
      <div className="min-w-0 flex-1"><div className="truncate font-semibold text-slate-100">{p.name}</div><div className="truncate text-xs text-slate-500">{sub}</div></div>
      <span className="shrink-0 text-right">{right}</span>
    </div>
  );
}

function YoungTalents({ game, limit = 4 }) {
  const club = CLUB_BY_ID[game.clubId];
  const list = [...game.players[game.clubId]].filter((p) => p.age <= 22).sort((a, b) => (b.pa || b.ovr) - (a.pa || a.ovr)).slice(0, Math.max(1, limit));
  return (
    <div>
      <div className="mb-2 text-xs text-slate-400">Naše mladé talenty:</div>
      <div className="space-y-1.5">
        {list.map((p) => { const [lo, hi] = paEstimate(p); return <MiniPlayerRow key={p.id} p={p} club={club} sub={`${p.age} let · CA ${p.ovr}`} right={<span className="text-xs font-bold text-fuchsia-300">PA {lo === hi ? lo : `${lo}–${hi}`}</span>} />; })}
        {!list.length && <p className="text-sm text-slate-500">V kádru nemáme hráče do 22 let.</p>}
      </div>
    </div>
  );
}

function KeyPlayers({ game }) {
  const club = CLUB_BY_ID[game.clubId];
  const list = [...game.players[game.clubId]].sort((a, b) => b.ovr - a.ovr).slice(0, 4);
  return (
    <div>
      <div className="mb-2 text-xs text-slate-400">Zatím nepadl žádný gól. Naši klíčoví hráči:</div>
      <div className="space-y-1.5">
        {list.map((p) => <MiniPlayerRow key={p.id} p={p} club={club} sub={`${p.age} let · ${p.nat}`} right={<span className={`fm-display text-xl font-bold ${ovrTone(p.ovr)}`}>{p.ovr}</span>} />)}
      </div>
    </div>
  );
}

function RecentResultsCard({ game, className }) {
  const res = [];
  game.fixtures.forEach((round, ri) => round.forEach((f) => { if (f.played && (f.home === game.clubId || f.away === game.clubId)) res.push({ ...f, ri }); }));
  const recent = res.slice(-5).reverse();
  return (
    <DashCard className={className} title="Poslední výsledky" icon={Clock}>
      <div className="space-y-1.5">
        {recent.map((f) => {
          const home = f.home === game.clubId;
          const gf = home ? f.hg : f.ag; const ga = home ? f.ag : f.hg;
          const r = gf > ga ? 'V' : gf < ga ? 'P' : 'R';
          const o = CLUB_BY_ID[home ? f.away : f.home];
          return (
            <div key={f.id} className="flex items-center gap-2.5 rounded-lg bg-black/20 px-2.5 py-1.5 text-sm">
              <FormChips form={[r]} />
              <ClubBadge club={o} size="sm" />
              <span className="min-w-0 flex-1 truncate text-slate-200">{o.name}<span className="ml-1.5 text-xs text-slate-500">{home ? 'doma' : 'venku'} · {f.ri + 1}. k.</span></span>
              <span className="fm-display text-lg font-bold tabular-nums text-white">{gf}:{ga}</span>
            </div>
          );
        })}
      </div>
      {recent.length < 4 && <div className={recent.length ? 'mt-3' : ''}><YoungTalents game={game} limit={5 - recent.length} /></div>}
    </DashCard>
  );
}

function ScorersCard({ game, setTab, className }) {
  const list = topScorers(game, 5);
  return (
    <DashCard className={className} title="Střelci ligy" icon={Goal} right={<button type="button" onClick={() => setTab('liga')} className={linkCls}>Statistiky</button>}>
      {!list.length && <KeyPlayers game={game} />}
      <div className="space-y-1.5">
        {list.map((p, i) => {
          const c = CLUB_BY_ID[p.clubId]; const mine = p.clubId === game.clubId;
          return (
            <div key={p.id} className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm ${mine ? 'fm-acc-soft' : 'bg-black/20'}`}>
              <span className="w-4 text-xs font-bold text-slate-500">{i + 1}.</span>
              <PlayerAvatar p={p} club={c} size={28} />
              <div className="min-w-0 flex-1"><div className="truncate font-semibold text-slate-100">{p.name}</div><div className="truncate text-xs text-slate-500">{c.nick}</div></div>
              <span className="fm-display text-xl font-bold tabular-nums text-white">{p.goals}</span>
            </div>
          );
        })}
      </div>
    </DashCard>
  );
}

function Dashboard({ game, table, match, onPlay, onFixLineup, onNewSeason, onRead, onOffer, onPre, setTab, shownDate, openMsg }) {
  const pre = game.pre && game.pre.status === 'offer' && game.round === 0 && !game.seasonOver && !match;
  const om = openMsg || (() => setTab('schranka'));
  return (
    <div className="flex flex-col gap-3 lg:h-full">
      {pre && <div className="shrink-0"><PreseasonBanner game={game} onPre={onPre} /></div>}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12 lg:grid-rows-2">
        <NextMatchCard game={game} match={match} onPlay={onPlay} onFixLineup={onFixLineup} onNewSeason={onNewSeason} setTab={setTab} shownDate={shownDate} className="lg:col-span-7" />
        <LineupStatusCard game={game} setTab={setTab} className="lg:col-span-5" />
        <LeagueMiniCard game={game} table={table} setTab={setTab} className="lg:col-span-7" />
        <InboxFinanceCard game={game} openMsg={om} setTab={setTab} className="lg:col-span-5" />
      </div>
    </div>
  );
}

const INBOX_FILTERS = [{ value: 'vse', label: 'Vše' }, { value: 'akce', label: 'Čeká na mě' }, { value: 'kariera', label: 'Kariéra' }, { value: 'skaut', label: 'Skauting' }, { value: 'media', label: 'Média' }, { value: 'vedeni', label: 'Vedení' }, { value: 'liga', label: 'Soutěže' }, { value: 'zraneni', label: 'Zdravotní' }, { value: 'prestupy', label: 'Přestupy' }, { value: 'kadr', label: 'Kádr' }, { value: 'finance', label: 'Finance' }];
const needsAction = (m) => !!((m.job && m.job.status === 'pending') || (m.offer && m.offer.status === 'pending') || (m.press && m.press.status === 'pending') || (m.youthDec && m.youthDec.status === 'pending'));
const msgMatch = (m, f) => f === 'vse' || (f === 'akce' ? needsAction(m) : m.type === f || (f === 'prestupy' && m.type === 'nabidka'));

function ScoutView({ game, s }) {
  const oc = CLUB_BY_ID[s.opp]; const us = CLUB_BY_ID[game.clubId];
  const st = STYLES[s.style] || STYLES.bal;
  const rows = [['Brankář', 'gk'], ['Obrana', 'def'], ['Záloha', 'mid'], ['Útok', 'att'], ['Celkem', 'overall']];
  return (
    <div className="mt-4 space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-black/25 p-3">
        <ClubBadge club={us} size="md" /><span className="fm-display text-lg font-bold text-white">{us.nick}</span>
        <span className="text-sm text-slate-500">vs</span>
        <ClubBadge club={oc} size="md" /><span className="fm-display text-lg font-bold text-white">{oc.nick}</span>
        <span className="ml-auto text-right text-xs text-slate-400">{s.label}<br />{fmtDateCz(s.date, true)} · {s.home ? 'doma' : 'venku'}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatTile label="Rozestavení" value={s.formation} />
        <StatTile label="Herní styl" value={st.label} />
        <StatTile label="Tabulka" value={s.pos ? `${s.pos}. místo` : '—'} />
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3"><div className="text-xs text-slate-400">Forma</div><div className="mt-2">{s.form && s.form.length ? <FormChips form={s.form} /> : <span className="fm-display text-2xl font-bold text-white">—</span>}</div></div>
      </div>
      <div className="rounded-xl bg-black/20 p-3">
        <div className="mb-2 grid grid-cols-12 gap-2 text-xs font-semibold"><span className="col-span-5 text-right text-emerald-300">My</span><span className="col-span-2 text-center text-slate-500">síla</span><span className="col-span-5 text-sky-300">{oc.nick}</span></div>
        <div className="space-y-1.5">{rows.map(([l, k]) => <CompareRow key={k} label={l} a={s.ours[k] || 0} b={s.theirs[k] || 0} />)}</div>
        <p className="mt-2 text-center text-sm font-semibold text-slate-200">Verdikt skautů: {s.verdict}.</p>
      </div>
      {s.danger.length > 0 && (
        <div>
          <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">Nejnebezpečnější hráči</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {s.danger.map((p) => (
              <div key={p.id} className="flex items-center gap-2.5 rounded-xl bg-black/25 p-2.5">
                <PlayerAvatar p={p} club={oc} size={36} />
                <div className="min-w-0 flex-1"><div className="truncate font-semibold text-white">{p.name}</div><div className="text-xs text-slate-400">{p.age} let · OVR {p.ovr}{p.goals ? ` · ${p.goals} g.` : ''}</div></div>
                <PosBadge pos={p.pos} />
              </div>
            ))}
          </div>
        </div>
      )}
      <div>
        <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">Doporučení skautů</div>
        <ul className="space-y-1.5">{s.tips.map((x) => <li key={x} className="flex gap-2 text-sm text-slate-200"><Binoculars className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />{x}</li>)}</ul>
      </div>
    </div>
  );
}

function PressView({ m, onPress }) {
  const pr = m.press;
  return (
    <div className="mt-5 rounded-xl border border-pink-400/30 bg-pink-500/10 p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-pink-200"><Mic className="h-4 w-4" />{pr.status === 'pending' ? 'Vyber odpověď' : pr.status === 'answered' ? 'Tvoje odpověď' : 'Na otázku jsi neodpověděl včas'}</div>
      <div className="space-y-2">
        {pr.opts.map((o, i) => {
          const picked = pr.pick === i;
          if (pr.status !== 'pending' && !picked) return null;
          return (
            <button key={o.tone} type="button" disabled={pr.status !== 'pending'} onClick={() => onPress(m.id, i)} className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors disabled:cursor-default ${picked ? 'border-pink-300/60 bg-pink-500/15' : 'border-white/10 bg-black/25 hover:border-pink-300/50 hover:bg-pink-500/10'}`}>
              <span className="fm-display grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-sm font-bold text-white">{i + 1}</span>
              <span className="min-w-0"><span className="block text-xs font-semibold uppercase tracking-wide text-pink-200">{o.tone}</span><span className="block text-sm text-white">„{o.t}“</span></span>
            </button>
          );
        })}
      </div>
      {pr.status === 'answered' && pr.eff && <div className="mt-3 text-sm text-slate-300">Dopad: morálka týmu <b className={pr.eff.mor >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{signed(pr.eff.mor)}</b> · důvěra vedení <b className={pr.eff.board >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{signed(pr.eff.board)}</b>{pr.eff.promise ? ' · média tě budou po zápase brát za slovo' : ''}</div>}
      {pr.status === 'expired' && <div className="text-sm text-slate-400">Zápas už se odehrál.</div>}
    </div>
  );
}

function MedView({ game, med }) {
  const p = [...game.players[game.clubId], ...(game.players[game.reserveId] || [])].find((x) => x.id === med.pid);
  if (!p) return null;
  const healthy = !(p.injDays > 0) && !(p.injury > 0);
  return (
    <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-rose-400/25 bg-rose-500/10 p-4">
      <PlayerAvatar p={p} club={CLUB_BY_ID[game.clubId]} size={48} />
      <div className="min-w-0 flex-1"><div className="font-semibold text-white">{p.name}</div><div className="text-xs text-slate-400">{POS_LABEL[p.pos]} · {p.age} let · OVR {p.ovr}</div></div>
      <div className="text-right text-sm">
        {healthy ? <span className="font-semibold text-emerald-300">Zdravý, k dispozici</span> : (
          <>
            <div className="font-semibold text-rose-200">{p.injType || 'zranění'}</div>
            <div className="text-xs text-slate-400">ještě {injLabel(p)}{p.injDays > 0 ? ` · návrat ${fmtDateCz(addDays(game.date, p.injDays), true)}` : ''}</div>
          </>
        )}
      </div>
    </div>
  );
}

function OfferView({ game, m, onOffer, onNegotiate }) {
  const o = m.offer;
  const p = game.players[game.clubId].find((x) => x.id === o.playerId);
  const buyer = CLUB_BY_ID[o.clubId];
  const st = { accepted: 'Nabídka přijata, hráč odešel.', declined: 'Nabídku jsi odmítl.', expired: 'Nabídka vypršela.', withdrawn: 'Klub od jednání odstoupil.' };
  const round10k = (v) => Math.round(v / 10000) * 10000;
  return (
    <div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-4">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        {p && <PlayerAvatar p={p} club={CLUB_BY_ID[game.clubId]} size={44} />}
        <div className="min-w-0 flex-1">{p ? <><div className="font-semibold text-white">{p.name}</div><div className="text-xs text-slate-400">OVR {p.ovr} · hodnota {fmtMoney(p.value)} · plat {fmtMoney(p.wage)}/týden</div></> : <div className="text-sm text-slate-400">Hráč už v kádru není.</div>}</div>
        <div className="text-right">
          <div className="flex items-center justify-end gap-1.5 text-xs text-slate-300">{buyer && <ClubBadge club={buyer} size="sm" />}{buyer ? buyer.nick : ''}</div>
          <div className="fm-display text-2xl font-bold text-emerald-300">{fmtMoney(o.amount)}</div>
          {o.expDate && o.status === 'pending' && <div className="text-xs text-slate-400">platí do {fmtDateCz(o.expDate, true)}</div>}
        </div>
      </div>
      {o.note && <p className="mb-3 rounded-lg bg-black/25 px-3 py-2 text-sm text-amber-100">{o.note}</p>}
      {o.status === 'pending' && p ? (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => onOffer(m.id, true)} className={btnPrimary}><Check className="h-4 w-4" />Přijmout {fmtMoney(o.amount)}</button>
            <button type="button" onClick={() => onOffer(m.id, false)} className={btnGhost}><X className="h-4 w-4" />Odmítnout</button>
          </div>
          {(o.neg || 0) < 2 && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="flex items-center gap-1 font-semibold text-amber-200"><Handshake className="h-4 w-4" />Vyjednat vyšší částku:</span>
              {[0.1, 0.25, 0.5].map((x) => <button key={x} type="button" onClick={() => onNegotiate(m.id, x)} className="rounded-lg border border-amber-400/40 px-2.5 py-1 text-xs font-semibold text-amber-100 hover:bg-amber-400/15">+{Math.round(x * 100)} % ({fmtMoney(round10k(o.amount * (1 + x)))})</button>)}
            </div>
          )}
        </div>
      ) : <span className="text-sm font-semibold text-slate-300">{st[o.status] || ''}</span>}
    </div>
  );
}

/* ---- Kariéra: nabídka trenérského místa ---- */
const NAT_EXTRA = { BRA: 'Brazílie', FRA: 'Francie', SEN: 'Senegal', NGA: 'Nigérie', POR: 'Portugalsko', GHA: 'Ghana', CIV: 'Pobřeží slonoviny', ARG: 'Argentina', COL: 'Kolumbie', MAR: 'Maroko', NED: 'Nizozemsko', ESP: 'Španělsko', CMR: 'Kamerun', MLI: 'Mali' };
const natLabel = (c) => NAT_NAME[c] || NAT_EXTRA[c] || countryName(c) || c;
function JobOfferView({ game, m, onJob }) {
  const J = m.job;
  const [sure, setSure] = useState(false);
  const c = CLUB_BY_ID[J.clubId];
  if (!c) return null;
  const L = LEAGUE_BY_ID[J.lg];
  const cur = CLUB_BY_ID[game.clubId];
  const foreign = clubNation(J.clubId) !== userNation(game);
  const st = { accepted: J.now ? 'Nabídku jsi přijal a převzal jsi nový tým.' : 'Nabídku jsi přijal – do nového klubu nastoupíš po skončení sezóny.', declined: 'Nabídku jsi odmítl a zůstáváš v klubu.', expired: 'Nabídka už neplatí.' };
  const rows = [
    ['Soutěž', `${L ? L.full : ''}${foreign ? ` · ${countryName(clubNation(J.clubId))}` : ''}`, Trophy],
    ['Očekávání vedení', `${J.exp.label} (alespoň ${J.exp.target}. místo)`, Flag],
    ['Pokladna klubu', fmtMoney(J.cash), Landmark],
    ['Přestupový rozpočet', `≈ ${fmtMoney(J.tb)}`, Wallet],
    ['Mzdový rozpočet', `≈ ${fmtMoney(J.wb)} týdně`, Coins],
    ['Smlouva', `${J.years} sezóny`, Handshake],
  ];
  return (
    <div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-4" aria-label="Nabídka trenérského místa">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <ClubBadge club={c} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="fm-display truncate text-2xl font-bold leading-tight text-white">{c.name}</div>
          <div className="text-xs text-slate-400">{c.stadium || ''} · prestiž klubu <b className="text-slate-200">{J.pr}</b> (nyní {clubPrestige(game, game.clubId)})</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-400">Plat trenéra</div>
          <div className="fm-display text-2xl font-bold text-emerald-300">{fmtMoney(J.wage)}</div>
          <div className="text-xs text-slate-400">týdně · nyní {fmtMoney(J.cur || 0)}</div>
        </div>
      </div>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {rows.map(([k, v, Icon]) => (
          <div key={k} className="rounded-lg bg-black/25 px-2.5 py-1.5"><div className="flex items-center gap-1.5 text-xs text-slate-400"><Icon className="h-3.5 w-3.5 shrink-0 text-amber-300/80" />{k}</div><div className="text-sm font-semibold text-white">{v}</div></div>
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-300">{J.now ? 'Sezóna skončila – po přijetí převezmeš tým okamžitě a novou sezónu zahájíš v novém klubu.' : `Po přijetí dovedeš ${cur ? cur.name : 'současný tým'} do konce sezóny a v létě nastoupíš do nového klubu.${J.expDate ? ` Nabídka platí do ${fmtDateCz(J.expDate, true)}.` : ''}`}</p>
      {J.status === 'pending' ? (
        sure ? (
          <div className="mt-3 rounded-lg border border-amber-400/40 bg-black/30 p-3 text-sm">
            <p className="text-amber-100">Opravdu chceš {J.now ? `okamžitě opustit ${cur ? cur.name : 'klub'} a převzít ${c.name}` : `po sezóně odejít do klubu ${c.name}`}? Kádr, rozpočty, B-tým i akademie se přepnou na nový klub.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => { setSure(false); onJob(m.id, true); }} className={btnPrimary}><Check className="h-4 w-4" />Ano, podepsat smlouvu</button>
              <button type="button" onClick={() => setSure(false)} className={btnGhost}>Zpět</button>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => setSure(true)} className={btnPrimary}><Check className="h-4 w-4" />Přijmout nabídku</button>
            <button type="button" onClick={() => onJob(m.id, false)} className={btnGhost}><X className="h-4 w-4" />Odmítnout a zůstat</button>
          </div>
        )
      ) : <p className="mt-3 text-sm font-semibold text-slate-300">{st[J.status] || ''}</p>}
    </div>
  );
}
/* ---- Skauting: report s odhadem atributů ---- */
const fmtRange = (x) => (x[0] === x[1] ? `${x[0]}` : `${x[0]}–${x[1]}`);
function ScoutRecChip({ rec }) {
  const R = SC_REC[rec.lvl] || SC_REC[1];
  return <span className={`inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-xs font-bold ring-1 ${R.cls}`}>{R.label}</span>;
}
function ScoutReportView({ game, r, onBuy, onDismiss, locked }) {
  const e = r.entry; const p = e.player;
  const est = r.est;
  const open = r.status === 'new' || r.status === 'seen';
  const youth = p.age <= YAGE.U21 && !e.loan;
  const cat = youth ? ycatOfAge(p.age) : null;
  const club = e.clubId ? CLUB_BY_ID[e.clubId] : null;
  const st = { bought: 'Hráč už je v klubu.', expired: 'Report je starý – hráč už není k dispozici za těchto podmínek.', gone: 'Hráč mezitím změnil klub.', dismissed: 'Report jsi odložil.' };
  return (
    <div className="mt-4 space-y-3" aria-label={`Skautský report – ${p.name}`}>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-cyan-400/25 bg-cyan-500/5 p-3">
        <PlayerAvatar p={p} club={club || CLUB_BY_ID[game.clubId]} size={52} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><PosBadge pos={p.pos} /><span className="fm-display truncate text-xl font-bold text-white">{p.name}</span><ScoutRecChip rec={r.rec} /></div>
          <div className="mt-0.5 text-xs text-slate-400">{p.age} let · {natLabel(p.nat)} · {e.sourceName}{e.loan ? ' · hostování' : ''}</div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-lg bg-black/30 px-3 py-1"><div className="text-[11px] text-slate-400">CA (odhad)</div><div className="fm-display text-xl font-bold text-white">{fmtRange(est.ca)}</div></div>
          <div className="rounded-lg bg-black/30 px-3 py-1"><div className="text-[11px] text-slate-400">Potenciál</div><div className="fm-display text-xl font-bold text-fuchsia-300">{fmtRange(est.pa)}</div></div>
        </div>
      </div>
      <p className="rounded-lg bg-black/25 px-3 py-2 text-sm text-slate-200"><b className="text-white">Doporučení skauta: {r.rec.label}.</b> {r.rec.why}</p>
      <div className="grid gap-2 sm:grid-cols-3">
        {ATTR_GROUPS.map((gr) => (
          <div key={gr.label} className="rounded-lg bg-black/20 p-2">
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{gr.label}</div>
            {gr.items.map(([k, lbl]) => {
              const [lo, hi] = est.a[k] || [0, 0];
              return (
                <div key={k} className="flex items-center gap-2 py-0.5 text-xs">
                  <span className="w-24 shrink-0 truncate text-slate-300">{lbl}</span>
                  <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800"><span className="absolute inset-y-0 rounded-full bg-cyan-400/70" style={{ left: `${(lo / ATTR_MAX) * 100}%`, width: `${Math.max(2, ((hi - lo) / ATTR_MAX) * 100)}%` }} /></span>
                  <span className={`w-12 shrink-0 rounded px-1 text-right font-bold tabular-nums ${attrCls(Math.round((lo + hi) / 2))}`}>{fmtRange([lo, hi])}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-lg bg-black/25 px-2.5 py-1 text-slate-300">{e.loan ? 'Poplatek za hostování' : 'Cena'}: <b className="text-white">{e.price ? fmtMoney(e.price) : 'zdarma'}</b></span>
        <span className="rounded-lg bg-black/25 px-2.5 py-1 text-slate-300">Plat: <b className="text-white">{fmtMoney(p.wage)}</b> týdně{e.loan ? ` (${e.loan.share} %)` : ''}</span>
        <span className="text-xs text-slate-500">Skaut {r.scout} · {r.date ? fmtDateCz(r.date, true) : ''} · odhady ±{est.w}</span>
      </div>
      {open ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={locked} onClick={() => onBuy(r.id, 'A')} className={btnPrimary}><UserPlus className="h-4 w-4" />{e.loan ? `Přivést na hostování${e.price ? ` (${fmtMoney(e.price)})` : ''}` : `Koupit do A-týmu${e.price ? ` (${fmtMoney(e.price)})` : ''}`}</button>
          {youth && <button type="button" disabled={locked} onClick={() => onBuy(r.id, 'Y')} className={btnGhost}><GraduationCap className="h-4 w-4" />Do akademie ({cat})</button>}
          <button type="button" onClick={() => onDismiss(r.id)} className={btnGhost}><X className="h-4 w-4" />Odložit</button>
        </div>
      ) : <p className="text-sm font-semibold text-slate-400">{st[r.status] || ''}</p>}
    </div>
  );
}

function InboxScreen({ game, onRead, onOffer, onNegotiate, onPress, onYouthDec, onJob, onScout, onScoutDismiss, locked, sel, setSel }) {
  const [filter, setFilter] = useState('vse');
  const list = game.inbox.filter((m) => msgMatch(m, filter));
  const cur = game.inbox.find((m) => m.id === sel) || list[0] || null;
  const open = (m) => { setSel(m.id); if (!m.read) onRead(m.id); };
  const t = cur ? MSG_TYPES[cur.type] || MSG_TYPES.liga : null;
  const pending = game.inbox.filter(needsAction).length;
  return (
    <div className="grid grid-cols-1 gap-3 lg:h-full lg:grid-cols-12 lg:grid-rows-1">
      <section className={`${cardCls} flex min-h-0 min-w-0 flex-col p-3 lg:col-span-5 xl:col-span-4`}>
        <div className="fm-scroll mb-2 flex gap-1 overflow-x-auto pb-1">
          {INBOX_FILTERS.map((f) => <button key={f.value} type="button" onClick={() => setFilter(f.value)} className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold ${filter === f.value ? 'fm-acc-bg' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}>{f.label}{f.value === 'akce' && pending > 0 ? ` (${pending})` : ''}</button>)}
        </div>
        <div className="fm-scroll min-h-0 flex-1 overflow-y-auto pr-1" style={{ minHeight: 200 }}>
          {!list.length && <p className="py-8 text-center text-sm text-slate-500">Žádné zprávy v této kategorii.</p>}
          {list.map((m) => {
            const mt = MSG_TYPES[m.type] || MSG_TYPES.liga; const Icon = mt.icon;
            const on = cur && cur.id === m.id;
            const need = needsAction(m);
            return (
              <button key={m.id} type="button" onClick={() => open(m)} className={`mb-1 flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left ${on ? 'fm-nav-on' : 'hover:bg-white/5'}`}>
                <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${mt.cls}`}><Icon className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1"><span className={`block truncate text-sm ${m.read ? 'text-slate-300' : 'font-bold text-white'}`}>{m.title}</span><span className="block truncate text-xs text-slate-500">{mt.label} · {m.date ? fmtDateCz(m.date, true) : `${seasonLabel(m.season)} · ${m.round + 1}. kolo`}</span></span>
                {need ? <span className="shrink-0 rounded-md bg-amber-400/15 px-1.5 py-0.5 text-xs font-semibold text-amber-300">{m.press ? 'Odpověz' : 'Rozhodni'}</span> : !m.read && <span className="fm-acc-bg mt-2 h-2 w-2 shrink-0 rounded-full" />}
              </button>
            );
          })}
        </div>
      </section>
      <section className={`${cardCls} fm-scroll min-h-0 min-w-0 p-5 lg:col-span-7 lg:overflow-y-auto xl:col-span-8`}>
        {!cur ? <p className="py-10 text-center text-slate-500">Vyber zprávu vlevo.</p> : (
          <>
            <div className="flex items-start gap-3 border-b border-white/10 pb-4">
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${t.cls}`}><t.icon className="h-5 w-5" /></span>
              <div className="min-w-0"><h2 className="fm-display text-2xl font-bold leading-tight text-white">{cur.title}</h2><div className="mt-0.5 text-xs text-slate-400">Od: {t.label} · {cur.date ? fmtDateCz(cur.date) : `${seasonLabel(cur.season)} · ${cur.round + 1}. kolo`}</div></div>
            </div>
            {cur.scout ? <ScoutView game={game} s={cur.scout} /> : <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-slate-200">{cur.body}</p>}
            {cur.press && <PressView m={cur} onPress={onPress} />}
            {cur.med && <MedView game={game} med={cur.med} />}
            {cur.offer && <OfferView game={game} m={cur} onOffer={onOffer} onNegotiate={onNegotiate} />}
            {cur.youthDec && <YouthDecView game={game} m={cur} onDec={onYouthDec} />}
            {cur.job && <JobOfferView game={game} m={cur} onJob={onJob} />}
            {cur.sreport && (() => { const r = game.scouting && game.scouting.reports.find((x) => x.id === cur.sreport); return r ? <ScoutReportView game={game} r={r} locked={locked} onBuy={onScout} onDismiss={onScoutDismiss} /> : <p className="mt-3 text-xs text-slate-500">Report už není k dispozici.</p>; })()}
          </>
        )}
      </section>
    </div>
  );
}

function BalanceChart({ fin }) {
  const pts = fin.map((f) => f.balance);
  if (pts.length < 2) return <div className="grid h-32 place-items-center text-sm text-slate-500">Graf se zobrazí po několika kolech.</div>;
  const W = 600; const H = 140;
  const lo = Math.min(...pts, 0); const hi = Math.max(...pts, 1);
  const x = (i) => (i / (pts.length - 1)) * W; const y = (v) => H - 8 - ((v - lo) / (hi - lo || 1)) * (H - 16);
  const line = pts.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-36 w-full" preserveAspectRatio="none" role="img" aria-label="Vývoj pokladny">
      <defs><linearGradient id="fm-bal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--acc)" stopOpacity=".45" /><stop offset="1" stopColor="var(--acc)" stopOpacity="0" /></linearGradient></defs>
      {lo < 0 && <line x1="0" x2={W} y1={y(0)} y2={y(0)} stroke="#f43f5e" strokeDasharray="4 4" strokeWidth="1" />}
      <path d={`${line} L${W} ${H} L0 ${H} Z`} fill="url(#fm-bal)" />
      <path d={line} fill="none" stroke="var(--acc)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function BudgetCard({ game, act, className }) {
  const b = game.budget;
  const [w, setW] = useState(b ? b.wage : 0);
  useEffect(() => { if (b) setW(b.wage); }, [b ? b.wage : 0, b ? b.transfer : 0]);
  if (!b) return null;
  const { lo, hi, weeks, bill } = wageBudgetRange(game);
  const val = clamp(w, lo, hi);
  const tr = Math.max(0, Math.round(b.transfer - (val - b.wage) * weeks));
  const changed = Math.abs(val - b.wage) >= 100;
  const tw = transferWindow(game);
  const step = Math.max(100, Math.round((hi - lo) / 200 / 100) * 100);
  return (
    <DashCard className={className} title="Rozpočty" icon={PiggyBank} right={<span className={`flex items-center gap-1 text-xs font-semibold ${tw.open ? 'text-emerald-300' : 'text-slate-400'}`}>{tw.open ? <Hourglass className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}{tw.open ? 'Přestupní okno otevřené' : 'Okno zavřené'}</span>}>
      <div className="grid grid-cols-2 gap-2">
        <StatTile label="Přestupový rozpočet" value={fmtMoney(tr)} tone="text-sky-300" sub={changed ? `teď ${fmtMoney(b.transfer)}` : 'na přestupní částky'} />
        <StatTile label="Mzdový rozpočet" value={fmtMoney(val)} tone="text-amber-300" sub={`týdně · ≈ ${fmtMoney(val * 4.33)} měsíčně`} />
      </div>
      <div className="mt-4">
        <div className="mb-1 flex justify-between text-xs text-slate-400"><span>← víc na přestupy</span><span>víc na platy →</span></div>
        <input type="range" min={lo} max={hi} step={step} value={val} onChange={(e) => setW(+e.target.value)} disabled={hi <= lo} aria-label="Rozdělení peněz mezi přestupový a mzdový rozpočet" className="w-full" style={{ accentColor: 'var(--acc)' }} />
        <div className="mt-2">
          <div className="flex justify-between text-xs"><span className="text-slate-400">Vyplácené mzdy {fmtMoney(bill)} · volno</span><b className={val - bill < 0 ? 'text-rose-300' : 'text-emerald-300'}>{fmtMoney(val - bill)} týdně</b></div>
          <div className="mt-1"><Bar value={Math.min(100, (bill / Math.max(1, val)) * 100)} cls={bill > val ? 'bg-rose-500' : 'bg-amber-400'} /></div>
        </div>
        <div className="mt-3 flex gap-2">
          <button type="button" disabled={!changed} onClick={() => act((g) => setWageBudget(g, val))} className={`${btnPrimary} flex-1`}><SlidersHorizontal className="h-4 w-4" />Potvrdit rozdělení</button>
          {changed && <button type="button" onClick={() => setW(b.wage)} className={btnGhost}>Zpět</button>}
        </div>
      </div>
      <div className="mt-4">
        <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">Nejvyšší platy v kádru</div>
        <div className="space-y-1">
          {[...game.players[game.clubId]].sort((a, x) => x.wage - a.wage).slice(0, 3).map((p) => (
            <div key={p.id} className="flex items-center gap-2 rounded-lg bg-black/20 px-2 py-1.5 text-sm"><PosBadge pos={p.pos} /><span className="min-w-0 flex-1 truncate text-slate-200">{p.name}</span><span className="tabular-nums text-xs text-slate-400">OVR {p.ovr}</span><b className="w-24 text-right tabular-nums text-amber-300">{fmtMoney(p.wage)}</b></div>
          ))}
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-500">Převodní poměr: 1 Kč týdenní mzdy = {weeks} Kč přestupového rozpočtu (zbývá {weeks} týdnů sezóny). {tw.text} Z prodejů hráčů se do přestupového rozpočtu vrací 75 %.</p>
    </DashCard>
  );
}

function ManagerCard({ game, act, className }) {
  const mg = game.manager || { name: game.managerName, nat: 'CZE', spec: 'taktik' };
  const s = specOf(game); const Icon = s.icon;
  const coh = Math.round(game.souhra ?? 60); const ci = cohInfo(coh);
  return (
    <DashCard className={className} title="Profil trenéra" icon={UserRound}>
      <div className="flex items-center gap-3">
        <span className="fm-acc-bg fm-display grid h-14 w-14 shrink-0 place-items-center rounded-full text-xl font-bold">{initials(mg.name)}</span>
        <div className="min-w-0"><div className="fm-display truncate text-2xl font-bold leading-tight text-white">{mg.name}</div><div className="text-sm text-slate-400">{NAT_NAME[mg.nat] || mg.nat} · v klubu od {seasonLabel(((mg.clubs || []).slice(-1)[0] || { from: 1 }).from)}</div></div>
      </div>
      {mg.rep !== undefined && (() => {
        const ri = repInfo(mg.rep);
        return (
          <div className="mt-3 rounded-xl bg-black/25 p-3" aria-label="Reputace trenéra">
            <div className="flex items-center justify-between text-xs"><span className="text-slate-400">Reputace trenéra</span><span className={`font-semibold ${ri.cls}`}>{ri.label} · {Math.round(mg.rep)}</span></div>
            <div className="mt-1"><Bar value={mg.rep} cls={ri.bar} /></div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <div><div className="text-slate-400">Plat trenéra</div><div className="font-semibold text-white">{fmtMoney(mg.wage || 0)} týdně</div></div>
              <div><div className="text-slate-400">Prestiž klubu</div><div className="font-semibold text-white">{clubPrestige(game, game.clubId)} / 100</div></div>
            </div>
            {game.jobMove && CLUB_BY_ID[game.jobMove.clubId] && <div className="mt-2 rounded-lg bg-amber-500/15 px-2 py-1.5 text-xs text-amber-100">Po sezóně přebíráš klub {CLUB_BY_ID[game.jobMove.clubId].name}.</div>}
            <p className="mt-1.5 text-xs text-slate-500">Reputace roste s úspěchy – umístění vůči očekávání, postupy, tituly, poháry a průměrná známka týmu. S vyšší reputací přicházejí nabídky z vyšších soutěží.</p>
          </div>
        );
      })()}
      <div className="mt-3 rounded-xl bg-black/25 p-3">
        <div className={`flex items-center gap-2 font-semibold ${s.tone}`}><Icon className="h-4 w-4" />{s.label}</div>
        <ul className="mt-1.5 space-y-1 text-xs text-slate-300">{s.perks.map((x) => <li key={x} className="flex gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />{x}</li>)}</ul>
      </div>
      {mg.legacy && (
        <div className="mt-3">
          <div className="mb-1.5 text-xs text-slate-400">Kariéra začala před zavedením specializací. Jednou si ji můžeš zvolit:</div>
          <div className="flex flex-wrap gap-1.5">{Object.entries(MGR_SPECS).map(([k, x]) => <button key={k} type="button" onClick={() => act((g) => setManagerSpec(g, k))} className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${mg.spec === k ? 'fm-acc-bg' : 'bg-white/5 text-slate-200 hover:bg-white/10'}`}>{x.label}</button>)}</div>
        </div>
      )}
      <div className="mt-3">
        <div className="flex justify-between text-xs"><span className="text-slate-400">Taktická souhra týmu</span><span className="font-semibold text-slate-200">{ci.label} · {coh} %</span></div>
        <div className="mt-1"><Bar value={coh} cls={ci.bar} /></div>
        <p className="mt-1.5 text-xs text-slate-500">Souhra roste tréninkem a odehranými zápasy. Klesá po změně rozestavení a s každou novou posilou. Vyšší souhra znamená lepší výkon na hřišti.</p>
      </div>
    </DashCard>
  );
}

function ClubScreen({ game, setTab, act }) {
  const club = CLUB_BY_ID[game.clubId];
  const squad = game.players[game.clubId];
  const value = squad.reduce((s, p) => s + p.value, 0);
  const bi = boardInfo(game.board);
  const exp = game.expect;
  const sf = game.sfin && game.sfin.season === game.season ? game.sfin : { sponsor: 0, tv: 0, gate: 0, wages: 0, tin: 0, tout: 0 };
  const cups = game.finances.filter((f) => f.season === game.season && f.euro).reduce((s, f) => s + (f.sponsor || 0) + (f.tv || 0) + (f.gate || 0), 0);
  const net = sf.tin - sf.tout;
  const rc = game.reserveId ? CLUB_BY_ID[game.reserveId] : null;
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
      <section className="fm-card-hero flex flex-wrap items-center gap-5 rounded-2xl p-6 md:col-span-2 xl:col-span-12">
        <ClubBadge club={club} size="xxl" />
        <div className="min-w-0 flex-1">
          <div className="fm-display text-4xl font-bold leading-none text-white">{club.name}</div>
          <div className="mt-1 text-sm text-white/80">{club.stadium || 'Domácí stadion'} · {LEAGUE_BY_ID[userLeague(game)].full}</div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-white/80">
            <span className="flex items-center gap-1.5 rounded-md bg-black/25 px-2 py-1"><span className="h-3 w-3 rounded-sm border border-white/40" style={{ background: club.color }} /><span className="h-3 w-3 rounded-sm border border-white/40" style={{ background: club.color2 }} />Klubové barvy</span>
            <span className="rounded-md bg-black/25 px-2 py-1">Trenér: {game.managerName} ({specOf(game).label})</span>
            <span className="rounded-md bg-black/25 px-2 py-1">Kádr: {squad.length} hráčů</span>
            {rc && <span className="rounded-md bg-black/25 px-2 py-1">B-tým: {rc.name} · {LEAGUE_BY_ID[game.clubs[rc.id].lg].short}</span>}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:w-80">
          <StatTile label="Pokladna" value={fmtMoney(game.balance)} tone={game.balance < 0 ? 'text-rose-400' : 'text-emerald-300'} />
          <StatTile label="Hodnota kádru" value={fmtMoney(value)} />
        </div>
      </section>
      <BudgetCard game={game} act={act} className="md:col-span-2 xl:col-span-5" />
      <DashCard className="md:col-span-2 xl:col-span-7" title="Hospodaření sezóny" icon={ChartLine} right={<span className="text-xs text-slate-400">vývoj pokladny po kolech</span>}>
        <BalanceChart fin={game.finances} />
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <StatTile label="Sponzoři" value={fmtMoney(sf.sponsor)} tone="text-emerald-300" />
          <StatTile label="TV práva" value={fmtMoney(sf.tv)} tone="text-emerald-300" />
          <StatTile label="Vstupné" value={fmtMoney(sf.gate)} tone="text-emerald-300" />
          <StatTile label="Poháry a turnaje" value={fmtMoney(cups)} tone="text-emerald-300" />
          <StatTile label="Mzdy" value={sf.wages ? `−${fmtMoney(sf.wages)}` : fmtMoney(0)} tone="text-rose-300" />
          <StatTile label="Přestupy (saldo)" value={fmtMoney(net)} tone={net < 0 ? 'text-rose-300' : 'text-emerald-300'} />
        </div>
        <p className="mt-2 text-xs text-slate-500">Mzdy se vyplácejí každé pondělí, sponzoři a TV platí vždy 1. dne v měsíci, vstupné přichází po každém domácím zápase. Prémie za umístění se vyplácí po sezóně.</p>
      </DashCard>
      <ManagerCard game={game} act={act} className="xl:col-span-4" />
      <DashCard className="xl:col-span-4" title="Vedení klubu" icon={Landmark}>
        <div className="flex items-center justify-between text-sm"><span className="text-slate-400">Důvěra</span><span className={`font-bold ${bi.cls}`}>{bi.label} · {Math.round(game.board)} %</span></div>
        <div className="mt-2"><Bar value={game.board} cls={bi.bar} h="h-3" /></div>
        <div className={`mt-3 inline-flex w-fit items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${exp.tone}`}><Flag className="h-3 w-3" />Očekávání: {exp.label}</div>
        <p className="mt-3 text-sm text-slate-400">Při poklesu důvěry na nulu tě vedení odvolá. Důvěru ovlivňují výsledky vůči síle soupeře, pozice v tabulce, poháry, stav financí i tvoje slova na tiskových konferencích.</p>
      </DashCard>
      <DashCard className="md:col-span-2 xl:col-span-4" title="Historie kariéry" icon={Crown}>
        {!game.history.length && <p className="text-sm text-slate-500">První sezóna právě probíhá.</p>}
        <div className="space-y-1.5">
          {game.history.slice().reverse().map((h) => (
            <div key={h.season} className="flex items-center justify-between rounded-lg bg-black/20 px-2.5 py-1.5 text-sm"><span className="min-w-0 truncate text-slate-400">{seasonLabel(h.season)} · {h.club && CLUB_BY_ID[h.club] ? `${CLUB_BY_ID[h.club].nick} · ` : ''}{h.league}</span><b className="text-white">{h.pos}. místo · {h.pts} b.{h.move === 'up' ? ' ↑' : h.move === 'down' ? ' ↓' : ''}</b></div>
          ))}
          {(game.cupHist || []).slice().reverse().map((h) => (
            <div key={`c${h.season}`} className="flex items-center justify-between rounded-lg bg-black/20 px-2.5 py-1.5 text-sm"><span className="text-slate-400">{seasonLabel(h.season)} · {EURO_COMPS[h.comp] ? EURO_COMPS[h.comp].short : 'Poháry'}</span><b className="text-white">{h.result}</b></div>
          ))}
        </div>
        <button type="button" onClick={() => setTab('prestupy')} className={`${btnGhost} mt-3 w-full`}><ArrowLeftRight className="h-4 w-4" />Přestupový trh</button>
      </DashCard>
    </div>
  );
}

function CompSwitch({ tab, setTab }) {
  return <div className="mb-4 max-w-md"><Segmented options={[{ value: 'liga', label: 'Liga a rozpis' }, { value: 'pohary', label: 'Evropské poháry' }]} value={tab} onChange={setTab} /></div>;
}

/* ==========================================================================
   KÁDR A TAKTIKA
   ========================================================================== */

function PitchSlot({ slot, player, index, selected, onClick, locked }) {
  const out = player && player.pos !== slot.pos;
  const unavailable = player && !isAvailable(player);
  const eff = player ? Math.round(effRating(player, slot.pos)) : null;
  return (
    <button
      type="button"
      onClick={() => onClick(index)}
      disabled={locked}
      className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-transform focus:outline-none ${selected ? 'z-10 scale-110' : 'hover:scale-105'}`}
      style={{ left: `${slot.x}%`, top: `${slot.y}%`, width: 76 }}
      aria-label={player ? `${slot.pos}: ${player.name}` : `Prázdná pozice ${slot.pos}`}
    >
      <span
        className={`fm-display relative grid h-11 w-11 place-items-center rounded-full border-2 text-base font-bold shadow-lg ${player ? 'bg-slate-950/90 text-white' : 'border-dashed bg-slate-950/40 text-white/70'} ${selected ? 'ring-4 ring-white/80' : ''}`}
        style={{ borderColor: unavailable ? '#f43f5e' : out ? '#fbbf24' : POS_RING[slot.pos] }}
      >
        {player ? eff : slot.pos}
        {(out || unavailable) && <span className={`absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full ${unavailable ? 'bg-rose-500' : 'bg-amber-400'} text-slate-950`}><AlertTriangle className="h-2.5 w-2.5" /></span>}
      </span>
      {player && (
        <span className="mt-1 w-full rounded-md bg-slate-950/80 px-1 py-0.5 text-center">
          <span className="block truncate text-xs font-semibold text-white">{surname(player.name)}</span>
          <span className="mt-0.5 block"><Bar value={player.fitness} cls={fitTone(player.fitness)} h="h-1" track="bg-slate-700" /></span>
        </span>
      )}
      {!player && <span className="mt-1 rounded bg-slate-950/70 px-1.5 text-xs text-white/70">volno</span>}
    </button>
  );
}

function FormationEditor({ game, act, locked, selSlot, onSlotClick, byId, size, dropSlot }) {
  const ref = useRef(null);
  const [drag, setDrag] = useState(null);
  const slots = fslots(game.formation);
  const toPct = (e) => {
    const r = ref.current.getBoundingClientRect();
    return { x: clamp(((e.clientX - r.left) / r.width) * 100, 4, 96), y: clamp(((e.clientY - r.top) / r.height) * 100, 8, 79) };
  };
  const down = (e, i) => {
    if (locked) return;
    if (i === 0) { onSlotClick(0); return; }
    e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* starší prohlížeče */ }
    const p = toPct(e);
    setDrag({ i, x: slots[i].x, y: slots[i].y, sx: p.x, sy: p.y, moved: false });
  };
  const move = (e) => {
    if (!drag) return;
    const p = toPct(e);
    const moved = drag.moved || Math.hypot(p.x - drag.sx, p.y - drag.sy) > 2;
    setDrag({ ...drag, x: moved ? p.x : drag.x, y: moved ? p.y : drag.y, moved });
  };
  const up = () => {
    if (!drag) return;
    const d = drag;
    setDrag(null);
    if (d.moved) act((g) => { moveSlot(g, d.i, d.x, d.y); });
    else onSlotClick(d.i);
  };
  const bgClick = (e) => {
    if (locked || drag || selSlot === null || selSlot === 0 || e.target !== e.currentTarget) return;
    const p = toPct(e);
    const i = selSlot;
    act((g) => { moveSlot(g, i, p.x, p.y); });
  };
  const ZL = ['brankář', 'obrana', 'DZ', 'střed', 'OZ', 'útok'];
  return (
    <div ref={ref} onPointerMove={move} onPointerUp={up} onClick={bgClick} role="presentation" className={`fm-pitch relative shrink-0 touch-none select-none overflow-hidden rounded-xl border border-emerald-900/70 shadow-inner ${size ? '' : 'w-full max-w-lg'}`} style={size ? { width: size.width, height: size.height } : { aspectRatio: '68 / 92' }}>
      <div className="pointer-events-none absolute inset-3 rounded-sm border-2 border-white/20" />
      <div className="pointer-events-none absolute left-3 right-3 top-1/2 border-t-2 border-white/20" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/20" />
      <div className="pointer-events-none absolute left-1/2 top-3 h-16 w-1/2 -translate-x-1/2 border-2 border-t-0 border-white/20" />
      <div className="pointer-events-none absolute bottom-3 left-1/2 h-16 w-1/2 -translate-x-1/2 border-2 border-b-0 border-white/20" />
      {ZONE_LINES_Y.map((y, i) => (
        <div key={y} className="pointer-events-none absolute left-3 right-3 border-t border-dashed border-white/15" style={{ top: `${y}%` }}>
          <span className="absolute right-1 -top-4 text-xs font-semibold uppercase tracking-wide text-white/30">{ZL[i + 1]}</span>
        </div>
      ))}
      {[26, 74].map((x) => <div key={x} className="pointer-events-none absolute border-l border-dashed border-white/15" style={{ left: `${x}%`, top: '8%', height: '72%' }} />)}
      {slots.map((s, i) => {
        const pos = drag && drag.i === i ? { x: drag.x, y: drag.y } : s;
        const role = i === 0 ? 'BR' : roleOf(pos.x, pos.y);
        const base = i === 0 ? 'BR' : roleBase(role, pos.y);
        const player = game.lineup[i] ? byId[game.lineup[i]] : null;
        const unavailable = player && !isAvailable(player);
        const key = posKeyAt(role, pos.y);
        const kn = player ? knowOf(player, key) : null;
        const kl = player ? pkLvl(kn) : null;
        const outPos = player && kn < 60;
        const ff = player ? footFit(role, player.ft) : null;
        const eff = player ? Math.round(effRating(player, base, key)) : null;
        const active = drag && drag.i === i;
        return (
          <div
            key={i}
            onPointerDown={(e) => down(e, i)}
            onPointerMove={move}
            onPointerUp={up}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter') onSlotClick(i); }}
            data-slot={i}
            aria-label={player ? `${ROLE_LABEL[role]}: ${player.name}` : `Prázdná pozice ${ROLE_LABEL[role]}`}
            className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center ${locked ? '' : i === 0 ? 'cursor-pointer' : 'cursor-grab'} ${active ? 'z-20 scale-110 cursor-grabbing' : selSlot === i ? 'z-10 scale-110' : ''}`}
            style={{ left: `${pos.x}%`, top: `${pos.y}%`, width: 74, transition: active ? 'none' : 'left 120ms, top 120ms' }}
          >
            <span className={`mb-0.5 rounded px-1 text-xs font-bold leading-4 ${kl ? 'text-slate-950' : 'bg-slate-950/80 text-emerald-200'}`} style={kl ? { background: kl.c } : undefined} title={player ? `${PK_LABEL[key]} – ${player.name}: ${kn >= 99.5 ? 'přirozená pozice' : `${kl.label.toLowerCase()} znalost (${Math.round(kn)} %)`}` : PK_LABEL[key]}>{key}</span>
            <span
              className={`fm-display relative grid h-11 w-11 place-items-center rounded-full border-2 text-base font-bold shadow-lg ${player ? 'bg-slate-950/90 text-white' : 'border-dashed bg-slate-950/40 text-white/70'} ${selSlot === i ? 'ring-4 ring-white/70' : dropSlot === i ? 'ring-4 ring-emerald-300' : ''}`}
              style={{ borderColor: unavailable ? '#f43f5e' : outPos ? '#fbbf24' : POS_RING[base] }}
            >
              {player ? eff : base}
              {player && player.ft && <span className={`absolute -bottom-1 -right-1 grid h-4 w-4 place-items-center rounded-full text-xs font-bold leading-none ${ff ? (ff.kind === 'inv' ? 'bg-sky-400 text-slate-950' : 'bg-emerald-400 text-slate-950') : 'bg-slate-700 text-slate-200'}`}>{player.ft}</span>}
              {(outPos || unavailable) && <span className={`absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full ${unavailable ? 'bg-rose-500' : 'bg-amber-400'} text-slate-950`}><AlertTriangle className="h-2.5 w-2.5" /></span>}
            </span>
            {player ? (
              <span className="mt-1 w-full rounded-md bg-slate-950/80 px-1 py-0.5 text-center">
                <span className="block truncate text-xs font-semibold text-white">{surname(player.name)}</span>
                <span className="mt-0.5 block"><Bar value={player.fitness} cls={fitTone(player.fitness)} h="h-1" track="bg-slate-700" /></span>
              </span>
            ) : <span className="mt-1 rounded bg-slate-950/70 px-1.5 text-xs text-white/70">volno</span>}
          </div>
        );
      })}
    </div>
  );
}

function TacSlider({ def, value, onChange, onCommit, disabled, compact }) {
  const pole = value <= 35 ? def.lo : value >= 65 ? def.hi : 'vyváženě';
  return (
    <div title={`${def.lo} ↔ ${def.hi}`}>
      <div className="flex items-center justify-between gap-2 text-xs"><span className="font-semibold text-slate-300">{def.label}</span><span className="truncate tabular-nums text-slate-400">{compact ? `${pole} · ` : ''}{value}</span></div>
      <input type="range" min={0} max={100} step={5} value={value} disabled={disabled} onChange={(e) => onChange(+e.target.value)} onPointerUp={onCommit} onKeyUp={onCommit} onBlur={onCommit} className={`${compact ? 'mt-0.5' : 'mt-1'} w-full accent-emerald-500`} aria-label={def.label} />
      {!compact && <div className="flex justify-between text-xs text-slate-500"><span>{def.lo}</span><span>{def.hi}</span></div>}
    </div>
  );
}

const TAC_DEFS = [
  { k: 'passing', label: 'Styl přihrávek', lo: 'Krátké kombinační', hi: 'Dlouhé nákopy' },
  { k: 'tempo', label: 'Tempo hry', lo: 'Pomalé', hi: 'Vysoké' },
  { k: 'width', label: 'Šířka hry', lo: 'Úzká', hi: 'Široká' },
  { k: 'line', label: 'Výška obranné linie', lo: 'Hluboký blok', hi: 'Vysoká linie' },
  { k: 'press', label: 'Intenzita presinku', lo: 'Nízká', hi: 'Vysoký presink' },
];

function tacHints(t) {
  const h = [];
  if (t.passing <= 35) h.push('Krátké přihrávky: víc držení míče a přesnější zakončení, proti vysokému presinku ale riskujete ztráty.');
  if (t.passing >= 65) h.push('Dlouhé nákopy: rychlejší cesta k bráně a víc centrů na hlavu, ale méně přesné šance a horší držení míče.');
  if (t.tempo >= 65) h.push('Vysoké tempo: víc šancí, ale rychlejší únava a méně držení míče.');
  if (t.tempo <= 35) h.push('Pomalé tempo: šetří síly a drží míč, šancí je ale méně.');
  if (t.width >= 65) h.push('Široká hra: víc centrů z křídel – ideální pro hlavičkáře a leváky na levé straně.');
  if (t.width <= 35) h.push('Úzká hra: víc kombinací středem, střílejí hlavně střední hráči.');
  if (t.line >= 65) h.push('Vysoká linie: soupeř si vytvoří méně šancí a chodí do ofsajdu, rychlí útočníci vám ale mohou utéct za obranu.');
  if (t.line <= 35) h.push('Hluboký blok: soupeř víc střílí z dálky a centruje, za obranu se ale nedostane.');
  if (t.press >= 65) h.push('Vysoký presink: častější zisky míče u vápna soupeře, víc faulů a rychlejší únava.');
  if (t.counter) h.push('Protiútoky: po ztrátě míče soupeře rychle vyrážíte dopředu – nejlepší s rychlými útočníky a proti vysoké linii.');
  return h;
}

function TacticsPanel({ game, act, locked, part, compact }) {
  const cur = { ...DEFAULT_TAC, ...(game.tac || {}) };
  const sig = JSON.stringify(cur);
  const [local, setLocal] = useState(cur);
  useEffect(() => { setLocal(JSON.parse(sig)); }, [sig]);
  const commit = () => { if (JSON.stringify(local) !== sig) act((g) => { g.tac = { ...local }; }); };
  const dm = Math.round(drainMult(local) * 100);
  const hints = tacHints(local);
  return (
    <div className="space-y-3">
      {part !== 'team' && TAC_DEFS.map((d) => <TacSlider key={d.k} def={d} value={local[d.k]} disabled={locked} compact={compact} onChange={(v) => setLocal({ ...local, [d.k]: v })} onCommit={commit} />)}
      {part !== 'sliders' && <>
      <label className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2 text-sm">
        <span className="font-semibold text-slate-300">Protiútoky</span>
        <input type="checkbox" disabled={locked} checked={local.counter} onChange={(e) => { const n = { ...local, counter: e.target.checked }; setLocal(n); act((g) => { g.tac = n; }); }} className="h-5 w-5 accent-emerald-500" />
      </label>
      <div className="flex items-center justify-between rounded-lg bg-slate-950/50 px-3 py-2 text-xs">
        <span className="text-slate-400">Spotřeba kondice v zápase</span>
        <span className={`font-bold tabular-nums ${dm > 115 ? 'text-rose-300' : dm < 95 ? 'text-emerald-300' : 'text-slate-200'}`}>{dm} %</span>
      </div>
      {hints.length > 0 && <ul className="space-y-1 text-xs text-slate-400">{hints.map((t) => <li key={t} className="flex gap-1.5"><ChevronRight className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />{t}</li>)}</ul>}
      </>}
    </div>
  );
}

function SquadTactics({ game, act, locked, notify, view = 'tactics' }) {
  const [profile, setProfile] = useState(null);
  const [selSlot, setSelSlot] = useState(null);
  const [filter, setFilter] = useState('vse');
  const [sort, setSort] = useState({ key: 'pos', dir: 1 });
  const squad = game.players[game.clubId];
  const byId = useMemo(() => Object.fromEntries(squad.map((p) => [p.id, p])), [squad]);
  const slots = fslots(game.formation);
  const ratings = lineupRatings(userEntries(game));
  const issues = lineupIssues(game);
  const slotOf = (pid) => game.lineup.indexOf(pid);

  const onSlotClick = (i) => {
    if (locked) return;
    if (selSlot === null) setSelSlot(i);
    else if (selSlot === i) setSelSlot(null);
    else {
      const a = selSlot;
      act((g) => { const l = [...g.lineup]; [l[a], l[i]] = [l[i], l[a]]; g.lineup = l; });
      setSelSlot(null);
    }
  };
  const onPlayer = (p) => {
    if (locked) { notify('Během zápasu se sestava mění v záložce Zápas.', 'error'); return; }
    if (selSlot === null) { notify('Nejdřív klikni na pozici na hřišti, kam chceš hráče postavit.'); return; }
    if (!isAvailable(p)) { notify(`${p.name} není k dispozici (${p.injury > 0 ? 'zranění' : 'trest'}).`, 'error'); return; }
    const s = selSlot;
    act((g) => assignToSlot(g, s, p.id));
    setSelSlot(null);
  };

  const sorters = {
    pos: (a, b) => POS_ORDER[a.pos] - POS_ORDER[b.pos] || b.ovr - a.ovr,
    name: (a, b) => surname(a.name).localeCompare(surname(b.name), 'cs'),
    age: (a, b) => a.age - b.age,
    ovr: (a, b) => a.ovr - b.ovr,
    pa: (a, b) => paEstimate(a)[1] - paEstimate(b)[1],
    fitness: (a, b) => a.fitness - b.fitness,
    morale: (a, b) => a.morale - b.morale,
    wage: (a, b) => a.wage - b.wage,
  };
  const rows = squad.filter((p) => filter === 'vse' || p.pos === filter).sort((a, b) => sorters[sort.key](a, b) * (sort.key === 'pos' || sort.key === 'name' ? sort.dir : -sort.dir));
  const setSortKey = (key) => setSort((s) => (s.key === key ? { key, dir: -s.dir } : { key, dir: 1 }));
  const Th = ({ k, children, right }) => (
    <th className={`${thCls} ${right ? 'text-right' : ''}`}>
      <button type="button" onClick={() => setSortKey(k)} className={`inline-flex items-center gap-1 hover:text-white ${sort.key === k ? 'text-white' : ''}`}>{children}{sort.key === k && <span className="text-emerald-400">{sort.dir === 1 ? '↓' : '↑'}</span>}</button>
    </th>
  );
  const wages = squad.reduce((s, p) => s + p.wage, 0);

  return (
    <div className={`grid grid-cols-1 gap-4 lg:grid-cols-12 ${view === 'squad' ? 'lg:h-full lg:grid-rows-1' : ''}`}>
      <div className={`space-y-4 lg:col-span-5 xl:col-span-4 ${view === 'squad' ? 'hidden' : ''}`}>
        {locked && <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200"><Info className="h-4 w-4 shrink-0" />Probíhá zápas. Střídání a změny taktiky proveď v záložce Zápas.</div>}
        <section className={`${cardCls} p-4`}>
          <SectionTitle icon={Target}>Taktika</SectionTitle>
          <div className="flex items-center justify-between"><div className="text-xs font-semibold text-slate-400">Rozestavení</div><span className="fm-display text-lg font-bold text-white">{shapeName(fslots(game.formation))}{game.formation === 'vlastní' && <span className="ml-1.5 text-xs font-semibold text-emerald-300">vlastní</span>}</span></div>
          <div className="mt-1.5 flex flex-wrap gap-1">{PRESET_KEYS.map((k) => <button key={k} type="button" disabled={locked} onClick={() => { setSelSlot(null); act((g) => applyTemplate(g, k)); }} className="rounded-md bg-slate-800 px-2 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-700 disabled:opacity-40">{k}</button>)}</div>
          <p className="mt-1.5 text-xs text-slate-500">Šablony jsou jen začátek: hráče na hřišti přetáhni myší nebo prstem kamkoli (nebo vyber pozici a klikni na místo na trávníku). Role (SO, LO/PO, DZ, SZ, OZ, LK/PK, ÚT) se určí podle polohy.</p>
          <div className="mt-3 text-xs font-semibold text-slate-400">Mentalita</div>
          <div className="mt-1.5"><Segmented disabled={locked} value={game.style} onChange={(s) => act((g) => { g.style = s; })} options={Object.entries(STYLES).map(([k, v]) => ({ value: k, label: v.label }))} /></div>
          <p className="mt-1.5 text-xs text-slate-500">{STYLES[game.style].desc}</p>
          <div className="mt-4 border-t border-slate-800 pt-3 text-xs font-semibold text-slate-400">Taktické pokyny</div>
          <div className="mt-2"><TacticsPanel game={game} act={act} locked={locked} /></div>
        </section>

        <section className={`${cardCls} p-4`}>
          <SectionTitle icon={Shirt} right={<button type="button" disabled={locked} onClick={() => { setSelSlot(null); act((g) => { const r = autoLineup(g.players[g.clubId], g.formation); g.lineup = r.lineup; g.bench = r.bench; return { ok: 'Asistent postavil nejsilnější dostupnou jedenáctku a lavičku.' }; }); }} className={btnGhost}><Sparkles className="h-4 w-4" />Auto sestava</button>}>Základní jedenáctka</SectionTitle>
          <p className="mb-3 text-xs text-slate-400">{selSlot !== null ? <span className="font-semibold text-emerald-300">Vybraná pozice: {ROLE_LABEL[slots[selSlot].role]}. Klikni na hráče v seznamu nebo na jinou pozici pro prohození.</span> : 'Klikni na pozici a pak na hráče v seznamu. Číslo v kruhu je skutečný výkon po započtení pozice, kondice a morálky.'}</p>
          <FormationEditor game={game} act={act} locked={locked} selSlot={selSlot} onSlotClick={onSlotClick} byId={byId} />
          {selSlot !== null && game.lineup[selSlot] && byId[game.lineup[selSlot]] && (() => {
            const s = slots[selSlot]; const p = byId[game.lineup[selSlot]]; const ff = footFit(s.role, p.ft); const sk = slotKey(s); const skn = knowOf(p, sk); const skl = pkLvl(skn);
            return <div className="mt-2 rounded-lg bg-slate-950/60 p-2 text-xs text-slate-300"><b className="text-white">{PK_LABEL[sk] || ROLE_LABEL[s.role]}</b> · <b style={{ color: skl.c }}>{skn >= 99.5 ? 'přirozená pozice' : `${skl.label.toLowerCase()} znalost (${Math.round(skn)} %)`}</b> · {p.name} ({POS_LABEL[p.pos].toLowerCase()}, {FOOT_LABEL[p.ft] ? FOOT_LABEL[p.ft].toLowerCase() : ''}){ff ? <div className={ff.kind === 'inv' ? 'text-sky-300' : 'text-emerald-300'}>{ff.text}</div> : null}</div>;
          })()}
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-400">
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-full border-2" style={{ borderColor: '#fbbf24' }} />pozici zná jen základně nebo vůbec (výkon −2 až −65 %)</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-full border-2" style={{ borderColor: '#f43f5e' }} />nedostupný hráč</span>
          </div>
          {issues.length > 0 && (
            <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
              {issues.map((t) => <div key={t} className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{t}</div>)}
              {!locked && <button type="button" onClick={() => act((g) => { repairLineup(g); return { ok: 'Sestava byla doplněna.' }; })} className={`${btnGhost} mt-2`}><Sparkles className="h-4 w-4" />Opravit automaticky</button>}
            </div>
          )}
        </section>

        <section className={`${cardCls} p-4`}>
          <SectionTitle icon={Activity}>Síla sestavy</SectionTitle>
          {[['Útok', ratings.att, 'bg-rose-400'], ['Záloha', ratings.mid, 'bg-emerald-400'], ['Obrana', ratings.def, 'bg-sky-400'], ['Brankář', ratings.gk, 'bg-amber-400']].map(([l, v, c]) => (
            <div key={l} className="mb-2 grid grid-cols-12 items-center gap-2 text-sm">
              <span className="col-span-3 text-slate-400">{l}</span>
              <div className="col-span-7"><Bar value={((v - 40) / 50) * 100} cls={c} h="h-2" /></div>
              <span className="col-span-2 text-right font-bold tabular-nums text-white">{Math.round(v)}</span>
            </div>
          ))}
          <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-950/60 px-3 py-2"><span className="text-sm text-slate-400">Celková síla</span><span className={`fm-display text-2xl font-bold ${ovrTone(ratings.overall)}`}>{Math.round(ratings.overall)}</span></div>
        </section>
      </div>

      <section className={`${cardCls} p-4 ${view === 'squad' ? 'lg:col-span-12 lg:flex lg:min-h-0 lg:flex-col' : 'lg:col-span-7 xl:col-span-8'}`}>
        <SectionTitle icon={Users} right={<span className="text-xs text-slate-400">{squad.length}/{MAX_SQUAD} hráčů · lavička {game.bench.length}/{BENCH_SIZE} · platy {fmtMoney(wages)}/týden</span>}>Kádr</SectionTitle>
        <div className="mb-3 flex flex-wrap gap-1">
          {['vse', ...POSITIONS].map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${filter === f ? 'bg-slate-200 text-slate-900' : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'}`}>{f === 'vse' ? 'Všichni' : POS_PLURAL[f]}</button>
          ))}
        </div>
        <div className="fm-scroll overflow-x-auto lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          <table className="w-full text-sm" style={{ minWidth: 760 }}>
            <thead className="fm-sticky-head sticky top-0 z-10 border-b border-slate-800">
              <tr>
                <Th k="pos">Poz.</Th>
                <Th k="name">Hráč</Th>
                <Th k="age" right>Věk</Th>
                <Th k="ovr" right>CA</Th>
                <Th k="pa" right>PA</Th>
                <Th k="fitness">Kondice</Th>
                <Th k="morale">Morálka</Th>
                <Th k="wage" right>Plat/týden</Th>
                <th className={thCls}>Role</th>
                <th className={`${thCls} text-right`}>Akce</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {rows.map((p) => {
                const si = slotOf(p.id);
                const onBench = game.bench.includes(p.id);
                const mi = moraleInfo(p.morale);
                const avail = isAvailable(p);
                return (
                  <tr key={p.id} className={`transition-colors ${selSlot !== null && avail ? 'cursor-pointer hover:bg-emerald-500/10' : 'hover:bg-slate-800/40'} ${!avail ? 'opacity-60' : ''}`} onClick={() => (selSlot !== null ? onPlayer(p) : setProfile(p.id))}>
                    <td className={tdCls}><PosKeyCell p={p} /></td>
                    <td className={tdCls}>
                      <div className="flex items-center gap-2.5">
                      {view === 'squad' && <PlayerAvatar p={p} club={CLUB_BY_ID[game.clubId]} size={38} />}
                      <div className="min-w-0">
                      <div className="font-semibold text-white"><NameEditor value={p.name} onSave={(n) => act((g) => renamePlayer(g, g.clubId, p.id, n))} /></div>
                      <div className="flex flex-wrap gap-x-2 text-xs text-slate-500">
                        <span>{p.apps} záp. · {p.goals} gólů</span>
                        {p.nat !== 'CZE' && <span>{p.nat}</span>}
                        {p.wk && <WkBadge small />}
                        {p.listed && <span className="font-semibold text-amber-300">na prodej</span>}
                        {game.academy && (game.academy.guests || []).includes(p.id) && <span className="font-semibold text-sky-300" title="Nastoupí v příštím zápase U21">zápas U21</span>}
                        {p.injury > 0 && <span className="flex items-center gap-0.5 font-semibold text-rose-400"><HeartPulse className="h-3 w-3" />zraněn {injShort(p)}</span>}
                        {p.suspended > 0 && <span className="flex items-center gap-0.5 font-semibold text-amber-400"><Ban className="h-3 w-3" />trest {p.suspended} z.</span>}
                        {p.yellows > 0 && <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2 rounded-sm bg-yellow-400" />{p.yellows}</span>}
                      </div>
                      </div>
                      </div>
                    </td>
                    <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{p.age}</td>
                    <td className={`${tdCls} fm-display text-right text-lg font-bold tabular-nums ${ovrTone(p.ovr)}`}>{p.ovr}</td>
                    <td className={`${tdCls} whitespace-nowrap text-right text-xs tabular-nums text-fuchsia-300`}>{(() => { const [lo, hi] = paEstimate(p); return lo === hi ? lo : `${lo}–${hi}`; })()}</td>
                    <td className={tdCls}><FitnessCell value={p.fitness} /><SharpTag v={p.sh} /></td>
                    <td className={`${tdCls} text-xs font-semibold ${mi.cls}`}>{mi.label} <span className="tabular-nums text-slate-500">{p.morale}</span></td>
                    <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{fmtMoney(p.wage)}</td>
                    <td className={tdCls}>
                      {si >= 0 ? <span className="whitespace-nowrap rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-xs font-bold text-emerald-300">Základ · {slots[si].pos}</span> : onBench ? <span className="whitespace-nowrap rounded-md bg-sky-500/15 px-1.5 py-0.5 text-xs font-bold text-sky-300">Lavička</span> : <span className="whitespace-nowrap text-xs text-slate-500">Mimo nominaci</span>}
                    </td>
                    <td className={`${tdCls} text-right`} onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1">
                        {selSlot !== null && si !== selSlot && (
                          <button type="button" disabled={!avail || locked} onClick={() => onPlayer(p)} className="rounded-lg bg-emerald-500 px-2 py-1 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-30" title={`Postavit na pozici ${slots[selSlot].pos}`}>Na {slots[selSlot].pos}</button>
                        )}
                        {si < 0 && (
                          <button type="button" disabled={locked || (!onBench && (!avail || game.bench.length >= BENCH_SIZE))} onClick={() => act((g) => toggleBench(g, p.id))} className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-700 disabled:opacity-30" title={onBench ? 'Stáhnout z lavičky' : 'Posadit na lavičku'}>
                            {onBench ? <UserMinus className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                          </button>
                        )}
                        <button type="button" onClick={() => setProfile(p.id)} className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-700" title="Profil hráče" aria-label={`Profil hráče ${p.name}`}><Info className="h-4 w-4" /></button>
                        {game.reserveId && game.players[game.reserveId] && <button type="button" disabled={locked} onClick={() => act((g) => moveToReserve(g, p.id))} className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-700 disabled:opacity-30" title="Přesunout do B-týmu" aria-label={`Přesunout ${p.name} do B-týmu`}><ArrowDown className="h-4 w-4" /></button>}
                        {profile === p.id && <PlayerModal game={game} act={act} player={p} clubName={CLUB_BY_ID[game.clubId].name} onClose={() => setProfile(null)} />}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* ==========================================================================
   TAKTIKA – tři sloupce na výšku okna (rozestavení a pokyny | hřiště | lavička a kádr)
   ========================================================================== */
function MoraleIcon({ v }) {
  const mi = moraleInfo(v);
  const Icon = v >= 55 ? Smile : v >= 35 ? Meh : Frown;
  return <span title={`Morálka: ${mi.label} (${v})`} aria-label={`Morálka ${mi.label}`} className={`shrink-0 ${mi.cls}`}><Icon className="h-4 w-4" /></span>;
}

function SquadListRow({ p, onBench, selected, dragging, locked, onDown, onClick, onToggleBench, onInfo }) {
  const avail = isAvailable(p);
  const f = Math.round(p.fitness);
  const benchLabel = onBench ? `Stáhnout ${p.name} z lavičky` : `Posadit ${p.name} na lavičku`;
  return (
    <div
      role="button"
      tabIndex={0}
      data-player={p.id}
      onPointerDown={onDown}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
      aria-pressed={selected}
      aria-label={`${p.name}, ${POS_LABEL[p.pos]}, CA ${p.ovr}, kondice ${f} %`}
      className={`group flex select-none items-center gap-2 rounded-lg px-1.5 py-1 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sky-400 ${locked ? '' : 'cursor-grab'} ${selected ? 'bg-sky-500/20 ring-1 ring-sky-400' : 'hover:bg-white/5'} ${dragging ? 'opacity-40' : ''}`}
    >
      <span data-handle className="flex touch-none items-center text-slate-600 group-hover:text-slate-400" title="Přetáhni na dres na hřišti"><GripVertical className="h-4 w-4" /></span>
      <span className={`inline-flex w-10 shrink-0 justify-center rounded-md border px-0.5 py-0.5 text-xs font-bold ${POS_STYLE[p.pos]}`} title={`${POS_LABEL[p.pos]} · přirozená pozice: ${PK_LABEL[natKey(p)].toLowerCase()}`}>{natKey(p)}</span>
      <div className={`min-w-0 flex-1 ${avail ? '' : 'opacity-70'}`}>
        <div className="flex items-center gap-1">
          <span className="truncate font-semibold text-white"><span className="xl:hidden">{p.name.split(' ')[0].slice(0, 1)}. {surname(p.name)}</span><span className="hidden xl:inline">{p.name}</span></span>
          {p.injury > 0 && <HeartPulse className="h-3.5 w-3.5 shrink-0 text-rose-400" title={`Zraněn – ${injShort(p)}`} />}
          {p.suspended > 0 && <Ban className="h-3.5 w-3.5 shrink-0 text-amber-400" title={`Trest ${p.suspended} z.`} />}
          {p.rt && <span className="shrink-0 rounded bg-violet-500/20 px-1 text-[10px] font-bold text-violet-200" title={`Přeučuje se na: ${PK_LABEL[p.rt.to].toLowerCase()}`}>→{p.rt.to}</span>}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${clamp(f, 0, 100)}%`, background: fitHex(f) }} /></div>
          <span className="w-8 text-right text-xs font-semibold tabular-nums" style={{ color: fitHex(f) }}>{f}%</span>
        </div>
      </div>
      <span className={`fm-display w-7 text-right text-lg font-bold tabular-nums ${ovrTone(p.ovr)}`} title="Aktuální schopnosti (CA)">{p.ovr}</span>
      <MoraleIcon v={p.morale} />
      <span className="flex shrink-0 items-center">
        <button type="button" disabled={locked || (!onBench && !avail)} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onToggleBench(); }} title={onBench ? 'Stáhnout z lavičky' : 'Posadit na lavičku'} aria-label={benchLabel} className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30">{onBench ? <UserMinus className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}</button>
        <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onInfo(); }} title="Profil hráče" aria-label={`Profil hráče ${p.name}`} className="hidden rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white xl:inline-flex"><Info className="h-4 w-4" /></button>
      </span>
    </div>
  );
}

function TacticsScreen({ game, act, locked, notify }) {
  const [selSlot, setSelSlot] = useState(null);
  const [selPid, setSelPid] = useState(null);
  const [profile, setProfile] = useState(null);
  const [rtDlg, setRtDlg] = useState(null);
  const [drag, setDrag] = useState(null);
  const justDragged = useRef(false);
  const pitchRef = useRef(null);
  const box = useBoxSize(pitchRef);
  const squad = game.players[game.clubId];
  const club = CLUB_BY_ID[game.clubId];
  const byId = useMemo(() => Object.fromEntries(squad.map((p) => [p.id, p])), [squad]);
  const slots = fslots(game.formation);
  const ratings = lineupRatings(userEntries(game));
  const issues = lineupIssues(game);
  const bench = game.bench.map((id) => byId[id]).filter(Boolean);
  const rest = squad.filter((p) => !game.lineup.includes(p.id) && !game.bench.includes(p.id)).sort((a, b) => (isAvailable(b) - isAvailable(a)) || POS_ORDER[a.pos] - POS_ORDER[b.pos] || b.ovr - a.ovr);
  const size = box && box.lg && box.h > 160 && box.w > 120 ? { width: Math.floor(Math.min(box.w, box.h * 0.9)), height: Math.floor(Math.min(box.h, box.w / 0.45)) } : null;
  const slotBase = (i) => { const s = slots[i]; return i === 0 ? 'BR' : roleBase(s.role || roleOf(s.x, s.y), s.y); };

  const place = (slotIdx, pid) => {
    const p = byId[pid];
    if (!p) return;
    if (locked) { notify('Během zápasu se sestava mění v záložce Zápas.', 'error'); return; }
    if (!isAvailable(p)) { notify(`${p.name} není k dispozici (${p.injury > 0 ? 'zranění' : 'trest'}).`, 'error'); return; }
    act((g) => assignToSlot(g, slotIdx, pid));
    setSelSlot(null); setSelPid(null);
  };
  const onSlotClick = (i) => {
    if (locked) return;
    if (selPid) { place(i, selPid); return; }
    if (selSlot === null) setSelSlot(i);
    else if (selSlot === i) setSelSlot(null);
    else { const a = selSlot; act((g) => { const l = [...g.lineup]; [l[a], l[i]] = [l[i], l[a]]; g.lineup = l; }); setSelSlot(null); }
  };
  const onRowClick = (p) => {
    if (justDragged.current) return;
    if (locked) { notify('Během zápasu se sestava mění v záložce Zápas.', 'error'); return; }
    if (selSlot !== null) { place(selSlot, p.id); return; }
    setSelPid(selPid === p.id ? null : p.id);
  };
  const toggleB = (p) => act((g) => toggleBench(g, p.id));
  const startDrag = (ev, p) => {
    if (locked || ev.button > 0) return;
    if (ev.target.closest && ev.target.closest('button')) return;
    if (ev.pointerType !== 'mouse' && !(ev.target.closest && ev.target.closest('[data-handle]'))) return;
    if (ev.pointerType === 'mouse') ev.preventDefault();
    const st = { pid: p.id, x0: ev.clientX, y0: ev.clientY, x: ev.clientX, y: ev.clientY, moved: false, over: null };
    const at = (x, y) => {
      const el = document.elementFromPoint(x, y);
      if (!el || !el.closest) return null;
      const s = el.closest('[data-slot]');
      if (s) return { slot: +s.getAttribute('data-slot') };
      const z = el.closest('[data-zone]');
      return z ? { zone: z.getAttribute('data-zone') } : null;
    };
    const move = (e) => {
      if (!st.moved && Math.hypot(e.clientX - st.x0, e.clientY - st.y0) < 6) return;
      st.moved = true;
      if (e.cancelable) e.preventDefault();
      st.x = e.clientX; st.y = e.clientY; st.over = at(e.clientX, e.clientY);
      setDrag({ ...st });
    };
    const finish = (e, ok) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      setDrag(null);
      if (!st.moved) return;
      justDragged.current = true;
      setTimeout(() => { justDragged.current = false; }, 0);
      if (!ok) return;
      const t = at(e.clientX, e.clientY);
      if (!t) return;
      if (t.slot !== undefined) place(t.slot, p.id);
      else if (t.zone === 'bench' && !game.bench.includes(p.id)) toggleB(p);
      else if (t.zone === 'rest' && game.bench.includes(p.id)) toggleB(p);
    };
    const up = (e) => finish(e, true);
    const cancel = (e) => finish(e, false);
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  };

  const dragP = drag ? byId[drag.pid] : null;
  const ghost = dragP ? (() => {
    const o = drag.over;
    if (o && o.slot !== undefined) {
      const s = slots[o.slot]; const base = slotBase(o.slot); const cur = byId[game.lineup[o.slot]];
      const key = slotKey(s); const kn = knowOf(dragP, key); const kl = pkLvl(kn);
      return { text: `${PK_LABEL[key] || ROLE_LABEL[s.role] || s.pos}${cur ? ` · místo ${surname(cur.name)}` : ''}`, sub: `Výkon na pozici ${Math.round(effRating(dragP, base, key))} · ${kn >= 99.5 ? 'přirozená pozice' : `${kl.label.toLowerCase()} znalost pozice (${Math.round(kn)} %)`}`, c: kl.c };
    }
    if (o && o.zone === 'bench') return { text: game.bench.includes(dragP.id) ? 'Už sedí na lavičce' : 'Posadit na lavičku', sub: `${game.bench.length}/${BENCH_SIZE} míst obsazeno`, c: '#38bdf8' };
    if (o && o.zone === 'rest') return { text: game.bench.includes(dragP.id) ? 'Stáhnout z lavičky' : 'Mimo nominaci', sub: '', c: '#94a3b8' };
    return { text: 'Pusť na dres na hřišti', sub: 'nebo na lavičku náhradníků', c: '#94a3b8' };
  })() : null;

  const selP = selPid ? byId[selPid] : null;
  const hint = locked ? 'Probíhá zápas – změny sestavy a taktiky proveď v záložce Zápas.'
    : selP ? `Vybrán ${selP.name} – klikni na dres na hřišti, kam ho chceš postavit.`
      : selSlot !== null ? `Vybraná pozice: ${ROLE_LABEL[slots[selSlot].role] || slots[selSlot].pos}. Klikni na hráče vpravo, nebo na jinou pozici pro prohození.`
        : 'Přetáhni hráče ze seznamu na dres, nebo klikni na hráče a pak na pozici. Dres na hřišti můžeš přetáhnout kamkoli po trávníku.';
  const listHead = (title, count, zone) => (
    <div className={`fm-sticky-head sticky top-0 z-10 flex items-center justify-between border-b border-white/10 px-1.5 py-1.5 ${drag && drag.over && drag.over.zone === zone ? 'text-sky-200' : ''}`}>
      <span className="text-xs font-bold uppercase tracking-wide text-slate-300">{title}</span>
      <span className="text-xs tabular-nums text-slate-500">{count}</span>
    </div>
  );
  const row = (p, onB) => (
    <SquadListRow key={p.id} p={p} onBench={onB} locked={locked} selected={selPid === p.id} dragging={drag && drag.pid === p.id && drag.moved} onDown={(ev) => startDrag(ev, p)} onClick={() => onRowClick(p)} onToggleBench={() => toggleB(p)} onInfo={() => setProfile(p.id)} />
  );

  return (
    <div className="flex flex-col gap-3 lg:grid lg:h-full lg:grid-cols-12 lg:grid-rows-1">
      <div className="fm-scroll flex min-h-0 flex-col gap-3 lg:col-span-4 lg:overflow-y-auto lg:pr-1 xl:col-span-3">
        {locked && <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200"><Info className="h-4 w-4 shrink-0" />Probíhá zápas. Střídání a změny taktiky proveď v záložce Zápas.</div>}
        <section className={`${cardCls} p-3`}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="fm-display flex items-center gap-2 text-base font-bold text-slate-100"><Target className="fm-acc h-4 w-4" />Rozestavení</h2>
            <span className="fm-display text-xl font-bold text-white">{shapeName(fslots(game.formation))}{game.formation === 'vlastní' && <span className="ml-1 text-xs font-semibold text-emerald-300">vlastní</span>}</span>
          </div>
          <div className="grid grid-cols-3 gap-1">{PRESET_KEYS.map((k) => <button key={k} type="button" disabled={locked} aria-pressed={game.formation === k} onClick={() => { setSelSlot(null); act((g) => applyTemplate(g, k)); }} className={`rounded-md px-1.5 py-1 text-xs font-bold tabular-nums transition-colors disabled:opacity-40 ${game.formation === k ? 'fm-acc-bg' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}>{k}</button>)}</div>
          <button type="button" disabled={locked} onClick={() => { setSelSlot(null); setSelPid(null); act((g) => { const r = autoLineup(g.players[g.clubId], g.formation); g.lineup = r.lineup; g.bench = r.bench; return { ok: 'Asistent postavil nejsilnější dostupnou jedenáctku a lavičku.' }; }); }} className={`${btnGhost} mt-2 w-full py-1.5`}><Sparkles className="h-4 w-4" />Auto sestava</button>
        </section>
        <section className={`${cardCls} p-3`}>
          <h2 className="fm-display mb-2 flex items-center gap-2 text-base font-bold text-slate-100"><Activity className="fm-acc h-4 w-4" />Mentalita a styl hry</h2>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-black/30 p-1" role="group" aria-label="Mentalita">
            {Object.entries(STYLES).map(([k, v]) => <button key={k} type="button" disabled={locked} aria-pressed={game.style === k} onClick={() => act((g) => { g.style = k; })} className={`rounded-md px-2 py-1.5 text-sm font-semibold transition-colors disabled:opacity-40 ${game.style === k ? (k === 'vabank' ? 'bg-rose-500 text-white' : 'fm-acc-bg') : 'text-slate-300 hover:bg-white/5'}`}>{v.label}</button>)}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">{STYLES[game.style].desc}</p>
          <div className="mt-2.5"><TacticsPanel game={game} act={act} locked={locked} part="sliders" compact /></div>
        </section>
        <section className={`${cardCls} p-3`}>
          <h2 className="fm-display mb-2 flex items-center gap-2 text-base font-bold text-slate-100"><Flag className="fm-acc h-4 w-4" />Týmové pokyny</h2>
          <TacticsPanel game={game} act={act} locked={locked} part="team" />
        </section>
      </div>

      <section className={`${cardCls} flex min-h-0 flex-col p-3 lg:col-span-4 xl:col-span-5`}>
        <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
          <h2 className="fm-display flex items-center gap-2 whitespace-nowrap text-base font-bold text-slate-100"><Shirt className="fm-acc h-4 w-4" />Základní jedenáctka</h2>
          <div className="flex items-center gap-1 whitespace-nowrap text-xs tabular-nums">
            {[['ÚT', ratings.att, 'text-rose-300'], ['ZÁ', ratings.mid, 'text-emerald-300'], ['OB', ratings.def, 'text-sky-300'], ['BR', ratings.gk, 'text-amber-300']].map(([l, v, c]) => <span key={l} className="hidden rounded-md bg-white/5 px-1.5 py-0.5 2xl:inline" title={{ ÚT: 'Útok', ZÁ: 'Záloha', OB: 'Obrana', BR: 'Brankář' }[l]}><span className="text-slate-500">{l} </span><b className={c}>{Math.round(v)}</b></span>)}
            <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-bold text-white" title={`Celková síla sestavy · útok ${Math.round(ratings.att)}, záloha ${Math.round(ratings.mid)}, obrana ${Math.round(ratings.def)}, brankář ${Math.round(ratings.gk)}`}>Síla {Math.round(ratings.overall)}</span>
          </div>
        </div>
        <div ref={pitchRef} className="flex min-h-0 flex-1 items-start justify-center">
          <FormationEditor game={game} act={act} locked={locked} selSlot={selSlot} onSlotClick={onSlotClick} byId={byId} size={size} dropSlot={drag && drag.over && drag.over.slot !== undefined ? drag.over.slot : null} />
        </div>
        <div className="mt-2 shrink-0 space-y-1.5">
          <div className="flex items-start gap-2">
            <p className={`min-w-0 flex-1 text-xs ${selP || selSlot !== null ? 'font-semibold text-emerald-300' : 'text-slate-400'}`} role="status" aria-live="polite">{hint}</p>
            {(() => {
              const sp = selSlot !== null ? byId[game.lineup[selSlot]] : selP;
              if (!sp || sp.pos === 'BR') return null;
              const key = selSlot !== null ? slotKey(slots[selSlot]) : null;
              if (key === 'BR') return null;
              const kn = key ? knowOf(sp, key) : null; const kl = key ? pkLvl(kn) : null;
              const lab = key ? (kn >= 99.5 ? `${key}: přirozená` : `${key}: ${kl.label.toLowerCase()} · přeučit`) : 'Pozice hráče';
              return <button type="button" onClick={() => setRtDlg({ pid: sp.id, preset: key && kn < 99.5 ? key : null })} title={`Znalost pozic a přeučování – ${sp.name}`} className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-violet-500/15 px-2 py-0.5 text-xs font-bold text-violet-100 ring-1 ring-violet-400/30 hover:bg-violet-500/25">{kl && <span className="h-2 w-2 rounded-full" style={{ background: kl.c }} />}<Repeat className="h-3.5 w-3.5" />{lab}</button>;
            })()}
          </div>
          <PosLegend />
          {issues.length > 0 && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-200">
              <span className="flex min-w-0 items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{issues[0]}{issues.length > 1 ? ` (+${issues.length - 1})` : ''}</span></span>
              {!locked && <button type="button" onClick={() => act((g) => { repairLineup(g); return { ok: 'Sestava byla doplněna.' }; })} className="shrink-0 rounded-md bg-black/20 px-2 py-0.5 font-bold hover:bg-black/30">Opravit</button>}
            </div>
          )}
        </div>
      </section>

      <section className={`${cardCls} flex min-h-0 flex-col p-3 lg:col-span-4`}>
        <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
          <h2 className="fm-display flex items-center gap-2 text-base font-bold text-slate-100"><Users className="fm-acc h-4 w-4" />Hráči mimo základ</h2>
          <span className="text-xs tabular-nums text-slate-500">kádr {squad.length} · {club.short}</span>
        </div>
        <div className="mb-1 flex shrink-0 items-center gap-3 px-1.5 text-xs text-slate-500"><span className="flex-1 pl-14">Hráč · kondice</span><span title="Aktuální schopnosti">CA</span><span>Mor.</span><span className="w-6 xl:w-12" /></div>
        <div className="fm-scroll min-h-0 flex-1 overflow-y-auto pr-1">
          <div data-zone="bench" className={`rounded-lg ${drag && drag.over && drag.over.zone === 'bench' ? 'bg-sky-500/10 ring-1 ring-sky-400/60' : ''}`}>
            {listHead('Lavička náhradníků', `${bench.length}/${BENCH_SIZE}`, 'bench')}
            <div className="space-y-0.5 py-1">
              {!bench.length && <p className="px-2 py-3 text-xs text-slate-500">Lavička je prázdná – přetáhni sem hráče.</p>}
              {bench.map((p) => row(p, true))}
            </div>
          </div>
          <div data-zone="rest" className={`mt-1 rounded-lg ${drag && drag.over && drag.over.zone === 'rest' ? 'bg-white/5 ring-1 ring-white/30' : ''}`}>
            {listHead('Ostatní hráči kádru (nezařazení)', rest.length, 'rest')}
            <div className="space-y-0.5 py-1">
              {!rest.length && <p className="px-2 py-3 text-xs text-slate-500">Všichni hráči jsou v sestavě nebo na lavičce.</p>}
              {rest.map((p) => row(p, false))}
            </div>
          </div>
        </div>
      </section>

      {drag && drag.moved && dragP && ghost && (
        <div className="fm-ghost pointer-events-none fixed z-50 flex items-center gap-2 rounded-xl bg-slate-950 px-2.5 py-1.5 text-xs text-white" style={{ left: drag.x + 14, top: drag.y + 12 }}>
          <PosBadge pos={dragP.pos} />
          <span>
            <span className="block font-bold">{dragP.name} → {ghost.text}</span>
            {ghost.sub && <span className="block font-semibold" style={{ color: ghost.c }}>{ghost.sub}</span>}
          </span>
        </div>
      )}
      {profile && byId[profile] && <PlayerModal game={game} act={act} player={byId[profile]} clubName={club.name} onClose={() => setProfile(null)} />}
      {rtDlg && <RetrainDialog game={game} act={act} pid={rtDlg.pid} preset={rtDlg.preset} onClose={() => setRtDlg(null)} />}
    </div>
  );
}

/* ==========================================================================
   ZÁPAS
   ========================================================================== */

const EVENT_STYLE = {
  goal: { icon: CircleDot, cls: 'text-emerald-300', row: 'fm-goal border-emerald-500/40 bg-emerald-500/10' },
  penalty: { icon: Target, cls: 'text-amber-300', row: 'border-amber-500/30 bg-amber-500/5' },
  save: { icon: Shield, cls: 'text-sky-300', row: 'border-slate-800 bg-slate-950/30' },
  miss: { icon: Target, cls: 'text-slate-400', row: 'border-slate-800 bg-slate-950/30' },
  offside: { icon: Flag, cls: 'text-slate-400', row: 'border-slate-800 bg-slate-950/30' },
  counter: { icon: FastForward, cls: 'text-sky-300', row: 'border-sky-500/30 bg-sky-500/5' },
  press: { icon: Activity, cls: 'text-fuchsia-300', row: 'border-fuchsia-500/30 bg-fuchsia-500/5' },
  post: { icon: Target, cls: 'text-amber-300', row: 'border-slate-800 bg-slate-950/30' },
  yellow: { icon: null, card: 'bg-yellow-400', cls: '', row: 'border-yellow-500/30 bg-yellow-500/5' },
  red: { icon: null, card: 'bg-rose-500', cls: '', row: 'border-rose-500/40 bg-rose-500/10' },
  injury: { icon: HeartPulse, cls: 'text-rose-300', row: 'border-rose-500/30 bg-rose-500/5' },
  sub: { icon: Repeat, cls: 'text-sky-300', row: 'border-sky-500/30 bg-sky-500/5' },
  tactic: { icon: Target, cls: 'text-violet-300', row: 'border-violet-500/30 bg-violet-500/5' },
  whistle: { icon: Flag, cls: 'text-white', row: 'border-slate-600 bg-slate-800/60' },
  shout: { icon: Megaphone, cls: 'text-amber-300', row: 'border-amber-500/30 bg-amber-500/5' },
  added: { icon: Timer, cls: 'text-slate-200', row: 'border-slate-700 bg-slate-800/40' },
  play: { icon: null, cls: '', row: 'border-transparent' },
};

function StatCompare({ label, h, a, pct }) {
  const total = h + a || 1;
  const none = h + a === 0;
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="w-12 font-bold tabular-nums text-white">{pct ? `${Math.round((h / total) * 100)}%` : h}</span>
        <span className="text-xs text-slate-400">{label}</span>
        <span className="w-12 text-right font-bold tabular-nums text-white">{pct ? `${Math.round((a / total) * 100)}%` : a}</span>
      </div>
      <div className="mt-1 flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full transition-all duration-500 ${none ? 'bg-slate-700' : 'bg-emerald-400'}`} style={{ width: none ? '50%' : `${(h / total) * 100}%` }} />
        <div className={`h-full flex-1 transition-all duration-500 ${none ? 'bg-slate-700' : 'bg-sky-400'}`} />
      </div>
    </div>
  );
}

function PreMatch({ game, match, onKickoff, setTab }) {
  const home = CLUB_BY_ID[match.homeId]; const away = CLUB_BY_ID[match.awayId];
  const issues = lineupIssues(game);
  const lists = ['home', 'away'].map((side) => {
    const cid = side === 'home' ? match.homeId : match.awayId;
    const entries = clubEntries(game, cid);
    const formation = cid === game.clubId ? game.formation : game.aiTactics[cid].formation;
    const style = cid === game.clubId ? game.style : game.aiTactics[cid].style;
    return { cid, entries, formation, style, r: lineupRatings(entries) };
  });
  return (
    <div className="space-y-4">
      <section className={`${cardCls} overflow-hidden`}>
        <div className="grid items-center gap-4 p-6 sm:grid-cols-3">
          <div className="flex flex-col items-center text-center"><ClubBadge club={home} size="xl" /><div className="fm-display mt-2 text-2xl font-bold text-white">{home.name}</div><div className="text-xs text-slate-400">Domácí</div></div>
          <div className="text-center">
            <div className="text-sm text-slate-400">{match.euro ? match.euroLabel : `${game.round + 1}. kolo`} · {home.stadium}</div>
            <div className="fm-display my-2 text-5xl font-bold text-slate-500">VS</div>
            <button type="button" onClick={onKickoff} className={`${btnPrimary} px-8 py-3 text-base`}><Play className="h-5 w-5" />Výkop!</button>
            <div className="mt-2"><button type="button" onClick={() => setTab('kadr')} className="text-sm font-semibold text-sky-300 hover:underline">Upravit sestavu a taktiku</button></div>
          </div>
          <div className="flex flex-col items-center text-center"><ClubBadge club={away} size="xl" /><div className="fm-display mt-2 text-2xl font-bold text-white">{away.name}</div><div className="text-xs text-slate-400">Hosté</div></div>
        </div>
        {issues.length > 0 && <div className="mx-6 mb-5 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><div>{issues.map((t) => <div key={t}>{t}</div>)}<div className="mt-1 text-amber-300/80">Při výkopu asistent nahradí nedostupné hráče.</div></div></div>}
      </section>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {lists.map((l) => (
          <section key={l.cid} className={`${cardCls} p-4`}>
            <SectionTitle icon={Shirt} right={<span className="text-xs text-slate-400">{formationLabel(l.formation)} · {STYLES[l.style].label}</span>}>{l.cid === game.clubId ? 'Naše sestava' : 'Předpokládaná sestava soupeře'}</SectionTitle>
            <div className="space-y-1">
              {l.entries.map(({ p, slot }) => (
                <div key={p.id} className="flex items-center gap-2 text-sm">
                  <PosBadge pos={slot} />
                  <span className="flex-1 truncate text-slate-200">{p.name}{p.pos !== slot && <span className="ml-1 text-xs text-amber-400">(přirozeně {p.pos})</span>}</span>
                  <span className="w-16"><Bar value={p.fitness} cls={fitTone(p.fitness)} /></span>
                  <span className={`fm-display w-8 text-right font-bold ${ovrTone(p.ovr)}`}>{p.ovr}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-between rounded-lg bg-slate-950/60 px-3 py-2 text-sm"><span className="text-slate-400">Síla sestavy</span><span className="font-bold text-white">{Math.round(l.r.overall)}</span></div>
          </section>
        ))}
      </div>
    </div>
  );
}

/* ==========================================================================
   2D PŘENOS ZÁPASU (CANVAS)
   ========================================================================== */

const CV_W = 1050;
const CV_H = 680;
const F_X = 30; const F_Y = 26; const F_W = 990; const F_H = 628;
const cvx = (x) => F_X + (x / 100) * F_W;
const cvy = (y) => F_Y + (y / 100) * F_H;
const KEY_KINDS = new Set(['goal', 'save', 'miss', 'post', 'penalty']);
const ATTACK_KINDS = ['penalty', 'goal', 'save', 'miss', 'post', 'play'];

function hexRgb(h) {
  const v = h.replace('#', '');
  const n = parseInt(v.length === 3 ? v.split('').map((c) => c + c).join('') : v, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function colorDist(a, b) {
  const x = hexRgb(a); const y = hexRgb(b);
  return Math.sqrt((x[0] - y[0]) ** 2 + (x[1] - y[1]) ** 2 + (x[2] - y[2]) ** 2);
}
function kitColors(homeId, awayId) {
  const h = CLUB_BY_ID[homeId]; const a = CLUB_BY_ID[awayId];
  let away = [a.color, a.color2];
  if (colorDist(h.color, a.color) < 110) away = colorDist(h.color, a.color2) > 110 ? [a.color2, a.color] : ['#f8fafc', '#0f172a'];
  const opts = ['#facc15', '#a3e635', '#f472b6', '#22d3ee', '#fb923c', '#c084fc', '#e2e8f0', '#111827'];
  const score = (c) => Math.min(colorDist(c, h.color), colorDist(c, away[0]));
  const ranked = [...opts].sort((x, y) => score(y) - score(x));
  return { home: [h.color, h.color2], away, gk: { home: ranked[0], away: ranked[1] } };
}

function teamShape(T, side) {
  const slots = fslots(T.formation);
  const groups = {};
  slots.forEach((s) => { (groups[s.pos] = groups[s.pos] || []).push(s); });
  const used = {};
  const out = {};
  active(T).forEach((e) => {
    const list = groups[e.slot] || groups['ZÁL'];
    const k = used[e.slot] || 0;
    used[e.slot] = k + 1;
    const s = e.sx !== undefined ? { x: e.sx, y: e.sy } : list[k % list.length];
    const tc = tacOf(T);
    let X = 5 + (100 - s.y) * 0.5 + (e.sx === undefined && k >= list.length ? 5 : 0) + (e.slot !== 'BR' ? (tc.line - 50) * 0.08 : 0);
    let Y = 50 + (8 + s.x * 0.84 - 50) * (0.82 + tc.width / 280);
    if (side === 'away') { X = 100 - X; Y = 100 - Y; }
    out[e.id] = { bx: X, by: Y, slot: e.slot };
  });
  return out;
}

function syncPlayers(st, m) {
  st.tac = { home: tacOf(m.teams.home), away: tacOf(m.teams.away) };
  ['home', 'away'].forEach((side) => {
    const T = m.teams[side];
    const shape = teamShape(T, side);
    const nums = st.nums[side];
    const alive = new Set();
    active(T).forEach((e) => {
      if (!nums[e.id] && e.num) nums[e.id] = e.num;
      if (!nums[e.id]) nums[e.id] = e.slot === 'BR' && !Object.values(nums).includes(1) ? 1 : (st.nextNum[side] = (st.nextNum[side] || 1) + 1);
      alive.add(e.id);
      const sh = shape[e.id];
      const info = { bx: sh.bx, by: sh.by, slot: e.slot, injured: e.injured, role: e.role || e.slot, h: e.h || 182, ft: e.ft || 'P', sd: e.sd || 0, nat: e.nat || 'CZE' };
      const p = st.players[e.id];
      if (!p) st.players[e.id] = { id: e.id, side, name: e.name, x: sh.bx, y: sh.by, num: nums[e.id], phase: rnd() * 6.28, ...info };
      else Object.assign(p, info);
    });
    Object.keys(st.players).forEach((id) => { if (st.players[id].side === side && !alive.has(id)) delete st.players[id]; });
  });
}

function pickMates(st, side, exclude, n) {
  const list = Object.values(st.players).filter((p) => p.side === side && p.slot !== 'BR' && !exclude.includes(p.id));
  const out = [];
  for (let i = 0; i < n && list.length; i++) {
    const w = list.map((p) => (p.slot === 'ZÁL' ? 3 : p.slot === 'OBR' ? 2 : 1.5));
    let r = rnd() * w.reduce((s, x) => s + x, 0);
    let idx = 0;
    while (r > w[idx] && idx < w.length - 1) { r -= w[idx]; idx++; }
    out.push(list.splice(idx, 1)[0].id);
  }
  return out;
}

function buildPhase(st, m, evts, vmode) {
  const primary = evts.find((e) => e.kind === 'penalty') || evts.find((e) => KEY_KINDS.has(e.kind)) || evts.find((e) => e.kind === 'offside') || evts.find((e) => e.kind === 'play');
  const extras = evts.filter((e) => e.kind === 'yellow' || e.kind === 'red' || e.kind === 'injury' || e.kind === 'sub');
  const steps = [];
  const special = evts.find((e) => e.kind === 'counter' || e.kind === 'press');
  if (special) steps.push({ k: 'overlay', text: special.kind === 'counter' ? 'PROTIÚTOK!' : 'ZISK MÍČE!', sub: m.teams[special.side].nick, tone: special.kind === 'counter' ? '#38bdf8' : '#e879f9', ms: 900 }, { k: 'wait', dur: 300 });
  const whistle = evts.find((e) => e.kind === 'whistle' && (m.minute === 0 || /Konec/.test(e.text)));
  if (m.minute === 0) {
    steps.push({ k: 'reset', dur: 500 }, { k: 'overlay', text: 'ÚVODNÍ HVIZD', sub: `${m.teams.home.name} – ${m.teams.away.name}`, tone: '#e2e8f0', ms: 1500 }, { k: 'wait', dur: 1300 });
    return { steps, attack: null };
  }
  if (!primary) {
    steps.push({ k: 'wait', dur: vmode === 'key' ? 200 : 900 });
  } else {
    const side = primary.side;
    const isPen = primary.kind === 'penalty';
    const result = isPen ? (evts.find((e) => e.pen && e.kind !== 'penalty' && e.side === side) || { kind: 'goal' }).kind : primary.kind;
    const shooter = st.players[primary.p] ? primary.p : null;
    const assist = st.players[primary.a] ? primary.a : null;
    const quick = vmode === 'key' && primary.kind === 'play';
    if (primary.kind === 'offside') {
      steps.push({ k: 'pass', to: shooter || pickMates(st, side, [], 1)[0], dur: 520, push: 24 }, { k: 'overlay', text: 'OFSAJD', sub: (st.players[primary.p] || {}).name || '', tone: '#facc15', ms: 1100 }, { k: 'wait', dur: 600 });
    } else if (primary.kind === 'play') {
      if (quick) steps.push({ k: 'pass', to: shooter || pickMates(st, side, [], 1)[0], dur: 220, push: 6 });
      else {
        const chain = [...pickMates(st, side, [shooter], 2), shooter].filter(Boolean);
        chain.forEach((id, i) => steps.push({ k: 'pass', to: id, dur: 520, push: 8 + i * 5 }));
        steps.push({ k: 'wait', dur: 250 });
      }
    } else if (isPen) {
      steps.push({ k: 'overlay', text: 'PENALTA!', sub: m.teams[side].nick, tone: '#fbbf24', ms: 1400 }, { k: 'penspot', side, id: shooter, dur: 900 }, { k: 'wait', dur: 600 });
      steps.push({ k: 'shot', side, id: shooter, result, dur: 380, keeper: primary.q });
    } else {
      const build = vmode === 'key' ? pickMates(st, side, [shooter, assist], 1) : pickMates(st, side, [shooter, assist], 2);
      if (primary.hdr && assist && shooter) {
        build.forEach((id, i) => steps.push({ k: 'pass', to: id, dur: 480, push: 12 + i * 6 }));
        steps.push({ k: 'pass', to: assist, dur: 520, push: 18 });
        steps.push({ k: 'wide', side, id: assist, dur: 720, push: 22 });
        steps.push({ k: 'cross', side, from: assist, to: shooter, dur: 780, push: 26 });
        steps.push({ k: 'shot', side, id: shooter, result, dur: 340, keeper: primary.q, header: true });
      } else {
        [...build, assist].filter(Boolean).forEach((id, i) => steps.push({ k: 'pass', to: id, dur: 480, push: 12 + i * 6 }));
        if (shooter) {
          steps.push({ k: 'pass', to: shooter, dur: 520, push: 24 });
          if (primary.inv) steps.push({ k: 'wide', side, id: shooter, dur: 520, push: 24 });
          steps.push({ k: 'dribble', side, id: shooter, dur: primary.ls ? 450 : 650, push: primary.ls ? 18 : 26, far: !!primary.ls });
          steps.push({ k: 'shot', side, id: shooter, result, dur: primary.ls ? 640 : 420, keeper: primary.q, far: !!primary.ls });
        }
      }
    }
    if (result === 'goal' && primary.kind !== 'play') {
      const gl = m.goals.filter((g) => (g.tick ?? g.minute) === mTick(m) && g.side === side).slice(-1)[0];
      steps.push({ k: 'celebrate', side, id: shooter, dur: 2600, text: 'GÓÓÓL!', sub: gl ? `${gl.name}${gl.pen ? ' (pen.)' : ''} · ${m.score.home}:${m.score.away}` : `${m.score.home}:${m.score.away}`, tone: m.teams[side].isUser ? '#34d399' : '#fb7185' });
      steps.push({ k: 'reset', dur: 700 });
    } else if (result === 'save' && primary.kind !== 'play') steps.push({ k: 'wait', dur: 650 }, { k: 'gkpunt', side: other(side), dur: 700 });
    else if (result === 'miss' || result === 'post') steps.push({ k: 'wait', dur: 500 }, { k: 'goalkick', side: other(side), dur: 700 });
  }
  extras.forEach((e) => {
    if (e.kind === 'yellow' || e.kind === 'red') steps.push({ k: 'card', id: e.p, color: e.kind === 'yellow' ? '#facc15' : '#ef4444', dur: vmode === 'key' ? 1100 : 900 });
    if (e.kind === 'injury') steps.push({ k: 'overlay', text: 'ZRANĚNÍ', sub: (st.players[e.p] || {}).name || '', tone: '#f87171', ms: 1300 }, { k: 'wait', dur: 700 });
    if (e.kind === 'sub') steps.push({ k: 'overlay', text: 'STŘÍDÁNÍ', sub: e.text.replace(/^Střídání \([^)]*\): /, ''), tone: '#38bdf8', ms: 1500 }, { k: 'wait', dur: 600 });
  });
  if (whistle && m.minute >= 45) steps.push({ k: 'overlay', text: m.minute >= 90 ? 'KONEC ZÁPASU' : 'POLOČAS', sub: `${m.score.home}:${m.score.away}`, tone: '#e2e8f0', ms: 2200 }, { k: 'reset', dur: 600 });
  return { steps, attack: primary ? primary.side : null };
}

function drawPitch(ctx, st, now) {
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? '#166534' : '#15803d';
    ctx.fillRect(F_X + (F_W / 14) * i, F_Y, F_W / 14 + 1, F_H);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(F_X, F_Y, F_W, F_H);
  ctx.beginPath(); ctx.moveTo(cvx(50), F_Y); ctx.lineTo(cvx(50), F_Y + F_H); ctx.stroke();
  ctx.beginPath(); ctx.arc(cvx(50), cvy(50), F_H * 0.135, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cvx(50), cvy(50), 3.5, 0, Math.PI * 2); ctx.fill();
  [0, 1].forEach((s) => {
    const dir = s ? -1 : 1; const x0 = s ? F_X + F_W : F_X;
    ctx.strokeRect(s ? x0 - F_W * 0.157 : x0, cvy(20.4), F_W * 0.157, F_H * 0.592);
    ctx.strokeRect(s ? x0 - F_W * 0.052 : x0, cvy(36.5), F_W * 0.052, F_H * 0.27);
    ctx.beginPath(); ctx.arc(x0 + dir * F_W * 0.105, cvy(50), 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x0 + dir * F_W * 0.105, cvy(50), F_H * 0.135, s ? Math.PI * 0.705 : -Math.PI * 0.295, s ? Math.PI * 1.295 : Math.PI * 0.295); ctx.stroke();
    const shake = st.netShake && st.netShake.side === s && now < st.netShake.until ? Math.sin(now / 30) * 3 : 0;
    ctx.save();
    ctx.fillStyle = 'rgba(241,245,249,0.18)';
    ctx.strokeStyle = 'rgba(241,245,249,0.9)';
    const gx = s ? x0 : x0 - 16; const gy = cvy(44.6); const gh = F_H * 0.108;
    ctx.fillRect(gx + shake, gy, 16, gh);
    ctx.strokeRect(gx + shake, gy, 16, gh);
    ctx.lineWidth = 0.7;
    for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(gx + shake, gy + (gh / 6) * k); ctx.lineTo(gx + 16 + shake, gy + (gh / 6) * k); ctx.stroke(); }
    ctx.restore();
  });
  [[F_X, F_Y, 0], [F_X + F_W, F_Y, Math.PI / 2], [F_X + F_W, F_Y + F_H, Math.PI], [F_X, F_Y + F_H, Math.PI * 1.5]].forEach(([x, y, a]) => { ctx.beginPath(); ctx.arc(x, y, 9, a, a + Math.PI / 2); ctx.stroke(); });
}

function AttrBar({ label, v }) {
  const tone = v >= 80 ? 'bg-emerald-400' : v >= 65 ? 'bg-sky-400' : v >= 50 ? 'bg-amber-400' : 'bg-rose-500';
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-28 shrink-0 text-slate-300">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800"><div className={`h-full rounded-full ${tone}`} style={{ width: `${v}%` }} /></div>
      <span className="w-7 text-right font-bold tabular-nums text-white">{v}</span>
    </div>
  );
}

/* ---- Profil hráče (modální okno na jednu obrazovku) ---- */
/* Škála atributů 0–50 (vnitřní hodnota 1–100 = 2× zobrazená, engine počítá s jemnější vnitřní hodnotou).
   42–50 světová extratřída · 34–41 kvalitní hráči 1. lig a pohárů · 25–33 solidní hráči vyšších a 2./3. lig
   15–24 nižší a amatérské soutěže · pod 15 velmi slabé až mládežnické/okresní hodnoty */
const ATTR_BANDS = [
  { min: 42, label: 'světová extratřída', cls: 'bg-amber-400/25 text-amber-200 ring-1 ring-amber-400/50' },
  { min: 34, label: 'kvalita 1. lig a pohárů', cls: 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40' },
  { min: 25, label: 'solidní hráč vyšších soutěží', cls: 'bg-sky-500/10 text-sky-100 ring-1 ring-sky-400/25' },
  { min: 15, label: 'nižší a amatérské soutěže', cls: 'text-slate-300' },
  { min: 0, label: 'velmi slabé / mládežnické', cls: 'text-rose-300' },
];
const attrBand = (v) => ATTR_BANDS.find((b) => v >= b.min) || ATTR_BANDS[ATTR_BANDS.length - 1];
const attrCls = (v) => attrBand(v).cls;
const recentUp = (p, k, iso, days = 21) => !!(p && p.up && p.up[k] && iso && daysBetween(p.up[k], iso) <= days);
const contractYear = (g, p) => p.ce || (2025 + ((g && g.season) || 1) + 1 + ((p.sd || 0) % 4));
const byPos = (a, b) => POS_ORDER[a.pos] - POS_ORDER[b.pos] || b.ovr - a.ovr;
const ATTR_LABEL = Object.fromEntries(ATTR_GROUPS.flatMap((gr) => gr.items));
const weekStart = (iso) => addDays(iso, -((dOf(iso).getUTCDay() + 6) % 7));

function WkBadge({ small }) {
  return <span title="Zázračné dítě – mimořádný talent s potenciálem 90+" className={`inline-flex shrink-0 items-center gap-0.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-yellow-600 font-black text-slate-950 shadow ${small ? 'px-1.5 text-xs' : 'px-2 py-0.5 text-xs'}`}><Sparkles className="h-3 w-3" />{small ? 'WK' : 'Zázračné dítě'}</span>;
}

function AttrRadar({ a }) {
  const av = (...ks) => ks.reduce((s, k) => s + attr50(a[k]), 0) / ks.length;
  const axes = [['Zakončení', av('fin')], ['Technika', av('dri', 'fir', 'pas')], ['Mentalita', av('dec', 'ant', 'wor')], ['Rychlost', av('pac')], ['Fyzička', av('str', 'sta')], ['Vzduch', av('hea')]];
  const R = 70; const cx = 110; const cy = 100;
  const pt = (i, v) => { const ang = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length; return [cx + (Math.cos(ang) * R * v) / ATTR_MAX, cy + (Math.sin(ang) * R * v) / ATTR_MAX]; };
  return (
    <svg viewBox="0 0 220 200" className="h-full w-full" role="img" aria-label={`Profil schopností: ${axes.map(([l, v]) => `${l} ${Math.round(v)}`).join(', ')}`}>
      {[10, 20, 30, 40, 50].map((l) => <polygon key={l} points={axes.map((_, i) => pt(i, l).join(',')).join(' ')} fill={l === ATTR_MAX ? 'rgba(255,255,255,.03)' : 'none'} stroke="rgba(255,255,255,.12)" />)}
      {axes.map((_, i) => { const [x, y] = pt(i, ATTR_MAX); return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(255,255,255,.08)" />; })}
      <polygon points={axes.map(([, v], i) => pt(i, v).join(',')).join(' ')} fill="rgba(var(--acc-rgb),.28)" stroke="var(--acc)" strokeWidth="2" strokeLinejoin="round" />
      {axes.map(([l, v], i) => { const [x, y] = pt(i, ATTR_MAX * 1.25); return <text key={l} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="10" fill="#94a3b8">{l} <tspan fill="#f8fafc" fontWeight="700">{Math.round(v)}</tspan></text>; })}
    </svg>
  );
}

function GrowthChips({ p, iso, max = 3 }) {
  const ks = ATTR_KEYS.filter((k) => recentUp(p, k, iso));
  const ca = recentUp(p, 'ca', iso);
  if (!ks.length && !ca) return <span className="text-xs text-slate-500">–</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {ca && <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/25 px-1 text-xs font-bold text-emerald-200"><ArrowUp className="h-3 w-3" />CA</span>}
      {ks.slice(0, max).map((k) => <span key={k} className="inline-flex items-center gap-0.5 rounded bg-emerald-500/10 px-1 text-xs text-emerald-300"><ArrowUp className="h-3 w-3" />{ATTR_LABEL[k]}</span>)}
      {ks.length > max && <span className="text-xs font-semibold text-emerald-400">+{ks.length - max}</span>}
    </span>
  );
}

function PlayerModal({ player, clubName, onClose, actions, game, act }) {
  const loc = findUserPlayer(game, player.id);
  const p = loc ? loc.p : player;
  ensureProfile(p);
  const own = !!(loc && act);
  const youth = !!(loc && YAGE[loc.where]);
  const a = playerAttrs(p);
  const [lo, hi] = paEstimate(p);
  const edNav = React.useContext(EditorNav);
  const anyLoc = game && edNav ? findAnyPlayer(game, p.id) : null;
  const openEd = () => { onClose(); edNav.open({ mode: 'player', pid: p.id, clubId: anyLoc.clubId, section: anyLoc.where }); };
  const [dest, setDest] = useState('');
  const [rtDlg, setRtDlg] = useState(null);
  const bodyRef = useRef(null);
  const bodyBox = useBoxSize(bodyRef);
  const cmp = !!(bodyBox && bodyBox.lg && bodyBox.h < 668);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') closeRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const iso = game ? game.date : null;
  const clubId = loc ? (loc.where === 'B' ? game.reserveId : game.clubId) : (Object.values(CLUB_BY_ID).find((c) => c.name === clubName) || {}).id;
  const club = clubId ? CLUB_BY_ID[clubId] : null;
  const where = !loc ? (clubName || 'Hráč jiného klubu') : loc.where === 'A' ? `${CLUB_BY_ID[game.clubId].name} · A-tým` : loc.where === 'B' ? `${CLUB_BY_ID[game.reserveId].name} · B-tým` : `Akademie ${CLUB_BY_ID[game.clubId].short} · kategorie ${loc.where}`;
  const mi = moraleInfo(p.morale ?? 60);
  const fit = Math.round(p.fitness ?? 100);
  const hasB = !!(game && game.reserveId && game.players[game.reserveId]);
  const run = (fn) => { if (act) act(fn); };
  const panel = `rounded-xl border border-white/10 bg-black/25 ${cmp ? 'p-2.5' : 'p-3'}`;
  const colGap = cmp ? 'gap-2' : 'gap-2.5';
  const h3 = 'mb-2 text-xs font-bold uppercase tracking-wider text-slate-400';
  const stats = youth
    ? [['Zápasy', p.yapps || 0, 'Záp.'], ['Góly', p.ygoals || 0, 'Góly'], ['Kategorie', loc.where, 'Kat.'], ['Prům. hodnocení', p.yrn ? (p.yrs / p.yrn).toFixed(2) : '–', 'Hodn.']]
    : loc && loc.where === 'B'
      ? [['Zápasy', p.bapps || 0, 'Záp.'], ['Góly', p.bgoals || 0, 'Góly'], ['Asistence', p.assists || 0, 'Asist.'], ['Prům. hodnocení', p.rn ? (p.rs / p.rn).toFixed(2) : '–', 'Hodn.']]
      : [['Zápasy', p.apps || 0, 'Záp.'], ['Góly', p.goals || 0, 'Góly'], ['Asistence', p.assists || 0, 'Asist.'], ['Prům. hodnocení', p.rn ? (p.rs / p.rn).toFixed(2) : '–', 'Hodn.']];
  // přeřazení jedním kliknutím mezi A-týmem, B-týmem, U21 a U19 (+ další kategorie akademie výběrem)
  const QUICK = [['A', 'A-tým'], ['B', 'B-tým'], ['U21', 'U21'], ['U19', 'U19']];
  const quickWhy = (k) => {
    if (!loc) return 'Nelze';
    if (loc.where === k) return 'Hráč už tu je';
    if (k === 'B' && !hasB) return 'Klub nemá B-tým';
    if (YAGE[k] && p.age > YAGE[k]) return `Za ${k} mohou hrát jen hráči do ${YAGE[k]} let`;
    return '';
  };
  const destOpts = loc && youth ? YCATS.filter((c) => c !== 'U21' && c !== 'U19' && c !== loc.where && p.age <= YAGE[c]).map((c) => [c, `Akademie ${c}`]) : [];
  const destV = destOpts.some(([v]) => v === dest) ? dest : (destOpts[0] || [''])[0];
  const isGuest = !!(game && game.academy && (game.academy.guests || []).includes(p.id));
  const senior = loc && (loc.where === 'A' || loc.where === 'B');
  const mentors = own && youth ? game.players[game.clubId].filter((m) => m.age >= 24).sort((x, y) => playerAttrs(y).lea - playerAttrs(x).lea) : [];
  const ffit = (pos) => posFactor(p.pos, pos);
  const inp = 'w-full rounded-md border border-white/15 bg-slate-950 px-2 py-1 text-sm text-white';

  return (
    <div className="fixed inset-0 z-[60] flex cursor-default items-center justify-center bg-black/70 p-2 text-left text-sm font-normal normal-case tracking-normal text-slate-200 backdrop-blur-md" role="dialog" aria-modal="true" aria-label={`Profil hráče ${p.name}`} onClick={(e) => e.stopPropagation()} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="flex h-[84vh] w-[94vw] max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/10 shadow-2xl" style={{ background: 'rgba(11,15,23,.97)' }}>
        <header className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-2.5">
          {club && <ClubBadge club={club} size="sm" />}
          <div className="min-w-0 flex-1 leading-tight"><div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Profil hráče</div><div className="truncate text-sm font-semibold text-slate-200">{where}</div></div>
          {p.listed && <span className="rounded-md bg-amber-400/15 px-2 py-0.5 text-xs font-bold text-amber-300 ring-1 ring-amber-400/30">Na přestupové listině</span>}
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Zavřít profil"><X className="h-5 w-5" /></button>
        </header>
        <div ref={bodyRef} className="fm-scroll min-h-0 flex-1 overflow-y-auto p-3 lg:overflow-hidden">
          <div className="grid grid-cols-1 gap-3 lg:h-full lg:grid-cols-12">
            <section className={`fm-scroll flex min-h-0 flex-col ${colGap} lg:col-span-3 lg:overflow-y-auto`}>
              {cmp ? (
                <div className={`${panel} flex items-center gap-2.5`}>
                  <div className="shrink-0"><PlayerAvatar p={p} club={club} size={56} /></div>
                  <div className="min-w-0 flex-1">
                    <h2 className="fm-display text-lg font-bold leading-tight text-white">{p.name}</h2>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-300"><PosBadge pos={p.pos} />{POS_LABEL[p.pos]}{p.wk && <WkBadge small />}</div>
                  </div>
                </div>
              ) : (
                <div className={`${panel} flex flex-col items-center text-center`}>
                  <div className="relative"><PlayerAvatar p={p} club={club} size={88} />{p.wk && <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2"><WkBadge small /></span>}</div>
                  <h2 className="fm-display mt-2.5 text-2xl font-bold leading-tight text-white">{p.name}</h2>
                  <div className="mt-1 flex items-center gap-1.5 text-sm text-slate-300"><PosBadge pos={p.pos} />{POS_LABEL[p.pos]}</div>
                  {p.wk && <div className="mt-1.5"><WkBadge /></div>}
                </div>
              )}
              <div className={`${panel} grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm`}>
                <div><div className="text-xs text-slate-500">Věk</div><b className="text-white">{p.age} let</b></div>
                <div><div className="text-xs text-slate-500">Výška</div><b className="text-white">{p.h} cm</b></div>
                <div><div className="text-xs text-slate-500">Preferovaná noha</div><b className="text-white">{FOOT_LABEL[p.ft] || 'Pravák'}</b></div>
                <div><div className="text-xs text-slate-500">Národnost</div><b className="text-white">{NAT_NAME[p.nat] || countryName(p.nat)}</b></div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className={`${panel} text-center`}><div className="text-xs font-semibold text-slate-400" title="Aktuální schopnosti">CA</div><div className={`fm-display flex items-center justify-center gap-1 font-bold leading-none ${cmp ? 'text-3xl' : 'text-4xl'} ${ovrTone(p.ovr)}`}>{p.ovr}{recentUp(p, 'ca', iso) && <ArrowUp className="h-5 w-5 text-emerald-400" />}</div>{!cmp && <div className="mt-1 text-xs text-slate-500">aktuální</div>}</div>
                <div className={`${panel} text-center`}><div className="text-xs font-semibold text-slate-400" title="Odhad potenciálu (skauting)">PA{cmp ? ' – odhad' : ''}</div><div className={`fm-display whitespace-nowrap font-bold leading-none text-fuchsia-300 ${lo === hi ? (cmp ? 'text-3xl' : 'text-4xl') : (cmp ? 'text-2xl' : 'text-3xl')}`}>{lo === hi ? lo : `${lo}–${hi}`}</div>{!cmp && <div className="mt-1 text-xs text-slate-500">odhad potenciálu</div>}</div>
              </div>
              <div className={`${panel} ${cmp ? 'space-y-1.5' : 'space-y-2'} text-sm`}>
                <div>
                  <div className="flex justify-between text-xs"><span className="text-slate-400">Kondice</span><b className="tabular-nums" style={{ color: fitHex(fit) }}>{fit} %</b></div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${fit}%`, background: fitHex(fit) }} /></div>
                </div>
                <div className="flex items-center justify-between text-xs"><span className="text-slate-400">Morálka</span><span className={`flex items-center gap-1 font-bold ${mi.cls}`}><MoraleIcon v={p.morale ?? 60} />{mi.label}</span></div>
                {!youth && p.sh !== undefined && <div className="flex items-center justify-between text-xs"><span className="text-slate-400">Zápasová kondice</span><b className="tabular-nums text-slate-100">{Math.round(p.sh)} %</b></div>}
                {p.injury > 0 && <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-300"><HeartPulse className="h-3.5 w-3.5" />Zraněn {typeof injLabel === 'function' ? injLabel(p) : ''}</div>}
              </div>
              <div className={`${panel} space-y-1 text-sm`}>
                <div className="flex justify-between"><span className="text-slate-400">Plat</span><b className="tabular-nums text-white">{youth ? 'akademie' : `${fmtMoney(p.wage)} / týden`}</b></div>
                <div className="flex justify-between"><span className="text-slate-400">Hodnota</span><b className="tabular-nums text-white">{fmtMoney(p.value)}</b></div>
                <div className="flex justify-between"><span className="text-slate-400">Smlouva</span><b className="text-white">{youth ? 'mládežnická' : `do 30. 6. ${contractYear(game, p)}`}</b></div>
              </div>
            </section>

            <section className="flex min-h-0 flex-col gap-3 lg:col-span-6">
              <div className={panel}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Atributy</h3>
                  <span className="flex items-center gap-1.5 text-xs text-slate-500" title="42–50 světová extratřída · 34–41 kvalita 1. lig a pohárů · 25–33 solidní hráč vyšších soutěží · 15–24 nižší a amatérské soutěže · pod 15 velmi slabé">škála 0–50 <span className="rounded bg-sky-500/10 px-1 font-bold text-sky-100 ring-1 ring-sky-400/25">25+</span><span className="rounded bg-emerald-500/20 px-1 font-bold text-emerald-200">34+</span><span className="rounded bg-amber-400/25 px-1 font-bold text-amber-200">42+</span><span className="flex items-center text-emerald-400"><ArrowUp className="h-3 w-3" />roste</span></span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {ATTR_GROUPS.map((gr) => (
                    <div key={gr.label} className="rounded-lg bg-black/30 px-2 py-1.5">
                      <div className="mb-1 text-xs font-bold text-slate-300">{gr.label}</div>
                      <table className="w-full text-sm">
                        <tbody>
                          {gr.items.map(([k, l]) => {
                            const v = attr50(a[k]);
                            return (
                              <tr key={k}>
                                <td className="py-1 pr-1 text-slate-300">{l}</td>
                                <td className="py-1 text-right"><span className="inline-flex items-center justify-end gap-0.5">{recentUp(p, k, iso) && <ArrowUp className="h-3.5 w-3.5 text-emerald-400" />}<span title={`${v} / 50 – ${attrBand(v).label}`} className={`inline-block w-8 rounded py-0.5 text-center font-bold tabular-nums ${attrCls(v)}`}>{v}</span></span></td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                <div className={`${panel} flex min-h-0 flex-col`}>
                  <h3 className={h3}>Profil schopností</h3>
                  <div className="h-48 min-h-0 flex-1 lg:h-auto"><AttrRadar a={a} /></div>
                  {(() => {
                    const sorted = ATTR_KEYS.map((k) => [k, attr50(a[k])]).sort((x, y) => y[1] - x[1]);
                    return (
                      <div className="mt-1 space-y-1 text-xs">
                        <div className="flex flex-wrap items-center gap-1"><span className="mr-0.5 font-semibold text-emerald-300">Silné:</span>{sorted.slice(0, 3).map(([k, v]) => <span key={k} className="rounded bg-emerald-500/10 px-1 text-emerald-200">{ATTR_LABEL[k]} {v}</span>)}</div>
                        <div className="flex flex-wrap items-center gap-1"><span className="mr-0.5 font-semibold text-rose-300">Slabé:</span>{sorted.slice(-2).reverse().map(([k, v]) => <span key={k} className="rounded bg-rose-500/10 px-1 text-rose-200">{ATTR_LABEL[k]} {v}</span>)}</div>
                      </div>
                    );
                  })()}
                </div>
                <div className={`${panel} fm-scroll flex min-h-0 flex-col overflow-y-auto`}>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Pozice</h3>
                    <span className="text-[11px] text-slate-500" title="Všestrannost – jak dobře hráč zvládá cizí pozice a jak rychle se je učí (0–50)">Všestrannost <b className="tabular-nums text-slate-200">{attr50(vsOf(p))}</b></span>
                  </div>
                  <PosKnowMap p={p} target={own && p.rt ? p.rt.to : null} onPick={own && p.pos !== 'BR' ? (k) => setRtDlg(k) : null} height={cmp ? 128 : 150} />
                  <p className="mt-1 text-[11px] text-slate-400">Přirozená: <b className="text-slate-200">{PK_LABEL[natKey(p)]}</b> · {p.ft === 'L' ? 'levák' : p.ft === 'O' ? 'obounohý' : 'pravák'}{own && p.pos !== 'BR' ? ' · klikni na pozici pro přeučení' : ''}</p>
                  {own ? <div className="mt-1.5"><RetrainBox game={game} act={act} p={p} youth={youth} onMore={p.pos !== 'BR' ? () => setRtDlg(p.rt ? p.rt.to : '') : null} /></div> : <PosLegend className="mt-1.5" />}
                </div>
              </div>
            </section>

            <section className={`fm-scroll flex min-h-0 flex-col ${colGap} lg:col-span-3 lg:overflow-y-auto`}>
              <div className={panel}>
                <h3 className={h3}>Hráčské tendence</h3>
                {(p.tr || []).length ? (
                  <div className="flex flex-wrap gap-1.5">{p.tr.map((t) => <span key={t} title={TRAITS[t].desc} className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-xs font-semibold text-sky-200">{TRAITS[t].label}</span>)}</div>
                ) : <p className="text-xs text-slate-500">Bez výrazných herních návyků.</p>}
              </div>
              <div className={panel}>
                <h3 className={h3}>Sezóna {game ? seasonLabel(game.season) : ''}</h3>
                {cmp ? (
                  <div className="grid grid-cols-4 gap-1">
                    {stats.map(([l, v, sl]) => <div key={l} title={l} className="rounded-lg bg-black/30 px-1 py-1 text-center"><div className="truncate text-[11px] text-slate-500">{sl}</div><div className="fm-display text-lg font-bold leading-tight tabular-nums text-white">{v}</div></div>)}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    {stats.map(([l, v]) => <div key={l} className="rounded-lg bg-black/30 px-2 py-1.5"><div className="text-xs text-slate-500">{l}</div><div className="fm-display text-xl font-bold tabular-nums text-white">{v}</div></div>)}
                  </div>
                )}
              </div>
              {own && (
                <div className={panel}>
                  <h3 className={h3}>Individuální trénink</h3>
                  <select aria-label="Individuální tréninkové zaměření" className={inp} value={p.tf || ''} onChange={(e) => { const v = e.target.value; run((g) => setTrainFocus(g, p.id, v)); }}>
                    {Object.entries(IND_FOCUS).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}
                  </select>
                  <div className="mt-2 flex justify-between text-xs"><span className="text-slate-400">Progres k dalšímu bodu CA</span><b className="tabular-nums text-emerald-300">{p.ovr >= (p.pa || p.ovr) ? 'strop' : `${Math.round((p.tp || 0) * 100)} %`}</b></div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${p.ovr >= (p.pa || p.ovr) ? 100 : Math.round((p.tp || 0) * 100)}%` }} /></div>
                  <div className="mt-2"><GrowthChips p={p} iso={iso} max={4} /></div>
                </div>
              )}
              {own && youth && (
                <div className={panel}>
                  <h3 className={h3}>Mentor z A-týmu</h3>
                  <select aria-label="Mentor" className={inp} value={p.mentor || ''} onChange={(e) => { const v = e.target.value; run((g) => setMentor(g, p.id, v)); }}>
                    <option value="">Bez mentora</option>
                    {mentors.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.age} let · vůdcovství {attr50(playerAttrs(m).lea)})</option>)}
                  </select>
                  {!cmp && <p className="mt-1.5 text-xs text-slate-500">Mentor zrychluje růst mentálních atributů a celkový rozvoj.</p>}
                </div>
              )}
              {own && (
                <div className={`${panel} ${cmp ? 'space-y-1.5' : 'space-y-2'}`}>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Akce</h3>
                  <div className="grid grid-cols-4 gap-1" role="group" aria-label="Přeřadit hráče">
                    {QUICK.map(([k, l]) => {
                      const why = quickWhy(k); const here = loc.where === k;
                      return <button key={k} type="button" disabled={!!why} aria-pressed={here} title={why || `Přeřadit do: ${l}`} aria-label={`Přeřadit do: ${l}`} onClick={() => run((g) => movePlayerTo(g, p.id, k))} className={`truncate rounded-md px-1 py-1 text-xs font-bold transition-colors disabled:cursor-not-allowed ${here ? 'fm-acc-bg' : why ? 'bg-white/5 text-slate-500' : 'bg-sky-500/15 text-sky-100 ring-1 ring-sky-500/30 hover:bg-sky-500/25'}`}>{l}</button>;
                    })}
                  </div>
                  {destOpts.length > 0 && (
                    <div className="flex gap-1.5">
                      <select aria-label="Přeřadit do" className={`${inp} min-w-0 flex-1`} value={destV} onChange={(e) => setDest(e.target.value)}>{destOpts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                      <button type="button" onClick={() => run((g) => movePlayerTo(g, p.id, destV))} className="flex shrink-0 items-center gap-1 rounded-md bg-sky-500 px-2.5 py-1 text-xs font-bold text-slate-950 hover:bg-sky-400"><GraduationCap className="h-3.5 w-3.5" />Přeřadit</button>
                    </div>
                  )}
                  {senior && (
                    <button type="button" disabled={!isGuest && p.injury > 0} onClick={() => run((g) => toggleU21Guest(g, p.id))} title={isGuest ? 'Zrušit nominaci do zápasu U21' : p.injury > 0 ? 'Zraněný hráč může za U21 nastoupit až po uzdravení' : 'Hráč odehraje příští zápas U21 a nabere zápasovou kondici'} className={`flex w-full items-center justify-center gap-1.5 rounded-lg px-3 ${cmp ? 'py-1' : 'py-1.5'} text-sm font-semibold transition-colors disabled:opacity-40 ${isGuest ? 'bg-sky-500/20 text-sky-100 ring-1 ring-sky-400/50 hover:bg-sky-500/30' : 'bg-white/5 text-slate-100 ring-1 ring-white/10 hover:bg-white/10'}`}><Activity className="h-4 w-4" />{isGuest ? 'Nastoupí za U21 – zrušit' : `Zápas za U21 (kondice ${Math.round(p.sh ?? 70)} %)`}</button>
                  )}
                  {loc.where === 'A' && <button type="button" onClick={() => run((g) => toggleListed(g, p.id))} className={`flex w-full items-center justify-center gap-1.5 rounded-lg px-3 ${cmp ? 'py-1' : 'py-1.5'} text-sm font-semibold transition-colors disabled:opacity-40 ${p.listed ? 'bg-amber-400/15 text-amber-200 ring-1 ring-amber-400/40 hover:bg-amber-400/25' : 'bg-white/5 text-slate-100 ring-1 ring-white/10 hover:bg-white/10'}`}><Coins className="h-4 w-4" />{p.listed ? 'Stáhnout z přestupové listiny' : 'Nabídnout k přestupu'}</button>}
                  {anyLoc && <button type="button" onClick={openEd} className={`flex w-full items-center justify-center gap-1.5 rounded-lg bg-white/5 px-3 ${cmp ? 'py-1' : 'py-1.5'} text-sm font-semibold text-slate-100 ring-1 ring-white/10 hover:bg-white/10`}><Pencil className="h-4 w-4" />Upravit v editoru</button>}
                </div>
              )}
              {!own && (
                <div className={`${panel} space-y-2 text-xs text-slate-400`}>
                  <p>{loc ? 'Profil je jen pro čtení.' : 'Hráč jiného klubu – trénink a přesuny jsou dostupné jen u vlastních hráčů.'}</p>
                  {anyLoc && <button type="button" onClick={openEd} className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-white/5 px-3 py-1.5 text-sm font-semibold text-slate-100 ring-1 ring-white/10 hover:bg-white/10"><Pencil className="h-4 w-4" />Upravit v editoru</button>}
                </div>
              )}
            </section>
          </div>
        </div>
        {actions && <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-white/10 px-4 py-2.5">{actions}</footer>}
      </div>
      {rtDlg !== null && own && <RetrainDialog game={game} act={act} pid={p.id} preset={rtDlg || null} onClose={() => setRtDlg(null)} />}
    </div>
  );
}

/* ==========================================================================
   TRÉNINK
   ========================================================================== */
const FOCUS_ICON = { utok: Target, obrana: Shield, taktika: Layers, fyzicka: Activity, standardy: Flag, regenerace: HeartPulse };

function TrainTabs({ tab, setTab, n }) {
  return (
    <div className="flex rounded-lg bg-black/30 p-0.5" role="tablist" aria-label="Individuální práce s hráči">
      {[['ind', 'Individuální trénink', Users], ['rt', 'Přeučování pozic', Repeat]].map(([k, l, Icon]) => (
        <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-sm font-bold transition-colors ${tab === k ? 'fm-acc-bg' : 'text-slate-300 hover:text-white'}`}>
          <Icon className="h-4 w-4" />{l}{k === 'rt' && n > 0 && <span className="rounded-full bg-violet-500/30 px-1.5 text-[11px] leading-4 text-violet-50">{n}</span>}
        </button>
      ))}
    </div>
  );
}
/* Trénink → Přeučování pozic: A-tým, B-tým i mládež U14–U21 */
function RetrainPanel({ game, act, onProfile, onDialog, tabs }) {
  const [team, setTeam] = useState('A');
  const [cat, setCat] = useState('U21');
  const [only, setOnly] = useState(false);
  const hasB = !!(game.reserveId && game.players[game.reserveId]);
  const A = game.academy;
  const youth = team === 'Y' && !!A;
  const squad = youth ? (A.sq[cat] || []) : team === 'B' && hasB ? game.players[game.reserveId] : game.players[game.clubId];
  const rows = [...squad].filter((p) => !only || p.rt).sort((a, b) => (!!b.rt - !!a.rt) || byPos(a, b));
  const n = rtCountOf(game);
  const t = trainOf(game);
  const intF = { low: 1.05, mid: 1, high: 0.78 }[t.int] || 1;
  const focF = t.focus === 'taktika' ? 1.15 : t.focus === 'regenerace' ? 0.85 : 1;
  const sel = 'w-full rounded-md border border-white/15 bg-slate-950 px-1.5 py-1 text-xs text-white disabled:opacity-50';
  const tone = (x) => (x > 1.001 ? 'text-emerald-300' : x < 0.999 ? 'text-amber-300' : 'text-white');
  return (
    <>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        {tabs}
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-300"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} className="h-3.5 w-3.5 accent-violet-400" />Jen přeučující se</label>
          <div className="flex rounded-lg bg-black/30 p-0.5">
            {[['A', 'A-tým'], ...(hasB ? [['B', 'B-tým']] : []), ...(A ? [['Y', 'Mládež']] : [])].map(([k, l]) => <button key={k} type="button" aria-pressed={team === k} onClick={() => setTeam(k)} className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${team === k ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'}`}>{l}</button>)}
          </div>
          {youth && <select aria-label="Kategorie mládeže" className="rounded-md border border-white/15 bg-slate-950 px-1.5 py-1 text-xs font-bold text-white" value={cat} onChange={(e) => setCat(e.target.value)}>{YCATS.map((c) => <option key={c} value={c}>{c}</option>)}</select>}
        </div>
      </div>
      <div className="mb-2 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-black/20 px-2.5 py-1.5 text-xs text-slate-400">
        <span className="flex items-center gap-1"><Repeat className="h-3.5 w-3.5 text-violet-300" />Přeučuje se <b className="text-white">{n}</b> {plural(n, 'hráč', 'hráči', 'hráčů')}</span>
        <span>Tento týden: intenzita <b className={tone(intF)}>×{intF.toFixed(2)}</b> · zaměření <b className={tone(focF)}>×{focF.toFixed(2)}</b></span>
        <span className="hidden xl:inline">Minuty na nové pozici v zápasech (liga, poháry, B-tým, U21, přípravné) učení zrychlí.</span>
        <PosLegend className="ml-auto" />
      </div>
      <div className="fm-scroll min-h-0 flex-1 overflow-auto">
        <table className="w-full table-fixed text-sm" style={{ minWidth: 960 }}>
          <thead className="fm-sticky-head sticky top-0 z-10 border-b border-white/10">
            <tr>
              <th className={`${thCls} w-16`}>Poz.</th><th className={thCls}>Hráč</th><th className={`${thCls} w-11 text-right`}>Věk</th>
              <th className={`${thCls} w-12 text-center`} title="Všestrannost (0–50) – jak rychle se hráč učí nové pozice">Všestr.</th>
              <th className={`${thCls} w-28`}>Ovládá dobře</th><th className={`${thCls} w-44`}>Cílová pozice</th><th className={`${thCls} w-28`}>Úroveň</th>
              <th className={`${thCls} w-28`}>K další úrovni</th><th className={`${thCls} w-20 text-right`}>Odhad</th><th className={`${thCls} w-16 text-right`} title="Minuty odehrané na nové pozici v zápasech">Min.</th><th className={`${thCls} w-10`} />
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {!rows.length && <tr><td colSpan={11} className="py-8 text-center text-slate-500">{only ? 'V tomto týmu se nikdo nepřeučuje.' : 'V kategorii zatím nikdo není.'}</td></tr>}
            {rows.map((p) => {
              const km = knowMap(p); const nk = natKey(p);
              const good = PK_KEYS.filter((x) => x !== nk && km[x] >= 60).sort((a, b) => km[b] - km[a]);
              const key = p.rt ? p.rt.to : '';
              const k = key ? km[key] : null; const L = key ? pkLvl(k) : null;
              const eta = key ? rtEta(game, p, youth) : null;
              const opts = PK_KEYS.filter((x) => x !== 'BR' && x !== nk);
              return (
                <tr key={p.id} className={key ? 'bg-violet-500/[0.06]' : 'hover:bg-white/[0.03]'}>
                  <td className={tdCls}><PosKeyCell p={p} /></td>
                  <td className={tdCls}><button type="button" onClick={() => onProfile(p.id)} className="flex max-w-full items-center gap-1.5 text-left font-semibold text-white hover:text-sky-300"><span className="truncate">{p.name}</span>{p.injury > 0 && <HeartPulse className="h-3.5 w-3.5 shrink-0 text-rose-400" />}</button><div className="text-[11px] text-slate-500">{PK_LABEL[nk]}</div></td>
                  <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{p.age}</td>
                  <td className={`${tdCls} text-center font-bold tabular-nums text-slate-200`}>{attr50(vsOf(p))}</td>
                  <td className={tdCls}><span className="flex flex-wrap gap-1">{good.length ? good.slice(0, 3).map((x) => <span key={x} title={`${PK_LABEL[x]}: ${pkLvl(km[x]).label.toLowerCase()} (${Math.round(km[x])} %)`} className="rounded px-1 text-[10px] font-extrabold text-slate-950" style={{ background: pkLvl(km[x]).c }}>{x}</span>) : <span className="text-xs text-slate-500">jen přirozenou</span>}</span></td>
                  <td className={tdCls}>
                    <select aria-label={`Cílová pozice – ${p.name}`} className={sel} disabled={p.pos === 'BR'} value={key} onChange={(e) => { const v = e.target.value; act((g) => setRetrain(g, p.id, v)); }}>
                      <option value="">{p.pos === 'BR' ? '– brankář –' : 'Bez přeučování'}</option>
                      {opts.map((x) => <option key={x} value={x} disabled={km[x] >= 99.5}>{x} – {PK_LABEL[x]} ({pkLvl(km[x]).label.toLowerCase()})</option>)}
                    </select>
                  </td>
                  <td className={tdCls}>{key ? <span className="text-xs"><b style={{ color: L.c }}>{L.label}</b> <span className="tabular-nums text-slate-400">{Math.round(k)} %</span></span> : <span className="text-xs text-slate-600">–</span>}</td>
                  <td className={tdCls}>{key ? <div className="flex items-center gap-1.5"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-violet-400" style={{ width: `${rtPct(k)}%` }} /></div><span className="w-8 text-right text-[11px] font-bold tabular-nums text-violet-200">{rtPct(k)} %</span></div> : <span className="text-xs text-slate-600">–</span>}</td>
                  <td className={`${tdCls} text-right text-xs tabular-nums`}>{eta ? <span title={`do úrovně ${eta.next.label.toLowerCase()}`} className="text-slate-200">≈ {eta.label}</span> : <span className="text-slate-600">–</span>}</td>
                  <td className={`${tdCls} text-right text-xs tabular-nums text-slate-300`}>{key ? p.rt.min || 0 : '–'}</td>
                  <td className={`${tdCls} text-right`}>{p.pos !== 'BR' && <button type="button" onClick={() => onDialog({ pid: p.id, preset: key || null })} title="Mapa pozic a podrobnosti přeučování" aria-label={`Přeučování – ${p.name}`} className="rounded-md bg-violet-500/15 p-1 text-violet-200 ring-1 ring-violet-400/30 hover:bg-violet-500/25"><Repeat className="h-3.5 w-3.5" /></button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function TrainingScreen({ game, act }) {
  const t = trainOf(game);
  const [team, setTeam] = useState('A');
  const [profile, setProfile] = useState(null);
  const [tab2, setTab2] = useState('ind');
  const [rtDlg, setRtDlg] = useState(null);
  const tabsEl = <TrainTabs tab={tab2} setTab={setTab2} n={rtCountOf(game)} />;
  const hasB = !!(game.reserveId && game.players[game.reserveId]);
  const squad = team === 'B' && hasB ? game.players[game.reserveId] : game.players[game.clubId];
  const rows = [...squad].sort(byPos);
  const iso = game.date;
  const I = TRAIN_INT[t.int] || TRAIN_INT.mid;
  const F = TEAM_FOCUS[t.focus] || TEAM_FOCUS.taktika;
  const growing = rows.filter((p) => recentUp(p, 'ca', iso) || ATTR_KEYS.some((k) => recentUp(p, k, iso))).length;
  const sel = 'w-full rounded-md border border-white/15 bg-slate-950 px-1.5 py-1 text-xs text-white';
  const injK = I.inj * (F.inj || 1);
  const prof = profile ? findUserPlayer(game, profile) : null;
  return (
    <div className="flex flex-col gap-3 lg:h-full">
      <section className={`${cardCls} shrink-0 p-3`}>
        <div className="mb-2.5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="fm-display flex items-center gap-2 text-lg font-bold text-white"><Dumbbell className="fm-acc h-5 w-5" />Týmový trénink – tento týden</h2>
            <p className="text-xs text-slate-400">Týden od {fmtDateCz(weekStart(iso))} · vyhodnocuje se každé pondělí · plán platí, dokud ho nezměníš</p>
          </div>
          <div className="text-xs text-slate-400">Zaměření: <b className="text-white">{F.label}</b> · intenzita <b className="text-white">{I.label.toLowerCase()}</b></div>
        </div>
        <div className="grid gap-3 xl:grid-cols-12">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:col-span-8" role="radiogroup" aria-label="Hlavní zaměření tréninku">
            {Object.entries(TEAM_FOCUS).map(([k, f]) => {
              const Icon = FOCUS_ICON[k]; const on = t.focus === k;
              return (
                <button key={k} type="button" role="radio" aria-checked={on} onClick={() => act((g) => setTeamTraining(g, { focus: k }))} className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${on ? 'fm-acc-soft border-white/30' : 'border-white/10 bg-black/20 hover:bg-white/5'}`} style={on ? { boxShadow: 'inset 0 0 0 1px var(--acc)' } : undefined}>
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${on ? 'fm-acc-bg' : 'bg-white/5 text-slate-300'}`}><Icon className="h-4 w-4" /></span>
                  <span className="min-w-0"><span className="block text-sm font-bold leading-tight text-white">{f.label}</span><span className="mt-0.5 line-clamp-2 block text-xs leading-snug text-slate-400">{f.desc}</span></span>
                </button>
              );
            })}
          </div>
          <div className="rounded-xl border border-white/10 bg-black/20 p-3 xl:col-span-4">
            <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-400">Intenzita tréninku</div>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-black/30 p-1" role="radiogroup" aria-label="Intenzita tréninku">
              {Object.entries(TRAIN_INT).map(([k, v]) => <button key={k} type="button" role="radio" aria-checked={t.int === k} onClick={() => act((g) => setTeamTraining(g, { int: k }))} className={`rounded-md px-2 py-1.5 text-sm font-semibold transition-colors ${t.int === k ? (k === 'high' ? 'bg-rose-500 text-white' : 'fm-acc-bg') : 'text-slate-300 hover:bg-white/5'}`}>{v.label}</button>)}
            </div>
            <p className="mt-2 text-xs text-slate-400">{I.desc}</p>
            <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-xs">
              <div className="rounded-lg bg-black/30 px-1 py-1.5"><div className="text-slate-500">Růst</div><div className="font-bold tabular-nums text-emerald-300">{Math.round(I.growth * (F.growth || 1) * 100)} %</div></div>
              <div className="rounded-lg bg-black/30 px-1 py-1.5"><div className="text-slate-500">Únava</div><div className={`font-bold ${t.focus === 'regenerace' || !I.tired ? 'text-emerald-300' : I.tired >= 4 ? 'text-rose-300' : 'text-amber-300'}`}>{t.focus === 'regenerace' || !I.tired ? 'nízká' : I.tired >= 4 ? 'vysoká' : 'střední'}</div></div>
              <div className="rounded-lg bg-black/30 px-1 py-1.5"><div className="text-slate-500">Riziko zranění</div><div className={`font-bold tabular-nums ${injK > 1.2 ? 'text-rose-300' : injK < 0.9 ? 'text-emerald-300' : 'text-slate-100'}`}>×{injK.toFixed(1)}</div></div>
            </div>
          </div>
        </div>
      </section>

      <section className={`${cardCls} flex min-h-0 flex-1 flex-col p-3`}>
        {tab2 === 'rt' ? <RetrainPanel game={game} act={act} onProfile={setProfile} onDialog={setRtDlg} tabs={tabsEl} /> : (<>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          {tabsEl}
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-xs text-emerald-300"><ArrowUp className="h-3.5 w-3.5" />Zlepšuje se {growing} {plural(growing, 'hráč', 'hráči', 'hráčů')} (posledních 21 dní)</span>
            {hasB && <div className="flex rounded-lg bg-black/30 p-0.5">{[['A', 'A-tým'], ['B', 'B-tým']].map(([k, l]) => <button key={k} type="button" aria-pressed={team === k} onClick={() => setTeam(k)} className={`rounded-md px-2.5 py-1 text-xs font-bold ${team === k ? 'fm-acc-bg' : 'text-slate-300 hover:bg-white/5'}`}>{l}</button>)}</div>}
          </div>
        </div>
        <div className="fm-scroll min-h-0 flex-1 overflow-auto">
          <table className="w-full table-fixed text-sm" style={{ minWidth: 980 }}>
            <thead className="fm-sticky-head sticky top-0 z-10 border-b border-white/10">
              <tr><th className={`${thCls} w-16`}>Poz.</th><th className={thCls}>Hráč</th><th className={`${thCls} w-12 text-right`}>Věk</th><th className={`${thCls} w-36`}>CA / PA</th><th className={`${thCls} w-44`}>Individuální zaměření</th><th className={`${thCls} w-44`}>Progres k dalšímu CA</th><th className={`${thCls} w-56`}>Co roste</th><th className={`${thCls} w-20 text-right`}>Kondice</th></tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.map((p) => {
                const [lo2, hi2] = paEstimate(p);
                const cap = p.ovr >= (p.pa || p.ovr);
                const f = Math.round(p.fitness);
                return (
                  <tr key={p.id} className="hover:bg-white/[0.03]">
                    <td className={tdCls}><PosKeyCell p={p} /></td>
                    <td className={tdCls}><button type="button" onClick={() => setProfile(p.id)} className="flex max-w-full items-center gap-1.5 text-left font-semibold text-white hover:text-sky-300"><span className="truncate">{p.name}</span>{p.wk && <WkBadge small />}{p.injury > 0 && <HeartPulse className="h-3.5 w-3.5 shrink-0 text-rose-400" />}</button></td>
                    <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{p.age}</td>
                    <td className={tdCls}>
                      <div className="flex items-center gap-2 text-xs tabular-nums"><b className={`fm-display text-base ${ovrTone(p.ovr)}`}>{p.ovr}</b><span className="text-slate-500">/</span><span className="text-fuchsia-300">{lo2 === hi2 ? lo2 : `${lo2}–${hi2}`}</span>{recentUp(p, 'ca', iso) && <ArrowUp className="h-3.5 w-3.5 text-emerald-400" />}</div>
                      <div className="mt-0.5 h-1 w-24 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-sky-400" style={{ width: `${clamp((p.ovr / Math.max(1, hi2)) * 100, 0, 100)}%` }} /></div>
                    </td>
                    <td className={tdCls}>
                      <select aria-label={`Individuální zaměření – ${p.name}`} className={sel} value={p.tf || ''} onChange={(e) => { const v = e.target.value; act((g) => setTrainFocus(g, p.id, v)); }}>
                        {Object.entries(IND_FOCUS).map(([k, x]) => <option key={k} value={k}>{x.label}</option>)}
                      </select>
                    </td>
                    <td className={tdCls}>
                      <div className="flex items-center gap-2"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><div className={`h-full rounded-full ${cap ? 'bg-slate-500' : 'bg-emerald-400'}`} style={{ width: `${cap ? 100 : Math.round((p.tp || 0) * 100)}%` }} /></div><span className="w-10 text-right text-xs tabular-nums text-slate-400">{cap ? 'strop' : `${Math.round((p.tp || 0) * 100)} %`}</span></div>
                    </td>
                    <td className={tdCls}><GrowthChips p={p} iso={iso} /></td>
                    <td className={`${tdCls} text-right text-xs font-bold tabular-nums`} style={{ color: fitHex(f) }}>{f} %</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>)}
      </section>
      {prof && <PlayerModal game={game} act={act} player={prof.p} onClose={() => setProfile(null)} />}
      {rtDlg && <RetrainDialog game={game} act={act} pid={rtDlg.pid} preset={rtDlg.preset} onClose={() => setRtDlg(null)} />}
    </div>
  );
}

/* ==========================================================================
   MLÁDEŽ – AKADEMIE U14 AŽ U19
   ========================================================================== */
function useEscape(on, fn) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!on) return undefined;
    const k = (e) => { if (e.key === 'Escape') { e.stopPropagation(); ref.current(); } };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [on]);
}
/* ---- Mládež: nábor dětí (1× za sezónu) ---- */
function RecruitDialog({ game, act, onClose }) {
  const A = game.academy;
  const R = recruitInfo(game);
  const pool = (A.recruit && A.recruit.pool) || [];
  const [lo, setLo] = useState(6);
  const [hi, setHi] = useState(11);
  const [bud, setBud] = useState(R.ref);
  const [picks, setPicks] = useState({});
  useEscape(true, onClose);
  useEffect(() => { setPicks(Object.fromEntries(pool.map((p) => [p.id, ycatOfAge(p.age)]))); }, [pool.map((p) => p.id).join(',')]);
  const pv = recruitPreview(game, bud);
  const step = Math.max(100, Math.round((R.max - R.min) / 100 / 100) * 100);
  const chosen = pool.filter((p) => picks[p.id]);
  const cnt = {};
  chosen.forEach((p) => { cnt[picks[p.id]] = (cnt[picks[p.id]] || 0) + 1; });
  const over = Object.entries(cnt).filter(([c, n]) => A.sq[c].length + n > ymaxOf(c)).map(([c]) => c);
  const run = () => act((g) => runRecruit(g, lo, hi, bud));
  const sign = (all) => { if (act((g) => signRecruits(g, all ? Object.fromEntries(chosen.map((p) => [p.id, picks[p.id]])) : {}))) onClose(); };
  const catsFor = (age) => [...YCATS].reverse().filter((c) => YAGE[c] >= age);
  const sel = 'rounded-md border border-white/15 bg-slate-950 px-1.5 py-1 text-xs text-white';
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-2 text-sm backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Nábor dětí" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/10 shadow-2xl" style={{ background: 'rgba(11,15,23,.98)' }}>
        <header className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime-500/15 text-lime-300"><Sprout className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1 leading-tight"><div className="fm-display text-lg font-bold text-white">Nábor dětí {seasonLabel(game.season)}</div><div className="text-xs text-slate-400">Jednou za sezónu · od začátku sezóny do {fmtDateCz(R.until, true)} · akademie {Math.round(academyQuality(game) * 100)} %</div></div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white" aria-label="Zavřít"><X className="h-5 w-5" /></button>
        </header>
        <div className="fm-scroll min-h-0 flex-1 overflow-y-auto p-4">
          {pool.length ? (
            <>
              <p className="mb-2 text-slate-300">Nábor přivedl {pool.length} {plural(pool.length, 'dítě', 'děti', 'dětí')}. Vyber, koho přijmeš, a zařaď ho do kategorie. Mladší dítě může hrát i za starší kategorii.</p>
              <div className="fm-scroll overflow-x-auto">
                <table className="w-full text-sm" style={{ minWidth: 560 }}>
                  <thead className="border-b border-white/10"><tr><th className={`${thCls} w-8`}><span className="sr-only">Přijmout</span></th><th className={thCls}>Dítě</th><th className={`${thCls} text-right`}>Věk</th><th className={thCls}>Poz.</th><th className={`${thCls} text-right`}>CA</th><th className={`${thCls} text-right`}>Potenciál</th><th className={thCls}>Kategorie</th></tr></thead>
                  <tbody className="divide-y divide-white/5">
                    {[...pool].sort((a, b) => b.pa - a.pa).map((p) => {
                      const [a1, b1] = paEstimate(p);
                      const on = !!picks[p.id];
                      return (
                        <tr key={p.id} className={p.wk ? 'bg-amber-400/5' : ''}>
                          <td className={tdCls}><input type="checkbox" aria-label={`Přijmout ${p.name}`} checked={on} onChange={() => setPicks((x) => ({ ...x, [p.id]: on ? null : ycatOfAge(p.age) }))} className="h-4 w-4 accent-emerald-500" /></td>
                          <td className={tdCls}><div className="flex items-center gap-1.5 font-semibold text-white"><span className="truncate">{p.name}</span>{p.wk ? <WkBadge small /> : p.pa >= 75 ? <span className="rounded bg-fuchsia-500/20 px-1 text-[10px] font-bold text-fuchsia-200">talent</span> : null}</div><div className="text-xs text-slate-500">{natLabel(p.nat)}</div></td>
                          <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{p.age}</td>
                          <td className={tdCls}><PosBadge pos={p.pos} /></td>
                          <td className={`${tdCls} text-right font-bold tabular-nums text-white`}>{p.ovr}</td>
                          <td className={`${tdCls} text-right font-semibold tabular-nums ${p.wk ? 'text-amber-300' : 'text-fuchsia-300'}`}>{a1 === b1 ? a1 : `${a1}–${b1}`}</td>
                          <td className={tdCls}><select aria-label={`Kategorie – ${p.name}`} disabled={!on} className={sel} value={picks[p.id] || ycatOfAge(p.age)} onChange={(e) => { const v = e.target.value; setPicks((x) => ({ ...x, [p.id]: v })); }}>{catsFor(p.age).map((c) => <option key={c} value={c}>{c}{KID_LABEL[c] ? ` · ${KID_LABEL[c]}` : ''} ({A.sq[c].length}/{ymaxOf(c)})</option>)}</select></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {over.length > 0 && <p className="mt-2 text-xs text-rose-300">Přeplněné kategorie: {over.join(', ')} – někoho zařaď jinam nebo nepřijímej.</p>}
            </>
          ) : (
            <>
              {!R.open && <div className="mb-3 flex items-center gap-2 rounded-lg border border-slate-600/40 bg-white/5 px-3 py-2 text-slate-300"><Lock className="h-4 w-4 shrink-0" />{R.why}</div>}
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Věk dětí</div>
              <div className="flex flex-wrap gap-1" role="group" aria-label="Předvolby věku">
                {RECRUIT_PRESETS.map(([a, b, l]) => <button key={l} type="button" aria-pressed={lo === a && hi === b} onClick={() => { setLo(a); setHi(b); }} className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${lo === a && hi === b ? 'fm-acc-bg' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}>{l}</button>)}
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-300">
                <label className="flex items-center gap-1.5">od<select aria-label="Věk od" className={sel} value={lo} onChange={(e) => { const v = +e.target.value; setLo(v); if (hi < v) setHi(v); }}>{Array.from({ length: 12 }, (_, i) => i + 6).map((v) => <option key={v} value={v}>{v} let</option>)}</select></label>
                <label className="flex items-center gap-1.5">do<select aria-label="Věk do" className={sel} value={hi} onChange={(e) => { const v = +e.target.value; setHi(v); if (lo > v) setLo(v); }}>{Array.from({ length: 12 }, (_, i) => i + 6).map((v) => <option key={v} value={v}>{v} let</option>)}</select></label>
                <span className="text-slate-500">→ kategorie {ycatOfAge(lo)}{ycatOfAge(hi) !== ycatOfAge(lo) ? `–${ycatOfAge(hi)}` : ''}</span>
              </div>
              <div className="mt-4 mb-1 flex items-center justify-between text-xs"><span className="font-semibold uppercase tracking-wide text-slate-400">Investice do náboru</span><b className="fm-display text-lg text-white">{fmtMoney(bud)}</b></div>
              <input type="range" min={R.min} max={R.max} step={step} value={clamp(bud, R.min, R.max)} onChange={(e) => setBud(+e.target.value)} aria-label="Rozpočet náboru" className="w-full" style={{ accentColor: 'var(--acc)' }} />
              <div className="flex justify-between text-[11px] text-slate-500"><span>{fmtMoney(R.min)}</span><span>doporučeno {fmtMoney(R.ref)}</span><span>{fmtMoney(R.max)}</span></div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <StatTile label="Očekávaný počet dětí" value={`${pv.lo}–${pv.hi}`} />
                <StatTile label="Šance na talent" value={`${Math.round(pv.talent * 100)} %`} tone="text-fuchsia-300" sub="potenciál 75+" />
                <StatTile label="Zázračné dítě" value={`${(pv.wk * 100).toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} %`} tone="text-amber-300" sub="na každé dítě" />
              </div>
              <p className="mt-2 text-xs text-slate-500">Vyšší investice znamená víc dětí a větší šanci na talent. Kvalita akademie zvedá potenciál. Pokladna po náboru: <b className={game.balance - bud < 0 ? 'text-rose-300' : 'text-slate-300'}>{fmtMoney(game.balance - bud)}</b>.</p>
            </>
          )}
        </div>
        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-white/10 px-4 py-2.5">
          {pool.length ? (
            <>
              <span className="mr-auto text-xs text-slate-400">Vybráno {chosen.length} z {pool.length}</span>
              <button type="button" onClick={() => sign(false)} className={btnGhost}>Nepřijmout nikoho</button>
              <button type="button" disabled={!chosen.length || over.length > 0} onClick={() => sign(true)} className={btnPrimary}><Check className="h-4 w-4" />Přijmout vybrané ({chosen.length})</button>
            </>
          ) : (
            <>
              <button type="button" onClick={onClose} className={btnGhost}>Zavřít</button>
              <button type="button" disabled={!R.open || game.balance < bud} onClick={run} className={btnPrimary}><Sprout className="h-4 w-4" />Spustit nábor ({fmtMoney(bud)})</button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
/* ---- Mládež: přehrávání zápasu dětské / mládežnické kategorie ---- */
function YouthMatchViewer({ game, cat, x, len, title, onClose }) {
  const [t, setT] = useState(0);
  const [run, setRun] = useState(true);
  const [sp, setSp] = useState(3);
  useEscape(true, onClose);
  const ref = useRef({ run, sp, len });
  ref.current = { run, sp, len };
  useEffect(() => {
    let raf; let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const c = ref.current;
      if (c.run) setT((v) => { const n = Math.min(c.len + 0.5, v + dt * c.sp); if (n >= c.len + 0.5) setRun(false); return n; });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  const H = CLUB_BY_ID[x.h]; const Aw = CLUB_BY_ID[x.a];
  const ev = x.ev || [];
  const shown = ev.filter((e) => e.m <= t);
  const hs = shown.filter((e) => e.k === 'goal' && e.s === 'h').length;
  const as = shown.filter((e) => e.k === 'goal' && e.s === 'a').length;
  const done = t >= len;
  const nx = ev.find((e) => e.m > t);
  const lastE = shown[shown.length - 1];
  const wx = 50 + Math.sin(t * 0.9) * 26 + Math.sin(t * 2.3) * 8;
  const wy = 32 + Math.sin(t * 1.3 + 1) * 16;
  let bx = wx; let by = wy;
  if (nx && nx.m - t < 1.5) { const k = clamp(1 - (nx.m - t) / 1.5, 0, 1); const gx = nx.s === 'h' ? 88 : 12; bx = wx + (gx - wx) * k; by = wy + (32 - wy) * k; }
  const flash = lastE && lastE.k === 'goal' && t - lastE.m < 1.2;
  if (flash) { bx = lastE.s === 'h' ? 97 : 3; by = 32; }
  const n = isKidCat(cat) ? 7 : 11;
  const dots = (side) => Array.from({ length: n }, (_, i) => {
    const row = i === 0 ? 0 : Math.ceil(i / 3);
    const col = i === 0 ? 1 : (i - 1) % 3;
    const bx0 = i === 0 ? 4 : 14 + row * (n === 7 ? 13 : 9);
    const y0 = i === 0 ? 32 : 12 + col * 20;
    const x0 = side === 'h' ? bx0 : 100 - bx0;
    return [clamp(x0 + (bx - 50) * 0.25 + Math.sin(t * 1.7 + i) * 1.5, 2, 98), clamp(y0 + (by - 32) * 0.2 + Math.cos(t * 1.4 + i) * 1.5, 3, 61)];
  });
  const kc = kitColors(x.h, x.a);
  const icon = { goal: '⚽', save: '🧤', post: '🥅', chance: '•' };
  const txt = (e) => { const tm = e.s === 'h' ? H : Aw; const nm = tm ? tm.nick : ''; return e.k === 'goal' ? `GÓL! ${e.n || ''} (${nm})` : e.k === 'save' ? `Zákrok brankáře – šance týmu ${nm}` : e.k === 'post' ? `Tyč! ${nm} těsně neskóroval` : `Šance pro ${nm}`; };
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-2 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Zápas ${cat}`} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/10 shadow-2xl" style={{ background: 'rgba(11,15,23,.98)' }}>
        <header className="flex shrink-0 items-center gap-2 border-b border-white/10 px-4 py-2">
          <MonitorPlay className="h-4 w-4 text-lime-300" />
          <div className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-200">{title} · {cat}{KID_LABEL[cat] ? ` – ${KID_LABEL[cat]}` : ''} · {len} min</div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white" aria-label="Zavřít"><X className="h-5 w-5" /></button>
        </header>
        <div className="flex items-center justify-center gap-3 px-4 py-2">
          <ClubBadge club={H} size="sm" /><span className="min-w-0 flex-1 truncate text-right font-semibold text-white">{H ? H.nick : ''}</span>
          <span className="fm-display rounded-lg bg-black/40 px-3 py-0.5 text-2xl font-bold tabular-nums text-white" aria-live="polite">{hs}:{as}</span>
          <span className="min-w-0 flex-1 truncate font-semibold text-white">{Aw ? Aw.nick : ''}</span><ClubBadge club={Aw} size="sm" />
        </div>
        <div className="relative mx-4 overflow-hidden rounded-xl border border-white/10">
          <svg viewBox="0 0 100 64" className="block h-auto w-full" role="img" aria-label={`Minuta ${Math.min(len, Math.floor(t))}, stav ${hs}:${as}`}>
            {Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 10} y="0" width="10" height="64" fill={i % 2 ? '#166534' : '#15803d'} />)}
            <g fill="none" stroke="rgba(255,255,255,.55)" strokeWidth=".4"><rect x="1" y="1" width="98" height="62" /><line x1="50" y1="1" x2="50" y2="63" /><circle cx="50" cy="32" r="7" /><rect x="1" y="20" width="10" height="24" /><rect x="89" y="20" width="10" height="24" /><rect x="0" y="28" width="1" height="8" /><rect x="99" y="28" width="1" height="8" /></g>
            {dots('h').map(([px, py], i) => <circle key={`h${i}`} cx={px} cy={py} r="1.7" fill={kc.home[0]} stroke="#0f172a" strokeWidth=".3" />)}
            {dots('a').map(([px, py], i) => <circle key={`a${i}`} cx={px} cy={py} r="1.7" fill={kc.away[0]} stroke="#0f172a" strokeWidth=".3" />)}
            <circle cx={bx} cy={by} r="1.1" fill="#fff" stroke="#111" strokeWidth=".25" />
          </svg>
          {flash && <div className="pointer-events-none absolute inset-0 grid place-items-center"><span className="fm-display rounded-xl bg-black/60 px-5 py-1 text-3xl font-black tracking-widest text-amber-300">GÓL!</span></div>}
          <span className="absolute left-2 top-2 rounded-md bg-black/60 px-2 py-0.5 text-xs font-bold tabular-nums text-white">{done ? 'KONEC' : `${Math.floor(t)}′`}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 px-4 py-2">
          <button type="button" onClick={() => { if (done) { setT(0); setRun(true); } else setRun(!run); }} className={`${btnGhost} py-1`} aria-label={run ? 'Pozastavit přehrávání' : 'Přehrát'}>{run ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{done ? 'Znovu' : run ? 'Pauza' : 'Hrát'}</button>
          <div className="flex rounded-lg bg-black/30 p-0.5" role="group" aria-label="Rychlost">{[1, 3, 10].map((s) => <button key={s} type="button" aria-pressed={sp === s} onClick={() => setSp(s)} className={`rounded-md px-2 py-1 text-xs font-bold ${sp === s ? 'bg-emerald-500 text-slate-950' : 'text-slate-200 hover:bg-white/10'}`}>{s}×</button>)}</div>
          <button type="button" onClick={() => { setT(len + 0.5); setRun(false); }} className={`${btnGhost} ml-auto py-1`}><SkipForward className="h-4 w-4" />Výsledek</button>
        </div>
        <div className="fm-scroll min-h-0 flex-1 overflow-y-auto border-t border-white/10 px-4 py-2" style={{ minHeight: 90 }}>
          {!shown.length && <p className="py-2 text-center text-xs text-slate-500">Zápas začíná…</p>}
          {[...shown].reverse().map((e, i) => <div key={i} className={`flex items-center gap-2 py-0.5 text-xs ${e.k === 'goal' ? 'font-bold text-amber-200' : 'text-slate-300'}`}><span className="w-8 shrink-0 text-right tabular-nums text-slate-500">{e.m}′</span><span>{icon[e.k]}</span><span className="min-w-0 truncate">{txt(e)}</span></div>)}
          {done && x.pen && <div className="py-1 text-xs font-bold text-sky-200">Rozhodly penalty: postupuje {CLUB_BY_ID[x.pen === 'h' ? x.h : x.a] ? CLUB_BY_ID[x.pen === 'h' ? x.h : x.a].nick : ''}.</div>}
        </div>
      </div>
    </div>
  );
}
/* ---- Mládež: dětské turnaje kategorie ---- */
function YouthTours({ game, cat, onWatch }) {
  const A = game.academy;
  const tours = (A.tours || []).filter((T) => T.cat === cat && T.season === game.season);
  const me = game.clubId;
  const nick = (id) => (CLUB_BY_ID[id] ? CLUB_BY_ID[id].nick : id);
  const stL = { A: 'Sk. A', B: 'Sk. B', SF: 'Semifinále', '3': 'O 3. místo', F: 'Finále' };
  if (!tours.length) return <p className="py-3 text-center text-xs text-slate-500">Kategorie {cat} letos žádný turnaj nehraje.</p>;
  return (
    <div className="space-y-2" aria-label={`Turnaje ${cat}`}>
      {tours.map((T) => (
        <div key={T.id} className="rounded-lg border border-white/10 bg-black/20 p-2">
          <div className="flex items-center gap-1.5 text-xs"><Medal className="h-3.5 w-3.5 shrink-0 text-lime-300" /><span className="min-w-0 flex-1 truncate font-semibold text-white">{T.name}</span>{T.done ? <span className={`shrink-0 rounded px-1.5 font-bold ${T.place === 1 ? 'bg-amber-400 text-slate-950' : 'bg-lime-500/15 text-lime-200'}`}>{T.place}. místo</span> : <span className="shrink-0 text-slate-500">{fmtDateCz(T.date, true)}</span>}</div>
          {!T.done && <div className="mt-1 text-[11px] text-slate-500">8 týmů: {T.teams.map(nick).join(', ')}</div>}
          {T.done && (
            <div className="mt-1 space-y-0.5">
              {T.m.filter((x) => x.h === me || x.a === me || x.st === 'F').map((x, i) => {
                const mine = x.h === me || x.a === me;
                return (
                  <div key={i} className={`flex items-center gap-1 rounded px-1 py-0.5 text-[11px] ${mine ? 'fm-acc-soft' : ''}`}>
                    <span className="w-16 shrink-0 text-slate-500">{stL[x.st]}</span>
                    <span className="min-w-0 flex-1 truncate text-slate-200">{nick(x.h)} – {nick(x.a)}</span>
                    <b className="shrink-0 tabular-nums text-white">{x.hg}:{x.ag}{x.pen ? ' pen.' : ''}</b>
                    {mine && x.ev && <button type="button" onClick={() => onWatch({ x, len: YT_LEN[cat] || 30, title: `${T.name} · ${stL[x.st]}` })} className="shrink-0 rounded p-0.5 text-lime-300 hover:bg-white/10" aria-label={`Sledovat zápas ${nick(x.h)} – ${nick(x.a)}`}><MonitorPlay className="h-3.5 w-3.5" /></button>}
                  </div>
                );
              })}
              <div className="pt-0.5 text-[11px] text-slate-500">Vítěz: <b className="text-slate-300">{nick(T.win)}</b></div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function YouthScreen({ game, act }) {
  const [cat, setCat] = useState('U21');
  const [low, setLow] = useState('kola');
  const [gAdd, setGAdd] = useState('');
  const [profile, setProfile] = useState(null);
  const [view, setView] = useState(null);
  const [recruitOpen, setRecruitOpen] = useState(false);
  const [watch, setWatch] = useState(null);
  const A = game.academy;
  if (!A) return <section className={`${cardCls} p-6 text-sm text-slate-400`}>Akademie se připravuje…</section>;
  const sq = [...(A.sq[cat] || [])].sort(byPos);
  const L = A.lg[cat];
  const table = youthTable(game, cat);
  const vr = view === null ? (L.r > 0 ? L.r - 1 : 0) : clamp(view, 0, L.fx.length - 1);
  const round = L.fx[vr] || [];
  const mentors = game.players[game.clubId].filter((m) => m.age >= 24).sort((x, y) => playerAttrs(y).lea - playerAttrs(x).lea);
  const nameOf = Object.fromEntries(game.players[game.clubId].map((m) => [m.id, m.name]));
  const hasB = !!(game.reserveId && game.players[game.reserveId]);
  const wkAll = YCATS.reduce((s, c) => s + A.sq[c].filter((p) => p.wk).length, 0);
  const avgCa = sq.length ? Math.round(sq.reduce((s, p) => s + p.ovr, 0) / sq.length) : 0;
  const me = table.find((r) => r.id === game.clubId);
  const sel = 'w-full rounded-md border border-white/15 bg-slate-950 px-1.5 py-1 text-xs text-white';
  const iso = game.date;
  const prof = profile ? findUserPlayer(game, profile) : null;
  const btn = 'inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-xs font-bold transition-colors';
  const chip = 'whitespace-nowrap rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-1.5 text-xs text-slate-300';
  const guests = cat === 'U21' ? u21Guests(game) : [];
  const nx = cat === 'U21' ? nextYouthRound(game, 'U21') : null;
  const gCands = cat === 'U21' ? [...(game.players[game.clubId] || []).map((x) => ({ p: x, w: 'A' })), ...(hasB ? game.players[game.reserveId].map((x) => ({ p: x, w: 'B' })) : [])].filter(({ p: x }) => !(x.injury > 0) && !(A.guests || []).includes(x.id)).sort((a, b) => (a.p.sh ?? 70) - (b.p.sh ?? 70)) : [];
  const scorers = low === 'strelci' ? youthScorers(game, cat, 12) : [];
  const decN = cat === 'U21' ? sq.filter((x) => x.ydec).length : 0;
  const ri = recruitInfo(game);
  const kid = isKidCat(cat);
  if (!L) return <section className={`${cardCls} p-6 text-sm text-slate-400`}>Kategorie se připravuje…</section>;
  return (
    <div className="flex flex-col gap-3 lg:h-full">
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <div className="flex flex-wrap rounded-xl border border-white/10 bg-slate-900/80 p-1" role="tablist" aria-label="Věkové kategorie">
          {YCATS.map((c) => <React.Fragment key={c}>{c === 'U13' && <span className="mx-1 self-center text-[10px] font-bold uppercase tracking-wider text-lime-300/80" aria-hidden="true">Děti</span>}<button type="button" role="tab" aria-selected={cat === c} title={KID_LABEL[c] || yAgeLabel(c)} onClick={() => { setCat(c); setView(null); if (!isKidCat(c) && low === 'turnaje') setLow('kola'); }} className={`rounded-lg px-2.5 py-1.5 text-sm font-bold tabular-nums transition-colors xl:px-3 ${cat === c ? 'fm-acc-bg' : isKidCat(c) ? 'text-lime-200 hover:bg-white/5' : 'text-slate-300 hover:bg-white/5'}`}>{c}<span className="ml-1 text-xs font-semibold opacity-70">{(A.sq[c] || []).length}</span></button></React.Fragment>)}
        </div>
        <span className={chip} title="Průměrné CA kategorie">Ø CA <b className="text-white">{avgCa}</b></span>
        {me && <span className={chip}>Liga: <b className="text-white">{me.pos}. místo</b></span>}
        <span className={chip} title="Kvalita akademie (zařízení, reputace) ovlivňuje talent nových hráčů">Akademie <b className="text-white">{Math.round(academyQuality(game) * 100)} %</b></span>
        <span className={`${chip} flex items-center gap-1.5`}><Sparkles className="h-3.5 w-3.5 text-amber-300" />Zázračné děti <b className="text-amber-200">{wkAll}</b></span>
        <button type="button" onClick={() => setRecruitOpen(true)} title={ri.open ? 'Nábor dětí je otevřený (jednou za sezónu)' : ri.why} className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${ri.pending ? 'bg-amber-400 text-slate-950 hover:bg-amber-300' : ri.open ? 'fm-acc-bg hover:brightness-110' : 'border border-white/10 bg-slate-900/80 text-slate-300 hover:bg-white/5'}`}><UserPlus className="h-3.5 w-3.5" />{ri.pending ? `Nábor: vyber děti (${A.recruit.pool.length})` : ri.open ? 'Nábor dětí' : 'Nábor dětí (proběhl)'}</button>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12 lg:grid-rows-1">
        <section className={`${cardCls} flex min-h-0 flex-col p-3 lg:col-span-8 xl:col-span-9`}>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="fm-display flex items-center gap-2 text-base font-bold text-white"><Sprout className="fm-acc h-4 w-4" />{kid ? `${KID_LABEL[cat]} ${cat}` : `Kádr ${cat}`} <span className="text-sm font-semibold text-slate-400">({sq.length} {kid ? plural(sq.length, 'dítě', 'děti', 'dětí') : 'hráčů'}, {yAgeLabel(cat)})</span></h2>
            <label className="flex items-center gap-1.5 text-xs text-slate-400" title={(YPLANS[(A.plan || {})[cat] || ''] || YPLANS['']).desc}><Dumbbell className="h-3.5 w-3.5" />Tréninkový plán<select aria-label={`Tréninkový plán ${cat}`} className="rounded-md border border-white/15 bg-slate-950 px-1.5 py-1 text-xs font-semibold text-white" value={(A.plan || {})[cat] || ''} onChange={(e) => { const v = e.target.value; act((g) => setYouthPlan(g, cat, v)); }}>{Object.entries(YPLANS).map(([k, x]) => <option key={k} value={k}>{x.label}</option>)}</select></label>
          </div>
          {cat === 'U21' && (
            <div className="mb-2 flex shrink-0 flex-wrap items-center gap-1.5 rounded-lg border border-sky-500/25 bg-sky-500/5 px-2 py-1.5 text-xs" aria-label="Hráči A-týmu v zápase U21">
              <span className="flex items-center gap-1 font-semibold text-sky-200"><Activity className="h-3.5 w-3.5" />Za U21 v příštím zápase{nx && nx.date ? ` (${fmtDateCz(nx.date, true)})` : ''}:</span>
              {!guests.length && <span className="text-slate-400">nikdo z A/B-týmu</span>}
              {guests.map((x) => (
                <span key={x.id} className="inline-flex items-center gap-1 rounded-md bg-sky-500/15 px-1.5 py-0.5 text-sky-100">{x.name}<span className="tabular-nums text-sky-300/80">{Math.round(x.sh ?? 70)} %</span><button type="button" aria-label={`Zrušit nominaci: ${x.name}`} onClick={() => act((g) => toggleU21Guest(g, x.id))} className="rounded hover:bg-white/10"><X className="h-3 w-3" /></button></span>
              ))}
              {guests.length < 5 && (
                <span className="ml-auto inline-flex items-center gap-1">
                  <select aria-label="Poslat hráče A/B-týmu do zápasu U21" value={gAdd} onChange={(e) => setGAdd(e.target.value)} className={`${sel} w-52`}>
                    <option value="">Hráč A/B-týmu (zápasová kondice)…</option>
                    {gCands.map(({ p: x, w }) => <option key={x.id} value={x.id}>{x.name} · {Math.round(x.sh ?? 70)} %{w === 'B' ? ' · B-tým' : ''}</option>)}
                  </select>
                  <button type="button" disabled={!gAdd} onClick={() => { const id = gAdd; setGAdd(''); act((g) => toggleU21Guest(g, id)); }} className={`${btn} bg-sky-500 text-slate-950 hover:bg-sky-400 disabled:opacity-40`}>Poslat za U21</button>
                </span>
              )}
              {decN > 0 && <span className="w-full text-amber-300">{decN === 1 ? '1 hráč překročil' : `${decN} hráčů překročilo`} 21 let – o jejich smlouvě rozhodni ve Schránce.</span>}
            </div>
          )}
          <div className="fm-scroll min-h-0 flex-1 overflow-auto">
            <table className="w-full table-fixed text-sm" style={{ minWidth: 520 }}>
              <thead className="fm-sticky-head sticky top-0 z-10 border-b border-white/10">
                <tr><th className={`${thCls} w-14 xl:w-16`}>Poz.</th><th className={thCls}>Hráč</th><th className={`${thCls} w-10 text-right xl:w-11`}>Věk</th><th className={`${thCls} w-10 text-right xl:w-11`}>CA</th><th className={`${thCls} w-16 text-right`}>PA</th><th className={`${thCls} w-32 xl:w-36`}>Zaměření<span className="xl:hidden"> / mentor</span></th><th className={`${thCls} hidden w-40 xl:table-cell`}>Mentor</th><th className={`${thCls} w-24 text-right xl:w-32`}>Posun</th></tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {!sq.length && <tr><td colSpan={8} className="py-8 text-center text-slate-500">V kategorii zatím nikdo není.</td></tr>}
                {sq.map((p) => {
                  const [lo2, hi2] = paEstimate(p);
                  return (
                    <tr key={p.id} className={p.wk ? 'bg-amber-400/5' : 'hover:bg-white/[0.03]'}>
                      <td className={tdCls}><PosKeyCell p={p} /></td>
                      <td className={tdCls}>
                        <button type="button" onClick={() => setProfile(p.id)} className={`flex max-w-full items-center gap-1.5 text-left font-semibold hover:text-sky-300 ${p.wk ? 'text-amber-100' : 'text-white'}`}><span className="truncate">{p.name}</span>{p.wk && <WkBadge small />}{p.ydec && <span className="shrink-0 rounded bg-amber-400/15 px-1 text-[10px] font-bold text-amber-300" title="Končí mládežnická smlouva – rozhodni ve Schránce">končí smlouva</span>}</button>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500"><span className="whitespace-nowrap tabular-nums">{p.yapps || 0} z. · {p.ygoals || 0} g.</span>{(recentUp(p, 'ca', iso) || ATTR_KEYS.some((k) => recentUp(p, k, iso))) && <GrowthChips p={p} iso={iso} max={1} />}</div>
                      </td>
                      <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{p.age}</td>
                      <td className={`${tdCls} fm-display whitespace-nowrap text-right text-lg font-bold tabular-nums ${ovrTone(p.ovr)}`} title={p.j ? `CA ${p.j.ca} → ${p.ovr} od ${seasonLabel(p.j.s)}` : undefined}>{p.ovr}{p.j && p.ovr > p.j.ca && <sup className="ml-0.5 font-sans text-[10px] font-semibold text-emerald-300/90">+{p.ovr - p.j.ca}</sup>}</td>
                      <td className={`${tdCls} whitespace-nowrap text-right text-xs font-semibold tabular-nums ${p.wk ? 'text-amber-300' : 'text-fuchsia-300'}`}>{lo2 === hi2 ? lo2 : `${lo2}–${hi2}`}</td>
                      <td className={tdCls}><select aria-label={`Zaměření – ${p.name}`} className={sel} value={p.tf || ''} onChange={(e) => { const v = e.target.value; act((g) => setTrainFocus(g, p.id, v)); }}>{Object.entries(IND_FOCUS).map(([k, x]) => <option key={k} value={k}>{x.label}</option>)}</select>
                        <select aria-label={`Mentor (kompaktní) – ${p.name}`} className={`${sel} mt-1 xl:hidden`} value={p.mentor && nameOf[p.mentor] ? p.mentor : ''} onChange={(e) => { const v = e.target.value; act((g) => setMentor(g, p.id, v)); }}><option value="">Bez mentora</option>{mentors.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></td>
                      <td className={`${tdCls} hidden xl:table-cell`}><select aria-label={`Mentor – ${p.name}`} className={sel} value={p.mentor && nameOf[p.mentor] ? p.mentor : ''} onChange={(e) => { const v = e.target.value; act((g) => setMentor(g, p.id, v)); }}><option value="">Bez mentora</option>{mentors.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></td>
                      <td className={`${tdCls} text-right`}>
                        {YNEXT[cat] ? (
                          <button type="button" onClick={() => act((g) => promoteYouth(g, p.id, YNEXT[cat]))} title={`Posunout do kategorie ${YNEXT[cat]}`} className={`${btn} bg-sky-500/15 text-sky-200 ring-1 ring-sky-500/30 hover:bg-sky-500/25`}><GraduationCap className="h-3.5 w-3.5" />{YNEXT[cat]}</button>
                        ) : (
                          <span className="inline-flex gap-1">
                            {hasB && <button type="button" onClick={() => act((g) => promoteYouth(g, p.id, 'B'))} title="Podepsat profesionální smlouvu a přesunout do B-týmu" aria-label={`${p.name} do B-týmu`} className={`${btn} bg-sky-500/15 text-sky-200 ring-1 ring-sky-500/30 hover:bg-sky-500/25`}><GraduationCap className="h-3.5 w-3.5" />B</button>}
                            <button type="button" onClick={() => act((g) => promoteYouth(g, p.id, 'A'))} title="Podepsat profesionální smlouvu a přesunout do A-týmu" aria-label={`${p.name} do A-týmu`} className={`${btn} fm-acc-bg hover:brightness-110`}><GraduationCap className="h-3.5 w-3.5" /><span>A<span className="hidden xl:inline">-tým</span></span></button>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className={`${cardCls} flex min-h-0 flex-col p-3 lg:col-span-4 xl:col-span-3`}>
          <h2 className="fm-display mb-2 flex items-center gap-2 text-base font-bold text-white"><Trophy className="fm-acc h-4 w-4" />Liga {cat}<span className="text-xs font-semibold text-slate-400">· odehráno {L.r}/{L.fx.length} kol</span></h2>
          <div className="fm-scroll min-h-0 flex-1 overflow-y-auto pr-1">
            <table className="w-full text-sm tabular-nums">
              <thead><tr className="border-b border-white/10 text-xs text-slate-500"><th className="w-6 py-1 text-left font-semibold">#</th><th className="py-1 text-left font-semibold">Tým</th><th className="w-7 py-1 text-right font-semibold">Z</th><th className="w-12 py-1 text-right font-semibold">Skóre</th><th className="w-8 py-1 text-right font-semibold">B</th><th className="hidden w-16 py-1 pl-2 text-right font-semibold 2xl:table-cell">Forma</th></tr></thead>
              <tbody>
                {table.map((r) => {
                  const c = CLUB_BY_ID[r.id]; const mine = r.id === game.clubId;
                  return (
                    <tr key={r.id} className={mine ? 'fm-acc-soft' : 'border-b border-white/5'} style={mine ? { boxShadow: 'inset 3px 0 0 var(--acc)' } : undefined}>
                      <td className="py-1 pl-1 text-xs text-slate-400">{r.pos}</td>
                      <td className="max-w-0 py-1"><div className="flex items-center gap-1.5"><ClubBadge club={c} size={18} /><span className={`truncate ${mine ? 'font-bold text-white' : 'text-slate-200'}`}>{c.nick} {cat}</span></div></td>
                      <td className="py-1 text-right text-slate-400">{r.p}</td>
                      <td className="whitespace-nowrap py-1 text-right text-xs text-slate-300">{r.gf}:{r.ga}</td>
                      <td className="fm-display py-1 text-right font-bold text-white">{r.pts}</td>
                      <td className="hidden py-1 pl-2 2xl:table-cell"><div className="flex justify-end"><FormDots form={r.form} size={8} /></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="mt-3 border-t border-white/10 pt-2">
              <div className={`mb-1.5 grid ${kid ? 'grid-cols-3' : 'grid-cols-2'} gap-0.5 rounded-lg bg-black/30 p-0.5 text-xs font-semibold`} role="tablist" aria-label="Výsledky, střelci nebo turnaje">
                <button type="button" role="tab" aria-selected={low === 'kola'} onClick={() => setLow('kola')} className={`rounded-md py-1 ${low === 'kola' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-slate-200'}`}>{kid ? 'Kola' : 'Výsledky kol'}</button>
                <button type="button" role="tab" aria-selected={low === 'strelci'} onClick={() => setLow('strelci')} className={`rounded-md py-1 ${low === 'strelci' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-slate-200'}`}>Střelci</button>
                {kid && <button type="button" role="tab" aria-selected={low === 'turnaje'} onClick={() => setLow('turnaje')} className={`rounded-md py-1 ${low === 'turnaje' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-slate-200'}`}>Turnaje</button>}
              </div>
              {low === 'turnaje' && kid ? <YouthTours game={game} cat={cat} onWatch={setWatch} /> : low === 'strelci' ? (
                <div className="space-y-0.5" aria-label={`Střelci ligy ${cat}`}>
                  {!scorers.length && <p className="py-3 text-center text-xs text-slate-500">Zatím nikdo neskóroval.</p>}
                  {scorers.map((x, i) => {
                    const mine = x.t === game.clubId; const c = CLUB_BY_ID[x.t];
                    return (
                      <div key={`${x.t}-${x.n}`} className={`flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs ${mine ? 'fm-acc-soft font-semibold' : ''}`}>
                        <span className="w-4 text-right tabular-nums text-slate-500">{i + 1}.</span>
                        {c && <ClubBadge club={c} size={14} />}
                        <span className="min-w-0 flex-1 truncate text-slate-200">{x.n}</span>
                        <b className="tabular-nums text-white">{x.g}</b>
                      </div>
                    );
                  })}
                </div>
              ) : (
              <>
              <div className="mb-1.5 flex items-center justify-between">
                <button type="button" onClick={() => setView(vr - 1)} disabled={vr <= 0} className="rounded-md p-1 text-slate-300 hover:bg-white/10 disabled:opacity-30" aria-label="Předchozí kolo"><ChevronLeft className="h-4 w-4" /></button>
                <span className="text-xs font-bold text-slate-200">{vr + 1}. kolo z {L.fx.length}{vr >= L.r ? ' · zatím nehráno' : ''}</span>
                <button type="button" onClick={() => setView(vr + 1)} disabled={vr >= L.fx.length - 1} className="rounded-md p-1 text-slate-300 hover:bg-white/10 disabled:opacity-30" aria-label="Další kolo"><ChevronRight className="h-4 w-4" /></button>
              </div>
              <div className="space-y-0.5">
                {round.map((f, i) => {
                  const mine = f.h === game.clubId || f.a === game.clubId;
                  return (
                    <div key={i} className={`flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs ${mine ? 'fm-acc-soft font-semibold' : ''}`}>
                      <span className="min-w-0 flex-1 truncate text-right text-slate-200">{CLUB_BY_ID[f.h].nick}</span>
                      <ClubBadge club={CLUB_BY_ID[f.h]} size={16} />
                      <span className="w-10 text-center font-bold tabular-nums text-white">{f.hg === null ? '–:–' : `${f.hg}:${f.ag}`}</span>
                      <ClubBadge club={CLUB_BY_ID[f.a]} size={16} />
                      <span className="min-w-0 flex-1 truncate text-slate-200">{CLUB_BY_ID[f.a].nick}</span>
                      {mine && f.ev ? <button type="button" onClick={() => setWatch({ x: f, len: YLEN[cat] || 70, title: `${vr + 1}. kolo ligy` })} className="shrink-0 rounded p-0.5 text-lime-300 hover:bg-white/10" aria-label={`Sledovat zápas ${CLUB_BY_ID[f.h].nick} – ${CLUB_BY_ID[f.a].nick}`} title="Sledovat zápas"><MonitorPlay className="h-3.5 w-3.5" /></button> : <span className="w-[18px] shrink-0" />}
                    </div>
                  );
                })}
              </div>
              </>
              )}
              <p className="mt-2 text-xs text-slate-500">{kid ? 'Dětské ligy a turnaje se hrají automaticky, zápasy našeho týmu si můžeš přehrát.' : 'Mládežnické ligy se hrají automaticky souběžně s koly A-týmu.'}</p>
            </div>
          </div>
        </section>
      </div>
      {prof && <PlayerModal game={game} act={act} player={prof.p} onClose={() => setProfile(null)} />}
      {recruitOpen && <RecruitDialog game={game} act={act} onClose={() => setRecruitOpen(false)} />}
      {watch && <YouthMatchViewer game={game} cat={cat} x={watch.x} len={watch.len} title={watch.title} onClose={() => setWatch(null)} />}
    </div>
  );
}

function YouthDecView({ game, m, onDec }) {
  const D = m.youthDec;
  const hasB = !!(game.reserveId && game.players[game.reserveId]);
  const left = D.ids.filter((id) => !D.done[id]).length;
  const res = { A: ['A-tým', 'text-emerald-300'], B: ['B-tým', 'text-sky-300'], release: ['odešel z klubu', 'text-slate-400'], gone: ['už není v U21', 'text-slate-500'] };
  const btn = 'inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-xs font-bold transition-colors';
  return (
    <div className="mt-5 rounded-xl border border-white/10 bg-black/25 p-3" aria-label="Rozhodnutí o mládežnických smlouvách">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Profesionální smlouva, nebo odchod?</h3>
        {D.status === 'pending' ? <span className="rounded-md bg-amber-400/15 px-2 py-0.5 text-xs font-semibold text-amber-300">Rozhodni do {fmtDateCz(D.due)}</span> : <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">Vyřízeno</span>}
      </div>
      <div className="divide-y divide-white/5">
        {D.ids.map((id) => {
          const loc = findUserPlayer(game, id);
          const how = D.done[id];
          const p = loc ? loc.p : null;
          const [lo, hi] = p ? paEstimate(p) : [0, 0];
          return (
            <div key={id} className="flex flex-wrap items-center gap-2 py-1.5">
              {p ? <PosBadge pos={p.pos} /> : <span className="w-11" />}
              <div className="min-w-0 flex-1 leading-tight">
                <div className={`truncate font-semibold ${p ? 'text-white' : 'text-slate-400'}`}>{p ? p.name : (D.names && D.names[id]) || 'Hráč'}</div>
                {p && <div className="text-xs text-slate-400">{p.age} let · CA <b className={ovrTone(p.ovr)}>{p.ovr}</b> · PA <b className="text-fuchsia-300">{lo === hi ? lo : `${lo}–${hi}`}</b> · {p.yapps || 0} z. / {p.ygoals || 0} g.</div>}
              </div>
              {how || D.status !== 'pending' || !p ? (
                <span className={`text-xs font-semibold ${(res[how] || res.gone)[1]}`}>{(res[how] || res.gone)[0]}</span>
              ) : (
                <span className="inline-flex gap-1">
                  {hasB && <button type="button" onClick={() => onDec(m.id, id, 'B')} className={`${btn} bg-sky-500/15 text-sky-200 ring-1 ring-sky-500/30 hover:bg-sky-500/25`} aria-label={`${p.name}: smlouva v B-týmu`}><GraduationCap className="h-3.5 w-3.5" />B-tým</button>}
                  <button type="button" onClick={() => onDec(m.id, id, 'A')} className={`${btn} fm-acc-bg hover:brightness-110`} aria-label={`${p.name}: smlouva v A-týmu`}><GraduationCap className="h-3.5 w-3.5" />A-tým</button>
                  <button type="button" onClick={() => onDec(m.id, id, 'release')} className={`${btn} bg-white/5 text-slate-300 ring-1 ring-white/10 hover:bg-white/10`} aria-label={`${p.name}: uvolnit`}>Uvolnit</button>
                </span>
              )}
            </div>
          );
        })}
      </div>
      {D.status === 'pending' && left > 1 && (
        <div className="mt-2 flex justify-end"><button type="button" onClick={() => onDec(m.id, 'all', 'release')} className={`${btn} bg-white/5 text-slate-300 ring-1 ring-white/10 hover:bg-white/10`}>Uvolnit všechny zbývající ({left})</button></div>
      )}
    </div>
  );
}

/* ==========================================================================
   EDITOR – obrazovka
   ========================================================================== */
const EditorNav = React.createContext(null);

function imageFileToDataUrl(file, { w, h, fit, type, quality, bg }) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type || '')) { reject(new Error('Vyber prosím obrázek (PNG, JPG nebo WebP).')); return; }
    if (file.size > 20 * 1024 * 1024) { reject(new Error('Obrázek je příliš velký (max. 20 MB).')); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
        const iw = img.naturalWidth || img.width; const ih = img.naturalHeight || img.height;
        const sc = fit === 'cover' ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
        const dw = iw * sc; const dh = ih * sc;
        ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
        let out = c.toDataURL(type, quality);
        if (!out.startsWith(`data:${type}`)) out = c.toDataURL('image/png');
        resolve(out);
      } catch (e) {
        reject(new Error('Obrázek se nepodařilo zpracovat.'));
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Soubor se nepodařilo načíst jako obrázek.')); };
    img.src = url;
  });
}

const edInp = 'w-full min-w-0 rounded-md border border-white/15 bg-slate-950 px-2 py-[3px] text-sm text-white focus:border-sky-400 focus:outline-none';
const edLbl = 'mb-0.5 block truncate text-[11px] font-semibold text-slate-400';
const edH = 'mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400';
const normTxt = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function EdText({ value, onCommit, maxLength = 40, ariaLabel, upper, allowEmpty, placeholder }) {
  const [v, setV] = useState(value || '');
  const [focus, setFocus] = useState(false);
  return (
    <input
      type="text" aria-label={ariaLabel} className={edInp} maxLength={maxLength} placeholder={placeholder}
      value={focus ? v : value || ''}
      onFocus={() => { setV(value || ''); setFocus(true); }}
      onBlur={() => setFocus(false)}
      onChange={(e) => { const t = upper ? e.target.value.toUpperCase() : e.target.value; setV(t); if (allowEmpty || t.trim()) onCommit(t); }}
    />
  );
}

function EdNum({ value, onCommit, min, max, step = 1, ariaLabel, scale = 1, digits = 0, cls }) {
  const shown = digits ? String(Math.round((value / scale) * 10 ** digits) / 10 ** digits) : String(Math.round(value / scale));
  const [v, setV] = useState(shown);
  const [focus, setFocus] = useState(false);
  return (
    <input
      type="number" inputMode="decimal" aria-label={ariaLabel} className={cls || `${edInp} tabular-nums`} min={min} max={max} step={step}
      value={focus ? v : shown}
      onFocus={() => { setV(shown); setFocus(true); }}
      onBlur={() => setFocus(false)}
      onChange={(e) => { setV(e.target.value); const n = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(n) && n >= min && n <= max) onCommit(Math.round(n * scale)); }}
    />
  );
}

function Swatches({ colors, value, onPick, label, size = 22 }) {
  return (
    <div className="flex flex-wrap gap-1.5 p-0.5" role="radiogroup" aria-label={label}>
      {colors.map((c) => (
        <button
          key={c} type="button" role="radio" aria-checked={value === c} aria-label={`${label} ${c}`} title={c} onClick={() => onPick(c)}
          className={`shrink-0 rounded-full transition-transform hover:scale-110 ${value === c ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900' : 'ring-1 ring-white/20'}`}
          style={{ width: size, height: size, background: c }}
        />
      ))}
    </div>
  );
}

function FileButton({ label, accept = 'image/*', onFile, className, icon: Icon = Upload }) {
  const ref = useRef(null);
  return (
    <label className={`inline-flex cursor-pointer items-center justify-center gap-1.5 ${className}`}>
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{label}</span>
      <input ref={ref} type="file" accept={accept} className="sr-only" aria-label={label} onChange={(e) => { const f = e.target.files && e.target.files[0]; if (f) onFile(f); if (ref.current) ref.current.value = ''; }} />
    </label>
  );
}

const ED_POS_ORDER = { BR: 0, OBR: 1, 'ZÁL': 2, 'ÚTO': 3 };
function edSquad(g, clubId, section) {
  if (clubId === g.clubId || (g.reserveId && clubId === g.reserveId)) {
    if (section === 'B') return g.reserveId ? g.players[g.reserveId] || [] : [];
    if (YAGE[section]) return g.academy ? g.academy.sq[section] || [] : [];
    return g.players[g.clubId] || [];
  }
  return g.players[clubId] || null;
}
function edClubsByCountry(g) {
  const out = {};
  Object.keys(g.clubs).forEach((id) => { if (!CLUB_BY_ID[id]) return; const cc = clubNation(id); (out[cc] = out[cc] || []).push(id); });
  if (g.reserveId && CLUB_BY_ID[g.reserveId] && !g.clubs[g.reserveId]) (out[clubNation(g.reserveId)] = out[clubNation(g.reserveId)] || []).push(g.reserveId);
  Object.values(out).forEach((arr) => arr.sort((a, b) => {
    if (a === g.clubId || b === g.clubId) return a === g.clubId ? -1 : 1;
    const ta = g.clubs[a] ? tierOf(g, a) : 9; const tb = g.clubs[b] ? tierOf(g, b) : 9;
    return ta - tb || CLUB_BY_ID[a].name.localeCompare(CLUB_BY_ID[b].name, 'cs');
  }));
  return out;
}
function edCountryOptions(g, byC) {
  const uc = userNation(g);
  return [uc, ...Object.keys(byC).filter((c) => c !== uc).sort((a, b) => countryName(a).localeCompare(countryName(b), 'cs'))];
}

function EditorScreen({ game, act, notify, sel, setSel, storageOk }) {
  const S = sel || { mode: 'player', clubId: game.clubId, section: 'A' };
  const set = (patch) => setSel({ ...S, ...patch });
  const byC = useMemo(() => edClubsByCountry(game), [game.clubs, game.reserveId]);
  const countries = useMemo(() => edCountryOptions(game, byC), [byC]);
  const [armReset, setArmReset] = useState(false);
  const tabBtn = (on) => `flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-bold transition-colors ${on ? 'fm-acc-bg' : 'text-slate-300 hover:bg-white/5'}`;
  return (
    <div className="flex flex-col gap-3 lg:h-full">
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <div className="flex rounded-xl border border-white/10 bg-slate-900/80 p-1" role="tablist" aria-label="Co upravit">
          <button type="button" role="tab" aria-selected={S.mode !== 'club'} onClick={() => set({ mode: 'player' })} className={tabBtn(S.mode !== 'club')}><Users className="h-4 w-4" />Hráči</button>
          <button type="button" role="tab" aria-selected={S.mode === 'club'} onClick={() => set({ mode: 'club', cid: S.cid || S.clubId || game.clubId })} className={tabBtn(S.mode === 'club')}><Shield className="h-4 w-4" />Kluby a loga</button>
        </div>
        <span className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs ${storageOk ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200' : 'border-rose-500/40 bg-rose-500/10 text-rose-200'}`}>
          {storageOk ? <Check className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
          {storageOk ? 'Změny se projeví hned a ukládají se do prohlížeče' : 'Uložení se nezdařilo – úložiště prohlížeče je plné'}
        </span>
        <span className="hidden text-xs text-slate-500 xl:inline">{S.mode === 'club' ? 'Úpravy klubů platí ve všech kariérách.' : 'Úpravy hráčů patří k této kariéře.'}</span>
        {S.mode === 'club' && clubEditCount() > 0 && (
          <button type="button" onClick={() => { if (armReset) { setArmReset(false); act(() => resetAllClubEdits()); } else setArmReset(true); }} onBlur={() => setArmReset(false)} className={`ml-auto flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ring-1 transition-colors ${armReset ? 'bg-rose-500/20 text-rose-100 ring-rose-400/50 hover:bg-rose-500/30' : 'bg-white/5 text-slate-300 ring-white/10 hover:bg-white/10'}`}>
            <Undo2 className="h-3.5 w-3.5" />{armReset ? `Opravdu obnovit všech ${clubEditCount()}?` : `Obnovit všechny kluby (${clubEditCount()})`}
          </button>
        )}
      </div>
      {S.mode === 'club'
        ? <ClubEditor game={game} act={act} notify={notify} S={S} set={set} byC={byC} countries={countries} />
        : <PlayerEditor game={game} act={act} notify={notify} S={S} set={set} byC={byC} countries={countries} />}
    </div>
  );
}

function PlayerEditor({ game, act, notify, S, set, byC, countries }) {
  const [q, setQ] = useState('');
  const own = S.clubId === game.clubId || (game.reserveId && S.clubId === game.reserveId);
  const clubId = own ? game.clubId : S.clubId || game.clubId;
  const section = own ? (S.clubId === game.reserveId && !S.section ? 'B' : S.section || 'A') : 'X';
  const country = S.country || clubNation(clubId);
  const squad = edSquad(game, clubId, section);
  const list = squad ? [...squad].sort((a, b) => ED_POS_ORDER[a.pos] - ED_POS_ORDER[b.pos] || b.ovr - a.ovr) : null;
  const pid = S.pid || (list && list[0] ? list[0].id : null);
  const loc = pid ? findAnyPlayer(game, pid) : null;
  const p = loc ? loc.p : null;
  const results = useMemo(() => {
    const t = normTxt(q.trim());
    if (t.length < 2) return null;
    const out = [];
    const scan = (arr, cid, where) => (arr || []).forEach((x) => { if (out.length < 40 && normTxt(x.name).includes(t)) out.push({ p: x, cid, where }); });
    scan(game.players[game.clubId], game.clubId, 'A');
    if (game.reserveId) scan(game.players[game.reserveId], game.clubId, 'B');
    if (game.academy) YCATS.forEach((c) => scan(game.academy.sq[c], game.clubId, c));
    Object.keys(game.players).forEach((cid) => { if (cid !== game.clubId && cid !== game.reserveId) scan(game.players[cid], cid, 'X'); });
    return out;
  }, [q, game]);
  const pick = (x) => set({ pid: x.id });
  const sections = own ? [['A', 'A-tým'], ...(game.reserveId ? [['B', 'B-tým']] : []), ...(game.academy ? YCATS.map((c) => [c, c]) : [])] : [];
  const create = () => {
    const id = uid();
    const ok = act((g) => editorCreatePlayer(g, clubId, section === 'X' ? 'X' : section, 'ZÁL', id));
    if (ok) set({ pid: id });
  };
  const selCls = `${edInp} cursor-pointer`;
  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12 lg:grid-rows-1">
      <section className={`${cardCls} flex min-h-0 flex-col gap-2 p-3 lg:col-span-3`} aria-label="Výběr hráče">
        <h2 className={edH}><Search className="h-3.5 w-3.5" />Výběr hráče</h2>
        <input type="search" aria-label="Hledat hráče" placeholder="Hledat hráče podle jména…" className={edInp} value={q} onChange={(e) => setQ(e.target.value)} />
        {!results && (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              <select aria-label="Země" className={selCls} value={country} onChange={(e) => { const cc = e.target.value; const first = cc === userNation(game) ? game.clubId : (byC[cc] || [])[0]; set({ country: cc, clubId: first, section: first === game.clubId ? 'A' : undefined, pid: null }); }}>
                {countries.map((cc) => <option key={cc} value={cc}>{countryName(cc)}</option>)}
              </select>
              <select aria-label="Klub" className={selCls} value={clubId} onChange={(e) => { const id = e.target.value; set({ clubId: id, section: id === game.clubId ? 'A' : id === game.reserveId ? 'B' : undefined, pid: null }); }}>
                {(byC[country] || []).map((id) => <option key={id} value={id}>{CLUB_BY_ID[id].name}{id === game.clubId ? ' (můj klub)' : ''}</option>)}
              </select>
            </div>
            {sections.length > 0 && (
              <div className="flex flex-wrap gap-1" role="tablist" aria-label="Tým">
                {sections.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={section === k} onClick={() => set({ clubId: game.clubId, section: k, pid: null })} className={`rounded-md px-2 py-0.5 text-xs font-bold ${section === k ? 'fm-acc-bg' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}>{l}</button>)}
              </div>
            )}
          </>
        )}
        <div className="fm-scroll min-h-0 flex-1 overflow-y-auto rounded-lg border border-white/5 bg-black/20" style={{ maxHeight: 'min(60vh, 100%)' }}>
          {results ? (
            results.length ? results.map(({ p: x, cid, where }) => (
              <button key={x.id} type="button" onClick={() => set({ pid: x.id, clubId: cid, section: where === 'X' ? undefined : where, country: clubNation(cid) })} className={`flex w-full items-center gap-2 border-b border-white/5 px-2 py-1.5 text-left text-sm hover:bg-white/5 ${pid === x.id ? 'bg-white/10' : ''}`}>
                <ClubBadge club={CLUB_BY_ID[cid]} size="sm" />
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-white">{x.name}</span><span className="block truncate text-xs text-slate-500">{CLUB_BY_ID[cid].nick || CLUB_BY_ID[cid].name}{where !== 'X' && where !== 'A' ? ` · ${where === 'B' ? 'B-tým' : where}` : ''} · {x.age} let</span></span>
                <b className={`tabular-nums ${ovrTone(x.ovr)}`}>{x.ovr}</b>
              </button>
            )) : <p className="p-3 text-sm text-slate-500">Nic nenalezeno.</p>
          ) : list ? (
            list.length ? list.map((x) => (
              <button key={x.id} type="button" onClick={() => pick(x)} className={`flex w-full items-center gap-2 border-b border-white/5 px-2 py-1 text-left text-sm hover:bg-white/5 ${pid === x.id ? 'bg-white/10' : ''}`}>
                <PosBadge pos={x.pos} />
                <span className="min-w-0 flex-1 truncate font-semibold text-white">{x.name}</span>
                {(x.photo || x.look) && <Camera className="h-3.5 w-3.5 shrink-0 text-sky-300" aria-label="Upravený vzhled" />}
                <span className="w-7 text-right text-xs tabular-nums text-slate-400">{x.age}</span>
                <b className={`w-7 text-right tabular-nums ${ovrTone(x.ovr)}`}>{x.ovr}</b>
              </button>
            )) : <p className="p-3 text-sm text-slate-500">V tomto týmu zatím nikdo není.</p>
          ) : (
            <div className="p-3 text-sm text-slate-400">
              <p>Soupiska tohoto klubu se zatím nevygenerovala.</p>
              <button type="button" onClick={() => act((g) => { materializeClub(g, clubId, allNames(g)); })} className={`${btnGhost} mt-2`}><Users className="h-4 w-4" />Načíst soupisku</button>
            </div>
          )}
        </div>
        {!results && list && <button type="button" onClick={create} className={`${btnPrimary} shrink-0 py-2 text-sm`}><UserPlus className="h-4 w-4" />Vytvořit nového hráče</button>}
      </section>
      {p ? <PlayerEditForm key={p.id} game={game} act={act} notify={notify} p={p} loc={loc} /> : (
        <section className={`${cardCls} grid place-items-center p-6 text-center text-sm text-slate-400 lg:col-span-9`}>
          <div><Pencil className="mx-auto mb-2 h-8 w-8 text-slate-500" />Vyber hráče vlevo (nebo ho vyhledej), případně vytvoř nového.<br />Hráče lze otevřít v editoru i tlačítkem „Upravit v editoru“ v jeho kartě.</div>
        </section>
      )}
    </div>
  );
}

/* Editor: přirozená pozice, všestrannost, znalost jednotlivých pozic a aktivní přeučování */
function PosKnowEditor({ game, act, p }) {
  const up = (patch) => act((g) => editorPlayer(g, p.id, patch));
  const nk = natKey(p); const km = knowMap(p);
  const own = !!findUserPlayer(game, p.id);
  const lvOf = (k) => PK_LVLS[pkLvlIdx(k)];
  const natOpts = PK_KEYS;
  return (
    <div className="rounded-xl border border-white/10 bg-black/25 p-2.5">
      <h3 className={edH}><Repeat className="h-3.5 w-3.5" />Pozice a přeučování<span className="ml-auto font-normal normal-case tracking-normal text-slate-500">znalost 0–100 %</span></h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,180px)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-2">
          <PosKnowMap p={p} target={p.rt ? p.rt.to : null} height={196} />
          <PosLegend />
          <div className="min-w-0"><span className={edLbl}>Přirozená pozice</span>
            <select aria-label="Přirozená pozice" className={edInp} value={nk} onChange={(e) => up({ np: e.target.value })}>{natOpts.map((k) => <option key={k} value={k}>{k} – {PK_LABEL[k]}</option>)}</select>
          </div>
          <div className="min-w-0"><span className={edLbl}>Všestrannost (0–50)</span>
            <EdNum ariaLabel="Všestrannost (0–50)" value={attr50(vsOf(p))} min={0} max={ATTR_MAX} onCommit={(n) => up({ vs: n })} />
          </div>
          <div className="min-w-0"><span className={edLbl}>Aktivní přeučování</span>
            <select aria-label="Aktivní přeučování" className={edInp} disabled={!own || p.pos === 'BR'} title={own ? '' : 'Přeučovat lze jen hráče vlastního klubu'} value={p.rt ? p.rt.to : ''} onChange={(e) => up({ rt: e.target.value })}>
              <option value="">{own ? 'Bez přeučování' : 'Jen vlastní hráči'}</option>
              {PK_KEYS.filter((k) => k !== 'BR' && k !== nk).map((k) => <option key={k} value={k} disabled={km[k] >= 99.5}>{k} – {PK_LABEL[k]}</option>)}
            </select>
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          <div className="space-y-1" role="group" aria-label="Znalost jednotlivých pozic">
            {PK_KEYS.map((k) => {
              const v = km[k]; const L = lvOf(v); const nat = k === nk;
              return (
                <div key={k} className="flex items-center gap-1.5">
                  <span className="w-10 shrink-0 rounded px-1 text-center text-[11px] font-extrabold text-slate-950" style={{ background: L.c }} title={PK_LABEL[k]}>{k}</span>
                  <span className="hidden min-w-0 flex-1 truncate text-xs text-slate-400 xl:block">{PK_LABEL[k]}</span>
                  <select aria-label={`Úroveň znalosti – ${PK_LABEL[k]}`} disabled={nat} className={`${edInp} w-28 min-w-0 shrink py-0.5 text-xs xl:w-28`} value={nat ? 'Přirozená' : L.label} onChange={(e) => { const T = PK_LVLS.find((x) => x.label === e.target.value); if (T) up({ pk: { [k]: T.mid } }); }}>
                    {PK_LVLS.map((x) => <option key={x.label} value={x.label}>{x.label}</option>)}
                  </select>
                  <EdNum ariaLabel={`Znalost v % – ${PK_LABEL[k]}`} value={Math.round(v)} min={0} max={100} onCommit={(n) => up({ pk: { [k]: n } })} cls={`w-12 shrink-0 rounded-md border border-white/15 bg-slate-950 px-1 py-0 text-center text-xs font-bold tabular-nums text-white ${nat ? 'pointer-events-none opacity-50' : ''}`} />
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => up({ pkReset: true })} className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-200 ring-1 ring-white/10 hover:bg-white/10"><Undo2 className="h-3.5 w-3.5" />Výchozí pozice a znalosti</button>
            {p.rt && <span className="text-[11px] text-violet-200">Přeučuje se na {p.rt.to}: {pkLvl(km[p.rt.to]).label.toLowerCase()} ({Math.round(km[p.rt.to])} %), {rtWeeksLabel(p.rt.wk || 0)} tréninku</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

function PlayerEditForm({ game, act, notify, p, loc }) {
  const up = (patch) => act((g) => editorPlayer(g, p.id, patch));
  const a = playerAttrs(p);
  const [first, last] = splitName(p.name);
  const youth = !!YAGE[loc.where];
  const club = CLUB_BY_ID[loc.clubId] || CLUB_BY_ID[game.clubId];
  const where = loc.where === 'A' ? 'A-tým' : loc.where === 'B' ? 'B-tým' : youth ? `akademie ${loc.where}` : '';
  const L = avatarLook(p);
  const setLook = (k, v) => up({ look: { ...L, [k]: v } });
  const [url, setUrl] = useState(p.photo && /^https?:/.test(p.photo) ? p.photo : '');
  const onPhoto = (f) => imageFileToDataUrl(f, { w: 150, h: 150, fit: 'cover', type: 'image/jpeg', quality: 0.86, bg: '#1e293b' })
    .then((data) => act((g) => { const r = editorPlayer(g, p.id, { photo: data }); return r.error ? r : { ok: `Fotka hráče ${p.name} uložena (150×150 px).` }; }))
    .catch((e) => notify(e.message, 'error'));
  const applyUrl = () => {
    const u = url.trim();
    if (!/^https?:\/\/\S+$/i.test(u)) { notify('Zadej celou adresu obrázku začínající http:// nebo https://.', 'error'); return; }
    act((g) => { const r = editorPlayer(g, p.id, { photo: u }); return r.error ? r : { ok: 'Fotka z adresy nastavena.' }; });
  };
  const natOpts = MGR_NATS.some(([c]) => c === p.nat) ? MGR_NATS : [[p.nat, NAT_NAME[p.nat] || countryName(p.nat)], ...MGR_NATS];
  const panel = 'rounded-xl border border-white/10 bg-black/25 p-2.5';
  const cell = (label, el, cls = '') => <div className={`min-w-0 ${cls}`}><span className={edLbl}>{label}</span>{el}</div>;
  const btnSm = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors';
  return (
    <>
      <section className={`${cardCls} fm-scroll flex min-h-0 flex-col gap-2 p-2.5 lg:col-span-6 lg:overflow-y-auto`} aria-label="Údaje a atributy hráče">
        <div className="flex items-center gap-3">
          <PlayerAvatar p={p} club={club} size={40} />
          <div className="min-w-0 flex-1 leading-tight">
            <h2 className="fm-display flex items-center gap-2 truncate text-lg font-bold leading-tight text-white">{p.name}{p.wk && <WkBadge small />}</h2>
            <div className="truncate text-xs text-slate-400">{club.name}{where ? ` · ${where}` : ''} · {POS_LABEL[p.pos]} · {p.age} let</div>
          </div>
          <button type="button" title="Nastaví tržní hodnotu a plat podle CA a věku" aria-label="Dopočítat hodnotu a plat podle CA a věku" onClick={() => act((g) => { editorPlayer(g, p.id, { recalc: true }); return { ok: 'Hodnota a plat dopočítány podle CA a věku.' }; })} className={`${btnSm} hidden shrink-0 bg-white/5 text-slate-200 ring-1 ring-white/10 hover:bg-white/10 sm:inline-flex`}><Coins className="h-3.5 w-3.5" />Dopočítat cenu</button>
          <div className="flex shrink-0 gap-1.5 text-center">
            <div className="rounded-lg bg-black/30 px-2 py-1"><div className="text-[10px] font-semibold text-slate-400">CA</div><b className={`fm-display text-lg leading-none ${ovrTone(p.ovr)}`}>{p.ovr}</b></div>
            <div className="rounded-lg bg-black/30 px-2 py-1"><div className="text-[10px] font-semibold text-slate-400">PA</div><b className="fm-display text-lg leading-none text-fuchsia-300">{p.pa || p.ovr}</b></div>
          </div>
        </div>
        <div className={panel}>
          <h3 className={edH}>Základní údaje</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {cell('Jméno', <EdText ariaLabel="Jméno" value={first} maxLength={24} onCommit={(v) => up({ first: v })} />)}
            {cell('Příjmení', <EdText ariaLabel="Příjmení" value={last} maxLength={32} allowEmpty onCommit={(v) => up({ last: v })} />)}
            {cell('Věk', <EdNum ariaLabel="Věk" value={p.age} min={14} max={45} onCommit={(v) => up({ age: v })} />)}
            {cell('Výška (cm)', <EdNum ariaLabel="Výška v cm" value={p.h || 180} min={150} max={215} onCommit={(v) => up({ h: v })} />)}
            {cell('Preferovaná noha', <select aria-label="Preferovaná noha" className={edInp} value={p.ft || 'P'} onChange={(e) => up({ ft: e.target.value })}>{Object.entries(FOOT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>)}
            {cell('Řada (post)', <select aria-label="Hráčská řada" className={edInp} value={p.pos} onChange={(e) => up({ pos: e.target.value })}>{POSITIONS.map((k) => <option key={k} value={k}>{POS_LABEL[k]}</option>)}</select>)}
            {cell('Národnost', <select aria-label="Národnost" className={edInp} value={p.nat} onChange={(e) => up({ nat: e.target.value })}>{natOpts.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select>)}
            {cell('Zázračné dítě', <label className="flex h-[30px] cursor-pointer items-center gap-2 text-sm text-slate-200"><input type="checkbox" className="h-4 w-4 accent-amber-400" checked={!!p.wk} onChange={(e) => up({ wk: e.target.checked })} />zlatý odznak</label>)}
            {cell('Hodnota (mil. Kč)', <EdNum ariaLabel="Hodnota v milionech Kč" value={p.value || 0} min={0} max={5000} step={0.1} scale={1e6} digits={2} onCommit={(v) => up({ value: v })} />)}
            {cell('Plat (tis. Kč / týden)', <EdNum ariaLabel="Plat v tisících Kč týdně" value={p.wage || 0} min={0} max={50000} step={1} scale={1e3} digits={1} onCommit={(v) => up({ wage: v })} />)}
            {cell('CA – hodnocení', <EdNum ariaLabel="CA – aktuální hodnocení" value={p.ovr} min={1} max={99} onCommit={(v) => up({ ovr: v })} />)}
            {cell('PA – potenciál', <EdNum ariaLabel="PA – potenciál" value={p.pa || p.ovr} min={1} max={99} onCommit={(v) => up({ pa: v })} />)}
          </div>
        </div>
        <div className={panel}>
          <h3 className={edH}>Atributy <span className="min-w-0 truncate font-normal normal-case tracking-normal text-slate-500" title="42–50 světová extratřída · 34–41 kvalita 1. lig a pohárů · 25–33 solidní hráč vyšších soutěží · 15–24 nižší a amatérské soutěže · pod 15 velmi slabé">0–50 · 25+ modře, 34+ zeleně, 42+ zlatě · odvozují se od CA a pozice</span>
            <span className="ml-auto flex shrink-0 items-center gap-1 normal-case tracking-normal" role="group" aria-label="Hromadná úprava všech atributů">
              <span className="hidden font-normal text-slate-500 xl:inline">Všem:</span>
              {[-5, -1, 1, 5].map((d) => (
                <button key={d} type="button" title={`Všem atributům ${d > 0 ? '+' : '−'}${Math.abs(d)} (rozsah 0–50)`} aria-label={`Všem atributům ${d > 0 ? 'přidat' : 'ubrat'} ${Math.abs(d)}`} onClick={() => up({ attrs: Object.fromEntries(ATTR_KEYS.map((k) => [k, clamp(attr50(a[k]) + d, 0, ATTR_MAX)])) })} className="rounded border border-white/15 bg-slate-900 px-1.5 py-px text-xs font-bold tabular-nums text-slate-200 hover:border-sky-400 hover:text-white">{d > 0 ? `+${d}` : `−${-d}`}</button>
              ))}
            </span>
          </h3>
          <div className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-3">
            {ATTR_GROUPS.map((gr) => (
              <div key={gr.label}>
                <div className="mb-1 text-xs font-bold text-slate-300">{gr.label}</div>
                <div className="space-y-px">
                  {gr.items.map(([k, lab]) => {
                    const v = attr50(a[k]);
                    return (
                      <div key={k} className="flex items-center gap-1.5">
                        <span className="min-w-0 flex-1 truncate text-sm text-slate-300">{lab}</span>
                        <EdNum ariaLabel={`${lab} (0–50)`} value={v} min={0} max={ATTR_MAX} onCommit={(n) => up({ attrs: { [k]: n } })} cls={`w-14 shrink-0 rounded-md border border-white/15 bg-slate-950 px-1 py-0 text-center text-sm font-bold tabular-nums focus:border-sky-400 focus:outline-none ${attrCls(v)}`} />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className={panel}>
          <h3 className={edH}>Hráčské tendence</h3>
          <div className="flex flex-wrap gap-1">
            {Object.entries(TRAITS).map(([k, t]) => {
              const on = (p.tr || []).includes(k);
              return (
                <label key={k} title={t.desc} className={`flex cursor-pointer items-center gap-1 rounded-md border px-1.5 py-px text-[11px] font-semibold transition-colors ${on ? 'border-sky-400/50 bg-sky-500/15 text-sky-100' : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'}`}>
                  <input type="checkbox" className="h-3.5 w-3.5 accent-sky-400" checked={on} onChange={(e) => up({ tr: e.target.checked ? [...(p.tr || []), k] : (p.tr || []).filter((x) => x !== k) })} />
                  {t.label}
                </label>
              );
            })}
          </div>
        </div>
        <PosKnowEditor game={game} act={act} p={p} />
      </section>

      <section className={`${cardCls} fm-scroll flex min-h-0 flex-col gap-2.5 p-3 lg:col-span-3 lg:overflow-y-auto`} aria-label="Vzhled hráče">
        <h2 className={edH}><Palette className="h-3.5 w-3.5" />Vzhled a fotka</h2>
        <div className="flex items-start gap-2.5">
          <PlayerAvatar p={p} club={club} size={62} />
          <div className="min-w-0 flex-1 space-y-1.5">
            <FileButton label="Nahrát vlastní fotku" icon={Camera} onFile={onPhoto} className="w-full gap-1 rounded-lg bg-sky-500 px-2 py-1.5 text-[11px] font-bold text-slate-950 transition-colors hover:bg-sky-400" />
            <div className="flex gap-1">
              <input type="url" aria-label="Adresa obrázku" placeholder="nebo URL obrázku…" className={`${edInp} text-xs`} value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') applyUrl(); }} />
              <button type="button" onClick={applyUrl} title="Použít adresu obrázku" className="inline-flex shrink-0 items-center justify-center rounded-lg bg-white/5 px-2 text-slate-200 ring-1 ring-white/10 hover:bg-white/10" aria-label="Použít adresu obrázku"><Link2 className="h-3.5 w-3.5" /></button>
            </div>
            {p.photo && <button type="button" onClick={() => act((g) => { editorPlayer(g, p.id, { photo: null }); return { ok: 'Fotka odstraněna – zobrazuje se portrét.' }; })} className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-200 ring-1 ring-white/10 transition-colors hover:bg-white/10"><Trash2 className="h-3.5 w-3.5" />Odstranit fotku</button>}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/25 p-2.5">
          <div className="mb-1.5 flex items-center gap-2">
            {p.photo && <PlayerAvatar p={p} club={club} size={34} look={L} />}
            <p className="text-[11px] leading-snug text-slate-400">{p.photo ? 'Portrét pod fotkou. ' : ''}Pleť, účes a vousy platí i pro 3D postavu v zápase.</p>
          </div>
          <span className={edLbl}>Odstín pleti</span>
          <Swatches label="Pleť" colors={AV_SKIN_ALL} value={L.skin} onPick={(c) => setLook('skin', c)} size={20} />
          <span className={`${edLbl} mt-2`}>Účes</span>
          <div className="grid grid-cols-3 gap-1" role="radiogroup" aria-label="Účes">
            {AV_STYLES.map(([k, lab]) => <button key={k} type="button" role="radio" aria-checked={L.style === k} onClick={() => setLook('style', k)} className={`truncate rounded-md px-1.5 py-1 text-xs font-semibold ${L.style === k ? 'fm-acc-bg' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}>{lab}</button>)}
          </div>
          <span className={`${edLbl} mt-2`}>Barva vlasů</span>
          <Swatches label="Vlasy" colors={AV_HAIR_ALL} value={L.hair} onPick={(c) => setLook('hair', c)} size={20} />
          <span className={`${edLbl} mt-2`}>Vousy</span>
          <div className="grid grid-cols-3 gap-1" role="radiogroup" aria-label="Vousy">
            {AV_BEARDS.map(([k, lab]) => <button key={k} type="button" role="radio" aria-checked={L.beard === k} onClick={() => setLook('beard', k)} className={`truncate rounded-md px-1.5 py-1 text-xs font-semibold ${L.beard === k ? 'fm-acc-bg' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}>{lab}</button>)}
          </div>
          {L.beard !== 'none' && (
            <>
              <span className={`${edLbl} mt-2`}>Barva vousů</span>
              <Swatches label="Vousy" colors={AV_HAIR_ALL} value={L.beardC} onPick={(c) => setLook('beardC', c)} size={20} />
            </>
          )}
          {p.look && <button type="button" onClick={() => up({ look: null })} className={`${btnSm} mt-3 w-full bg-white/5 text-slate-300 ring-1 ring-white/10 hover:bg-white/10`}><Undo2 className="h-3.5 w-3.5" />Původní vzhled</button>}
        </div>
      </section>
    </>
  );
}

const CREST_LABEL = { shield: 'Štít', modern: 'Moderní', crest: 'Erb', round: 'Kruh', pointed: 'Hroty' };
const PATTERN_LABEL = { stripes: 'Pruhy', sash: 'Šerpa', halves: 'Půlky', border: 'Lem', band: 'Pás', chevron: 'Krokev', quarters: 'Čtvrtky', plain: 'Jednobarevný' };
const EMBLEM_LABEL = { star: 'Hvězda', ball: 'Míč', stars: 'Tři hvězdy', none: 'Bez symbolu' };

/* Výběr skupiny soutěže – tlačítka pro pár skupin, rozbalovací seznam po krajích pro desítky skupin (I. A třída až IV. třída) */
function GroupPicker({ leagues, value, onPick, myLg, className = '' }) {
  if (leagues.length <= 14) {
    return (
      <div className={`flex flex-wrap gap-1.5 ${className}`}>
        {leagues.map((l) => (
          <button key={l.id} type="button" onClick={() => onPick(l.id)} className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${value === l.id ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/50' : 'bg-slate-800/70 text-slate-400 hover:text-white'}`}>{l.short}{l.id === myLg ? ' ★' : ''}</button>
        ))}
      </div>
    );
  }
  const byReg = {};
  leagues.forEach((l) => { const r = l.region || '-'; (byReg[r] = byReg[r] || []).push(l); });
  const regs = Object.keys(byReg).sort((a, b) => (a === 'PHA' ? -1 : b === 'PHA' ? 1 : (REGION_NAMES[a] || a).localeCompare(REGION_NAMES[b] || b, 'cs')));
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <label className="text-xs font-semibold text-slate-400" htmlFor="grp-pick">Skupina ({leagues.length})</label>
      <select id="grp-pick" value={value} onChange={(e) => onPick(e.target.value)} className="min-w-0 max-w-full flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-slate-100 sm:flex-none sm:min-w-[18rem]">
        {regs.map((r) => (
          <optgroup key={r} label={REGION_NAMES[r] || r}>
            {byReg[r].map((l) => <option key={l.id} value={l.id}>{l.full}{l.id === myLg ? ' ★' : ''}</option>)}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

function ClubEditor({ game, act, notify, S, set, byC, countries }) {
  const [q, setQ] = useState('');
  const cid = S.cid && CLUB_BY_ID[S.cid] ? S.cid : game.clubId;
  const club = CLUB_BY_ID[cid];
  const country = S.ccountry || clubNation(cid);
  const t = normTxt(q.trim());
  const list = t.length >= 2
    ? Object.values(byC).flat().filter((id) => normTxt(`${CLUB_BY_ID[id].name} ${CLUB_BY_ID[id].nick} ${CLUB_BY_ID[id].short}`).includes(t)).slice(0, 60)
    : (byC[country] || []).slice(0, 300);
  const up = (patch) => act((g) => setClubEdit(g, cid, patch));
  const d = crestDesign(club);
  const bud = clubBudgets(game, cid);
  const onLogo = (f) => imageFileToDataUrl(f, { w: 128, h: 128, fit: 'contain', type: 'image/webp', quality: 0.92 })
    .then((data) => act((g) => { const r = setClubEdit(g, cid, { logo: data }); return r.error ? r : { ok: `Logo klubu ${club.name} uloženo (128×128 px).` }; }))
    .catch((e) => notify(e.message, 'error'));
  const panel = 'rounded-xl border border-white/10 bg-black/25 p-2.5';
  const cell = (label, el, cls = '') => <div className={`min-w-0 ${cls}`}><span className={edLbl}>{label}</span>{el}</div>;
  const btnSm = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors';
  const oppId = cid !== game.clubId ? game.clubId : Object.keys(game.clubs).find((id) => id !== cid && CLUB_BY_ID[id] && g0lg(game, id) === g0lg(game, cid)) || Object.keys(game.clubs).find((id) => id !== cid && CLUB_BY_ID[id]);
  const opp = CLUB_BY_ID[oppId] || club;
  const colorRow = (label, k) => (
    <div className="flex items-center gap-1.5">
      <input type="color" aria-label={label} value={club[k] || '#334155'} onChange={(e) => up({ [k]: e.target.value })} className="h-7 w-9 shrink-0 cursor-pointer rounded border border-white/15 bg-transparent p-0.5" />
      <EdText ariaLabel={`${label} – hex`} value={club[k] || ''} maxLength={7} onCommit={(v) => { if (HEX_RE.test(v.trim())) up({ [k]: v.trim() }); }} />
    </div>
  );
  const mini = (crest, key, label, on, onClick) => (
    <button key={key} type="button" role="radio" aria-checked={on} aria-label={label} title={label} onClick={onClick} className={`flex flex-col items-center gap-0.5 rounded-lg p-1 text-[10px] font-semibold ${on ? 'bg-white/15 text-white ring-1 ring-white/40' : 'text-slate-400 hover:bg-white/5'}`}>
      <ClubBadge club={{ ...club, logo: undefined, crest: { ...(club.crest || {}), shape: d.shape, pattern: d.pattern, emblem: d.emblem, ...crest } }} size={30} />
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12 lg:grid-rows-1">
      <section className={`${cardCls} flex min-h-0 flex-col gap-2 p-3 lg:col-span-3`} aria-label="Výběr klubu">
        <h2 className={edH}><Search className="h-3.5 w-3.5" />Výběr klubu</h2>
        <input type="search" aria-label="Hledat klub" placeholder="Hledat klub…" className={edInp} value={q} onChange={(e) => setQ(e.target.value)} />
        {t.length < 2 && (
          <select aria-label="Země klubu" className={`${edInp} cursor-pointer`} value={country} onChange={(e) => set({ ccountry: e.target.value })}>
            {countries.map((cc) => <option key={cc} value={cc}>{countryName(cc)}</option>)}
          </select>
        )}
        <div className="fm-scroll min-h-0 flex-1 overflow-y-auto rounded-lg border border-white/5 bg-black/20" style={{ maxHeight: 'min(60vh, 100%)' }}>
          {list.map((id) => {
            const c = CLUB_BY_ID[id];
            return (
              <button key={id} type="button" onClick={() => set({ cid: id })} className={`flex w-full items-center gap-2 border-b border-white/5 px-2 py-1 text-left text-sm hover:bg-white/5 ${id === cid ? 'bg-white/10' : ''}`}>
                <ClubBadge club={c} size="sm" />
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-white">{c.name}</span><span className="block truncate text-xs text-slate-500">{game.clubs[id] && LEAGUE_BY_ID[game.clubs[id].lg] ? LEAGUE_BY_ID[game.clubs[id].lg].name : countryName(clubNation(id))}</span></span>
                {clubEdited(id) && <Pencil className="h-3.5 w-3.5 shrink-0 text-sky-300" aria-label="Upraveno" />}
                {id === game.clubId && <Star className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-label="Můj klub" />}
              </button>
            );
          })}
          {!list.length && <p className="p-3 text-sm text-slate-500">Nic nenalezeno.</p>}
        </div>
      </section>

      <section key={`f-${cid}`} className={`${cardCls} fm-scroll flex min-h-0 flex-col gap-2.5 p-3 lg:col-span-5 lg:overflow-y-auto`} aria-label="Údaje klubu">
        <div className="flex items-center gap-3">
          <ClubBadge club={club} size="md" />
          <div className="min-w-0 flex-1 leading-tight">
            <h2 className="fm-display truncate text-xl font-bold text-white">{club.name}</h2>
            <div className="truncate text-xs text-slate-400">{countryName(clubNation(cid))}{game.clubs[cid] && LEAGUE_BY_ID[game.clubs[cid].lg] ? ` · ${LEAGUE_BY_ID[game.clubs[cid].lg].name}` : ''}{cid === game.clubId ? ' · můj klub' : ''}</div>
          </div>
          {clubEdited(cid) && <button type="button" onClick={() => act(() => resetClubEdit(cid))} className={`${btnSm} shrink-0 bg-white/5 text-slate-200 ring-1 ring-white/10 hover:bg-white/10`}><Undo2 className="h-3.5 w-3.5" />Obnovit původní</button>}
        </div>
        <div className={panel}>
          <h3 className={edH}>Údaje klubu</h3>
          <div className="grid grid-cols-6 gap-2">
            {cell('Název klubu', <EdText ariaLabel="Název klubu" value={club.name} maxLength={40} onCommit={(v) => up({ name: v })} />, 'col-span-4')}
            {cell('Zkratka (3 znaky)', <EdText ariaLabel="Zkratka klubu" value={club.short} maxLength={3} upper onCommit={(v) => up({ short: v })} />, 'col-span-2')}
            {cell('Krátký název', <EdText ariaLabel="Krátký název" value={club.nick} maxLength={24} onCommit={(v) => up({ nick: v })} />, 'col-span-3')}
            {cell('Stadion', <EdText ariaLabel="Název stadionu" value={club.stadium} maxLength={48} onCommit={(v) => up({ stadium: v })} />, 'col-span-3')}
            {cell('Přestupový rozpočet (mil. Kč)', <EdNum ariaLabel="Přestupový rozpočet v milionech Kč" value={bud.tb} min={0} max={100000} step={0.5} scale={1e6} digits={1} onCommit={(v) => up({ tb: v })} />, 'col-span-3')}
            {cell('Mzdový rozpočet (tis. Kč / týden)', <EdNum ariaLabel="Mzdový rozpočet v tisících Kč týdně" value={bud.wb} min={0} max={1000000} step={10} scale={1e3} digits={0} onCommit={(v) => up({ wb: v })} />, 'col-span-3')}
            {cell('Primární barva', colorRow('Primární barva', 'color'), 'col-span-3')}
            {cell('Sekundární barva', colorRow('Sekundární barva', 'color2'), 'col-span-3')}
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-slate-500">{bud.own ? 'Rozpočty tvého klubu platí v této kariéře.' : `Rozpočet omezuje nabídky klubu na tvé hráče.${bud.est ? ' Zobrazen je odhad podle síly klubu.' : ''}`}</p>
        </div>
        <div className={panel}>
          <h3 className={edH}>Náhled ve hře <span className="truncate font-normal normal-case tracking-normal text-slate-500">hlavička · tabulka · rozpis · skóre</span></h3>
          <div className="space-y-1.5 text-sm">
            <div className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5" style={{ background: `linear-gradient(90deg, ${mixHex(club.color || '#334155', '#0b1220', 0.35)}, #0b1220)` }}>
              <ClubBadge club={club} size="md" />
              <div className="min-w-0 leading-tight"><div className="fm-display truncate text-lg font-bold text-white">{club.name}</div><div className="truncate text-xs text-white/70">Hlavička hry · {club.stadium}</div></div>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div className="flex min-w-0 items-center gap-2 rounded-lg bg-white/5 px-2 py-1" title="Ligová tabulka"><span className="text-xs text-slate-500">1.</span><ClubBadge club={club} size="sm" /><span className="min-w-0 flex-1 truncate font-semibold text-white">{club.nick || club.name}</span><b className="tabular-nums text-white">24</b></div>
              <div className="flex min-w-0 items-center justify-center gap-1.5 rounded-lg bg-white/5 px-2 py-1" title="Rozpis zápasů"><span className="truncate text-xs font-semibold text-white">{club.short}</span><ClubBadge club={club} size="sm" /><span className="text-xs text-slate-400">–:–</span><ClubBadge club={opp} size="sm" /><span className="truncate text-xs font-semibold text-slate-300">{opp.short}</span></div>
            </div>
            <div className="flex items-center justify-center gap-3 rounded-lg bg-black/60 px-3 py-1.5 ring-1 ring-white/10" aria-label="Ukazatel skóre">
              <ClubBadge club={club} size="md" /><b className="fm-display text-xl text-white">{club.short}</b><b className="fm-display rounded bg-white/10 px-2 text-2xl tabular-nums text-white">2–1</b><b className="fm-display text-xl text-white">{opp.short}</b><ClubBadge club={opp} size="md" />
            </div>
          </div>
        </div>
      </section>

      <section key={`l-${cid}`} className={`${cardCls} fm-scroll flex min-h-0 flex-col gap-3 p-3 lg:col-span-4 lg:overflow-y-auto`} aria-label="Logo a erb klubu">
        <h2 className={edH}><Shield className="h-3.5 w-3.5" />Logo a erb</h2>
        <div className="flex items-center gap-4">
          <div className="grid h-[136px] w-[124px] shrink-0 place-items-center rounded-xl bg-black/30"><ClubBadge club={club} size={110} /></div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <FileButton label="Nahrát vlastní logo klubu" accept="image/png,image/jpeg,image/webp" onFile={onLogo} className="w-full gap-1 rounded-lg bg-sky-500 px-2 py-1.5 text-[11px] font-bold text-slate-950 transition-colors hover:bg-sky-400" />
            {club.logo && <button type="button" onClick={() => act((g) => { const r = setClubEdit(g, cid, { logo: null }); return r.error ? r : { ok: 'Vlastní logo odstraněno – zobrazuje se erb.' }; })} className={`${btnSm} w-full bg-white/5 text-slate-200 ring-1 ring-white/10 hover:bg-white/10`}><Trash2 className="h-3.5 w-3.5" />Odstranit vlastní logo</button>}
            <p className="text-[11px] leading-snug text-slate-500">PNG nebo JPG z počítače se zmenší na 128×128 px. Logo se zobrazí v hlavičce, tabulkách, rozpisu i na ukazateli skóre ve 3D zápase.</p>
          </div>
        </div>
        <div className={`${panel} ${club.logo ? 'opacity-60' : ''}`}>
          <h3 className={edH}>Generovaný erb{club.logo ? <span className="font-normal normal-case tracking-normal text-amber-300">– teď ho překrývá vlastní logo</span> : null}</h3>
          <span className={edLbl}>Tvar</span>
          <div className="grid grid-cols-5 gap-1" role="radiogroup" aria-label="Tvar erbu">
            {Object.keys(CREST_SHAPES).map((k) => mini({ shape: k }, k, CREST_LABEL[k], d.shape === k, () => up({ crest: { shape: k, pattern: d.pattern, emblem: d.emblem } })))}
          </div>
          <span className={`${edLbl} mt-2`}>Vzor</span>
          <div className="grid grid-cols-4 gap-1" role="radiogroup" aria-label="Vzor erbu">
            {CREST_PATTERNS.map((k) => mini({ pattern: k }, k, PATTERN_LABEL[k], d.pattern === k, () => up({ crest: { shape: d.shape, pattern: k, emblem: d.emblem } })))}
          </div>
          <span className={`${edLbl} mt-2`}>Symbol</span>
          <div className="grid grid-cols-4 gap-1" role="radiogroup" aria-label="Symbol erbu">
            {CREST_EMBLEMS.map((k) => mini({ emblem: k }, k, EMBLEM_LABEL[k], d.emblem === k, () => up({ crest: { shape: d.shape, pattern: d.pattern, emblem: k } })))}
          </div>
        </div>
      </section>
    </div>
  );
}
const g0lg = (g, id) => (g.clubs[id] ? g.clubs[id].lg : null);
function createDirector(match) {
  const st = {
    players: {}, nums: { home: {}, away: {} }, nextNum: { home: 1, away: 1 },
    ball: { x: 50, y: 50, z: 0, owner: null, fx: 50, fy: 50, tx: 50, ty: 50, t0: 0, dur: 0, h: 0, z0: 0, zt: 0, kind: null },
    steps: [], si: 0, s0: 0, phaseMinute: -1, done: true, requested: -1, push: { home: 0, away: 0 }, attack: null,
    overlay: null, cards: [], celeb: null, netShake: null, force: {}, dive: null, jump: null, tac: null, kicks: {}, focus: null,
    shown: match.score ? { ...match.score } : { home: 0, away: 0 }, pending: null, caption: null, sp: 1,
    kits: kitColors(match.homeId, match.awayId), last: performance.now(),
  };
  syncPlayers(st, match);
  return st;
}

function directorStart(st, now, ctl) {
  const s = st.steps[st.si];
  st.s0 = now;
  if (!s) { st.done = true; if (st.pending) st.shown = { ...st.pending }; return; }
  const sp = stepSpeed(st, s, ctl);
  st.sp = sp;
  if (s.cap) st.caption = s.cap;
  if (s.k === 'celebrate' && st.pending) st.shown = { ...st.pending };
  const b = st.ball;
  const goalX = (side) => (side === 'home' ? 100 : 0);
  const dir = (side) => (side === 'home' ? 1 : -1);
  const fly = (tx, ty, dur, extra) => Object.assign(b, { fx: b.x, fy: b.y, tx, ty, t0: now, dur, owner: null, target: null, z0: b.z || 0, zt: 0, h: 0, kind: 'pass', shot: null, ...extra });
  // nápřah: míč opustí nohu až po krátkém švihu (kvůli animaci kopu ve 3D)
  const kickBy = (id, dur, power, kind) => {
    if (!id || !st.players[id]) return 0;
    const D = Math.min(170, dur * 0.28) / sp;
    st.kicks[id] = { t0: now, tc: now + D, end: now + D + 330 / sp, power, kind, foot: st.players[id].ft === 'L' ? 'L' : 'R' };
    return D;
  };
  if ((s.k === 'wide' || s.k === 'dribble' || s.k === 'penspot' || s.k === 'shot') && s.id && st.players[s.id]) st.focus = { id: s.id, side: s.side, until: now + 2800 / sp };
  else if (s.k === 'celebrate' && st.players[s.id]) st.focus = { id: s.id, side: s.side, until: now + s.dur / sp, celeb: true };
  else if (s.k === 'reset' || s.k === 'gkpunt' || s.k === 'goalkick') st.focus = null;
  if (s.push !== undefined && st.attack) { st.push[st.attack] = s.push; st.push[other(st.attack)] = -s.push * 0.25; }
  if (s.k === 'pass' && st.players[s.to]) {
    const p = st.players[s.to];
    const dist = Math.hypot(p.x - b.x, p.y - b.y);
    const D = kickBy(b.owner, s.dur, dist > 24 ? 0.85 : dist > 13 ? 0.55 : 0.3, 'pass');
    fly(p.x, p.y, s.dur / sp - D, { t0: now + D, target: s.to, h: dist > 24 ? clamp(dist * 0.16, 3, 9.5) : dist > 13 ? 0.45 : 0.05 });
  } else if (s.k === 'wide' && st.players[s.id]) {
    const p = st.players[s.id];
    st.force[s.id] = { x: goalX(s.side) - dir(s.side) * rand(7, 13), y: p.y < 50 ? rand(5, 9) : rand(91, 95) };
    b.owner = s.id;
  } else if (s.k === 'cross' && st.players[s.to]) {
    delete st.force[s.from];
    const tx = goalX(s.side) - dir(s.side) * rand(6, 10); const ty = rand(41, 59);
    st.force[s.to] = { x: tx, y: ty };
    const D = kickBy(s.from, s.dur, 0.75, 'cross');
    fly(tx, ty, s.dur / sp - D, { t0: now + D, h: rand(3.2, 5), zt: 1.9, kind: 'cross' });
    st.jump = { id: s.to, t0: now + D + (s.dur / sp - D) * 0.62, dur: 560 / sp };
    st.focus = { id: s.to, side: s.side, until: now + 2800 / sp };
  } else if (s.k === 'dribble' && st.players[s.id]) {
    const gx = goalX(s.side);
    st.force[s.id] = { x: gx - dir(s.side) * (s.far ? rand(22, 27) : rand(13, 19)), y: rand(34, 66) };
    b.owner = s.id;
  } else if (s.k === 'penspot') {
    const gx = goalX(s.side);
    Object.keys(st.players).forEach((id) => { const p = st.players[id]; if (p.slot !== 'BR') st.force[id] = { x: gx - dir(s.side) * rand(17, 24), y: rand(28, 72) }; });
    if (st.players[s.id]) st.force[s.id] = { x: gx - dir(s.side) * 13, y: 50 };
    const px = gx - dir(s.side) * 10.5;
    Object.assign(b, { owner: null, x: px, y: 50, z: 0, fx: px, fy: 50, tx: px, ty: 50, dur: 0, target: null, h: 0, kind: null });
  } else if (s.k === 'shot') {
    const gx = goalX(s.side);
    let ty = 50 + (rnd() < 0.5 ? -1 : 1) * rand(1, 4.5);
    let tx = gx + dir(s.side) * 1.2;
    let zt = rand(0.15, 1.9);
    if (s.result === 'miss') {
      if (rnd() < 0.45) { zt = rand(2.7, 4.2); ty = 50 + (rnd() < 0.5 ? -1 : 1) * rand(0, 6); } else { zt = rand(0.1, 1.4); ty = 50 + (rnd() < 0.5 ? -1 : 1) * rand(7.5, 13); }
      tx = gx + dir(s.side) * 2.5;
    }
    if (s.result === 'post') { tx = gx; if (rnd() < 0.35) { zt = 2.35; ty = rand(46, 54); } else { ty = rnd() < 0.5 ? 44.8 : 55.2; zt = rand(0.3, 1.9); } }
    if (s.result === 'save') { tx = gx - dir(s.side) * 2.2; ty = 50 + (rnd() < 0.5 ? -1 : 1) * rand(0, 3.5); zt = rand(0.2, 1.7); }
    const gk = Object.values(st.players).find((p) => p.side === other(s.side) && p.slot === 'BR');
    if (gk && s.result === 'save') st.force[gk.id] = { x: tx, y: ty };
    if (gk && s.result === 'goal') st.force[gk.id] = { x: gx - dir(s.side) * 2, y: 50 + (ty - 50) * 0.35 };
    const D = s.header ? 0 : kickBy(s.id, s.dur, 1, 'shot');
    const fl = s.dur / sp - D;
    if (gk && (s.result === 'save' || s.result === 'goal' || (s.result === 'post' && rnd() < 0.5))) st.dive = { id: gk.id, t0: now + D + fl * 0.15, dur: 760 / sp, ty, tz: zt };
    fly(tx, ty, fl, { t0: now + D, h: s.header ? 0.15 : rand(0.05, 0.6) + (s.far ? 0.9 : 0), zt, z0: s.header ? 1.95 : b.z || 0, kind: 'shot', shot: s.result, shotSide: s.side, keeper: gk ? gk.id : null });
  } else if (s.k === 'celebrate') {
    st.overlay = { text: s.text, sub: s.sub, tone: s.tone, until: now + s.dur / sp };
    st.netShake = { side: s.side === 'home' ? 1 : 0, until: now + 1100 / sp };
    st.celeb = { side: s.side, id: s.id, until: now + s.dur / sp };
  } else if (s.k === 'overlay') {
    st.overlay = { text: s.text, sub: s.sub, tone: s.tone, until: now + s.ms / sp };
  } else if (s.k === 'card') {
    st.cards.push({ id: s.id, color: s.color, until: now + 1800 / sp });
  } else if (s.k === 'reset') {
    st.force = {}; st.celeb = null; st.push = { home: 0, away: 0 }; st.attack = null; st.dive = null; st.jump = null;
    fly(50, 50, s.dur / sp, { h: 0.4 });
  } else if (s.k === 'gkpunt' || s.k === 'goalkick') {
    const gk = Object.values(st.players).find((p) => p.side === s.side && p.slot === 'BR');
    st.force = {}; st.dive = null;
    if (gk) { b.owner = gk.id; b.shot = null; b.dur = 0; }
    st.attack = s.side; st.push[s.side] = 4; st.push[other(s.side)] = -2;
  }
}

/* Režimy sestřihu: Klíčové momenty přetáčí nezáživné pasáže a šance zpomalí na 1×,
   Rozšířené ukazuje víc rozehrávky dvojnásobnou rychlostí, Celý zápas běží zvolenou rychlostí. */
const SLOW_STEPS = new Set(['wide', 'dribble', 'cross', 'shot', 'penspot', 'celebrate', 'overlay', 'card']);
function stepSpeed(st, s, ctl) {
  const base = Math.max(0.5, ctl.speed || 1);
  const slow = SLOW_STEPS.has(s.k) || (s.k === 'wait' && !!st.focus);
  if (ctl.vmode === 'key') return slow ? 1 : base * 4;
  if (ctl.vmode === 'ext') return slow ? base : base * 2;
  return base;
}
// TV titulky: text události se ukáže až ve chvíli, kdy ji přenos skutečně ukazuje (bez prozrazení gólu předem)
function attachCaptions(steps, evts, vmode) {
  if (vmode === 'key') evts = evts.filter((e) => e.kind !== 'play');
  if (!steps.length || !evts.length) return;
  const cap = (e) => ({ id: e.id, text: e.text, kind: e.kind, side: e.side, minute: e.minute, extra: e.extra || 0 });
  const used = new Set();
  const put = (i, e) => { if (!e || used.has(e.id) || i < 0 || i >= steps.length || steps[i].cap) return false; steps[i].cap = cap(e); used.add(e.id); return true; };
  const res = evts.find((e) => ['goal', 'save', 'miss', 'post'].includes(e.kind));
  const shotI = steps.findIndex((s) => s.k === 'shot');
  if (shotI >= 0 && res) {
    put(0, evts.find((e) => e.kind === 'penalty') || evts.find((e) => e.kind === 'counter' || e.kind === 'press') || evts.find((e) => ['play', 'tactic', 'added', 'shout'].includes(e.kind)));
    const ci = steps.findIndex((s) => s.k === 'celebrate');
    if (!put(ci >= 0 ? ci : Math.min(shotI + 1, steps.length - 1), res)) put(steps.length - 1, res);
  }
  evts.forEach((e) => {
    if (used.has(e.id)) return;
    let i = -1;
    if (e.kind === 'yellow' || e.kind === 'red') i = steps.findIndex((s) => s.k === 'card' && s.id === e.p && !s.cap);
    else if (e.kind === 'injury') i = steps.findIndex((s) => s.k === 'overlay' && s.text === 'ZRANĚNÍ' && !s.cap);
    else if (e.kind === 'sub') i = steps.findIndex((s) => s.k === 'overlay' && s.text === 'STŘÍDÁNÍ' && !s.cap);
    else if (e.kind === 'offside') i = steps.findIndex((s) => s.k === 'overlay' && s.text === 'OFSAJD');
    else if (e.kind === 'whistle' && /Konec/.test(e.text)) i = steps.findIndex((s) => s.k === 'overlay' && (s.text === 'POLOČAS' || s.text === 'KONEC ZÁPASU'));
    if (i < 0) i = steps.findIndex((s) => !s.cap);
    if (i < 0 && e.kind !== 'play') { steps.push({ k: 'wait', dur: 700 }); i = steps.length - 1; }
    put(i, e);
  });
}
function hudPing(st, ctl) {
  if (!ctl || !ctl.onHud) return;
  const k = `${st.caption ? st.caption.id : ''}|${st.shown ? `${st.shown.home}:${st.shown.away}` : ''}|${st.done ? 1 : 0}`;
  if (k === st.hudKey) return;
  st.hudKey = k;
  ctl.onHud({ caption: st.caption, shown: st.shown ? { ...st.shown } : null, idle: !!st.done });
}

/* Virtuální čas přenosu: při pauze z taktického okna se čas, míč i hráči zastaví okamžitě. */
function vclock(c, rnow, ctl) {
  if (c.v === null) { c.v = rnow; c.last = rnow; return rnow; }
  const d = rnow - c.last;
  c.last = rnow;
  if (!(ctl && ctl.frozen)) c.v += clamp(d, 0, 250);
  return c.v;
}
function lineupSig(m) {
  return ['home', 'away'].map((s) => {
    const T = m.teams[s]; const t = tacOf(T);
    return `${T.formation}:${t.line}:${active(T).map((e) => `${e.id}@${e.sx},${e.sy}`).join(';')}`;
  }).join('/');
}

/* ---- Automatické zpomalení na 1× u klíčových momentů (při zrychleném přehrávání) ---- */
const SLOW_CATS = [
  { id: 'goly', label: 'Góly', hint: 'Každý gól (i z penalty)' },
  { id: 'sance', label: 'Velké šance', hint: 'Vyložené šance, zákroky brankáře, tyče a břevna, ofsajdy' },
  { id: 'penalty', label: 'Penalty', hint: 'Nařízené pokutové kopy a jejich zahrávání' },
  { id: 'karty', label: 'Karty', hint: 'Červené karty a důležité žluté (tvůj tým nebo klíčoví hráči)' },
  { id: 'zraneni', label: 'Zranění', hint: 'Zranění hráčů tvého týmu a klíčových hráčů soupeře' },
];
const SLOW_DEFAULT = { on: true, cats: { goly: true, sance: true, penalty: true, karty: true, zraneni: true }, resume: false };
const SLOW_KEY = 'fm-autoslow-v1';
function loadSlowCfg() {
  try {
    const raw = typeof window !== 'undefined' && window.localStorage ? window.localStorage.getItem(SLOW_KEY) : null;
    if (raw) {
      const o = JSON.parse(raw) || {};
      return { on: o.on !== false, resume: !!o.resume, cats: { ...SLOW_DEFAULT.cats, ...(o.cats || {}) } };
    }
  } catch (e) { /* úložiště nemusí být dostupné */ }
  return { ...SLOW_DEFAULT, cats: { ...SLOW_DEFAULT.cats } };
}
function saveSlowCfg(c) {
  try { if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(SLOW_KEY, JSON.stringify(c)); } catch (e) { /* bez úložiště */ }
}
const KEY_EV = { goal: 9, penalty: 8, red: 7, injury: 6, post: 5, save: 4, miss: 3, offside: 2, yellow: 1 };
const KEY_LABEL = { goal: 'Gól', penalty: 'Penalta', red: 'Červená karta', injury: 'Zranění', post: 'Tyč nebo břevno', save: 'Zákrok brankáře', miss: 'Velká šance', offside: 'Ofsajd', yellow: 'Žlutá karta' };
function keyStars(m, side) {
  const T = m.teams && m.teams[side];
  if (!T) return [];
  return [...(T.onPitch || []), ...(T.out || [])].sort((a, b) => (b.ovr || 0) - (a.ovr || 0)).slice(0, 3).map((e) => e.id);
}
function keyCat(e) {
  if (e.kind === 'goal') return 'goly';
  if (e.kind === 'penalty' || ((e.kind === 'save' || e.kind === 'miss') && e.pen)) return 'penalty';
  if (e.kind === 'red' || e.kind === 'yellow') return 'karty';
  if (e.kind === 'injury') return 'zraneni';
  return 'sance';
}
function isKeyEvent(m, e, cats) {
  if (!KEY_EV[e.kind]) return false;
  if (cats && cats[keyCat(e)] === false) return false;
  if (e.kind === 'miss') return !!(e.big || e.pen);
  if (e.kind === 'save') return !e.ls || !!e.big || !!e.pen;
  if (e.kind === 'yellow' || e.kind === 'injury') return (!!m.userSide && e.side === m.userSide) || keyStars(m, e.side).includes(e.p);
  return true;
}
// Najde v událostech jedné fáze (minuty) nejdůležitější moment. `pre` je popisek, který neprozradí výsledek akce předem.
function keyMoment(m, evts, cats) {
  if (!m || !evts || !evts.length) return null;
  const keys = evts.filter((e) => isKeyEvent(m, e, cats));
  if (!keys.length) return null;
  let top = keys.reduce((b, e) => (KEY_EV[e.kind] > KEY_EV[b.kind] ? e : b));
  let label = KEY_LABEL[top.kind];
  if (top.kind === 'penalty') {
    const res = evts.find((e) => (e.kind === 'save' || e.kind === 'miss') && e.pen);
    if (res) { top = res; label = res.kind === 'save' ? 'Chycená penalta' : 'Penalta vedle'; }
  } else if (top.kind === 'goal' && top.pen) label = 'Gól z penalty';
  const nick = (side) => (m.teams && m.teams[side] ? m.teams[side].nick : '');
  const pen = evts.find((e) => e.kind === 'penalty');
  const shotLike = ['goal', 'save', 'miss', 'post', 'offside'].includes(top.kind);
  const pre = pen ? `Penalta · ${nick(pen.side)}` : shotLike ? `Šance · ${nick(top.side)}` : 'Klíčový moment';
  return { cat: keyCat(top), kind: top.kind, label: `${label} · ${nick(top.side)}`, pre, text: top.text, ev: top.id, side: top.side };
}
// Volá se na začátku každé nové fáze přenosu. Rychlost 1× se nastaví ještě před prvním krokem fáze,
// takže se animace, míč i časomíra zpomalí plynule (bez skoku uprostřed rozehraného kroku).
function autoSlowCheck(st, m, evts, ctl, tk, jump) {
  const S = ctl && ctl.slow;
  if (!S) return null;
  if (jump > 1 || !m || m.status === 'pre') { st.slowTk = null; return null; }
  const km = S.on ? keyMoment(m, evts, S.cats) : null;
  if (km) {
    st.slowTk = tk;
    if ((ctl.speed || 1) > 1) {
      if (S.onKey) S.onKey({ ...km, from: ctl.speed, tick: tk });
      ctl.speed = 1;
    } else if (S.isActive && S.isActive() && S.onKey) S.onKey({ ...km, from: null, tick: tk });
    return km;
  }
  if (st.slowTk != null) {
    st.slowTk = null;
    if (S.isActive && S.isActive() && S.onKeyEnd) {
      const to = S.onKeyEnd();
      if (to > 1) ctl.speed = to;
    }
  }
  return null;
}

function directorTick(st, now, m, ctl) {
  const dt = Math.min(0.05, Math.max(0, (now - st.last) / 1000));
  st.last = now;
  if (m && m.teams) {
    if (m !== st.lastM) {
      st.lastM = m;
      const sig = lineupSig(m);
      if (st.sig !== undefined && sig !== st.sig) syncPlayers(st, m);
      st.sig = sig;
    }
    const tk = mTick(m);
    if (tk !== st.phaseMinute) {
      syncPlayers(st, m);
      const jump = tk - st.phaseMinute;
      st.phaseMinute = tk;
      const evts = m.events.filter((e) => (e.tick ?? e.minute) === tk);
      if (jump > 1 && st.requested !== tk - 1) {
        st.shown = { ...m.score }; st.pending = null; st.focus = null;
        const lastE = m.events[m.events.length - 1];
        if (lastE) st.caption = { id: lastE.id, text: lastE.text, kind: lastE.kind, side: lastE.side, minute: lastE.minute, extra: lastE.extra || 0 };
        st.force = {}; st.push = { home: 0, away: 0 }; st.attack = null; st.dive = null; st.jump = null; st.celeb = null;
        Object.assign(st.ball, { owner: null, x: 50, y: 50, z: 0, tx: 50, ty: 50, dur: 0, shot: null });
        st.steps = m.status === 'finished' ? [{ k: 'overlay', text: 'KONEC ZÁPASU', sub: `${m.score.home}:${m.score.away}`, tone: '#e2e8f0', ms: 2400 }] : [{ k: 'wait', dur: 200 }];
      } else {
        const ph = buildPhase(st, m, evts, ctl.vmode);
        st.steps = ph.steps;
        st.attack = ph.attack;
        attachCaptions(st.steps, evts, ctl.vmode);
        st.pending = { ...m.score };
        if (!st.steps.some((x) => x.k === 'celebrate')) st.shown = { ...m.score };
      }
      st.si = 0; st.done = false;
      autoSlowCheck(st, m, evts, ctl, tk, jump);
      directorStart(st, now, ctl);
    }
    const s = st.steps[st.si];
    if (!st.done && s) {
      const dur = (s.dur !== undefined ? s.dur : 0) / (st.sp || ctl.speed);
      if (now - st.s0 >= dur) {
        const b = st.ball;
        if (s.k === 'pass' && b.target && st.players[b.target]) b.owner = b.target;
        if (s.k === 'dribble' || s.k === 'wide') delete st.force[s.id];
        if (s.k === 'shot') {
          if (s.result === 'save' && b.keeper) b.owner = b.keeper;
          if (s.result === 'post') Object.assign(b, { fx: b.x, fy: b.y, tx: b.x - (b.shotSide === 'home' ? 9 : -9), ty: b.y + rand(-8, 8), t0: now, dur: 500 / (st.sp || ctl.speed), owner: null, shot: null, z0: b.z || 0, zt: 0, h: 0.8, kind: 'rebound' });
        }
        st.si += 1;
        directorStart(st, now, ctl);
      }
    }
    if (st.done && ctl.running && m.status === 'live' && st.requested !== tk) {
      st.requested = tk;
      ctl.done();
    }
  }
  const b = st.ball;
  if (b.owner && st.players[b.owner]) {
    const o = st.players[b.owner];
    const d = o.side === 'home' ? 1 : -1;
    const gkHold = o.slot === 'BR';
    b.x = o.x + d * (gkHold ? 0.5 : 1.1); b.y = o.y + (gkHold ? 0 : 0.6); b.z = gkHold ? 1.0 : 0;
  } else if (b.dur > 0) {
    const t = clamp((now - b.t0) / b.dur, 0, 1);
    const e = b.kind === 'shot' ? t : 1 - (1 - t) * (1 - t);
    b.x = b.fx + (b.tx - b.fx) * e;
    b.y = b.fy + (b.ty - b.fy) * e;
    b.z = Math.max(0, (b.z0 || 0) + ((b.zt || 0) - (b.z0 || 0)) * t + 4 * (b.h || 0) * t * (1 - t));
    if (t >= 1) { b.dur = 0; if (b.target && st.players[b.target]) b.owner = b.target; }
  } else b.z = Math.max(0, (b.z || 0) - dt * 6);
  const ps = Object.values(st.players);
  const defSide = st.attack ? other(st.attack) : null;
  const ownerP = b.owner && st.players[b.owner];
  const tacs = st.tac || { home: DEFAULT_TAC, away: DEFAULT_TAC };
  const chasing = defSide && !(ownerP && ownerP.slot === 'BR') && !st.celeb && !(b.shot && !b.owner);
  const nChase = chasing ? (tacs[defSide].press >= 65 ? 3 : tacs[defSide].press <= 35 ? 1 : 2) : 0;
  const chasers = nChase ? ps.filter((p) => p.side === defSide && p.slot !== 'BR').sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y)).slice(0, nChase).map((p) => p.id) : [];
  ps.forEach((p) => {
    const d = p.side === 'home' ? 1 : -1;
    const tc = tacs[p.side] || DEFAULT_TAC;
    const atk = st.attack === p.side; const def = st.attack && !atk;
    let tx; let ty;
    const f = st.force[p.id];
    if (st.celeb && now < st.celeb.until && p.side === st.celeb.side && st.players[st.celeb.id]) {
      const c = st.players[st.celeb.id];
      tx = p.id === c.id ? clamp(c.x + d * 0.4, 2, 98) : c.x - d * (2 + (p.num % 4)); ty = p.id === c.id ? c.y : c.y + ((p.num % 5) - 2) * 2.2;
    } else if (f) { tx = f.x; ty = f.y; } else if (p.slot === 'BR') {
      tx = p.bx + d * Math.max(0, (st.push[p.side] || 0) * 0.15); ty = clamp(50 + (b.y - 50) * 0.35, 38, 62);
    } else if (b.owner === p.id) { tx = p.x + d * 0.6; ty = p.y; } else if (chasers.includes(p.id)) {
      const ci = chasers.indexOf(p.id);
      tx = clamp(b.x - d * (2.5 + ci * 1.5), 6, 94); ty = b.y + (ci === 0 ? 1.6 : ci === 1 ? -2 : 3);
    } else {
      tx = p.bx + d * (st.push[p.side] || 0) + Math.sin(now / 900 + p.phase) * 1.2;
      ty = p.by + (b.y - p.by) * (def ? 0.36 : 0.18) + Math.cos(now / 1100 + p.phase) * 1.1;
      if (atk && p.slot === 'ÚTO') {
        const run = b.x + d * (7 + 6 * (0.5 + 0.5 * Math.sin(now / 1300 + p.phase)));
        tx = d > 0 ? Math.max(tx, Math.min(run, 92)) : Math.min(tx, Math.max(run, 8));
        ty = p.by + (b.y - p.by) * 0.12 + Math.sin(now / 1500 + p.phase) * 3;
      } else if (atk && (p.by < 26 || p.by > 74)) {
        ty = p.by + (p.by < 50 ? -1 : 1) * Math.max(0, tc.width - 45) * 0.09;
        if (p.slot === 'OBR' && tc.width >= 60) tx += d * 4;
      } else if (def) {
        tx -= d * Math.max(0, 55 - tc.line) * 0.07;
      }
    }
    const k = Math.min(1, dt * 2.6 * Math.sqrt(st.sp || ctl.speed));
    p.x += (clamp(tx, 1, 99) - p.x) * k;
    p.y += (clamp(ty, 2, 98) - p.y) * k;
  });
  st.cards = st.cards.filter((c) => now < c.until);
  if (st.dive && now > st.dive.t0 + st.dive.dur + 900) st.dive = null;
  if (st.jump && now > st.jump.t0 + st.jump.dur + 200) st.jump = null;
  if (st.focus && now > st.focus.until) st.focus = null;
  Object.keys(st.kicks).forEach((id) => { if (now > st.kicks[id].end + 150) delete st.kicks[id]; });
  return dt;
}

function draw2D(ctx, canvas, st, now, m) {
  const b = st.ball;
  const ps = Object.values(st.players);
  const ui = clamp(760 / ((canvas && canvas.clientWidth) || CV_W), 1, 2.3);
  ctx.clearRect(0, 0, CV_W, CV_H);
  ctx.fillStyle = '#0b3d1e'; ctx.fillRect(0, 0, CV_W, CV_H);
  drawPitch(ctx, st, now);
  ps.forEach((p) => {
    const [c1, c2] = st.kits[p.side];
    const gkc = st.kits.gk[p.side];
    const x = cvx(p.x); const y = cvy(p.y);
    const R = 13 * ui;
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(x + 2, y + R, R * 0.85, 4 * ui, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.slot === 'BR' ? gkc : c1;
    ctx.strokeStyle = p.slot === 'BR' ? '#0f172a' : c2;
    ctx.lineWidth = 3 * ui;
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const lum = hexRgb(p.slot === 'BR' ? gkc : c1).reduce((s, v, i) => s + v * [0.299, 0.587, 0.114][i], 0);
    ctx.fillStyle = lum > 150 ? '#0f172a' : '#f8fafc';
    ctx.font = `bold ${Math.round(12 * ui)}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), x, y + 0.5);
    if (p.injured) { ctx.fillStyle = '#ef4444'; ctx.fillRect(x + 8, y - 16, 8, 3); ctx.fillRect(x + 10.5, y - 18.5, 3, 8); }
    const card = st.cards.find((c) => c.id === p.id && now < c.until);
    if (card) { ctx.fillStyle = card.color; ctx.fillRect(x - 5 * ui, y - R - 22 * ui, 10 * ui, 14 * ui); ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1; ctx.strokeRect(x - 5 * ui, y - R - 22 * ui, 10 * ui, 14 * ui); }
  });
  const bx = cvx(b.x); const by = cvy(b.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(bx + 1.5, by + 4, 5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(bx, by - (b.z || 0) * 2.2, 6 * Math.min(ui, 1.7), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const owner = b.owner && st.players[b.owner];
  if (owner) {
    const label = surname(owner.name);
    ctx.font = `600 ${Math.round(13 * ui)}px ui-sans-serif, system-ui, sans-serif`;
    const w = ctx.measureText(label).width + 14 * ui;
    const lx = clamp(cvx(owner.x), w / 2 + 4, CV_W - w / 2 - 4); const ly = clamp(cvy(owner.y) + 17 * ui + 13, 20, CV_H - 14 * ui);
    ctx.fillStyle = 'rgba(2,6,23,0.78)';
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(lx - w / 2, ly - 10 * ui, w, 20 * ui, 6); else ctx.rect(lx - w / 2, ly - 10 * ui, w, 20 * ui); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, lx, ly + 0.5);
  }
  if (m && m.teams && !st.noHud) {
    ctx.save();
    ctx.translate(F_X + 8, F_Y + 8); ctx.scale(Math.min(ui, 1.8), Math.min(ui, 1.8)); ctx.translate(-(F_X + 8), -(F_Y + 8));
    ctx.fillStyle = 'rgba(2,6,23,0.72)';
    ctx.fillRect(F_X + 8, F_Y + 8, 196, 30);
    ctx.font = 'bold 15px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const hud = `${m.teams.home.short} ${m.score.home}:${m.score.away} ${m.teams.away.short}`;
    const hw = ctx.measureText(hud).width;
    ctx.fillStyle = st.kits.home[0] === '#000000' ? '#e2e8f0' : st.kits.home[0]; ctx.fillRect(F_X + 16, F_Y + 16, 6, 14);
    ctx.fillStyle = st.kits.away[0] === '#000000' ? '#e2e8f0' : st.kits.away[0]; ctx.fillRect(F_X + 34 + hw, F_Y + 16, 6, 14);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(hud, F_X + 28, F_Y + 23.5);
    ctx.fillStyle = '#86efac'; ctx.textAlign = 'right'; ctx.fillText(`${m.minute}′`, F_X + 198, F_Y + 23.5);
    ctx.restore();
  }
  if (st.overlay && now < st.overlay.until) {
    const left = st.overlay.until - now;
    ctx.globalAlpha = clamp(left / 300, 0, 1);
    const os = Math.min(ui, 1.6);
    ctx.save();
    ctx.translate(CV_W / 2, CV_H / 2); ctx.scale(os, os); ctx.translate(-CV_W / 2, -CV_H / 2);
    ctx.fillStyle = 'rgba(2,6,23,0.72)';
    ctx.fillRect(CV_W / 2 - 300, CV_H / 2 - 62, 600, 124);
    ctx.fillStyle = st.overlay.tone; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 54px "Barlow Condensed", ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(st.overlay.text, CV_W / 2, CV_H / 2 - 16);
    ctx.fillStyle = '#e2e8f0'; ctx.font = '600 20px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(st.overlay.sub || '', CV_W / 2, CV_H / 2 + 32);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

function MatchPitch2D({ match, running, speed, vmode, onPhaseDone, onHud, frozen, slow }) {
  const canvasRef = useRef(null);
  const matchRef = useRef(match);
  const ctlRef = useRef(null);
  matchRef.current = match;
  ctlRef.current = { running, speed, vmode, done: onPhaseDone, onHud, frozen, slow };
  useEffect(() => {
    const st = createDirector(match);
    st.noHud = true;
    const ctx = canvasRef.current.getContext('2d');
    let raf;
    const clk = { v: null, last: 0 };
    const loop = (rnow) => {
      const now = vclock(clk, rnow, ctlRef.current);
      directorTick(st, now, matchRef.current, ctlRef.current);
      draw2D(ctx, canvasRef.current, st, now, matchRef.current);
      hudPing(st, ctlRef.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match.homeId, match.awayId, match.fixtureId]);
  return (
    <div className="relative h-full w-full overflow-hidden bg-emerald-950">
      <canvas ref={canvasRef} width={CV_W} height={CV_H} className="block h-full w-full object-contain" aria-label="2D přenos zápasu" />
    </div>
  );
}

/* ==========================================================================
   3D PŘENOS ZÁPASU (THREE.JS)
   Hřiště 105 × 68 m, osa X po délce (domácí útočí do +X), osa Z po šířce, Y nahoru.
   ========================================================================== */

const wX = (x) => (x - 50) * 1.05;
const wZ = (y) => (y - 50) * 0.68;
const CAMS_3D = [{ id: 'tv', label: 'TV přenos', short: 'TV' }, { id: 'tactical', label: 'Taktičtější', short: 'Takt.' }, { id: 'goal', label: 'Za brankou', short: 'Brána' }];
const SKIN_TONES = ['#f3d2b8', '#e9be9c', '#d7a47f', '#bf8a62', '#9c6744', '#7a4a2f', '#5a3521', '#ecc79f'];
const HAIR_TONES = ['#15100c', '#2b1d14', '#48311f', '#6e4726', '#a77c49', '#d9b872', '#7d7d7d'];

function can3D() {
  try {
    if (!THREE || !THREE.WebGLRenderer || typeof document === 'undefined') return false;
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
  } catch (e) {
    return false;
  }
}

function texFromCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return new THREE.CanvasTexture(c);
}

function drawStripes(ctx, MW, MH, ox, oy, a, b) {
  const sw = 105 / 18;
  for (let i = -2; i < 20; i++) {
    ctx.fillStyle = i % 2 ? a : b;
    ctx.fillRect(i * sw, -oy, sw + 0.05, MH);
  }
}
function pitchTexture() {
  const MW = 121; const MH = 83;
  const ox = (MW - 105) / 2; const oy = (MH - 68) / 2;
  return texFromCanvas(2048, 1024, (ctx, w, h) => {
    ctx.scale(w / MW, h / MH);
    ctx.translate(ox, oy);
    ctx.fillStyle = '#1d6630'; ctx.fillRect(-ox, -oy, MW, MH);
    drawStripes(ctx, MW, MH, ox, oy, '#25843d', '#2e9a49');
    // jemná variabilita trávníku (opotřebení u branek a ve středu)
    [[0, 34, 9], [105, 34, 9], [52.5, 34, 12]].forEach(([x, y, r]) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(70,60,30,0.16)'); g.addColorStop(1, 'rgba(70,60,30,0)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    });
    ctx.fillStyle = 'rgba(8,40,18,0.22)';
    ctx.fillRect(-ox, -oy, MW, oy); ctx.fillRect(-ox, 68, MW, oy); ctx.fillRect(-ox, 0, ox, 68); ctx.fillRect(105, 0, ox, 68);
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.045)';
      ctx.fillRect(rnd() * MW - ox, rnd() * MH - oy, 0.12 + rnd() * 0.22, 0.06 + rnd() * 0.12);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.94)';
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.lineWidth = 0.12;
    ctx.strokeRect(0, 0, 105, 68);
    ctx.beginPath(); ctx.moveTo(52.5, 0); ctx.lineTo(52.5, 68); ctx.stroke();
    ctx.beginPath(); ctx.arc(52.5, 34, 9.15, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(52.5, 34, 0.22, 0, Math.PI * 2); ctx.fill();
    [0, 1].forEach((s) => {
      const gx = s ? 105 : 0; const dd = s ? -1 : 1;
      ctx.strokeRect(s ? 105 - 16.5 : 0, 13.84, 16.5, 40.32);
      ctx.strokeRect(s ? 105 - 5.5 : 0, 24.84, 5.5, 18.32);
      ctx.beginPath(); ctx.arc(gx + dd * 11, 34, 0.2, 0, Math.PI * 2); ctx.fill();
      const a = Math.acos(5.5 / 9.15);
      ctx.beginPath();
      if (s) ctx.arc(gx - 11, 34, 9.15, Math.PI - a, Math.PI + a); else ctx.arc(11, 34, 9.15, -a, a);
      ctx.stroke();
    });
    [[0, 0, 0], [105, 0, Math.PI / 2], [105, 68, Math.PI], [0, 68, Math.PI * 1.5]].forEach(([mx, my, a]) => { ctx.beginPath(); ctx.arc(mx, my, 1, a, a + Math.PI / 2); ctx.stroke(); });
    // technické zóny u laviček (blízká strana = větší y)
    ctx.setLineDash([0.6, 0.45]);
    ctx.lineWidth = 0.1;
    [-11.5, 11.5].forEach((x) => {
      const cx = 52.5 + x;
      ctx.beginPath(); ctx.moveTo(cx - 4.6, 72.6); ctx.lineTo(cx - 4.6, 69.2); ctx.lineTo(cx + 4.6, 69.2); ctx.lineTo(cx + 4.6, 72.6); ctx.stroke();
    });
    ctx.setLineDash([]);
  });
}

function crowdTexture(palette, seat, fill) {
  // jedna řada sedících diváků: 1024 × 64 px = 16 × 1 m, průhledné pozadí nad hlavami
  return texFromCanvas(1024, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a101c'; ctx.fillRect(0, h - 19, w, 19);
    let x = 1;
    while (x < w - 30) {
      const pw = 32 + rnd() * 5;
      const cx = x + pw / 2 + (rnd() - 0.5) * 3;
      ctx.fillStyle = seat;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx - 12, h - 37, 24, 20, 4); else ctx.rect(cx - 12, h - 37, 24, 20); ctx.fill();
      if (rnd() < fill) {
        const shirt = pick(palette);
        const up = rnd() < 0.1;
        ctx.fillStyle = shirt;
        if (up) { ctx.fillRect(cx - 13, h - 61, 4, 24); ctx.fillRect(cx + 9, h - 61, 4, 24); }
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx - 11, h - 41, 22, 25, 7); else ctx.rect(cx - 11, h - 41, 22, 25); ctx.fill();
        if (rnd() < 0.22) { ctx.fillStyle = pick(palette); ctx.fillRect(cx - 9, h - 42, 18, 4); }
        const hx = cx + (rnd() - 0.5) * 2.5;
        ctx.fillStyle = pick(SKIN_TONES.slice(0, 7));
        ctx.beginPath(); ctx.arc(hx, h - 48, 6.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rnd() < 0.18 ? pick(palette) : pick(HAIR_TONES.slice(0, 5));
        ctx.beginPath(); ctx.arc(hx, h - 49.5, 6.6, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
      }
      x += pw;
    }
  });
}

function boardTexture(text, accent) {
  return texFromCanvas(1024, 64, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0b1222'); g.addColorStop(1, '#111c33');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.font = 'bold 34px "Barlow Condensed", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    let x = 12; let i = 0;
    while (x < w) {
      ctx.fillStyle = i % 2 ? '#f8fafc' : accent;
      const t = text[i % text.length];
      ctx.fillText(t, x, h / 2 + 1);
      x += ctx.measureText(t).width + 40;
      i++;
    }
  });
}

function numberTexture(num, bg) {
  const lum = hexRgb(bg).reduce((s, v, i) => s + v * [0.299, 0.587, 0.114][i], 0);
  return texFromCanvas(64, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.font = 'bold 46px "Barlow Condensed", Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = lum > 150 ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.5)';
    ctx.strokeText(String(num), w / 2, h / 2 + 2);
    ctx.fillStyle = lum > 150 ? '#0f172a' : '#f8fafc';
    ctx.fillText(String(num), w / 2, h / 2 + 2);
  });
}

function ballTexture() {
  // klasický vzor (komolý dvacetistěn) v rovnoběžkovém mapování pro SphereGeometry
  const P = (1 + Math.sqrt(5)) / 2;
  const raw = [[0, 1, P], [0, 1, -P], [0, -1, P], [0, -1, -P], [1, P, 0], [1, -P, 0], [-1, P, 0], [-1, -P, 0], [P, 0, 1], [P, 0, -1], [-P, 0, 1], [-P, 0, -1]];
  const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  const pent = raw.map(nrm);
  const hex = [];
  for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) {
    const d = (i, j) => Math.hypot(raw[i][0] - raw[j][0], raw[i][1] - raw[j][1], raw[i][2] - raw[j][2]);
    if (Math.abs(d(a, b) - 2) < 0.01 && Math.abs(d(b, c) - 2) < 0.01 && Math.abs(d(a, c) - 2) < 0.01) hex.push(nrm([raw[a][0] + raw[b][0] + raw[c][0], raw[a][1] + raw[b][1] + raw[c][1], raw[a][2] + raw[b][2] + raw[c][2]]));
  }
  const W = 512; const H = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  const deg = Math.PI / 180;
  for (let j = 0; j < H; j++) {
    const th = ((j + 0.5) / H) * Math.PI; const st = Math.sin(th); const ct = Math.cos(th);
    for (let i = 0; i < W; i++) {
      const ph = ((i + 0.5) / W) * Math.PI * 2;
      const x = -Math.cos(ph) * st; const y = ct; const z = Math.sin(ph) * st;
      let bp = -2; pent.forEach((q) => { const d = q[0] * x + q[1] * y + q[2] * z; if (d > bp) bp = d; });
      let h1 = -2; let h2 = -2;
      hex.forEach((q) => { const d = q[0] * x + q[1] * y + q[2] * z; if (d > h1) { h2 = h1; h1 = d; } else if (d > h2) h2 = d; });
      const ap = Math.acos(Math.min(1, bp)) - 16.8 * deg; const ah = Math.acos(Math.min(1, h1)) - 20.6 * deg; const ah2 = Math.acos(Math.min(1, h2)) - 20.6 * deg;
      let col;
      if (ap < ah) col = Math.abs(ap - ah) < 0.75 * deg ? [70, 72, 78] : [18, 19, 24];
      else col = Math.abs(ap - ah) < 0.75 * deg || ah2 - ah < 1.1 * deg ? [150, 154, 162] : [246, 246, 243];
      const o = (j * W + i) * 4;
      img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(c);
}

function glowTexture() {
  return texFromCanvas(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,252,235,1)'); g.addColorStop(0.25, 'rgba(255,245,210,0.55)'); g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

function grassDetailTexture() {
  return texFromCanvas(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4200; i++) {
      const x = rnd() * w; const y = rnd() * h; const l = 2 + rnd() * 4; const a = -Math.PI / 2 + (rnd() - 0.5) * 0.9;
      ctx.strokeStyle = rnd() < 0.55 ? `rgba(6,38,14,${0.2 + rnd() * 0.25})` : `rgba(170,225,140,${0.1 + rnd() * 0.16})`;
      ctx.lineWidth = 0.8 + rnd() * 0.8;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
  });
}
function pitchRoughTexture() {
  const MW = 121; const MH = 83;
  const ox = (MW - 105) / 2; const oy = (MH - 68) / 2;
  return texFromCanvas(512, 256, (ctx, w, h) => {
    ctx.scale(w / MW, h / MH); ctx.translate(ox, oy);
    ctx.fillStyle = '#d8d8d8'; ctx.fillRect(-ox, -oy, MW, MH);
    drawStripes(ctx, MW, MH, ox, oy, '#a3a3a3', '#dedede');
  });
}
function netTexture() {
  return texFromCanvas(32, 32, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(245,247,250,0.95)';
    ctx.fillRect(0, 0, w, 3); ctx.fillRect(0, 0, 3, h);
  });
}
function skyTexture() {
  return texFromCanvas(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#010309'); g.addColorStop(0.32, '#050c1c'); g.addColorStop(0.47, '#13223b'); g.addColorStop(0.5, '#1a2a44'); g.addColorStop(0.56, '#0b1324'); g.addColorStop(1, '#070c16');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const y = Math.pow(rnd(), 1.4) * h * 0.42;
      ctx.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.55})`;
      ctx.fillRect(rnd() * w, y, rnd() < 0.1 ? 1.6 : 1, rnd() < 0.1 ? 1.6 : 1);
    }
  });
}
function vipTexture() {
  return texFromCanvas(512, 64, (ctx, w, h) => {
    ctx.fillStyle = '#0b1322'; ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      const g = ctx.createLinearGradient(0, 6, 0, h - 6);
      g.addColorStop(0, 'rgba(255,214,150,0.75)'); g.addColorStop(1, 'rgba(255,190,120,0.35)');
      ctx.fillStyle = g; ctx.fillRect(x + 3, 6, 26, h - 12);
      ctx.fillStyle = 'rgba(15,20,32,0.85)';
      for (let k = 0; k < 2; k++) if (rnd() < 0.6) { const px = x + 6 + rnd() * 18; ctx.beginPath(); ctx.arc(px, h - 30, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(px - 5, h - 26, 10, 18); }
    }
  });
}
function lampTexture() {
  return texFromCanvas(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#1b2230'; ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
      const g = ctx.createRadialGradient(8 + c * 16, 8 + r * 16, 0, 8 + c * 16, 8 + r * 16, 7);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#fff6d8'); g.addColorStop(1, 'rgba(255,240,200,0.1)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(8 + c * 16, 8 + r * 16, 6.5, 0, Math.PI * 2); ctx.fill();
    }
  });
}
function flagTexture() {
  return texFromCanvas(64, 48, (ctx, w, h) => {
    ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  });
}
function drawScreen(ctx, w, h, m, kits, crests) {
  ctx.fillStyle = '#05070d'; ctx.fillRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#111a2e'); g.addColorStop(1, '#070b14');
  ctx.fillStyle = g; ctx.fillRect(6, 6, w - 12, h - 12);
  if (!m || !m.teams) return;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  ctx.fillStyle = kits.home[0]; ctx.fillRect(18, 30, 12, h - 60);
  ctx.fillStyle = kits.away[0]; ctx.fillRect(w - 30, 30, 12, h - 60);
  const ch = 78; const cw = Math.round(ch / 1.12);
  const drawC = (img, x) => { if (!img) return; try { ctx.drawImage(img, x, (h - ch) / 2, cw, ch); } catch (e) { /* obrázek nelze vykreslit */ } };
  if (crests) { drawC(crests.home, 38); drawC(crests.away, w - 38 - cw); }
  const sh = (side) => ((CLUB_BY_ID[m.teams[side].clubId] || {}).short || m.teams[side].short);
  const fit = (txt, x, y, size, maxW) => {
    ctx.font = `bold ${size}px "Barlow Condensed", Arial, sans-serif`;
    const mw = ctx.measureText(txt).width;
    if (mw > maxW) ctx.font = `bold ${Math.max(18, Math.floor((size * maxW) / mw))}px "Barlow Condensed", Arial, sans-serif`;
    ctx.fillText(txt, x, y);
  };
  ctx.fillStyle = '#f8fafc';
  fit(sh('home'), crests ? w * 0.295 : w * 0.24, h / 2 + 2, 54, crests ? w * 0.165 : w * 0.28);
  fit(sh('away'), crests ? w * 0.705 : w * 0.76, h / 2 + 2, 54, crests ? w * 0.165 : w * 0.28);
  fit(`${m.score.home}–${m.score.away}`, w / 2, h / 2 - 4, 74, w * 0.22);
  ctx.font = 'bold 26px "Barlow Condensed", Arial, sans-serif';
  ctx.fillStyle = '#86efac';
  ctx.fillText(`${m.minute}′`, w / 2, h - 22);
}
const NAT_DARK = new Set(['NGA', 'GHA', 'SEN', 'CIV', 'CMR', 'MLI', 'COD', 'GAM', 'GNB', 'ANG', 'MOZ', 'CPV', 'ZAM', 'RSA', 'EQG', 'GAB', 'JAM', 'SUR', 'CUW', 'HAI', 'GUI', 'BFA', 'TOG', 'BEN', 'KEN', 'ZIM']);
const NAT_MID = new Set(['MAR', 'ALG', 'TUN', 'EGY', 'KSA', 'TUR', 'IRN', 'IRQ', 'QAT', 'UAE', 'ISR', 'ALB', 'KOS', 'MKD', 'GEO', 'ARM', 'AZE', 'MEX', 'HON', 'CRC', 'PER', 'BOL', 'CHI', 'PAR', 'ARG', 'URU', 'ESP', 'ITA', 'GRE', 'CYP']);
const NAT_MIXED = new Set(['BRA', 'COL', 'VEN', 'ECU', 'FRA', 'ENG', 'NED', 'BEL', 'USA', 'CAN', 'POR', 'SWE', 'SUI', 'GER', 'WAL']);
const NAT_ASIA = new Set(['JPN', 'KOR', 'CHN', 'THA', 'VIE', 'IDN', 'KAZ']);
const NAT_BLOND = new Set(['NOR', 'SWE', 'DEN', 'ISL', 'FIN', 'NED', 'GER', 'POL', 'CZE', 'SVK', 'UKR', 'LVA', 'LTU', 'EST', 'SCO', 'ENG', 'IRL', 'AUT', 'SUI', 'BEL', 'CRO', 'SRB', 'HUN', 'RUS']);
const BOOT_TONES = ['#0b0f17', '#0b0f17', '#f8fafc', '#f8fafc', '#22c55e', '#f97316', '#ef4444', '#38bdf8', '#eab308', '#ec4899', '#a3e635'];
const BALL_R = 0.11;

function seededRng(seed) {
  let t = (Math.abs(Math.floor(seed)) % 2147483647) || 1;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
const wpick = (r, items) => { let x = r() * items.reduce((s, it) => s + it[1], 0); for (let i = 0; i < items.length; i++) { x -= items[i][1]; if (x <= 0) return items[i][0]; } return items[items.length - 1][0]; };

function lookOf(p) {
  const r = seededRng((p.sd || strHash(String(p.id || p.name || 'x'))) * 7 + 13);
  const nat = p.nat || 'CZE';
  let skin;
  if (NAT_DARK.has(nat)) skin = 4 + Math.floor(r() * 3);
  else if (NAT_ASIA.has(nat)) skin = r() < 0.75 ? 7 : 1;
  else if (NAT_MIXED.has(nat)) skin = r() < (nat === 'BRA' || nat === 'COL' ? 0.5 : 0.28) ? 3 + Math.floor(r() * 4) : Math.floor(r() * 3);
  else if (NAT_MID.has(nat)) skin = 1 + Math.floor(r() * 3);
  else skin = r() < 0.05 ? 4 + Math.floor(r() * 2) : Math.floor(r() * 3);
  const dark = skin >= 4 && skin <= 6;
  const style = dark ? wpick(r, [['buzz', 34], ['afro', 18], ['short', 14], ['bald', 12], ['quiff', 12], ['bun', 10]]) : wpick(r, [['short', 38], ['buzz', 15], ['quiff', 16], ['long', 9], ['bun', 7], ['bald', 6], ['afro', 4]]);
  let hair = dark || NAT_ASIA.has(nat) ? (r() < 0.85 ? 0 : 1) : wpick(r, [[0, 22], [1, 30], [2, 22], [3, 12], [4, 6]]);
  if (NAT_BLOND.has(nat) && !dark && r() < 0.24) hair = r() < 0.5 ? 5 : 4;
  if (r() < 0.05) hair = 5;
  const base = { skin: SKIN_TONES[skin], hair: HAIR_TONES[hair], style, beard: r() < (NAT_ASIA.has(nat) ? 0.08 : 0.33), boot: BOOT_TONES[Math.floor(r() * BOOT_TONES.length)], bw: 0.95 + r() * 0.1 };
  const L = p.look;
  if (!L) return base;
  // vlastní vzhled z editoru – stejný jako na portrétu hráče
  const sk = L.skin || base.skin;
  const hr = L.hair || base.hair;
  const bd = L.beard ? L.beard !== 'none' : base.beard;
  const bc = L.beardC || hr;
  return { ...base, skin: sk, hair: hr, style: L.style || base.style, beard: bd, beardC: L.beard === 'stubble' ? mixHex(bc, sk, 0.45) : bc };
}

function geoPaint(g, hex) {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function geoPart(geo, hex, o = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  geo.dispose();
  if (o.s) g.scale(o.s[0], o.s[1], o.s[2]);
  if (o.rx) g.rotateX(o.rx);
  if (o.ry) g.rotateY(o.ry);
  if (o.rz) g.rotateZ(o.rz);
  g.translate(o.x || 0, o.y || 0, o.z || 0);
  return hex ? geoPaint(g, hex) : g;
}
function mergeGeos(list, keepUv) {
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g));
  let n = 0;
  parts.forEach((g) => { n += g.attributes.position.count; });
  const pos = new Float32Array(n * 3); const nor = new Float32Array(n * 3); const col = new Float32Array(n * 3).fill(1);
  const uv = keepUv ? new Float32Array(n * 2) : null;
  let o = 0;
  parts.forEach((g) => {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.color) col.set(g.attributes.color.array, o * 3);
    if (uv && g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    o += c;
  });
  list.forEach((g) => g.dispose());
  parts.forEach((g) => g.dispose());
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeBoundingSphere();
  return out;
}
function beamGeo(a, b, tx, tz) {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.001, d.length());
  const g = new THREE.BoxGeometry(tx, len, tz === undefined ? tx : tz);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  return g;
}
function quadsGeo(quads) {
  const n = quads.length * 6;
  const pos = new Float32Array(n * 3); const nor = new Float32Array(n * 3); const uv = new Float32Array(n * 2);
  quads.forEach((q, i) => {
    const [a, b, c, d] = q.p;
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1]; let ny = e1[2] * e2[0] - e1[0] * e2[2]; let nz = e1[0] * e2[1] - e1[1] * e2[0];
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const vs = [a, b, c, a, c, d]; const ks = [0, 1, 2, 0, 2, 3];
    for (let j = 0; j < 6; j++) {
      const o = i * 6 + j;
      pos[o * 3] = vs[j][0]; pos[o * 3 + 1] = vs[j][1]; pos[o * 3 + 2] = vs[j][2];
      nor[o * 3] = nx; nor[o * 3 + 1] = ny; nor[o * 3 + 2] = nz;
      uv[o * 2] = q.uv[ks[j]][0]; uv[o * 2 + 1] = q.uv[ks[j]][1];
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeBoundingSphere();
  return g;
}

/* ---- Postava hráče: kosti (skupiny) + sloučené díly s barvami vrcholů ---- */
function hairParts(look, hex, lite) {
  const out = [];
  const st = look.style;
  const cap = (r, th, y, z, tilt) => geoPart(new THREE.SphereGeometry(r, lite ? 9 : 14, lite ? 5 : 7, 0, Math.PI * 2, 0, th), hex, { s: [0.92, 1.06, 1.0], rx: tilt, y, z });
  if (st === 'short') out.push(cap(0.107, Math.PI * 0.47, 0.652, -0.008, -0.28));
  if (st === 'buzz') out.push(cap(0.103, Math.PI * 0.44, 0.65, -0.004, -0.22));
  if (st === 'afro') out.push(geoPart(new THREE.SphereGeometry(0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hex, { s: [1, 0.92, 1.04], rx: -0.3, y: 0.668, z: -0.012 }));
  if (st === 'long') {
    out.push(cap(0.11, Math.PI * 0.5, 0.652, -0.012, -0.3));
    out.push(geoPart(new THREE.CylinderGeometry(0.086, 0.07, 0.17, 10), hex, { s: [1, 1, 0.55], y: 0.565, z: -0.066 }));
  }
  if (st === 'bun') {
    out.push(cap(0.106, Math.PI * 0.46, 0.652, -0.008, -0.3));
    out.push(geoPart(new THREE.SphereGeometry(0.042, 8, 6), hex, { y: 0.738, z: -0.07 }));
  }
  if (st === 'quiff') {
    out.push(cap(0.103, Math.PI * 0.42, 0.65, -0.004, -0.2));
    out.push(geoPart(new THREE.BoxGeometry(0.1, 0.045, 0.12), hex, { rx: 0.25, y: 0.748, z: 0.02 }));
  }
  if (st === 'mohawk') {
    out.push(cap(0.1015, Math.PI * 0.4, 0.648, -0.002, -0.2));
    out.push(geoPart(new THREE.BoxGeometry(0.034, 0.062, 0.2), hex, { rx: -0.2, y: 0.742, z: -0.012 }));
  }
  if (st === 'spiky') {
    out.push(cap(0.107, Math.PI * 0.47, 0.652, -0.008, -0.28));
    [[-0.04, 0.03], [0, 0.045], [0.04, 0.03], [-0.025, -0.03], [0.025, -0.03]].forEach(([x, z]) => out.push(geoPart(new THREE.CylinderGeometry(0, 0.022, 0.05, 5), hex, { x, y: 0.758, z })));
  }
  if (look.beard) out.push(geoPart(new THREE.SphereGeometry(0.102, 12, 6, Math.PI / 2 - 1.05, 2.1, Math.PI * 0.56, Math.PI * 0.3), look.beardC || hex, { s: [0.9, 1.08, 0.98], y: 0.648 }));
  return out;
}

function figureParts(look, kit, opt = {}) {
  const q = (n) => (opt.lite ? Math.max(6, Math.round(n * 0.6)) : n);
  const S = (r, w = 12, h = 8, ...rest) => new THREE.SphereGeometry(r, q(w), Math.max(4, q(h)), ...rest);
  const C = (rt, rb, h, seg = 10, open = false) => new THREE.CylinderGeometry(rt, rb, h, q(seg), 1, open);
  const P = geoPart;
  const skin = look.skin;
  const trim = kit.trim || kit.shorts;
  const armC = kit.longSleeves ? kit.shirt : skin;
  const legC = kit.legs || skin;
  const handC = kit.gloves || (kit.longSleeves && kit.legs ? skin : skin);
  const torso = new THREE.LatheGeometry([[0.001, -0.03], [0.138, -0.02], [0.146, 0.06], [0.164, 0.2], [0.177, 0.3], [0.172, 0.37], [0.15, 0.42], [0.1, 0.46], [0.055, 0.48], [0.001, 0.485]].map(([x, y]) => new THREE.Vector2(x, y)), q(14));
  const upper = mergeGeos([
    P(torso, kit.shirt, { s: [1, 1, 0.64] }),
    P(S(0.066, 10, 8), kit.shirt, { s: [1, 0.86, 0.9], x: 0.19, y: 0.405 }),
    P(S(0.066, 10, 8), kit.shirt, { s: [1, 0.86, 0.9], x: -0.19, y: 0.405 }),
    P(C(0.062, 0.07, 0.035, 14, true), trim, { y: 0.47 }),
    P(C(0.048, 0.054, 0.13, 10), skin, { y: 0.53 }),
    P(S(0.1, 14, 10), skin, { s: [0.9, 1.08, 0.98], y: 0.648 }),
    P(S(0.078, 10, 6), skin, { s: [0.92, 0.82, 1], y: 0.594, z: 0.02 }),
    P(S(0.019, 6, 5), skin, { s: [0.7, 1, 1.3], y: 0.64, z: 0.1 }),
    P(S(0.022, 6, 5), skin, { s: [0.45, 1, 0.8], x: 0.09, y: 0.64 }),
    P(S(0.022, 6, 5), skin, { s: [0.45, 1, 0.8], x: -0.09, y: 0.64 }),
    ...hairParts(look, look.hair, opt.lite),
  ]);
  const hips = mergeGeos([P(C(0.147, 0.158, 0.17, 16), kit.shorts, { s: [1, 1, 0.72], y: 0.025 })]);
  const thigh = mergeGeos([P(C(0.088, 0.083, 0.2, 12), kit.shorts, { y: -0.07 }), P(C(0.071, 0.053, 0.4, 10), legC, { y: -0.235 })]);
  const shin = mergeGeos([
    P(S(0.054, 8, 6), legC),
    P(C(0.059, 0.041, 0.34, 10), kit.socks, { y: -0.19 }),
    P(C(0.0605, 0.0595, 0.03, 10, true), trim, { y: -0.04 }),
    P(C(0.041, 0.038, 0.07, 8), kit.socks, { y: -0.39 }),
    P(S(0.05, 10, 6), kit.boot, { s: [0.92, 0.68, 2.3], y: -0.432, z: 0.045 }),
    P(new THREE.BoxGeometry(0.085, 0.016, 0.215), '#1f2430', { y: -0.47, z: 0.045 }),
  ]);
  const uarm = mergeGeos(kit.longSleeves
    ? [P(C(0.058, 0.046, 0.3, 10), kit.shirt, { y: -0.14 })]
    : [P(C(0.061, 0.055, 0.16, 10), kit.shirt, { y: -0.055 }), P(C(0.062, 0.062, 0.02, 10, true), trim, { y: -0.13 }), P(C(0.047, 0.041, 0.27, 8), skin, { y: -0.15 })]);
  const farmParts = [P(S(0.043, 8, 6), armC), P(C(0.041, 0.032, 0.24, 8), armC, { y: -0.12 }), P(S(kit.gloves ? 0.054 : 0.042, 8, 6), handC, { s: [0.78, 1.15, 0.52], y: -0.272 })];
  const farmPlain = opt.flag ? mergeGeos([P(S(0.043, 8, 6), armC), P(C(0.041, 0.032, 0.24, 8), armC, { y: -0.12 }), P(S(0.042, 8, 6), handC, { s: [0.78, 1.15, 0.52], y: -0.272 })]) : null;
  if (opt.flag) {
    farmParts.push(P(C(0.008, 0.008, 0.62, 6), '#e5e7eb', { rx: 0.15, y: -0.3, z: 0.03 }));
    farmParts.push(P(new THREE.BoxGeometry(0.01, 0.22, 0.3), '#facc15', { y: -0.5, z: 0.2 }));
    farmParts.push(P(new THREE.BoxGeometry(0.012, 0.11, 0.3), '#ef4444', { y: -0.45, z: 0.2 }));
  }
  return { upper, hips, thigh, shin, uarm, farm: mergeGeos(farmParts), farmPlain };
}

const mixN = (a, b, t) => a + (b - a) * t;
function animateFigure(F, X, Z, dt, now, o = {}) {
  const dx = X - F.x; const dz = Z - F.z;
  const v = dt > 0 ? Math.hypot(dx, dz) / dt : 0;
  F.spd += (Math.min(v, 10.5) - F.spd) * Math.min(1, dt * 7);
  if (v > 0.15) F.mdir = Math.atan2(dx, dz);
  F.x = X; F.z = Z;
  const ballDir = o.bx !== undefined ? Math.atan2(o.bx - X, o.bz - Z) : F.heading;
  let target;
  if (o.face !== undefined) target = o.face;
  else if (o.faceMove && F.spd > 0.8) target = F.mdir;
  else if (o.faceBall || F.spd < 1.6) target = ballDir;
  else if (F.spd > 4.5) target = F.mdir;
  else target = angleLerp(F.mdir, ballDir, (4.5 - F.spd) / 2.9);
  F.heading = angleLerp(F.heading, target, Math.min(1, dt * (o.kick || o.dive ? 14 : 6)));
  const amp = clamp(F.spd / 8.5, 0, 1);
  F.gA += ((F.spd > 0.35 ? 1 : 0) - F.gA) * Math.min(1, dt * 5);
  F.cyc += dt * Math.PI * 2 * Math.min(2.75, 0.85 + 0.19 * F.spd);
  const rel = F.mdir - F.heading; const fw = Math.cos(rel); const sd = Math.sin(rel);
  const g = F.gA; const ph = F.cyc;
  const A = (0.16 + 0.72 * amp) * g;
  const sL = Math.sin(ph);
  const kneeOf = (p) => (0.1 + (0.2 + 1.35 * amp) * Math.pow(Math.max(0, Math.cos(p + Math.PI / 4)), 1.6)) * g;
  const Aa = (0.18 + 0.75 * amp) * g * (0.5 + 0.5 * Math.abs(fw));
  const P = {
    th: [-sL * A * fw, sL * A * fw], tz: [sL * A * 0.45 * sd, -sL * A * 0.45 * sd],
    kn: [kneeOf(ph), kneeOf(ph + Math.PI)],
    ax: [sL * Aa, -sL * Aa], az: [0.09 + 0.06 * amp, -(0.09 + 0.06 * amp)],
    el: [-(0.3 + 1.05 * amp * g), -(0.3 + 1.05 * amp * g)],
    lean: (0.04 + 0.2 * amp * g) * (fw >= 0 ? 1 : -0.4), twist: sL * 0.14 * amp * g,
    bob: (0.012 + 0.05 * amp) * g * Math.abs(sL) + Math.sin(now * 0.0025 + F.seed) * 0.004 * (1 - g),
    roll: 0, shift: 0, lift: 0, drop: 0, rx: 0,
  };
  // brankářský střeh
  F.rd += ((o.ready ? 1 : 0) - F.rd) * Math.min(1, dt * 4);
  if (F.rd > 0.01) {
    const r = F.rd;
    P.th = P.th.map((t) => t - 0.32 * r); P.kn = P.kn.map((k) => k + 0.62 * r);
    P.lean += 0.24 * r; P.ax = P.ax.map((a) => mixN(a, -0.38, r)); P.az = [mixN(P.az[0], 0.5, r), mixN(P.az[1], -0.5, r)];
    P.el = P.el.map((e) => mixN(e, -0.55, r)); P.drop += 0.08 * r;
  }
  F.hold += ((o.hold ? 1 : 0) - F.hold) * Math.min(1, dt * 8);
  if (F.hold > 0.01) {
    const r = F.hold;
    P.ax = P.ax.map((a) => mixN(a, -1.05, r)); P.az = [mixN(P.az[0], 0.12, r), mixN(P.az[1], -0.12, r)]; P.el = P.el.map((e) => mixN(e, -1.15, r));
  }
  if (o.seated) {
    P.th = [-1.48, -1.48]; P.kn = [1.5, 1.5]; P.tz = [0.06, -0.06]; P.ax = [-0.35, -0.35]; P.el = [-0.95, -0.95]; P.lean = 0.12; P.twist = 0; P.bob = 0; P.drop = 0.43;
  }
  const K = o.kick;
  if (K) {
    const fi = K.foot === 'L' ? 0 : 1; const si = 1 - fi;
    let w; let thK; let knK;
    const back = 0.45 + 0.3 * K.power;
    if (now < K.tc) {
      const u = K.tc > K.t0 ? clamp((now - K.t0) / (K.tc - K.t0), 0, 1) : 1;
      w = u * u * (3 - 2 * u); thK = back; knK = 1.35;
      P.lean = mixN(P.lean, -0.06, w);
    } else {
      const u = clamp((now - K.tc) / Math.max(1, K.end - K.tc), 0, 1);
      const e1 = 1 - Math.pow(1 - Math.min(1, u * 2.6), 3);
      thK = mixN(back, -(0.75 + 0.6 * K.power), e1); knK = mixN(1.35, 0.06, Math.min(1, u * 3.2));
      w = u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45;
      P.lean = mixN(P.lean, 0.05 - 0.12 * K.power, w);
    }
    P.th[fi] = mixN(P.th[fi], thK, w); P.kn[fi] = mixN(P.kn[fi], knK, w); P.tz[fi] *= 1 - w;
    P.th[si] = mixN(P.th[si], -0.12, w); P.kn[si] = mixN(P.kn[si], 0.32, w);
    const oa = si;
    P.az[oa] = mixN(P.az[oa], (oa === 0 ? 1 : -1) * 0.95, w); P.ax[oa] = mixN(P.ax[oa], -0.45, w);
    P.az[fi] = mixN(P.az[fi], (fi === 0 ? 1 : -1) * 0.45, w); P.ax[fi] = mixN(P.ax[fi], 0.35, w);
    P.bob *= 1 - w;
    P.twist = mixN(P.twist, (fi === 1 ? 0.22 : -0.22) * (now < K.tc ? 1 : -1), w * 0.6);
  }
  const J = o.jump;
  if (J) {
    const u = clamp((now - J.t0) / J.dur, 0, 1);
    const w = Math.sin(Math.PI * u);
    P.lift = Math.max(P.lift, w * 0.55);
    P.th = [mixN(P.th[0], -0.35, w), mixN(P.th[1], 0.1, w)]; P.kn = [mixN(P.kn[0], 0.95, w), mixN(P.kn[1], 0.55, w)];
    P.ax = P.ax.map((a) => mixN(a, -0.7, w)); P.az = [mixN(P.az[0], 0.75, w), mixN(P.az[1], -0.75, w)];
    P.lean = 0.08 + 0.45 * Math.max(0, Math.sin(Math.PI * clamp((u - 0.35) / 0.3, 0, 1)));
  }
  const DV = o.dive;
  if (DV) {
    const u = clamp((now - DV.t0) / DV.dur, 0, 1);
    const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
    const sg = DV.sg;
    P.roll = -sg * e * 1.42; P.shift = sg * e * 0.95;
    P.lift = Math.sin(Math.PI * Math.min(1, u * 1.25)) * (DV.high ? 0.7 : 0.28) + e * 0.12;
    P.ax = [mixN(P.ax[0], -2.9, e), mixN(P.ax[1], -2.9, e)]; P.az = [mixN(P.az[0], 0.25, e), mixN(P.az[1], -0.25, e)]; P.el = P.el.map((x) => mixN(x, -0.1, e));
    P.th = [mixN(P.th[0], 0.1, e), mixN(P.th[1], -0.25, e)]; P.kn = [mixN(P.kn[0], 0.15, e), mixN(P.kn[1], 0.4, e)];
    P.lean = mixN(P.lean, 0, e); P.twist = 0; P.bob = 0; P.drop = 0;
  }
  F.celebW += ((o.celeb ? 1 : 0) - F.celebW) * Math.min(1, dt * 5);
  if (F.celebW > 0.01) {
    const w = F.celebW;
    if (o.celeb === 'scorer' || (!o.celeb && F.lastCeleb === 'scorer')) {
      P.az = [mixN(P.az[0], 1.45, w), mixN(P.az[1], -1.45, w)]; P.ax = P.ax.map((a) => mixN(a, -0.15, w)); P.el = P.el.map((x) => mixN(x, -0.05, w)); P.lean = mixN(P.lean, 0.15, w);
    } else {
      P.ax = [mixN(P.ax[0], -2.75 + Math.sin(now / 120) * 0.25, w), mixN(P.ax[1], -2.75 + Math.sin(now / 120 + 1) * 0.25, w)];
      P.az = [mixN(P.az[0], 0.3, w), mixN(P.az[1], -0.3, w)]; P.el = P.el.map((x) => mixN(x, -0.2, w));
      if (o.celeb) P.lift = Math.max(P.lift, Math.abs(Math.sin(now / 190 + F.seed)) * 0.22 * w);
    }
    if (o.celeb) F.lastCeleb = o.celeb;
  }
  const GS = o.gesture;
  if (GS === 'point') { P.ax[1] = -1.55; P.az[1] = -0.25; P.el[1] = -0.1; }
  if (GS === 'cheer') { P.ax = [-2.8, -2.8]; P.az = [0.35, -0.35]; P.el = [-0.15, -0.15]; P.lift = Math.max(P.lift, Math.abs(Math.sin(now / 200)) * 0.12); }
  if (GS === 'head') { P.ax = [-2.45, -2.45]; P.az = [0.55, -0.55]; P.el = [-2.3, -2.3]; P.lean = 0.12; }
  if (GS === 'flag') { P.ax[1] = -2.9; P.az[1] = -0.12; P.el[1] = -0.05; }
  for (let i = 0; i < 2; i++) {
    F.legs[i].rotation.set(P.th[i], 0, P.tz[i] + (i ? -1 : 1) * 0.035);
    F.knees[i].rotation.x = P.kn[i];
    F.arms[i].rotation.set(P.ax[i], 0, P.az[i]);
    F.elbows[i].rotation.x = P.el[i];
  }
  F.upper.rotation.set(P.lean, P.twist, 0);
  const h = F.heading;
  F.root.position.set(X + Math.cos(h) * P.shift, P.bob + P.lift - P.drop, Z - Math.sin(h) * P.shift);
  F.root.rotation.set(0, h, P.roll);
}

/* ---- Stadion: stupňovité tribuny se schodišti, zábradlím a střechou ---- */
function standBuild(spec, M, T) {
  const g = new THREE.Group();
  const pts = [];
  const push = (u, y) => { const l = pts[pts.length - 1]; if (!l || Math.abs(l[0] - u) > 1e-4 || Math.abs(l[1] - y) > 1e-4) pts.push([u, y]); };
  push(0, 0); push(0, spec.front);
  let u = 0; let y = spec.front;
  const rows = []; const bands = []; const tierRows = [];
  spec.tiers.forEach((t) => {
    if (t.gapU || t.gapY) {
      push(u + (t.gapU || 0), y); u += t.gapU || 0;
      bands.push({ u, y0: y, y1: y + (t.gapY || 0) });
      push(u, y + (t.gapY || 0)); y += t.gapY || 0;
    }
    const tr = [];
    for (let r = 0; r < t.rows; r++) {
      y += t.riser; push(u, y);
      const row = { u, y, tread: t.tread, riser: t.riser };
      rows.push(row); tr.push(row);
      u += t.tread; push(u, y);
    }
    tierRows.push(tr);
  });
  const topY = y; const backU = u;
  push(u, y + spec.back); push(u + 0.8, y + spec.back); push(u + 0.8, 0);
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  pts.slice(1).forEach(([a, b]) => shape.lineTo(a, b));
  const ex = new THREE.ExtrudeGeometry(shape, { depth: spec.L, bevelEnabled: false, steps: 1 });
  ex.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)).setPosition(-spec.L / 2, 0, -spec.edge));
  g.add(new THREE.Mesh(ex, M.concrete));
  const V = (uu, yy, s) => new THREE.Vector3(s, yy, -(spec.edge + uu));
  const nA = Math.max(2, Math.round(spec.L / 13));
  const aisles = [];
  for (let k = 1; k < nA; k++) aisles.push(-spec.L / 2 + (spec.L * k) / nA);
  const segs = [];
  let s0 = -spec.L / 2 + 0.3;
  aisles.forEach((a) => { segs.push([s0, a - 0.7]); s0 = a + 0.7; });
  segs.push([s0, spec.L / 2 - 0.3]);
  const homeQ = []; const awayQ = [];
  rows.forEach((r) => {
    const off = rnd() * 16;
    const z = -(spec.edge + r.u + 0.22);
    segs.forEach(([a, b]) => {
      const q = { p: [[a, r.y, z], [b, r.y, z], [b, r.y + 1.0, z], [a, r.y + 1.0, z]], uv: [[(a + off) / 16, 0], [(b + off) / 16, 0], [(b + off) / 16, 1], [(a + off) / 16, 1]] };
      const mid = (a + b) / 2;
      (spec.away && mid >= spec.away[0] && mid <= spec.away[1] ? awayQ : homeQ).push(q);
    });
  });
  const crowd = [];
  if (homeQ.length) { const m = new THREE.Mesh(quadsGeo(homeQ), M.crowdHome); g.add(m); crowd.push({ mesh: m, side: 'home' }); }
  if (awayQ.length) { const m = new THREE.Mesh(quadsGeo(awayQ), M.crowdAway); g.add(m); crowd.push({ mesh: m, side: 'away' }); }
  const stairs = []; const rails = [];
  aisles.forEach((a) => {
    rows.forEach((r) => {
      const gg = new THREE.BoxGeometry(1.3, r.riser / 2, r.tread / 2);
      gg.translate(a, r.y + r.riser / 4, -(spec.edge + r.u + r.tread * 0.75));
      stairs.push(gg);
    });
    tierRows.forEach((tr) => {
      if (tr.length < 2) return;
      const f = tr[0]; const l = tr[tr.length - 1];
      rails.push(beamGeo(V(f.u + 0.1, f.y + 0.95, a), V(l.u + l.tread * 0.9, l.y + 0.95, a), 0.05));
      for (let i = 0; i < tr.length; i += 3) rails.push(beamGeo(V(tr[i].u + 0.4, tr[i].y, a), V(tr[i].u + 0.4, tr[i].y + 0.95, a), 0.04));
    });
  });
  const f0 = rows[0];
  rails.push(beamGeo(V(0.06, f0.y + 0.95, -spec.L / 2), V(0.06, f0.y + 0.95, spec.L / 2), 0.06));
  for (let s = -spec.L / 2; s <= spec.L / 2; s += 2.5) rails.push(beamGeo(V(0.06, f0.y - f0.riser, s), V(0.06, f0.y + 0.95, s), 0.04));
  bands.forEach((bd) => {
    const r1 = rows.find((r) => r.u >= bd.u - 1e-3);
    if (r1) rails.push(beamGeo(V(bd.u + 0.08, r1.y + 0.95, -spec.L / 2), V(bd.u + 0.08, r1.y + 0.95, spec.L / 2), 0.06));
  });
  if (stairs.length) g.add(new THREE.Mesh(mergeGeos(stairs), M.stairs));
  g.add(new THREE.Mesh(mergeGeos(rails), M.rail));
  // VIP lóže a LED pás na čele horní tribuny
  bands.forEach((bd) => {
    const z = -(spec.edge + bd.u) + 0.03;
    const hh = bd.y1 - bd.y0;
    const a = -spec.L / 2 + 1; const b = spec.L / 2 - 1;
    const yv = bd.y0 + hh * 0.08; const ym = bd.y0 + hh * 0.6; const yt = bd.y1 - hh * 0.06;
    g.add(new THREE.Mesh(quadsGeo([{ p: [[a, yv, z], [b, yv, z], [b, ym, z], [a, ym, z]], uv: [[0, 0], [(b - a) / 6, 0], [(b - a) / 6, 1], [0, 1]] }]), M.vip));
    g.add(new THREE.Mesh(quadsGeo([{ p: [[a, ym + 0.15, z], [b, ym + 0.15, z], [b, yt, z], [a, yt, z]], uv: [[0, 0], [(b - a) / 30, 0], [(b - a) / 30, 1], [0, 1]] }]), M.ribbon));
  });
  // střecha s ocelovou konstrukcí a světelným pásem
  if (spec.roof) {
    const yB = topY + spec.back + 1.3; const yF = yB + spec.roof.rise;
    const fU = spec.roof.front; const bU = backU + 0.8;
    const roofParts = [beamGeo(V(bU, yB, 0), V(fU, yF, 0), spec.L + 3, 0.35)];
    g.add(new THREE.Mesh(mergeGeos(roofParts), M.roof));
    const steel = [beamGeo(V(fU, yF - 0.35, -spec.L / 2 - 1.5), V(fU, yF - 0.35, spec.L / 2 + 1.5), 1.15, 0.4)];
    const nT = Math.max(3, Math.round(spec.L / 16));
    for (let k = 0; k <= nT; k++) {
      const s = -spec.L / 2 + (spec.L * k) / nT;
      const top = V(bU + 0.2, yB + 5.5, s);
      steel.push(beamGeo(V(bU + 0.4, 0, s), top, 0.7));
      steel.push(beamGeo(top, V(fU, yF + 0.2, s), 0.32));
      const mid = V((bU + fU) / 2, (yB + yF) / 2 + 0.2, s);
      steel.push(beamGeo(top, mid, 0.22));
      steel.push(beamGeo(V(bU, yB + 0.2, s), V((bU * 0.7 + fU * 0.3), yB * 0.7 + yF * 0.3 + 2.4, s), 0.2));
    }
    g.add(new THREE.Mesh(mergeGeos(steel), M.steel));
    g.add(new THREE.Mesh(beamGeo(V(fU - 0.25, yF - 1.05, -spec.L / 2), V(fU - 0.25, yF - 1.05, spec.L / 2), 0.2, 0.12), M.lightStrip));
  }
  if (spec.rot) g.rotation.y = spec.rot;
  return { group: g, crowd, topY, backU };
}

function buildGoal3D(sign, netTex) {
  const group = new THREE.Group();
  const W = 7.32; const H = 2.44; const D = 2.0; const Hb = 2.2; const r = 0.06;
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.05 });
  const steelM = new THREE.MeshLambertMaterial({ color: 0x9aa3b2 });
  const add = (geo, mat, sh) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !!sh; group.add(m); return m; };
  const post = new THREE.CylinderGeometry(r, r, H + r, 16);
  const p1 = add(post, white, true); p1.position.set(0, (H + r) / 2, -(W / 2 + r));
  const p2 = add(post, white, true); p2.position.set(0, (H + r) / 2, W / 2 + r);
  const bar = add(new THREE.CylinderGeometry(r, r, W + 4 * r, 16), white, true); bar.rotation.x = Math.PI / 2; bar.position.set(0, H + r, 0);
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const st = [
    beamGeo(v(D, 0.02, -W / 2), v(D, 0.02, W / 2), 0.035), beamGeo(v(D, Hb, -W / 2), v(D, Hb, W / 2), 0.035),
    beamGeo(v(D, 0, -W / 2), v(D, Hb, -W / 2), 0.035), beamGeo(v(D, 0, W / 2), v(D, Hb, W / 2), 0.035),
    beamGeo(v(0.05, 0.02, -W / 2), v(D, 0.02, -W / 2), 0.03), beamGeo(v(0.05, 0.02, W / 2), v(D, 0.02, W / 2), 0.03),
    beamGeo(v(0.05, H, -W / 2), v(D, Hb, -W / 2), 0.03), beamGeo(v(0.05, H, W / 2), v(D, Hb, W / 2), 0.03),
  ];
  add(mergeGeos(st), steelM, true);
  const netMat = new THREE.MeshLambertMaterial({ map: netTex, transparent: true, opacity: 0.92, alphaTest: 0.04, side: THREE.DoubleSide, depthWrite: false });
  const M = 0.12;
  const back = new THREE.PlaneGeometry(W, Hb, 14, 6);
  back.rotateY(Math.PI / 2); back.translate(D, Hb / 2, 0);
  const uvA = back.attributes.uv.array;
  for (let i = 0; i < uvA.length; i += 2) { uvA[i] *= W / M; uvA[i + 1] *= Hb / M; }
  const backMesh = add(back, netMat, false);
  const base = Float32Array.from(back.attributes.position.array);
  const roof = quadsGeo([
    { p: [[0.03, H, -W / 2], [D, Hb, -W / 2], [D, Hb, W / 2], [0.03, H, W / 2]], uv: [[0, 0], [D / M, 0], [D / M, W / M], [0, W / M]] },
    { p: [[0.03, 0, -W / 2], [D, 0, -W / 2], [D, Hb, -W / 2], [0.03, H, -W / 2]], uv: [[0, 0], [D / M, 0], [D / M, Hb / M], [0, H / M]] },
    { p: [[0.03, 0, W / 2], [0.03, H, W / 2], [D, Hb, W / 2], [D, 0, W / 2]], uv: [[0, 0], [0, H / M], [D / M, Hb / M], [D / M, 0]] },
  ]);
  add(roof, netMat, false);
  group.position.set(sign * 52.5, 0, 0);
  if (sign < 0) group.rotation.y = Math.PI;
  return { group, back: backMesh, base, W, Hb, D, sign, bulged: false };
}

function buildDugout(mat, kitHex, subs, x0) {
  // lavička: podlaha, stěny, sedačky a sedící náhradníci sloučení do jedné geometrie
  const parts = [];
  const box = (sx, sy, sz, x, y, z, hex) => geoPart(new THREE.BoxGeometry(sx, sy, sz), hex, { x, y, z });
  parts.push(box(7.2, 0.12, 2.0, 0, 0.06, 0, '#374151'));
  parts.push(box(7.2, 1.75, 0.08, 0, 0.9, 0.98, '#1f2937'));
  parts.push(box(0.08, 1.75, 2.0, -3.6, 0.9, 0, '#1f2937'));
  parts.push(box(0.08, 1.75, 2.0, 3.6, 0.9, 0, '#1f2937'));
  parts.push(box(7.3, 0.08, 0.08, 0, 1.8, -0.98, '#94a3b8'));
  const seat = mixHex(kitHex, '#111827', 0.35);
  for (let i = 0; i < 9; i++) {
    const sx = -3.1 + i * 0.775;
    parts.push(box(0.55, 0.08, 0.48, sx, 0.47, 0.35, seat));
    parts.push(box(0.55, 0.62, 0.08, sx, 0.78, 0.62, seat));
  }
  subs.forEach((sb, i) => {
    const F = makeFigure(mat, sb.look, sb.kit, null, { lite: true, noShadow: true, scale: sb.scale || 1 });
    animateFigure(F, 0, 0, 0, 0, { seated: true, face: Math.PI });
    F.root.position.set(-3.1 + i * 0.775, F.root.position.y, 0.42);
    F.root.rotation.set(0, Math.PI, 0);
    F.root.updateMatrixWorld(true);
    F.meshes.forEach((m) => { const gg = m.geometry.clone(); gg.applyMatrix4(m.matrixWorld); parts.push(gg); m.geometry.dispose(); });
  });
  const g = new THREE.Group();
  g.add(new THREE.Mesh(mergeGeos(parts), mat));
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 7.3, 18, 1, true, Math.PI / 2, 1.05), new THREE.MeshLambertMaterial({ color: 0xbfd7ea, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
  roof.rotation.z = Math.PI / 2;
  roof.position.set(0, 0, 0.98);
  g.add(roof);
  g.position.set(x0, 0, 38.9);
  return g;
}

function makeFigure(mat, look, kit, numMat, opt = {}) {
  const parts = figureParts(look, kit, opt);
  const root = new THREE.Group();
  const pelvis = new THREE.Group(); pelvis.position.y = 0.93; root.add(pelvis);
  const meshes = [];
  const mk = (geo, parent, shadow) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !!shadow && !opt.noShadow; parent.add(m); meshes.push(m); return m; };
  mk(parts.hips, pelvis, true);
  const upper = new THREE.Group(); upper.position.y = 0.1; pelvis.add(upper);
  mk(parts.upper, upper, true);
  if (numMat && opt.numGeo) { const n = new THREE.Mesh(opt.numGeo, numMat); n.position.set(0, 0.3, -0.116); n.rotation.y = Math.PI; upper.add(n); }
  const legs = []; const knees = []; const arms = []; const elbows = [];
  [1, -1].forEach((sx, i) => {
    const hip = new THREE.Group(); hip.position.set(sx * 0.092, 0, 0); pelvis.add(hip);
    mk(i ? parts.thigh : parts.thigh.clone(), hip, true);
    const knee = new THREE.Group(); knee.position.y = -0.44; hip.add(knee);
    mk(i ? parts.shin : parts.shin.clone(), knee, true);
    legs.push(hip); knees.push(knee);
    const sh = new THREE.Group(); sh.position.set(sx * 0.205, 0.405, 0); upper.add(sh);
    mk(i ? parts.uarm : parts.uarm.clone(), sh, true);
    const el = new THREE.Group(); el.position.y = -0.285; sh.add(el);
    mk(i ? parts.farm : parts.farmPlain || parts.farm.clone(), el, false);
    arms.push(sh); elbows.push(el);
  });
  const s = opt.scale || 1; const bw = look.bw || 1;
  root.scale.set(s * bw, s, s * bw);
  return { root, pelvis, upper, legs, knees, arms, elbows, meshes, s, x: 0, z: 0, heading: 0, mdir: 0, spd: 0, cyc: rnd() * 6.28, gA: 0, seed: rnd() * 10, rd: 0, hold: 0, celebW: 0 };
}

function angleLerp(a, b, k) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}

function create3DView(mount, st, match) {
  const W0 = mount.clientWidth || 800; const H0 = mount.clientHeight || 450;
  const lowQ = W0 < 700 || /Mobi|Android|iPhone|iPad/i.test((typeof navigator !== 'undefined' && navigator.userAgent) || '');
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowQ ? 1.5 : 2));
  renderer.setSize(W0, H0, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x0b1324, 1);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.setAttribute('aria-label', '3D přenos zápasu');
  mount.appendChild(renderer.domElement);
  const FOG = 0x0b1324;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(FOG);
  scene.fog = new THREE.FogExp2(FOG, 0.0036);
  const camera = new THREE.PerspectiveCamera(28, W0 / H0, 0.3, 1600);
  camera.position.set(0, 18, 52);
  const textures = [];
  const keepTex = (t) => { textures.push(t); return t; };
  const aniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1;

  // světla: hlavní reflektory z rohových stožárů s měkkými stíny
  scene.add(new THREE.HemisphereLight(0xc9d6ff, 0x1d3a1f, 0.42));
  scene.add(new THREE.AmbientLight(0xffffff, 0.05));
  const mkKey = (x, y, z, inten, shadow) => {
    const L = new THREE.DirectionalLight(0xfff6e6, inten);
    L.position.set(x, y, z);
    if (shadow) {
      L.castShadow = true;
      const ms = lowQ ? 1024 : 2048;
      L.shadow.mapSize.set(ms, ms);
      L.shadow.camera.left = -78; L.shadow.camera.right = 78; L.shadow.camera.top = 62; L.shadow.camera.bottom = -62;
      L.shadow.camera.near = 20; L.shadow.camera.far = 260;
      L.shadow.bias = -0.0005;
      L.shadow.normalBias = 0.02;
      L.shadow.camera.updateProjectionMatrix();
    }
    scene.add(L); scene.add(L.target);
    return L;
  };
  mkKey(-62, 82, 58, 0.55, true);
  mkKey(62, 72, -58, 0.3, !lowQ);
  mkKey(62, 70, 58, 0.22, false);
  mkKey(-62, 70, -58, 0.14, false);

  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.MeshBasicMaterial({ map: keepTex(skyTexture()), side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -4;
  scene.add(sky);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshLambertMaterial({ color: 0x0a120e }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.04; ground.renderOrder = -3;
  scene.add(ground);
  const ptex = keepTex(pitchTexture()); ptex.anisotropy = aniso;
  const rtex = keepTex(pitchRoughTexture());
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(121, 83, 1, 1), new THREE.MeshStandardMaterial({ map: ptex, roughnessMap: rtex, roughness: 1, metalness: 0 }));
  pitch.rotation.x = -Math.PI / 2;
  pitch.receiveShadow = true;
  pitch.renderOrder = -2;
  scene.add(pitch);
  const gtex = keepTex(grassDetailTexture());
  gtex.wrapS = THREE.RepeatWrapping; gtex.wrapT = THREE.RepeatWrapping; gtex.repeat.set(121 / 2.2, 83 / 2.2); gtex.anisotropy = aniso;
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(121, 83, 1, 1), new THREE.MeshLambertMaterial({ map: gtex, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  grass.rotation.x = -Math.PI / 2; grass.position.y = 0.004; grass.receiveShadow = true; grass.renderOrder = -1;
  scene.add(grass);

  const netTex = keepTex(netTexture()); netTex.wrapS = THREE.RepeatWrapping; netTex.wrapT = THREE.RepeatWrapping;
  const goals = [buildGoal3D(-1, netTex), buildGoal3D(1, netTex)];
  goals.forEach((gl) => scene.add(gl.group));

  const fTex = keepTex(flagTexture());
  const flagGeo = new THREE.PlaneGeometry(0.42, 0.32); flagGeo.translate(0.21, 0, 0);
  const flagMat = new THREE.MeshLambertMaterial({ map: fTex, side: THREE.DoubleSide });
  const poleMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const flags = [];
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz], i) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.5, 8), poleMat);
    pole.position.set(sx * 52.5, 0.75, sz * 34); pole.castShadow = true; scene.add(pole);
    const fl = new THREE.Mesh(flagGeo, flagMat);
    fl.position.set(sx * 52.5, 1.33, sz * 34); fl.castShadow = true; scene.add(fl);
    flags.push({ m: fl, base: sx > 0 ? Math.PI : 0, ph: i * 1.7 });
  });

  const hc = CLUB_BY_ID[match.homeId]; const ac = CLUB_BY_ID[match.awayId];
  const kitsAll = st.kits;
  const homePal = [kitsAll.home[0], kitsAll.home[0], kitsAll.home[0], kitsAll.home[1], '#e2e8f0', '#64748b', '#334155', '#1e293b', '#94a3b8'];
  const awayPal = [kitsAll.away[0], kitsAll.away[0], kitsAll.away[1], '#1e293b', '#334155'];
  const baseStr = (CLUB_BY_ID[match.homeId] && CLUB_BY_ID[match.homeId].base) || 60;
  const fill = clamp(0.55 + (baseStr - 50) * 0.016, 0.55, 0.97);
  const seatHex = mixHex(kitsAll.home[0], '#0f172a', 0.45);
  const crowdTexH = keepTex(crowdTexture(homePal, seatHex, fill)); crowdTexH.wrapS = THREE.RepeatWrapping;
  const crowdTexA = keepTex(crowdTexture(awayPal, mixHex(kitsAll.away[0], '#0f172a', 0.5), Math.min(0.95, fill + 0.1))); crowdTexA.wrapS = THREE.RepeatWrapping;
  const vipTex = keepTex(vipTexture()); vipTex.wrapS = THREE.RepeatWrapping;
  const boardTex = keepTex(boardTexture([hc.name.toUpperCase(), 'FOTBALOVÝ MANAŽER', ac.name.toUpperCase(), 'FAIR PLAY'], hc.color === '#f8fafc' ? '#38bdf8' : hc.color));
  boardTex.wrapS = THREE.RepeatWrapping;
  const ribbonTex = boardTex.clone(); ribbonTex.needsUpdate = true; ribbonTex.wrapS = THREE.RepeatWrapping; textures.push(ribbonTex);
  const SM = {
    concrete: new THREE.MeshLambertMaterial({ color: 0x3a4252 }),
    stairs: new THREE.MeshLambertMaterial({ color: 0x5d6678 }),
    rail: new THREE.MeshLambertMaterial({ color: 0x9aa6b8 }),
    roof: new THREE.MeshLambertMaterial({ color: 0x151c2a }),
    steel: new THREE.MeshLambertMaterial({ color: 0x2b3446 }),
    lightStrip: new THREE.MeshBasicMaterial({ color: 0xfff7dc }),
    crowdHome: new THREE.MeshBasicMaterial({ map: crowdTexH, alphaTest: 0.45, color: 0xd9d9d9 }),
    crowdAway: new THREE.MeshBasicMaterial({ map: crowdTexA, alphaTest: 0.45, color: 0xd9d9d9 }),
    vip: new THREE.MeshBasicMaterial({ map: vipTex }),
    ribbon: new THREE.MeshBasicMaterial({ map: ribbonTex }),
  };
  const crowd = [];
  [
    { L: 124, edge: 44, front: 1.3, tiers: [{ rows: 18, tread: 0.8, riser: 0.38 }, { gapU: 1.2, gapY: 3.4, rows: 14, tread: 0.85, riser: 0.56 }], back: 3, roof: { front: 7, rise: 1.6 }, rot: 0 },
    { L: 124, edge: 44, front: 1.3, tiers: [{ rows: 15, tread: 0.8, riser: 0.38 }], back: 2.5, roof: { front: 3, rise: 1.0 }, rot: Math.PI },
    { L: 88, edge: 61, front: 1.3, tiers: [{ rows: 24, tread: 0.8, riser: 0.43 }], back: 3, roof: { front: 5, rise: 1.4 }, rot: Math.PI / 2 },
    { L: 88, edge: 61, front: 1.3, tiers: [{ rows: 24, tread: 0.8, riser: 0.43 }], back: 3, roof: { front: 5, rise: 1.4 }, rot: -Math.PI / 2, away: [-44, -14] },
  ].forEach((spec) => {
    const S = standBuild(spec, SM);
    scene.add(S.group);
    S.crowd.forEach((c) => crowd.push({ ...c, ph: rnd() * 6 }));
  });
  // LED mantinely (přední strana svítí, zadní je tmavá)
  const boardBack = new THREE.MeshLambertMaterial({ color: 0x0b1220 });
  const boards = [ribbonTex];
  [[0, -38.5, 0, 112], [-37.5, 38.5, Math.PI, 37], [37.5, 38.5, Math.PI, 37], [-57.5, 0, Math.PI / 2, 66], [57.5, 0, -Math.PI / 2, 66]].forEach(([x, z, ry, len]) => {
    const t = boardTex.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(len / 30, 1); textures.push(t); boards.push(t);
    const face = new THREE.MeshBasicMaterial({ map: t });
    const bd = new THREE.Mesh(new THREE.BoxGeometry(len, 0.9, 0.12), [boardBack, boardBack, boardBack, boardBack, face, boardBack]);
    bd.position.set(x, 0.45, z); bd.rotation.y = ry; scene.add(bd);
  });
  // stožáry osvětlení v rozích
  const glow = keepTex(glowTexture());
  const lampTex = keepTex(lampTexture());
  const mastMat = new THREE.MeshLambertMaterial({ color: 0x4b5568 });
  const lampMat = new THREE.MeshBasicMaterial({ map: lampTex });
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 52, 10), mastMat);
    mast.position.set(sx * 72, 26, sz * 60); scene.add(mast);
    const head = new THREE.Group();
    head.position.set(sx * 72, 53, sz * 60);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(11, 5.5, 0.7), new THREE.MeshLambertMaterial({ color: 0x1b2230 }));
    head.add(panel);
    const lamps = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 5), lampMat);
    lamps.position.z = 0.37; head.add(lamps);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xfff7d6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.scale.set(36, 36, 1); sp.position.z = 1.6; head.add(sp);
    head.lookAt(0, 0, 0);
    scene.add(head);
  });
  // velkoplošná obrazovka v rohu
  const scrCanvas = document.createElement('canvas'); scrCanvas.width = 512; scrCanvas.height = 160;
  const scrCtx = scrCanvas.getContext('2d');
  const scrTex = keepTex(new THREE.CanvasTexture(scrCanvas));
  const screen = new THREE.Group();
  screen.position.set(66, 17, -50);
  const frameM = new THREE.Mesh(new THREE.BoxGeometry(13.4, 4.6, 0.6), new THREE.MeshLambertMaterial({ color: 0x111827 }));
  screen.add(frameM);
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 4.0), new THREE.MeshBasicMaterial({ map: scrTex }));
  disp.position.z = 0.31; screen.add(disp);
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.8, 15, 0.8), mastMat); leg.position.set(0, -9.8, -0.6); screen.add(leg);
  screen.lookAt(0, 9, 0);
  scene.add(screen);
  let scrKey = '';

  // materiály a postavy
  const figMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const numGeo = new THREE.PlaneGeometry(0.24, 0.24);
  const kitFor = (side, gk) => {
    const [c1, c2] = kitsAll[side];
    if (gk) { const g = kitsAll.gk[side]; return { shirt: g, shorts: '#111827', socks: g, trim: '#0f172a', longSleeves: true, gloves: '#e2e8f0' }; }
    return { shirt: c1, shorts: colorDist(c1, c2) < 60 ? '#0f172a' : c2, socks: c1, trim: c2 };
  };
  const numMats = {};
  const numMat = (side, gk, num) => {
    const key2 = `${side}${gk ? 'G' : ''}${num}`;
    if (!numMats[key2]) { const t = keepTex(numberTexture(num, gk ? kitsAll.gk[side] : kitsAll[side][0])); numMats[key2] = new THREE.MeshLambertMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }); }
    return numMats[key2];
  };
  const figs = {};
  const makeFor = (p) => {
    const gk = p.slot === 'BR';
    const look = lookOf(p);
    const kit = { ...kitFor(p.side, gk), boot: look.boot };
    const F = makeFigure(figMat, look, kit, numMat(p.side, gk, p.num), { numGeo, scale: clamp((p.h || 182) / 180, 0.92, 1.12) });
    scene.add(F.root);
    F.gk = gk;
    F.x = wX(p.x); F.z = wZ(p.y); F.heading = p.side === 'home' ? Math.PI / 2 : -Math.PI / 2; F.mdir = F.heading;
    return F;
  };
  // rozhodčí a asistenti
  const refHex = ['#111827', '#facc15', '#22d3ee', '#f472b6', '#84cc16'].map((c) => ({ c, d: Math.min(...[kitsAll.home[0], kitsAll.away[0], kitsAll.gk.home, kitsAll.gk.away].map((k) => colorDist(c, k))) })).sort((a, b) => b.d - a.d)[0].c;
  const refKit = { shirt: refHex, shorts: '#111827', socks: '#111827', trim: refHex === '#111827' ? '#facc15' : '#111827', boot: '#0b0f17' };
  const officials = [
    { F: makeFigure(figMat, lookOf({ sd: 911, nat: 'ITA' }), refKit, null, {}), kind: 'ref' },
    { F: makeFigure(figMat, lookOf({ sd: 377, nat: 'GER' }), refKit, null, { flag: true }), kind: 'ar', z: -34.9, lo: 1, hi: 50 },
    { F: makeFigure(figMat, lookOf({ sd: 563, nat: 'ESP' }), refKit, null, { flag: true }), kind: 'ar', z: 34.9, lo: -50, hi: -1 },
  ];
  officials.forEach((o, i) => { scene.add(o.F.root); o.F.x = o.kind === 'ar' ? (o.lo + o.hi) / 2 : 0; o.F.z = o.kind === 'ar' ? o.z : 8; if (i === 0) o.F.z = 8; });
  // lavičky s náhradníky a trenéři v technických zónách
  const coaches = [];
  ['home', 'away'].forEach((side) => {
    const x0 = side === 'home' ? -11.5 : 11.5;
    const T = match.teams[side];
    const [c1] = kitsAll[side];
    const jacket = mixHex(c1, '#0b1220', 0.45);
    const subs = (T.bench || []).slice(0, 7).map((e) => ({ look: lookOf({ ...e, nat: e.nat }), kit: { shirt: jacket, shorts: kitFor(side, false).shorts, socks: c1, trim: c1, longSleeves: true, boot: '#0b0f17' }, scale: clamp((e.h || 182) / 180, 0.92, 1.12) }));
    subs.push({ look: lookOf({ sd: side === 'home' ? 4242 : 5151, nat: 'CZE' }), kit: { shirt: '#1f2937', shorts: '#111827', socks: '#111827', legs: '#111827', trim: '#e5e7eb', longSleeves: true, boot: '#0b0f17' } });
    scene.add(buildDugout(figMat, c1, subs, x0));
    const coachLook = lookOf({ sd: side === 'home' ? 1717 : 2828, nat: (CLUB_BY_ID[match[`${side}Id`]] || {}).country || 'CZE' });
    const cF = makeFigure(figMat, { ...coachLook, beard: coachLook.beard }, { shirt: '#111827', shorts: '#0f172a', socks: '#0f172a', legs: '#0f172a', trim: '#e5e7eb', longSleeves: true, boot: '#0b0f17' }, null, { scale: 1 });
    cF.x = x0; cF.z = 36.3; cF.heading = Math.PI;
    scene.add(cF.root);
    coaches.push({ F: cF, side, x0, gest: null, gUntil: 0 });
  });
  // míč a jeho stín
  const ballTex = keepTex(ballTexture());
  ballTex.anisotropy = aniso;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 32, 20), new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.42, metalness: 0 }));
  ball.castShadow = true;
  scene.add(ball);
  const bshadow = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  bshadow.rotation.x = -Math.PI / 2; bshadow.position.y = 0.012;
  scene.add(bshadow);
  const bpos = new THREE.Vector3(0, BALL_R, 0); const bprev = new THREE.Vector3(0, BALL_R, 0);
  const spinAxis = new THREE.Vector3(1, 0, 0);
  let bvx = 0; let bvz = 0;

  const smooth = (cur, target, velKey, T, dt, store) => {
    const w = 2 / Math.max(0.05, T); const x = w * dt; const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const ch = cur - target; const tmpv = ((store[velKey] || 0) + w * ch) * dt;
    store[velKey] = ((store[velKey] || 0) - w * tmpv) * e;
    return target + (ch + tmpv) * e;
  };
  const rig = { mode: null, px: 0, py: 18, pz: 52, lx: 0, ly: 0.5, lz: 0, fov: 28, v: {}, boost: 0, goalSide: 0, init: false };
  const tmp = new THREE.Vector3();

  const frame = (now, dt, m, mode) => {
    const b = st.ball;
    const BX = wX(b.x); const BZ = wZ(b.y);
    const alive = new Set();
    const focus = st.focus && now < st.focus.until ? st.focus : null;
    const celebOn = st.celeb && now < st.celeb.until;
    const defending = st.attack ? other(st.attack) : null;
    Object.values(st.players).forEach((p) => {
      alive.add(p.id);
      if (!figs[p.id]) figs[p.id] = makeFor(p);
      const F = figs[p.id];
      const X = wX(p.x); const Z = wZ(p.y);
      const o = { bx: bpos.x, bz: bpos.z };
      const isOwner = b.owner === p.id;
      const atkDir = p.side === 'home' ? Math.PI / 2 : -Math.PI / 2;
      if (p.slot === 'BR') {
        o.faceBall = !isOwner;
        if (isOwner) o.face = atkDir;
        o.ready = defending === p.side && Math.abs(BX - (p.side === 'home' ? -52.5 : 52.5)) < 32 && !isOwner;
        o.hold = isOwner;
      } else if (isOwner) { if (F.spd > 1.2) o.faceMove = true; else o.face = atkDir; }
      const k = st.kicks && st.kicks[p.id];
      if (k && now <= k.end) {
        o.kick = k;
        const tgt = b.target && st.players[b.target] ? st.players[b.target] : null;
        o.face = tgt ? Math.atan2(wX(tgt.x) - X, wZ(tgt.y) - Z) : Math.atan2(wX(b.tx) - X, wZ(b.ty) - Z);
      }
      if (st.jump && st.jump.id === p.id && now >= st.jump.t0 && now <= st.jump.t0 + st.jump.dur) o.jump = st.jump;
      if (st.dive && st.dive.id === p.id && now >= st.dive.t0) {
        if (F.diveKey !== st.dive.t0) {
          F.diveKey = st.dive.t0;
          const lx = -(wZ(st.dive.ty) - Z) * Math.sin(F.heading);
          F.diveSg = lx >= 0 ? 1 : -1;
          F.diveH = F.heading;
        }
        o.dive = { t0: st.dive.t0, dur: st.dive.dur, sg: F.diveSg, high: st.dive.tz > 1.2 };
        o.face = F.diveH;
      }
      if (celebOn && p.side === st.celeb.side) o.celeb = p.id === st.celeb.id ? 'scorer' : 'mate';
      animateFigure(F, X, Z, dt, now, o);
    });
    Object.keys(figs).forEach((id) => {
      if (!alive.has(id)) { scene.remove(figs[id].root); figs[id].meshes.forEach((mm) => mm.geometry.dispose()); delete figs[id]; }
    });
    // rozhodčí sleduje akci, asistenti běhají bokem po postranní čáře
    officials.forEach((O) => {
      const F = O.F;
      if (O.kind === 'ref') {
        const tx = clamp(BX - 8, -46, 46); const tz = clamp(BZ + (BZ > 0 ? -10 : 10), -28, 28);
        animateFigure(F, F.x + (tx - F.x) * Math.min(1, dt * 1.5), F.z + (tz - F.z) * Math.min(1, dt * 1.5), dt, now, { bx: bpos.x, bz: bpos.z });
      } else {
        const tx = clamp(BX, O.lo, O.hi);
        animateFigure(F, F.x + (tx - F.x) * Math.min(1, dt * 1.8), O.z, dt, now, { face: O.z > 0 ? Math.PI : 0, gesture: st.overlay && now < st.overlay.until && st.overlay.text === 'OFSAJD' ? 'flag' : null });
      }
    });
    coaches.forEach((C) => {
      const F = C.F;
      const tx = clamp(C.x0 + BX * 0.06, C.x0 - 3.6, C.x0 + 3.6);
      let gest = null;
      if (celebOn) gest = st.celeb.side === C.side ? 'cheer' : 'head';
      else if (focus && !focus.celeb && focus.side === C.side) gest = 'point';
      else if (now < C.gUntil) gest = C.gest;
      else if (rnd() < dt * 0.08) { C.gest = 'point'; C.gUntil = now + 1400; }
      animateFigure(F, F.x + (tx - F.x) * Math.min(1, dt * 0.5), 36.3, dt, now, { bx: bpos.x, bz: bpos.z, faceBall: true, gesture: gest });
    });
    // míč: u nohy hráče (driblink), v rukou brankáře, jinak dle režiséra
    const ownerF = b.owner && st.players[b.owner] && figs[b.owner];
    let tx; let ty; let tz; let kk;
    if (ownerF) {
      const F = figs[b.owner]; const h = F.heading;
      if (F.gk) { tx = F.x + Math.sin(h) * 0.34 * F.s; tz = F.z + Math.cos(h) * 0.34 * F.s; ty = 1.06 * F.s; }
      else { const off = (0.5 + 0.22 * Math.abs(Math.sin(F.cyc * 0.5))) * F.s; tx = F.x + Math.sin(h) * off; tz = F.z + Math.cos(h) * off; ty = BALL_R; }
      kk = 1 - Math.exp(-dt * 16);
    } else { tx = BX; tz = BZ; ty = (b.z || 0) + BALL_R; kk = 1 - Math.exp(-dt * 30); }
    bprev.copy(bpos);
    tmp.set(tx, ty, tz);
    bpos.lerp(tmp, dt > 0 ? kk : 1);
    ball.position.copy(bpos);
    if (dt > 0) {
      bvx += ((bpos.x - bprev.x) / dt - bvx) * Math.min(1, dt * 10); bvz += ((bpos.z - bprev.z) / dt - bvz) * Math.min(1, dt * 10);
      const sp = Math.hypot(bvx, bvz);
      if (sp > 0.05) {
        spinAxis.set(bvz / sp, 0, -bvx / sp);
        ball.rotateOnWorldAxis(spinAxis, Math.min(sp / BALL_R, 32) * dt);
      }
    }
    const hgt = Math.max(0, bpos.y - BALL_R);
    bshadow.position.set(bpos.x, 0.012, bpos.z);
    const sc = 1 + hgt * 0.35; bshadow.scale.set(sc, sc, sc);
    bshadow.material.opacity = 0.5 / (1 + hgt * 0.8);
    // síť se vyboulí po gólu
    goals.forEach((gl, i) => {
      const on = st.netShake && st.netShake.side === i && now < st.netShake.until;
      if (!on && !gl.bulged) return;
      const arr = gl.back.geometry.attributes.position.array;
      if (!on) { arr.set(gl.base); gl.bulged = false; } else {
        const left = (st.netShake.until - now) / 1100;
        const amp = 0.45 * left * (0.75 + 0.25 * Math.sin(now / 45));
        const zb = gl.sign > 0 ? bpos.z : -bpos.z; const yb = clamp(bpos.y, 0.3, gl.Hb - 0.3);
        for (let k2 = 0; k2 < arr.length; k2 += 3) {
          const zz = gl.base[k2 + 2]; const yy = gl.base[k2 + 1];
          const edge = Math.sin(Math.PI * clamp((zz + gl.W / 2) / gl.W, 0, 1)) * Math.sin(Math.PI * clamp(yy / gl.Hb, 0, 1));
          arr[k2] = gl.base[k2] + amp * edge * Math.exp(-((zz - zb) ** 2) / 4 - ((yy - yb) ** 2) / 1.6);
        }
        gl.bulged = true;
      }
      gl.back.geometry.attributes.position.needsUpdate = true;
    });
    flags.forEach((f) => { f.m.rotation.y = f.base + Math.sin(now * 0.0042 + f.ph) * 0.38; });
    boards.forEach((t, i) => { t.offset.x = ((now * 0.000035) * (i % 2 ? 1 : 1.3)) % 1; });
    crowd.forEach((c) => {
      const jump = celebOn && st.celeb.side === c.side;
      const target = jump ? Math.abs(Math.sin(now * 0.011 + c.ph)) * 0.14 : 0;
      c.mesh.position.y += (target - c.mesh.position.y) * Math.min(1, dt * 10);
    });
    if (m && m.teams) {
      const crH = crestImage(CLUB_BY_ID[m.teams.home.clubId]);
      const crA = crestImage(CLUB_BY_ID[m.teams.away.clubId]);
      const crOk = !!(crH && crH.ok && crA && crA.ok);
      const key = `${m.score.home}:${m.score.away}:${m.minute}:${crOk ? 1 : 0}`;
      if (key !== scrKey) { scrKey = key; drawScreen(scrCtx, 512, 160, m, kitsAll, crOk ? { home: crH.img, away: crA.img } : null); scrTex.needsUpdate = true; }
    }
    // kamera: plynulé sledování akce, při šancích přiblížení k vápnu
    if (mode !== rig.mode) { rig.mode = mode; rig.boost = 0.8; }
    rig.boost = Math.max(0, rig.boost - dt);
    const aspect = camera.aspect || 1.6;
    const narrow = aspect < 1.25 ? 1.3 : 1;
    let px; let py; let pz; let lx; let ly; let lz; let fov;
    let T = 0.75; let TL = 0.45;
    const chance = focus && !focus.celeb;
    const look = { x: bpos.x + bvx * 0.3, z: bpos.z };
    if (mode === 'tactical') {
      px = bpos.x * 0.3; py = 78; pz = 42; lx = bpos.x * 0.3; ly = 0; lz = 3; fov = 44;
    } else if (mode === 'goal') {
      const side = st.attack ? (st.attack === 'home' ? 1 : -1) : bpos.x >= 0 ? 1 : -1;
      const cut = side !== rig.goalSide;
      rig.goalSide = side;
      px = side * 67; py = 7.5; pz = bpos.z * 0.2; lx = bpos.x * 0.65 + side * 10; ly = 0.8; lz = bpos.z * 0.55; fov = 44;
      if (cut && rig.init) { rig.px = px; rig.py = py; rig.pz = pz; rig.lx = lx; rig.ly = ly; rig.lz = lz; rig.v = {}; }
    } else {
      lx = look.x; ly = 0.6; lz = look.z * 0.6 - 1.5;
      px = clamp(look.x * 0.6, -28, 28); py = 16; pz = 47; fov = 26;
      if (chance) {
        const gx = (focus.side === 'home' ? 1 : -1) * 52.5;
        lx = mixN(look.x, gx * 0.86, 0.32); lz = look.z * 0.45; ly = 0.9;
        px = clamp(lx * 0.75, -36, 36); py = 12.5; pz = 40.5; fov = 19; T = 0.6; TL = 0.38;
      }
      if (celebOn && figs[st.celeb.id]) {
        const S2 = figs[st.celeb.id];
        lx = S2.x; lz = S2.z; ly = 1.2; px = clamp(S2.x * 0.8, -38, 38); py = 11; pz = clamp(S2.z + 30, 20, 60); fov = 17; T = 0.9; TL = 0.5;
      }
    }
    fov *= narrow;
    const dbgCam = typeof window !== 'undefined' && typeof window.__fmCam === 'function' ? window.__fmCam({ figs, st, ball: bpos }) : null;
    if (dbgCam) { [px, py, pz] = dbgCam.p; [lx, ly, lz] = dbgCam.l; fov = dbgCam.fov || fov; rig.init = false; }
    if (!rig.init || dt === 0) { Object.assign(rig, { px, py, pz, lx, ly, lz, fov, init: true }); } else {
      const bt = rig.boost > 0 ? 0.35 : 1;
      rig.px = smooth(rig.px, px, 'px', T * bt, dt, rig.v); rig.py = smooth(rig.py, py, 'py', T * bt, dt, rig.v); rig.pz = smooth(rig.pz, pz, 'pz', T * bt, dt, rig.v);
      rig.lx = smooth(rig.lx, lx, 'lx', TL * bt, dt, rig.v); rig.ly = smooth(rig.ly, ly, 'ly', TL * bt, dt, rig.v); rig.lz = smooth(rig.lz, lz, 'lz', TL * bt, dt, rig.v);
      rig.fov = smooth(rig.fov, fov, 'fov', 0.8 * bt, dt, rig.v);
    }
    camera.position.set(rig.px, rig.py, rig.pz);
    tmp.set(rig.lx, rig.ly, rig.lz);
    camera.lookAt(tmp);
    if (Math.abs(camera.fov - rig.fov) > 0.01) { camera.fov = rig.fov; camera.updateProjectionMatrix(); }
    renderer.render(scene, camera);
  };

  const project = (x, y, z, w, h) => {
    tmp.set(x, y, z).project(camera);
    if (tmp.z > 1 || tmp.z < -1) return null;
    return { left: (tmp.x * 0.5 + 0.5) * w, top: (-tmp.y * 0.5 + 0.5) * h };
  };
  const anchor = (id) => {
    const F = figs[id];
    if (!F) return null;
    return { x: F.root.position.x, y: F.root.position.y + 2.02 * F.s, z: F.root.position.z };
  };

  const resize = () => {
    const w = mount.clientWidth || W0; const h = mount.clientHeight || H0;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  const dispose = () => {
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((mt) => mt.dispose());
    });
    textures.forEach((t) => t.dispose());
    renderer.dispose();
    if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
  };

  return { frame, project, anchor, resize, dispose };
}

class Pitch3DBoundary extends React.Component {
  constructor(props) { super(props); this.state = { err: null }; }

  static getDerivedStateFromError(err) { return { err }; }

  componentDidCatch(err) { if (this.props.onError) this.props.onError(err); }

  render() { return this.state.err ? null : this.props.children; }
}

function setPlayerLabel(el, st, view, id, w, h, chance) {
  if (!el) return;
  const p = id && st.players[id];
  const a = p ? view.anchor(id) : null;
  const pos = a ? view.project(a.x, a.y, a.z, w, h) : null;
  if (!pos || pos.left < -40 || pos.left > w + 40 || pos.top < 0 || pos.top > h + 30) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
  if (el.dataset.pid !== id) {
    el.dataset.pid = id;
    const bg = p.slot === 'BR' ? st.kits.gk[p.side] : st.kits[p.side][0];
    const lum = hexRgb(bg).reduce((s, v, i) => s + v * [0.299, 0.587, 0.114][i], 0);
    const num = el.querySelector('[data-num]'); const nm = el.querySelector('[data-name]');
    num.textContent = String(p.num); num.style.background = bg; num.style.color = lum > 150 ? '#0f172a' : '#f8fafc';
    nm.textContent = surname(p.name);
  }
  const ring = chance ? '0 0 0 2px #fbbf24, 0 6px 16px rgba(0,0,0,0.45)' : '0 4px 12px rgba(0,0,0,0.45)';
  const pill = el.firstChild;
  if (pill.style.boxShadow !== ring) pill.style.boxShadow = ring;
  el.style.display = 'block';
  el.style.transform = `translate(${Math.round(pos.left)}px, ${Math.round(pos.top)}px) translate(-50%, -100%)`;
}
function PlayerTag({ tagRef }) {
  return (
    <div ref={tagRef} className="absolute left-0 top-0 pb-1.5" style={{ display: 'none' }}>
      <div className="flex items-stretch overflow-hidden rounded-md text-[11px] font-bold leading-none text-white sm:text-xs" style={{ background: 'rgba(9,13,24,0.88)' }}>
        <span data-num="" className="grid min-w-[22px] place-items-center px-1.5 py-1 tabular-nums" />
        <span data-name="" className="whitespace-nowrap px-2 py-1 tracking-wide" />
      </div>
      <span className="absolute bottom-0 left-1/2 -translate-x-1/2 border-x-[5px] border-t-[6px] border-x-transparent" style={{ borderTopColor: 'rgba(9,13,24,0.88)' }} />
    </div>
  );
}
function MatchPitch3D({ match, running, speed, vmode, onPhaseDone, cam, onError, onHud, frozen, slow }) {
  const mountRef = useRef(null);
  const labelRef = useRef(null);
  const label2Ref = useRef(null);
  const overlayRef = useRef(null);
  const overlayTxtRef = useRef(null);
  const overlaySubRef = useRef(null);
  const cardRef = useRef(null);
  const matchRef = useRef(match);
  const ctlRef = useRef(null);
  const camRef = useRef(cam);
  const errRef = useRef(onError);
  matchRef.current = match;
  ctlRef.current = { running, speed, vmode, done: onPhaseDone, onHud, frozen, slow };
  camRef.current = cam;
  errRef.current = onError;

  useEffect(() => {
    let raf = 0; let view = null; let ro = null; let stopped = false;
    const fail = (e) => {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(raf);
      try { if (errRef.current) errRef.current(e); } catch (x) { /* nic */ }
    };
    try {
      const mount = mountRef.current;
      const st = createDirector(match);
      view = create3DView(mount, st, match);
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => { if (view) view.resize(); }); ro.observe(mount); }
      let lastOverlay = null;
      const clk = { v: null, last: 0 };
      const loop = (rnow) => {
        if (stopped) return;
        const now = vclock(clk, rnow, ctlRef.current);
        try {
          const dt = directorTick(st, now, matchRef.current, ctlRef.current);
          view.frame(now, dt, matchRef.current, camRef.current);
          hudPing(st, ctlRef.current);
          const w = mount.clientWidth; const h = mount.clientHeight;
          const b = st.ball;
          const focus = st.focus && now < st.focus.until ? st.focus : null;
          const chance = !!(focus && !focus.celeb);
          const mainId = b.owner && st.players[b.owner] ? b.owner : focus && st.players[focus.id] ? focus.id : null;
          setPlayerLabel(labelRef.current, st, view, mainId, w, h, chance && focus && mainId === focus.id);
          const gkId = b.shot && b.keeper && st.players[b.keeper] ? b.keeper : st.dive && st.players[st.dive.id] && now < st.dive.t0 + st.dive.dur + 600 ? st.dive.id : null;
          setPlayerLabel(label2Ref.current, st, view, chance && gkId !== mainId ? gkId : null, w, h, false);
          const cd = cardRef.current;
          if (cd) {
            const card = st.cards[0];
            const a = card && st.players[card.id] ? view.anchor(card.id) : null;
            const pos = a ? view.project(a.x, a.y + 0.7, a.z, w, h) : null;
            if (pos) { cd.style.display = 'block'; cd.style.background = card.color; cd.style.transform = `translate(${Math.round(pos.left)}px, ${Math.round(pos.top)}px) translate(-50%, -100%)`; } else cd.style.display = 'none';
          }
          const ov = overlayRef.current;
          if (ov) {
            const o = st.overlay && now < st.overlay.until ? st.overlay : null;
            if (o !== lastOverlay) {
              lastOverlay = o;
              ov.style.display = o ? 'flex' : 'none';
              if (o) { overlayTxtRef.current.textContent = o.text; overlayTxtRef.current.style.color = o.tone; overlaySubRef.current.textContent = o.sub || ''; }
            }
            if (o) ov.style.opacity = String(clamp((o.until - now) / 300, 0, 1));
          }
        } catch (e) {
          fail(e);
          return;
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } catch (e) {
      fail(e);
    }
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      if (view) { try { view.dispose(); } catch (e) { /* nic */ } }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match.homeId, match.awayId, match.fixtureId]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      <div ref={mountRef} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-0">

        <PlayerTag tagRef={label2Ref} />
        <PlayerTag tagRef={labelRef} />
        <div ref={cardRef} className="absolute left-0 top-0 rounded-sm border border-slate-900" style={{ display: 'none', width: 12, height: 17 }} />
        <div ref={overlayRef} className="absolute inset-0 flex-col items-center justify-center" style={{ display: 'none' }}>
          <div className="rounded-2xl bg-slate-950/75 px-8 py-4 text-center backdrop-blur">
            <div ref={overlayTxtRef} className="fm-display text-4xl font-bold sm:text-6xl" />
            <div ref={overlaySubRef} className="mt-1 text-sm font-semibold text-slate-200 sm:text-lg" />
          </div>
        </div>

      </div>
    </div>
  );
}

/* ==========================================================================
   ZÁPASOVÉ ROZHRANÍ (HUD) VE STYLU FM26
   ========================================================================== */
const SIM_MODES = [
  { id: 'key', label: 'Klíčové momenty', short: 'Klíčové', hint: 'Nezáživné pasáže ve středu pole se přetáčí, šance a góly se zpomalí na 1×.' },
  { id: 'ext', label: 'Rozšířené', short: 'Rozšířené', hint: 'Víc rozehrávky – běžné minuty dvojnásobnou rychlostí, šance zvolenou rychlostí.' },
  { id: 'full', label: 'Celý zápas', short: 'Celý', hint: 'Přehrává se každá minuta zápasu zvolenou rychlostí.' },
];
const VIEW_OPTS = [
  { id: 'tv', label: 'TV přenos', short: 'TV', icon: Video },
  { id: 'tactical', label: 'Taktičtější', short: 'Takt.', icon: Layers },
  { id: 'goal', label: 'Za brankou', short: 'Brána', icon: Goal },
  { id: '2d', label: '2D klasika', short: '2D', icon: MonitorPlay },
];
const SHOUT_ICONS = { povzbudit: Megaphone, zatlacit: Rocket, zklidnit: Wind };
const fitHex = (v) => { const r = Math.round(v); return r > 75 ? '#22c55e' : r >= 60 ? '#f59e0b' : '#ef4444'; };
const ratingTone = (r) => (r >= 8 ? 'bg-sky-400 text-slate-950' : r >= 7 ? 'bg-emerald-400 text-slate-950' : r >= 6.3 ? 'bg-slate-200 text-slate-950' : r >= 5.8 ? 'bg-amber-400 text-slate-950' : 'bg-rose-500 text-white');
const lumOf = (hex) => hexRgb(hex).reduce((s, v, i) => s + v * [0.299, 0.587, 0.114][i], 0);
const HUD_CSS = `
.fm-stage{height:clamp(420px,calc(100vh - 7.6rem),980px);height:clamp(420px,calc(100dvh - 7.6rem),980px)}
@media (min-width:768px){.fm-stage{height:clamp(440px,calc(100vh - 52px - 1.5rem),1100px);height:clamp(440px,calc(100dvh - 52px - 1.5rem),1100px)}}
.fm-glass{background:rgba(7,11,22,.66);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 8px 28px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.1)}
@keyframes fmCapIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.fm-cap{animation:fmCapIn .35s ease-out}
.fm-hud-scroll{scrollbar-width:none}.fm-hud-scroll::-webkit-scrollbar{display:none}
`;

function FitRing({ fit, num, bg }) {
  const c = 2 * Math.PI * 14; const v = clamp(fit, 0, 100);
  return (
    <svg width="36" height="36" viewBox="0 0 34 34" className="shrink-0" aria-hidden="true">
      <circle cx="17" cy="17" r="14" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="3" />
      <circle cx="17" cy="17" r="14" fill="none" stroke={fitHex(v)} strokeWidth="3" strokeLinecap="round" strokeDasharray={`${(c * v) / 100} ${c}`} transform="rotate(-90 17 17)" />
      <circle cx="17" cy="17" r="10.4" fill={bg} />
      <text x="17" y="17.6" textAnchor="middle" dominantBaseline="middle" fontSize="10.5" fontWeight="800" fill={lumOf(bg) > 150 ? '#0f172a' : '#f8fafc'}>{num}</text>
    </svg>
  );
}

function TvScoreBar({ match, shown, settled = true }) {
  const H = match.teams.home; const A = match.teams.away;
  const kits = kitColors(match.homeId, match.awayId);
  const ph = match.stats.home.poss; const pa = match.stats.away.poss; const tot = ph + pa;
  const pH = tot ? Math.round((ph / tot) * 100) : 50;
  const status = settled && match.status === 'finished' ? 'KONEC' : settled && match.status === 'halftime' ? 'POLOČAS' : clockOf(match);
  const ticking = match.status === 'live' || !settled;
  const team = (T, kit, right) => (
    <div className={`flex min-w-0 items-center gap-1.5 px-1.5 py-1 sm:gap-2 sm:px-2 ${right ? 'flex-row-reverse' : ''}`}>
      <ClubBadge club={CLUB_BY_ID[T.clubId]} size="sm" />
      <span className="h-6 w-1.5 shrink-0 rounded-sm" style={{ background: `linear-gradient(${kit[0]} 60%, ${kit[1]} 60%)` }} />
      <span className="fm-display text-base font-bold leading-none text-white sm:text-lg">{T.short}</span>
    </div>
  );
  return (
    <div className="fm-glass pointer-events-auto overflow-hidden rounded-xl">
      <div className="flex items-stretch">
        {team(H, kits.home, false)}
        <div className="fm-display flex items-center whitespace-nowrap bg-white px-2.5 text-xl font-bold tabular-nums leading-none text-slate-950 sm:text-2xl"><span>{shown.home}</span><span className="mx-1 text-slate-400">–</span><span>{shown.away}</span></div>
        {team(A, kits.away, true)}
        <div className={`flex items-center gap-1.5 px-2 text-sm font-bold tabular-nums sm:px-2.5 sm:text-base ${ticking ? 'bg-emerald-500 text-slate-950' : 'bg-slate-700 text-white'}`}>
          {ticking && <span className="fm-live h-1.5 w-1.5 rounded-full bg-slate-950" />}{status}
        </div>
      </div>
      <div className="flex items-center gap-1.5 px-2 pb-1 pt-0.5">
        <span className="w-7 text-[10px] font-bold tabular-nums text-slate-300">{pH}%</span>
        <div className="flex h-1 flex-1 overflow-hidden rounded-full bg-white/10" title={`Držení míče ${pH} % : ${100 - pH} %`}>
          <div style={{ width: `${pH}%`, background: kits.home[0] }} />
          <div style={{ width: `${100 - pH}%`, background: kits.away[0] }} />
        </div>
        <span className="w-7 text-right text-[10px] font-bold tabular-nums text-slate-300">{100 - pH}%</span>
      </div>
    </div>
  );
}

function StatsWidget({ match, open, setOpen }) {
  const s = match.stats; const H = match.teams.home; const A = match.teams.away;
  const tot = s.home.poss + s.away.poss;
  const pH = tot ? Math.round((s.home.poss / tot) * 100) : 50;
  const rows = [
    ['xG', (s.home.xg || 0).toFixed(2), (s.away.xg || 0).toFixed(2), s.home.xg || 0, s.away.xg || 0],
    ['Střely', s.home.shots, s.away.shots, s.home.shots, s.away.shots],
    ['Na branku', s.home.onTarget, s.away.onTarget, s.home.onTarget, s.away.onTarget],
    ['Držení', `${pH}%`, `${100 - pH}%`, pH, 100 - pH],
    ['Rohy', s.home.corners, s.away.corners, s.home.corners, s.away.corners],
  ];
  return (
    <div className="fm-glass pointer-events-auto w-[214px] overflow-hidden rounded-xl text-xs">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-1.5 px-2.5 py-1.5 font-bold text-white hover:bg-white/5">
        <ChartColumn className="h-3.5 w-3.5 text-emerald-300" />Statistiky zápasu
        {open ? <ChevronUp className="ml-auto h-3.5 w-3.5 text-slate-400" /> : <ChevronDown className="ml-auto h-3.5 w-3.5 text-slate-400" />}
      </button>
      {open && (
        <div className="space-y-1.5 border-t border-white/10 px-2.5 pb-2 pt-1.5">
          <div className="flex justify-between text-[10px] font-bold uppercase tracking-wide text-slate-400"><span>{H.short}</span><span>{A.short}</span></div>
          {rows.map(([l, a, b, x, y]) => (
            <div key={l}>
              <div className="flex items-center justify-between tabular-nums"><b className="text-white">{a}</b><span className="text-slate-300">{l}</span><b className="text-white">{b}</b></div>
              <div className="mt-0.5 flex h-1 gap-0.5"><div className="flex flex-1 justify-end overflow-hidden rounded-l-full bg-white/10"><div className="bg-emerald-400" style={{ width: `${x + y > 0 ? (x / (x + y)) * 100 : 0}%` }} /></div><div className="flex-1 overflow-hidden rounded-r-full bg-white/10"><div className="h-full bg-sky-400" style={{ width: `${x + y > 0 ? (y / (x + y)) * 100 : 0}%` }} /></div></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TvCaption({ cap }) {
  if (!cap) return null;
  const st = EVENT_STYLE[cap.kind] || EVENT_STYLE.play;
  const Icon = st.icon;
  const goal = cap.kind === 'goal';
  return (
    <div className="flex justify-center px-2">
      <div key={cap.id} className={`fm-cap fm-glass pointer-events-auto flex max-w-2xl items-start gap-2 rounded-lg px-3 py-1.5 text-xs sm:text-sm ${goal ? 'ring-1 ring-emerald-400/60' : ''}`} role="status" aria-live="polite">
        <span className="fm-display shrink-0 font-bold tabular-nums text-emerald-300">{evClock(cap)}</span>
        {st.card ? <span className={`mt-0.5 inline-block h-3.5 w-2.5 shrink-0 rounded-sm ${st.card}`} /> : Icon ? <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${st.cls}`} /> : null}
        <span className={`line-clamp-2 ${goal ? 'font-bold text-white' : 'text-slate-100'}`}>{cap.text}</span>
      </div>
    </div>
  );
}

/* ==========================================================================
   TAKTICKÉ OKNO BĚHEM ZÁPASU (FM26)
   Všechny úpravy se drží v rozpracovaném návrhu a do zápasu se propíšou až po potvrzení.
   ========================================================================== */
const MENTALITY = [
  { id: 'def', label: 'Opatrná', hint: 'Hlubší blok, méně rizika a nižší únava.' },
  { id: 'bal', label: 'Vyvážená', hint: 'Rovnováha mezi útokem a obranou.' },
  { id: 'att', label: 'Útočná', hint: 'Víc hráčů do útoku – víc šancí na obou stranách.' },
  { id: 'vabank', label: 'Vabank', hint: 'Všechno do útoku – nejvíc šancí, obrana dokořán a rychlá únava.' },
];
const mentalityLabel = (s) => (MENTALITY.find((x) => x.id === s) || MENTALITY[1]).label;
const TEMPO_OPTS = [{ id: 'slow', label: 'Pomalé', tempo: 30 }, { id: 'norm', label: 'Normální', tempo: 50 }, { id: 'fast', label: 'Rychlé', tempo: 75 }];
const PRESS_OPTS = [{ id: 'low', label: 'Nízko', press: 25, line: 35 }, { id: 'mid', label: 'Středně', press: 50, line: 50 }, { id: 'high', label: 'Vysoko', press: 80, line: 68 }];
const nearestOpt = (opts, key, v) => opts.reduce((b, o) => (Math.abs(o[key] - v) < Math.abs(b[key] - v) ? o : b));
const TIRED_AT = 65;
function suitOf(pos, slot) {
  const f = posFactor(pos, slot);
  if (f >= 1) return { f, pct: 100, label: 'Přirozená pozice', short: 'Přirozená', c: '#22c55e' };
  if (f >= 0.85) return { f, pct: 85, label: 'Dobrá vhodnost', short: 'Dobrá', c: '#a3e635' };
  if (f >= 0.7) return { f, pct: 70, label: 'Nevhodná pozice', short: 'Nevhodná', c: '#f59e0b' };
  return { f, pct: 35, label: 'Zcela nevhodná pozice', short: 'Zcela nevhodná', c: '#ef4444' };
}
const splitKey = (s) => { const i = s.indexOf(':'); return [s.slice(0, i), s.slice(i + 1)]; };
const posOf = (e) => ({ slot: e.slot, role: e.role, sx: e.sx, sy: e.sy });

function makeDraft(T) {
  return { onPitch: T.onPitch.map((e) => ({ ...e })), bench: T.bench.map((e) => ({ ...e })), outs: [], subs: [], formation: T.formation, style: T.style, tac: { ...tacOf(T) } };
}
function draftSwap(d, a, b) {
  const A = d.onPitch.find((e) => e.id === a); const B = d.onPitch.find((e) => e.id === b);
  if (!A || !B || A.sentOff || B.sentOff || a === b) return d;
  const pa = posOf(A); const pb = posOf(B);
  return { ...d, onPitch: d.onPitch.map((e) => (e.id === a ? { ...e, ...pb } : e.id === b ? { ...e, ...pa } : e)) };
}
function draftMove(d, id, s) {
  return { ...d, onPitch: d.onPitch.map((e) => (e.id === id && !e.sentOff ? { ...e, slot: s.pos, role: s.role, sx: s.x, sy: s.y } : e)) };
}
function draftSub(d, outId, inId, left) {
  const oi = d.onPitch.findIndex((e) => e.id === outId);
  const IN0 = d.bench.find((e) => e.id === inId);
  if (oi < 0 || !IN0) return { d };
  const O = d.onPitch[oi];
  if (O.sentOff) return { d, err: `${surname(O.name)} byl vyloučen – za vyloučeného hráče střídat nelze.` };
  const prev = d.subs.find((s) => s.in === outId);
  if (!prev && left <= 0) return { d, err: 'Už ti nezbývá žádné střídání.' };
  const onPitch = d.onPitch.slice();
  onPitch[oi] = { ...IN0, ...posOf(O) };
  const bench = d.bench.filter((e) => e.id !== inId);
  if (prev) return { d: { ...d, onPitch, bench: [...bench, { ...O }], subs: d.subs.map((s) => (s === prev ? { ...s, in: inId } : s)) } };
  return { d: { ...d, onPitch, bench, outs: [...d.outs, O], subs: [...d.subs, { out: outId, in: inId }] } };
}
function draftUndo(d, inId) {
  const s = d.subs.find((x) => x.in === inId);
  if (!s) return d;
  const I = d.onPitch.find((e) => e.id === inId); const O = d.outs.find((e) => e.id === s.out);
  if (!I || !O) return d;
  return { ...d, onPitch: d.onPitch.map((e) => (e.id === inId ? { ...O, ...posOf(I) } : e)), bench: [...d.bench, { ...I }], outs: d.outs.filter((e) => e.id !== O.id), subs: d.subs.filter((x) => x !== s) };
}
function draftFormation(d, f) {
  const slots = fslots(f).map((s) => ({ ...s, used: false }));
  const act = d.onPitch.filter((e) => !e.sentOff);
  const map = reassignSlots(act, f);
  const pairs = [];
  act.forEach((e) => slots.forEach((s) => { if (s.pos === map.get(e.id)) pairs.push({ e, s, dist: Math.hypot((e.sx ?? 50) - s.x, (e.sy ?? 50) - s.y) }); }));
  pairs.sort((a, b) => a.dist - b.dist);
  const pos = {};
  pairs.forEach(({ e, s }) => { if (pos[e.id] || s.used) return; s.used = true; pos[e.id] = { slot: s.pos, role: s.role, sx: s.x, sy: s.y }; });
  return { ...d, formation: f, onPitch: d.onPitch.map((e) => (pos[e.id] ? { ...e, ...pos[e.id] } : e)) };
}
function freeSlotsOf(d) {
  const act = d.onPitch.filter((e) => !e.sentOff);
  if (act.length >= 11) return [];
  const free = fslots(d.formation).filter((s) => !act.some((e) => e.sx === s.x && e.sy === s.y));
  return free.length <= 11 - act.length ? free : [];
}

const TAC_CSS = `
.fm-tpitch{aspect-ratio:68/92;width:100%;max-width:520px}
@media (min-width:1024px){.fm-tpitch{max-width:none}}
@keyframes fmTacIn{from{opacity:0}to{opacity:1}}
.fm-tac-in{animation:fmTacIn .18s ease-out}
`;

function ShirtIcon({ kit, num, size = 30 }) {
  const fg = lumOf(kit[0]) > 150 ? '#0f172a' : '#f8fafc';
  const stroke = lumOf(kit[0]) < 70 ? 'rgba(255,255,255,0.75)' : (kit[1] && kit[1] !== kit[0] ? kit[1] : 'rgba(0,0,0,.45)');
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <path d="M10 5 L13.5 3.5 Q16 6.5 18.5 3.5 L22 5 L28.5 10.5 L25 14.5 L23 12.8 L23 29 L9 29 L9 12.8 L7 14.5 L3.5 10.5 Z" fill={kit[0]} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
      <text x="16" y="21.5" textAnchor="middle" fontSize="10.5" fontWeight="800" fill={fg}>{num}</text>
    </svg>
  );
}

function ShirtRing({ fit, kit, num }) {
  const c = 2 * Math.PI * 21; const v = clamp(fit, 0, 100);
  return (
    <span className="relative grid h-[48px] w-[48px] place-items-center rounded-full bg-slate-950/70">
      <svg width="48" height="48" viewBox="0 0 48 48" className="absolute inset-0" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="3.2" />
        <circle cx="24" cy="24" r="21" fill="none" stroke={fitHex(v)} strokeWidth="3.2" strokeLinecap="round" strokeDasharray={`${(c * v) / 100} ${c}`} transform="rotate(-90 24 24)" />
      </svg>
      <ShirtIcon kit={kit} num={num} size={32} />
    </span>
  );
}

function PitchToken({ e, kit, isIn, selected, target, dragging, onDown, onClick }) {
  const suit = suitFor(e);
  const r = ratingOf(e);
  const fit = Math.round(e.fitness);
  return (
    <div
      role="button"
      tabIndex={0}
      data-drop={`pitch:${e.id}`}
      onPointerDown={onDown}
      onClick={onClick}
      onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onClick(); } }}
      aria-label={`${e.name}, ${ROLE_LABEL[e.role] || e.slot}, kondice ${fit} %, hodnocení ${r.toFixed(1)}, ${suit.label}`}
      aria-pressed={selected}
      className={`absolute flex w-[74px] -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none select-none flex-col items-center outline-none transition-[left,top] duration-300 focus-visible:z-20 ${selected ? 'z-20' : 'z-[1]'} ${dragging ? 'opacity-35' : ''}`}
      style={{ left: `${e.sx}%`, top: `${e.sy}%` }}
    >
      <span className={`relative rounded-full transition-shadow ${selected ? 'shadow-[0_0_0_3px_#fff,0_0_18px_rgba(255,255,255,.55)]' : target ? 'shadow-[0_0_0_3px_#34d399,0_0_16px_rgba(52,211,153,.6)]' : 'shadow-lg'}`}>
        <ShirtRing fit={e.fitness} kit={kit} num={e.num || '–'} />
        <span className={`absolute -right-[18px] -top-0.5 rounded px-1 text-[11px] font-bold leading-4 tabular-nums shadow ${ratingTone(r)}`}>{r.toFixed(1)}</span>
        {e.yellow > 0 && <span className="absolute -left-1 top-0 h-3.5 w-2.5 rounded-[2px] bg-yellow-400 shadow ring-1 ring-black/40" title="Žlutá karta" />}
        {e.injured && <HeartPulse className="absolute -left-2 bottom-0 h-4 w-4 rounded-full bg-slate-950 p-0.5 text-rose-400" />}
        {isIn && <span className="absolute -bottom-0.5 -right-1.5 grid h-4 w-4 place-items-center rounded-full bg-emerald-500 text-slate-950 shadow" title="Naplánovaný příchod"><ArrowUp className="h-3 w-3" /></span>}
      </span>
      <span className="mt-0.5 w-full overflow-hidden rounded-md bg-slate-950/85 px-1 pb-0.5 pt-0.5 text-center shadow" style={{ boxShadow: `inset 0 -2px 0 ${suit.c}` }}>
        <span className="block truncate text-[11px] font-bold leading-tight text-white">{surname(e.name)}</span>
        <span className="flex items-center justify-center gap-1 text-[10px] font-bold leading-tight">
          <span style={{ color: suit.c }} title={suit.label}>{suit.key || e.role || e.slot}</span>
          <span className="tabular-nums" style={{ color: fitHex(e.fitness) }}>{fit}%</span>
        </span>
      </span>
    </div>
  );
}

function TacticalPitch({ d, kitOf, sel, over, dragKey, isIn, freeSlots, onDown, onClick, size }) {
  return (
    <div className="fm-pitch fm-tpitch relative shrink-0 select-none overflow-hidden rounded-xl shadow-inner ring-1 ring-emerald-950" style={size || undefined}>
      <div className="pointer-events-none absolute inset-3 rounded-sm border-2 border-white/25" />
      <div className="pointer-events-none absolute left-3 right-3 top-1/2 border-t-2 border-white/25" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[18%] w-[26%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/25" />
      <div className="pointer-events-none absolute left-1/2 top-3 h-[13%] w-1/2 -translate-x-1/2 border-2 border-t-0 border-white/25" />
      <div className="pointer-events-none absolute bottom-3 left-1/2 h-[13%] w-1/2 -translate-x-1/2 border-2 border-b-0 border-white/25" />
      <div className="pointer-events-none absolute left-1/2 top-1 -translate-x-1/2 rounded bg-black/25 px-2 text-[10px] font-bold uppercase tracking-widest text-white/55">▲ Směr útoku</div>
      {freeSlots.map((s, i) => (
        <div key={`f${i}`} data-drop={`slot:${i}`} className={`absolute grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-dashed text-[11px] font-bold ${over === `slot:${i}` ? 'border-emerald-300 bg-emerald-400/25 text-white' : 'border-white/50 bg-black/20 text-white/70'}`} style={{ left: `${s.x}%`, top: `${s.y}%` }} title={`Volná pozice: ${ROLE_LABEL[s.role] || s.role}`}>{s.role}</div>
      ))}
      {d.onPitch.filter((e) => !e.sentOff).map((e) => {
        const k = `pitch:${e.id}`;
        return <PitchToken key={e.id} e={e} kit={kitOf(e)} isIn={isIn(e.id)} selected={sel === k} target={over === k} dragging={dragKey === k} onDown={(ev) => onDown(ev, k)} onClick={() => onClick(k)} />;
      })}
    </div>
  );
}

function QuickTactics({ d, setD }) {
  const tempo = nearestOpt(TEMPO_OPTS, 'tempo', d.tac.tempo);
  const press = nearestOpt(PRESS_OPTS, 'press', d.tac.press);
  const seg = (on, danger) => `flex-1 whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-bold transition-colors sm:px-2.5 sm:text-[13px] ${on ? (danger ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-slate-950') : 'text-slate-200 hover:bg-white/10'}`;
  const group = (label, items, cls = '') => (
    <div className={`min-w-0 ${cls}`}>
      <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</div>
      <div className="flex rounded-lg bg-black/40 p-0.5 ring-1 ring-white/10" role="group" aria-label={label}>{items}</div>
    </div>
  );
  return (
    <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
      {group('Mentalita', MENTALITY.map((x) => <button key={x.id} type="button" title={x.hint} aria-pressed={d.style === x.id} onClick={() => setD((c) => ({ ...c, style: x.id }))} className={seg(d.style === x.id, x.id === 'vabank')}>{x.label}</button>), 'w-full sm:w-auto')}
      {group('Tempo hry', TEMPO_OPTS.map((x) => <button key={x.id} type="button" aria-pressed={tempo.id === x.id} onClick={() => setD((c) => ({ ...c, tac: { ...c.tac, tempo: x.tempo } }))} className={seg(tempo.id === x.id)}>{x.label}</button>), 'w-full sm:w-auto')}
      {group('Výška presinku', PRESS_OPTS.map((x) => <button key={x.id} type="button" aria-pressed={press.id === x.id} onClick={() => setD((c) => ({ ...c, tac: { ...c.tac, press: x.press, line: x.line } }))} className={seg(press.id === x.id)}>{x.label}</button>), 'w-full sm:w-auto')}
      <label className="flex items-center gap-2 pb-2 text-xs font-semibold text-slate-200"><input type="checkbox" checked={!!d.tac.counter} onChange={(ev) => { const v = ev.target.checked; setD((c) => ({ ...c, tac: { ...c.tac, counter: v } })); }} className="h-4 w-4 accent-emerald-500" />Protiútoky</label>
    </div>
  );
}

function TacticalOverlay({ match, preset, onCancel, onConfirm, game, act }) {
  const us = match.userSide;
  const U = match.teams[us];
  const H = match.teams.home; const A = match.teams.away;
  const kits = kitColors(match.homeId, match.awayId);
  const [d, setD] = useState(() => makeDraft(U));
  const [sel, setSel] = useState(preset ? `pitch:${preset}` : null);
  const [rtDlg, setRtDlg] = useState(null);
  const [drag, setDrag] = useState(null);
  const [msg, setMsg] = useState(null);
  const justDragged = useRef(false);
  const scrollRef = useRef(null);
  const cancelRef = useRef(onCancel);
  cancelRef.current = onCancel;
  const benchOrder = useMemo(() => Object.fromEntries(U.bench.map((e, i) => [e.id, i])), [U]);
  const orig = useMemo(() => Object.fromEntries(U.onPitch.map((e) => [e.id, e])), [U]);
  const max = U.maxSubs || MAX_SUBS;
  const left = max - U.subs - d.subs.length;
  const halftime = match.status === 'halftime';
  const freeSlots = freeSlotsOf(d);
  const boxRef = useRef(null);
  const [box, setBox] = useState(null);
  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => { const rc = el.getBoundingClientRect(); setBox({ w: rc.width, h: rc.height, lg: window.innerWidth >= 1024 }); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const pitchSize = box && box.lg && box.h > 200 ? { width: Math.floor(Math.min(box.w, (box.h * 68) / 92)), height: Math.floor(Math.min(box.h, (box.w * 92) / 68)) } : null;

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const key = (ev) => { if (ev.key === 'Escape') cancelRef.current(); };
    window.addEventListener('keydown', key);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key); };
  }, []);
  useEffect(() => {
    if (!msg) return undefined;
    const t = setTimeout(() => setMsg(null), 3600);
    return () => clearTimeout(t);
  }, [msg]);

  const say = (text, tone = 'warn') => setMsg({ text, tone, id: Math.random() });
  const find = (k) => {
    const [kind, id] = splitKey(k);
    if (kind === 'pitch') return d.onPitch.find((e) => e.id === id) || null;
    if (kind === 'bench') return d.bench.find((e) => e.id === id) || null;
    return null;
  };
  const isIn = (id) => d.subs.some((s) => s.in === id);
  const kitOf = (e) => (e.slot === 'BR' ? [kits.gk[us], '#0f172a'] : kits[us]);
  const benchKit = (e) => (e.pos === 'BR' ? [kits.gk[us], '#0f172a'] : kits[us]);

  const planSub = (outId, inId) => {
    const r = draftSub(d, outId, inId, left);
    if (r.err) { say(r.err); return; }
    if (r.d === d) return;
    const O = d.onPitch.find((e) => e.id === outId); const I = d.bench.find((e) => e.id === inId);
    setD(r.d);
    if (O && I) {
      const s = suitFor(I, O);
      say(`Naplánované střídání – přichází ${surname(I.name)}, odchází ${surname(O.name)} (${ROLE_LABEL[O.role] || O.slot}: ${s.label.toLowerCase()}, ${s.pct} %).`, s.f >= 0.85 ? 'ok' : 'warn');
    }
  };
  const perform = (a, b) => {
    const [ka, ia] = splitKey(a); const [kb, ib] = splitKey(b);
    if (ka === 'pitch' && kb === 'pitch') {
      if (ia === ib) return;
      const A1 = d.onPitch.find((e) => e.id === ia); const B1 = d.onPitch.find((e) => e.id === ib);
      setD(draftSwap(d, ia, ib));
      if (A1 && B1) say(`Pozice prohozeny – ${surname(A1.name)}: ${(ROLE_LABEL[B1.role] || B1.slot).toLowerCase()} (${suitFor(A1, B1).pct} %), ${surname(B1.name)}: ${(ROLE_LABEL[A1.role] || A1.slot).toLowerCase()} (${suitFor(B1, A1).pct} %).`, 'ok');
      return;
    }
    if (ka === 'bench' && kb === 'pitch') { planSub(ib, ia); return; }
    if (ka === 'pitch' && kb === 'bench') { planSub(ia, ib); return; }
    if (ka === 'pitch' && kb === 'slot') { const s = freeSlots[+ib]; if (s) setD(draftMove(d, ia, s)); return; }
    if (ka === 'bench' && kb === 'slot') say('Náhradník musí vystřídat konkrétního hráče – přetáhni ho přímo na hráče na hřišti.');
  };
  const clickKey = (k) => {
    if (justDragged.current) return;
    const p = find(k);
    if (p && p.sentOff) { say(`${surname(p.name)} byl vyloučen a do hry už zasáhnout nemůže.`); return; }
    if (!sel) { setSel(k); return; }
    if (sel === k) { setSel(null); return; }
    if (sel.startsWith('bench:') && k.startsWith('bench:')) { setSel(k); return; }
    perform(sel, k);
    setSel(null);
  };
  const startDrag = (ev, k) => {
    if (ev.button > 0) return;
    if (ev.pointerType !== 'mouse' && k.startsWith('bench:') && !(ev.target.closest && ev.target.closest('[data-handle]'))) return;
    const p = find(k);
    if (!p || p.sentOff) return;
    if (ev.pointerType === 'mouse') ev.preventDefault();
    const st = { k, x0: ev.clientX, y0: ev.clientY, x: ev.clientX, y: ev.clientY, moved: false, over: null };
    const at = (x, y) => {
      const el = document.elementFromPoint(x, y);
      const t = el && el.closest ? el.closest('[data-drop]') : null;
      const v = t ? t.getAttribute('data-drop') : null;
      return v && v !== k ? v : null;
    };
    let timer = null;
    const autoScroll = () => {
      const sc = scrollRef.current;
      if (!sc || sc.scrollHeight <= sc.clientHeight + 2) return;
      const rc = sc.getBoundingClientRect();
      const dy = st.y < rc.top + 70 ? -14 : st.y > rc.bottom - 70 ? 14 : 0;
      if (dy) { sc.scrollTop += dy; st.over = at(st.x, st.y); setDrag({ ...st }); }
    };
    const move = (e) => {
      if (!st.moved && Math.hypot(e.clientX - st.x0, e.clientY - st.y0) < 6) return;
      if (!st.moved && !timer) timer = setInterval(autoScroll, 30);
      st.moved = true;
      if (e.cancelable) e.preventDefault();
      st.x = e.clientX; st.y = e.clientY; st.over = at(e.clientX, e.clientY);
      setDrag({ ...st });
    };
    const finish = (e, ok) => {
      if (timer) clearInterval(timer);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      setDrag(null);
      if (!st.moved) return;
      justDragged.current = true;
      setTimeout(() => { justDragged.current = false; }, 0);
      if (ok) { const t = at(e.clientX, e.clientY); if (t) { perform(k, t); setSel(null); } }
    };
    const up = (e) => finish(e, true);
    const cancel = (e) => finish(e, false);
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  };

  const ghost = drag ? (() => {
    const p = find(drag.k);
    if (!p) return null;
    const [kk] = splitKey(drag.k);
    let text = kk === 'bench' ? 'Pusť na hráče, kterého má vystřídat' : 'Pusť na spoluhráče, náhradníka nebo volnou pozici';
    let suit = null;
    if (drag.over) {
      const [ko, io] = splitKey(drag.over); const t = find(drag.over);
      if (kk === 'bench' && ko === 'pitch' && t) { suit = suitFor(p, t); text = `Střídání – přichází ${surname(p.name)}, odchází ${surname(t.name)}`; }
      else if (kk === 'pitch' && ko === 'bench' && t) { suit = suitFor(t, p); text = `Střídání – přichází ${surname(t.name)}, odchází ${surname(p.name)}`; }
      else if (kk === 'pitch' && ko === 'pitch' && t) { suit = suitFor(p, t); text = `Prohodit pozice: ${surname(t.name)} · ${ROLE_LABEL[t.role] || t.slot}`; }
      else if (kk === 'pitch' && ko === 'slot') { const s = freeSlots[+io]; if (s) { suit = suitFor(p, { slot: s.pos, role: s.role, sy: s.y }); text = `Přesunout na pozici ${ROLE_LABEL[s.role] || s.role}`; } }
    }
    return { p, text, suit, kit: kk === 'bench' ? benchKit(p) : kitOf(p) };
  })() : null;

  const selP = sel ? find(sel) : null;
  const hint = selP
    ? (sel.startsWith('bench:')
      ? `Vybrán náhradník ${surname(selP.name)} – klikni na hráče na hřišti, kterého má vystřídat.`
      : `Vybrán ${surname(selP.name)} (${ROLE_LABEL[selP.role] || selP.slot}) – klikni na náhradníka pro střídání, nebo na spoluhráče pro výměnu pozic.`)
    : 'Přetáhni náhradníka na hráče na hřišti, nebo klikni na hráče a pak na náhradníka. Přetažením hráčů na hřišti prohodíš jejich pozice.';

  const t0 = tacOf(U);
  const formChanged = d.formation !== U.formation;
  const posChanged = d.onPitch.some((e) => { const o = orig[e.id]; return o && (o.sx !== e.sx || o.sy !== e.sy); });
  const tacChanged = d.style !== U.style || ['tempo', 'press', 'line'].some((k) => d.tac[k] !== t0[k]) || !!d.tac.counter !== !!t0.counter;
  const changes = [d.subs.length ? `${d.subs.length}× střídání` : null, formChanged ? 'rozestavení' : posChanged ? 'pozice hráčů' : null, tacChanged ? 'pokyny' : null].filter(Boolean);
  const confirm = () => onConfirm({
    subs: d.subs,
    formation: d.formation,
    style: d.style,
    tac: { tempo: d.tac.tempo, press: d.tac.press, line: d.tac.line, counter: !!d.tac.counter },
    pos: Object.fromEntries(d.onPitch.filter((e) => !e.sentOff).map((e) => [e.id, posOf(e)])),
  });

  const formations = [...PRESET_KEYS, ...(FORMATIONS['vlastní'] ? ['vlastní'] : [])];
  if (!formations.includes(d.formation)) formations.push(d.formation);
  const COLS = 'grid grid-cols-[30px_minmax(0,1fr)_36px_50px_38px_30px_16px] items-center gap-x-1.5 sm:grid-cols-[34px_minmax(0,1fr)_42px_112px_44px_38px_18px] sm:gap-x-2';
  const onRows = [...d.onPitch].sort((a, b) => (a.sentOff - b.sentOff) || (b.sy - a.sy) || (a.sx - b.sx));
  const benchRows = [...d.bench].sort((a, b) => (benchOrder[a.id] ?? 99) - (benchOrder[b.id] ?? 99));
  const head = (title, right) => (
    <div className={`${COLS} sticky top-0 z-[2] border-b border-white/10 bg-slate-900/95 px-1.5 pb-1.5 pt-2 text-[10px] font-bold uppercase tracking-wide text-slate-400 backdrop-blur`}>
      <span className="col-span-2 normal-case tracking-normal"><span className="text-sm font-bold text-white">{title}</span>{right}</span>
      <span className="text-center">Poz.</span>
      <span className="text-right sm:text-left">Kondice</span>
      <span className="text-center">Hodn.</span>
      <span className="text-center" title="Góly / asistence">G/A</span>
      <span />
    </div>
  );
  const fitCell = (e) => {
    const f = Math.round(e.fitness);
    return (
      <span className="flex items-center gap-1.5">
        <span className="hidden h-1.5 flex-1 overflow-hidden rounded-full bg-white/10 sm:block"><span className="block h-full rounded-full" style={{ width: `${clamp(f, 0, 100)}%`, background: fitHex(f) }} /></span>
        <span className="w-full text-right text-xs font-bold tabular-nums sm:w-9" style={{ color: fitHex(f) }}>{f} %</span>
      </span>
    );
  };
  const warnCell = (e) => (Math.round(e.fitness) < TIRED_AT && !e.sentOff
    ? <span title="Únava pod 65 % – zvýšené riziko svalového zranění" aria-label="Zvýšené riziko svalového zranění" className={Math.round(e.fitness) < 55 ? 'text-rose-400' : 'text-amber-400'}><AlertTriangle className="h-4 w-4" /></span>
    : <span />);
  const rowCls = (k, e) => `${COLS} cursor-pointer select-none rounded-lg px-1.5 py-1.5 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sky-400 ${sel === k ? 'bg-sky-500/20 ring-1 ring-sky-400' : drag && drag.over === k ? 'bg-emerald-500/15 ring-1 ring-emerald-400' : 'hover:bg-white/[0.06]'} ${drag && drag.k === k ? 'opacity-40' : ''} ${e.sentOff ? 'cursor-not-allowed opacity-45' : ''}`;
  const keyAct = (k) => (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); clickKey(k); } };

  return (
    <div className="fm-tac-in fixed inset-0 z-[70] flex flex-col bg-slate-950/45 text-slate-100 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="Taktika a střídání">
      <style>{TAC_CSS}</style>
      <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/10 bg-slate-950/70 px-3 py-2.5 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/15 text-emerald-300"><SlidersHorizontal className="h-5 w-5" /></span>
          <div>
            <h2 className="fm-display text-lg font-bold leading-tight text-white sm:text-xl">Taktika a střídání</h2>
            <div className="flex items-center gap-1.5 text-xs text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              {halftime ? 'Poločasová přestávka' : 'Zápas pozastaven'} · <b className="text-white">{H.short} {match.score.home}:{match.score.away} {A.short}</b> · {halftime ? 'poločas' : clockOf(match)}
            </div>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {changes.length > 0 && <span className="hidden rounded-lg bg-amber-400/10 px-2 py-1 text-xs font-semibold text-amber-200 ring-1 ring-amber-400/30 md:inline">Neuložené změny: {changes.join(', ')}</span>}
          <span className={`rounded-lg px-2.5 py-1 text-sm font-bold tabular-nums ring-1 ${left > 0 ? 'bg-emerald-500/15 text-emerald-200 ring-emerald-500/40' : 'bg-rose-500/15 text-rose-200 ring-rose-500/40'}`}>Zbývající střídání: {left}/{max}</span>
          <button type="button" onClick={onCancel} aria-label="Zavřít bez uložení změn" title="Zavřít bez uložení (Esc)" className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></button>
        </div>
      </header>

      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-white/5 bg-slate-950/40 px-3 py-1.5 text-xs sm:px-5">
        {d.subs.map((s) => {
          const I = d.onPitch.find((e) => e.id === s.in); const O = d.outs.find((e) => e.id === s.out);
          if (!I || !O) return null;
          return (
            <span key={s.out} className="flex items-center gap-1 rounded-lg bg-white/[0.06] py-0.5 pl-2 pr-0.5 font-semibold ring-1 ring-white/10">
              <ArrowDown className="h-3.5 w-3.5 text-rose-400" /><span className="text-rose-100">{surname(O.name)}</span>
              <ArrowUp className="ml-1 h-3.5 w-3.5 text-emerald-400" /><span className="text-emerald-100">{surname(I.name)}</span>
              <button type="button" onClick={() => setD(draftUndo(d, s.in))} aria-label={`Zrušit střídání ${surname(I.name)} za ${surname(O.name)}`} title="Zrušit toto střídání" className="ml-0.5 rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"><X className="h-3 w-3" /></button>
            </span>
          );
        })}
        <span key={msg ? msg.id : 'hint'} className={`line-clamp-2 w-full min-w-0 sm:w-auto sm:flex-1 ${msg ? (msg.tone === 'ok' ? 'font-semibold text-emerald-300' : 'font-semibold text-amber-300') : 'text-slate-400'}`} role="status" aria-live="polite">{msg ? msg.text : hint}</span>
        {(() => {
          if (!game || !act || !selP || !sel || !sel.startsWith('pitch:')) return null;
          const key = posKeyAt(selP.role, selP.sy);
          if (!key || key === 'BR' || selP.pos === 'BR') return null;
          const pl = findUserPlayer(game, selP.id);
          if (!pl) return null;
          const kn = knowOf(pl.p, key); const kl = pkLvl(kn);
          const on = pl.p.rt && pl.p.rt.to === key;
          return <button type="button" onClick={() => setRtDlg({ pid: selP.id, preset: kn < 99.5 ? key : null })} className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-violet-500/20 px-2 py-1 font-bold text-violet-100 ring-1 ring-violet-400/40 hover:bg-violet-500/30"><span className="h-2 w-2 rounded-full" style={{ background: kl.c }} /><Repeat className="h-3.5 w-3.5" />{kn >= 99.5 ? `${key}: přirozená` : on ? `Přeučuje se na ${key}` : `${key}: ${kl.label.toLowerCase()} · přeučit`}</button>;
        })()}
      </div>

      <div ref={scrollRef} className="fm-scroll min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">
        <div className="mx-auto grid max-w-[1560px] gap-3 p-2.5 sm:p-4 lg:h-full lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:grid-rows-[minmax(0,1fr)] xl:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
          <section className="flex min-h-0 flex-col rounded-2xl bg-slate-900/80 p-2.5 ring-1 ring-white/10 sm:p-3">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <label htmlFor="fm-tac-form" className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Rozestavení</label>
              <select id="fm-tac-form" value={d.formation} onChange={(ev) => setD(draftFormation(d, ev.target.value))} className="rounded-lg border border-white/15 bg-slate-950 px-2 py-1 text-sm font-bold text-white">
                {formations.map((f) => <option key={f} value={f}>{formationLabel(f)}</option>)}
              </select>
              <span className="ml-auto flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-400" aria-label="Znalost pozice">
                {PK_LVLS.map((L) => <span key={L.label} className="flex items-center gap-1"><span className="h-1.5 w-3 rounded-full" style={{ background: L.c }} />{L.label.toLowerCase()}</span>)}
              </span>
            </div>
            <div ref={boxRef} className="flex min-h-0 flex-1 items-start justify-center">
              <TacticalPitch d={d} kitOf={kitOf} sel={sel} over={drag ? drag.over : null} dragKey={drag ? drag.k : null} isIn={isIn} freeSlots={freeSlots} onDown={startDrag} onClick={clickKey} size={pitchSize} />
            </div>
          </section>

          <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl bg-slate-900/80 ring-1 ring-white/10">
            <div className="fm-scroll min-h-0 flex-1 overflow-y-auto px-1.5 pb-2 sm:px-2.5" data-drop-zone="table">
              {head(`Hráči na hřišti (${d.onPitch.filter((e) => !e.sentOff).length})`)}
              <div className="space-y-0.5 py-1">
                {onRows.map((e) => {
                  const k = `pitch:${e.id}`;
                  const suit = suitFor(e);
                  const r = ratingOf(e);
                  const sub = d.subs.find((s) => s.in === e.id);
                  const O = sub ? d.outs.find((x) => x.id === sub.out) : null;
                  return (
                    <div key={e.id} data-drop={e.sentOff ? undefined : k} role="button" tabIndex={e.sentOff ? -1 : 0} aria-pressed={sel === k} onPointerDown={(ev) => startDrag(ev, k)} onClick={() => clickKey(k)} onKeyDown={keyAct(k)} className={rowCls(k, e)}>
                      <span className="grid place-items-center"><ShirtIcon kit={kitOf(e)} num={e.num || '–'} size={28} /></span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-1">
                          <span className="truncate font-semibold text-white">{e.name}</span>
                          {sub && <span className="flex shrink-0 items-center rounded bg-emerald-500/20 px-1 text-[10px] font-bold text-emerald-300" title={O ? `Naplánovaný příchod – odchází ${O.name}` : 'Naplánovaný příchod'}><ArrowUp className="h-3 w-3" />{O ? surname(O.name) : ''}</span>}
                          {e.yellow > 0 && !e.sentOff && <span className="h-3.5 w-2.5 shrink-0 rounded-[2px] bg-yellow-400" title="Žlutá karta" />}
                          {e.sentOff && <span className="h-3.5 w-2.5 shrink-0 rounded-[2px] bg-rose-500" title="Vyloučen" />}
                          {e.injured && <HeartPulse className="h-3.5 w-3.5 shrink-0 text-rose-400" />}
                        </span>
                        <span className="block truncate text-[11px] font-semibold" style={{ color: e.sentOff ? '#94a3b8' : suit.c }}>{e.sentOff ? 'Vyloučen' : `${ROLE_LABEL[e.role] || e.slot} · ${suit.short} ${suit.pct} %`}</span>
                      </span>
                      <span className={`justify-self-center rounded border px-1 text-[11px] font-bold ${POS_STYLE[e.pos]}`}>{e.pos}</span>
                      {fitCell(e)}
                      <span className="justify-self-center"><span className={`rounded px-1 text-[11px] font-bold tabular-nums ${ratingTone(r)}`}>{r.toFixed(1)}</span></span>
                      <span className="text-center text-xs tabular-nums text-slate-300">{e.goals || e.assists ? `${e.goals}/${e.assists}` : '–'}</span>
                      {warnCell(e)}
                    </div>
                  );
                })}
              </div>
              {head(`Lavička náhradníků (${benchRows.length})`, <span className="ml-2 text-[11px] font-normal text-slate-400">přetáhni na hráče</span>)}
              <div className="space-y-0.5 py-1">
                {!benchRows.length && <p className="px-2 py-3 text-xs text-slate-500">Na lavičce už nikdo není.</p>}
                {benchRows.map((e) => {
                  const k = `bench:${e.id}`;
                  return (
                    <div key={e.id} data-drop={k} role="button" tabIndex={0} aria-pressed={sel === k} onPointerDown={(ev) => startDrag(ev, k)} onClick={() => clickKey(k)} onKeyDown={keyAct(k)} className={`${rowCls(k, e)} ${left <= 0 ? 'opacity-60' : ''}`}>
                      <span data-handle className="flex cursor-grab touch-none items-center justify-center" title="Přetáhni na hráče na hřišti"><GripVertical className="-ml-1 h-4 w-4 text-slate-500" /><ShirtIcon kit={benchKit(e)} num={e.num || '–'} size={22} /></span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-slate-100">{e.name}</span>
                        <span className="block truncate text-[11px] text-slate-400">CA {e.ovr} · {e.age} let</span>
                      </span>
                      <span className={`justify-self-center rounded border px-1 text-[11px] font-bold ${POS_STYLE[e.pos]}`}>{e.pos}</span>
                      {fitCell(e)}
                      <span className="text-center text-xs text-slate-500">–</span>
                      <span className="text-center text-xs text-slate-500">–</span>
                      {warnCell(e)}
                    </div>
                  );
                })}
              </div>
              {(d.outs.length > 0 || U.out.length > 0) && (
                <div className="mt-1 border-t border-white/10 px-1.5 pt-2">
                  <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">Střídaní hráči</div>
                  {d.outs.map((e) => {
                    const s = d.subs.find((x) => x.out === e.id);
                    const I = s ? d.onPitch.find((x) => x.id === s.in) : null;
                    return (
                      <div key={e.id} className="flex items-center gap-2 rounded-lg px-1 py-1 text-sm">
                        <ArrowDown className="h-4 w-4 shrink-0 text-rose-400" />
                        <span className="min-w-0 flex-1 truncate text-slate-200">{e.name} <span className="text-xs text-slate-400">· naplánováno{I ? `, nahradí ho ${surname(I.name)}` : ''}</span></span>
                        {I && <button type="button" onClick={() => setD(draftUndo(d, I.id))} className="flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold text-slate-200 ring-1 ring-white/15 hover:bg-white/10"><Undo2 className="h-3.5 w-3.5" />Vrátit</button>}
                      </div>
                    );
                  })}
                  {U.out.length > 0 && <div className="px-1 py-1 text-xs text-slate-500">Už vystřídáni: {U.out.map((e) => surname(e.name)).join(', ')}</div>}
                </div>
              )}
            </div>
            <div className="hidden shrink-0 border-t border-white/10 bg-slate-950/40 px-3 py-2.5 lg:block xl:hidden"><QuickTactics d={d} setD={setD} /></div>
          </section>

          <section className="rounded-2xl bg-slate-900/80 p-3 ring-1 ring-white/10 lg:hidden">
            <div className="mb-2 text-sm font-bold text-white">Rychlé pokyny</div>
            <QuickTactics d={d} setD={setD} />
          </section>
        </div>
      </div>

      <footer className="flex shrink-0 flex-wrap items-end gap-3 border-t border-white/10 bg-slate-950/85 px-3 py-2.5 sm:px-5">
        <div className="hidden min-w-0 flex-1 xl:block"><QuickTactics d={d} setD={setD} /></div>
        <div className="flex w-full gap-2 lg:ml-auto lg:w-auto">
          <button type="button" onClick={onCancel} className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-white/5 px-3 py-3 text-sm font-bold text-slate-100 transition-colors hover:bg-white/10 sm:px-4 lg:flex-none"><Undo2 className="hidden h-4 w-4 sm:block" />Zrušit změny</button>
          <button type="button" onClick={confirm} className="flex flex-[2.2] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-500 px-3 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/25 transition-colors hover:bg-emerald-400 sm:px-5 sm:text-base lg:flex-none"><Play className="hidden h-4 w-4 sm:block" />Potvrdit změny a pokračovat</button>
        </div>
      </footer>

      {drag && drag.moved && ghost && (
        <div className="pointer-events-none fixed z-[90] flex -translate-x-1/2 items-center gap-2 rounded-xl bg-slate-950/95 px-2.5 py-1.5 text-xs font-semibold text-white shadow-2xl ring-1 ring-white/20" style={{ left: drag.x, top: drag.y - 58 }}>
          <ShirtIcon kit={ghost.kit} num={ghost.p.num || '–'} size={26} />
          <span className="max-w-[240px]">
            <span className="block truncate">{ghost.text}</span>
            {ghost.suit && <span className="block text-[11px]" style={{ color: ghost.suit.c }}>{ghost.suit.label} · {ghost.suit.pct} %</span>}
          </span>
        </div>
      )}
      {rtDlg && game && act && <RetrainDialog game={game} act={act} pid={rtDlg.pid} preset={rtDlg.preset} onClose={() => setRtDlg(null)} />}
    </div>
  );
}

function SlowSwitch({ on }) {
  return (
    <span aria-hidden="true" className={`relative inline-block h-3.5 w-6 shrink-0 rounded-full transition-colors ${on ? 'bg-emerald-500' : 'bg-slate-600'}`}>
      <span className={`absolute top-0.5 h-2.5 w-2.5 rounded-full bg-white shadow transition-all ${on ? 'left-3' : 'left-0.5'}`} />
    </span>
  );
}

function MatchScreen({ game, act, match, setMatch, speed, setSpeed, onKickoff, onFinish, onPlay, setTab, visual, setVisual, vmode, setVmode, cam3d, setCam3d, slowCfg, setSlowCfg, autoSlow, setAutoSlow }) {
  const [showAll, setShowAll] = useState(true);
  const [note3d, setNote3d] = useState(null);
  const [hud, setHud] = useState(null);
  const [statsOpen, setStatsOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 900);
  const [ctrlOpen, setCtrlOpen] = useState(false);
  const [drawer, setDrawer] = useState(null);
  const resumeRef = useRef(false);
  const has3d = useMemo(() => can3D(), []);
  useEffect(() => { if (visual === '3d' && !has3d) setNote3d('3D zobrazení není v tomto prohlížeči dostupné (chybí WebGL nebo knihovna Three.js). Zobrazuji 2D přenos.'); }, [visual, has3d]);
  useEffect(() => { if (speed !== 1 && speed !== 2 && speed !== 4) setSpeed(speed > 2 ? 4 : 1); }, [speed, setSpeed]);
  useEffect(() => { setHud(null); }, [match && match.fixtureId]);
  // automatické zpomalení: aktuální stav i nastavení přes ref, aby je četla i smyčka přenosu (requestAnimationFrame)
  const [slowOpen, setSlowOpen] = useState(false);
  const cfg = slowCfg || SLOW_DEFAULT;
  const setCfg = setSlowCfg || (() => {});
  const setAuto = setAutoSlow || (() => {});
  const autoRef = useRef(autoSlow || null);
  autoRef.current = autoSlow || null;
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;
  const fid = match ? match.fixtureId : null;
  const clearAuto = () => { autoRef.current = null; setAuto(null); };
  const resumeAuto = () => { const a = autoRef.current; clearAuto(); if (a && a.prev > 1) setSpeed(a.prev); };
  const pickSpeed = (s) => { clearAuto(); setSpeed(s); };
  const finNow = !!match && match.status === 'finished';
  const idleNow = !hud || !!hud.idle;
  useEffect(() => { const a = autoRef.current; if (a && a.fid !== fid) resumeAuto(); }, [fid]);
  useEffect(() => { if (finNow && idleNow && autoRef.current) resumeAuto(); }, [finNow, idleNow]);
  useEffect(() => { if (!cfg.on && autoRef.current) resumeAuto(); }, [cfg.on]);
  const slowCtl = {
    on: !!cfg.on,
    cats: cfg.cats,
    isActive: () => !!autoRef.current,
    onKey: (km) => {
      const a = autoRef.current;
      const prev = a ? a.prev : km.from;
      if (!(prev > 1)) return;
      const nx = { prev, fid, cat: km.cat, kind: km.kind, label: km.label, pre: km.pre, text: km.text, ev: km.ev, tick: km.tick, ended: false };
      autoRef.current = nx;
      setAuto(nx);
      if (km.from) setSpeed(1);
    },
    onKeyEnd: () => {
      const a = autoRef.current;
      if (!a) return null;
      if (cfgRef.current.resume) { clearAuto(); setSpeed(a.prev); return a.prev; }
      if (!a.ended) { const nx = { ...a, ended: true }; autoRef.current = nx; setAuto(nx); }
      return null;
    },
  };

  if (!match) {
    return (
      <section className={`${cardCls} p-10 text-center`}>
        <Swords className="mx-auto h-10 w-10 text-slate-600" />
        <h2 className="fm-display mt-3 text-2xl font-bold text-white">Právě neprobíhá žádný zápas</h2>
        <p className="mt-1 text-sm text-slate-400">{game.seasonOver ? 'Sezóna skončila. Novou zahájíš v Přehledu.' : 'Připrav sestavu a pusť se do dalšího kola.'}</p>
        {!game.seasonOver && !game.gameOver && <button type="button" onClick={onPlay} className={`${btnPrimary} mt-5`}><Play className="h-4 w-4" />Odehrát další kolo</button>}
      </section>
    );
  }
  if (match.status === 'pre') return <PreMatch game={game} match={match} onKickoff={onKickoff} setTab={setTab} />;

  const H = match.teams.home; const A = match.teams.away;
  const us = match.userSide;
  const U = match.teams[us];
  const kits = kitColors(match.homeId, match.awayId);
  const finished = match.status === 'finished';
  const halftime = match.status === 'halftime';
  const live = match.status === 'live';
  const running = live && !match.paused;
  const frozen = live && !!match.paused && !!match.freeze;
  const events = [...match.events].reverse().filter((e) => showAll || e.kind !== 'play');
  const st = match.stats;
  const pom = finished ? playerOfMatch(match) : null;
  const shown = hud && hud.shown ? hud.shown : match.score;
  const lastEv = match.events[match.events.length - 1];
  const lastCap = lastEv ? { id: lastEv.id, text: lastEv.text, kind: lastEv.kind, minute: lastEv.minute, extra: lastEv.extra || 0 } : null;
  const settled = !hud || hud.idle;
  const autoOn = !!autoSlow && autoSlow.fid === fid;
  const autoRevealed = autoOn && (autoSlow.ended || !!(hud && hud.caption && hud.caption.id >= autoSlow.ev) || !live);
  const autoLabel = autoOn ? (autoRevealed ? autoSlow.label : autoSlow.pre) : '';
  const cap = live ? (hud ? hud.caption : null) : settled ? lastCap : (hud && hud.caption) || null;
  const showEnd = (halftime || finished) && settled && !drawer;
  const view = visual === '2d' || !has3d ? '2d' : cam3d;
  const use3d = view !== '2d';
  const setView = (id) => { setNote3d(null); if (id === '2d') setVisual('2d'); else { setVisual('3d'); setCam3d(id); } };
  const mutate = (fn) => setMatch((m) => { const c = clone(m); fn(c); return c; });
  const phaseDone = () => setMatch((m) => (m && m.status === 'live' && !m.paused ? simulateMinute(m) : m));
  const fail3d = (e) => { setVisual('2d'); setNote3d(`3D přenos se v tomto prohlížeči nepodařilo spustit${e && e.message ? ` (${e.message})` : ''}. Zobrazuji 2D přenos.`); };
  const togglePause = () => setMatch((m) => ({ ...m, paused: !m.paused, freeze: !m.paused }));
  const openDrawer = (presetOut = null) => {
    if (finished) return;
    resumeRef.current = { running, freeze: !!match.freeze };
    setMatch((m) => (m && m.status === 'live' ? { ...m, paused: true, freeze: true } : m));
    setDrawer({ presetOut });
  };
  const closeDrawer = () => {
    const r = resumeRef.current || {};
    setDrawer(null);
    resumeRef.current = null;
    setMatch((m) => (m && m.status === 'live' ? (r.running ? { ...m, paused: false, freeze: false } : { ...m, freeze: !!r.freeze }) : m));
  };
  const confirmPlan = (plan) => {
    setDrawer(null);
    resumeRef.current = null;
    setMatch((m) => {
      if (!m || m.status === 'finished') return m;
      const c = clone(m);
      applyMatchPlan(c, c.userSide, plan);
      if (c.status === 'halftime') c.status = 'live';
      c.paused = false;
      c.freeze = false;
      return c;
    });
  };
  const tk = mTick(match);
  const myShout = U.shout && U.shout.until > tk ? U.shout : null;
  const shout = (k) => mutate((c) => { doShout(c, us, k); });
  const seg = (on) => `rounded-md px-2 py-1 text-[11px] font-bold transition-colors sm:text-xs ${on ? 'bg-emerald-500 text-slate-950' : 'text-slate-200 hover:bg-white/10'}`;
  const players = U.onPitch;
  const userKit = (e) => (e.slot === 'BR' ? kits.gk[us] : kits[us][0]);

  return (
    <div className="space-y-4">
      <style>{HUD_CSS}</style>
      <section className="fm-stage relative -mx-3 overflow-hidden border-y border-white/10 bg-slate-950 sm:mx-0 sm:rounded-2xl sm:border" aria-label="Zápasové rozhraní">
        <div className="absolute inset-0">
          {use3d ? (
            <Pitch3DBoundary onError={fail3d}>
              <MatchPitch3D match={match} running={running} speed={speed} vmode={vmode} onPhaseDone={phaseDone} cam={view} onError={fail3d} onHud={setHud} frozen={frozen} slow={slowCtl} />
            </Pitch3DBoundary>
          ) : (
            <MatchPitch2D match={match} running={running} speed={speed} vmode={vmode} onPhaseDone={phaseDone} onHud={setHud} frozen={frozen} slow={slowCtl} />
          )}
        </div>
        <div className="pointer-events-none absolute inset-0">
          {/* horní TV lišta + statistiky */}
          <div className="absolute left-2 top-2 flex max-w-[calc(100%-1rem)] flex-col items-start gap-2 sm:left-3 sm:top-3">
            <TvScoreBar match={match} shown={shown} settled={settled} />
            <StatsWidget match={match} open={statsOpen} setOpen={setStatsOpen} />
          </div>
          {/* ovládací panel vpravo nahoře */}
          <div className="absolute right-2 top-[4.25rem] sm:right-3 sm:top-3">
            <div className={`fm-glass pointer-events-auto space-y-1.5 rounded-xl p-1.5 sm:w-[348px] ${ctrlOpen ? 'w-[min(94vw,348px)]' : 'w-auto'}`}>
              <div className="flex items-center gap-1">
                {live && <button type="button" onClick={togglePause} className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold ${running ? 'text-slate-100 hover:bg-white/10' : 'bg-amber-400 text-slate-950'}`} aria-label={running ? 'Pozastavit zápas' : 'Pokračovat v zápase'}>{running ? <><Pause className="h-3.5 w-3.5" /><span className="hidden sm:inline">Pauza</span></> : <><Play className="h-3.5 w-3.5" /><span className="hidden sm:inline">Hrát</span></>}</button>}
                <div className={`relative flex rounded-lg bg-black/30 p-0.5 ${autoOn ? 'ring-1 ring-amber-300/70' : ''}`} role="group" aria-label="Rychlost přehrávání">
                  {[1, 2, 4].map((s) => <button key={s} type="button" onClick={() => pickSpeed(s)} aria-pressed={speed === s} title={autoOn && s === 1 ? 'Automaticky zpomaleno na 1× kvůli klíčovému momentu' : autoOn && s === autoSlow.prev ? `Zvolené zrychlení – návrat jedním kliknutím` : undefined} className={`${seg(speed === s)} ${autoOn && s === autoSlow.prev && speed !== s ? 'ring-1 ring-inset ring-amber-300/80 text-amber-200' : ''}`}>{s}×</button>)}
                  {autoOn && <span className="pointer-events-none absolute -right-1 -top-1 grid h-3.5 w-3.5 place-items-center rounded-full bg-amber-400 text-[8px] font-black text-slate-950 ring-2 ring-slate-900" aria-hidden="true">A</span>}
                </div>
                {!finished && <button type="button" onClick={() => setMatch((m) => simulateToEnd(m))} title="Okamžitý výsledek" aria-label="Okamžitý výsledek" className="rounded-md p-1.5 text-slate-200 hover:bg-white/10"><SkipForward className="h-3.5 w-3.5" /></button>}
                <button type="button" onClick={() => setCtrlOpen(!ctrlOpen)} aria-expanded={ctrlOpen} aria-label="Režim a kamera" className={`ml-auto rounded-md p-1.5 sm:hidden ${ctrlOpen ? 'bg-white/15 text-white' : 'text-slate-200'}`}><Settings2 className="h-4 w-4" /></button>
              </div>
              {autoOn && (
                <div className="flex max-w-[min(80vw,348px)] items-center gap-1 rounded-lg border border-amber-300/50 bg-amber-400/15 p-0.5 pl-1.5 text-[11px] sm:max-w-none sm:text-xs" role="status" aria-live="polite" data-autoslow={autoSlow.ended ? 'ended' : 'active'} title={autoRevealed && autoSlow.text ? autoSlow.text : 'Rychlost byla automaticky snížena na 1× kvůli klíčovému momentu'}>
                  {autoSlow.ended ? <Check className="h-3.5 w-3.5 shrink-0 text-amber-300" /> : <Gauge className="h-3.5 w-3.5 shrink-0 text-amber-300" />}
                  <span className="min-w-0 flex-1 truncate font-semibold text-amber-50"><span className="hidden sm:inline">{autoSlow.ended ? 'Akce skončila' : 'Zpomaleno na 1×'} · </span><span className="sm:hidden">{autoSlow.ended ? '' : '1× · '}</span><span className="text-amber-200">{autoLabel}</span></span>
                  <button type="button" onClick={resumeAuto} className="flex shrink-0 items-center gap-0.5 rounded-md bg-amber-400 px-1.5 py-0.5 font-bold text-slate-950 hover:bg-amber-300" aria-label={`Zpět na ${autoSlow.prev}×`} title={`Vrátit zrychlení ${autoSlow.prev}×`}><FastForward className="h-3 w-3" />{autoSlow.prev}×</button>
                  <button type="button" onClick={clearAuto} className="shrink-0 rounded-md p-1 text-amber-100 hover:bg-white/10" aria-label="Zůstat na 1×" title="Zůstat na 1×"><X className="h-3 w-3" /></button>
                </div>
              )}
              <div className={`${ctrlOpen ? 'block' : 'hidden'} space-y-1.5 sm:block`}>
                <div className="rounded-lg bg-black/30 p-0.5">
                  <div className="flex items-center gap-0.5">
                    <button type="button" role="switch" aria-checked={!!cfg.on} onClick={() => setCfg((c) => ({ ...c, on: !c.on }))} title="Při zrychleném přehrávání se rychlost u klíčových momentů automaticky přepne na 1×" className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-[11px] font-bold text-slate-200 hover:bg-white/10 sm:text-xs"><SlowSwitch on={!!cfg.on} /><span className="truncate">Auto 1× u klíčových momentů</span></button>
                    <button type="button" onClick={() => setSlowOpen(!slowOpen)} aria-expanded={slowOpen} aria-label="Nastavení automatického zpomalení" title="Které momenty zpomalí přehrávání" className={`shrink-0 rounded-md p-1 ${slowOpen ? 'bg-white/15 text-white' : 'text-slate-300 hover:bg-white/10'}`}><SlidersHorizontal className="h-3.5 w-3.5" /></button>
                  </div>
                  {slowOpen && (
                    <div className="space-y-1 border-t border-white/10 px-1 pb-1 pt-1">
                      <div className="flex flex-wrap items-center gap-0.5" role="group" aria-label="Momenty, které zpomalí přehrávání">
                        {SLOW_CATS.map((c) => { const on = cfg.cats[c.id] !== false; return <button key={c.id} type="button" aria-pressed={on} disabled={!cfg.on} title={c.hint} onClick={() => setCfg((x) => ({ ...x, cats: { ...x.cats, [c.id]: !on } }))} className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold transition-colors disabled:opacity-40 ${on ? 'bg-amber-400/90 text-slate-950' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}>{c.label}</button>; })}
                      </div>
                      <button type="button" role="switch" aria-checked={!!cfg.resume} disabled={!cfg.on} onClick={() => setCfg((c) => ({ ...c, resume: !c.resume }))} className="flex w-full items-center gap-1.5 rounded-md px-0.5 py-0.5 text-left text-[11px] font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40"><SlowSwitch on={!!cfg.resume} /><span className="truncate">Po dohrání akce vrátit zrychlení</span></button>
                    </div>
                  )}
                </div>
                <div className="flex rounded-lg bg-black/30 p-0.5" role="group" aria-label="Režim sestřihu">
                  {SIM_MODES.map((x) => <button key={x.id} type="button" onClick={() => setVmode(x.id)} aria-pressed={vmode === x.id} title={x.hint} className={`${seg(vmode === x.id)} flex-1`}>{x.label}</button>)}
                </div>
                <div className="grid grid-cols-4 gap-0.5 rounded-lg bg-black/30 p-0.5" role="group" aria-label="Kamera">
                  {VIEW_OPTS.map((x) => {
                    const Icon = x.icon; const dis = x.id !== '2d' && !has3d;
                    return <button key={x.id} type="button" disabled={dis} onClick={() => setView(x.id)} aria-pressed={view === x.id} title={dis ? '3D není v tomto prohlížeči dostupné' : x.label} className={`${seg(view === x.id)} flex flex-col items-center gap-0.5 px-1 disabled:opacity-40`}><Icon className="h-3.5 w-3.5" /><span className="whitespace-nowrap leading-tight">{x.label}</span></button>;
                  })}
                </div>
              </div>
            </div>
          </div>
          {showEnd && (
            <div className="absolute inset-0 grid place-items-center bg-slate-950/40 p-4">
              <div className="fm-glass pointer-events-auto w-full max-w-sm rounded-2xl p-5 text-center">
                <div className="text-xs font-bold uppercase tracking-widest text-emerald-300">{finished ? 'Konec zápasu' : 'Poločas'}</div>
                <div className="mt-2 flex items-center justify-center gap-3">
                  <ClubBadge club={CLUB_BY_ID[H.clubId]} size="md" />
                  <div className="fm-display text-5xl font-bold tabular-nums text-white">{match.score.home}:{match.score.away}</div>
                  <ClubBadge club={CLUB_BY_ID[A.clubId]} size="md" />
                </div>
                <div className="mt-1 text-xs text-slate-300">xG {(st.home.xg || 0).toFixed(2)} – {(st.away.xg || 0).toFixed(2)} · střely {st.home.shots}:{st.away.shots}</div>
                {finished && pom && <div className="mt-3 rounded-xl bg-black/30 px-3 py-2 text-sm"><Star className="mr-1 inline h-4 w-4 text-amber-300" />Hráč zápasu: <b className="text-white">{pom.name}</b> <span className={`ml-1 rounded px-1 text-xs font-bold ${ratingTone(ratingOf(pom))}`}>{ratingOf(pom).toFixed(1)}</span></div>}
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {halftime && <button type="button" onClick={() => openDrawer()} className={btnGhost}><Repeat className="h-4 w-4" />Taktika a střídání</button>}
                  {halftime && <button type="button" onClick={() => setMatch((m) => ({ ...m, status: 'live', paused: false, freeze: false }))} className={btnPrimary}><Play className="h-4 w-4" />Zahájit 2. poločas</button>}
                  {finished && <button type="button" onClick={onFinish} className={btnPrimary}><Check className="h-4 w-4" />Pokračovat</button>}
                </div>
              </div>
            </div>
          )}
          {/* spodní část: TV titulek + lišta sestavy od postranní čáry */}
          <div className="absolute inset-x-0 bottom-0 space-y-1.5 p-2 sm:space-y-2 sm:p-3">
            {/* upozornění a stavy */}
            <div className="flex flex-col items-center gap-1.5 px-1">
              {match.alert && !finished && (
                <div className="pointer-events-auto flex max-w-lg items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/90 px-3 py-2 text-sm font-semibold text-slate-950 shadow-lg">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="flex-1">{match.alert.text}</span>
                  <button type="button" onClick={() => openDrawer((U.onPitch.find((e) => e.injured && !e.sentOff) || {}).id || null)} className="rounded-md bg-slate-950/15 px-2 py-0.5 text-xs font-bold hover:bg-slate-950/25">Střídat</button>
                  <button type="button" onClick={() => setMatch((m) => ({ ...m, alert: null }))} aria-label="Skrýt upozornění"><X className="h-4 w-4" /></button>
                </div>
              )}
              {note3d && <div className="pointer-events-auto flex max-w-lg items-start gap-2 rounded-xl bg-slate-950/85 px-3 py-2 text-xs text-amber-200 ring-1 ring-amber-500/40">{note3d}<button type="button" onClick={() => setNote3d(null)} aria-label="Zavřít"><X className="h-3.5 w-3.5" /></button></div>}
              {live && !running && !drawer && <span className="rounded-full bg-amber-400/95 px-3 py-1 text-xs font-bold text-slate-950 shadow">POZASTAVENO</span>}
            </div>
            <TvCaption cap={cap} />
            <div className="flex flex-col gap-1.5 xl:flex-row xl:items-stretch xl:gap-2">
              <div className="fm-glass fm-hud-scroll pointer-events-auto flex min-w-0 flex-1 gap-1 overflow-x-auto rounded-xl p-1" role="list" aria-label="Hráči na hřišti">
                {players.map((e) => {
                  const r = ratingOf(e);
                  return (
                    <button key={e.id} type="button" role="listitem" disabled={finished} onClick={() => openDrawer(e.sentOff ? null : e.id)} title={`${e.name} · kondice ${Math.round(e.fitness)} % · hodnocení ${r.toFixed(1)}`} className={`flex min-w-[60px] max-w-[96px] flex-1 flex-col items-center gap-0.5 rounded-lg px-1 py-1 transition-colors hover:bg-white/10 ${e.sentOff ? 'opacity-40' : ''}`}>
                      <div className="relative">
                        <FitRing fit={e.fitness} num={e.num || '–'} bg={userKit(e)} />
                        {e.yellow > 0 && !e.sentOff && <span className="absolute -right-0.5 top-0 h-2.5 w-2 rounded-[2px] bg-yellow-400 ring-1 ring-slate-950" />}
                        {e.sentOff && <span className="absolute -right-0.5 top-0 h-2.5 w-2 rounded-[2px] bg-rose-500 ring-1 ring-slate-950" />}
                        {e.injured && <HeartPulse className="absolute -left-1 top-0 h-3 w-3 text-rose-400" />}
                      </div>
                      <span className="w-full truncate text-center text-[11px] font-semibold leading-tight text-white">{surname(e.name)}</span>
                      <span className={`rounded px-1 text-[11px] font-bold leading-4 tabular-nums ${ratingTone(r)}`}>{r.toFixed(1)}</span>
                    </button>
                  );
                })}
              </div>
              <div className="fm-glass pointer-events-auto flex shrink-0 flex-row items-stretch gap-1 rounded-xl p-1 xl:w-[236px] xl:flex-col">
                <button type="button" disabled={finished} onClick={() => openDrawer()} className="fm-acc-bg flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold disabled:opacity-50 sm:text-sm xl:flex-none"><SlidersHorizontal className="h-4 w-4" />Taktika a střídání</button>
                <div className="flex flex-[1.6] gap-1 xl:flex-none">
                  {Object.entries(SHOUTS).map(([k, S]) => {
                    const Icon = SHOUT_ICONS[k]; const on = myShout && myShout.k === k;
                    return (
                      <button key={k} type="button" disabled={!live || !!myShout} onClick={() => shout(k)} title={`${S.label}: ${S.desc}`} className={`flex flex-1 flex-col items-center gap-0.5 rounded-lg px-1 py-1 text-[10px] font-bold leading-tight transition-colors disabled:cursor-not-allowed sm:text-[11px] ${on ? 'bg-amber-400 text-slate-950' : 'bg-white/5 text-slate-100 hover:bg-white/10 disabled:opacity-45'}`}>
                        <Icon className="h-3.5 w-3.5" />{S.label}{on && <span className="tabular-nums">{myShout.until - tk}′</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
        {drawer && <TacticalOverlay match={match} preset={drawer.presetOut} onCancel={closeDrawer} onConfirm={confirmPlan} game={game} act={act} />}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 text-xs text-slate-400">
        <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: kits.home[0] }} />{H.nick} útočí {use3d ? 'zleva doprava (z pohledu TV kamery)' : 'zleva doprava'} · <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: kits.away[0] }} />{A.nick}</span>
        <span>{(SIM_MODES.find((x) => x.id === vmode) || SIM_MODES[0]).hint}</span>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <section className={`${cardCls} p-4 lg:col-span-7`}>
          <SectionTitle icon={Newspaper} right={<label className="flex items-center gap-2 text-xs text-slate-400"><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="h-4 w-4 accent-emerald-500" />Celý komentář</label>}>Živý komentář</SectionTitle>
          <div className="fm-scroll space-y-1.5 overflow-y-auto pr-1" style={{ maxHeight: 640 }}>
            {events.map((e) => {
              const s = EVENT_STYLE[e.kind] || EVENT_STYLE.play;
              const Icon = s.icon;
              return (
                <div key={e.id} className={`flex items-start gap-2.5 rounded-lg border px-2.5 py-2 text-sm ${s.row}`}>
                  <span className="fm-display w-11 shrink-0 text-right font-bold tabular-nums text-slate-400">{evClock(e)}</span>
                  <span className="mt-0.5 grid w-4 shrink-0 place-items-center">
                    {s.card ? <span className={`inline-block h-4 w-3 rounded-sm ${s.card}`} /> : Icon ? <Icon className={`h-4 w-4 ${s.cls}`} /> : <span className={`h-1.5 w-1.5 rounded-full ${e.side === 'home' ? 'bg-emerald-400/60' : e.side === 'away' ? 'bg-sky-400/60' : 'bg-slate-500'}`} />}
                  </span>
                  <span className={`${e.kind === 'goal' ? 'font-bold text-white' : e.kind === 'play' ? 'text-slate-400' : 'text-slate-200'}`}>{e.text}</span>
                </div>
              );
            })}
          </div>
        </section>

        <div className="space-y-4 lg:col-span-5">
          <section className={`${cardCls} p-4`}>
            <SectionTitle icon={Activity} right={<span className="flex gap-3 text-xs"><span className="text-emerald-300">{H.short}</span><span className="text-sky-300">{A.short}</span></span>}>Statistiky</SectionTitle>
            <div className="mb-3 grid grid-cols-2 gap-x-4 text-xs">
              {['home', 'away'].map((side) => (
                <div key={side} className={`space-y-0.5 ${side === 'away' ? 'text-right' : ''}`}>
                  {match.goals.filter((g) => g.side === side).map((g, i) => <div key={i} className="text-slate-300"><CircleDot className="mr-1 inline h-3 w-3 text-emerald-400" />{g.name} {g.extra ? `${g.minute}+${g.extra}` : g.minute}′{g.pen ? ' (pen.)' : ''}</div>)}
                  {[...match.teams[side].onPitch, ...match.teams[side].out].filter((e) => e.sentOff).map((e) => <div key={e.id} className="text-rose-300"><span className="mr-1 inline-block h-3 w-2 rounded-sm bg-rose-500 align-middle" />{e.name}</div>)}
                </div>
              ))}
            </div>
            <div className="space-y-3">
              <StatCompare label="Očekávané góly (xG)" h={Math.round((st.home.xg || 0) * 100) / 100} a={Math.round((st.away.xg || 0) * 100) / 100} />
              <StatCompare label="Držení míče" h={st.home.poss} a={st.away.poss} pct />
              <StatCompare label="Střely celkem" h={st.home.shots} a={st.away.shots} />
              <StatCompare label="Střely na branku" h={st.home.onTarget} a={st.away.onTarget} />
              <StatCompare label="Rohové kopy" h={st.home.corners} a={st.away.corners} />
              <StatCompare label="Fauly" h={st.home.fouls} a={st.away.fouls} />
              <StatCompare label="Žluté karty" h={st.home.yellow} a={st.away.yellow} />
              <StatCompare label="Červené karty" h={st.home.red} a={st.away.red} />
            </div>
          </section>

          <section id="match-panel" className={`${cardCls} scroll-mt-24 p-4`}>
            <SectionTitle icon={SlidersHorizontal} right={<span className={`rounded-md px-2 py-0.5 text-xs font-bold ${U.subs >= (U.maxSubs || MAX_SUBS) ? 'bg-rose-500/15 text-rose-300' : 'bg-emerald-500/15 text-emerald-300'}`}>Zbývající střídání: {(U.maxSubs || MAX_SUBS) - U.subs}/{U.maxSubs || MAX_SUBS}</span>}>Taktika a střídání</SectionTitle>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {[['Rozestavení', formationLabel(U.formation)], ['Mentalita', mentalityLabel(U.style)], ['Tempo hry', nearestOpt(TEMPO_OPTS, 'tempo', tacOf(U).tempo).label], ['Výška presinku', nearestOpt(PRESS_OPTS, 'press', tacOf(U).press).label]].map(([l, v]) => (
                <div key={l} className="rounded-lg bg-slate-950/50 px-3 py-2"><div className="text-xs text-slate-400">{l}</div><div className="font-bold text-white">{v}</div></div>
              ))}
            </div>
            <button type="button" disabled={finished} onClick={() => openDrawer()} className={`${btnPrimary} mt-3 w-full`}><SlidersHorizontal className="h-4 w-4" />Otevřít taktické okno</button>
          </section>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   LIGA A ROZPIS
   ========================================================================== */

function leagueRoundsView(game, lg) {
  if (lg === userLeague(game)) return game.fixtures;
  const L = game.leagues[lg];
  return pairingsFor(game, lg).map((round, r) => round.map(([home, away], i) => {
    const res = resAt(L.res[r], i);
    return { id: `${lg}-${r}-${i}`, home, away, played: !!res, hg: res ? res[0] : null, ag: res ? res[1] : null, scorers: [] };
  }));
}

function NameEditor({ value, onSave }) {
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState(value);
  if (!edit) {
    return (
      <span className="group inline-flex min-w-0 items-center gap-1.5">
        <span className="truncate">{value}</span>
        <button type="button" onClick={(e) => { e.stopPropagation(); setV(value); setEdit(true); }} className="shrink-0 rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-emerald-300" aria-label={`Upravit jméno ${value}`}><Pencil className="h-3.5 w-3.5" /></button>
      </span>
    );
  }
  const save = () => { const t = v.trim().replace(/\s+/g, ' '); if (t && t !== value) onSave(t.slice(0, 40)); setEdit(false); };
  return (
    <span className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} role="presentation">
      <input autoFocus value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEdit(false); }} maxLength={40} className="w-44 rounded-md border border-emerald-500/60 bg-slate-950 px-2 py-0.5 text-sm text-white focus:outline-none" />
      <button type="button" onClick={save} className="rounded p-1 text-emerald-300 hover:bg-slate-800" aria-label="Uložit jméno"><Check className="h-3.5 w-3.5" /></button>
      <button type="button" onClick={() => setEdit(false)} className="rounded p-1 text-slate-400 hover:bg-slate-800" aria-label="Zrušit"><X className="h-3.5 w-3.5" /></button>
    </span>
  );
}

function renamePlayer(g, clubId, playerId, name) {
  const p = (g.players[clubId] || []).find((x) => x.id === playerId);
  if (!p) return { error: 'Hráč nenalezen.' };
  p.name = name;
  return { ok: `Jméno změněno na ${name}.` };
}

function ClubModal({ game, clubId, onClose, act }) {
  const [profile, setProfile] = useState(null);
  const c = CLUB_BY_ID[clubId];
  const info = game.clubs[clubId] || { lg: null };
  const L = info.lg ? LEAGUE_BY_ID[info.lg] : { full: `${countryName(c.country || '')} · evropský klub` };
  const squad = game.players[clubId] ? [...game.players[clubId]].sort((a, b) => POS_ORDER[a.pos] - POS_ORDER[b.pos] || b.ovr - a.ovr) : null;
  return (
    <Modal title={c.name} onClose={onClose} wide>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <ClubBadge club={c} size="lg" />
        <div className="text-sm text-slate-300">
          <div>{L.full}{c.region ? ` · ${REGION_NAMES[c.region]}` : c.world && info.lg ? ` · ${countryName(c.country)}` : ''}</div>
          <div className="text-slate-400">{c.stadium.startsWith('hřiště') || c.genStadium ? 'Domácí hřiště klubu' : c.stadium} · síla týmu {Math.round(clubStrength(game, clubId))}{RESERVE_PARENT[clubId] && game.clubs[RESERVE_PARENT[clubId]] ? ` · rezerva klubu ${CLUB_BY_ID[RESERVE_PARENT[clubId]].name}` : ''}</div>
        </div>
      </div>
      {!squad ? (
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-sm text-slate-400">
          <p>Zápasy tohoto klubu se zatím počítají podle celkové síly týmu – podrobně se sleduje jen tvoje soutěž a 1. a 2. liga tvé země.{WORLD_STARS[clubId] || EURO_SQUADS[clubId] || REAL_SQUADS[clubId] ? ' Klub má v databázi skutečné hráče.' : ''}</p>
          {act && <button type="button" onClick={() => act((g) => { materializeClub(g, clubId, allNames(g)); })} className={`${btnGhost} mt-3`}><Users className="h-4 w-4" />Načíst soupisku</button>}
        </div>
      ) : (
        <div className="fm-scroll max-h-96 overflow-y-auto pr-1">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-800"><tr><th className={thCls}>Poz.</th><th className={thCls}>Hráč</th><th className={`${thCls} text-right`}>Věk</th><th className={`${thCls} text-right`}>OVR</th><th className={`${thCls} text-right`}>Góly</th></tr></thead>
            <tbody className="divide-y divide-slate-800/70">
              {squad.map((p) => (
                <tr key={p.id}>
                  <td className={tdCls}><PosKeyCell p={p} /></td>
                  <td className={`${tdCls} max-w-0 text-slate-100`}><span className="inline-flex max-w-full items-center gap-1"><button type="button" onClick={() => setProfile(p.id)} className="shrink-0 rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-sky-300" aria-label={`Profil hráče ${p.name}`}><Info className="h-3.5 w-3.5" /></button><NameEditor value={p.name} onSave={(n) => act((g) => renamePlayer(g, clubId, p.id, n))} /></span>{p.nat !== 'CZE' && <span className="ml-1.5 text-xs text-slate-500">{p.nat}</span>}{profile === p.id && <PlayerModal player={p} clubName={c.name} onClose={() => setProfile(null)} />}</td>
                  <td className={`${tdCls} text-right tabular-nums text-slate-400`}>{p.age}</td>
                  <td className={`${tdCls} text-right font-bold tabular-nums ${ovrTone(p.ovr)}`}>{p.ovr}</td>
                  <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{p.goals}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}

function ReserveRow({ p, toB, onMove, locked, onProfile }) {
  const [lo, hi] = paEstimate(p);
  const talent = p.age <= 21 && hi - p.ovr >= 8;
  return (
    <tr className={`hover:bg-slate-800/40 ${!isAvailable(p) ? 'opacity-60' : ''}`}>
      <td className={tdCls}><PosKeyCell p={p} /></td>
      <td className={`${tdCls} w-full max-w-0`} style={{ minWidth: 150 }}>
        <button type="button" onClick={onProfile} className="block max-w-full truncate text-left font-semibold text-white hover:text-sky-300">{talent && <Star className="mr-1 inline h-3.5 w-3.5 text-fuchsia-300" />}{p.name}</button>
        <div className="truncate text-xs text-slate-500">{p.apps || 0} záp. A · {p.bapps || 0} záp. B{p.bgoals ? ` · ${p.bgoals} g. B` : ''}{p.injury > 0 ? ` · zraněn ${injShort(p)}` : ''}</div>
      </td>
      <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{p.age}</td>
      <td className={`${tdCls} text-right font-bold tabular-nums ${ovrTone(p.ovr)}`}>{p.ovr}</td>
      <td className={`${tdCls} whitespace-nowrap text-right text-xs tabular-nums text-fuchsia-300`}>{lo === hi ? lo : `${lo}–${hi}`}</td>
      <td className={`${tdCls} w-24`}><FitnessCell value={p.fitness} /></td>
      <td className={`${tdCls} text-right`}>
        <button type="button" disabled={locked} onClick={onMove} className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-bold disabled:opacity-30 ${toB ? 'border border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'}`}>
          {toB ? <><ArrowDown className="h-3.5 w-3.5" />Do B</> : <><ArrowUp className="h-3.5 w-3.5" />Do A</>}
        </button>
      </td>
    </tr>
  );
}

function ReserveScreen({ game, act, locked }) {
  const [profile, setProfile] = useState(null);
  const [onlyTalents, setOnlyTalents] = useState(false);
  const rid = game.reserveId;
  if (!rid || !game.players[rid] || !game.clubs[rid]) {
    return (
      <section className={`${cardCls} p-8 text-center`}>
        <Repeat className="mx-auto h-10 w-10 text-slate-600" />
        <h2 className="fm-display mt-3 text-2xl font-bold text-white">Klub nemá rezervní tým</h2>
        <p className="mx-auto mt-1 max-w-xl text-sm text-slate-400">{CLUB_BY_ID[game.clubId].name} v současné pyramidě nemá B-tým. Rezervní týmy mají například Sparta, Slavia, Plzeň, Baník, Jablonec, Mladá Boleslav, Pardubice, Teplice, Liberec, Hradec Králové, Sigma, Slovácko, Zlín, Karviná nebo brněnské kluby.</p>
      </section>
    );
  }
  const rc = CLUB_BY_ID[rid];
  const rlg = game.clubs[rid].lg;
  const RL = LEAGUE_BY_ID[rlg];
  const table = computeTable(game, rlg);
  const row = table.find((r) => r.id === rid);
  const results = leagueRoundsView(game, rlg).flat().filter((f) => f.played && (f.home === rid || f.away === rid)).slice(-5).reverse();
  const sortP = (list) => [...list].sort((a, b) => POS_ORDER[a.pos] - POS_ORDER[b.pos] || b.ovr - a.ovr);
  const filt = (list) => (onlyTalents ? list.filter((p) => p.age <= 21 && paEstimate(p)[1] - p.ovr >= 8) : list);
  const A = filt(sortP(game.players[game.clubId]));
  const B = filt(sortP(game.players[rid]));
  const all = [...game.players[game.clubId], ...game.players[rid]];
  const prof = profile && all.find((p) => p.id === profile);
  const head = (
    <thead className="border-b border-slate-800"><tr><th className={thCls}>Poz.</th><th className={thCls}>Hráč</th><th className={`${thCls} text-right`}>Věk</th><th className={`${thCls} text-right`}>CA</th><th className={`${thCls} text-right`}>PA</th><th className={thCls}>Kondice</th><th className={`${thCls} text-right`}>Přesun</th></tr></thead>
  );
  return (
    <div className="space-y-4">
      <section className={`${cardCls} flex flex-wrap items-center gap-4 p-4`}>
        <ClubBadge club={rc} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="fm-display text-2xl font-bold text-white">{rc.name}</div>
          <div className="text-sm text-slate-400">{RL.full}{row ? ` · ${row.pos}. místo, ${row.pts} b. (${row.w}V ${row.d}R ${row.l}P)` : ''} · síla {Math.round(clubStrength(game, rid))}</div>
          <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
            {results.map((f) => { const home = f.home === rid; const gf = home ? f.hg : f.ag; const ga = home ? f.ag : f.hg; return <span key={f.id} className={`rounded-md px-1.5 py-0.5 font-semibold ${gf > ga ? 'bg-emerald-500/15 text-emerald-300' : gf < ga ? 'bg-rose-500/15 text-rose-300' : 'bg-slate-700/60 text-slate-300'}`}>{CLUB_BY_ID[home ? f.away : f.home].short} {gf}:{ga}</span>; })}
            {!results.length && <span className="text-slate-500">B-tým zatím v této sezóně nehrál.</span>}
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" checked={onlyTalents} onChange={(e) => setOnlyTalents(e.target.checked)} className="h-4 w-4 accent-fuchsia-500" />Jen talenty s vysokým potenciálem</label>
      </section>
      <p className="text-sm text-slate-400">B-tým hraje svou soutěž automaticky na pozadí. Hráči, kteří v něm nastupují, sbírají starty, udržují si morálku a mladí talenty (<Star className="inline h-3.5 w-3.5 text-fuchsia-300" />) rychleji naplňují potenciál. Hodí se i k rozehrání po zranění. Platy B-týmu jdou z klubové pokladny.</p>
      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
        <section className={`${cardCls} p-4`}>
          <SectionTitle icon={Shield} right={<span className="text-xs text-slate-400">{game.players[game.clubId].length} hráčů (min. {MIN_SQUAD}, max. {MAX_SQUAD})</span>}>A-tým</SectionTitle>
          <div className="fm-scroll overflow-x-auto"><table className="w-full text-sm" style={{ minWidth: 520 }}>{head}<tbody className="divide-y divide-slate-800/70">
            {A.map((p) => <ReserveRow key={p.id} p={p} toB locked={locked} onProfile={() => setProfile(p.id)} onMove={() => act((g) => moveToReserve(g, p.id))} />)}
          </tbody></table></div>
        </section>
        <section className={`${cardCls} p-4`}>
          <SectionTitle icon={Users} right={<span className="text-xs text-slate-400">{game.players[rid].length} hráčů</span>}>B-tým</SectionTitle>
          <div className="fm-scroll overflow-x-auto"><table className="w-full text-sm" style={{ minWidth: 520 }}>{head}<tbody className="divide-y divide-slate-800/70">
            {B.map((p) => <ReserveRow key={p.id} p={p} locked={locked} onProfile={() => setProfile(p.id)} onMove={() => act((g) => moveToFirst(g, p.id))} />)}
          </tbody></table></div>
        </section>
      </div>
      {prof && <PlayerModal game={game} act={act} player={prof} clubName={game.players[rid].some((x) => x.id === prof.id) ? `${rc.name}` : CLUB_BY_ID[game.clubId].name} onClose={() => setProfile(null)} />}
    </div>
  );
}

const ROUND_MONTH = [null, 'červenec', 'červenec', 'srpen', 'srpen', 'srpen', 'srpen', 'srpen', 'září', 'září', 'září', 'říjen', 'říjen', 'říjen', 'listopad', 'listopad', 'únor', 'únor', 'březen', 'březen', 'březen', 'březen', 'duben', 'duben', 'duben', 'duben', 'květen', 'květen', 'květen', 'květen', 'květen'];
const monthOf = (r, R) => ROUND_MONTH[clamp(Math.round((r * 30) / R), 1, 30)];
const stepShort = (s) => `${EURO_COMPS[stepComp(s)].abbr} · ${stepRnd(s) === 'LP' ? 'ligová fáze' : QROUND[stepRnd(s)].label}`;

function gapLabel(g, gap) {
  const R = roundsOf(g);
  if (gap === 0) return 'Letní příprava · před 1. kolem';
  if (gap === winterGap(g)) return `Zimní přestávka · po ${gap}. kole`;
  if (gap >= R) return 'Po posledním kole';
  return `Po ${gap}. kole · ${monthOf(gap, R)}`;
}

function SharpTag({ v }) {
  const val = v ?? 80;
  const si = sharpInfo(val);
  return <div className="mt-0.5 whitespace-nowrap text-xs text-slate-500" title="Zápasová kondice: roste odehranými zápasy (nejrychleji v přípravě), bez zápasů klesá.">záp. kondice <b className={`tabular-nums ${si.cls}`}>{Math.round(val)}%</b></div>;
}

function xiSharp(game) {
  const squad = game.players[game.clubId];
  const xi = game.lineup.map((id) => squad.find((p) => p.id === id)).filter(Boolean);
  return xi.length ? Math.round(xi.reduce((s, p) => s + (p.sh ?? 80), 0) / xi.length) : 0;
}

function PreseasonCard({ game, onPre }) {
  const P = game.pre;
  return (
    <section className={`${cardCls} overflow-hidden`}>
      <div className="flex items-center gap-2 border-b border-slate-800 bg-gradient-to-r from-amber-500/15 to-transparent px-5 py-3 text-sm font-semibold text-amber-200"><Sun className="h-4 w-4" />Letní příprava · pozvánka na turnaj</div>
      <div className="p-5">
        <div className="fm-display text-2xl font-bold text-white">{P.name}</div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {P.sf.map((pair, i) => (
            <div key={i} className="rounded-xl bg-slate-950/60 px-3 py-2">
              <div className="text-xs text-slate-500">{i + 1}. semifinále</div>
              <div className="mt-1 flex items-center gap-2 text-sm">
                <ClubBadge club={CLUB_BY_ID[pair[0]]} size="sm" /><span className={`truncate ${pair[0] === game.clubId ? 'font-bold text-white' : 'text-slate-200'}`}>{CLUB_BY_ID[pair[0]].nick}</span>
                <span className="text-slate-600">–</span>
                <ClubBadge club={CLUB_BY_ID[pair[1]]} size="sm" /><span className="truncate text-slate-200">{CLUB_BY_ID[pair[1]].nick}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {P.prize.map((v, i) => <span key={i} className="rounded-md bg-slate-800/80 px-2 py-1 text-slate-300">{i + 1}. místo <b className="text-emerald-300">{fmtMoney(v)}</b></span>)}
        </div>
        <p className="mt-3 text-sm text-slate-400">Dva zápasy před 1. ligovým kolem (semifinále a potom finále, nebo zápas o 3. místo). Hráči v nich nabírají zápasovou kondici zhruba dvakrát rychleji než v lize. Výsledky se nezapočítávají do statistik a střídat můžeš až 9 hráčů.</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-950/40 px-5 py-3">
        <span className="text-sm text-slate-400">Zápasová kondice základní sestavy: <b className={sharpInfo(xiSharp(game)).cls}>{xiSharp(game)} %</b></span>
        <div className="flex gap-2">
          <button type="button" onClick={() => onPre(false)} className={btnGhost}>Odmítnout</button>
          <button type="button" onClick={() => onPre(true)} className={btnPrimary}><Medal className="h-4 w-4" />Přihlásit se na turnaj</button>
        </div>
      </div>
    </section>
  );
}

const EXTRA_META = {
  cup: { icon: Star, chip: 'Evropské poháry', grad: 'from-indigo-500/20', txt: 'text-indigo-200', note: 'Evropský zápas se hraje mezi ligovými koly. Hráči po něm potřebují regeneraci.' },
  pre: { icon: Medal, chip: 'Přípravný turnaj', grad: 'from-amber-500/20', txt: 'text-amber-200', note: 'Přípravný turnaj: nezapočítává se do statistik, až 9 střídání a zápasová kondice roste zhruba dvakrát rychleji.' },
  fr: { icon: Handshake, chip: 'Přátelské utkání', grad: 'from-sky-500/20', txt: 'text-sky-200', note: 'Přátelák: bez dopadu na tabulku a statistiky, až 9 střídání, karty nemají dohru a riziko zranění je poloviční.' },
};

function ExtraMatchCard({ game, onPlay, playLabel }) {
  const q = dueExtra(game);
  if (!q) return null;
  const M = EXTRA_META[q.src];
  const Icon = M.icon;
  const club = CLUB_BY_ID[game.clubId]; const opp = CLUB_BY_ID[q.opp];
  const venue = q.neutral ? 'NEUTRÁLNĚ' : q.home ? 'DOMA' : 'VENKU';
  const sh = xiSharp(game);
  return (
    <section className={`${cardCls} overflow-hidden`}>
      <div className={`flex items-center justify-between gap-2 border-b border-slate-800 bg-gradient-to-r ${M.grad} to-transparent px-5 py-3`}>
        <div className={`flex min-w-0 items-center gap-2 text-sm font-semibold ${M.txt}`}><Icon className="h-4 w-4 shrink-0" /><span className="truncate">{q.label}</span></div>
        <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${q.neutral ? 'bg-amber-500/15 text-amber-300' : q.home ? 'bg-emerald-500/15 text-emerald-300' : 'bg-sky-500/15 text-sky-300'}`}>{venue}</span>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-6 p-5">
        <div className="flex items-center gap-3"><ClubBadge club={club} size="lg" /><div className="fm-display text-lg font-bold text-white">{club.name}</div></div>
        <div className="fm-display text-3xl font-bold text-slate-500">VS</div>
        <div className="flex items-center gap-3"><ClubBadge club={opp} size="lg" /><div><div className="fm-display text-lg font-bold text-white">{opp.name}</div><div className="text-xs text-slate-400">{opp.country || (game.clubs[q.opp] ? LEAGUE_BY_ID[game.clubs[q.opp].lg].short : 'CZE')} · síla {Math.round(clubStrength(game, q.opp))}</div></div></div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-950/40 px-5 py-4">
        <div className="max-w-md text-sm text-slate-400">{M.note} <span className="whitespace-nowrap">Zápasová kondice sestavy: <b className={sharpInfo(sh).cls}>{sh} %</b>.</span></div>
        <button type="button" onClick={onPlay} className={`${btnPrimary} px-6 py-3 text-base`}><Play className="h-5 w-5" />{playLabel}</button>
      </div>
    </section>
  );
}

function calendarRows(g) {
  const R = roundsOf(g);
  const rows = [];
  const U = g.cups ? g.cups.user : null;
  const cupItems = U ? [...U.log.map((l) => ({ ...l, played: true })), ...U.queue.map((q) => ({ ...q, played: false }))] : [];
  const reserved = cupReservedSlots(g);
  for (let gap = 0; gap <= R; gap++) {
    const ev = [];
    if (gap === 0 && g.pre && g.pre.season === g.season && g.pre.status !== 'declined') ev.push({ type: 'pre' });
    cupItems.filter((c) => c.after === gap).forEach((c, i) => ev.push({ type: 'cup', c, i }));
    (g.friendlies || []).filter((f) => f.after === gap).forEach((f) => ev.push({ type: 'fr', f }));
    ((g.academy && g.academy.tours) || []).filter((t) => t.season === g.season && t.after === gap).forEach((t) => ev.push({ type: 'yt', t }));
    rows.push({ kind: 'gap', gap, ev, cap: friendlyCapacity(g, gap), reserved: reserved.has(gap) && !cupItems.some((c) => c.after === gap) && gap >= g.round });
    if (gap < R) rows.push({ kind: 'round', r: gap + 1 });
  }
  return rows;
}

function ScoreChip({ home, hg, ag, userHome }) {
  const gf = userHome ? hg : ag; const ga = userHome ? ag : hg;
  const cls = gf > ga ? 'bg-emerald-500/20 text-emerald-300' : gf < ga ? 'bg-rose-500/20 text-rose-300' : 'bg-slate-700/60 text-slate-200';
  return <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-xs font-bold tabular-nums ${cls}`}>{hg}:{ag}</span>;
}

function UpcomingCard({ game, setTab }) {
  const rows = calendarRows(game);
  const items = [];
  rows.forEach((row) => {
    if (items.length >= 5) return;
    if (row.kind === 'round') {
      if (row.r <= game.round) return;
      const f = (game.fixtures[row.r - 1] || []).find((x) => x.home === game.clubId || x.away === game.clubId);
      items.push({ key: `r${row.r}`, icon: Trophy, title: f ? CLUB_BY_ID[f.home === game.clubId ? f.away : f.home].name : 'volné kolo', sub: `${row.r}. kolo · ${f ? (f.home === game.clubId ? 'doma' : 'venku') : ''}` });
      return;
    }
    if (row.gap < game.round) return;
    row.ev.forEach((e) => {
      if (e.type === 'cup' && !e.c.played) items.push({ key: `c${e.c.key}`, icon: Star, title: CLUB_BY_ID[e.c.opp].name, sub: e.c.label });
      if (e.type === 'fr' && !e.f.played) items.push({ key: e.f.key, icon: Handshake, title: CLUB_BY_ID[e.f.opp].name, sub: `Přátelák · ${e.f.home ? 'doma' : 'venku'}` });
      if (e.type === 'pre' && game.pre.status === 'accepted') game.pre.queue.forEach((q) => items.push({ key: `p${q.key}`, icon: Medal, title: CLUB_BY_ID[q.opp].name, sub: q.label }));
    });
  });
  return (
    <section className={`${cardCls} p-5`}>
      <SectionTitle icon={CalendarDays} right={<button type="button" onClick={() => setTab('kalendar')} className={btnGhost}><CalendarPlus className="h-4 w-4" />Kalendář a přáteláky</button>}>Nejbližší program</SectionTitle>
      <div className="space-y-1.5">
        {items.slice(0, 5).map((it) => {
          const Icon = it.icon;
          return (
            <div key={it.key} className="flex items-center gap-3 rounded-lg bg-slate-950/50 px-3 py-2 text-sm">
              <Icon className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="min-w-0 flex-1 truncate font-semibold text-slate-200">{it.title}</span>
              <span className="shrink-0 truncate text-xs text-slate-500" style={{ maxWidth: '55%' }}>{it.sub}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function CalendarScreen({ game, act, locked, onPlay, setTab }) {
  const [modal, setModal] = useState(null);
  const R = roundsOf(game);
  const rows = calendarRows(game);
  const freeGaps = rows.filter((r) => r.kind === 'gap' && r.cap > 0).map((r) => r.gap);
  const lg = userLeague(game);
  const P = game.pre && game.pre.season === game.season ? game.pre : null;
  const frs = (game.friendlies || []).filter((f) => f.season === game.season);
  const squad = game.players[game.clubId];
  const sorted = [...squad].sort((a, b) => (a.sh ?? 80) - (b.sh ?? 80));
  const due = dueExtra(game);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <section className={`${cardCls} min-w-0 p-4 lg:col-span-2`}>
        <SectionTitle icon={CalendarDays} right={<button type="button" disabled={!freeGaps.length || locked} onClick={() => setModal({ gap: freeGaps[0] })} className={btnPrimary}><CalendarPlus className="h-4 w-4" /><span className="hidden sm:inline">Domluvit přátelské utkání</span><span className="sm:hidden">Přátelák</span></button>}>Kalendář {seasonLabel(game.season)}</SectionTitle>
        <p className="mb-3 text-xs text-slate-500">{LEAGUE_BY_ID[lg].full} · {R} kol. Mezi ligovými koly jsou termíny pro poháry, přípravu a přátelská utkání. Ve volném termínu můžeš kdykoli vyzvat domácí nebo zahraniční klub.</p>
        <div className="space-y-1">
          {rows.map((row) => {
            if (row.kind === 'round') {
              const f = (game.fixtures[row.r - 1] || []).find((x) => x.home === game.clubId || x.away === game.clubId);
              const past = row.r <= game.round;
              const next = row.r === game.round + 1 && !due;
              const oppId = f ? (f.home === game.clubId ? f.away : f.home) : null;
              return (
                <div key={`r${row.r}`} className={`flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm ${next ? 'bg-emerald-500/10 ring-1 ring-emerald-500/40' : past ? 'opacity-60' : 'bg-slate-950/40'}`}>
                  <span className="w-14 shrink-0 text-xs font-bold text-slate-400">{row.r}. kolo</span>
                  {oppId ? <ClubBadge club={CLUB_BY_ID[oppId]} size="sm" /> : <span style={{ width: 26 }} />}
                  <span className="min-w-0 flex-1 truncate text-slate-200">{oppId ? CLUB_BY_ID[oppId].name : 'volné kolo'}<span className="ml-2 text-xs text-slate-500">{oppId ? (f.home === game.clubId ? 'doma' : 'venku') : ''}</span></span>
                  {f && f.played ? <ScoreChip hg={f.hg} ag={f.ag} userHome={f.home === game.clubId} /> : next ? <span className="shrink-0 rounded-md bg-emerald-500 px-1.5 py-0.5 text-xs font-bold text-slate-950">DALŠÍ</span> : <span className="hidden shrink-0 text-xs text-slate-600 sm:inline">{monthOf(row.r, R)}</span>}
                </div>
              );
            }
            const special = row.gap === 0 || row.gap === winterGap(game);
            const now = row.gap === game.round && !game.seasonOver;
            if (!row.ev.length && !row.reserved && !special && !(now && row.cap > 0)) {
              return row.cap > 0 && !locked ? (
                <div key={`g${row.gap}`} className="group flex justify-end px-3">
                  <button type="button" onClick={() => setModal({ gap: row.gap })} className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-slate-600 hover:bg-slate-800 hover:text-sky-300" aria-label={`Domluvit přátelák ${gapLabel(game, row.gap)}`}><Plus className="h-3 w-3" />přátelák</button>
                </div>
              ) : null;
            }
            return (
              <div key={`g${row.gap}`} className={`rounded-lg border px-3 py-2 ${now ? 'border-sky-500/50 bg-sky-500/5' : 'border-slate-800/80 bg-slate-950/20'} ${row.gap < game.round ? 'opacity-70' : ''}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                    {row.gap === 0 ? <Sun className="h-3.5 w-3.5 text-amber-300" /> : row.gap === winterGap(game) ? <Snowflake className="h-3.5 w-3.5 text-sky-300" /> : <Clock className="h-3.5 w-3.5" />}
                    {gapLabel(game, row.gap)}
                    {now && <span className="rounded bg-sky-500/20 px-1.5 text-sky-200">teď</span>}
                  </div>
                  {row.cap > 0 && !locked && <button type="button" onClick={() => setModal({ gap: row.gap })} className="flex items-center gap-1 rounded-md border border-slate-700 px-2 py-0.5 text-xs text-slate-300 hover:bg-slate-800"><Plus className="h-3 w-3" />Přátelák</button>}
                </div>
                {(row.ev.length > 0 || row.reserved) && (
                  <div className="mt-1.5 space-y-1">
                    {row.reserved && <div className="text-xs text-indigo-300/80">Termín rezervovaný pro evropské poháry</div>}
                    {row.ev.map((e, i) => {
                      if (e.type === 'pre') {
                        return (
                          <div key={`pre${i}`} className="flex flex-wrap items-center gap-2 text-sm">
                            <Medal className="h-4 w-4 text-amber-300" />
                            <span className="font-semibold text-slate-200">{P.name}</span>
                            {P.status === 'offer' && <span className="text-xs text-amber-300">pozvánka čeká na odpověď</span>}
                            {P.status === 'accepted' && <span className="text-xs text-slate-400">přihlášeno · {P.queue.length ? P.queue[0].label.split('· ')[1] : ''}</span>}
                            {P.status === 'done' && <span className="text-xs font-bold text-emerald-300">{P.place}. místo · {fmtMoney(P.prize[P.place - 1])}</span>}
                            {P.status === 'offer' && game.round === 0 && !locked && (
                              <span className="ml-auto flex gap-1">
                                <button type="button" onClick={() => act((g) => respondPre(g, false))} className="rounded-md border border-slate-700 px-2 py-0.5 text-xs text-slate-300 hover:bg-slate-800">Odmítnout</button>
                                <button type="button" onClick={() => act((g) => respondPre(g, true))} className="rounded-md bg-emerald-500 px-2 py-0.5 text-xs font-bold text-slate-950 hover:bg-emerald-400">Přihlásit se</button>
                              </span>
                            )}
                          </div>
                        );
                      }
                      if (e.type === 'cup') {
                        const c = e.c;
                        const uh = c.played ? c.home === game.clubId : c.home;
                        return (
                          <div key={`c${i}`} className="flex items-center gap-2 text-sm">
                            <Star className="h-4 w-4 shrink-0 text-indigo-300" />
                            <ClubBadge club={CLUB_BY_ID[c.opp || (c.home === game.clubId ? c.away : c.home)]} size="sm" />
                            <span className="min-w-0 flex-1 truncate text-slate-200">{CLUB_BY_ID[c.opp || (c.home === game.clubId ? c.away : c.home)].name}<span className="ml-2 text-xs text-slate-500">{c.label}</span></span>
                            {c.played ? <ScoreChip hg={c.hg} ag={c.ag} userHome={uh} /> : <span className="shrink-0 text-xs text-slate-500">{c.neutral ? 'neutrálně' : c.home ? 'doma' : 'venku'}</span>}
                          </div>
                        );
                      }
                      if (e.type === 'yt') {
                        const T = e.t;
                        return (
                          <div key={`yt${T.id}`} className="flex items-center gap-2 text-sm">
                            <Sprout className="h-4 w-4 shrink-0 text-lime-300" />
                            <span className="min-w-0 flex-1 truncate text-slate-200">{T.name}<span className="ml-2 text-xs text-slate-500">{T.cat} · {fmtDateCz(T.date, true)}</span></span>
                            {T.done ? <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-xs font-bold ${T.place === 1 ? 'bg-amber-400 text-slate-950' : 'bg-lime-500/15 text-lime-300'}`}>{T.place}. místo</span> : <span className="shrink-0 text-xs text-slate-500">dětský turnaj</span>}
                          </div>
                        );
                      }
                      const f = e.f;
                      return (
                        <div key={f.key} className="flex items-center gap-2 text-sm">
                          <Handshake className="h-4 w-4 shrink-0 text-sky-300" />
                          <ClubBadge club={CLUB_BY_ID[f.opp]} size="sm" />
                          <span className="min-w-0 flex-1 truncate text-slate-200">{CLUB_BY_ID[f.opp].name}<span className="ml-2 text-xs text-slate-500">přátelák · {f.home ? 'doma' : 'venku'}</span></span>
                          {f.played ? <ScoreChip hg={f.hg} ag={f.ag} userHome={f.home} /> : (
                            <button type="button" disabled={locked || (due && due.key === f.key && game.round === f.after && false)} onClick={() => act((g) => cancelFriendly(g, f.key))} className="shrink-0 rounded-md p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-300 disabled:opacity-30" title="Zrušit přátelák" aria-label={`Zrušit přátelák s ${CLUB_BY_ID[f.opp].name}`}><X className="h-3.5 w-3.5" /></button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
      <div className="min-w-0 space-y-4">
        {due && (
          <section className={`${cardCls} p-4`}>
            <SectionTitle icon={Play}>Na řadě je</SectionTitle>
            <div className="text-sm text-slate-300">{due.label}</div>
            <div className="mt-1 text-xs text-slate-500">soupeř {CLUB_BY_ID[due.opp].name} · {due.neutral ? 'neutrální hřiště' : due.home ? 'doma' : 'venku'}</div>
            <button type="button" onClick={onPlay} className={`${btnPrimary} mt-3 w-full`}><Play className="h-4 w-4" />Přejít k zápasu</button>
          </section>
        )}
        <section className={`${cardCls} p-4`}>
          <SectionTitle icon={Activity}>Zápasová kondice</SectionTitle>
          <p className="mb-3 text-xs text-slate-500">Zápasová kondice (rozehranost) zvyšuje výkon až o 12 % a zpomaluje únavu. Roste odehranými minutami: v přípravném turnaji asi +22 za zápas, v přáteláku +16, v lize a pohárech +10, v B-týmu +8. Hráči bez zápasů ztrácejí zhruba 3 body za kolo.</p>
          <div className="mb-2 flex items-center justify-between text-sm"><span className="text-slate-400">Základní sestava</span><b className={sharpInfo(xiSharp(game)).cls}>{xiSharp(game)} %</b></div>
          <div className="space-y-1">
            {sorted.slice(0, 6).map((p) => (
              <div key={p.id} className="flex items-center gap-2 text-xs">
                <PosBadge pos={p.pos} />
                <span className="min-w-0 flex-1 truncate text-slate-300">{p.name}</span>
                <span className={`tabular-nums font-bold ${sharpInfo(p.sh ?? 80).cls}`}>{Math.round(p.sh ?? 80)}%</span>
              </div>
            ))}
          </div>
          <div className="mt-2 text-xs text-slate-500">Nejméně rozehraní hráči – vhodní kandidáti pro přátelák.</div>
        </section>
        {P && (
          <section className={`${cardCls} p-4`}>
            <SectionTitle icon={Medal}>Přípravný turnaj</SectionTitle>
            <div className="text-sm font-semibold text-white">{P.name}</div>
            <div className="mt-2 space-y-1 text-xs text-slate-400">
              {P.sf.map((pair, i) => <div key={i}>{i + 1}. semifinále: {CLUB_BY_ID[pair[0]].nick} – {CLUB_BY_ID[pair[1]].nick}{P.res[`sf${i + 1}`] ? <b className="ml-1 text-slate-200">{P.res[`sf${i + 1}`].sa}:{P.res[`sf${i + 1}`].sb}{P.res[`sf${i + 1}`].note}</b> : ''}</div>)}
              {P.res.f && <div>Finále: {CLUB_BY_ID[P.res.f.a].nick} – {CLUB_BY_ID[P.res.f.b].nick} <b className="text-slate-200">{P.res.f.sa}:{P.res.f.sb}{P.res.f.note}</b></div>}
              {P.res.t && <div>O 3. místo: {CLUB_BY_ID[P.res.t.a].nick} – {CLUB_BY_ID[P.res.t.b].nick} <b className="text-slate-200">{P.res.t.sa}:{P.res.t.sb}{P.res.t.note}</b></div>}
            </div>
            <div className="mt-2 text-sm">{P.status === 'done' ? <span className="font-bold text-emerald-300">Konečné umístění: {P.place}. místo</span> : P.status === 'declined' ? <span className="text-slate-500">Účast odmítnuta</span> : P.status === 'accepted' ? <span className="text-sky-300">Přihlášeno – hraje se před 1. kolem</span> : <span className="text-amber-300">Čeká na tvoje rozhodnutí</span>}</div>
          </section>
        )}
        <section className={`${cardCls} p-4`}>
          <SectionTitle icon={Handshake}>Přátelská utkání</SectionTitle>
          {frs.length ? (
            <div className="space-y-1.5">
              {frs.map((f) => (
                <div key={f.key} className="flex items-center gap-2 rounded-lg bg-slate-950/50 px-2.5 py-1.5 text-sm">
                  <ClubBadge club={CLUB_BY_ID[f.opp]} size="sm" />
                  <div className="min-w-0 flex-1"><div className="truncate text-slate-200">{CLUB_BY_ID[f.opp].name}</div><div className="text-xs text-slate-500">{gapLabel(game, f.after)} · {f.home ? 'doma' : 'venku'}</div></div>
                  {f.played ? <ScoreChip hg={f.hg} ag={f.ag} userHome={f.home} /> : <span className={`text-xs tabular-nums ${f.money.net >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{f.money.net >= 0 ? '+' : ''}{fmtMoney(f.money.net)}</span>}
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-slate-500">Zatím žádné. Přátelák je ideální na otestování taktiky a rozehrání náhradníků bez rizika ztráty ligových bodů.</p>}
          <button type="button" disabled={!freeGaps.length || locked} onClick={() => setModal({ gap: freeGaps[0] })} className={`${btnGhost} mt-3 w-full`}><CalendarPlus className="h-4 w-4" />Domluvit přátelské utkání</button>
        </section>
      </div>
      {modal && <FriendlyModal game={game} gaps={freeGaps} initialGap={modal.gap} onClose={() => setModal(null)} onConfirm={(gap, opp, home) => { act((g) => scheduleFriendly(g, gap, opp, home)); setModal(null); }} />}
    </div>
  );
}

function FriendlyModal({ game, gaps, initialGap, onClose, onConfirm }) {
  const [gap, setGap] = useState(initialGap ?? gaps[0]);
  const [kind, setKind] = useState('dom');
  const [lg, setLg] = useState(userLeague(game));
  const [country, setCountry] = useState('vse');
  const [opp, setOpp] = useState(null);
  const [home, setHome] = useState('h');
  const our = clubStrength(game, game.clubId);
  const booked = new Set((game.friendlies || []).filter((f) => !f.played).map((f) => f.opp));
  const domList = (game.leagues[lg] ? game.leagues[lg].clubs : []).filter((id) => id !== game.clubId && id !== game.reserveId && RESERVE_PARENT[id] !== game.clubId);
  const uc = userNation(game);
  const countries = [...new Set([...COUNTRY_LIST, ...EURO_LIST.map((c) => c.country)])].filter((x) => x !== uc).sort((a, b) => countryName(a).localeCompare(countryName(b), 'cs'));
  const forList = country === 'vse' ? EURO_LIST.filter((c) => c.country !== uc).map((c) => c.id) : [...new Set([...Object.keys(game.clubs).filter((id) => clubNation(id) === country && !RESERVE_PARENT[id] && LEAGUE_BY_ID[game.clubs[id].lg].tier <= 2), ...EURO_LIST.filter((c) => c.country === country).map((c) => c.id)])];
  const list = (kind === 'dom' ? domList : forList).filter((id) => !booked.has(id)).map((id) => ({ id, s: clubStrength(game, id) })).sort((a, b) => b.s - a.s);
  const money = opp ? friendlyMoney(game, opp, home === 'h') : null;
  const selCls = 'w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-slate-100';
  return (
    <Modal
      title="Domluvit přátelské utkání"
      onClose={onClose}
      wide
      actions={(
        <>
          <button type="button" onClick={onClose} className={btnGhost}>Zrušit</button>
          <button type="button" disabled={!opp || gap === undefined} onClick={() => onConfirm(gap, opp, home === 'h')} className={btnPrimary}><Handshake className="h-4 w-4" />Domluvit zápas</button>
        </>
      )}
    >
      <div className="space-y-3">
        <label className="block text-xs font-semibold text-slate-400">Termín
          <select value={gap} onChange={(e) => setGap(+e.target.value)} className={`${selCls} mt-1`}>
            {gaps.map((x) => <option key={x} value={x}>{gapLabel(game, x)}</option>)}
          </select>
        </label>
        <Segmented options={[{ value: 'dom', label: 'Domácí kluby' }, { value: 'for', label: 'Zahraniční kluby' }]} value={kind} onChange={(v) => { setKind(v); setOpp(null); }} />
        {kind === 'dom' ? (
          <select value={lg} onChange={(e) => { setLg(e.target.value); setOpp(null); }} className={selCls} aria-label="Soutěž">
            {leaguesOf(userNation(game)).map((L) => <option key={L.id} value={L.id}>{L.full}</option>)}
          </select>
        ) : (
          <select value={country} onChange={(e) => { setCountry(e.target.value); setOpp(null); }} className={selCls} aria-label="Země">
            <option value="vse">Všechny země</option>
            {countries.map((c) => <option key={c} value={c}>{countryName(c)}</option>)}
          </select>
        )}
        <div className="fm-scroll overflow-y-auto rounded-xl border border-slate-800" style={{ maxHeight: 240 }}>
          {list.map(({ id, s }) => (
            <button key={id} type="button" onClick={() => setOpp(id)} className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm ${opp === id ? 'bg-emerald-500/15' : 'hover:bg-slate-800/60'}`}>
              <ClubBadge club={CLUB_BY_ID[id]} size="sm" />
              <span className={`min-w-0 flex-1 truncate ${opp === id ? 'font-bold text-white' : 'text-slate-200'}`}>{CLUB_BY_ID[id].name}</span>
              <span className="shrink-0 text-xs text-slate-500">{kind === 'for' ? countryName(clubNation(id)) : LEAGUE_BY_ID[game.clubs[id].lg].short}</span>
              <span className={`w-8 shrink-0 text-right text-xs font-bold tabular-nums ${s > our + 3 ? 'text-rose-300' : s < our - 3 ? 'text-emerald-300' : 'text-slate-300'}`}>{Math.round(s)}</span>
            </button>
          ))}
          {!list.length && <div className="p-3 text-sm text-slate-500">Žádný dostupný soupeř.</div>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1"><Segmented options={[{ value: 'h', label: 'Doma' }, { value: 'a', label: 'Venku' }]} value={home} onChange={setHome} /></div>
          {money && (
            <div className="text-right text-xs">
              {money.gate > 0 && <div className="text-slate-400">vstupné +{fmtMoney(money.gate)}</div>}
              {money.fee > 0 && <div className="text-rose-300">startovné soupeři −{fmtMoney(money.fee)}</div>}
              {money.fee < 0 && <div className="text-slate-400">odměna za účast +{fmtMoney(-money.fee)}</div>}
              <div className={`font-bold ${money.net >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>celkem {money.net >= 0 ? '+' : '−'}{fmtMoney(Math.abs(money.net))}</div>
            </div>
          )}
        </div>
        <p className="text-xs text-slate-500">Číslo vpravo je síla týmu (naše {Math.round(our)}). Přátelák se nezapočítává do tabulky ani statistik, karty nemají dohru, riziko zranění je poloviční a střídat můžeš až 9 hráčů. Silní soupeři si za příjezd řeknou o startovné.</p>
      </div>
    </Modal>
  );
}

function TieBox({ game, T, rank, onClub }) {
  const mine = T.a === game.clubId || T.b === game.clubId;
  const cz = [T.a, T.b].some((id) => isHome(game, id));
  const row = (id, score, win) => (
    <button type="button" disabled={!id} onClick={() => id && onClub(id)} className={`flex w-full items-center gap-1.5 px-2 py-1 text-left ${win ? 'font-bold text-white' : 'text-slate-400'} ${id ? 'hover:bg-slate-800/50' : ''}`}>
      {id ? <ClubBadge club={CLUB_BY_ID[id]} size="sm" /> : <span className="shrink-0 rounded bg-slate-800/80" style={{ width: 26, height: 29 }} />}
      <span className="min-w-0 flex-1 truncate text-xs">{id ? CLUB_BY_ID[id].nick : '—'}</span>
      {id && rank && rank[id] && <span className="text-xs text-slate-600">{rank[id]}.</span>}
      <span className="w-5 text-right text-xs tabular-nums">{T.done ? score : ''}</span>
    </button>
  );
  return (
    <div className={`overflow-hidden rounded-lg border ${mine ? 'border-emerald-400/70 bg-emerald-500/10' : cz ? 'border-sky-500/40 bg-slate-950/70' : 'border-slate-800 bg-slate-950/60'}`}>
      {row(T.a, T.sa, T.done && T.w === T.a)}
      <div className="border-t border-slate-800" />
      {row(T.b, T.sb, T.done && T.w === T.b)}
      {T.done && T.note && <div className="px-2 pb-1 text-right text-xs text-slate-500">po penaltách</div>}
    </div>
  );
}

function CupBracket({ game, k, onClub }) {
  const E = game.cups.comps[k];
  return (
    <div className="fm-scroll overflow-x-auto pb-2">
      <div className="flex gap-3" style={{ minWidth: 960 }}>
        {EURO_KO.map((S) => (
          <div key={S.id} className="flex flex-1 flex-col" style={{ minWidth: 176 }}>
            <div className="mb-2 text-center text-xs font-bold uppercase tracking-wide text-slate-400">{S.label}<div className="font-normal normal-case text-slate-600">{S.slots.length > 1 ? `po ${S.slots[0]}. a ${S.slots[1]}. kole` : EURO_COMPS[k].venue}</div></div>
            <div className="flex flex-1 flex-col justify-around gap-2" style={{ minHeight: 8 * 70 }}>
              {E.ko[S.id].map((T, i) => <TieBox key={i} game={game} T={T} rank={E.rank} onClub={onClub} />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CupTable({ game, k, onClub }) {
  const t = euroTableOf(game, k);
  return (
    <div className="fm-scroll overflow-auto" style={{ maxHeight: 880 }}>
      <table className="w-full text-sm" style={{ minWidth: 320 }}>
        <thead className="sticky top-0 border-b border-slate-800 bg-slate-900"><tr><th className={`${thCls} w-10`}>#</th><th className={thCls}>Klub</th><th className={`${thCls} text-right`}>Z</th><th className={`${thCls} hidden text-right sm:table-cell`}>V-R-P</th><th className={`${thCls} text-right`}>Skóre</th><th className={`${thCls} text-right`}>Body</th></tr></thead>
        <tbody className="divide-y divide-slate-800/70">
          {t.map((r) => {
            const c = CLUB_BY_ID[r.id]; const me = r.id === game.clubId; const cz = isHome(game, r.id);
            const zone = r.pos <= 8 ? 'bg-emerald-400' : r.pos <= 24 ? 'bg-sky-400' : 'bg-rose-500';
            return (
              <tr key={r.id} onClick={() => onClub(r.id)} className={`cursor-pointer ${me ? 'bg-emerald-500/10' : cz ? 'bg-sky-500/5 hover:bg-slate-800/40' : 'hover:bg-slate-800/40'}`}>
                <td className={tdCls}><div className="flex items-center gap-2"><span className={`h-5 w-1 rounded-full ${zone}`} /><span className="tabular-nums text-slate-300">{r.pos}.</span></div></td>
                <td className={`${tdCls} w-full max-w-0`}><div className="flex min-w-0 items-center gap-2"><ClubBadge club={c} size="sm" /><span className={`truncate ${me ? 'font-bold text-white' : cz ? 'font-semibold text-sky-200' : 'text-slate-200'}`}>{c.name}</span><span className="hidden shrink-0 text-xs text-slate-500 sm:inline">{c.country || 'CZE'}</span></div></td>
                <td className={`${tdCls} text-right tabular-nums text-slate-400`}>{r.p}</td>
                <td className={`${tdCls} hidden whitespace-nowrap text-right tabular-nums text-slate-400 sm:table-cell`}>{r.w}-{r.d}-{r.l}</td>
                <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{r.gf}:{r.ga}</td>
                <td className={`${tdCls} fm-display text-right text-lg font-bold tabular-nums text-white`}>{r.pts}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function PotsView({ game, ids, k }) {
  const Cdef = EURO_COMPS[k];
  const size = 36 / Cdef.pots;
  return (
    <div className={`grid gap-2 ${Cdef.pots === 4 ? 'sm:grid-cols-2 xl:grid-cols-4' : 'sm:grid-cols-2 xl:grid-cols-3'}`}>
      {Array.from({ length: Cdef.pots }, (_, p) => (
        <div key={p} className="rounded-xl bg-slate-950/50 p-2">
          <div className="mb-1 text-xs font-bold text-slate-400">{p + 1}. koš</div>
          {ids.slice(p * size, (p + 1) * size).map((id) => (
            <div key={id} className={`flex items-center gap-1.5 py-0.5 text-xs ${id === game.clubId ? 'font-bold text-emerald-300' : isHome(game, id) ? 'font-semibold text-sky-200' : 'text-slate-300'}`}>
              <span className="min-w-0 flex-1 truncate">{CLUB_BY_ID[id].nick}</span>
              <span className="shrink-0 text-slate-500">{cupNation(id)}</span>
              <span className="w-9 shrink-0 text-right tabular-nums text-slate-500">{cupCoef(game, id).toFixed(1)}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function EuroScreen({ game, act }) {
  const C = game.cups;
  const U = C ? C.user : null;
  const [sel, setSel] = useState((U && (U.comp || (U.step && stepComp(U.step)))) || 'LM');
  const [clubOpen, setClubOpen] = useState(null);
  const [showPots, setShowPots] = useState(false);
  if (!C) return null;
  const tabs = [...CUP_KEYS.map((k) => ({ value: k, label: EURO_COMPS[k].short })), { value: 'Q', label: 'Předkola' }];
  const E = sel !== 'Q' && C.drawn ? C.comps[sel] : null;
  const Cdef = sel !== 'Q' ? EURO_COMPS[sel] : null;
  const userHere = U && U.comp === sel;
  const status = !U || (!U.comp && !U.step) ? 'Letos bez evropských pohárů' : U.result ? `${U.comp ? EURO_COMPS[U.comp].short : 'Předkola'} · ${U.result === 'VÍTĚZ' ? 'VÍTĚZ SOUTĚŽE' : `konec: ${U.result}`}` : U.comp ? `${EURO_COMPS[U.comp].short} · ${C.drawn ? (CUP_STATE_LABEL[C.comps[U.comp].stage] || 'vyřazovací fáze') : 'čeká se na los ligové fáze'}` : `Předkola · ${stepLabel(U.step)}`;
  return (
    <div className="space-y-4">
      <section className={`${cardCls} flex flex-wrap items-center gap-4 overflow-hidden p-5`} style={{ backgroundImage: 'linear-gradient(90deg, rgba(99,102,241,0.18), transparent 60%)' }}>
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-indigo-500/20 text-indigo-200"><Star className="h-7 w-7" /></div>
        <div className="min-w-0 flex-1">
          <div className="fm-display text-2xl font-bold text-white sm:text-3xl">Evropské poháry {seasonLabel(C.season)}</div>
          <div className="text-sm text-indigo-200">{CLUB_BY_ID[game.clubId].nick}: {status}</div>
        </div>
        {U && U.earned > 0 && <div className="w-full text-sm sm:w-auto sm:text-right"><div className="text-slate-400">Vyděláno v pohárech</div><div className="fm-display text-2xl font-bold text-emerald-300">{fmtMoney(U.earned)}</div></div>}
      </section>
      <Segmented options={tabs} value={sel} onChange={setSel} />
      {sel === 'Q' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <section className={`${cardCls} p-4 lg:col-span-2`}>
            <SectionTitle icon={Flag}>Naši zástupci · {countryName(userNation(game))}</SectionTitle>
            {!C.czech.length && <p className="text-sm text-slate-400">{accessOf(userNation(game)) === 'X' ? 'Kluby z této země nehrají evropské poháry UEFA.' : 'Letos v pohárech nemáme žádného zástupce.'}</p>}
            <div className="space-y-3">
              {C.czech.map((id) => {
                const ent = C.entrants[id];
                const ties = C.quals.filter((t) => t.club === id);
                const destTxt = ent.dest === 'out' ? 'vyřazen v předkolech' : ent.dest ? `ligová fáze: ${EURO_COMPS[ent.dest].short}` : 'hraje předkola';
                return (
                  <div key={id} className={`rounded-xl border p-3 ${id === game.clubId ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-slate-800 bg-slate-950/40'}`}>
                    <div className="flex flex-wrap items-center gap-2">
                      <ClubBadge club={CLUB_BY_ID[id]} size="sm" />
                      <span className="font-semibold text-white">{CLUB_BY_ID[id].name}</span>
                      <span className="text-xs text-slate-500">start: {stepShort(ent.start)}</span>
                      <span className={`ml-auto rounded-md px-2 py-0.5 text-xs font-bold ${ent.dest === 'out' ? 'bg-rose-500/15 text-rose-300' : ent.dest ? 'bg-emerald-500/15 text-emerald-300' : 'bg-sky-500/15 text-sky-300'}`}>{destTxt}</span>
                    </div>
                    {ties.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {ties.map((t, i) => (
                          <div key={i} className="flex items-center gap-2 text-sm">
                            <span className="w-32 shrink-0 truncate text-xs text-slate-500">{stepShort(t.step)}</span>
                            <span className="min-w-0 flex-1 truncate text-slate-300">{CLUB_BY_ID[t.opp].name} <span className="text-xs text-slate-500">{cupNation(t.opp)}</span></span>
                            {t.done ? <b className={`shrink-0 tabular-nums ${t.w === id ? 'text-emerald-300' : 'text-rose-300'}`}>{t.sa}:{t.sb}{t.note}</b> : <span className="shrink-0 text-xs text-slate-500">po {t.slots[0]}. a {t.slots[1]}. kole</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
          <section className={`${cardCls} p-4`}>
            <SectionTitle icon={Info}>Přístupový klíč · {countryName(userNation(game))}</SectionTitle>
            {userNation(game) !== 'CZE' ? (
              <>
                <div className="space-y-1.5 text-sm text-slate-300">
                  {(ACCESS[accessOf(userNation(game))] || []).map((s, i) => <div key={i} className="flex gap-2"><b className="w-16 shrink-0 text-white">{i + 1}. místo</b><span>{stepLabel(s)}</span></div>)}
                  {!(ACCESS[accessOf(userNation(game))] || []).length && <div>Země nepatří do UEFA – kluby hrají jen domácí soutěže.</div>}
                </div>
                <p className="mt-3 text-xs text-slate-500">Zjednodušený přístupový klíč podle síly asociace. Ročník 2026/27 začíná skutečným složením ligových fází, od další sezóny rozhoduje konečné pořadí v nejvyšší lize. Los ligové fáze proběhne po {CUP_DRAW_AFTER}. ligovém kole.</p>
              </>
            ) : (<>
            <div className="space-y-1.5 text-sm text-slate-300">
              {[['1. místo', 'Liga mistrů – přímo ligová fáze'], ['2. místo', '3. předkolo LM (nemistrovská cesta), jistota ligové fáze EL'], ['3. místo', 'play-off Evropské ligy, jistota ligové fáze KL'], ['4. místo', '2. předkolo Evropské ligy'], ['5. místo', '2. předkolo Konferenční ligy']].map(([a, b]) => <div key={a} className="flex gap-2"><b className="w-16 shrink-0 text-white">{a}</b><span>{b}</span></div>)}
            </div>
            <p className="mt-3 text-xs text-slate-500">Česko je v žebříčku UEFA na 9. místě. Ročník 2026/27 začíná skutečným nasazením (Slavia v LM, Sparta v předkole LM, Plzeň v play-off EL, Hradec v předkole EL, Jablonec v předkole KL) a skutečnými koši ligových fází. Neúspěšné týmy padají do nižší soutěže stejně jako ve skutečnosti. Los ligové fáze proběhne po {CUP_DRAW_AFTER}. ligovém kole.</p>
            </>)}
          </section>
        </div>
      ) : !C.drawn ? (
        <section className={`${cardCls} p-4`}>
          <SectionTitle icon={Layers} right={<span className="text-xs text-slate-400">los po {CUP_DRAW_AFTER}. ligovém kole</span>}>{Cdef.name} · koše podle koeficientů</SectionTitle>
          <p className="mb-3 text-sm text-slate-400">{C.real ? 'Skutečné koše ročníku 2026/27. Pokud náš klub v předkolech dopadne jinak než ve skutečnosti, jeho místo převezme soupeř, se kterým hrál.' : 'Předběžné složení podle koeficientů UEFA. Zástupci naší země se doplní podle výsledků předkol.'} Každý tým odehraje {Cdef.lp} zápasů – {Cdef.pots === 4 ? 'dva soupeře z každého koše (jednoho doma, jednoho venku)' : 'jednoho soupeře z každého ze šesti košů'}; kluby ze stejné země se v ligové fázi nepotkají.</p>
          <PotsView game={game} ids={C.real ? C.fields[sel] : sortByCoef(game, C.fields[sel], sel === 'LM' ? (game.cupWinners || {}).LM : null)} k={sel} />
        </section>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <section className={`${cardCls} min-w-0 p-4 lg:col-span-2`}>
              <SectionTitle icon={Trophy} right={<span className="text-xs text-slate-400">{E.md >= Cdef.lp ? 'konečné pořadí' : `${E.md}/${Cdef.lp} kol`}</span>}>{Cdef.short} · ligová fáze</SectionTitle>
              <CupTable game={game} k={sel} onClub={setClubOpen} />
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-400">
                <span className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-emerald-400" />1.–8. přímo do osmifinále</span>
                <span className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-sky-400" />9.–24. play-off</span>
                <span className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-rose-500" />25.–36. konec</span>
              </div>
            </section>
            <div className="min-w-0 space-y-4">
              {userHere && (
                <section className={`${cardCls} p-4`}>
                  <SectionTitle icon={Calendar}>Naše zápasy</SectionTitle>
                  <div className="space-y-1.5">
                    {U.log.filter((l) => l.kind !== 'q').map((l, i) => {
                      const home = l.home === game.clubId;
                      return (
                        <div key={i} className="rounded-lg bg-slate-950/50 px-2.5 py-1.5 text-sm">
                          <div className="text-xs text-slate-500">{l.label}</div>
                          <div className="flex items-center justify-between gap-2"><span className="truncate text-slate-200">{CLUB_BY_ID[home ? l.away : l.home].name} ({home ? 'doma' : 'venku'})</span><ScoreChip hg={l.hg} ag={l.ag} userHome={home} /></div>
                        </div>
                      );
                    })}
                    {U.queue.map((q) => (
                      <div key={q.key} className="rounded-lg border border-dashed border-slate-700 px-2.5 py-1.5 text-sm">
                        <div className="text-xs text-slate-500">{q.label} · po {q.after}. ligovém kole</div>
                        <div className="truncate text-slate-300">{CLUB_BY_ID[q.opp].name} ({q.neutral ? 'neutrálně' : q.home ? 'doma' : 'venku'})</div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
              <section className={`${cardCls} p-4`}>
                <SectionTitle icon={Coins}>Odměny UEFA</SectionTitle>
                <div className="space-y-1 text-xs text-slate-300">
                  {[['Účast v ligové fázi', Cdef.part], ['Výhra / remíza', `${fmtMoney(Cdef.win)} / ${fmtMoney(Cdef.draw)}`], ['Bonus za umístění (1. místo)', Cdef.rank * 36], ['Play-off', Cdef.ko.po], ['Osmifinále', Cdef.ko.r16], ['Čtvrtfinále', Cdef.ko.qf], ['Semifinále', Cdef.ko.sf], ['Finále', Cdef.ko.f], ['Vítězství', Cdef.ko.champ]].map(([a, b]) => <div key={a} className="flex justify-between gap-2"><span className="text-slate-400">{a}</span><b className="tabular-nums">{typeof b === 'number' ? fmtMoney(b) : b}</b></div>)}
                </div>
              </section>
              <section className={`${cardCls} p-4`}>
                <button type="button" onClick={() => setShowPots(!showPots)} className="flex w-full items-center justify-between text-left"><span className="fm-display flex items-center gap-2 text-lg font-bold text-slate-100"><Layers className="h-5 w-5 text-emerald-400" />Koše losu</span><ChevronRight className={`h-4 w-4 text-slate-400 transition-transform ${showPots ? 'rotate-90' : ''}`} /></button>
                {showPots && <div className="mt-3"><PotsView game={game} ids={E.teams} k={sel} /></div>}
              </section>
            </div>
          </div>
          <section className={`${cardCls} p-4`}>
            <SectionTitle icon={Swords} right={E.champion ? <span className="flex items-center gap-1 rounded-lg bg-amber-400/15 px-2 py-1 text-sm font-bold text-amber-200"><Crown className="h-4 w-4" />{CLUB_BY_ID[E.champion].name}</span> : null}>Vyřazovací fáze · pavouk</SectionTitle>
            {E.ko ? <CupBracket game={game} k={sel} onClub={setClubOpen} /> : <p className="text-sm text-slate-400">Pavouk se sestaví po skončení ligové fáze: týmy na 1.–8. místě jdou přímo do osmifinále, 9.–24. místo hraje play-off (9.–10. proti 23.–24., 11.–12. proti 21.–22. atd.). Výše postavený tým hraje odvetu doma a nejlepší dva týmy se mohou potkat až ve finále.</p>}
          </section>
        </>
      )}
      {((game.cupChamps || []).length > 0 || (game.cupHist || []).length > 0) && (
        <section className={`${cardCls} p-4`}>
          <SectionTitle icon={Crown}>Historie</SectionTitle>
          <div className="fm-scroll overflow-x-auto">
            <table className="w-full text-sm" style={{ minWidth: 520 }}>
              <thead className="border-b border-slate-800"><tr><th className={thCls}>Sezóna</th>{CUP_KEYS.map((k) => <th key={k} className={thCls}>{EURO_COMPS[k].short}</th>)}<th className={thCls}>{CLUB_BY_ID[game.clubId].nick}</th></tr></thead>
              <tbody className="divide-y divide-slate-800/70">
                {(game.cupChamps || []).slice().reverse().map((h) => {
                  const mine = (game.cupHist || []).find((x) => x.season === h.season);
                  return <tr key={h.season}><td className={`${tdCls} text-slate-400`}>{seasonLabel(h.season)}</td>{CUP_KEYS.map((k) => <td key={k} className={`${tdCls} text-slate-200`}>{h[k] ? CLUB_BY_ID[h[k]].nick : '–'}</td>)}<td className={`${tdCls} text-slate-300`}>{mine ? `${EURO_COMPS[mine.comp] ? EURO_COMPS[mine.comp].abbr : ''} · ${mine.result}` : '–'}</td></tr>;
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {clubOpen && <ClubModal game={game} clubId={clubOpen} onClose={() => setClubOpen(null)} act={act} />}
    </div>
  );
}

function LeagueScreen({ game, table: userTable, act }) {
  const myLg = userLeague(game);
  const [lg, setLg] = useState(myLg);
  const L = LEAGUE_BY_ID[lg];
  const [tier, setTier] = useState(L.tier);
  const rounds = useMemo(() => leagueRoundsView(game, lg), [game, lg]);
  const [viewRound, setViewRound] = useState(Math.min(game.round, rounds.length - 1));
  const [clubOpen, setClubOpen] = useState(null);
  const table = lg === myLg ? userTable : computeTable(game, lg);
  const detailed = isDetailed(game, lg);
  const scorers = detailed ? topScorers(game, 10, lg) : [];
  const vr = clamp(viewRound, 0, rounds.length - 1);
  const round = rounds[vr] || [];
  const mine = lg === myLg;
  const myFixtures = mine ? game.fixtures.map((r, i) => ({ f: r.find((f) => f.home === game.clubId || f.away === game.clubId), i })).filter((x) => x.f) : [];
  const up = promoSpots(lg);
  const rel = relZone(lg);
  const euroN = L.country === 'CZE' ? 4 : (ACCESS[accessOf(L.country)] || []).length;
  const zone = (pos) => {
    if (L.tier === 1) return pos === 1 ? 'bg-amber-400' : pos <= euroN ? 'bg-sky-400' : pos > table.length - rel ? 'bg-rose-500' : 'bg-transparent';
    return pos <= up ? 'bg-fuchsia-400' : pos > table.length - rel ? 'bg-rose-500' : 'bg-transparent';
  };
  const pickLeague = (id) => { setLg(id); setTier(LEAGUE_BY_ID[id].tier); setViewRound(Math.min(game.round, pairingsFor(game, id).length - 1)); };
  const tierLeagues = LEAGUE_DEFS.filter((l) => l.tier === tier && l.country === L.country);
  const tiers = [...new Set(leaguesOf(L.country).map((l) => l.tier))].sort((a, b) => a - b);
  const pickCountry = (x) => pickLeague(x === LEAGUE_BY_ID[myLg].country ? myLg : topLeagueOf(x));
  return (
    <div className="space-y-4">
      <section className={`${cardCls} p-4`}>
        <div className="flex flex-wrap items-center gap-2">
          <Layers className="h-4 w-4 text-emerald-400" />
          <select value={L.country} onChange={(e) => pickCountry(e.target.value)} aria-label="Země" className="max-w-[11rem] rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm font-semibold text-slate-100">
            {COUNTRY_GROUPS.map((G) => <optgroup key={G.label} label={G.label}>{G.codes.map((x) => <option key={x} value={x}>{countryName(x)}{x === LEAGUE_BY_ID[myLg].country ? ' ★' : ''}</option>)}</optgroup>)}
          </select>
          {tiers.map((t) => (
            <button key={t} type="button" onClick={() => { setTier(t); pickLeague(t === LEAGUE_BY_ID[myLg].tier && L.country === LEAGUE_BY_ID[myLg].country ? myLg : leaguesOf(L.country).find((l) => l.tier === t).id); }} className={`rounded-lg px-2.5 py-1.5 text-sm font-semibold ${tier === t ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/50' : 'text-slate-300 hover:bg-slate-800'}`}>{tierName(L.country, t)}</button>
          ))}
          {!mine && <button type="button" onClick={() => pickLeague(myLg)} className={`${btnGhost} ml-auto`}><Shield className="h-4 w-4" />Moje soutěž</button>}
        </div>
        {tierLeagues.length > 1 && <GroupPicker leagues={tierLeagues} value={lg} onPick={pickLeague} myLg={myLg} className="mt-3" />}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className={`${cardCls} p-4 lg:col-span-2`}>
          <SectionTitle icon={Trophy} right={<span className="text-xs text-slate-400">Sezóna {seasonLabel(game.season)}</span>}>{L.full}</SectionTitle>
          <div className="fm-scroll overflow-x-auto">
            <table className="w-full text-sm" style={{ minWidth: 620 }}>
              <thead className="border-b border-slate-800">
                <tr>
                  <th className={`${thCls} w-10`}>#</th>
                  <th className={thCls}>Klub</th>
                  <th className={`${thCls} text-right`}>Z</th>
                  <th className={`${thCls} text-right`}>V</th>
                  <th className={`${thCls} text-right`}>R</th>
                  <th className={`${thCls} text-right`}>P</th>
                  <th className={`${thCls} text-right`}>Skóre</th>
                  <th className={`${thCls} text-right`}>+/−</th>
                  <th className={`${thCls} text-right`}>Body</th>
                  <th className={thCls}>Forma</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {table.map((r) => {
                  const c = CLUB_BY_ID[r.id];
                  const me = r.id === game.clubId;
                  return (
                    <tr key={r.id} onClick={() => setClubOpen(r.id)} className={`cursor-pointer ${me ? 'bg-emerald-500/10' : 'hover:bg-slate-800/40'}`}>
                      <td className={tdCls}><div className="flex items-center gap-2"><span className={`h-5 w-1 rounded-full ${zone(r.pos)}`} /><span className="tabular-nums text-slate-300">{r.pos}.</span></div></td>
                      <td className={tdCls}><div className="flex items-center gap-2"><ClubBadge club={c} size="sm" /><span className={`truncate ${me ? 'font-bold text-white' : 'text-slate-200'}`}>{c.name}</span></div></td>
                      <td className={`${tdCls} text-right tabular-nums text-slate-400`}>{r.p}</td>
                      <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{r.w}</td>
                      <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{r.d}</td>
                      <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{r.l}</td>
                      <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{r.gf}:{r.ga}</td>
                      <td className={`${tdCls} text-right tabular-nums ${r.gd > 0 ? 'text-emerald-300' : r.gd < 0 ? 'text-rose-300' : 'text-slate-400'}`}>{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
                      <td className={`${tdCls} fm-display text-right text-lg font-bold tabular-nums text-white`}>{r.pts}</td>
                      <td className={tdCls}><FormChips form={r.form} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-400">
            {L.tier === 1 ? (
              <>
                <span className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-amber-400" />Mistr ligy</span>
                {euroN > 0 && <span className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-sky-400" />Evropské poháry</span>}
              </>
            ) : <span className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-fuchsia-400" />Postup{RESERVE_PARENT && table.some((r) => RESERVE_PARENT[r.id]) ? ' (rezervy nemohou postoupit do soutěže svého A-týmu)' : ''}</span>}
            {rel > 0 ? <span className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-rose-500" />Sestupové pásmo{L.tier >= 3 && L.country === 'CZE' ? ' (počet sestupujících se řídí postupy a sestupy z vyšších soutěží)' : ''}</span> : <span>{LEAGUE_DEFS.some((x) => x.upTo === L.pool) ? 'Bez sestupu (uzavřená soutěž)' : 'Bez sestupu – nejnižší soutěž této země ve hře'}</span>}
            <span className="text-slate-500">Kliknutím na klub zobrazíš jeho kádr.</span>
          </div>
        </section>

        <section className={`${cardCls} p-4`}>
          <SectionTitle icon={Crown}>Nejlepší střelci</SectionTitle>
          {!detailed && <p className="text-sm text-slate-500">Statistiky hráčů se v této soutěži nesledují.</p>}
          {detailed && !scorers.length && <p className="text-sm text-slate-500">Zatím nepadl žádný gól.</p>}
          <ol className="space-y-1.5">
            {scorers.map((p, i) => (
              <li key={p.id} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${p.clubId === game.clubId ? 'bg-emerald-500/10' : ''}`}>
                <span className="w-5 text-right tabular-nums text-slate-500">{i + 1}.</span>
                <ClubBadge club={CLUB_BY_ID[p.clubId]} size="sm" />
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-slate-100">{p.name}</span><span className="text-xs text-slate-500">{p.assists} asist. · {p.apps} záp.</span></span>
                <span className="fm-display text-xl font-bold tabular-nums text-emerald-300">{p.goals}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className={`${cardCls} p-4 lg:col-span-2`}>
          <SectionTitle icon={Calendar} right={
            <div className="flex items-center gap-1">
              <button type="button" disabled={vr === 0} onClick={() => setViewRound(vr - 1)} className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-30" aria-label="Předchozí kolo"><ChevronLeft className="h-4 w-4" /></button>
              <span className="w-20 text-center text-sm font-semibold text-white">{vr + 1}. kolo</span>
              <button type="button" disabled={vr >= rounds.length - 1} onClick={() => setViewRound(vr + 1)} className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-30" aria-label="Další kolo"><ChevronRight className="h-4 w-4" /></button>
            </div>
          }>Rozpis kol</SectionTitle>
          <div className="grid gap-2 sm:grid-cols-2">
            {round.map((f) => {
              const me = f.home === game.clubId || f.away === game.clubId;
              return (
                <div key={f.id} className={`rounded-xl border p-3 ${me ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-slate-800 bg-slate-950/40'}`}>
                  <div className="flex items-center gap-2">
                    <ClubBadge club={CLUB_BY_ID[f.home]} size="sm" />
                    <span className="flex-1 truncate text-sm text-slate-200">{CLUB_BY_ID[f.home].name}</span>
                    <span className="fm-display w-6 text-right text-lg font-bold tabular-nums text-white">{f.played ? f.hg : '–'}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <ClubBadge club={CLUB_BY_ID[f.away]} size="sm" />
                    <span className="flex-1 truncate text-sm text-slate-200">{CLUB_BY_ID[f.away].name}</span>
                    <span className="fm-display w-6 text-right text-lg font-bold tabular-nums text-white">{f.played ? f.ag : '–'}</span>
                  </div>
                  {f.played && f.scorers.length > 0 && <div className="mt-2 border-t border-slate-800 pt-1.5 text-xs text-slate-500">{f.scorers.map((s) => `${surname(s.name)} ${s.minute}′${s.pen ? ' (pen.)' : ''}`).join(', ')}</div>}
                </div>
              );
            })}
          </div>
        </section>

        {mine ? (
          <section className={`${cardCls} p-4`}>
            <SectionTitle icon={Flag}>Naše zápasy</SectionTitle>
            <div className="fm-scroll space-y-1 overflow-y-auto pr-1" style={{ maxHeight: 520 }}>
              {myFixtures.map(({ f, i }) => {
                const home = f.home === game.clubId;
                const o = CLUB_BY_ID[home ? f.away : f.home];
                let r = null;
                if (f.played) { const gf = home ? f.hg : f.ag; const ga = home ? f.ag : f.hg; r = gf > ga ? 'V' : gf < ga ? 'P' : 'R'; }
                return (
                  <button key={f.id} type="button" onClick={() => setViewRound(i)} className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${i === game.round && !game.seasonOver ? 'bg-sky-500/10 ring-1 ring-sky-500/40' : 'hover:bg-slate-800/50'}`}>
                    <span className="w-6 text-xs tabular-nums text-slate-500">{i + 1}.</span>
                    <span className={`w-10 text-xs font-semibold ${home ? 'text-emerald-300' : 'text-sky-300'}`}>{home ? 'doma' : 'venku'}</span>
                    <span className="flex-1 truncate text-slate-200">{o.name}</span>
                    {f.played ? <><span className="fm-display font-bold tabular-nums text-white">{f.hg}:{f.ag}</span><FormChips form={[r]} /></> : <span className="text-xs text-slate-500">{i === game.round && !game.seasonOver ? 'na řadě' : '–'}</span>}
                  </button>
                );
              })}
            </div>
          </section>
        ) : (
          <section className={`${cardCls} p-4`}>
            <SectionTitle icon={Info}>O soutěži</SectionTitle>
            <div className="space-y-2 text-sm text-slate-300">
              <p>{L.full} · {game.leagues[lg].clubs.length} týmů · {rounds.length} kol.</p>
              <p className="text-slate-400">{L.tier === 1 ? (rel ? `Nejvyšší soutěž země ${countryName(L.country)}. ${rel === 1 ? 'Poslední tým sestupuje' : `Poslední ${rel} ${rel <= 4 ? 'týmy sestupují' : 'týmů sestupuje'}`} o soutěž níž.` : `Nejvyšší soutěž země ${countryName(L.country)} – uzavřená liga bez sestupu.`) : up ? `Nejlepší ${up === 1 ? 'tým postupuje' : `${up} ${up <= 4 ? 'týmy postupují' : 'týmů postupuje'}`} do vyšší soutěže.` : 'Uzavřená soutěž bez postupu.'}</p>
              {!detailed && <p className="text-slate-500">Zápasy této soutěže se simulují podle síly týmů, bez podrobných statistik hráčů.</p>}
            </div>
          </section>
        )}
      </div>
      {clubOpen && <ClubModal game={game} clubId={clubOpen} onClose={() => setClubOpen(null)} act={act} />}
    </div>
  );
}

/* ==========================================================================
   PŘESTUPY
   ========================================================================== */

/* ---- Přestupy → Skauting: skauti, vlastní zadání a reporty ---- */
const SC_PRICE = [0, 100000, 500000, 1000000, 3000000, 10000000, 30000000, 100000000, 300000000];
const SC_WAGE = [0, 2000, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000];
function ScoutingPanel({ game, act, locked }) {
  const S = game.scouting || { staff: [], tasks: [], reports: [], extra: 0 };
  const [goal, setGoal] = useState('mladez');
  const [f, setF] = useState({ pos: '', ageMin: 14, ageMax: 18, minCa: 0, minPa: 0, maxPrice: 0, maxWage: 0, src: 'vse', country: '', nat: '', weeks: 4 });
  const [rf, setRf] = useState('new');
  const [sel, setSel] = useState(null);
  useEscape(!!sel, () => setSel(null));
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const pickGoal = (k) => { setGoal(k); setF((x) => ({ ...x, ageMin: SC_GOALS[k].age[0], ageMax: SC_GOALS[k].age[1], minCa: 0, minPa: 0 })); };
  const busy = new Set(S.tasks.filter((t) => t.active).map((t) => t.scout));
  const free = S.staff.filter((x) => !busy.has(x.id)).length;
  const base = scoutStaffBase(game);
  const wageS = scoutWage(game);
  const xi = Math.round(xiAvg(game));
  const auto = goal === 'zaklad' ? `CA ≥ ${xi + 1}` : goal === 'rotace' ? `CA ${xi - 6}–${xi + 3}` : goal === 'mladez' ? `potenciál ≥ ${SC_GOALS.mladez.pa}` : 'bez omezení';
  const reps = S.reports.filter((r) => (rf === 'new' ? r.status === 'new' || r.status === 'seen' : rf === 'buy' ? (r.status === 'new' || r.status === 'seen') && r.rec.lvl === 2 : true));
  const nNew = S.reports.filter((r) => r.status === 'new' || r.status === 'seen').length;
  const cur = sel ? S.reports.find((r) => r.id === sel) : null;
  const scoutOf = (id) => S.staff.find((x) => x.id === id);
  const stars = (q) => Math.max(1, Math.min(5, Math.round((q - 0.4) * 10)));
  const inp = 'w-full rounded-lg border border-white/10 bg-slate-950 px-2 py-1.5 text-sm text-white';
  const lab = 'mb-0.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-400';
  const nats = [...new Set(['CZE', ...COUNTRY_LIST, ...Object.keys(CUP_NAMES).filter((k) => k !== 'MIX')])].sort((a, b) => natLabel(a).localeCompare(natLabel(b), 'cs'));
  const submit = () => act((g) => createScoutTask(g, { goal, ...f }));
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <div className="space-y-4 xl:col-span-4">
        <section className={`${cardCls} p-4`}>
          <SectionTitle icon={Search} right={<span className="text-xs text-slate-400">{free} z {S.staff.length} volných</span>}>Skautský tým</SectionTitle>
          <div className="space-y-1.5">
            {S.staff.map((x, i) => {
              const t = S.tasks.find((y) => y.active && y.scout === x.id);
              return (
                <div key={x.id} className="flex items-center gap-2 rounded-lg bg-black/20 px-2.5 py-1.5 text-sm">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-cyan-500/15 text-xs font-bold text-cyan-200">{initials(x.name)}</span>
                  <div className="min-w-0 flex-1"><div className="truncate font-semibold text-white">{x.name}{i >= base && <span className="ml-1.5 text-[10px] font-bold uppercase text-amber-300">najatý</span>}</div><div className="truncate text-xs text-slate-500">{t ? scoutTaskLabel(t) : 'volný – čeká na zadání'}</div></div>
                  <span className="shrink-0 text-xs tracking-tight text-amber-300" title={`Přesnost odhadů ${Math.round(x.q * 100)} %`}>{'★'.repeat(stars(x.q))}<span className="text-slate-600">{'★'.repeat(5 - stars(x.q))}</span></span>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={(S.extra || 0) >= 2} onClick={() => act((g) => hireScout(g, true))} className={btnGhost}><UserPlus className="h-4 w-4" />Najmout skauta ({fmtMoney(wageS)}/týden)</button>
            {(S.extra || 0) > 0 && <button type="button" onClick={() => act((g) => hireScout(g, false))} className={btnGhost}><UserMinus className="h-4 w-4" />Propustit</button>}
          </div>
          <p className="mt-2 text-xs text-slate-500">Klub platí {base} {plural(base, 'skauta', 'skauty', 'skautů')} podle úrovně soutěže, další dva můžeš najmout. Každý skaut zvládne jedno zadání a zhruba jednou za 1–2 týdny pošle report do Schránky.</p>
        </section>
        <section className={`${cardCls} p-4`} aria-label="Nové skautské zadání">
          <SectionTitle icon={Target}>Nové zadání</SectionTitle>
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-800 bg-slate-950/60 p-1" role="group" aria-label="Cíl zadání">
            {Object.entries(SC_GOALS).map(([k, x]) => <button key={k} type="button" aria-pressed={goal === k} onClick={() => pickGoal(k)} className={`rounded-lg px-2 py-1.5 text-xs font-semibold ${goal === k ? 'fm-acc-bg' : 'text-slate-300 hover:bg-white/5'}`}>{x.label}</button>)}
          </div>
          <p className="mt-1.5 text-xs text-slate-400">{SC_GOALS[goal].desc} Automaticky: {auto}.</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label><span className={lab}>Pozice</span><select className={inp} value={f.pos} onChange={(e) => set('pos', e.target.value)}><option value="">Všechny</option>{POSITIONS.map((p) => <option key={p} value={p}>{POS_PLURAL[p]}</option>)}</select></label>
            <label><span className={lab}>Zdroj</span><select className={inp} value={f.src} onChange={(e) => set('src', e.target.value)}>{Object.entries(SC_SRC).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label><span className={lab}>Věk od</span><input type="number" min={14} max={40} className={inp} value={f.ageMin} onChange={(e) => set('ageMin', +e.target.value)} /></label>
            <label><span className={lab}>Věk do</span><input type="number" min={14} max={40} className={inp} value={f.ageMax} onChange={(e) => set('ageMax', +e.target.value)} /></label>
            <label><span className={lab}>Min. CA (0 = auto)</span><input type="number" min={0} max={95} className={inp} value={f.minCa} onChange={(e) => set('minCa', +e.target.value)} /></label>
            <label><span className={lab}>Min. potenciál</span><input type="number" min={0} max={99} className={inp} value={f.minPa} onChange={(e) => set('minPa', +e.target.value)} /></label>
            <label><span className={lab}>Max. cena</span><select className={inp} value={f.maxPrice} onChange={(e) => set('maxPrice', +e.target.value)}>{SC_PRICE.map((v) => <option key={v} value={v}>{v ? fmtMoney(v) : 'Bez limitu'}</option>)}</select></label>
            <label><span className={lab}>Max. plat týdně</span><select className={inp} value={f.maxWage} onChange={(e) => set('maxWage', +e.target.value)}>{SC_WAGE.map((v) => <option key={v} value={v}>{v ? fmtMoney(v) : 'Bez limitu'}</option>)}</select></label>
            <label><span className={lab}>Země soutěže</span><select className={inp} value={f.country} onChange={(e) => set('country', e.target.value)}><option value="">Libovolná</option>{COUNTRY_LIST.map((c) => <option key={c} value={c}>{countryName(c)}</option>)}</select></label>
            <label><span className={lab}>Národnost</span><select className={inp} value={f.nat} onChange={(e) => set('nat', e.target.value)}><option value="">Libovolná</option>{nats.map((c) => <option key={c} value={c}>{natLabel(c)}</option>)}</select></label>
            <label className="col-span-2"><span className={lab}>Délka zadání</span><select className={inp} value={f.weeks} onChange={(e) => set('weeks', +e.target.value)}>{SC_DUR.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          </div>
          <button type="button" disabled={!free} onClick={submit} className={`${btnPrimary} mt-3 w-full`}><Search className="h-4 w-4" />{free ? 'Zadat skautovi' : 'Žádný volný skaut'}</button>
        </section>
      </div>
      <div className="space-y-4 xl:col-span-8">
        <section className={`${cardCls} p-4`}>
          <SectionTitle icon={Activity} right={<span className="text-xs text-slate-400">{S.tasks.filter((t) => t.active).length} aktivních</span>}>Zadání skautů</SectionTitle>
          {!S.tasks.length && <p className="py-4 text-center text-sm text-slate-500">Zatím žádné zadání. Vyber cíl a filtry vlevo a pošli skauta do terénu.</p>}
          <div className="space-y-1.5">
            {S.tasks.map((t) => {
              const sc = scoutOf(t.scout);
              const every = Math.round(6 + (1 - (sc ? sc.q : 0.6)) * 8);
              return (
                <div key={t.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-3 py-2 text-sm ${t.active ? 'bg-black/25' : 'bg-black/10 opacity-60'}`}>
                  <span className="rounded-md bg-cyan-500/15 px-1.5 py-0.5 text-[11px] font-bold text-cyan-200">{SC_GOALS[t.goal] ? SC_GOALS[t.goal].short : ''}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-white">{scoutTaskLabel(t)}</div>
                    <div className="truncate text-xs text-slate-500">{sc ? sc.name : 'Skaut'} · {[t.minCa ? `CA ≥ ${t.minCa}` : '', t.minPa ? `potenciál ≥ ${t.minPa}` : '', t.maxPrice ? `cena do ${fmtMoney(t.maxPrice)}` : '', t.maxWage ? `plat do ${fmtMoney(t.maxWage)}` : '', t.country ? countryName(t.country) : '', t.nat ? natLabel(t.nat) : ''].filter(Boolean).join(' · ') || 'bez dalších filtrů'}{t.until ? ` · do ${fmtDateCz(t.until, true)}` : ' · průběžně'}</div>
                  </div>
                  {t.active && <div className="w-24"><Bar value={(t.prog / every) * 100} cls="bg-cyan-400" /><div className="mt-0.5 text-[10px] text-slate-500">další report</div></div>}
                  <span className="shrink-0 text-xs text-slate-300"><b className="text-white">{t.found}</b> {plural(t.found, 'report', 'reporty', 'reportů')}</span>
                  <button type="button" onClick={() => act((g) => stopScoutTask(g, t.id))} className="shrink-0 rounded-md border border-slate-700 px-2 py-0.5 text-xs text-slate-300 hover:bg-slate-800">{t.active ? 'Ukončit' : 'Odstranit'}</button>
                </div>
              );
            })}
          </div>
        </section>
        <section className={`${cardCls} p-4`}>
          <SectionTitle icon={Newspaper} right={<div className="flex gap-1">{[['new', `Aktuální (${nNew})`], ['buy', 'Doporučené'], ['all', 'Všechny']].map(([k, l]) => <button key={k} type="button" onClick={() => setRf(k)} className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${rf === k ? 'bg-slate-200 text-slate-900' : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'}`}>{l}</button>)}</div>}>Skautské reporty</SectionTitle>
          <div className="fm-scroll overflow-x-auto">
            <table className="w-full text-sm" style={{ minWidth: 640 }}>
              <thead className="border-b border-slate-800"><tr><th className={thCls}>Poz.</th><th className={thCls}>Hráč</th><th className={`${thCls} text-right`}>Věk</th><th className={`${thCls} text-right`}>CA</th><th className={`${thCls} text-right`}>Pot.</th><th className={`${thCls} text-right`}>Cena · plat</th><th className={thCls}>Skaut radí</th></tr></thead>
              <tbody className="divide-y divide-slate-800/70">
                {!reps.length && <tr><td colSpan={7} className="py-6 text-center text-slate-500">{S.tasks.some((t) => t.active) ? 'Skauti zatím pracují – první reporty dorazí během pár dní.' : 'Žádné reporty. Zadej skautům práci.'}</td></tr>}
                {reps.map((r) => {
                  const p = r.entry.player; const dim = !(r.status === 'new' || r.status === 'seen');
                  return (
                    <tr key={r.id} className={`hover:bg-slate-800/40 ${dim ? 'opacity-50' : ''}`}>
                      <td className={tdCls}><PosBadge pos={p.pos} /></td>
                      <td className={tdCls}><button type="button" onClick={() => setSel(r.id)} className="text-left font-semibold text-white hover:text-sky-300 hover:underline">{p.name}</button><div className="max-w-[240px] truncate text-xs text-slate-500">{natLabel(p.nat)} · {r.entry.sourceName}{r.entry.loan ? ' · hostování' : ''}</div></td>
                      <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{p.age}</td>
                      <td className={`${tdCls} whitespace-nowrap text-right font-bold tabular-nums text-white`}>{fmtRange(r.est.ca)}</td>
                      <td className={`${tdCls} whitespace-nowrap text-right font-semibold tabular-nums text-fuchsia-300`}>{fmtRange(r.est.pa)}</td>
                      <td className={`${tdCls} whitespace-nowrap text-right tabular-nums`}><div className="text-slate-200">{r.entry.price ? fmtMoney(r.entry.price) : 'zdarma'}</div><div className="text-xs text-slate-500">{fmtMoney(p.wage)} týdně</div></td>
                      <td className={tdCls}><div className="flex items-center gap-1"><ScoutRecChip rec={r.rec} /><button type="button" onClick={() => setSel(r.id)} aria-label={`Detail reportu – ${p.name}`} title="Detail reportu" className="rounded-md p-1 text-cyan-200 hover:bg-cyan-500/20"><ChevronRight className="h-4 w-4" /></button></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-slate-500">Atributy jsou na škále 0–50 a jde o odhad – čím lepší skaut a starší hráč, tím přesnější. Reporty platí asi 2,5 měsíce.</p>
        </section>
      </div>
      {cur && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-2 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Skautský report – ${cur.entry.player.name}`} onClick={(e) => { if (e.target === e.currentTarget) setSel(null); }}>
          <div className="fm-scroll max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/10 p-4 shadow-2xl" style={{ background: 'rgba(11,15,23,.98)' }}>
            <div className="flex items-center justify-between gap-2"><h3 className="fm-display flex items-center gap-2 text-lg font-bold text-white"><Search className="h-5 w-5 text-cyan-300" />Skautský report</h3><button type="button" onClick={() => setSel(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white" aria-label="Zavřít"><X className="h-5 w-5" /></button></div>
            <ScoutReportView game={game} r={cur} locked={locked} onBuy={(id, dest) => { if (act((g) => buyScouted(g, id, dest))) setSel(null); }} onDismiss={(id) => { act((g) => dismissReport(g, id)); setSel(null); }} />
          </div>
        </div>
      )}
    </div>
  );
}

function TransfersScreen({ game, act, locked, askConfirm }) {
  const [view, setView] = useState('trh');
  const [filter, setFilter] = useState('vse');
  const [sellSort, setSellSort] = useState('ovr');
  const [prof, setProf] = useState(null);
  const squad = game.players[game.clubId];
  const bill = wageBill(game);
  const bud = game.budget || { transfer: game.balance, wage: bill };
  const room = bud.wage - bill;
  const tw = transferWindow(game);
  const market = game.market.filter((e) => filter === 'vse' || e.player.pos === filter);
  const offers = game.inbox.filter((m) => m.offer && m.offer.status === 'pending' && squad.some((p) => p.id === m.offer.playerId));
  const sellList = [...squad].sort((a, b) => (sellSort === 'value' ? b.value - a.value : sellSort === 'pos' ? POS_ORDER[a.pos] - POS_ORDER[b.pos] || b.ovr - a.ovr : b.ovr - a.ovr));
  const sourceTone = { free: 'text-emerald-300', league: 'text-sky-300', abroad: 'text-violet-300' };
  const blockOf = (e) => {
    if (e.price > 0 && !tw.open) return { label: 'Okno zavřené', why: tw.text };
    if (e.price > bud.transfer) return { label: 'Nad rozpočet', why: `Přestupový rozpočet je ${fmtMoney(bud.transfer)}.` };
    if (e.player.wage > room) return { label: 'Plat nad rozpočet', why: `Ve mzdovém rozpočtu zbývá ${fmtMoney(Math.max(0, room))} týdně.` };
    if (e.price > game.balance) return { label: 'Málo peněz', why: 'V pokladně není dost peněz.' };
    return null;
  };

  const buy = (e) => askConfirm({
    title: `Koupit hráče ${e.player.name}?`,
    body: (
      <div className="space-y-2">
        <p>{POS_LABEL[e.player.pos]}, {e.player.age} let, OVR <b className="text-white">{e.player.ovr}</b>. Zdroj: {e.sourceName}.</p>
        <div className="space-y-0.5 rounded-xl bg-slate-950/60 p-3">
          <div className="flex justify-between"><span>Přestupní částka</span><b className="text-white">{e.price ? fmtFull(e.price) : 'zdarma'}</b></div>
          <div className="flex justify-between"><span>Požadovaný plat</span><b className="text-white">{fmtFull(e.player.wage)} týdně</b></div>
          <div className="flex justify-between"><span>Přestupový rozpočet po přestupu</span><b className={bud.transfer - e.price < 0 ? 'text-rose-400' : 'text-sky-300'}>{fmtFull(bud.transfer - e.price)}</b></div>
          <div className="flex justify-between"><span>Volno ve mzdách po podpisu</span><b className={room - e.player.wage < 0 ? 'text-rose-400' : 'text-amber-300'}>{fmtFull(room - e.player.wage)} týdně</b></div>
          <div className="flex justify-between"><span>Pokladna po přestupu</span><b className={game.balance - e.price < 0 ? 'text-rose-400' : 'text-emerald-300'}>{fmtFull(game.balance - e.price)}</b></div>
        </div>
        <p className="text-xs text-slate-400">Každá nová posila na čas mírně sníží taktickou souhru týmu.</p>
      </div>
    ),
    confirmLabel: 'Podepsat smlouvu',
    onConfirm: () => act((g) => buyPlayer(g, e.id)),
  });
  const sell = (p) => askConfirm({
    title: `Prodat hráče ${p.name}?`,
    body: (
      <div className="space-y-2">
        <p>{POS_LABEL[p.pos]}, {p.age} let, OVR <b className="text-white">{p.ovr}</b>, {p.apps} zápasů a {p.goals} gólů v sezóně.</p>
        <div className="space-y-0.5 rounded-xl bg-slate-950/60 p-3">
          <div className="flex justify-between"><span>Tržní cena</span><b className="text-emerald-300">{fmtFull(p.value)}</b></div>
          <div className="flex justify-between"><span>Do přestupového rozpočtu (75 %)</span><b className="text-sky-300">{fmtFull(Math.round(p.value * 0.75))}</b></div>
          <div className="flex justify-between"><span>Úspora na platech</span><b className="text-white">{fmtFull(p.wage)} týdně</b></div>
        </div>
        {game.lineup.includes(p.id) && <p className="text-amber-300">Hráč je v základní sestavě, asistent ho nahradí.</p>}
      </div>
    ),
    confirmLabel: 'Prodat',
    tone: 'danger',
    onConfirm: () => act((g) => sellPlayer(g, p.id, p.value)),
  });

  const nRep = game.scouting ? game.scouting.reports.filter((r) => r.status === 'new' || r.status === 'seen').length : 0;
  const tabs = <div className="max-w-md"><Segmented options={[{ value: 'trh', label: 'Přestupový trh' }, { value: 'skaut', label: `Skauting${nRep ? ` (${nRep})` : ''}` }]} value={view} onChange={setView} /></div>;
  if (view === 'skaut') return <div className="space-y-4">{tabs}<ScoutingPanel game={game} act={act} locked={locked} /></div>;
  return (
    <div className="space-y-4">
      {tabs}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Přestupový rozpočet" value={fmtMoney(bud.transfer)} icon={Wallet} tone="text-sky-300" sub={`pokladna ${fmtMoney(game.balance)}`} />
        <StatTile label="Mzdy týdně" value={fmtMoney(bill)} icon={Coins} tone={room < 0 ? 'text-rose-300' : 'text-amber-300'} sub={`rozpočet ${fmtMoney(bud.wage)} · volno ${fmtMoney(room)}`} />
        <StatTile label="Velikost kádru" value={`${squad.length}/${MAX_SQUAD}`} icon={Users} sub={`minimum ${MIN_SQUAD} hráčů`} />
        <StatTile label="Hodnota kádru" value={fmtMoney(squad.reduce((s, p) => s + p.value, 0))} icon={TrendingUp} tone="text-sky-300" />
      </div>
      <div className={`flex items-center gap-2 rounded-xl border p-3 text-sm ${tw.open ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100' : 'border-slate-600/40 bg-white/5 text-slate-300'}`}>{tw.open ? <Hourglass className="h-4 w-4 shrink-0" /> : <Lock className="h-4 w-4 shrink-0" />}{tw.text}</div>
      {locked && <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200"><Info className="h-4 w-4 shrink-0" />Během zápasu nelze provádět přestupy.</div>}

      {offers.length > 0 && (
        <section className={`${cardCls} p-4`}>
          <SectionTitle icon={Mail}>Nabídky na naše hráče</SectionTitle>
          <div className="space-y-2">
            {offers.map((m) => {
              const p = squad.find((x) => x.id === m.offer.playerId);
              return (
                <div key={m.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
                  <ClubBadge club={CLUB_BY_ID[m.offer.clubId]} size="sm" />
                  <div className="min-w-0 flex-1"><div className="font-semibold text-white">{CLUB_BY_ID[m.offer.clubId].name} chce hráče {p.name}</div><div className="text-xs text-slate-400">Tržní hodnota {fmtMoney(p.value)} · {m.offer.expDate ? `platí do ${fmtDateCz(m.offer.expDate, true)}` : 'platí omezeně'} · vyjednávat můžeš ve Schránce</div></div>
                  <span className="fm-display text-xl font-bold text-emerald-300">{fmtMoney(m.offer.amount)}</span>
                  <button type="button" disabled={locked} onClick={() => act((g) => respondOffer(g, m.id, true))} className={`${btnPrimary} py-1.5 text-sm`}><Check className="h-4 w-4" />Přijmout</button>
                  <button type="button" disabled={locked} onClick={() => act((g) => respondOffer(g, m.id, false))} className={btnGhost}><X className="h-4 w-4" />Odmítnout</button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className={`${cardCls} p-4`}>
        <SectionTitle icon={UserPlus} right={<span className="text-xs text-slate-400">Listina se obnovuje každá 3 kola</span>}>Přestupová listina a volní hráči</SectionTitle>
        <div className="mb-3 flex flex-wrap gap-1">
          {['vse', ...POSITIONS].map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${filter === f ? 'bg-slate-200 text-slate-900' : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'}`}>{f === 'vse' ? 'Všichni' : POS_PLURAL[f]}</button>
          ))}
        </div>
        <div className="fm-scroll overflow-x-auto">
          <table className="w-full text-sm" style={{ minWidth: 780 }}>
            <thead className="border-b border-slate-800"><tr><th className={thCls}>Poz.</th><th className={thCls}>Hráč</th><th className={`${thCls} text-right`}>Věk</th><th className={`${thCls} text-right`}>OVR</th><th className={thCls}>Klub</th><th className={`${thCls} text-right`}>Cena</th><th className={`${thCls} text-right`}>Plat/týden</th><th className={`${thCls} text-right`}>Akce</th></tr></thead>
            <tbody className="divide-y divide-slate-800/70">
              {!market.length && <tr><td colSpan={8} className="py-6 text-center text-slate-500">Na této pozici teď nikdo není k mání.</td></tr>}
              {market.map((e) => {
                const blk = blockOf(e);
                const full = squad.length >= MAX_SQUAD;
                return (
                  <tr key={e.id} className="hover:bg-slate-800/40">
                    <td className={tdCls}><PosBadge pos={e.player.pos} /></td>
                    <td className={tdCls}><button type="button" onClick={() => setProf({ p: e.player, club: e.sourceName, e })} className="text-left font-semibold text-white hover:text-sky-300 hover:underline">{e.player.name}</button><div className="text-xs text-slate-500">{e.player.nat}</div></td>
                    <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{e.player.age}</td>
                    <td className={`${tdCls} fm-display text-right text-lg font-bold ${ovrTone(e.player.ovr)}`}>{e.player.ovr}</td>
                    <td className={`${tdCls} text-xs font-semibold ${sourceTone[e.source]}`}>{e.sourceName}</td>
                    <td className={`${tdCls} text-right font-semibold tabular-nums ${blk && blk.label !== 'Plat nad rozpočet' ? 'text-rose-400' : 'text-white'}`}>{e.price ? fmtMoney(e.price) : 'zdarma'}</td>
                    <td className={`${tdCls} text-right tabular-nums ${e.player.wage > room ? 'text-rose-400' : 'text-slate-300'}`}>{fmtMoney(e.player.wage)}</td>
                    <td className={`${tdCls} text-right`}>
                      <button type="button" disabled={locked || !!blk || full} onClick={() => buy(e)} className="whitespace-nowrap rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400" title={blk ? blk.why : full ? 'Kádr je plný' : 'Koupit hráče'}>{blk ? blk.label : full ? 'Plný kádr' : 'Koupit'}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${cardCls} p-4`}>
        <SectionTitle icon={UserMinus} right={<div className="flex gap-1">{[['ovr', 'OVR'], ['value', 'Cena'], ['pos', 'Pozice']].map(([k, l]) => <button key={k} type="button" onClick={() => setSellSort(k)} className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${sellSort === k ? 'bg-slate-200 text-slate-900' : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'}`}>{l}</button>)}</div>}>Prodej hráčů</SectionTitle>
        <div className="fm-scroll overflow-x-auto">
          <table className="w-full text-sm" style={{ minWidth: 700 }}>
            <thead className="border-b border-slate-800"><tr><th className={thCls}>Poz.</th><th className={thCls}>Hráč</th><th className={`${thCls} text-right`}>Věk</th><th className={`${thCls} text-right`}>OVR</th><th className={thCls}>Role</th><th className={`${thCls} text-right`}>Tržní cena</th><th className={`${thCls} text-right`}>Plat/týden</th><th className={`${thCls} text-right`}>Akce</th></tr></thead>
            <tbody className="divide-y divide-slate-800/70">
              {sellList.map((p) => (
                <tr key={p.id} className="hover:bg-slate-800/40">
                  <td className={tdCls}><PosKeyCell p={p} /></td>
                  <td className={tdCls}><button type="button" onClick={() => setProf({ p })} className="text-left font-semibold text-white hover:text-sky-300 hover:underline">{p.name}</button><div className="text-xs text-slate-500">{p.apps} záp. · {p.goals} gólů{p.injury > 0 ? ` · zraněn ${injShort(p)}` : ''}</div></td>
                  <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{p.age}</td>
                  <td className={`${tdCls} fm-display text-right text-lg font-bold ${ovrTone(p.ovr)}`}>{p.ovr}</td>
                  <td className={`${tdCls} text-xs`}>{game.lineup.includes(p.id) ? <span className="font-semibold text-emerald-300">Základ</span> : game.bench.includes(p.id) ? <span className="font-semibold text-sky-300">Lavička</span> : <span className="text-slate-500">Mimo nominaci</span>}</td>
                  <td className={`${tdCls} text-right font-semibold tabular-nums text-emerald-300`}>{fmtMoney(p.value)}</td>
                  <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{fmtMoney(p.wage)}</td>
                  <td className={`${tdCls} text-right`}><button type="button" disabled={locked || squad.length <= MIN_SQUAD || !tw.open} onClick={() => sell(p)} title={!tw.open ? tw.text : 'Prodat hráče'} className="rounded-lg border border-rose-500/50 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/15 disabled:cursor-not-allowed disabled:opacity-30">Prodat</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {prof && (prof.e ? (
        <PlayerModal player={prof.p} clubName={prof.club} onClose={() => setProf(null)} actions={<button type="button" disabled={locked || !!blockOf(prof.e) || squad.length >= MAX_SQUAD} onClick={() => { const e = prof.e; setProf(null); buy(e); }} className={btnPrimary}><UserPlus className="h-4 w-4" />Koupit za {prof.e.price ? fmtMoney(prof.e.price) : 'zdarma'}</button>} />
      ) : <PlayerModal game={game} act={act} player={prof.p} clubName={CLUB_BY_ID[game.clubId].name} onClose={() => setProf(null)} />)}
    </div>
  );
}

/* ==========================================================================
   HLAVNÍ KOMPONENTA
   ========================================================================== */

export default function FotbalovyManazer() {
  const [game, setGame] = useState(null);
  const [match, setMatch] = useState(null);
  const [tab, setTab] = useState('prehled');
  const [speed, setSpeed] = useState(1);
  const [slowCfg, setSlowCfg] = useState(loadSlowCfg);
  const [autoSlow, setAutoSlow] = useState(null);
  useEffect(() => { saveSlowCfg(slowCfg); }, [slowCfg]);
  const [visual, setVisual] = useState('3d');
  const [cam3d, setCam3d] = useState('tv');
  const [vmode, setVmode] = useState('key');
  const [loaded, setLoaded] = useState(false);
  const [storageOk, setStorageOk] = useState(true);
  const [toast, setToast] = useState(null);
  if (game) { syncCustom(game); syncLooks(game); }
  const [confirm, setConfirm] = useState(null);
  const [uiDate, setUiDate] = useState(null);
  const [advancing, setAdvancing] = useState(false);
  const [inboxSel, setInboxSel] = useState(null);
  const [edSel, setEdSel] = useState(null);
  const editorNav = useMemo(() => ({ open: (s) => { setEdSel(s); setTab('editor'); } }), []);
  const contTimer = useRef(null);
  useEffect(() => () => { if (contTimer.current) clearTimeout(contTimer.current); }, []);

  useEffect(() => {
    loadClubEdits();
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && data.game && data.game.version === 2) { migrateV2(data.game); data.match = null; }
        if (data && data.game && data.game.version === SAVE_VERSION) {
          ensureV5(data.game);
          if (data.match && data.match.euro && !dueExtra(data.game)) data.match = null;
          setGame(data.game);
          if (data.match) setMatch(data.match.status === 'live' ? { ...data.match, paused: true } : data.match);
          if (data.match && data.match.status !== 'pre') setTab('zapas');
        }
      }
    } catch (e) {
      setStorageOk(false);
    }
    setLoaded(true);
  }, []);

  const matchSig = match ? `${match.status}|${match.teams ? Math.floor(match.minute / 5) : 0}|${match.teams ? match.teams.home.subs + match.teams.away.subs : 0}|${match.paused}` : 'none';
  useEffect(() => {
    if (!loaded) return;
    try {
      if (game) window.localStorage.setItem(SAVE_KEY, JSON.stringify({ game, match }));
      else window.localStorage.removeItem(SAVE_KEY);
      setStorageOk(true);
    } catch (e) {
      setStorageOk(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, matchSig, loaded]);

  useEffect(() => {
    if (!match || !match.teams || match.status !== 'live' || match.paused) return undefined;
    if (visual && tab === 'zapas') return undefined;
    const t = setTimeout(() => {
      setMatch((m) => (m && m.status === 'live' && !m.paused ? simulateMinute(m) : m));
    }, speed === 1 ? 650 : speed === 2 ? 320 : 130);
    return () => clearTimeout(t);
  }, [match, speed, visual, tab]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const notify = (text, kind = 'info') => setToast({ text, kind, id: Date.now() });

  const act = (fn) => {
    const n = clone(game);
    const res = fn(n) || {};
    if (res.error) { notify(res.error, 'error'); return false; }
    setGame(n);
    if (res.ok) notify(res.ok, 'ok');
    return true;
  };

  const table = useMemo(() => (game ? computeTable(game) : []), [game]);
  const locked = !!(match && match.status !== 'pre');
  const unread = game ? game.inbox.filter((m) => !m.read).length : 0;

  const startCareer = (clubId, name, nat, spec) => {
    setGame(createGame(clubId, name, nat, spec));
    setMatch(null);
    setTab('prehled');
  };

  const restart = () => setConfirm({
    title: 'Začít novou kariéru?',
    body: <p>Současná kariéra včetně uložené pozice bude nenávratně smazána a vrátíš se na výběr klubu.</p>,
    confirmLabel: 'Smazat a začít znovu',
    tone: 'danger',
    onConfirm: () => {
      try { window.localStorage.removeItem(SAVE_KEY); } catch (e) { /* úložiště nemusí být dostupné */ }
      setMatch(null);
      setGame(null);
      setTab('prehled');
    },
  });

  const onPlay = () => {
    if (!game || game.gameOver) return;
    if (match) { setTab('zapas'); return; }
    if (game.seasonOver) return;
    if (euroDue(game)) {
      const n = clone(game);
      const ef = euroFixture(n);
      setGame(n);
      setMatch({ status: 'pre', fixtureId: ef.id, euro: true, euroLabel: ef.label, round: n.round, homeId: ef.home, awayId: ef.away, userSide: ef.home === n.clubId ? 'home' : 'away' });
      setTab('zapas');
      return;
    }
    if (game.round >= roundsOf(game)) { const n = clone(game); cupsTick(n); if (!dueExtra(n) && !n.seasonOver) endSeason(n); setGame(n); return; }
    const f = game.fixtures[game.round].find((x) => x.home === game.clubId || x.away === game.clubId);
    if (!f) {
      const n = clone(game);
      advanceRound(n, null);
      setGame(n);
      notify('Volné kolo – ostatní zápasy byly odehrány.');
      return;
    }
    setMatch({ status: 'pre', fixtureId: f.id, round: game.round, homeId: f.home, awayId: f.away, userSide: f.home === game.clubId ? 'home' : 'away' });
    setTab('zapas');
  };

  const onKickoff = () => {
    const n = clone(game);
    const changed = repairLineup(n);
    if (changed) addMsg(n, 'kadr', 'Asistent upravil sestavu', 'Před výkopem jsem nahradil nedostupné hráče v základní sestavě a na lavičce.');
    const f = match.euro ? euroFixture(n) : n.fixtures[n.round].find((x) => x.id === match.fixtureId);
    setGame(n);
    setMatch(createMatch(n, f));
    if (changed) notify('Asistent doplnil sestavu o dostupné hráče.');
  };

  const onFinish = () => {
    if (!match || match.status !== 'finished') return;
    const n = clone(game);
    if (match.euro) advanceEuro(n, match); else advanceRound(n, match);
    setGame(n);
    setMatch(null);
    setTab('prehled');
  };

  const askConfirm = (cfg) => setConfirm(cfg);

  const shownDate = game ? (advancing && uiDate ? uiDate : game.date) : null;
  const [autoPlay, setAutoPlay] = useState(false);
  useEffect(() => {
    if (!autoPlay || advancing) return;
    setAutoPlay(false);
    onPlay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay, advancing]);
  const onContinue = (auto = false) => {
    if (!game || advancing || game.gameOver) return;
    if (match) { setTab('zapas'); return; }
    if (game.seasonOver) { setUiDate(null); act((g) => { startNewSeason(g); return { ok: `Sezóna ${seasonLabel(g.season)} začíná!` }; }); setTab('prehled'); return; }
    const ev = nextEventInfo(game);
    if (!ev || !ev.date || !game.date || game.date >= ev.date) { setUiDate(null); onPlay(); return; }
    const n = clone(game);
    const from = n.date;
    const res = advanceDays(n, ev.date);
    setGame(n);
    const finish = () => {
      setAdvancing(false); setUiDate(null); contTimer.current = null;
      if (res.stop) {
        setInboxSel(res.stop.id);
        setTab('schranka');
        setGame((g) => { if (!g) return g; const c = clone(g); const msg = c.inbox.find((x) => x.id === res.stop.id); if (msg) msg.read = true; return c; });
        notify(`Nová zpráva ve schránce: ${res.stop.title}`);
      } else if (auto === true) setAutoPlay(true);
    };
    const total = daysBetween(from, n.date);
    if (total <= 0) { finish(); return; }
    const delay = total > 24 ? 22 : total > 10 ? 45 : 85;
    let cur = from;
    setUiDate(from);
    setAdvancing(true);
    const tick = () => {
      cur = addDays(cur, 1);
      setUiDate(cur);
      if (cur >= n.date) { finish(); return; }
      contTimer.current = setTimeout(tick, delay);
    };
    contTimer.current = setTimeout(tick, delay);
  };
  const onAdvance = () => {
    const ev = game && !match && !game.seasonOver ? nextEventInfo(game) : null;
    if (ev && ev.date && game.date && game.date < ev.date) onContinue(true); else onPlay();
  };
  const openMsg = (id) => { setInboxSel(id); setTab('schranka'); act((g) => { const m = g.inbox.find((x) => x.id === id); if (m) m.read = true; }); };

  if (!loaded) return <div className="fm-root min-h-screen bg-slate-950" />;

  return (
    <EditorNav.Provider value={editorNav}>
    <div className={`fm-root fm-bg text-slate-100 ${game ? 'fm-app h-screen overflow-hidden' : 'min-h-screen'}`} style={game ? clubTheme(CLUB_BY_ID[game.clubId]) : undefined}>
      <style>{GLOBAL_CSS}</style>
      {!game ? (
        <StartScreen onStart={startCareer} />
      ) : (
        <>
          <div className="flex h-full">
          <Sidebar game={game} tab={tab} setTab={setTab} match={match} onRestart={restart} storageOk={storageOk} unread={unread} />
          <div className="flex min-w-0 flex-1 flex-col">
          <TopBar game={game} tab={tab} setTab={setTab} match={match} shownDate={shownDate} onContinue={() => onContinue(false)} advancing={advancing} />
          <MobileNav tab={tab} setTab={setTab} match={match} unread={unread} />
          <main className={`fm-scroll min-h-0 flex-1 overflow-y-auto p-3 ${FILL_TABS.has(tab) ? 'lg:overflow-hidden' : ''}`}>
          <div className={FILL_TABS.has(tab) ? 'lg:h-full' : 'mx-auto max-w-screen-2xl'}>
            {(tab === 'liga' || tab === 'pohary') && <CompSwitch tab={tab} setTab={setTab} />}
            {tab === 'schranka' && <InboxScreen game={game} sel={inboxSel} setSel={setInboxSel} onRead={(id) => act((g) => { const m = g.inbox.find((x) => x.id === id); if (m) m.read = true; })} onOffer={(id, accept) => { if (locked) { notify('Během zápasu nelze uzavírat přestupy.', 'error'); return; } act((g) => respondOffer(g, id, accept)); }} onNegotiate={(id, pct) => { if (locked) { notify('Během zápasu nelze vyjednávat.', 'error'); return; } act((g) => negotiateOffer(g, id, pct)); }} onPress={(id, idx) => act((g) => respondPress(g, id, idx))} onYouthDec={(mid, pid, a) => { if (locked) { notify('Během zápasu nelze měnit smlouvy.', 'error'); return; } act((g) => youthDecide(g, mid, pid, a)); }} onJob={(id, a) => { if (locked) { notify('Během zápasu nelze měnit angažmá.', 'error'); return; } act((g) => respondJob(g, id, a)); }} onScout={(rid, dest) => { if (locked) { notify('Během zápasu nelze uzavírat přestupy.', 'error'); return; } act((g) => buyScouted(g, rid, dest)); }} onScoutDismiss={(rid) => act((g) => dismissReport(g, rid))} locked={locked} />}
            {tab === 'klub' && <ClubScreen game={game} setTab={setTab} act={act} />}
            {tab === 'taktika' && <TacticsScreen game={game} act={act} locked={locked} notify={notify} />}
            {tab === 'prehled' && (
              <Dashboard
                game={game}
                table={table}
                match={match}
                onPlay={onAdvance}
                onFixLineup={() => act((g) => { repairLineup(g); return { ok: 'Asistent doplnil sestavu.' }; })}
                onNewSeason={() => act((g) => { startNewSeason(g); return { ok: `Sezóna ${seasonLabel(g.season)} začíná!` }; })}
                onRead={(id) => act((g) => { const m = g.inbox.find((x) => x.id === id); if (m) m.read = true; })}
                onPre={(acc) => act((g) => respondPre(g, acc))}
                onOffer={(id, accept) => { if (locked) { notify('Během zápasu nelze uzavírat přestupy.', 'error'); return; } act((g) => respondOffer(g, id, accept)); }}
                setTab={setTab}
                shownDate={shownDate}
                openMsg={openMsg}
              />
            )}
            {tab === 'kadr' && <SquadTactics game={game} act={act} locked={locked} notify={notify} view="squad" />}
            {tab === 'zapas' && <MatchScreen game={game} act={act} match={match} setMatch={setMatch} speed={speed} setSpeed={setSpeed} onKickoff={onKickoff} onFinish={onFinish} onPlay={onAdvance} setTab={setTab} visual={visual} setVisual={setVisual} vmode={vmode} setVmode={setVmode} cam3d={cam3d} setCam3d={setCam3d} slowCfg={slowCfg} setSlowCfg={setSlowCfg} autoSlow={autoSlow} setAutoSlow={setAutoSlow} />}
            {tab === 'rezerva' && <ReserveScreen game={game} act={act} locked={locked} />}
            {tab === 'trenink' && <TrainingScreen game={game} act={act} locked={locked} />}
            {tab === 'mladez' && <YouthScreen game={game} act={act} locked={locked} />}
            {tab === 'editor' && <EditorScreen game={game} act={act} notify={notify} sel={edSel} setSel={setEdSel} storageOk={storageOk} />}
            {tab === 'pohary' && <EuroScreen game={game} act={act} />}
            {tab === 'kalendar' && <CalendarScreen game={game} act={act} locked={locked} onPlay={onAdvance} setTab={setTab} />}
            {tab === 'liga' && <LeagueScreen game={game} table={table} act={act} />}
            {tab === 'prestupy' && <TransfersScreen game={game} act={act} locked={locked} askConfirm={askConfirm} />}
          </div>
          {!FILL_TABS.has(tab) && <footer className="mx-auto max-w-screen-2xl px-1 pb-1 pt-5 text-xs text-slate-500">Kluby a soutěže podle ročníku 2026/27 (složení nižších soutěží v zahraničí je orientační). Celé skutečné soupisky mají kluby české 1. a 2. ligy a vybrané evropské kluby, u dalších klubů jsou skuteční klíčoví hráči a zbytek kádru je generovaný; hodnocení hráčů (OVR) je herní odhad. Hráče i kluby (jména, atributy, vzhled, loga) lze upravit v Editoru. Postup se automaticky ukládá do tohoto prohlížeče.</footer>}
          </main>
          </div>
          </div>
        </>
      )}

      {confirm && (
        <Modal
          title={confirm.title}
          onClose={() => setConfirm(null)}
          actions={(
            <>
              <button type="button" onClick={() => setConfirm(null)} className={btnGhost}>Zrušit</button>
              <button type="button" onClick={() => { const c = confirm; setConfirm(null); c.onConfirm(); }} className={confirm.tone === 'danger' ? btnDanger : btnPrimary}>{confirm.confirmLabel}</button>
            </>
          )}
        >
          {confirm.body}
        </Modal>
      )}

      {game && game.gameOver && (
        <Modal title="Konec kariéry" wide>
          <div className="space-y-3">
            <div className="flex items-center gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-rose-200"><TrendingDown className="h-5 w-5 shrink-0" />{game.gameOver.reason}</div>
            <p>{game.managerName} vedl klub {CLUB_BY_ID[game.clubId].name} do {game.gameOver.round}. kola sezóny {seasonLabel(game.gameOver.season)}.</p>
            {game.history.length > 0 && (
              <div className="rounded-xl bg-slate-950/60 p-3">
                {game.history.map((h) => <div key={h.season} className="flex justify-between"><span>{seasonLabel(h.season)} · {h.league}</span><b className="text-white">{h.pos}. místo · {h.pts} b.{h.move === 'up' ? ' · postup' : h.move === 'down' ? ' · sestup' : ''}</b></div>)}
              </div>
            )}
          </div>
          <div className="mt-5 flex justify-end">
            <button type="button" onClick={() => { try { window.localStorage.removeItem(SAVE_KEY); } catch (e) { /* bez úložiště */ } setMatch(null); setGame(null); setTab('prehled'); }} className={btnPrimary}><RotateCcw className="h-4 w-4" />Začít novou kariéru</button>
          </div>
        </Modal>
      )}

      {toast && <Toast toast={toast} />}
    </div>
    </EditorNav.Provider>
  );
}
