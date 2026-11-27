# Generuje CSS pro Tailwind třídy s libovolnými hodnotami (např. text-[11px]),
# aby fungovaly i v prostředí bez Tailwind kompilátoru (claude.ai artefakty).
import re

BP = {'sm': 640, 'md': 768, 'lg': 1024, 'xl': 1280, '2xl': 1536}
SIMPLE = {
    'w': 'width', 'h': 'height', 'min-w': 'min-width', 'max-w': 'max-width', 'min-h': 'min-height', 'max-h': 'max-height',
    'z': 'z-index', 'top': 'top', 'right': 'right', 'left': 'left', 'bottom': 'bottom', 'inset': 'inset',
    'grid-cols': 'grid-template-columns', 'grid-rows': 'grid-template-rows', 'flex': 'flex', 'rounded': 'border-radius',
    'border-t': 'border-top-width', 'border-b': 'border-bottom-width', 'border-l': 'border-left-width', 'border-r': 'border-right-width',
    'transition': 'transition-property', 'gap': 'gap', 'p': 'padding', 'px': None, 'py': None, 'm': 'margin', 'mt': 'margin-top', 'mb': 'margin-bottom',
    'shadow': 'box-shadow', 'basis': 'flex-basis', 'leading': 'line-height', 'tracking': 'letter-spacing', 'translate-x': None, 'translate-y': None,
}
RX = re.compile(r'(?<![\w\[/-])((?:[a-z0-9]+:)*)(-?)([a-z]+(?:-[a-z]+)*)-\[([^\]\s"\'`{}]+)\]')
RX_OP = re.compile(r'(?<![\w\[/-])((?:[a-z0-9]+:)*)(bg|text|border|ring)-(white|black)/\[([0-9.]+)\]')


def esc(cls):
    return ''.join(c if (c.isalnum() or c in '_-') else '\\' + c for c in cls)


def calc_spaces(v):
    def fix(m):
        inner = re.sub(r'(?<=[\d%a-z)])([+\-*/])(?=[\d(.a-z])', r' \1 ', m.group(2))
        return m.group(1) + inner + ')'
    return re.sub(r'(calc\()([^()]*(?:\([^()]*\)[^()]*)*)\)', fix, v)


def decl(util, neg, val):
    v = calc_spaces(val.replace('_', ' '))
    if neg:
        v = '-' + v
    if util == 'text':
        return f'font-size:{v}' if re.match(r'^[\d.]+(px|rem|em)$', v) else (f'color:{v}' if v.startswith('#') else None)
    if util == 'border-x':
        return f'border-left-width:{v};border-right-width:{v}'
    if util == 'border-y':
        return f'border-top-width:{v};border-bottom-width:{v}'
    if util == 'px':
        return f'padding-left:{v};padding-right:{v}'
    if util == 'py':
        return f'padding-top:{v};padding-bottom:{v}'
    if util in ('translate-x', 'translate-y'):
        return None
    if util == 'bg':
        return f'background-color:{v}' if v.startswith(('#', 'rgb', 'hsl')) else None
    if util == 'transition':
        return f'transition-property:{v}'
    prop = SIMPLE.get(util)
    return f'{prop}:{v}' if prop else None


def build(src):
    rules = {}
    for m in RX.finditer(src):
        variants, neg, util, val = m.group(1), m.group(2), m.group(3), m.group(4)
        cls = f'{variants}{neg}{util}-[{val}]'
        d = decl(util, neg, val)
        if d and cls not in rules:
            rules[cls] = (variants, d)
    for m in RX_OP.finditer(src):
        variants, util, col, a = m.groups()
        rgb = '255,255,255' if col == 'white' else '0,0,0'
        prop = {'bg': 'background-color', 'text': 'color', 'border': 'border-color', 'ring': '--tw-ring-color'}[util]
        cls = f'{variants}{util}-{col}/[{a}]'
        rules.setdefault(cls, (variants, f'{prop}:rgba({rgb},{a})'))
    out = []
    for cls, (variants, d) in sorted(rules.items(), key=lambda kv: (max([BP.get(v, 0) for v in kv[1][0].split(':') if v] or [0]), kv[0])):
        vs = [v for v in variants.split(':') if v]
        sel = '.' + esc(cls)
        if 'hover' in vs:
            sel += ':hover'
        if 'focus-visible' in vs:
            sel += ':focus-visible'
        if 'disabled' in vs:
            sel += ':disabled'
        bps = [BP[v] for v in vs if v in BP]
        rule = f'{sel}{{{d}}}'
        if bps:
            rule = f'@media (min-width:{max(bps)}px){{{rule}}}'
        out.append(rule)
    return '\n'.join(out)


if __name__ == '__main__':
    import sys
    print(build(open(sys.argv[1]).read()))
