import React, { useState, useEffect, useMemo } from 'react';
import {
  Trophy, Users, Shirt, ArrowLeftRight, Calendar, LayoutDashboard, Play, Pause, FastForward,
  Inbox, Wallet, TrendingUp, TrendingDown, Shield, Swords, HeartPulse, Activity, RotateCcw, X, Check,
  ChevronRight, ChevronLeft, Star, Flag, AlertTriangle, Repeat, UserPlus, UserMinus, Clock, Crown,
  Newspaper, Stethoscope, Landmark, Target, Ban, Coins, CircleDot, Info, Sparkles, Save, Mail,
} from 'lucide-react';

/* ==========================================================================
   KONSTANTY A HERNÍ DATA
   ========================================================================== */

const SAVE_KEY = 'fotbalovy-manazer-cz';
const SAVE_VERSION = 1;
const ROUNDS = 22;
const MAX_SQUAD = 28;
const MIN_SQUAD = 16;
const BENCH_SIZE = 7;
const MAX_SUBS = 3;

const EXPECT = {
  titul: { label: 'Boj o titul', target: 3, tone: 'text-rose-300 bg-rose-400/10 border-rose-400/30' },
  pohary: { label: 'Evropské poháry', target: 5, tone: 'text-amber-300 bg-amber-400/10 border-amber-400/30' },
  horni: { label: 'Horní polovina', target: 6, tone: 'text-sky-300 bg-sky-400/10 border-sky-400/30' },
  stred: { label: 'Klidný střed tabulky', target: 9, tone: 'text-slate-200 bg-slate-400/10 border-slate-400/30' },
  zachrana: { label: 'Záchrana v lize', target: 10, tone: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/30' },
};

const CLUBS = [
  { id: 'vlt', name: 'AC Vltava Praha', nick: 'Vltava', short: 'VLT', city: 'Praha', color: '#dc2626', color2: '#fde68a', rep: 90, budget: 140000000, strength: 76, expect: 'titul', stadium: 'Vltava Aréna' },
  { id: 'mor', name: 'SK Moravan Brno', nick: 'Moravan', short: 'MOR', city: 'Brno', color: '#2563eb', color2: '#f1f5f9', rep: 86, budget: 115000000, strength: 74.5, expect: 'titul', stadium: 'Stadion Pod Špilberkem' },
  { id: 'zap', name: 'FK Západ Plzeň', nick: 'Západ', short: 'ZÁP', city: 'Plzeň', color: '#1e3a8a', color2: '#ef4444', rep: 83, budget: 95000000, strength: 73, expect: 'pohary', stadium: 'Doubravecký stadion' },
  { id: 'oce', name: 'FC Ocel Ostrava', nick: 'Ocel', short: 'OCE', city: 'Ostrava', color: '#0284c7', color2: '#f8fafc', rep: 80, budget: 80000000, strength: 72, expect: 'pohary', stadium: 'Hutnická aréna' },
  { id: 'han', name: 'SK Haná Olomouc', nick: 'Haná', short: 'HAN', city: 'Olomouc', color: '#ca8a04', color2: '#1e293b', rep: 72, budget: 55000000, strength: 69.5, expect: 'horni', stadium: 'Stadion Na Hané' },
  { id: 'jiz', name: 'FK Jizera Liberec', nick: 'Jizera', short: 'JIZ', city: 'Liberec', color: '#0d9488', color2: '#f8fafc', rep: 70, budget: 50000000, strength: 69, expect: 'horni', stadium: 'Ještědská aréna' },
  { id: 'lab', name: 'FC Labe Ústí', nick: 'Labe', short: 'LAB', city: 'Ústí nad Labem', color: '#ea580c', color2: '#0f172a', rep: 62, budget: 38000000, strength: 67, expect: 'stred', stadium: 'Stadion U Labe' },
  { id: 'biz', name: 'TJ Bižuterie Jablonec', nick: 'Bižuterie', short: 'BIŽ', city: 'Jablonec nad Nisou', color: '#7c3aed', color2: '#e9d5ff', rep: 60, budget: 35000000, strength: 66.5, expect: 'stred', stadium: 'Křišťálová aréna' },
  { id: 'zln', name: 'SFC Valašsko Zlín', nick: 'Zlín', short: 'ZLN', city: 'Zlín', color: '#16a34a', color2: '#fef08a', rep: 56, budget: 30000000, strength: 65.5, expect: 'stred', stadium: 'Valašská aréna' },
  { id: 'lip', name: 'SK Lipno Budějovice', nick: 'Lipno', short: 'LIP', city: 'České Budějovice', color: '#db2777', color2: '#f8fafc', rep: 50, budget: 24000000, strength: 64, expect: 'zachrana', stadium: 'Stadion U Lipna' },
  { id: 'sum', name: 'FK Šumava Klatovy', nick: 'Šumava', short: 'ŠUM', city: 'Klatovy', color: '#166534', color2: '#f8fafc', rep: 44, budget: 18000000, strength: 62.5, expect: 'zachrana', stadium: 'Šumavský stadion' },
  { id: 'tru', name: 'TJ Krkonoše Trutnov', nick: 'Trutnov', short: 'TRU', city: 'Trutnov', color: '#475569', color2: '#f8fafc', rep: 40, budget: 14000000, strength: 61.5, expect: 'zachrana', stadium: 'Stadion Pod Krkonošemi' },
];
const CLUB_BY_ID = Object.fromEntries(CLUBS.map((c) => [c.id, c]));

const PRIZES = [25000000, 18000000, 14000000, 11000000, 9000000, 7500000, 6500000, 5500000, 4500000, 4000000, 3500000, 3000000];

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
  BR: 'bg-amber-400/15 text-amber-300 border-amber-400/30',
  OBR: 'bg-sky-400/15 text-sky-300 border-sky-400/30',
  ZÁL: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/30',
  ÚTO: 'bg-rose-400/15 text-rose-300 border-rose-400/30',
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

const STYLES = {
  def: { label: 'Defenzivní', desc: 'Méně šancí na obou stranách, nižší únava, více faulů.', att: 0.8, conc: 0.8, drain: 0.9, poss: -0.03, cards: 1.15 },
  bal: { label: 'Vyvážený', desc: 'Rovnováha mezi útokem a obranou.', att: 1, conc: 1, drain: 1, poss: 0, cards: 1 },
  att: { label: 'Útočný', desc: 'Více střel a šancí, ale otevřená obrana a rychlejší únava.', att: 1.22, conc: 1.16, drain: 1.12, poss: 0.03, cards: 0.9 },
};

const MSG_TYPES = {
  vedeni: { label: 'Vedení', icon: Landmark, cls: 'text-violet-300 bg-violet-400/10' },
  liga: { label: 'Liga', icon: Newspaper, cls: 'text-sky-300 bg-sky-400/10' },
  zraneni: { label: 'Zdravotní úsek', icon: Stethoscope, cls: 'text-rose-300 bg-rose-400/10' },
  prestupy: { label: 'Přestupy', icon: ArrowLeftRight, cls: 'text-amber-300 bg-amber-400/10' },
  kadr: { label: 'Kádr', icon: Users, cls: 'text-emerald-300 bg-emerald-400/10' },
  nabidka: { label: 'Nabídka', icon: Coins, cls: 'text-amber-300 bg-amber-400/10' },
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
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} mil. Kč`;
  if (abs >= 1e3) return `${sign}${Math.round(abs / 1e3).toLocaleString('cs-CZ')} tis. Kč`;
  return `${sign}${Math.round(abs)} Kč`;
}
const fmtFull = (v) => `${v < 0 ? '−' : ''}${Math.round(Math.abs(v)).toLocaleString('cs-CZ')} Kč`;

const calcWage = (ovr) => Math.max(1500, Math.round((2500 * Math.pow(1.105, ovr - 50)) / 500) * 500);
function calcValue(ovr, age) {
  const af = age <= 20 ? 1.45 : age <= 23 ? 1.3 : age <= 27 ? 1.1 : age <= 29 ? 0.95 : age <= 31 ? 0.75 : age <= 33 ? 0.5 : 0.3;
  return Math.max(50000, Math.round((350000 * Math.pow(1.13, ovr - 50) * af) / 50000) * 50000);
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

function uniqueName(used, first = FIRST_NAMES, last = LAST_NAMES) {
  for (let i = 0; i < 50; i++) {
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
  const ovr = clamp(Math.round(opts.ovr ?? base + gauss() * 5 + ageAdj), 50, 90);
  return {
    id: uid(),
    name: opts.name || uniqueName(used, opts.first, opts.last),
    pos, age, ovr,
    fitness: randInt(90, 100),
    morale: randInt(58, 78),
    wage: calcWage(ovr),
    value: calcValue(ovr, age),
    injury: 0, suspended: 0, goals: 0, assists: 0, apps: 0, yellows: 0, reds: 0, bench: 0,
    nat: opts.nat || 'CZE',
  };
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
    p.ovr = clamp(p.ovr + randInt(5, 8), 50, 90);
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
  const used = allNames(g);
  const club = CLUB_BY_ID[clubId];
  while (squad.length < min) squad.push(makePlayer(neededPosition(squad), club.strength - 6, used, { age: randInt(17, 20) }));
}

/* ==========================================================================
   SÍLA TÝMU A SESTAVY
   ========================================================================== */

function posFactor(nat, slot) {
  if (nat === slot) return 1;
  if (nat === 'BR' || slot === 'BR') return 0.35;
  return Math.abs(POS_ORDER[nat] - POS_ORDER[slot]) === 1 ? 0.85 : 0.7;
}

function effRating(p, slot) {
  return p.ovr * posFactor(p.pos, slot) * (0.55 + (0.45 * p.fitness) / 100) * (0.94 + (0.12 * p.morale) / 100);
}

function linePowers(entries) {
  let gk = 0; let d = 0; let m = 0; let a = 0;
  entries.forEach(({ p, slot, factor = 1 }) => {
    const e = effRating(p, slot) * factor;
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
  entries.forEach(({ p, slot }) => { const e = effRating(p, slot); by[slot].push(e); all.push(e); });
  const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
  return { gk: avg(by.BR), def: avg(by.OBR), mid: avg(by.ZÁL), att: avg(by.ÚTO), overall: avg(all) };
}

function autoLineup(players, formation) {
  const slots = FORMATIONS[formation];
  const avail = players.filter(isAvailable);
  const used = new Set();
  const lineup = Array(11).fill(null);
  for (let pass = 0; pass < 2; pass++) {
    slots.forEach((s, i) => {
      if (lineup[i]) return;
      const cands = avail.filter((p) => !used.has(p.id) && (pass === 1 || p.pos === s.pos));
      if (!cands.length) return;
      const best = cands.reduce((b, p) => (effRating(p, s.pos) > effRating(b, s.pos) ? p : b));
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
  const remaining = FORMATIONS[formation].map((s) => s.pos);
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
  return FORMATIONS[formation].map((s) => {
    const p = current.find((x) => !used.has(x.id) && map.get(x.id) === s.pos);
    if (p) { used.add(p.id); return p.id; }
    return null;
  });
}

function repairLineup(g) {
  const squad = g.players[g.clubId];
  const byId = Object.fromEntries(squad.map((p) => [p.id, p]));
  const slots = FORMATIONS[g.formation];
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
    const best = cands.reduce((b, p) => (effRating(p, s.pos) > effRating(b, s.pos) ? p : b));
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
    if (p && p.injury > 0) issues.push(`${p.name} je zraněný (ještě ${p.injury} ${plural(p.injury, 'týden', 'týdny', 'týdnů')}).`);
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
  const slots = FORMATIONS[g.formation];
  return g.lineup.map((id, i) => (id && byId[id] ? { p: byId[id], slot: slots[i].pos } : null)).filter(Boolean);
}

function clubEntries(g, clubId) {
  if (clubId === g.clubId) return userEntries(g);
  const squad = g.players[clubId];
  const byId = Object.fromEntries(squad.map((p) => [p.id, p]));
  const { formation } = g.aiTactics[clubId];
  const { lineup } = autoLineup(squad, formation);
  return lineup.map((id, i) => (id ? { p: byId[id], slot: FORMATIONS[formation][i].pos } : null)).filter(Boolean);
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

function generateFixtures(ids) {
  const n = ids.length;
  let arr = shuffle(ids);
  const first = [];
  for (let r = 0; r < n - 1; r++) {
    const matches = [];
    for (let i = 0; i < n / 2; i++) {
      const t1 = arr[i]; const t2 = arr[n - 1 - i];
      const swap = i === 0 ? r % 2 === 1 : (i + r) % 2 === 1;
      matches.push({ id: uid(), home: swap ? t2 : t1, away: swap ? t1 : t2, played: false, hg: null, ag: null, scorers: [] });
    }
    first.push(matches);
    arr = [arr[0], arr[n - 1], ...arr.slice(1, n - 1)];
  }
  const second = first.map((round) => round.map((f) => ({ id: uid(), home: f.away, away: f.home, played: false, hg: null, ag: null, scorers: [] })));
  return [...first, ...second];
}

function computeTable(g) {
  const rows = {};
  CLUBS.forEach((c) => { rows[c.id] = { id: c.id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: [] }; });
  g.fixtures.forEach((round) => round.forEach((f) => {
    if (!f.played) return;
    const h = rows[f.home]; const a = rows[f.away];
    h.p++; a.p++; h.gf += f.hg; h.ga += f.ag; a.gf += f.ag; a.ga += f.hg;
    if (f.hg > f.ag) { h.w++; a.l++; h.pts += 3; h.form.push('V'); a.form.push('P'); } else if (f.hg < f.ag) { a.w++; h.l++; a.pts += 3; a.form.push('V'); h.form.push('P'); } else { h.d++; a.d++; h.pts++; a.pts++; h.form.push('R'); a.form.push('R'); }
  }));
  return Object.values(rows)
    .map((r) => ({ ...r, gd: r.gf - r.ga, form: r.form.slice(-5) }))
    .sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || CLUB_BY_ID[x.id].name.localeCompare(CLUB_BY_ID[y.id].name, 'cs'))
    .map((r, i) => ({ ...r, pos: i + 1 }));
}

function topScorers(g, limit = 10) {
  const list = [];
  Object.entries(g.players).forEach(([cid, squad]) => squad.forEach((p) => { if (p.goals > 0) list.push({ ...p, clubId: cid }); }));
  return list.sort((a, b) => b.goals - a.goals || b.assists - a.assists || a.apps - b.apps).slice(0, limit);
}

/* ==========================================================================
   ZPRÁVY
   ========================================================================== */

function addMsg(g, type, title, body, extra = {}) {
  g.inbox.unshift({ id: uid(), season: g.season, round: g.round, type, title, body, read: false, ...extra });
  if (g.inbox.length > 80) g.inbox = g.inbox.slice(0, 80);
}

/* ==========================================================================
   PŘESTUPNÍ TRH
   ========================================================================== */

function marketFree(g, used) {
  const pos = pick(['BR', 'OBR', 'OBR', 'ZÁL', 'ZÁL', 'ÚTO', 'ÚTO']);
  const young = rnd() < 0.35;
  const p = makePlayer(pos, young ? rand(56, 66) : rand(60, 72), used, { age: young ? randInt(18, 21) : randInt(29, 34) });
  p.wage = Math.round((p.wage * 1.25) / 500) * 500;
  return { id: uid(), player: p, source: 'free', clubId: null, sourceName: 'Volný hráč', price: 0 };
}

function marketLeague(g, taken) {
  const ai = CLUBS.filter((c) => c.id !== g.clubId);
  for (let tries = 0; tries < 30; tries++) {
    const c = pick(ai);
    const squad = g.players[c.id];
    if (squad.length <= 18) continue;
    const cands = squad.filter((p) => p.injury === 0 && !taken.has(p.id));
    if (!cands.length) continue;
    const p = pick(cands);
    taken.add(p.id);
    return { id: uid(), player: clone(p), source: 'league', clubId: c.id, sourceName: c.name, price: Math.round((p.value * rand(1.1, 1.4)) / 50000) * 50000 };
  }
  return null;
}

function marketAbroad(g, used) {
  const f = pick(FOREIGN);
  const pos = pick(['BR', 'OBR', 'OBR', 'ZÁL', 'ZÁL', 'ÚTO', 'ÚTO']);
  const p = makePlayer(pos, rand(63, 85), used, { first: f.first, last: f.last, nat: f.country });
  return { id: uid(), player: p, source: 'abroad', clubId: null, sourceName: `${f.club} (${f.country})`, price: Math.round((p.value * rand(1.15, 1.5)) / 50000) * 50000 };
}

function generateMarket(g) {
  const used = allNames(g);
  const taken = new Set();
  const entries = [];
  for (let i = 0; i < 3; i++) entries.push(marketFree(g, used));
  for (let i = 0; i < 5; i++) { const e = marketLeague(g, taken); if (e) entries.push(e); }
  for (let i = 0; i < 4; i++) entries.push(marketAbroad(g, used));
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
  g.market.sort((a, b) => b.player.ovr - a.player.ovr);
}

function buyPlayer(g, entryId) {
  const e = g.market.find((x) => x.id === entryId);
  if (!e) return { error: 'Hráč už není k dispozici.' };
  const squad = g.players[g.clubId];
  if (squad.length >= MAX_SQUAD) return { error: `Kádr je plný (maximálně ${MAX_SQUAD} hráčů). Nejdřív někoho prodej.` };
  if (g.balance < e.price) return { error: 'V klubové pokladně není dost peněz.' };
  let p;
  if (e.source === 'league') {
    const src = g.players[e.clubId];
    const idx = src.findIndex((x) => x.id === e.player.id);
    if (idx < 0) { g.market = g.market.filter((x) => x.id !== entryId); return { error: 'Hráč mezitím změnil klub.' }; }
    p = src.splice(idx, 1)[0];
    p.wage = Math.max(p.wage, e.player.wage);
    refillSquad(g, e.clubId);
  } else p = clone(e.player);
  p.morale = Math.max(p.morale, 72);
  p.fitness = Math.max(p.fitness, 88);
  p.bench = 0;
  squad.push(p);
  g.balance -= e.price;
  g.market = g.market.filter((x) => x.id !== entryId);
  addMsg(g, 'prestupy', `Nová posila: ${p.name}`, `${p.name} (${POS_LABEL[p.pos].toLowerCase()}, ${p.age} let, OVR ${p.ovr}) podepsal smlouvu. ${e.price ? `Přestupní částka: ${fmtFull(e.price)}.` : 'Přišel jako volný hráč bez odstupného.'} Týdenní plat: ${fmtFull(p.wage)}.\n\nZařaď ho do sestavy nebo na lavičku v záložce Kádr a taktika.`);
  return { ok: `${p.name} je novou posilou týmu!` };
}

function sellPlayer(g, playerId, price, toClubId = null) {
  const squad = g.players[g.clubId];
  const p = squad.find((x) => x.id === playerId);
  if (!p) return { error: 'Hráč nenalezen.' };
  if (squad.length <= MIN_SQUAD) return { error: `V kádru musí zůstat alespoň ${MIN_SQUAD} hráčů.` };
  if (p.pos === 'BR' && squad.filter((x) => x.pos === 'BR').length <= 1) return { error: 'Nemůžeš prodat posledního brankáře.' };
  g.players[g.clubId] = squad.filter((x) => x.id !== playerId);
  g.lineup = g.lineup.map((id) => (id === playerId ? null : id));
  g.bench = g.bench.filter((id) => id !== playerId);
  let dest;
  const buyer = toClubId ? CLUB_BY_ID[toClubId] : rnd() < 0.6 ? pick(CLUBS.filter((c) => c.id !== g.clubId && g.players[c.id].length < 26)) : null;
  if (buyer) { p.morale = 70; p.bench = 0; g.players[buyer.id].push(p); dest = buyer.name; } else { const f = pick(FOREIGN); dest = `${f.club} (${f.country})`; }
  g.balance += price;
  repairLineup(g);
  g.inbox.forEach((m) => { if (m.offer && m.offer.playerId === playerId && m.offer.status === 'pending') m.offer.status = 'expired'; });
  g.market = g.market.filter((e) => e.player.id !== playerId);
  addMsg(g, 'prestupy', `${p.name} odchází`, `${p.name} přestoupil do klubu ${dest}. Do pokladny přibylo ${fmtFull(price)}.`);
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

function maybeOffer(g) {
  if (rnd() > 0.16) return;
  const squad = g.players[g.clubId].filter((p) => p.injury === 0);
  if (squad.length <= MIN_SQUAD) return;
  const p = weightedPick(squad, (x) => Math.pow(1.12, x.ovr - 60) * (x.age <= 25 ? 1.5 : 1));
  if (!p || g.inbox.some((m) => m.offer && m.offer.status === 'pending' && m.offer.playerId === p.id)) return;
  const buyer = pick(CLUBS.filter((c) => c.id !== g.clubId));
  const amount = Math.round((p.value * rand(1.05, 1.55)) / 50000) * 50000;
  addMsg(g, 'nabidka', `Nabídka na hráče: ${p.name}`, `Klub ${buyer.name} projevil zájem o hráče ${p.name} (${POS_LABEL[p.pos].toLowerCase()}, OVR ${p.ovr}, tržní hodnota ${fmtFull(p.value)}).\n\nNabízí ${fmtFull(amount)}. Nabídka platí do ${Math.min(ROUNDS, g.round + 3)}. kola.`, { offer: { playerId: p.id, clubId: buyer.id, amount, status: 'pending', expires: g.round + 2 } });
}

/* ==========================================================================
   ZÁPASOVÝ ENGINE
   ========================================================================== */

const emptyStats = () => ({ poss: 0, shots: 0, onTarget: 0, corners: 0, fouls: 0, yellow: 0, red: 0 });
const active = (T) => T.onPitch.filter((e) => !e.sentOff);

function toMatchEntry(p, slot) {
  return { id: p.id, name: p.name, pos: p.pos, age: p.age, ovr: p.ovr, fitness: p.fitness, morale: p.morale, slot, yellow: 0, sentOff: false, straightRed: false, injured: false, injuryWeeks: 0, goals: 0, assists: 0, subIn: false };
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
  }
  const slots = FORMATIONS[formation];
  const onPitch = [];
  lineup.forEach((id, i) => { const p = byId[id]; if (p) onPitch.push(toMatchEntry(p, slots[i].pos)); });
  const benchE = bench.map((id) => byId[id]).filter((p) => p && isAvailable(p)).map((p) => toMatchEntry(p, null));
  return { clubId, name: club.name, nick: club.nick, short: club.short, formation, style, onPitch, bench: benchE, out: [], subs: 0, isUser };
}

function teamPowers(T) {
  return linePowers(active(T).map((e) => ({ p: e, slot: e.slot, factor: e.injured ? 0.3 : 1 })));
}

function teamAvg(T) {
  const a = active(T);
  return a.length ? a.reduce((s, e) => s + effRating(e, e.slot), 0) / a.length : 0;
}

function pushEvent(m, kind, side, text) {
  if (m.silent) return;
  m.events.push({ id: m.events.length + 1, minute: m.minute, kind, side, text });
}

function createMatch(g, f, silent = false) {
  const home = buildMatchTeam(g, f.home);
  const away = buildMatchTeam(g, f.away);
  const m = {
    fixtureId: f.id, round: g.round, homeId: f.home, awayId: f.away,
    userSide: f.home === g.clubId ? 'home' : f.away === g.clubId ? 'away' : null,
    minute: 0, status: 'live', paused: false, silent, instant: false,
    score: { home: 0, away: 0 }, stats: { home: emptyStats(), away: emptyStats() },
    teams: { home, away }, events: [], goals: [], alert: null,
    strength: { home: teamAvg(home), away: teamAvg(away) },
  };
  pushEvent(m, 'whistle', null, `Úvodní hvizd! ${home.name} – ${away.name}. Dějiště: ${CLUB_BY_ID[f.home].stadium}.`);
  return m;
}

function bestBenchFor(T, slot) {
  if (!T.bench.length) return null;
  return T.bench.reduce((b, e) => (effRating(e, slot) > effRating(b, slot) ? e : b));
}

function doSub(m, side, outId, inId) {
  const T = m.teams[side];
  if (T.subs >= MAX_SUBS || m.status === 'finished') return false;
  const oi = T.onPitch.findIndex((e) => e.id === outId);
  const bi = T.bench.findIndex((e) => e.id === inId);
  if (oi < 0 || bi < 0) return false;
  const out = T.onPitch[oi];
  if (out.sentOff) return false;
  const inn = T.bench[bi];
  let slot = out.slot;
  if (inn.pos === 'BR' && !T.onPitch.some((e) => !e.sentOff && e.slot === 'BR' && e.id !== out.id)) slot = 'BR';
  inn.slot = slot;
  inn.subIn = true;
  T.onPitch.splice(oi, 1, inn);
  T.bench.splice(bi, 1);
  T.out.push(out);
  T.subs += 1;
  pushEvent(m, 'sub', side, `Střídání (${T.nick}): na hřiště přichází ${inn.name}, odchází ${out.name}.`);
  if (m.alert && out.injured) m.alert = null;
  return true;
}

function changeTactics(m, side, formation, style) {
  const T = m.teams[side];
  if ((!formation || formation === T.formation) && (!style || style === T.style)) return;
  if (formation && formation !== T.formation) {
    const act = active(T);
    const map = reassignSlots(act, formation);
    act.forEach((e) => { e.slot = map.get(e.id); });
    T.formation = formation;
  }
  if (style) T.style = style;
  pushEvent(m, 'tactic', side, `${T.nick} mění taktiku: ${T.formation}, ${STYLES[T.style].label.toLowerCase()} styl.`);
}

function aiManage(m, side) {
  const T = m.teams[side];
  if (T.isUser && !m.instant) return;
  const inj = T.onPitch.find((e) => e.injured && !e.sentOff);
  if (inj && T.subs < MAX_SUBS) { const rep = bestBenchFor(T, inj.slot); if (rep) doSub(m, side, inj.id, rep.id); }
  const hasGK = T.onPitch.some((e) => !e.sentOff && e.slot === 'BR');
  if (!hasGK && T.subs < MAX_SUBS) {
    const gk = T.bench.find((e) => e.pos === 'BR');
    const weakest = active(T).filter((e) => e.slot !== 'BR').sort((a, b) => effRating(a, a.slot) - effRating(b, b.slot))[0];
    if (gk && weakest) doSub(m, side, weakest.id, gk.id);
  }
  if (T.isUser) return;
  if (m.minute >= 58 && T.subs < MAX_SUBS && rnd() < 0.12) {
    const tired = active(T).filter((e) => e.slot !== 'BR').sort((a, b) => a.fitness - b.fitness)[0];
    if (tired && tired.fitness < 72) {
      const rep = bestBenchFor(T, tired.slot);
      if (rep && rep.ovr >= tired.ovr - 10) doSub(m, side, tired.id, rep.id);
    }
  }
  const diff = m.score[side] - m.score[other(side)];
  if (m.minute === 70 && diff < 0 && T.style !== 'att') changeTactics(m, side, null, 'att');
  if (m.minute === 80 && diff === 1 && T.style !== 'def') changeTactics(m, side, null, 'def');
}

function scoreGoal(m, side, shooter, assist, pen, text) {
  m.score[side] += 1;
  shooter.goals += 1;
  if (assist) assist.assists += 1;
  m.goals.push({ minute: m.minute, side, playerId: shooter.id, name: shooter.name, assist: assist ? assist.name : null, pen });
  const T = m.teams[side];
  const base = text || tpl(GOAL_T, { p: shooter.name, t: T.nick });
  pushEvent(m, 'goal', side, `${base}${assist ? ` Asistence: ${assist.name}.` : ''} Stav ${m.score.home}:${m.score.away}.`);
}

function onSentOff(m, side, pl) {
  const T = m.teams[side];
  if (!T.isUser || m.silent || m.instant) return;
  if (pl.slot === 'BR' && T.subs < MAX_SUBS && T.bench.some((e) => e.pos === 'BR')) {
    m.paused = true;
    m.alert = { kind: 'red', text: `Vyloučen brankář ${pl.name}! Stáhni hráče z pole a pošli do branky náhradního gólmana.` };
  } else m.alert = { kind: 'red', text: `${pl.name} byl vyloučen – tým dohrává v oslabení.` };
}

function giveYellow(m, side, pl, reason) {
  const T = m.teams[side];
  pl.yellow += 1;
  m.stats[side].yellow += 1;
  if (pl.yellow >= 2) {
    pl.sentOff = true;
    m.stats[side].red += 1;
    pushEvent(m, 'red', side, `Druhá žlutá a tím i červená! ${pl.name} (${T.nick}) musí opustit hřiště.`);
    onSentOff(m, side, pl);
  } else pushEvent(m, 'yellow', side, `Žlutá karta: ${pl.name} (${T.nick}) za ${reason}.`);
}

function giveRed(m, side, pl) {
  const T = m.teams[side];
  pl.sentOff = true;
  pl.straightRed = true;
  m.stats[side].red += 1;
  pushEvent(m, 'red', side, `Červená karta! ${pl.name} (${T.nick}) byl vyloučen za surový zákrok.`);
  onSentOff(m, side, pl);
}

function resolveShot(m, side) {
  const T = m.teams[side]; const O = m.teams[other(side)];
  const act = active(T);
  if (!act.length) return;
  const shooter = weightedPick(act, (e) => (SHOOT_W[e.slot] || 1) * Math.pow(effRating(e, e.slot) / 70, 1.5) * (e.injured ? 0.2 : 1));
  const mates = act.filter((e) => e.id !== shooter.id);
  const assist = mates.length && rnd() < 0.72 ? weightedPick(mates, (e) => (ASSIST_W[e.slot] || 1) * (effRating(e, e.slot) / 70)) : null;
  const gk = active(O).find((e) => e.slot === 'BR');
  const sEff = effRating(shooter, shooter.slot) * (shooter.injured ? 0.4 : 1);
  const gEff = gk ? effRating(gk, 'BR') * (gk.injured ? 0.4 : 1) : 25;
  m.stats[side].shots += 1;
  const onT = clamp(0.36 + (sEff - 65) / 200, 0.25, 0.55);
  if (rnd() < onT) {
    m.stats[side].onTarget += 1;
    const pg = clamp(0.25 * Math.pow(sEff / gEff, 1.05), 0.1, 0.55);
    if (rnd() < pg) scoreGoal(m, side, shooter, assist, false);
    else {
      pushEvent(m, 'save', side, tpl(SAVE_T, { p: shooter.name, gk: gk ? gk.name : 'improvizovaný brankář' }));
      if (rnd() < 0.35) m.stats[side].corners += 1;
    }
  } else {
    if (rnd() < 0.09) pushEvent(m, 'post', side, tpl(POST_T, { p: shooter.name }));
    else pushEvent(m, 'miss', side, tpl(MISS_T, { p: shooter.name }));
    if (rnd() < 0.15) m.stats[side].corners += 1;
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
  pushEvent(m, 'penalty', side, `Penalta pro tým ${T.nick}! ${fouler.name} fauloval ve vápně.`);
  const p = clamp(0.78 + (effRating(taker, taker.slot) - (gk ? effRating(gk, 'BR') : 25)) / 200, 0.6, 0.92);
  const r = rnd();
  if (r < p) {
    m.stats[side].onTarget += 1;
    scoreGoal(m, side, taker, null, true, `GÓL z penalty! ${taker.name} se nemýlí a posílá míč k tyči.`);
  } else if (r < p + (1 - p) * 0.6) {
    m.stats[side].onTarget += 1;
    pushEvent(m, 'save', side, `${gk ? gk.name : 'Brankář'} penaltu chytá! ${taker.name} neuspěl.`);
  } else pushEvent(m, 'miss', side, `${taker.name} poslal penaltu vedle branky!`);
  if (rnd() < 0.45) giveYellow(m, os, fouler, 'faul ve vápně');
}

function filler(m, side) {
  const T = m.teams[side]; const O = m.teams[other(side)];
  const p = weightedPick(active(T), (e) => PLAY_W[e.slot] || 1);
  const q = weightedPick(active(O), (e) => FOUL_W[e.slot] || 1);
  if (!p || !q) return;
  pushEvent(m, 'play', side, tpl(FILLER_T, { p: surname(p.name), q: surname(q.name), t: T.nick }));
  if (rnd() < 0.05) m.stats[side].corners += 1;
}

function resolveFoul(m, side) {
  if (rnd() >= 0.13) return;
  const T = m.teams[side];
  const act = active(T);
  if (!act.length) return;
  m.stats[side].fouls += 1;
  const pl = weightedPick(act, (e) => (FOUL_W[e.slot] || 1) * (e.yellow ? 0.3 : 1));
  const r = rnd();
  if (r < 0.0025) giveRed(m, side, pl);
  else if (r < 0.0025 + 0.14 * STYLES[T.style].cards * (pl.yellow ? 0.5 : 1)) giveYellow(m, side, pl, pick(CARD_REASONS));
}

function resolveInjury(m, side) {
  const T = m.teams[side];
  const act = active(T).filter((e) => !e.injured);
  if (!act.length) return;
  const tiredF = act.reduce((s, e) => s + (e.fitness < 55 ? 2 : 1), 0) / 11;
  if (rnd() >= 0.0014 * tiredF) return;
  const pl = weightedPick(act, (e) => 1 + (100 - e.fitness) / 25);
  pl.injured = true;
  pl.injuryWeeks = randInt(1, 3) + (rnd() < 0.3 ? randInt(1, 3) : 0);
  pushEvent(m, 'injury', side, `${pl.name} (${T.nick}) zůstal ležet na trávníku a drží se za ${pick(BODY_PARTS)}. Vypadá to na zranění.`);
  if (T.isUser && !m.silent && !m.instant) {
    if (T.subs < MAX_SUBS && T.bench.length) {
      m.paused = true;
      m.alert = { kind: 'injury', text: `${pl.name} se zranil a nemůže plnohodnotně pokračovat. Proveď střídání.` };
    } else m.alert = { kind: 'injury', text: `${pl.name} se zranil, střídat už ale nemůžeš.` };
  }
}

function drainFitness(T) {
  T.onPitch.forEach((e) => {
    if (e.sentOff) return;
    const ageF = e.age >= 31 ? 1.15 : e.age <= 21 ? 0.92 : 1;
    const d = 0.24 * STYLES[T.style].drain * ageF * rand(0.8, 1.2) * (e.slot === 'BR' ? 0.35 : 1);
    e.fitness = Math.max(5, e.fitness - d);
  });
}

function stepMinute(m) {
  if (m.status === 'finished' || m.minute >= 90) return m;
  m.minute += 1;
  if (m.minute === 46) pushEvent(m, 'whistle', null, 'Začíná druhý poločas!');
  aiManage(m, 'home');
  aiManage(m, 'away');
  const H = m.teams.home; const A = m.teams.away;
  const pw = { home: teamPowers(H), away: teamPowers(A) };
  const mh = Math.pow(pw.home.mid, 1.4); const ma = Math.pow(pw.away.mid, 1.4);
  const possH = clamp(mh / (mh + ma) + 0.03 + STYLES[H.style].poss - STYLES[A.style].poss, 0.22, 0.78);
  const side = rnd() < possH ? 'home' : 'away';
  const os = other(side);
  m.stats[side].poss += 1;
  const ratio = (pw[side].att * (side === 'home' ? 1.08 : 1)) / (pw[os].def * 0.636);
  const chance = clamp(0.25 * Math.pow(ratio, 1.15) * STYLES[m.teams[side].style].att * STYLES[m.teams[os].style].conc, 0.04, 0.6);
  const roll = rnd();
  if (roll < 0.0032) resolvePenalty(m, side);
  else if (roll < chance) resolveShot(m, side);
  else filler(m, side);
  resolveFoul(m, 'home');
  resolveFoul(m, 'away');
  resolveInjury(m, 'home');
  resolveInjury(m, 'away');
  drainFitness(H);
  drainFitness(A);
  if (m.minute === 45) {
    [H, A].forEach((T) => active(T).forEach((e) => { e.fitness = Math.min(100, e.fitness + 4); }));
    pushEvent(m, 'whistle', null, `Konec prvního poločasu. Na tabuli svítí ${m.score.home}:${m.score.away}.`);
    if (!m.silent && !m.instant) m.status = 'halftime';
  }
  if (m.minute >= 90) {
    m.status = 'finished';
    pushEvent(m, 'whistle', null, `Konec zápasu! ${H.name} ${m.score.home}:${m.score.away} ${A.name}.`);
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
  while (m.minute < 90) stepMinute(m);
  m.instant = false;
  return m;
}

function simulateSilentMatch(g, f) {
  const m = createMatch(g, f, true);
  while (m.minute < 90) stepMinute(m);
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
      const s = e.goals * 3 + e.assists * 2 + (won ? 1.2 : 0) + (clean && (e.slot === 'BR' || e.slot === 'OBR') ? 1.2 : 0) + e.ovr / 40 + rnd() * 0.6;
      if (s > bestScore) { bestScore = s; best = { ...e, side, club: T.name }; }
    });
  });
  return best;
}

/* ==========================================================================
   HERNÍ CYKLUS: NOVÁ HRA, KOLO, SEZÓNA
   ========================================================================== */

function createGame(clubId, managerName) {
  const used = new Set();
  const players = {};
  CLUBS.forEach((c) => { players[c.id] = generateSquad(c, used); });
  const aiTactics = {};
  CLUBS.forEach((c) => {
    const style = c.strength >= 72 ? pick(['bal', 'att']) : c.strength <= 64 ? pick(['def', 'bal']) : pick(['def', 'bal', 'att']);
    aiTactics[c.id] = { formation: pick(Object.keys(FORMATIONS)), style };
  });
  const club = CLUB_BY_ID[clubId];
  const { lineup, bench } = autoLineup(players[clubId], '4-4-2');
  const g = {
    version: SAVE_VERSION, managerName: managerName.trim() || 'Neznámý trenér', clubId, season: 1, round: 0,
    players, aiTactics, formation: '4-4-2', style: 'bal', lineup, bench,
    fixtures: generateFixtures(CLUBS.map((c) => c.id)),
    balance: club.budget, finances: [], board: 65, inbox: [], market: [], history: [],
    seasonOver: false, gameOver: null,
  };
  g.market = generateMarket(g);
  const exp = EXPECT[club.expect];
  const best = [...players[clubId]].sort((a, b) => b.ovr - a.ovr)[0];
  const first = g.fixtures[0].find((f) => f.home === clubId || f.away === clubId);
  const opp = CLUB_BY_ID[first.home === clubId ? first.away : first.home];
  addMsg(g, 'kadr', 'Zpráva od asistenta trenéra', `Připravil jsem základní sestavu v rozestavení 4-4-2. Nejlepším hráčem kádru je ${best.name} (${POS_LABEL[best.pos].toLowerCase()}, OVR ${best.ovr}). Sestavu i taktiku můžeš kdykoli upravit v záložce Kádr a taktika.`);
  addMsg(g, 'liga', `Los ligy ${seasonLabel(1)} je hotový`, `Ročník má ${ROUNDS} kol, každý tým se s každým utká doma i venku. V úvodním kole nás čeká ${opp.name} (${first.home === clubId ? 'doma' : 'venku'}).`);
  addMsg(g, 'vedeni', `Vítejte v klubu ${club.name}!`, `Představenstvo vás jmenovalo hlavním trenérem. Pro sezónu ${seasonLabel(1)} očekáváme: ${exp.label} (alespoň ${exp.target}. místo).\n\nKlubová pokladna: ${fmtFull(club.budget)}. Hospodařte rozumně – trvale záporný zůstatek vedení nebude tolerovat.`);
  return g;
}

function boardEvaluation(g, pos) {
  const exp = EXPECT[CLUB_BY_ID[g.clubId].expect];
  const b = g.board;
  const posText = pos <= exp.target ? `Aktuální ${pos}. místo odpovídá cíli (${exp.label}).` : `Aktuální ${pos}. místo zaostává za cílem (${exp.label}, alespoň ${exp.target}. místo).`;
  if (b >= 75) return `${posText} Představenstvo je s vaší prací nadmíru spokojeno a fanoušci jsou nadšení.`;
  if (b >= 50) return `${posText} Vedení je spokojené, ale očekává, že tým udrží výkonnost.`;
  if (b >= 30) return `${posText} Vedení začíná být nervózní. Potřebujeme lepší výsledky.`;
  return `${posText} Vaše pozice je vážně ohrožena. Další série neúspěchů může znamenat konec.`;
}

function fireManager(g, reason) {
  if (g.gameOver) return;
  g.gameOver = { reason, season: g.season, round: Math.min(g.round + 1, ROUNDS) };
  addMsg(g, 'vedeni', 'Odvolání z funkce', reason);
}

function applyMatchToPlayers(g, m) {
  ['home', 'away'].forEach((side) => {
    const T = m.teams[side];
    const isUser = T.clubId === g.clubId;
    const byId = Object.fromEntries(g.players[T.clubId].map((p) => [p.id, p]));
    [...T.onPitch, ...T.out].forEach((e) => {
      const p = byId[e.id];
      if (!p) return;
      p.apps += 1;
      p.goals += e.goals;
      p.assists += e.assists;
      const oldY = p.yellows;
      if (e.yellow >= 1) p.yellows += 1;
      if (e.sentOff) {
        p.reds += 1;
        p.suspended = Math.max(p.suspended, e.straightRed ? 2 : 1);
        if (isUser) addMsg(g, 'kadr', `Trest pro hráče ${p.name}`, `${p.name} byl vyloučen a disciplinární komise mu udělila zákaz startu na ${p.suspended} ${plural(p.suspended, 'zápas', 'zápasy', 'zápasů')}.`);
      } else if (Math.floor(p.yellows / 5) > Math.floor(oldY / 5)) {
        p.suspended = Math.max(p.suspended, 1);
        if (isUser) addMsg(g, 'kadr', `${p.name} si odpyká trest`, `${p.name} obdržel v sezóně už ${p.yellows}. žlutou kartu a příští zápas vynechá.`);
      }
      if (e.injured) {
        p.injury = Math.max(p.injury, e.injuryWeeks);
        if (isUser) addMsg(g, 'zraneni', `Zranění: ${p.name}`, `Lékaři po vyšetření potvrdili, že ${p.name} bude mimo hru přibližně ${e.injuryWeeks} ${plural(e.injuryWeeks, 'týden', 'týdny', 'týdnů')}.`);
      }
      p.fitness = Math.round(e.fitness);
    });
  });
}

function advanceRound(g, m) {
  const ri = g.round;
  const fixtures = g.fixtures[ri];
  const user = g.clubId;
  const club = CLUB_BY_ID[user];
  const uf = fixtures.find((f) => f.home === user || f.away === user);
  const userSide = uf.home === user ? 'home' : 'away';

  const sims = fixtures.filter((f) => f.id !== uf.id).map((f) => ({ f, sm: simulateSilentMatch(g, f) }));

  Object.entries(g.players).forEach(([cid, squad]) => squad.forEach((p) => {
    if (p.suspended > 0) p.suspended -= 1;
    if (p.injury > 0) {
      p.injury -= 1;
      if (p.injury === 0 && cid === user) addMsg(g, 'zraneni', `${p.name} je zpět`, `${p.name} se po zranění vrátil do plného tréninku a je k dispozici pro další zápas.`);
    }
  }));

  const record = (f, mm) => {
    f.played = true;
    f.hg = mm.score.home;
    f.ag = mm.score.away;
    f.scorers = mm.goals.map((x) => ({ minute: x.minute, side: x.side, name: x.name, pen: x.pen }));
  };
  record(uf, m);
  applyMatchToPlayers(g, m);
  sims.forEach(({ f, sm }) => { record(f, sm); applyMatchToPlayers(g, sm); });

  const gf = m.score[userSide]; const ga = m.score[other(userSide)];
  const result = gf > ga ? 'V' : gf < ga ? 'P' : 'R';
  const played = new Set([...m.teams[userSide].onPitch, ...m.teams[userSide].out].map((e) => e.id));
  const squad = g.players[user];
  const avgOvr = squad.reduce((s, p) => s + p.ovr, 0) / squad.length;
  squad.forEach((p) => {
    const inMatch = played.has(p.id);
    let d = 0;
    if (result === 'V') d = inMatch ? 7 + (gf - ga >= 3 ? 3 : 0) : 2;
    else if (result === 'R') d = inMatch ? 1 : -1;
    else d = inMatch ? -6 : -3;
    if (inMatch) p.bench = 0; else if (isAvailable(p) || p.suspended > 0) p.bench += 1;
    if (!inMatch && p.ovr >= avgOvr + 2 && isAvailable(p)) d -= 2;
    p.morale = clamp(Math.round(p.morale + d + (60 - p.morale) * 0.05), 5, 100);
    if (p.bench === 3 && p.ovr >= avgOvr && p.morale < 50 && isAvailable(p)) addMsg(g, 'kadr', `${p.name} je nespokojený`, `${p.name} si stěžuje, že už třikrát za sebou nedostal příležitost. Jeho morálka klesá – zvaž, zda mu dát šanci, nebo ho prodat.`);
  });
  Object.values(g.players).forEach((sq) => sq.forEach((p) => { p.fitness = clamp(Math.round(p.fitness + (100 - p.fitness) * 0.5 + 5), 0, 100); }));

  if (rnd() < 0.05) {
    const cands = squad.filter(isAvailable);
    if (cands.length) {
      const p = pick(cands);
      p.injury = randInt(1, 2);
      addMsg(g, 'zraneni', `Zranění v tréninku: ${p.name}`, `${p.name} si v tréninku přivodil lehké zranění a bude chybět ${p.injury} ${plural(p.injury, 'týden', 'týdny', 'týdnů')}.`);
    }
  }

  const table = computeTable(g);
  const row = table.find((r) => r.id === user);
  const sponsor = Math.round(club.rep * club.rep * 60);
  const tv = 250000;
  const gate = userSide === 'home' ? Math.round(club.rep * club.rep * 260 * rand(0.85, 1.15) * (1 + (6.5 - row.pos) / 25)) : 0;
  const wages = squad.reduce((s, p) => s + p.wage, 0);
  g.balance += sponsor + tv + gate - wages;
  g.finances.push({ season: g.season, round: ri + 1, sponsor, tv, gate, wages, balance: g.balance });
  if (g.finances.length > 40) g.finances = g.finances.slice(-40);

  const exp = EXPECT[club.expect];
  const pts = result === 'V' ? 3 : result === 'R' ? 1 : 0;
  const expected = clamp(1.35 + (m.strength[userSide] - m.strength[other(userSide)]) * 0.09 + (userSide === 'home' ? 0.15 : -0.15), 0.3, 2.6);
  g.board = clamp(g.board + (pts - expected) * 1.8 + (55 - g.board) * 0.04, 0, 100);
  if (g.balance < 0) g.board = clamp(g.board - 3, 0, 100);
  if ((ri + 1) % 4 === 0 && ri + 1 < ROUNDS) {
    if (row.pos <= exp.target) g.board = clamp(g.board + 3, 0, 100);
    else if (row.pos > exp.target + 3) g.board = clamp(g.board - 5, 0, 100);
    addMsg(g, 'vedeni', 'Hodnocení představenstva', `${boardEvaluation(g, row.pos)}\n\nDůvěra vedení: ${Math.round(g.board)} %. Stav pokladny: ${fmtFull(g.balance)}.`);
  }

  const leader = CLUB_BY_ID[table[0].id];
  const lines = fixtures.map((f) => `${CLUB_BY_ID[f.home].name} ${f.hg}:${f.ag} ${CLUB_BY_ID[f.away].name}`).join('\n');
  const opp = CLUB_BY_ID[userSide === 'home' ? uf.away : uf.home];
  const scorers = m.goals.filter((x) => x.side === userSide).map((x) => `${x.name} (${x.minute}.${x.pen ? ', pen.' : ''})`).join(', ');
  const verdict = result === 'V' ? 'Výhra' : result === 'R' ? 'Remíza' : 'Prohra';
  addMsg(g, 'liga', `${ri + 1}. kolo: ${verdict} ${gf}:${ga} s týmem ${opp.name}`, `${scorers ? `Naši střelci: ${scorers}.\n` : ''}Po ${ri + 1}. kole jsme na ${row.pos}. místě s ${row.pts} ${plural(row.pts, 'bodem', 'body', 'body')}. Tabulku vede ${leader.name} (${table[0].pts} b.).\n\nVýsledky kola:\n${lines}`);

  g.inbox.forEach((msg) => { if (msg.offer && msg.offer.status === 'pending' && ri + 1 > msg.offer.expires) msg.offer.status = 'expired'; });
  maybeOffer(g);
  if ((ri + 1) % 3 === 0 && ri + 1 < ROUNDS) {
    refreshMarket(g);
    addMsg(g, 'prestupy', 'Aktualizace přestupního trhu', 'Skauti zmapovali trh – na přestupní listině se objevili noví hráči. Podívej se do záložky Přestupy.');
  }
  CLUBS.forEach((c) => { if (c.id !== user) refillSquad(g, c.id); });

  if (g.balance < -20000000) fireManager(g, `Klub je v hluboké finanční krizi (${fmtFull(g.balance)}). Představenstvo vás odvolalo z funkce hlavního trenéra.`);
  else if (g.board <= 0) fireManager(g, 'Představenstvo ztratilo důvěru ve vaši práci a s okamžitou platností vás odvolalo z funkce hlavního trenéra.');

  g.round = ri + 1;
  if (g.round >= ROUNDS && !g.gameOver) endSeason(g);
}

function endSeason(g) {
  const table = computeTable(g);
  const row = table.find((r) => r.id === g.clubId);
  const exp = EXPECT[CLUB_BY_ID[g.clubId].expect];
  const prize = PRIZES[row.pos - 1];
  g.balance += prize;
  let delta; let verdict;
  if (row.pos <= exp.target) { delta = 18; verdict = `Cíl sezóny (${exp.label}) jste splnil. Představenstvo je nadšené a pevně za vámi stojí.`; } else if (row.pos <= exp.target + 2) { delta = -6; verdict = `Cíl (${exp.label}) se těsně nepodařilo splnit. Vedení v příští sezóně očekává zlepšení.`; } else { delta = -18; verdict = `Sezóna skončila hluboko pod očekáváním (${exp.label}). Vaše pozice je vážně ohrožena.`; }
  if (row.pos >= 11) { delta -= 10; verdict += ' Tým navíc skončil v sestupovém pásmu a v soutěži zůstal jen díky jejímu rozšíření.'; }
  g.board = clamp(g.board + delta, 0, 100);
  const champion = CLUB_BY_ID[table[0].id];
  g.history.push({ season: g.season, pos: row.pos, pts: row.pts, w: row.w, d: row.d, l: row.l, gf: row.gf, ga: row.ga, champion: champion.name });
  g.seasonOver = true;
  const best = topScorers(g, 1)[0];
  addMsg(g, 'liga', `${champion.name} je mistrem ligy!`, `${champion.name} ovládl ročník ${seasonLabel(g.season)} se ziskem ${table[0].pts} bodů.${best ? ` Králem střelců se stal ${best.name} (${CLUB_BY_ID[best.clubId].name}) s ${best.goals} ${plural(best.goals, 'gólem', 'góly', 'góly')}.` : ''}`);
  addMsg(g, 'vedeni', `Hodnocení sezóny ${seasonLabel(g.season)}`, `Konečné umístění: ${row.pos}. místo (${row.pts} b., skóre ${row.gf}:${row.ga}). Prémie za umístění: ${fmtFull(prize)}.\n\n${verdict}\n\nDůvěra vedení: ${Math.round(g.board)} %.`);
  if (g.board <= 0) fireManager(g, 'Po nepovedené sezóně se představenstvo rozhodlo s vámi ukončit spolupráci.');
}

function startNewSeason(g) {
  g.season += 1;
  g.round = 0;
  g.seasonOver = false;
  const used = allNames(g);
  CLUBS.forEach((c) => {
    const isUser = c.id === g.clubId;
    const kept = [];
    g.players[c.id].forEach((p) => {
      p.age += 1;
      const dev = p.age <= 21 ? randInt(1, 5) : p.age <= 24 ? randInt(0, 3) : p.age <= 28 ? randInt(-1, 2) : p.age <= 31 ? randInt(-3, 1) : randInt(-5, -1);
      p.ovr = clamp(p.ovr + dev, 50, 90);
      p.value = calcValue(p.ovr, p.age);
      p.wage = Math.round(Math.max(p.wage, calcWage(p.ovr) * 0.9) / 500) * 500;
      Object.assign(p, { goals: 0, assists: 0, apps: 0, yellows: 0, reds: 0, suspended: 0, injury: 0, fitness: 100, bench: 0, morale: Math.round((p.morale + 65) / 2) });
      const retire = p.age >= 37 || (p.age >= 34 && rnd() < (p.age - 32) * 0.2);
      if (retire) { if (isUser) addMsg(g, 'kadr', `${p.name} ukončil kariéru`, `${p.name} (${p.age} let) se rozhodl pověsit kopačky na hřebík. Děkujeme za odvedenou práci!`); } else kept.push(p);
    });
    g.players[c.id] = kept;
    let youth = isUser ? 2 : Math.max(0, 20 - kept.length);
    if (isUser && kept.length + youth > MAX_SQUAD) youth = Math.max(0, MAX_SQUAD - kept.length);
    if (isUser && kept.length + youth < MIN_SQUAD + 2) youth = MIN_SQUAD + 2 - kept.length;
    for (let i = 0; i < youth; i++) {
      const y = makePlayer(neededPosition(kept), c.strength - 7, used, { age: randInt(17, 19) });
      kept.push(y);
      if (isUser) addMsg(g, 'kadr', `Talent z akademie: ${y.name}`, `Do A-týmu se z juniorky posunul ${y.name} (${POS_LABEL[y.pos].toLowerCase()}, ${y.age} let, OVR ${y.ovr}).`);
    }
  });
  CLUBS.forEach((c) => { if (c.id !== g.clubId && rnd() < 0.4) g.aiTactics[c.id].formation = pick(Object.keys(FORMATIONS)); });
  g.fixtures = generateFixtures(CLUBS.map((c) => c.id));
  g.market = generateMarket(g);
  repairLineup(g);
  const exp = EXPECT[CLUB_BY_ID[g.clubId].expect];
  addMsg(g, 'vedeni', `Startuje sezóna ${seasonLabel(g.season)}`, `Hráči prošli letní přípravou, mladíci se zlepšili a zkušení borci o kousek zestárli. Cíl vedení zůstává: ${exp.label} (alespoň ${exp.target}. místo). Důvěra vedení: ${Math.round(g.board)} %.`);
}

/* ==========================================================================
   UI – SDÍLENÉ KOMPONENTY
   ========================================================================== */

const GLOBAL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600;700&display=swap');
.fm-root{font-family:'Barlow',ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased}
.fm-display{font-family:'Barlow Condensed','Barlow',ui-sans-serif,system-ui,sans-serif;letter-spacing:.01em}
.fm-pitch{background:repeating-linear-gradient(180deg,#14532d 0,#14532d 10%,#166534 10%,#166534 20%)}
.fm-scroll::-webkit-scrollbar{height:6px;width:6px}.fm-scroll::-webkit-scrollbar-thumb{background:#334155;border-radius:9px}.fm-scroll::-webkit-scrollbar-track{background:transparent}
@keyframes fmPulse{0%,100%{opacity:1}50%{opacity:.3}}.fm-live{animation:fmPulse 1.2s ease-in-out infinite}
@keyframes fmGoal{0%{background-color:rgba(52,211,153,.35)}100%{background-color:rgba(52,211,153,.07)}}.fm-goal{animation:fmGoal 1.8s ease-out}
@media (prefers-reduced-motion:reduce){.fm-live,.fm-goal{animation:none}}
`;

const cardCls = 'rounded-2xl border border-slate-800 bg-slate-900/70 shadow-lg shadow-black/20';
const btnPrimary = 'inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 font-semibold text-slate-950 transition-colors hover:bg-emerald-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-40';
const btnGhost = 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-700/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 disabled:cursor-not-allowed disabled:opacity-40';
const btnDanger = 'inline-flex items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 py-2.5 font-semibold text-white transition-colors hover:bg-rose-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 disabled:cursor-not-allowed disabled:opacity-40';
const thCls = 'px-2 py-2 text-left text-xs font-semibold text-slate-400';
const tdCls = 'px-2 py-2';

const SHIELD = 'polygon(50% 0, 100% 12%, 100% 60%, 50% 100%, 0 60%, 0 12%)';

function ClubBadge({ club, size = 'md' }) {
  const w = { sm: 26, md: 40, lg: 60, xl: 84 }[size];
  return (
    <div
      className="fm-display grid shrink-0 place-items-center font-bold text-white"
      style={{ width: w, height: Math.round(w * 1.12), clipPath: SHIELD, background: `linear-gradient(180deg, ${club.color} 0%, ${club.color} 64%, ${club.color2} 64%, ${club.color2} 72%, ${club.color} 72%)`, fontSize: Math.max(9, Math.round(w * 0.3)), paddingBottom: Math.round(w * 0.2), textShadow: '0 1px 3px rgba(0,0,0,.6)' }}
      aria-hidden="true"
    >
      {club.short}
    </div>
  );
}

function PosBadge({ pos }) {
  return <span className={`inline-flex w-11 shrink-0 justify-center rounded-md border px-1 py-0.5 text-xs font-bold ${POS_STYLE[pos]}`}>{pos}</span>;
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
        {Icon && <Icon className="h-5 w-5 text-emerald-400" />}
        {children}
      </h2>
      {right}
    </div>
  );
}

