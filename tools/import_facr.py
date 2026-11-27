#!/usr/bin/env python3
"""
Import data/import/fm_ceske_ligy.json (fotbal.cz, podzim 2026/27) do fotbalovy-manazer.jsx.

- soupisky všech 235 týmů -> REAL_SQUADS (1.–3. liga celostátně, 5.–9. liga Liberecký kraj)
  * hráči, kteří už ve hře byli (ručně dohledaný věk, národnost, pozice, bonus), si je ponechají
  * noví hráči: jméno otočené na "Jméno Příjmení", pozice a věk z importu (herní odhad),
    bonus síly podle podílu startů a gólů
- 4 nové skupiny III. třídy (Česká Lípa, Liberec – jih, Liberec – sever, Semily) s novými kluby
- vloží se jako blok mezi značky FACR-IMPORT, takže skript jde spouštět opakovaně

Použití:  python3 tools/import_facr.py            (zapíše do jsx)
          python3 tools/import_facr.py --dry      (jen výpis)
"""
import difflib, json, re, sys, unicodedata, zlib

ROOT = __file__.rsplit('/tools/', 1)[0] + '/'
JSX = ROOT + 'fotbalovy-manazer.jsx'
SRC = ROOT + 'data/import/sila.json'  # = fm_ceske_ligy.json + standing a strength
DRY = '--dry' in sys.argv
START, END = '/* FACR-IMPORT START', '/* FACR-IMPORT END */'

s = open(JSX, encoding='utf-8').read()
if START in s:  # předchozí import pryč, ať se nepočítá do existujících dat
    a = s.index(START); b = s.index(END) + len(END) + 1
    s = s[:a] + s[b:]
d = json.load(open(SRC, encoding='utf-8'))

def grab(name, kind='obj'):
    m = re.search(r'^const %s = (.*);$' % name, s, re.M)
    return json.loads(m.group(1))
IL = grab('INITIAL_LEAGUES')
RS = grab('REAL_SQUADS')
RP = grab('RESERVE_PARENT')
s = s.replace('hejnice-1945-b|FK Hejnice 1945 B|Hejnice 1945 B|HEJ|', 'hejnice-1945-b|FK Hejnice|Hejnice|HEJ|')  # ve hře byl jen B-tým, fotbal.cz má A v OP Liberec
rows = json.loads(re.search(r'^const CLUB_ROWS = (".*");$', s, re.M).group(1)).split('\n')
CL = {r.split('|')[0]: r.split('|') for r in rows}

def deacc(x): return ''.join(c for c in unicodedata.normalize('NFD', x) if unicodedata.category(c) != 'Mn')
def h(x): return zlib.crc32(x.encode())

# ------------------------------------------------------------------ kluby
COMP_LG = {'comp_01': 'L1', 'comp_02': 'L2', 'comp_03': 'L3A', 'comp_04': 'L3B', 'comp_05': 'L3M', 'comp_06': 'L5LBK', 'comp_07': 'L6LBK',
           'comp_08': 'L7LBKA', 'comp_09': 'L7LBKB', 'comp_10': 'L8CL', 'comp_12': 'L8JN', 'comp_13': 'L8LB', 'comp_16': 'L8SM'}
NEW_LG = {  # III. třídy, které ve hře chyběly
    'comp_11': dict(id='L9CL', name='III. tř. Česká Lípa', full='III. třída Česká Lípa', upTo='P8CL', dists=['CL']),
    'comp_14': dict(id='L9LBJ', name='III. tř. Liberec – jih', full='III. třída Liberec – jih', upTo='P8LB', dists=['LB']),
    'comp_15': dict(id='L9LBS', name='III. tř. Liberec – sever', full='III. třída Liberec – sever', upTo='P8LB', dists=['LB']),
    'comp_17': dict(id='L9SM', name='III. tř. Semily', full='III. třída Semily', upTo='P8SM', dists=['SM']),
}
MANUAL = {  # nejasné páry (ověřeno ručně)
    'Vrchovina': 'nove-mesto-na-mora',
    'TJ Jiskra Vratislavice nad Nisou': 'vratislavice',
    'FK Kravaře': 'kravare-u-ceske-li',
    'TJ Stružnice/Arsenal Č.Lípa C': 'dynamo-struznice',
    'HEJNICE A': 'hejnice-1945-b',
    'FC N.Bor B/FC Polevsko': 'polevsko',
}
STOP = set('fk fc sk tj ac sfc mfk ofk afk hsk sf fotbalovy fotbal football club telovychovna jednota sokol spartak slavoj slovan jiskra '
           'dynamo lokomotiva loko tatran sportovni klub as zs os sc mas ss spolek oddil fotbalu nad pod'.split())
