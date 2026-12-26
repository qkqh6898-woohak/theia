import re,json
J=json.loads(re.search(r"```json\n(.*?)```",open('codex/a107.txt',encoding='utf-8').read(),re.S)[1]);T=J['traits'];I=J['items']
short={'sage':'성좌회','merc':'발할라','mage':'마도사','raider':'그림자'}
old={k:T[k]['n'] for k in short}
def fx(t):
    for k,v in old.items(): t=t.replace(v,short[k])
    t=re.sub(r'(?<=[%)골드발약])·(?=\S)',' · ',t)
    return t.replace("'","")
for k,v in T.items(): v['n']=short.get(k,v['n'])
T['dark']['c']='어둠 기사 강화 · 약한 적 처형(보스 제외)'
T['dark']['d']=[f'치명타 확률 +{a}% · 체력 {b}% 밑 적 처형' for a,b in((20,8),(40,13),(65,20))]
T['fire']['c']='불 기사 강화 · 맞은 적 3초 화상'
T['fire']['d']=[f'공격력 +{a}% · 1초마다 최대 체력 {b}% 피해' for a,b in((15,1),(35,1.5),(65,2.5))]
T['forge']['d']=['아이템당 +5%','아이템당 +11%']
T['sage']['d']=['게이지 15%','게이지 40%']
T['merc']['d']=['승리 골드 +1 · 연패 보너스 최대 3','승리 골드 +2 · 연패 보너스 최대 6']
T['wing']['d']=['프시케가 살아 있으면 처음 쓰러진 아군 1명이 체력 35%로 부활']
I['bb']['d']='공격 속도 +45% · 사거리 +1 · 맞은 적의 체력 회복 -40%(5초)'
I['bf']['d']='공격 속도 +25% · 치명타 확률 +25% · 맞은 적이 받는 피해 +10%(3초)'
I['gg']['n']='올림포스의 관'
p='site/chess.js';s=open(p,encoding='utf-8',newline='').read()
for k,v in T.items():
    d=', '.join("'"+fx(x)+"'" for x in v['d'])
    s,n=re.subn(rf"(    {k}: \{{ n: )'[^']*'(,.*? c: )'[^']*', d: \[.*?\] \}}",lambda m:f"{m[1]}'{v['n']}'{m[2]}'{fx(v['c'])}', d: [{d}] }}",s);assert n==1,(k,n)
for k,v in I.items():
    s,n=re.subn(rf"(?<=[ ]){k}: \{{ n: '[^']*', d: '[^']*' \}}",lambda m:f"{k}: {{ n: '{v['n']}', d: '{fx(v['d'])}' }}",s);assert n==1,(k,n)
s,n=re.subn(r"const CN = \{.*?\};","const CN = {"+', '.join(f" {k}: '{T[k]['n']}'" for k in('knight','mage','archer','healer','raider'))+" };",s);assert n==1
open(p,'w',encoding='utf-8',newline='').write(s)
p='site/core.js';s=open(p,encoding='utf-8',newline='').read()
for k,v in J['knights'].items():
    s,n=re.subn(rf"(id: '{k}', name: ')[^']+'",rf"\g<1>{v['n']}'",s);assert n==1,k
open(p,'w',encoding='utf-8',newline='').write(s)
p='site/chess-ui.js';s=open(p,encoding='utf-8',newline='').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a);s=s.replace(a,b)
r("const IT = Object.keys(X.ITEMS), badge = i => { const n = IT.indexOf(i);","const EMI = { wing: 'star', spark: 'flame', veil: 'shield', road: 'orb' }, tico = k => EMI[k] || 't-' + k; // unique traits borrow an icon\n  const IT = Object.keys(X.ITEMS).filter(k => !k.includes('g')), badge = i => { if (i.includes('g')) return `<b class=\"it emb ${i.length > 1 ? 'full' : ''}\">${ico(i === 'g' ? 'crown' : i === 'gg' ? 'castle' : 't-' + X.EMB[i][0])}</b>`; const n = IT.indexOf(i);")
r("ico('t-' + t.k, 'trait-icon')","ico(tico(t.k), 'trait-icon')")
r("${ico('t-' + t.k)}${t.v}","${ico(tico(t.k))}${t.v}")
r("C.CARDS.filter(c => [X.U[c.id].el, X.U[c.id].cls, X.U[c.id].grp].includes(k))","C.CARDS.filter(c => X.is(c.id, 0, k)).sort((a, b) => X.U[a.id].cost - X.U[b.id].cost)")
r("${X.TRAITS[d.grp].n} · 사거리","${X.TRAITS[d.grp].n}${d.uq ? ' · ' + X.TRAITS[d.uq].n : ''} · 사거리")
r("수호자는 앞에, 사수와 마법사는 뒤에","방패기사는 앞에, 장궁병과 마도사는 뒤에")
s=s.replace("수호자를 앞줄에","방패기사를 앞줄에")
r("시너지가 켜져요. 상점 카드에 미리 보여요.","시너지가 켜져요. 카멜롯은 10명, 델포이는 8명까지 커져요. 5골드 기사는 혼자서도 고유 시너지가 켜져요.</li><li>위그드라실 가지를 다른 재료와 합치면, 낀 기사가 시너지 하나에 더 들어가요.")
open(p,'w',encoding='utf-8',newline='').write(s)
p='site/arena.css';s=open(p,encoding='utf-8',newline='').read()
s+='''/* emblem items: a trait icon on a plain plate, no picture in the sheet */
#app #chess#chess .it.emb { display:inline-grid; place-items:center; background:#3d5a55; color:#d8f0e2; }
#app #chess#chess .it.emb.full { background:#5a4a2c; color:#ffe391; }
#app #chess#chess .it.emb > .icon { width:68%; height:68%; }
'''
open(p,'w',encoding='utf-8',newline='').write(s)
