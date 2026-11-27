import re, sys

SRC, PATCH, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
src = open(SRC, encoding='utf8').read().split('\n')
start_re = re.compile(r'^(?:export default function (\w+)|function (\w+)|const (\w+)|let (\w+)|/\* =====)')

def index(lines):
    stmts = []
    for i, l in enumerate(lines):
        m = start_re.match(l)
        if m:
            name = next((x for x in m.groups() if x), None) or f'__comment_{i}'
            stmts.append([name, i, None])
    for k in range(len(stmts)):
        stmts[k][2] = stmts[k + 1][1] if k + 1 < len(stmts) else len(lines)
    return stmts

blocks = re.split(r'^//@@', open(PATCH, encoding='utf8').read(), flags=re.M)
for b in blocks:
    if not b.strip():
        continue
    head, _, body = b.partition('\n')
    body = body.rstrip('\n') + '\n'
    op, _, arg = head.strip().partition(' ')
    stmts = index(src)
    by = {}
    for s in stmts:
        by.setdefault(s[0], s)
    if op == 'REPLACE':
        names = [n.strip() for n in arg.split(',')]
        missing = [n for n in names if n not in by]
        if missing:
            sys.exit(f'missing {missing}')
        s0 = min(by[n][1] for n in names)
        s1 = max(by[n][2] for n in names)
        # keep trailing blank lines
        while s1 > s0 and src[s1 - 1].strip() == '':
            s1 -= 1
        src = src[:s0] + body.rstrip('\n').split('\n') + src[s1:]
    elif op == 'AFTER':
        n = arg.strip()
        if n not in by:
            sys.exit(f'missing {n}')
        e = by[n][2]
        while e > by[n][1] and src[e - 1].strip() == '':
            e -= 1
        src = src[:e] + [''] + body.rstrip('\n').split('\n') + src[e:]
    elif op == 'BEFORE':
        n = arg.strip()
        if n not in by:
            sys.exit(f'missing {n}')
        s0 = by[n][1]
        src = src[:s0] + body.rstrip('\n').split('\n') + [''] + src[s0:]
    elif op == 'SUB':
        old, _, new = body.partition('\n=>>\n')
        old = old.rstrip('\n'); new = new.rstrip('\n')
        text = '\n'.join(src)
        cnt = text.count(old)
        want = int(arg) if arg.strip() else 1
        if cnt != want:
            sys.exit(f'SUB count {cnt} != {want}: {old[:80]!r}')
        src = text.replace(old, new).split('\n')
    else:
        sys.exit(f'bad op {op}')
open(OUT, 'w', encoding='utf8').write('\n'.join(src))
print('patched', OUT, len(src), 'lines')