def toks(x):
    x = deacc(x).lower()
    for ch in '.,-/()´\'"': x = x.replace(ch, ' ')
    return [t for t in x.split() if t and t not in STOP and len(t) > 1]
def is_res(name): return re.search(r'(^|[\s.])(B|C)\s*$', name.strip()) is not None
def score(a, b):
    A, B = set(a), set(b)
    if not A or not B: return 0
    fz = sum(max(difflib.SequenceMatcher(None, x, y).ratio() for y in B) >= 0.85 for x in A)
    return fz / len(A | B) + (0.3 if a[0] == b[0] else 0)

clubs = {c['id']: c for c in d['clubs']}
teams = d['teams']
team_club = {}
for comp, lg in COMP_LG.items():
    ts = [t for t in teams if t['competitionId'] == comp]
    pairs = []
    for t in ts:
        names = [t['name']] + ([clubs[t['clubId']]['name']] if t['clubId'] in clubs else [])
        for cid in IL[lg]:
            sc = max(score(toks(n), toks(CL[cid][1])) for n in names)
            if is_res(t['name']) != is_res(CL[cid][1]): sc -= 0.5
            pairs.append((sc, t['id'], cid))
    taken, done = set(), set()
    for t in ts:
        if t['name'] in MANUAL: team_club[t['id']] = MANUAL[t['name']]; taken.add(MANUAL[t['name']]); done.add(t['id'])
    for sc, tid, cid in sorted(pairs, reverse=True):
        if tid in done or cid in taken or sc < 0.2: continue
        team_club[tid] = cid; taken.add(cid); done.add(tid)
    miss = [t['name'] for t in ts if t['id'] not in done]
    extra = [CL[c][1] for c in IL[lg] if c not in taken]
    if miss or extra: print('%-7s nespárováno z importu: %s | ve hře navíc: %s' % (lg, miss, extra))

# nové kluby III. tříd
PALETTE = [('#1e3a8a', '#facc15'), ('#dc2626', '#f8fafc'), ('#15803d', '#f8fafc'), ('#7c3aed', '#f8fafc'), ('#0d9488', '#f8fafc'),
           ('#ca8a04', '#0f172a'), ('#475569', '#f8fafc'), ('#0369a1', '#f8fafc'), ('#b91c1c', '#facc15'), ('#166534', '#facc15')]
lbk_all = {cid: r for cid, r in CL.items() if r[4] == 'LBK'}
def slug(x):
    x = re.sub(r'[^a-z0-9]+', '-', deacc(x).lower()).strip('-')
    return x[:18].rstrip('-')
def clean_name(n):
    n = n.replace('n.N,', 'n. N.').replace('n.N', 'n. N.').replace('p. S.', 'pod Smrkem').replace('Loko ', 'Lokomotiva ').replace('Č.Lípa', 'Česká Lípa')
    n = n.replace('BOHUMILEČ', 'Bohumileč').replace('HEJNICE', 'Hejnice').replace('RASPENAVA', 'Raspenava').replace('SOKOL', 'Sokol')
    return re.sub(r'\s+', ' ', n).strip()
