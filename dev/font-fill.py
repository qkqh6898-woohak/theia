# The game fonts are small subsets (540 Korean syllables). This makes one extra file per face with the other common
# syllables (KS X 1001, 2350 in all) plus any syllable the sources use, so new words never fall back to a system font.
# The browser fetches an extra file only when such a syllable is shown (site/fonts-ks.css lists them exactly).
# usage: python dev/font-fill.py <Pretendard-Regular.otf> <Pretendard-Bold.otf> <NotoSerifKR-VF.ttf>
import sys, io, pathlib
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib import instancer
root = pathlib.Path(__file__).resolve().parent.parent; fonts = root / 'site' / 'assets' / 'fonts'
ks = {ch for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF) for ch in [bytes([a, b]).decode('euc-kr', 'ignore')] if ch}
used = set()
for p in list((root / 'site').glob('*.js')) + list((root / 'site').glob('*.css')) + list((root / 'site').glob('*.html')) + list((root / 'web' / 'src').glob('*.js')):
    used |= {ch for ch in p.read_text('utf-8', 'ignore') if '\uac00' <= ch <= '\ud7a3'}
try: import brotli; flavor = 'woff2'
except ImportError: flavor = 'woff'
css = ['/* made by dev/font-fill.py - extra Korean syllables for the game fonts; each file is fetched only when one of its syllables is shown */']
for name, src, wght in (('sans-400', sys.argv[1], None), ('sans-700', sys.argv[2], None), ('serif-700', sys.argv[3], 700)):
    have = set(TTFont(fonts / (name + '.woff')).getBestCmap()); want = sorted(ord(c) for c in ks | used if ord(c) not in have)
    f = TTFont(src)
    if wght: f = instancer.instantiateVariableFont(f, {'wght': wght})
    o = subset.Options(); o.flavor = flavor; o.layout_features = []; o.name_IDs = [1, 2]; o.notdef_outline = True; o.hinting = False; o.desubroutinize = True
    s = subset.Subsetter(o); s.populate(unicodes=want); s.subset(f)
    out = fonts / (name + '-ks.' + flavor); f.flavor = flavor; f.save(out)
    runs = []; 
    for u in want:
        if runs and u == runs[-1][1] + 1: runs[-1][1] = u
        else: runs.append([u, u])
    rng = ','.join('U+%X' % a if a == b else 'U+%X-%X' % (a, b) for a, b in runs)
    css.append('@font-face {font-family:"Theia %s"; font-weight:%s; font-display:swap; src:url(assets/fonts/%s) format("%s"); unicode-range:%s}' % (name.split('-')[0].capitalize(), name.split('-')[1], out.name, flavor, rng))
    print(name, 'had', sum(1 for x in have if 0xAC00 <= x <= 0xD7A3), 'added', len(want), '->', out.name, out.stat().st_size // 1024, 'KB')
(root / 'site' / 'fonts-ks.css').write_text('\n'.join(css) + '\n', 'utf-8', newline='\n'); print('site/fonts-ks.css', (root / 'site' / 'fonts-ks.css').stat().st_size // 1024, 'KB')
