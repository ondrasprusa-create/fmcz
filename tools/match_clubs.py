import re, json, unicodedata, sys
ROOT = '/Users/ondrejprusa/FM/'
s = open(ROOT + 'fotbalovy-manazer.jsx').read()
d = json.load(open(ROOT + 'data/import/fm_ceske_ligy.json'))
IL = json.loads(re.search(r'^const INITIAL_LEAGUES = (\{.*\});$', s, re.M).group(1))
rows = re.search(r'^const CLUB_ROWS = "(.*)";$', s, re.M).group(1).split('\\n')
CL = {r.split('|')[0]: r.split('|') for r in rows}
COMP_LG = {'comp_01': 'L1', 'comp_02': 'L2', 'comp_03': 'L3A', 'comp_04': 'L3B', 'comp_05': 'L3M', 'comp_06': 'L5LBK', 'comp_07': 'L6LBK',
           'comp_08': 'L7LBKA', 'comp_09': 'L7LBKB', 'comp_10': 'L8CL', 'comp_12': 'L8JN', 'comp_13': 'L8LB', 'comp_16': 'L8SM'}
STOP = set('fk fc sk tj ac sfc mfk ofk afk sk. a s z s o spolek sportovni klub fotbalovy fotbal football club telovychovna jednota sokol spartak slavoj slovan as zs os sc mas ss tělovýchovná'.split())
def deacc(x): return ''.join(c for c in unicodedata.normalize('NFD', x) if unicodedata.category(c) != 'Mn')
def toks(x):
    x = deacc(x).lower().replace('.', ' ').replace(',', ' ').replace('-', ' ')
    return [t for t in x.split() if t and t not in STOP and len(t) > 1]
clubs = {c['id']: c for c in d['clubs']}
def score(a, b):
    A, B = set(a), set(b)
    if not A or not B: return 0
    return len(A & B) / len(A | B) + (0.3 if a and b and a[0] == b[0] else 0)
out = {}
for t in d['teams']:
    lg = COMP_LG.get(t['competitionId'])
    if not lg: continue
    names = [t['name'], clubs.get(t['clubId'], {}).get('name', '')]
    reserve = bool(re.search(r'\b(B|C)\b\s*$', t['name'].strip()))
    best = []
    for cid in IL[lg]:
        r = CL[cid]
        sc = max(score(toks(n), toks(r[1])) for n in names if n)
        if reserve != bool(re.search(r' (B|C)$', r[1])): sc -= 0.5
        best.append((sc, cid))
    best.sort(reverse=True)
    out[t['id']] = (lg, t['name'], names[1], best[:2])
for k, (lg, n, cn, b) in out.items():
    flag = '' if b[0][0] >= 0.5 and (len(b) < 2 or b[0][0] - b[1][0] > 0.15) else '  <<<'
    print(f"{lg:7} {n[:38]:38} | {cn[:28]:28} -> {b[0][1]} {b[0][0]:.2f} / {b[1][1] if len(b)>1 else ''} {b[1][0] if len(b)>1 else 0:.2f}{flag}")