NICK_STOP = re.compile(r'^((FK|TJ|SK|FC|1\.FC|HSK|SF|AFK|SFC)\s+-?\s*)+((Sokol|Jiskra|Slavoj|Spartak|Loko|Lokomotiva|Družba|SOKOL|V\.)\s+)?', re.I)
new_rows, new_ids, new_parent, new_lgs, new_il = [], {}, {}, [], {}
used_ids = set(CL)
for comp, L in NEW_LG.items():
    ts = [t for t in teams if t['competitionId'] == comp]
    ids = []
    for t in ts:
        name = clean_name(t['name'])
        res = is_res(name)
        nick = NICK_STOP.sub('', name).strip() or name
        # klub už ve hře existuje (stejný název v kraji)?
        hit = [cid for cid, r in lbk_all.items() if deacc(r[1]).lower() == deacc(name).lower()]
        if hit and not any(hit[0] in v for v in IL.values()):
            cid = hit[0]
        else:
            base = slug(nick)
            cid = base; k = 2
            while cid in used_ids: cid = '%s%d' % (base, k); k += 1
            used_ids.add(cid)
            col = PALETTE[h(nick) % len(PALETTE)]
            town = re.sub(r'\s+(B|C)$', '', nick)
            strv = round(28.5 + ((h(name) % 1000) / 1000 - 0.5) * 4 - (1.5 if res else 0), 1)
            budget = (18 + h(name) % 22) * 1000
            short = deacc(re.sub(r'[^A-Za-zÀ-ž]', '', town))[:3].upper() or 'KLU'
            new_rows.append('|'.join([cid, name, nick, short, 'LBK', col[0], col[1], 'Hřiště ' + town, str(strv), str(budget)]))
            if res:  # mateřský klub
                pname = re.sub(r'\s+(B|C)$', '', name)
                cands = [(score(toks(pname), toks(r[1])) + score(toks(clubs.get(t['clubId'], {}).get('name', pname)), toks(r[1])), x)
                         for x, r in lbk_all.items() if not is_res(r[1])]
                cands.sort(reverse=True)
                if cands and cands[0][0] >= 0.5: new_parent[cid] = cands[0][1]
                else: print('  bez mateřského klubu:', name, cands[:2])
        team_club[t['id']] = cid
        ids.append(cid)
    new_il[L['id']] = ids
    new_lgs.append({'id': L['id'], 'name': L['name'], 'full': L['full'], 'short': L['name'], 'tier': 9, 'up': 1, 'pool': 'P' + L['id'][1:],
                    'target': len(ids), 'upTo': L['upTo'], 'region': 'LBK', 'dists': L['dists']})

# ------------------------------------------------------------------ hráči
FIRST = set()
for m in re.finditer(r'"CZE":\[\[(.*?)\]', s): FIRST |= {deacc(x).lower() for x in json.loads('[' + m.group(1) + ']')}
for sq in RS.values():
    for row in sq.split(';'): FIRST.add(deacc(row.split('|')[0].split(' ')[0]).lower())
FIRST -= {'', 'van', 'de', 'da'}
def flip(n):
    n = n.replace('´', "'").replace('`', "'").strip()
    t = n.split()
    if len(t) < 2: return n
    if len(t) == 2: return t[1] + ' ' + t[0]
    # 3+ slov: příjmení = slova před prvním známým křestním jménem
    for i in range(1, len(t)):
        if deacc(t[i]).lower() in FIRST: return ' '.join(t[i:] + t[:i])
    return ' '.join(t[1:] + t[:1])
def ntok(n): return [x for x in re.sub(r"['´`.-]", '', deacc(n).lower()).split() if x]
def same(json_name, game_name):
    A, B = ntok(json_name), ntok(game_name)
    return bool(B) and all(max(difflib.SequenceMatcher(None, b, a).ratio() for a in A) >= 0.8 for b in B)

POS = {'GK': 'G', 'DF': 'D', 'MF': 'M', 'FW': 'F'}
squads, kept, fresh = {}, 0, 0
OLDSTAT = []
stats = {}  # klub -> "jméno|zápasy|v základu|góly|ŽK|ČK|kapitán|číslo;..."
def stat_row(name, st, nums):
    num = next((n for n in nums if str(n).isdigit()), '')
    return '%s|%d|%d|%d|%d|%d|%d|%s' % (name, st['apps'], st['starts'], st['goals'], st['yellow'], st['red'], st['captain'], num)
