import json,sys
B={}
for t in sys.stdin:
    if not t.startswith('{"A"'): continue
    d=json.loads(t)
    for k,(n,w) in {**d['A'],**d['B']}.items(): b=B.setdefault(k,[0,0]); b[0]+=n; b[1]+=w
print(' '.join(f"{k}:{100*w/n:.0f}" for k,(n,w) in sorted(B.items(),key=lambda x:-x[1][1]/x[1][0]) if n>int(sys.argv[1] if len(sys.argv)>1 else 400)))
