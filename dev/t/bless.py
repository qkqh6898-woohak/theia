import json,sys
o={}
for t in sys.stdin:
    if t[:1]!='{': continue
    for k,(n,s) in json.loads(t).items(): q=o.setdefault(k,[0,0]); q[0]+=n; q[1]+=s
for g in ('L ','B ','B4','B10','B16'):
    print(g,' '.join(f"{k.split()[1]}:{s/n:.2f}({n})" for k,(n,s) in sorted(o.items(),key=lambda x:x[1][1]/x[1][0]) if k.startswith(g) and (g[-1]!=' ' or k[1]==' ')))
