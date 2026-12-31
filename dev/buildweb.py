# site/ -> web/public/ : same game, plus net.js and the web words
import shutil, re, pathlib
r=pathlib.Path(__file__).resolve().parent.parent; s=r/'site'; o=r/'web'/'public'
shutil.copytree(s,o,dirs_exist_ok=True)
for f in ('net.js','net-text.js','pwa.js','manifest.webmanifest'): shutil.copy(r/'web'/'src'/f,o/f)
h=(o/'index.html').read_text('utf-8')
h=re.sub(r'<meta name="claude:search"[^>]*>','<meta name="robots" content="noindex,nofollow">\n<meta name="referrer" content="no-referrer">\n<meta name="theme-color" content="#060912">',h)
# home screen: icons, web app manifest and the iPhone tags
shutil.copytree(r/'web'/'src'/'icons',o/'icons',dirs_exist_ok=True)
assert h.count('</title>')==1
h=h.replace('</title>','</title>\n<link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" href="icons/icon-192.png"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="테이아"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">')
assert h.count('<script src="view.js">')==1
h=h.replace('<script src="view.js">','<script src="pwa.js"></script><script src="net-text.js"></script><script src="net.js"></script><script src="view.js">')
# each script and style carries a mark of its own content, so an old page never mixes with new code from a cache
import hashlib
def mark(m):
    f=o/m[2]; return m[1]+m[2]+'?v='+hashlib.sha256(f.read_bytes()).hexdigest()[:10]+'"'
h,n=re.subn(r'((?:<script src|<link rel="stylesheet" href)=")([\w.-]+\.(?:js|css))"',mark,h); assert n>=25,n
# sw.js gets the list of what the first page needs; a new list is a new worker, and that is how players get an update
import json
code=re.findall(r'(?:<script src|<link rel="stylesheet" href)="([\w.-]+\.(?:js|css)\?v=\w+)"',h); files=re.findall(r'<link rel="preload" href="([^"]+)"',h); assert len(code)==n,(len(code),n)
w=(r/'web'/'src'/'sw.js').read_text('utf-8'); slot="const BUILD = 'dev', CODE = [], FILES = [];"; assert w.count(slot)==1
w=w.replace(slot,'const BUILD = %s, CODE = %s, FILES = %s;'%tuple(json.dumps(x) for x in (hashlib.sha256((h+w).encode()).hexdigest()[:10],code,files)))
(o/'sw.js').write_text(w,'utf-8')
(o/'index.html').write_text(h,'utf-8'); (o/'robots.txt').write_text('User-agent: *\nDisallow: /\n')
print('ok',sum(1 for x in o.rglob('*') if x.is_file()))
