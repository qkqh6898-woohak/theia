import json,sys
sys.path.insert(0,'.');import subprocess
info=json.loads(subprocess.run(['node','-e',"const X=require('./site/chess.js');console.log(JSON.stringify(Object.fromEntries(Object.values(X.U).map(u=>[u.id,[u.name,u.cost,u.cls,u.k]]))))"],capture_output=True,text=True,encoding='utf-8').stdout)
A={}
for s in range(1,7):
    for x,(n,w) in json.load(open(f'raw/{sys.argv[1]}{s}.json'))['A'].items(): e=A.setdefault(x,[0,0]);e[0]+=n;e[1]+=w
for c in range(1,6): print(c,'  '.join(f"{v[0]}({k},{v[2][:3]},{v[3]}) "+'/'.join(f"{A[k+st][1]/A[k+st][0]:.2f}:{A[k+st][0]}" if k+st in A else '-' for st in '12') for k,v in info.items() if v[1]==c))