for t in teams:
    cid = team_club.get(t['id'])
    if not cid: continue
    old = [r.split('|') for r in RS.get(cid, '').split(';') if r]
    mp = max(1, t['matchesPlayed'])
    ps = sorted(t['players'], key=lambda p: (-p['stats']['apps'], -p['stats']['unusedSub']))
    out, used_old = [], set()
    srows = []
    # 1. průchod: celé jméno; 2. průchod: jen příjmení (dříve doplněná křestní jména -> opravit na skutečná)
    match = {}
    for j, p in enumerate(ps):
        o = next((i for i, r in enumerate(old) if i not in match.values() and same(p['name'], r[0])), None)
        if o is not None: match[j] = o
    sur = lambda full: deacc(full.split()[-1]).lower() if full.split() else ''
    jsur = lambda n: deacc(flip(n).split()[-1]).lower()
    for j, p in enumerate(ps):
        if j in match: continue
        cand = [i for i, r in enumerate(old) if i not in match.values() and sur(r[0]) == jsur(p['name'])]
        twins = [k for k, q in enumerate(ps) if k not in match and jsur(q['name']) == jsur(p['name'])]
        if len(cand) == 1 and len(twins) == 1:
            match[j] = cand[0]
            old[cand[0]][0] = flip(p['name'])
    for j, p in enumerate(ps):
        st = p['stats']
        o = match.get(j)
        if o is not None:
            used_old.add(o); kept += 1
            out.append('|'.join(old[o]).rstrip('|'))
            srows.append(stat_row(old[o][0], st, p['shirtNumbers']))
            continue
        if st['apps'] == 0 and st['unusedSub'] == 0: continue
        fresh += 1
        share = st['starts'] / mp
        boost = (share - 0.4) * 6 + min(st['goals'], 12) * (0.25 if p['position'] == 'FW' else 0.35) + (1 if st['captain'] >= mp * 0.5 else 0)
        boost = max(-4, min(5, round(boost, 1)))
        out.append('%s|%s|%d||%s' % (flip(p['name']), POS.get(p['position'], 'M'), p['age'], ('%g' % boost) if boost else ''))
        out[-1] = out[-1].rstrip('|')
        srows.append(stat_row(flip(p['name']), st, p['shirtNumbers']))
    # původní hráči, kteří v zápisech nefigurují (zranění apod.), dokud je místo
    for i, r in enumerate(old):
        if i not in used_old and len(out) < 30: out.append('|'.join(r).rstrip('|'))
    dropped = len(old) - len(used_old) - max(0, len([r for r in out if r]) - (len(out) - (len(old) - len(used_old))))
    squads[cid] = ';'.join(out[:32])
    stats[cid] = '%d;' % t['matchesPlayed'] + ';'.join(srows)
    if old: OLDSTAT.append((cid, len(old), len(used_old), len(out)))

# ------------------------------------------------------------------ síla týmů podle tabulky po podzimu
# sila.json: standing (tabulka ze stažených zápasů) + strength (29–91, body a skóre na zápas, vlastní stupnice).
# Úroveň soutěže drží dosavadní průměr klubů ve hře; uvnitř soutěže rozhoduje pořadí podle strength.
TIER_SPREAD = {1: (61, 80), 2: (53, 64), 3: (46, 57), 5: (36, 47), 6: (33, 43), 7: (31, 40), 8: (27, 36), 9: (24, 33)}
OLD_W = {1: 0.5, 2: 0.4, 3: 0.3}  # u ručně nastavených lig se drží i dosavadní odhad kvality
new_base = {r.split('|')[0]: float(r.split('|')[8]) for r in new_rows}
facr_base, facr_table, changes = {}, {}, []
for comp in sorted({t['competitionId'] for t in teams}):
    ts = [t for t in teams if t['competitionId'] == comp and team_club.get(t['id'])]
    for t in ts:
        st = t.get('standing')
        if st: facr_table[team_club[t['id']]] = '%d|%d|%d|%d|%d|%d|%d|%d|%s|%d' % (st['position'], st['played'], st['won'], st['drawn'], st['lost'],
                                                                                st['goalsFor'], st['goalsAgainst'], st['points'], st.get('form', ''), len(ts))
    ts = [t for t in ts if t.get('strength') and t['matchesPlayed'] >= 4]
    if len(ts) < 4: continue
    S = {t['id']: t['strength'] for t in ts}
    mean = sum(S.values()) / len(S)
    sd = (sum((v - mean) ** 2 for v in S.values()) / len(S)) ** 0.5 or 1
    olds = {t['id']: new_base.get(team_club[t['id']], float(CL[team_club[t['id']]][8]) if team_club[t['id']] in CL else 30) for t in ts}
    lmean = sum(olds.values()) / len(olds)
    for t in ts:
        cid = team_club[t['id']]
        lvl = t['level']
        lo, hi = TIER_SPREAD[lvl]
        z = max(-2.2, min(2.2, (S[t['id']] - mean) / sd))
        target = lmean + z * (hi - lo) / 4.5
        w = 0 if cid in new_base else OLD_W.get(lvl, 0.2)
        nb = round(max(lo, min(hi, olds[t['id']] * w + target * (1 - w))), 1)
        facr_base[cid] = nb
        changes.append((nb - olds[t['id']], cid, olds[t['id']], nb, t['standing']['position'] if t.get('standing') else None))
