# site/ -> web/public/ : same game, plus net.js and the web words
import shutil, re, pathlib
r=pathlib.Path(__file__).resolve().parent.parent; s=r/'site'; o=r/'web'/'public'
shutil.copytree(s,o,dirs_exist_ok=True)
for f in ('net.js','net-text.js'): shutil.copy(r/'web'/'src'/f,o/f)
h=(o/'index.html').read_text('utf-8')
h=re.sub(r'<meta name="claude:search"[^>]*>','<meta name="robots" content="noindex,nofollow">\n<meta name="referrer" content="no-referrer">\n<meta name="theme-color" content="#111317">',h)
assert h.count('<script src="view.js">')==1
h=h.replace('<script src="view.js">','<script src="net-text.js"></script><script src="net.js"></script><script src="view.js">')
# each script and style carries a mark of its own content, so an old page never mixes with new code from a cache
import hashlib
def mark(m):
    f=o/m[2]; return m[1]+m[2]+'?v='+hashlib.sha256(f.read_bytes()).hexdigest()[:10]+'"'
h,n=re.subn(r'((?:<script src|<link rel="stylesheet" href)=")([\w.-]+\.(?:js|css))"',mark,h); assert n>=25,n
(o/'index.html').write_text(h,'utf-8'); (o/'robots.txt').write_text('User-agent: *\nDisallow: /\n')
print('ok',sum(1 for x in o.rglob('*') if x.is_file()))
