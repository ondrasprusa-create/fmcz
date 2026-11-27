#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Fotbalový manažer – stažení klubů a soupisek české 5.–10. ligy z fotbalunas.cz

Co dělá:
  1. projde tabulky 172 soutěží (krajské přebory, I.A, I.B, okresní přebory, III. a IV. třídy),
  2. u každého týmu najde stránku klubu a z ní soupisku (číslo, jméno, věk, pozice),
  3. všechno uloží do souboru fotbalunas_soupisky_2026-27.json – ten pošli zpět do chatu.

Použití (v Terminálu, ve složce se skriptem):
  python3 fotbalunas_soupisky.py --test     rychlá zkouška na jedné soutěži (asi 1 minuta)
  python3 fotbalunas_soupisky.py            celé stažení (zhruba 1–2 hodiny)
  python3 fotbalunas_soupisky.py --kraj PHA jen jeden kraj (PHA STC JHC PLK KVK ULK LBK HKK PAK VYS JHM OLK ZLK MSK)

Stažení jde kdykoli přerušit (Ctrl+C) a znovu spustit – už stažené stránky se berou
z mezipaměti (složka fotbalunas_cache), takže se pokračuje tam, kde skončilo.
Skript se řídí souborem robots.txt webu a mezi požadavky čeká, aby web zbytečně nezatěžoval.
Hráče, u kterých je uvedený věk pod 18 let, skript neukládá.
"""
import argparse
import datetime
import json
import os
import re
import ssl
import sys
import time
import unicodedata
import urllib.error
import urllib.request
import urllib.robotparser
from html.parser import HTMLParser

BASE = 'https://fotbalunas.cz'
UA = 'Mozilla/5.0 (Macintosh) osobni-skript-fotbalovy-manazer/1.0'
DELAY = 0.8          # pauza mezi požadavky (s)
MIN_AGE = 18         # mladší hráče neukládáme
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, 'fotbalunas_cache')
OUT = os.path.join(HERE, 'fotbalunas_soupisky_2026-27.json')
SEASONS = ('2026-2027', '2025-2026')

# (id soutěže na fotbalunas.cz, kraj, okres, kód soutěže)
COMPS = [
    (366, 'PHA', '', 'KP'),
    (368, 'PHA', '', 'IA-A'),
    (369, 'PHA', '', 'IA-B'),
    (370, 'PHA', '', 'IB-A'),
    (371, 'PHA', '', 'IB-B'),
    (367, 'PHA', 'PHA', 'OP-A'),
    (372, 'PHA', 'PHA', 'OP-B'),
    (373, 'PHA', 'PHA', 'OP-C'),
    (374, 'PHA', 'PHA', 'OP-D'),
    (375, 'PHA', 'PHA', 'III-A'),
    (376, 'PHA', 'PHA', 'III-B'),
    (430, 'PHA', 'PHA', 'III-C'),
    (53, 'STC', '', 'KP'),
    (54, 'STC', '', 'IA-A'),
    (55, 'STC', '', 'IA-B'),
    (56, 'STC', '', 'IB-A'),
    (57, 'STC', '', 'IB-B'),
    (58, 'STC', '', 'IB-C'),
    (59, 'STC', '', 'IB-D'),
    (60, 'STC', '', 'IB-E'),
    (110, 'JHC', '', 'KP'),
    (111, 'JHC', '', 'IA-A'),
    (112, 'JHC', '', 'IA-B'),
    (113, 'JHC', '', 'IB-A'),
    (114, 'JHC', '', 'IB-B'),
    (115, 'JHC', '', 'IB-C'),
    (116, 'JHC', '', 'IB-D'),
    (335, 'PLK', '', 'KP'),
    (336, 'PLK', '', 'IA'),
    (337, 'PLK', '', 'IB-A'),
    (338, 'PLK', '', 'IB-B'),
    (339, 'PLK', '', 'IB-C'),
    (44, 'KVK', '', 'KP'),
    (45, 'KVK', '', 'IA'),
    (46, 'KVK', '', 'IB'),
    (287, 'ULK', '', 'KP'),
    (288, 'ULK', '', 'IA-A'),
    (289, 'ULK', '', 'IA-B'),
    (290, 'ULK', '', 'IB-A'),
    (291, 'ULK', '', 'IB-B'),
    (292, 'ULK', '', 'IB-C'),
    (229, 'LBK', '', 'KP'),
    (230, 'LBK', '', 'IA'),
    (231, 'LBK', '', 'IB-A'),
    (232, 'LBK', '', 'IB-B'),
    (177, 'HKK', '', 'KP'),
    (178, 'HKK', '', 'IA'),
    (180, 'HKK', '', 'IB-A'),
    (181, 'HKK', '', 'IB-B'),
    (182, 'HKK', '', 'IB-C'),
    (179, 'HKK', '', 'IB-D'),
    (362, 'HKK', '', 'IB-E'),
    (363, 'HKK', '', 'IB-F'),
    (364, 'HKK', '', 'IB-G'),
    (365, 'HKK', '', 'IB-H'),
    (197, 'PAK', '', 'KP'),
    (198, 'PAK', '', 'IA'),
    (199, 'PAK', '', 'IB-A'),
    (200, 'PAK', '', 'IB-B'),
    (262, 'VYS', '', 'KP'),
    (263, 'VYS', '', 'IA-A'),
    (264, 'VYS', '', 'IA-B'),
    (265, 'VYS', '', 'IB-A'),
    (266, 'VYS', '', 'IB-B'),
    (138, 'JHM', '', 'KP'),
    (139, 'JHM', '', 'IA-A'),
    (140, 'JHM', '', 'IA-B'),
    (141, 'JHM', '', 'IB-A'),
    (142, 'JHM', '', 'IB-B'),
    (143, 'JHM', '', 'IB-C'),
    (242, 'OLK', '', 'KP'),
    (243, 'OLK', '', 'IA-A'),
    (244, 'OLK', '', 'IA-B'),
    (245, 'OLK', '', 'IB-A'),
    (246, 'OLK', '', 'IB-B'),
    (247, 'OLK', '', 'IB-C'),
    (311, 'ZLK', '', 'KP'),
    (312, 'ZLK', '', 'IA-A'),
    (313, 'ZLK', '', 'IA-B'),
    (314, 'ZLK', '', 'IB-A'),
    (315, 'ZLK', '', 'IB-B'),
    (316, 'ZLK', '', 'IB-C'),
    (214, 'MSK', '', 'KP'),
    (215, 'MSK', '', 'IA-A'),
    (216, 'MSK', '', 'IA-B'),
    (217, 'MSK', '', 'IB-A'),
    (218, 'MSK', '', 'IB-B'),
    (219, 'MSK', '', 'IB-C'),
    (220, 'MSK', '', 'IB-D'),
    (61, 'STC', 'BN', 'OP'),
    (68, 'STC', 'BE', 'OP'),
    (73, 'STC', 'KD', 'OP'),
    (78, 'STC', 'KO', 'OP'),
    (84, 'STC', 'KH', 'OP'),
    (88, 'STC', 'ME', 'OP'),
    (92, 'STC', 'MB', 'OP'),
    (96, 'STC', 'NB', 'OP'),
    (377, 'STC', 'PY', 'OP'),
    (383, 'STC', 'PZ', 'OP'),
    (102, 'STC', 'PB', 'OP'),
    (103, 'STC', 'PB', 'III-A'),
    (104, 'STC', 'PB', 'III-B'),
    (105, 'STC', 'PB', 'IV-A'),
    (106, 'STC', 'PB', 'IV-B'),
    (107, 'STC', 'RA', 'OP'),
    (117, 'JHC', 'CB', 'OP'),
    (121, 'JHC', 'CK', 'OP'),
    (123, 'JHC', 'JH', 'OP'),
    (126, 'JHC', 'PI', 'OP'),
    (131, 'JHC', 'ST', 'OP'),
    (352, 'PLK', 'PS', 'OP'),
    (347, 'PLK', 'PM', 'OP'),
    (349, 'PLK', 'PJ', 'OP'),
    (356, 'PLK', 'RO', 'OP'),
    (233, 'LBK', 'CL', 'OP'),
    (235, 'LBK', 'JN', 'OP'),
    (240, 'LBK', 'SM', 'OP'),
    (189, 'HKK', 'NA', 'OP'),
    (204, 'PAK', 'PA', 'OP'),
    (267, 'VYS', 'HB', 'OP'),
    (271, 'VYS', 'JI', 'OP'),
    (275, 'VYS', 'PE', 'OP'),
    (278, 'VYS', 'TR', 'OP'),
    (253, 'OLK', 'PV', 'OP'),
    (388, 'MSK', 'NJ', 'OP'),
    (222, 'MSK', 'OP', 'OP'),
    (227, 'MSK', 'OV', 'OP'),
    (129, 'JHC', 'PT', 'OP'),
    (134, 'JHC', 'TA', 'OP'),
    (340, 'PLK', 'DO', 'OP'),
    (343, 'PLK', 'KT', 'OP'),
    (358, 'PLK', 'TC', 'OP'),
    (47, 'KVK', 'CH', 'OP'),
    (49, 'KVK', 'KV', 'OP'),
    (52, 'KVK', 'SO', 'OP'),
    (295, 'ULK', 'CV', 'OP'),
    (293, 'ULK', 'DC', 'OP'),
    (297, 'ULK', 'LT', 'OP'),
    (302, 'ULK', 'LN', 'OP'),
    (306, 'ULK', 'MO', 'OP'),
    (307, 'ULK', 'TP', 'OP'),
    (309, 'ULK', 'UL', 'OP'),
    (237, 'LBK', 'LB', 'OP'),
    (183, 'HKK', 'HK', 'OP'),
    (187, 'HKK', 'JC', 'OP'),
    (191, 'HKK', 'RK', 'OP'),
    (194, 'HKK', 'TU', 'OP'),
    (201, 'PAK', 'CR', 'OP'),
    (209, 'PAK', 'SY', 'OP'),
    (211, 'PAK', 'UO', 'OP'),
    (283, 'VYS', 'ZR', 'OP'),
    (144, 'JHM', 'BK', 'OP'),
    (155, 'JHM', 'BV', 'OP'),
    (147, 'JHM', 'BM', 'OP'),
    (149, 'JHM', 'BI', 'OP'),
    (161, 'JHM', 'HO', 'OP'),
    (166, 'JHM', 'VY', 'OP'),
    (171, 'JHM', 'ZN', 'OP'),
    (248, 'OLK', 'JE', 'OP'),
    (249, 'OLK', 'OL', 'OP'),
    (250, 'OLK', 'OL', 'III'),
    (251, 'OLK', 'OL', 'IV-A'),
    (252, 'OLK', 'OL', 'IV-B'),
    (256, 'OLK', 'PR', 'OP'),
    (259, 'OLK', 'SU', 'OP'),
    (317, 'ZLK', 'KM', 'OP'),
    (320, 'ZLK', 'UH', 'OP'),
    (325, 'ZLK', 'VS', 'OP'),
    (329, 'ZLK', 'ZL', 'OP'),
    (392, 'MSK', 'BR', 'OP'),
    (395, 'MSK', 'FM', 'OP'),
    (221, 'MSK', 'KA', 'OP'),
]

POS = {'brankar': 'BR', 'obrance': 'OBR', 'zaloznik': 'ZAL', 'utocnik': 'UTO'}


def deacc(s):
    return ''.join(ch for ch in unicodedata.normalize('NFD', s or '') if unicodedata.category(ch) != 'Mn')


def norm(s):
    return re.sub(r'\s+', ' ', (s or '').replace('\xa0', ' ')).strip()


def key(s):
    return deacc(norm(s)).lower()


# ---------------------------------------------------------------- stahování
def make_ctx():
    try:
        import certifi  # noqa
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        return ssl.create_default_context()


CTX = make_ctx()
ROBOTS = urllib.robotparser.RobotFileParser()
ROBOTS_LOADED = False
STATS = {'requests': 0, 'cached': 0, 'errors': 0, 'robots_blocked': 0}


def load_robots():
    global ROBOTS_LOADED
    if ROBOTS_LOADED:
        return
    ROBOTS_LOADED = True
    try:
        req = urllib.request.Request(BASE + '/robots.txt', headers={'User-Agent': UA})
        with urllib.request.urlopen(req, timeout=30, context=CTX) as r:
            ROBOTS.parse(r.read().decode('utf-8', 'replace').splitlines())
    except urllib.error.HTTPError as e:
        ROBOTS.parse([] if e.code == 404 else ['User-agent: *', 'Disallow: /'] if e.code in (401, 403) else [])
    except ssl.SSLError as e:
        ssl_help(e)
    except urllib.error.URLError as e:
        if isinstance(getattr(e, 'reason', None), ssl.SSLError):
            ssl_help(e.reason)
        print('Nepodařilo se načíst robots.txt (%s) – pokračuji opatrně.' % e)
        ROBOTS.parse([])


def ssl_help(e):
    print('\nChyba zabezpečeného spojení (SSL): %s' % e)
    print('Pokud máš Python z python.org, spusť jednou v Terminálu:')
    print('  open "/Applications/Python 3.*/Install Certificates.command"')
    print('nebo nainstaluj certifikáty:  python3 -m pip install --user certifi')
    print('a pak skript spusť znovu.\n')
    sys.exit(2)


def cache_name(path):
    return os.path.join(CACHE, re.sub(r'[^a-z0-9]+', '_', path.strip('/').lower()) + '.html')


def fetch(path):
    """Vrátí HTML stránky (z mezipaměti nebo z webu), None pokud neexistuje."""
    fn = cache_name(path)
    if os.path.exists(fn):
        STATS['cached'] += 1
        txt = open(fn, encoding='utf-8', errors='replace').read()
        return None if txt.startswith('<!--404-->') else txt
    load_robots()
    url = BASE + path
    if not ROBOTS.can_fetch(UA, url):
        STATS['robots_blocked'] += 1
        return None
    for attempt in range(5):
        time.sleep(DELAY)
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'cs,en;q=0.5'})
            with urllib.request.urlopen(req, timeout=40, context=CTX) as r:
                raw = r.read()
                cs = r.headers.get_content_charset() or 'utf-8'
            STATS['requests'] += 1
            html = raw.decode(cs, 'replace')
            os.makedirs(CACHE, exist_ok=True)
            with open(fn, 'w', encoding='utf-8') as f:
                f.write(html)
            return html
        except urllib.error.HTTPError as e:
            if e.code in (404, 410):
                os.makedirs(CACHE, exist_ok=True)
                with open(fn, 'w', encoding='utf-8') as f:
                    f.write('<!--404-->')
                return None
            wait = 20 * (attempt + 1) if e.code in (429, 503) else 5 * (attempt + 1)
            print('   HTTP %s u %s – zkusím znovu za %d s' % (e.code, path, wait))
            time.sleep(wait)
        except ssl.SSLError as e:
            ssl_help(e)
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as e:
            if isinstance(getattr(e, 'reason', None), ssl.SSLError):
                ssl_help(e.reason)
            print('   Chyba spojení u %s (%s) – zkusím znovu' % (path, e))
            time.sleep(5 * (attempt + 1))
    STATS['errors'] += 1
    return None


# ---------------------------------------------------------------- parsování HTML
class Page(HTMLParser):
    """Projde stránku a zapamatuje si v pořadí nadpisy a tabulky (+ odkazy v buňkách)."""

    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.events, self.links, self.title = [], [], ''
        self._h = None
        self._ht = []
        self._tables = []
        self._cell = None
        self._a = None
        self._in_title = False
        self._skip = 0
        try:
            self.feed(html or '')
            self.close()
        except Exception as e:  # neúplné HTML nevadí
            print('   (varování: chyba při čtení HTML: %s)' % e)

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style', 'noscript', 'svg'):
            self._skip += 1
            return
        a = dict(attrs)
        if tag == 'title':
            self._in_title = True
        if re.fullmatch(r'h[1-6]', tag):
            self._h, self._ht = int(tag[1]), []
        if tag == 'table':
            self._tables.append([])
        elif tag == 'tr' and self._tables:
            self._tables[-1].append([])
        elif tag in ('td', 'th') and self._tables:
            if not self._tables[-1]:
                self._tables[-1].append([])
            self._cell = {'t': [], 'h': [], 'th': tag == 'th'}
            self._tables[-1][-1].append(self._cell)
        elif tag == 'a':
            self._a = {'href': a.get('href') or '', 't': []}
            if self._cell is not None:
                self._cell['h'].append(self._a['href'])
        elif tag in ('br', 'p', 'div', 'li'):
            self._data(' ')

    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'noscript', 'svg'):
            self._skip = max(0, self._skip - 1)
            return
        if tag == 'title':
            self._in_title = False
        if self._h and tag == 'h%d' % self._h:
            t = norm(''.join(self._ht))
            if t:
                self.events.append(('h', self._h, t))
            self._h = None
        if tag in ('td', 'th'):
            self._cell = None
        if tag == 'table' and self._tables:
            rows = [[(norm(''.join(c['t'])), c['h'], c['th']) for c in r] for r in self._tables.pop() if r]
            self.events.append(('table', rows))
        if tag == 'a' and self._a is not None:
            self.links.append((self._a['href'], norm(''.join(self._a['t']))))
            self._a = None

    def _data(self, d):
        if self._skip:
            return
        if self._in_title:
            self.title += d
        if self._h:
            self._ht.append(d)
        if self._cell is not None:
            self._cell['t'].append(d)
        if self._a is not None:
            self._a['t'].append(d)

    def handle_data(self, d):
        self._data(d)

    def h1(self):
        for e in self.events:
            if e[0] == 'h' and e[1] == 1:
                return e[2]
        return norm(self.title.split('|')[0])


ID_RE = {k: re.compile(r'/%s/(\d+)' % k) for k in ('tym', 'klub', 'hrac')}


def first_id(hrefs, kind):
    for h in hrefs:
        m = ID_RE[kind].search(h or '')
        if m:
            return int(m.group(1))
    return None


def parse_competition(html):
    p = Page(html)
    teams, standings, seen = [], [], set()
    for ev in p.events:
        if ev[0] != 'table':
            continue
        for row in ev[1]:
            hrefs = [h for c in row for h in c[1]]
            tid, kid = first_id(hrefs, 'tym'), first_id(hrefs, 'klub')
            if tid is None and kid is None:
                continue
            name = ''
            for t, hs, _ in row:
                if any(ID_RE['tym'].search(h) or ID_RE['klub'].search(h) for h in hs) and t and not t.isdigit():
                    name = t
                    break
            k = (tid, kid)
            if k in seen:
                continue
            seen.add(k)
            teams.append({'tym': tid, 'klub': kid, 'name': name})
            standings.append([c[0] for c in row])
    if not teams:  # bez tabulky: vezmi odkazy na týmy z celé stránky
        for href, text in p.links:
            tid = first_id([href], 'tym')
            if tid and tid not in seen and text and not text.isdigit():
                seen.add(tid)
                teams.append({'tym': tid, 'klub': None, 'name': text})
    seasons = sorted(set(re.findall(r'20\d\d\s*[-/–]\s*20\d\d', html or '')))
    return {'title': p.h1(), 'teams': teams, 'standings': standings, 'seasons_on_page': seasons[-4:]}


def parse_team(html):
    p = Page(html)
    kid = first_id([h for h, _ in p.links], 'klub')
    return {'name': p.h1(), 'klub': kid}


def col_index(header, *names):
    for i, (t, _, _) in enumerate(header):
        k = key(t)
        if any(k.startswith(n) for n in names):
            return i
    return None


def parse_club(html):
    p = Page(html)
    club = p.h1()
    rosters, season, soup_seen, team_head, skipped = [], None, False, None, 0
    for ev in p.events:
        if ev[0] == 'h':
            t = ev[2]
            m = re.fullmatch(r'(20\d\d)\s*[-/–]\s*(20\d\d)', t)
            if m:
                season, soup_seen, team_head = '%s-%s' % m.groups(), False, None
            elif key(t) == 'soupiska':
                soup_seen, team_head = True, None
            elif soup_seen:
                team_head = t
            continue
        rows = ev[1]
        if len(rows) < 2:
            continue
        header = rows[0]
        ji = col_index(header, 'jmeno', 'hrac')
        if ji is None:
            continue
        ci, vi, pi = col_index(header, 'cislo', '#'), col_index(header, 'vek'), col_index(header, 'pozice', 'post')
        players = []
        for r in rows[1:]:
            if ji >= len(r):
                continue
            name = norm(r[ji][0])
            if not name or key(name) in ('jmeno', 'hrac'):
                continue
            age = None
            if vi is not None and vi < len(r):
                m = re.search(r'(\d{1,2})', r[vi][0])
                age = int(m.group(1)) if m else None
            if age is not None and age < MIN_AGE:
                skipped += 1
                continue
            pos = None
            if pi is not None and pi < len(r):
                pos = POS.get(key(r[pi][0]))
            num = None
            if ci is not None and ci < len(r):
                m = re.search(r'\d+', r[ci][0])
                num = int(m.group(0)) if m else None
            players.append({'n': num, 'name': name, 'age': age, 'pos': pos, 'id': first_id(r[ji][1], 'hrac')})
        if players:
            rosters.append({'season': season, 'team': team_head or club, 'players': players})
    return {'name': club, 'rosters': rosters, 'minors_skipped': skipped}


# ---------------------------------------------------------------- hlavní běh
def save(data):
    tmp = OUT + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    os.replace(tmp, OUT)


def main():
    ap = argparse.ArgumentParser(description='Stažení klubů a soupisek 5.–10. ligy z fotbalunas.cz')
    ap.add_argument('--test', action='store_true', help='rychlá zkouška na jedné soutěži')
    ap.add_argument('--kraj', help='jen jeden kraj (např. PHA)')
    args = ap.parse_args()
    comps = COMPS
    if args.kraj:
        comps = [c for c in COMPS if c[1] == args.kraj.upper()]
    if args.test:
        comps = comps[:1]
    if not comps:
        print('Žádná soutěž neodpovídá zadání.')
        return
    data = {'source': 'fotbalunas.cz', 'season': SEASONS[0], 'competitions': [], 'clubs': {}, 'teams': {}}
    if os.path.exists(OUT) and not args.test:
        try:
            old = json.load(open(OUT, encoding='utf-8'))
            data['clubs'] = old.get('clubs', {})
            data['teams'] = old.get('teams', {})
            data['competitions'] = [c for c in old.get('competitions', []) if c['fu'] not in {x[0] for x in comps}]
        except Exception:
            pass
    t0 = time.time()
    total_teams = 0
    for i, (fu, kraj, okres, code) in enumerate(comps, 1):
        html = fetch('/tabulky/soutez/%d/' % fu)
        comp = parse_competition(html) if html else {'title': '', 'teams': [], 'standings': [], 'seasons_on_page': []}
        if not comp['teams']:
            html2 = fetch('/soutez/%d/' % fu)
            if html2:
                c2 = parse_competition(html2)
                comp['teams'] = c2['teams']
                comp['title'] = comp['title'] or c2['title']
                comp['seasons_on_page'] = comp['seasons_on_page'] or c2['seasons_on_page']
        teams = comp['teams'][:3] if args.test else comp['teams']
        got = 0
        for t in teams:
            if t['klub'] is None and t['tym'] is not None:
                tk = str(t['tym'])
                if tk not in data['teams']:
                    th = fetch('/tym/%d/' % t['tym'])
                    data['teams'][tk] = parse_team(th) if th else {'name': t['name'], 'klub': None}
                t['klub'] = data['teams'][tk].get('klub')
            if t['klub'] is None:
                continue
            ck = str(t['klub'])
            if ck not in data['clubs']:
                ch = fetch('/klub/%d/' % t['klub'])
                data['clubs'][ck] = parse_club(ch) if ch else {'name': '', 'rosters': [], 'minors_skipped': 0}
            if data['clubs'][ck]['rosters']:
                got += 1
        total_teams += len(teams)
        data['competitions'].append({'fu': fu, 'kraj': kraj, 'okres': okres, 'code': code, 'title': comp['title'],
                                     'seasons_on_page': comp['seasons_on_page'], 'teams': comp['teams'], 'standings': comp['standings']})
        el = time.time() - t0
        eta = el / i * (len(comps) - i)
        print('[%3d/%d] %-3s %-3s %-5s %-45s týmů %2d · se soupiskou %2d · zbývá ~%d min'
              % (i, len(comps), kraj, okres or '', code, (comp['title'] or '?')[:45], len(teams), got, eta // 60))
        save(data)
    data['stats'] = dict(STATS, competitions=len(data['competitions']), clubs=len(data['clubs']),
                         clubs_with_roster=sum(1 for c in data['clubs'].values() if c['rosters']),
                         players=sum(len(r['players']) for c in data['clubs'].values() for r in c['rosters']),
                         finished=datetime.datetime.now().isoformat(timespec='seconds'))
    save(data)
    s = data['stats']
    print('\nHotovo: %d soutěží, %d klubů (%d se soupiskou), %d hráčů. Stažených stránek %d, z mezipaměti %d, chyb %d.'
          % (s['competitions'], s['clubs'], s['clubs_with_roster'], s['players'], s['requests'], s['cached'], s['errors']))
    if args.test:
        for ck, c in list(data['clubs'].items())[:3]:
            print('\nKlub %s – %s' % (ck, c['name']))
            for r in c['rosters']:
                print('  %s · %s · %d hráčů: %s' % (r['season'], r['team'], len(r['players']),
                                                    ', '.join('%s (%s, %s)' % (x['name'], x['age'] or '?', x['pos'] or '?') for x in r['players'][:5])))
        print('\nZkouška proběhla. Když výpis výše dává smysl, spusť celé stažení:  python3 fotbalunas_soupisky.py')
    else:
        print('Výsledek: %s – pošli tento soubor zpět do chatu.' % OUT)


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print('\nPřerušeno. Spusť skript znovu a bude pokračovat z mezipaměti.')