changes.sort()
print('Síla podle tabulky – nejvíc dolů:', [(c[1], c[2], c[3], '%s.' % c[4]) for c in changes[:5]])
print('Síla podle tabulky – nejvíc nahoru:', [(c[1], c[2], c[3], '%s.' % c[4]) for c in changes[-5:]])

print('Týmů se soupiskou: %d, hráčů celkem %d (zachováno z dřívějška %d, nových %d)' % (len(squads), sum(x.count(';') + 1 for x in squads.values()), kept, fresh))
for x in OLDSTAT: print('   %-20s dřív %2d, spárováno %2d, nyní %2d' % x)
print('Nové kluby: %d, nové skupiny: %s' % (len(new_rows), ', '.join('%s (%d)' % (l['id'], l['target']) for l in new_lgs)))

block = (START + ' – fotbal.cz, zápisy o utkání podzim 2026/27 (tools/import_facr.py) */\n'
         'LEAGUE_DEFS.push(...%s);\n' % json.dumps(new_lgs, ensure_ascii=False) +
         'const FACR_CLUB_ROWS = %s;\n' % json.dumps(''.join('\n' + r for r in new_rows), ensure_ascii=False) +
         'Object.assign(INITIAL_LEAGUES, %s);\n' % json.dumps(new_il, ensure_ascii=False) +
         'Object.assign(RESERVE_PARENT, %s);\n' % json.dumps(new_parent, ensure_ascii=False) +
         'Object.assign(REAL_SQUADS, %s);\n' % json.dumps(squads, ensure_ascii=False) +
         '/* síla klubů podle tabulky po podzimu 2026/27 (sila.json, pořadí uvnitř soutěže) */\n'
         'const FACR_BASE = %s;\n' % json.dumps(facr_base, ensure_ascii=False) +
         '/* podzim 2026/27 podle zápisů: klub -> "zápasy týmu;jméno|zápasy|v základu|góly|ŽK|ČK|kapitán|číslo;..." */\n'
         'const FACR_STATS = %s;\n' % json.dumps(stats, ensure_ascii=False) +
         '/* tabulka po podzimu 2026/27: klub -> "pořadí|z|v|r|p|vstřelené|obdržené|body|forma|týmů" */\n'
         'const FACR_TABLE = %s;\n' % json.dumps(facr_table, ensure_ascii=False) + END + '\n')
anchor = re.search(r'^const KNOWN_PLAYERS = .*\n', s, re.M)
s = s[:anchor.end()] + block + s[anchor.end():]
s = s.replace("const CLUB_LIST = CLUB_ROWS.split('\\n')", "const CLUB_LIST = (CLUB_ROWS + FACR_CLUB_ROWS).split('\\n')")
assert "(CLUB_ROWS + FACR_CLUB_ROWS).split" in s
s = s.replace("stadium: stadium || `hřiště ${nick}`, base: +base, budget", "stadium: stadium || `hřiště ${nick}`, base: FACR_BASE[id] ?? +base, budget")
assert 'base: FACR_BASE[id] ?? +base' in s
s = re.sub(r"^const CZ_DATA_VER = '[^']*';", "const CZ_DATA_VER = 'facr-2026-27';", s, flags=re.M)
if not DRY:
    open(JSX, 'w', encoding='utf-8').write(s)
    print('Zapsáno do', JSX)