function Segmented({ options, value, onChange, disabled }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-slate-950/60 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          disabled={disabled}
          onClick={() => onChange(o.value)}
          className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${value === o.value ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'}`}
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

function StartScreen({ onStart }) {
  const [name, setName] = useState('');
  const [sel, setSel] = useState(null);
  const club = sel ? CLUB_BY_ID[sel] : null;
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-sm font-medium text-emerald-300">
            <Trophy className="h-4 w-4" /> Kariérní režim · Česká liga
          </div>
          <h1 className="fm-display text-5xl font-bold leading-none text-white sm:text-6xl">Fotbalový manažer</h1>
          <p className="mt-3 max-w-2xl text-base text-slate-400">Převezmi jeden z dvanácti klubů, sestav jedenáctku, vyhrávej zápasy v živé simulaci, hospodař s pokladnou a splň očekávání vedení. Hra se průběžně ukládá do prohlížeče.</p>
        </div>
        <div className={`${cardCls} w-full p-4 lg:max-w-sm`}>
          <label htmlFor="manager-name" className="mb-1.5 block text-sm font-medium text-slate-300">Jméno trenéra</label>
          <input id="manager-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={28} placeholder="např. Karel Brückner ml." className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-base text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none" />
          <button type="button" disabled={!sel} onClick={() => onStart(sel, name)} className={`${btnPrimary} mt-3 w-full`}>
            <Play className="h-4 w-4" /> {club ? `Převzít ${club.name}` : 'Vyber si klub'}
          </button>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {CLUBS.map((c) => {
          const exp = EXPECT[c.expect];
          const isSel = sel === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setSel(c.id)}
              className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${isSel ? 'border-emerald-400 bg-slate-800/80 ring-2 ring-emerald-400/40' : 'border-slate-800 bg-slate-900/70 hover:border-slate-600 hover:bg-slate-800/60'}`}
            >
              <div className="absolute inset-y-0 left-0 w-1" style={{ background: c.color }} />
              <div className="flex items-start gap-3">
                <ClubBadge club={c} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="fm-display truncate text-lg font-bold leading-tight text-white">{c.name}</div>
                  <div className="text-xs text-slate-400">{c.city} · {c.stadium}</div>
                </div>
                {isSel && <Check className="h-5 w-5 shrink-0 text-emerald-400" />}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-slate-950/60 py-1.5"><div className="text-xs text-slate-500">Rozpočet</div><div className="fm-display text-base font-bold text-emerald-300">{fmtMoney(c.budget).replace(' Kč', '')}</div></div>
                <div className="rounded-lg bg-slate-950/60 py-1.5"><div className="text-xs text-slate-500">Síla</div><div className="fm-display text-base font-bold text-sky-300">{Math.round(c.strength)}</div></div>
                <div className="rounded-lg bg-slate-950/60 py-1.5"><div className="text-xs text-slate-500">Prestiž</div><div className="fm-display text-base font-bold text-amber-300">{c.rep}</div></div>
              </div>
              <div className={`mt-3 inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${exp.tone}`}><Flag className="h-3 w-3" />{exp.label}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ==========================================================================
   HLAVIČKA A NAVIGACE
   ========================================================================== */

const TABS = [
  { id: 'prehled', label: 'Přehled', icon: LayoutDashboard },
  { id: 'kadr', label: 'Kádr a taktika', icon: Shirt },
  { id: 'zapas', label: 'Zápas', icon: Swords },
  { id: 'liga', label: 'Liga a rozpis', icon: Trophy },
  { id: 'prestupy', label: 'Přestupy', icon: ArrowLeftRight },
];

function Header({ game, tab, setTab, match, onRestart, storageOk, unread }) {
  const club = CLUB_BY_ID[game.clubId];
  const bi = boardInfo(game.board);
  const live = match && match.teams && match.status !== 'finished';
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto max-w-7xl px-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <ClubBadge club={club} size="md" />
            <div className="min-w-0">
              <div className="fm-display truncate text-xl font-bold leading-tight text-white">{club.name}</div>
              <div className="truncate text-xs text-slate-400">{game.managerName} · Sezóna {seasonLabel(game.season)} · {game.seasonOver ? 'sezóna skončila' : `${game.round + 1}. kolo z ${ROUNDS}`}</div>
            </div>
          </div>
          {live && (
            <button type="button" onClick={() => setTab('zapas')} className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-sm font-semibold text-rose-200">
              <span className="fm-live h-2 w-2 rounded-full bg-rose-500" />
              {match.teams.home.short} {match.score.home}:{match.score.away} {match.teams.away.short} · {match.minute}′
            </button>
          )}
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="flex items-center justify-end gap-1 text-xs text-slate-400"><Wallet className="h-3.5 w-3.5" />Pokladna</div>
              <div className={`fm-display text-lg font-bold tabular-nums ${game.balance < 0 ? 'text-rose-400' : 'text-emerald-300'}`}>{fmtMoney(game.balance)}</div>
            </div>
            <div className="hidden w-32 sm:block">
              <div className="flex items-center justify-between text-xs text-slate-400"><span className="flex items-center gap-1"><Landmark className="h-3.5 w-3.5" />Vedení</span><span className={`font-semibold ${bi.cls}`}>{Math.round(game.board)}%</span></div>
              <div className="mt-1.5"><Bar value={game.board} cls={bi.bar} /></div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`hidden items-center gap-1 text-xs md:flex ${storageOk ? 'text-slate-500' : 'text-amber-400'}`} title={storageOk ? 'Hra se automaticky ukládá do prohlížeče' : 'Prohlížeč nepovoluje ukládání – postup se po zavření ztratí'}>
                <Save className="h-3.5 w-3.5" />{storageOk ? 'Uloženo' : 'Neukládá se'}
              </span>
              <button type="button" onClick={onRestart} className={btnGhost} title="Začít novou kariéru"><RotateCcw className="h-4 w-4" /><span className="hidden lg:inline">Nová kariéra</span></button>
            </div>
          </div>
        </div>
        <nav className="fm-scroll -mb-px flex gap-1 overflow-x-auto" aria-label="Hlavní navigace">
          {TABS.map((t) => {
            const Icon = t.icon;
            const on = tab === t.id;
            return (
              <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors ${on ? 'border-emerald-400 text-white' : 'border-transparent text-slate-400 hover:text-slate-200'}`}>
                <Icon className="h-4 w-4" />{t.label}
                {t.id === 'prehled' && unread > 0 && <span className="rounded-full bg-emerald-500 px-1.5 text-xs font-bold text-slate-950">{unread}</span>}
                {t.id === 'zapas' && live && <span className="fm-live h-2 w-2 rounded-full bg-rose-500" />}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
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
                  <span className="block text-xs text-slate-500">{t.label} · {seasonLabel(m.season)} · {Math.min(m.round + 1, ROUNDS)}. kolo</span>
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

function Dashboard({ game, table, match, onPlay, onFixLineup, onNewSeason, onRead, onOffer, setTab }) {
  const club = CLUB_BY_ID[game.clubId];
  const exp = EXPECT[club.expect];
  const row = table.find((r) => r.id === game.clubId);
  const fixture = !game.seasonOver ? game.fixtures[game.round].find((f) => f.home === game.clubId || f.away === game.clubId) : null;
  const oppId = fixture ? (fixture.home === game.clubId ? fixture.away : fixture.home) : null;
  const opp = oppId ? CLUB_BY_ID[oppId] : null;
  const oppRow = oppId ? table.find((r) => r.id === oppId) : null;
  const myR = useMemo(() => lineupRatings(userEntries(game)), [game]);
  const oppR = useMemo(() => (oppId ? lineupRatings(clubEntries(game, oppId)) : null), [game, oppId]);
  const issues = lineupIssues(game);
  const squad = game.players[game.clubId];
  const wages = squad.reduce((s, p) => s + p.wage, 0);
  const squadValue = squad.reduce((s, p) => s + p.value, 0);
  const last = game.finances[game.finances.length - 1];
  const bi = boardInfo(game.board);
  const injured = squad.filter((p) => p.injury > 0).length;
  const suspended = squad.filter((p) => p.suspended > 0).length;
  const avgFit = squad.reduce((s, p) => s + p.fitness, 0) / squad.length;
  const avgMor = squad.reduce((s, p) => s + p.morale, 0) / squad.length;
  const pi = row ? Math.max(0, Math.min(table.length - 5, row.pos - 3)) : 0;
  const mini = table.slice(pi, pi + 5);
  const myResults = [];
  game.fixtures.forEach((round, ri) => round.forEach((f) => { if (f.played && (f.home === game.clubId || f.away === game.clubId)) myResults.push({ ...f, ri }); }));
  const recent = myResults.slice(-5).reverse();
  const matchActive = match && match.status !== 'pre';
  const playLabel = match ? (match.status === 'finished' ? 'Pokračovat' : match.status === 'pre' ? 'Přejít k zápasu' : 'Pokračovat v zápase') : 'Odehrát další kolo';
  const lastSeason = game.history[game.history.length - 1];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        {game.seasonOver ? (
          <section className={`${cardCls} overflow-hidden`}>
            <div className="border-b border-slate-800 bg-gradient-to-r from-emerald-500/15 to-transparent p-5">
              <div className="text-sm font-semibold text-emerald-300">Konec sezóny {seasonLabel(game.season)}</div>
              <div className="fm-display mt-1 text-4xl font-bold text-white">{lastSeason ? `${lastSeason.pos}. místo` : 'Sezóna skončila'}</div>
              {lastSeason && <div className="mt-1 text-sm text-slate-400">{lastSeason.pts} bodů · {lastSeason.w}V {lastSeason.d}R {lastSeason.l}P · skóre {lastSeason.gf}:{lastSeason.ga} · mistr: {lastSeason.champion}</div>}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 p-5">
              <p className="max-w-lg text-sm text-slate-300">Hodnocení vedení najdeš ve schránce. V nové sezóně hráči zestárnou o rok, mladí se zlepší a do kádru přijdou talenty z akademie.</p>
              <button type="button" onClick={onNewSeason} className={btnPrimary}><Sparkles className="h-4 w-4" />Zahájit sezónu {seasonLabel(game.season + 1)}</button>
            </div>
          </section>
        ) : (
          <section className={`${cardCls} overflow-hidden`}>
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-300"><Calendar className="h-4 w-4 text-emerald-400" />Další zápas · {game.round + 1}. kolo</div>
              <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${fixture.home === game.clubId ? 'bg-emerald-500/15 text-emerald-300' : 'bg-sky-500/15 text-sky-300'}`}>{fixture.home === game.clubId ? 'DOMA' : 'VENKU'}</span>
            </div>
            <div className="grid items-center gap-4 p-5 sm:grid-cols-3">
              <div className="flex items-center gap-3 sm:flex-col sm:text-center">
                <ClubBadge club={club} size="lg" />
                <div><div className="fm-display text-lg font-bold leading-tight text-white">{club.name}</div><div className="text-xs text-slate-400">{row.pos}. místo · {row.pts} b.</div><div className="mt-1 flex sm:justify-center"><FormChips form={row.form} /></div></div>
              </div>
              <div className="text-center">
                <div className="fm-display text-4xl font-bold text-slate-500">VS</div>
                <div className="mt-1 text-xs text-slate-500">{CLUB_BY_ID[fixture.home].stadium}</div>
              </div>
              <div className="flex items-center gap-3 sm:flex-col sm:text-center">
                <ClubBadge club={opp} size="lg" />
                <div><div className="fm-display text-lg font-bold leading-tight text-white">{opp.name}</div><div className="text-xs text-slate-400">{oppRow.pos}. místo · {oppRow.pts} b. · {game.aiTactics[oppId].formation}, {STYLES[game.aiTactics[oppId].style].label.toLowerCase()}</div><div className="mt-1 flex sm:justify-center"><FormChips form={oppRow.form} /></div></div>
              </div>
            </div>
            <div className="space-y-2 border-t border-slate-800 px-5 py-4">
              <div className="mb-1 flex justify-between text-xs text-slate-500"><span>Naše sestava</span><span>Odhad soupeře</span></div>
              <CompareRow label="Útok" a={myR.att} b={oppR.att} />
              <CompareRow label="Záloha" a={myR.mid} b={oppR.mid} />
              <CompareRow label="Obrana" a={myR.def} b={oppR.def} />
              <CompareRow label="Brankář" a={myR.gk} b={oppR.gk} />
              <CompareRow label="Celkem" a={myR.overall} b={oppR.overall} />
            </div>
            {issues.length > 0 && !matchActive && (
              <div className="mx-5 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
                <div className="flex items-start gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><div>{issues.slice(0, 3).map((t) => <div key={t}>{t}</div>)}</div></div>
                <button type="button" onClick={onFixLineup} className={btnGhost}><Sparkles className="h-4 w-4" />Opravit automaticky</button>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-950/40 px-5 py-4">
              <div className="text-sm text-slate-400">{issues.length && !match ? 'Před výkopem asistent doplní chybějící hráče.' : 'Sestavu a taktiku můžeš upravit v záložce Kádr a taktika.'}</div>
              <button type="button" onClick={onPlay} className={`${btnPrimary} px-6 py-3 text-base`}><Play className="h-5 w-5" />{playLabel}</button>
            </div>
          </section>
        )}

        <section className={`${cardCls} p-5`}>
          <SectionTitle icon={Inbox} right={<span className="text-xs text-slate-500">{game.inbox.filter((m) => !m.read).length} nepřečtených</span>}>Schránka</SectionTitle>
          <InboxPanel game={game} onRead={onRead} onOffer={onOffer} />
        </section>
      </div>

      <div className="space-y-4">
        <section className={`${cardCls} p-5`}>
          <SectionTitle icon={Trophy} right={<button type="button" onClick={() => setTab('liga')} className="text-xs font-semibold text-sky-300 hover:underline">Celá tabulka</button>}>Pozice v tabulce</SectionTitle>
          <div className="flex items-end gap-3">
            <div className="fm-display text-6xl font-bold leading-none text-white">{row.pos}.</div>
            <div className="pb-1 text-sm text-slate-400"><div><span className="font-bold text-white">{row.pts}</span> bodů · {row.p} zápasů</div><div>Cíl: {exp.label} ({exp.target}. místo)</div></div>
          </div>
          <div className="mt-4 space-y-1">
            {mini.map((r) => (
              <div key={r.id} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${r.id === game.clubId ? 'bg-emerald-500/15 text-white' : 'text-slate-300'}`}>
                <span className="w-5 text-right tabular-nums text-slate-500">{r.pos}</span>
                <ClubBadge club={CLUB_BY_ID[r.id]} size="sm" />
                <span className="flex-1 truncate">{CLUB_BY_ID[r.id].name}</span>
                <span className="w-10 text-right text-xs tabular-nums text-slate-500">{r.gd > 0 ? `+${r.gd}` : r.gd}</span>
                <span className="w-7 text-right font-bold tabular-nums">{r.pts}</span>
              </div>
            ))}
          </div>
        </section>

        <section className={`${cardCls} p-5`}>
          <SectionTitle icon={Wallet}>Finance</SectionTitle>
          <div className="grid grid-cols-2 gap-2">
            <StatTile label="Pokladna" value={fmtMoney(game.balance)} tone={game.balance < 0 ? 'text-rose-400' : 'text-emerald-300'} />
            <StatTile label="Platy týdně" value={fmtMoney(wages)} tone="text-amber-300" />
          </div>
          {last ? (
            <div className="mt-3 space-y-1.5 text-sm">
              <div className="text-xs text-slate-500">Poslední kolo ({last.round}.)</div>
              <div className="flex justify-between"><span className="text-slate-400">Sponzoři</span><span className="tabular-nums text-emerald-300">+{fmtMoney(last.sponsor)}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">TV práva</span><span className="tabular-nums text-emerald-300">+{fmtMoney(last.tv)}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Vstupné</span><span className="tabular-nums text-emerald-300">{last.gate ? `+${fmtMoney(last.gate)}` : 'venkovní zápas'}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Platy</span><span className="tabular-nums text-rose-300">−{fmtMoney(last.wages)}</span></div>
              <div className="flex justify-between border-t border-slate-800 pt-1.5 font-semibold"><span className="text-slate-300">Bilance kola</span>{(() => { const n = last.sponsor + last.tv + last.gate - last.wages; return <span className={`tabular-nums ${n >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>{n >= 0 ? '+' : ''}{fmtMoney(n)}</span>; })()}</div>
            </div>
          ) : <p className="mt-3 text-sm text-slate-500">Příjmy ze vstupného, TV práv a sponzorů se připisují po každém kole, platy se strhávají týdně.</p>}
          <div className="mt-3 flex justify-between text-xs text-slate-500"><span>Hodnota kádru</span><span className="tabular-nums text-slate-300">{fmtMoney(squadValue)}</span></div>
        </section>

        <section className={`${cardCls} p-5`}>
          <SectionTitle icon={Landmark}>Vedení klubu</SectionTitle>
          <div className="flex items-center justify-between text-sm"><span className="text-slate-400">Důvěra</span><span className={`font-bold ${bi.cls}`}>{bi.label} · {Math.round(game.board)} %</span></div>
          <div className="mt-2"><Bar value={game.board} cls={bi.bar} h="h-2.5" /></div>
          <div className={`mt-3 inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${exp.tone}`}><Flag className="h-3 w-3" />Očekávání: {exp.label}</div>
          <p className="mt-2 text-xs text-slate-500">Při poklesu důvěry na nulu tě vedení odvolá. Důvěru ovlivňují výsledky vůči síle soupeře, pozice v tabulce a stav financí.</p>
        </section>

        <section className={`${cardCls} p-5`}>
          <SectionTitle icon={Users} right={<button type="button" onClick={() => setTab('kadr')} className="text-xs font-semibold text-sky-300 hover:underline">Kádr</button>}>Stav kádru</SectionTitle>
          <div className="grid grid-cols-2 gap-2">
            <StatTile label="Průměrná kondice" value={`${Math.round(avgFit)} %`} icon={HeartPulse} tone={avgFit >= 80 ? 'text-emerald-300' : 'text-amber-300'} />
            <StatTile label="Morálka" value={moraleInfo(avgMor).label} icon={Activity} tone={moraleInfo(avgMor).cls} />
            <StatTile label="Zranění" value={injured} icon={Stethoscope} tone={injured ? 'text-rose-300' : 'text-white'} />
            <StatTile label="Tresty" value={suspended} icon={Ban} tone={suspended ? 'text-amber-300' : 'text-white'} />
          </div>
        </section>

        <section className={`${cardCls} p-5`}>
          <SectionTitle icon={Clock}>Poslední výsledky</SectionTitle>
          {!recent.length && <p className="text-sm text-slate-500">Zatím jsme neodehráli žádný zápas.</p>}
          <div className="space-y-1.5">
            {recent.map((f) => {
              const home = f.home === game.clubId;
              const gf = home ? f.hg : f.ag; const ga = home ? f.ag : f.hg;
              const r = gf > ga ? 'V' : gf < ga ? 'P' : 'R';
              const o = CLUB_BY_ID[home ? f.away : f.home];
              return (
                <div key={f.id} className="flex items-center gap-2 text-sm">
                  <FormChips form={[r]} />
                  <span className="w-6 text-xs text-slate-500">{f.ri + 1}.</span>
                  <span className="flex-1 truncate text-slate-300">{home ? 'vs.' : '@'} {o.name}</span>
                  <span className="fm-display font-bold tabular-nums text-white">{gf}:{ga}</span>
                </div>
              );
            })}
          </div>
          {game.history.length > 0 && (
            <div className="mt-4 border-t border-slate-800 pt-3">
              <div className="mb-1.5 text-xs text-slate-500">Historie kariéry</div>
              {game.history.map((h) => (
                <div key={h.season} className="flex justify-between text-sm"><span className="text-slate-400">{seasonLabel(h.season)}</span><span className="font-semibold text-white">{h.pos}. místo · {h.pts} b.</span></div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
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

function Pitch({ formation, lineup, byId, selSlot, onSlotClick, locked }) {
  const slots = FORMATIONS[formation];
  return (
    <div className="fm-pitch relative w-full overflow-hidden rounded-xl border border-emerald-900/70 shadow-inner" style={{ aspectRatio: '68 / 92' }}>
      <div className="pointer-events-none absolute inset-3 rounded-sm border-2 border-white/20" />
      <div className="pointer-events-none absolute left-3 right-3 top-1/2 border-t-2 border-white/20" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/20" />
      <div className="pointer-events-none absolute left-1/2 top-3 h-16 w-1/2 -translate-x-1/2 border-2 border-t-0 border-white/20" />
      <div className="pointer-events-none absolute bottom-3 left-1/2 h-16 w-1/2 -translate-x-1/2 border-2 border-b-0 border-white/20" />
      <div className="pointer-events-none absolute left-1/2 top-3 h-6 w-1/4 -translate-x-1/2 border-2 border-t-0 border-white/20" />
      <div className="pointer-events-none absolute bottom-3 left-1/2 h-6 w-1/4 -translate-x-1/2 border-2 border-b-0 border-white/20" />
      {slots.map((s, i) => (
        <PitchSlot key={`${formation}-${i}`} slot={s} index={i} player={lineup[i] ? byId[lineup[i]] : null} selected={selSlot === i} onClick={onSlotClick} locked={locked} />
      ))}
    </div>
  );
}

function SquadTactics({ game, act, locked, notify }) {
  const [selSlot, setSelSlot] = useState(null);
  const [filter, setFilter] = useState('vse');
  const [sort, setSort] = useState({ key: 'pos', dir: 1 });
  const squad = game.players[game.clubId];
  const byId = useMemo(() => Object.fromEntries(squad.map((p) => [p.id, p])), [squad]);
  const slots = FORMATIONS[game.formation];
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
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-5 xl:col-span-4">
        {locked && <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200"><Info className="h-4 w-4 shrink-0" />Probíhá zápas. Střídání a změny taktiky proveď v záložce Zápas.</div>}
        <section className={`${cardCls} p-4`}>
          <SectionTitle icon={Target}>Taktika</SectionTitle>
          <div className="text-xs font-semibold text-slate-400">Rozestavení</div>
          <div className="mt-1.5"><Segmented disabled={locked} value={game.formation} onChange={(f) => { setSelSlot(null); act((g) => { g.lineup = arrangeLineup(g, f); g.formation = f; }); }} options={Object.keys(FORMATIONS).map((f) => ({ value: f, label: f }))} /></div>
          <p className="mt-1.5 text-xs text-slate-500">{FORMATION_DESC[game.formation]}</p>
          <div className="mt-3 text-xs font-semibold text-slate-400">Herní styl</div>
          <div className="mt-1.5"><Segmented disabled={locked} value={game.style} onChange={(s) => act((g) => { g.style = s; })} options={Object.entries(STYLES).map(([k, v]) => ({ value: k, label: v.label }))} /></div>
          <p className="mt-1.5 text-xs text-slate-500">{STYLES[game.style].desc}</p>
        </section>

        <section className={`${cardCls} p-4`}>
          <SectionTitle icon={Shirt} right={<button type="button" disabled={locked} onClick={() => { setSelSlot(null); act((g) => { const r = autoLineup(g.players[g.clubId], g.formation); g.lineup = r.lineup; g.bench = r.bench; return { ok: 'Asistent postavil nejsilnější dostupnou jedenáctku a lavičku.' }; }); }} className={btnGhost}><Sparkles className="h-4 w-4" />Auto sestava</button>}>Základní jedenáctka</SectionTitle>
          <p className="mb-3 text-xs text-slate-400">{selSlot !== null ? <span className="font-semibold text-emerald-300">Vybraná pozice: {slots[selSlot].pos}. Klikni na hráče v seznamu nebo na jinou pozici pro prohození.</span> : 'Klikni na pozici a pak na hráče v seznamu. Číslo v kruhu je skutečný výkon po započtení pozice, kondice a morálky.'}</p>
          <Pitch formation={game.formation} lineup={game.lineup} byId={byId} selSlot={selSlot} onSlotClick={onSlotClick} locked={locked} />
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-400">
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-full border-2" style={{ borderColor: '#fbbf24' }} />mimo pozici (−15 až −65 %)</span>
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

      <section className={`${cardCls} p-4 lg:col-span-7 xl:col-span-8`}>
        <SectionTitle icon={Users} right={<span className="text-xs text-slate-400">{squad.length}/{MAX_SQUAD} hráčů · lavička {game.bench.length}/{BENCH_SIZE} · platy {fmtMoney(wages)}/týden</span>}>Kádr</SectionTitle>
        <div className="mb-3 flex flex-wrap gap-1">
          {['vse', ...POSITIONS].map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${filter === f ? 'bg-slate-200 text-slate-900' : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'}`}>{f === 'vse' ? 'Všichni' : POS_PLURAL[f]}</button>
          ))}
        </div>
        <div className="fm-scroll overflow-x-auto">
          <table className="w-full text-sm" style={{ minWidth: 760 }}>
            <thead className="border-b border-slate-800">
              <tr>
                <Th k="pos">Poz.</Th>
                <Th k="name">Hráč</Th>
                <Th k="age" right>Věk</Th>
                <Th k="ovr" right>OVR</Th>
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
                  <tr key={p.id} className={`transition-colors ${selSlot !== null && avail ? 'cursor-pointer hover:bg-emerald-500/10' : 'hover:bg-slate-800/40'} ${!avail ? 'opacity-60' : ''}`} onClick={() => selSlot !== null && onPlayer(p)}>
                    <td className={tdCls}><PosBadge pos={p.pos} /></td>
                    <td className={tdCls}>
                      <div className="font-semibold text-white">{p.name}</div>
                      <div className="flex flex-wrap gap-x-2 text-xs text-slate-500">
                        <span>{p.apps} záp. · {p.goals} gólů</span>
                        {p.nat !== 'CZE' && <span>{p.nat}</span>}
                        {p.injury > 0 && <span className="flex items-center gap-0.5 font-semibold text-rose-400"><HeartPulse className="h-3 w-3" />zraněn {p.injury} t.</span>}
                        {p.suspended > 0 && <span className="flex items-center gap-0.5 font-semibold text-amber-400"><Ban className="h-3 w-3" />trest {p.suspended} z.</span>}
                        {p.yellows > 0 && <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2 rounded-sm bg-yellow-400" />{p.yellows}</span>}
                      </div>
                    </td>
                    <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{p.age}</td>
                    <td className={`${tdCls} fm-display text-right text-lg font-bold tabular-nums ${ovrTone(p.ovr)}`}>{p.ovr}</td>
                    <td className={tdCls}><FitnessCell value={p.fitness} /></td>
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
   ZÁPAS
   ========================================================================== */

const EVENT_STYLE = {
  goal: { icon: CircleDot, cls: 'text-emerald-300', row: 'fm-goal border-emerald-500/40 bg-emerald-500/10' },
  penalty: { icon: Target, cls: 'text-amber-300', row: 'border-amber-500/30 bg-amber-500/5' },
  save: { icon: Shield, cls: 'text-sky-300', row: 'border-slate-800 bg-slate-950/30' },
  miss: { icon: Target, cls: 'text-slate-400', row: 'border-slate-800 bg-slate-950/30' },
  post: { icon: Target, cls: 'text-amber-300', row: 'border-slate-800 bg-slate-950/30' },
  yellow: { icon: null, card: 'bg-yellow-400', cls: '', row: 'border-yellow-500/30 bg-yellow-500/5' },
  red: { icon: null, card: 'bg-rose-500', cls: '', row: 'border-rose-500/40 bg-rose-500/10' },
  injury: { icon: HeartPulse, cls: 'text-rose-300', row: 'border-rose-500/30 bg-rose-500/5' },
  sub: { icon: Repeat, cls: 'text-sky-300', row: 'border-sky-500/30 bg-sky-500/5' },
  tactic: { icon: Target, cls: 'text-violet-300', row: 'border-violet-500/30 bg-violet-500/5' },
  whistle: { icon: Flag, cls: 'text-white', row: 'border-slate-600 bg-slate-800/60' },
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
            <div className="text-sm text-slate-400">{game.round + 1}. kolo · {home.stadium}</div>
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
            <SectionTitle icon={Shirt} right={<span className="text-xs text-slate-400">{l.formation} · {STYLES[l.style].label}</span>}>{l.cid === game.clubId ? 'Naše sestava' : 'Předpokládaná sestava soupeře'}</SectionTitle>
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

function MatchScreen({ game, match, setMatch, speed, setSpeed, onKickoff, onFinish, onPlay, setTab }) {
  const [subOut, setSubOut] = useState(null);
  const [subIn, setSubIn] = useState(null);
  const [showAll, setShowAll] = useState(true);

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
  const finished = match.status === 'finished';
  const halftime = match.status === 'halftime';
  const running = match.status === 'live' && !match.paused;
  const events = [...match.events].reverse().filter((e) => showAll || e.kind !== 'play');
  const st = match.stats;
  const pom = finished ? playerOfMatch(match) : null;
  const canSub = !finished && U.subs < MAX_SUBS;
  const mutate = (fn) => setMatch((m) => { const c = clone(m); fn(c); return c; });
  const confirmSub = () => {
    if (!subOut || !subIn) return;
    mutate((c) => { doSub(c, us, subOut, subIn); });
    setSubOut(null); setSubIn(null);
  };
  const phase = finished ? 'Konec zápasu' : halftime ? 'Poločasová přestávka' : match.minute < 45 ? '1. poločas' : '2. poločas';

  return (
    <div className="space-y-4">
      <section className={`${cardCls} overflow-hidden`}>
        <div className="grid grid-cols-3 items-center gap-2 p-4 sm:p-6">
          <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:text-left">
            <ClubBadge club={CLUB_BY_ID[H.clubId]} size="lg" />
            <div className="min-w-0"><div className="fm-display truncate text-lg font-bold text-white sm:text-2xl">{H.name}</div><div className="text-xs text-slate-400">{H.formation} · {STYLES[H.style].label}</div></div>
          </div>
          <div className="text-center">
            <div className="fm-display text-5xl font-bold tabular-nums text-white sm:text-7xl">{match.score.home}<span className="mx-1 text-slate-600">:</span>{match.score.away}</div>
            <div className="mt-1 flex items-center justify-center gap-2 text-sm">
              {!finished && !halftime && <span className="fm-live h-2 w-2 rounded-full bg-rose-500" />}
              <span className="font-bold tabular-nums text-white">{match.minute}′</span>
              <span className="text-slate-400">{phase}</span>
            </div>
            <div className="mx-auto mt-2 max-w-xs"><Bar value={(match.minute / 90) * 100} cls="bg-emerald-400" h="h-1" /></div>
          </div>
          <div className="flex flex-col items-center gap-2 text-center sm:flex-row-reverse sm:text-right">
            <ClubBadge club={CLUB_BY_ID[A.clubId]} size="lg" />
            <div className="min-w-0"><div className="fm-display truncate text-lg font-bold text-white sm:text-2xl">{A.name}</div><div className="text-xs text-slate-400">{A.formation} · {STYLES[A.style].label}</div></div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 border-t border-slate-800 px-4 py-3 text-xs sm:px-6">
          {['home', 'away'].map((side) => (
            <div key={side} className={`space-y-0.5 ${side === 'away' ? 'text-right' : ''}`}>
              {match.goals.filter((g) => g.side === side).map((g, i) => <div key={i} className="text-slate-300"><CircleDot className="mr-1 inline h-3 w-3 text-emerald-400" />{g.name} {g.minute}′{g.pen ? ' (pen.)' : ''}</div>)}
              {[...match.teams[side].onPitch, ...match.teams[side].out].filter((e) => e.sentOff).map((e) => <div key={e.id} className="text-rose-300"><span className="mr-1 inline-block h-3 w-2 rounded-sm bg-rose-500 align-middle" />{e.name}</div>)}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-950/40 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            {!finished && !halftime && (
              <button type="button" onClick={() => setMatch((m) => ({ ...m, paused: !m.paused }))} className={btnGhost}>{running ? <><Pause className="h-4 w-4" />Pauza</> : <><Play className="h-4 w-4" />Pokračovat</>}</button>
            )}
            <div className="flex rounded-xl border border-slate-700 bg-slate-900 p-0.5">
              {[1, 5].map((s) => (
                <button key={s} type="button" onClick={() => setSpeed(s)} className={`rounded-lg px-3 py-1.5 text-sm font-bold ${speed === s ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'}`}>{s}×</button>
              ))}
            </div>
            {!finished && <button type="button" onClick={() => setMatch((m) => simulateToEnd(m))} className={btnGhost}><FastForward className="h-4 w-4" />Okamžitý výsledek</button>}
          </div>
          {halftime && <button type="button" onClick={() => setMatch((m) => ({ ...m, status: 'live', paused: false }))} className={btnPrimary}><Play className="h-4 w-4" />Zahájit 2. poločas</button>}
          {finished && <button type="button" onClick={onFinish} className={btnPrimary}><Check className="h-4 w-4" />Pokračovat</button>}
        </div>
        {match.alert && !finished && (
          <div className="flex items-start gap-2 border-t border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200 sm:px-6">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="flex-1">{match.alert.text}</span>
            <button type="button" onClick={() => setMatch((m) => ({ ...m, alert: null }))} className="text-amber-300 hover:text-white" aria-label="Skrýt upozornění"><X className="h-4 w-4" /></button>
          </div>
        )}
      </section>

      {finished && pom && (
        <section className={`${cardCls} flex flex-wrap items-center gap-4 p-4`}>
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-amber-400/15 text-amber-300"><Star className="h-6 w-6" /></div>
          <div className="flex-1"><div className="text-xs text-slate-400">Hráč zápasu</div><div className="fm-display text-xl font-bold text-white">{pom.name} <span className="text-sm font-medium text-slate-400">({pom.club})</span></div></div>
          <div className="text-sm text-slate-300">{pom.goals} {plural(pom.goals, 'gól', 'góly', 'gólů')} · {pom.assists} {plural(pom.assists, 'asistence', 'asistence', 'asistencí')}</div>
        </section>
      )}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <section className={`${cardCls} p-4 lg:col-span-7`}>
          <SectionTitle icon={Newspaper} right={<label className="flex items-center gap-2 text-xs text-slate-400"><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="h-4 w-4 accent-emerald-500" />Celý komentář</label>}>Živý komentář</SectionTitle>
          <div className="fm-scroll space-y-1.5 overflow-y-auto pr-1" style={{ maxHeight: 720 }}>
            {events.map((e) => {
              const s = EVENT_STYLE[e.kind] || EVENT_STYLE.play;
              const Icon = s.icon;
              return (
                <div key={e.id} className={`flex items-start gap-2.5 rounded-lg border px-2.5 py-2 text-sm ${s.row}`}>
                  <span className="fm-display w-8 shrink-0 text-right font-bold tabular-nums text-slate-400">{e.minute}′</span>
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
            <div className="space-y-3">
              <StatCompare label="Držení míče" h={st.home.poss} a={st.away.poss} pct />
              <StatCompare label="Střely celkem" h={st.home.shots} a={st.away.shots} />
              <StatCompare label="Střely na branku" h={st.home.onTarget} a={st.away.onTarget} />
              <StatCompare label="Rohové kopy" h={st.home.corners} a={st.away.corners} />
              <StatCompare label="Fauly" h={st.home.fouls} a={st.away.fouls} />
              <StatCompare label="Žluté karty" h={st.home.yellow} a={st.away.yellow} />
              <StatCompare label="Červené karty" h={st.home.red} a={st.away.red} />
            </div>
          </section>

          <section className={`${cardCls} p-4`}>
            <SectionTitle icon={Repeat} right={<span className={`rounded-md px-2 py-0.5 text-xs font-bold ${U.subs >= MAX_SUBS ? 'bg-rose-500/15 text-rose-300' : 'bg-emerald-500/15 text-emerald-300'}`}>Střídání {U.subs}/{MAX_SUBS}</span>}>Střídání a taktika</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="mb-1.5 text-xs font-semibold text-slate-400">Na hřišti – odchází</div>
                <div className="fm-scroll space-y-1 overflow-y-auto pr-1" style={{ maxHeight: 300 }}>
                  {U.onPitch.map((e) => (
                    <button key={e.id} type="button" disabled={!canSub || e.sentOff} onClick={() => setSubOut(subOut === e.id ? null : e.id)} className={`w-full rounded-lg border px-2 py-1.5 text-left transition-colors disabled:cursor-not-allowed ${subOut === e.id ? 'border-rose-400 bg-rose-500/15' : 'border-slate-800 bg-slate-950/40 hover:border-slate-600'} ${e.sentOff ? 'opacity-40' : ''}`}>
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className={`rounded px-1 font-bold ${POS_STYLE[e.slot]}`}>{e.slot}</span>
                        <span className="flex-1 truncate font-semibold text-slate-100">{surname(e.name)}</span>
                        {e.yellow > 0 && !e.sentOff && <span className="h-3 w-2 rounded-sm bg-yellow-400" />}
                        {e.sentOff && <span className="h-3 w-2 rounded-sm bg-rose-500" />}
                        {e.injured && <HeartPulse className="h-3.5 w-3.5 text-rose-400" />}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5"><Bar value={e.fitness} cls={fitTone(e.fitness)} h="h-1" /><span className="w-7 text-right text-xs tabular-nums text-slate-400">{Math.round(e.fitness)}</span></div>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1.5 text-xs font-semibold text-slate-400">Lavička – přichází</div>
                <div className="fm-scroll space-y-1 overflow-y-auto pr-1" style={{ maxHeight: 300 }}>
                  {!U.bench.length && <p className="text-xs text-slate-500">Lavička je prázdná.</p>}
                  {U.bench.map((e) => (
                    <button key={e.id} type="button" disabled={!canSub} onClick={() => setSubIn(subIn === e.id ? null : e.id)} className={`w-full rounded-lg border px-2 py-1.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${subIn === e.id ? 'border-emerald-400 bg-emerald-500/15' : 'border-slate-800 bg-slate-950/40 hover:border-slate-600'}`}>
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className={`rounded px-1 font-bold ${POS_STYLE[e.pos]}`}>{e.pos}</span>
                        <span className="flex-1 truncate font-semibold text-slate-100">{surname(e.name)}</span>
                        <span className={`font-bold ${ovrTone(e.ovr)}`}>{e.ovr}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5"><Bar value={e.fitness} cls={fitTone(e.fitness)} h="h-1" /><span className="w-7 text-right text-xs tabular-nums text-slate-400">{Math.round(e.fitness)}</span></div>
                    </button>
                  ))}
                  {U.out.length > 0 && <div className="pt-2 text-xs text-slate-500">Vystřídáni: {U.out.map((e) => surname(e.name)).join(', ')}</div>}
                </div>
              </div>
            </div>
            <button type="button" disabled={!canSub || !subOut || !subIn} onClick={confirmSub} className={`${btnPrimary} mt-3 w-full`}><Repeat className="h-4 w-4" />Provést střídání</button>
            <div className="mt-4 space-y-2 border-t border-slate-800 pt-3">
              <div className="text-xs font-semibold text-slate-400">Rozestavení</div>
              <Segmented disabled={finished} value={U.formation} onChange={(f) => mutate((c) => changeTactics(c, us, f, null))} options={Object.keys(FORMATIONS).map((f) => ({ value: f, label: f }))} />
              <div className="text-xs font-semibold text-slate-400">Herní styl</div>
              <Segmented disabled={finished} value={U.style} onChange={(s) => mutate((c) => changeTactics(c, us, null, s))} options={Object.entries(STYLES).map(([k, v]) => ({ value: k, label: v.label }))} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   LIGA A ROZPIS
   ========================================================================== */

function LeagueScreen({ game, table }) {
  const [viewRound, setViewRound] = useState(Math.min(game.round, ROUNDS - 1));
  const scorers = topScorers(game, 10);
  const round = game.fixtures[viewRound];
  const myFixtures = game.fixtures.map((r, i) => ({ f: r.find((f) => f.home === game.clubId || f.away === game.clubId), i }));
  const zone = (pos) => (pos === 1 ? 'bg-amber-400' : pos <= 3 ? 'bg-sky-400' : pos >= 11 ? 'bg-rose-500' : 'bg-transparent');
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <section className={`${cardCls} p-4 lg:col-span-2`}>
        <SectionTitle icon={Trophy} right={<span className="text-xs text-slate-400">Sezóna {seasonLabel(game.season)}</span>}>Ligová tabulka</SectionTitle>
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
                  <tr key={r.id} className={me ? 'bg-emerald-500/10' : 'hover:bg-slate-800/40'}>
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
          <span className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-amber-400" />Mistr ligy</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-sky-400" />Evropské poháry</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-rose-500" />Sestupové pásmo</span>
        </div>
      </section>

      <section className={`${cardCls} p-4`}>
        <SectionTitle icon={Crown}>Nejlepší střelci</SectionTitle>
        {!scorers.length && <p className="text-sm text-slate-500">Zatím nepadl žádný gól.</p>}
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
            <button type="button" disabled={viewRound === 0} onClick={() => setViewRound(viewRound - 1)} className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-30" aria-label="Předchozí kolo"><ChevronLeft className="h-4 w-4" /></button>
            <span className="w-20 text-center text-sm font-semibold text-white">{viewRound + 1}. kolo</span>
            <button type="button" disabled={viewRound === ROUNDS - 1} onClick={() => setViewRound(viewRound + 1)} className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-30" aria-label="Další kolo"><ChevronRight className="h-4 w-4" /></button>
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
    </div>
  );
}

/* ==========================================================================
   PŘESTUPY
   ========================================================================== */

function TransfersScreen({ game, act, locked, askConfirm }) {
  const [filter, setFilter] = useState('vse');
  const [sellSort, setSellSort] = useState('ovr');
  const squad = game.players[game.clubId];
  const wages = squad.reduce((s, p) => s + p.wage, 0);
  const market = game.market.filter((e) => filter === 'vse' || e.player.pos === filter);
  const offers = game.inbox.filter((m) => m.offer && m.offer.status === 'pending' && squad.some((p) => p.id === m.offer.playerId));
  const sellList = [...squad].sort((a, b) => (sellSort === 'value' ? b.value - a.value : sellSort === 'pos' ? POS_ORDER[a.pos] - POS_ORDER[b.pos] || b.ovr - a.ovr : b.ovr - a.ovr));
  const sourceTone = { free: 'text-emerald-300', league: 'text-sky-300', abroad: 'text-violet-300' };

  const buy = (e) => askConfirm({
    title: `Koupit hráče ${e.player.name}?`,
    body: (
      <div className="space-y-2">
        <p>{POS_LABEL[e.player.pos]}, {e.player.age} let, OVR <b className="text-white">{e.player.ovr}</b>. Zdroj: {e.sourceName}.</p>
        <div className="rounded-xl bg-slate-950/60 p-3">
          <div className="flex justify-between"><span>Přestupní částka</span><b className="text-white">{e.price ? fmtFull(e.price) : 'zdarma'}</b></div>
          <div className="flex justify-between"><span>Týdenní plat</span><b className="text-white">{fmtFull(e.player.wage)}</b></div>
          <div className="flex justify-between"><span>Pokladna po přestupu</span><b className={game.balance - e.price < 0 ? 'text-rose-400' : 'text-emerald-300'}>{fmtFull(game.balance - e.price)}</b></div>
        </div>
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
        <div className="rounded-xl bg-slate-950/60 p-3">
          <div className="flex justify-between"><span>Tržní cena</span><b className="text-emerald-300">{fmtFull(p.value)}</b></div>
          <div className="flex justify-between"><span>Úspora na platech</span><b className="text-white">{fmtFull(p.wage)} / týden</b></div>
        </div>
        {game.lineup.includes(p.id) && <p className="text-amber-300">Hráč je v základní sestavě – asistent ho nahradí.</p>}
      </div>
    ),
    confirmLabel: 'Prodat',
    tone: 'danger',
    onConfirm: () => act((g) => sellPlayer(g, p.id, p.value)),
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Pokladna" value={fmtMoney(game.balance)} icon={Wallet} tone={game.balance < 0 ? 'text-rose-400' : 'text-emerald-300'} />
        <StatTile label="Platy týdně" value={fmtMoney(wages)} icon={Coins} tone="text-amber-300" />
        <StatTile label="Velikost kádru" value={`${squad.length}/${MAX_SQUAD}`} icon={Users} sub={`minimum ${MIN_SQUAD} hráčů`} />
        <StatTile label="Hodnota kádru" value={fmtMoney(squad.reduce((s, p) => s + p.value, 0))} icon={TrendingUp} tone="text-sky-300" />
      </div>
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
                  <div className="min-w-0 flex-1"><div className="font-semibold text-white">{CLUB_BY_ID[m.offer.clubId].name} chce hráče {p.name}</div><div className="text-xs text-slate-400">Tržní hodnota {fmtMoney(p.value)} · nabídka platí do {Math.min(ROUNDS, m.offer.expires + 1)}. kola</div></div>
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
        <SectionTitle icon={UserPlus} right={<span className="text-xs text-slate-400">Nabídka se obnovuje každá 3 kola</span>}>Přestupová listina a volní hráči</SectionTitle>
        <div className="mb-3 flex flex-wrap gap-1">
          {['vse', ...POSITIONS].map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${filter === f ? 'bg-slate-200 text-slate-900' : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'}`}>{f === 'vse' ? 'Všichni' : POS_PLURAL[f]}</button>
          ))}
        </div>
        <div className="fm-scroll overflow-x-auto">
          <table className="w-full text-sm" style={{ minWidth: 760 }}>
            <thead className="border-b border-slate-800"><tr><th className={thCls}>Poz.</th><th className={thCls}>Hráč</th><th className={`${thCls} text-right`}>Věk</th><th className={`${thCls} text-right`}>OVR</th><th className={thCls}>Klub</th><th className={`${thCls} text-right`}>Cena</th><th className={`${thCls} text-right`}>Plat/týden</th><th className={`${thCls} text-right`}>Akce</th></tr></thead>
            <tbody className="divide-y divide-slate-800/70">
              {!market.length && <tr><td colSpan={8} className="py-6 text-center text-slate-500">Na této pozici teď nikdo není k mání.</td></tr>}
              {market.map((e) => {
                const afford = game.balance >= e.price;
                return (
                  <tr key={e.id} className="hover:bg-slate-800/40">
                    <td className={tdCls}><PosBadge pos={e.player.pos} /></td>
                    <td className={tdCls}><div className="font-semibold text-white">{e.player.name}</div><div className="text-xs text-slate-500">{e.player.nat}</div></td>
                    <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{e.player.age}</td>
                    <td className={`${tdCls} fm-display text-right text-lg font-bold ${ovrTone(e.player.ovr)}`}>{e.player.ovr}</td>
                    <td className={`${tdCls} text-xs font-semibold ${sourceTone[e.source]}`}>{e.sourceName}</td>
                    <td className={`${tdCls} text-right font-semibold tabular-nums ${afford ? 'text-white' : 'text-rose-400'}`}>{e.price ? fmtMoney(e.price) : 'zdarma'}</td>
                    <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{fmtMoney(e.player.wage)}</td>
                    <td className={`${tdCls} text-right`}>
                      <button type="button" disabled={locked || !afford || squad.length >= MAX_SQUAD} onClick={() => buy(e)} className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400" title={!afford ? 'Nedostatek financí' : squad.length >= MAX_SQUAD ? 'Kádr je plný' : 'Koupit hráče'}>{!afford ? 'Málo peněz' : 'Koupit'}</button>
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
                  <td className={tdCls}><PosBadge pos={p.pos} /></td>
                  <td className={tdCls}><div className="font-semibold text-white">{p.name}</div><div className="text-xs text-slate-500">{p.apps} záp. · {p.goals} gólů{p.injury > 0 ? ' · zraněn' : ''}</div></td>
                  <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{p.age}</td>
                  <td className={`${tdCls} fm-display text-right text-lg font-bold ${ovrTone(p.ovr)}`}>{p.ovr}</td>
                  <td className={`${tdCls} text-xs`}>{game.lineup.includes(p.id) ? <span className="font-semibold text-emerald-300">Základ</span> : game.bench.includes(p.id) ? <span className="font-semibold text-sky-300">Lavička</span> : <span className="text-slate-500">Mimo nominaci</span>}</td>
                  <td className={`${tdCls} text-right font-semibold tabular-nums text-emerald-300`}>{fmtMoney(p.value)}</td>
                  <td className={`${tdCls} text-right tabular-nums text-slate-300`}>{fmtMoney(p.wage)}</td>
                  <td className={`${tdCls} text-right`}><button type="button" disabled={locked || squad.length <= MIN_SQUAD} onClick={() => sell(p)} className="rounded-lg border border-rose-500/50 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/15 disabled:cursor-not-allowed disabled:opacity-30">Prodat</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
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
  const [loaded, setLoaded] = useState(false);
  const [storageOk, setStorageOk] = useState(true);
  const [toast, setToast] = useState(null);
  const [confirm, setConfirm] = useState(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && data.game && data.game.version === SAVE_VERSION) {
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
    const t = setTimeout(() => {
      setMatch((m) => (m && m.status === 'live' && !m.paused ? simulateMinute(m) : m));
    }, speed === 1 ? 650 : 130);
    return () => clearTimeout(t);
  }, [match, speed]);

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

  const startCareer = (clubId, name) => {
    setGame(createGame(clubId, name));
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
    const f = game.fixtures[game.round].find((x) => x.home === game.clubId || x.away === game.clubId);
    setMatch({ status: 'pre', fixtureId: f.id, round: game.round, homeId: f.home, awayId: f.away, userSide: f.home === game.clubId ? 'home' : 'away' });
    setTab('zapas');
  };

  const onKickoff = () => {
    const n = clone(game);
    const changed = repairLineup(n);
    if (changed) addMsg(n, 'kadr', 'Asistent upravil sestavu', 'Před výkopem jsem nahradil nedostupné hráče v základní sestavě a na lavičce.');
    const f = n.fixtures[n.round].find((x) => x.id === match.fixtureId);
    setGame(n);
    setMatch(createMatch(n, f));
    if (changed) notify('Asistent doplnil sestavu o dostupné hráče.');
  };

  const onFinish = () => {
    if (!match || match.status !== 'finished') return;
    const n = clone(game);
    advanceRound(n, match);
    setGame(n);
    setMatch(null);
    setTab('prehled');
  };

  const askConfirm = (cfg) => setConfirm(cfg);

  if (!loaded) return <div className="fm-root min-h-screen bg-slate-950" />;

  return (
    <div className="fm-root min-h-screen bg-slate-950 text-slate-100" style={{ backgroundImage: 'radial-gradient(1200px 500px at 10% -10%, rgba(16,185,129,0.08), transparent), radial-gradient(900px 400px at 100% 0%, rgba(56,189,248,0.06), transparent)' }}>
      <style>{GLOBAL_CSS}</style>
      {!game ? (
        <StartScreen onStart={startCareer} />
      ) : (
        <>
          <Header game={game} tab={tab} setTab={setTab} match={match} onRestart={restart} storageOk={storageOk} unread={unread} />
          <main className="mx-auto max-w-7xl px-3 py-5 sm:px-5">
            {tab === 'prehled' && (
              <Dashboard
                game={game}
                table={table}
                match={match}
                onPlay={onPlay}
                onFixLineup={() => act((g) => { repairLineup(g); return { ok: 'Asistent doplnil sestavu.' }; })}
                onNewSeason={() => act((g) => { startNewSeason(g); return { ok: `Sezóna ${seasonLabel(g.season)} začíná!` }; })}
                onRead={(id) => act((g) => { const m = g.inbox.find((x) => x.id === id); if (m) m.read = true; })}
                onOffer={(id, accept) => { if (locked) { notify('Během zápasu nelze uzavírat přestupy.', 'error'); return; } act((g) => respondOffer(g, id, accept)); }}
                setTab={setTab}
              />
            )}
            {tab === 'kadr' && <SquadTactics game={game} act={act} locked={locked} notify={notify} />}
            {tab === 'zapas' && <MatchScreen game={game} match={match} setMatch={setMatch} speed={speed} setSpeed={setSpeed} onKickoff={onKickoff} onFinish={onFinish} onPlay={onPlay} setTab={setTab} />}
            {tab === 'liga' && <LeagueScreen game={game} table={table} />}
            {tab === 'prestupy' && <TransfersScreen game={game} act={act} locked={locked} askConfirm={askConfirm} />}
          </main>
          <footer className="mx-auto max-w-7xl px-5 pb-8 pt-2 text-xs text-slate-600">Fiktivní kluby a hráči. Postup se automaticky ukládá do tohoto prohlížeče.</footer>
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
                {game.history.map((h) => <div key={h.season} className="flex justify-between"><span>{seasonLabel(h.season)}</span><b className="text-white">{h.pos}. místo · {h.pts} b.</b></div>)}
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
  );
}
