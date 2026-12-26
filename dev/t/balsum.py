import json,sys
B={};A={};L=N=0
for s in range(1,5):
    d=json.load(open(f'raw/{sys.argv[1]}{s}.json'))
    for o,k in((A,'A'),(B,'B')):
        for x,(n,w) in d[k].items(): e=o.setdefault(x,[0,0]);e[0]+=n;e[1]+=w
    L+=d['len'];N+=d['N']
print(L/N);print(' '.join(f'{k}:{w/n:.2f}/{n}' for k,(n,w) in sorted(B.items())))
