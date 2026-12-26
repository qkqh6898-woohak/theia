import re
p='site/chess.js';s=open(p,encoding='utf-8',newline='').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a);s=s.replace(a,b)
G={'court':'ice zephyra flo merkan star aulen adm galatea elf nyx','temple':'pyra hestia tethys naiad athena seraph bellona hecate','forge':'eng naura argo electra atalan','sage':'iris mage urania selene','merc':'ass enyo flame'}
m=re.search(r"  const GRP = \{.*?\};",s,re.S);ids=sum((v.split() for v in G.values()),[]);assert len(set(ids))==30==len(ids)
s=s.replace(m[0],"  // group sizes differ on purpose: court 10, temple 8, forge 5, sage 4, merc 3\n  const GRP = Object.fromEntries(Object.entries({\n"+",\n".join(f"    {k}: '{v}'" for k,v in G.items())+"\n  }).flatMap(([g, l]) => l.split(' ').map(id => [id, g])));")
r("v([0, .12, .3], T.sage)","v([0, .12, .35], T.sage)")
r("v([0, .1, .22], T.temple)","v([0, .08, .16, .28, .5], T.temple)")
r("v([0, .1, .2], T.court)","v([0, .08, .16, .3, .6], T.court)")
r("v([0, .04, .09], T.forge)","v([0, .06, .12], T.forge)")
r("T.raider) : 1) * made;","T.raider) : 1) * (d.grp === 'court' && T.court > 3 ? 1.4 : 1) * made;")
r("(bl.includes('stone') ? 1.15 : 1) * made;","(bl.includes('stone') ? 1.15 : 1) * (d.grp === 'temple' && T.temple > 3 ? 1.4 : 1) * made;")
r("v([0, .2, .4, .7], T.dark)","v([0, .3, .55, .8], T.dark)")
r("v([0, .06, .13, .24], T.water)","v([0, .1, .26], T.water)")
r("v([1, 1.4, 1.75, 2.3], T.mage)","v([1, 1.55, 2, 2.5], T.mage)")
r("v([0, .01, .022, .04], T.healer)","v([0, .016, .035], T.healer)")
at={'court':'2, 4, 7, 10','temple':'2, 4, 6, 8','forge':'3, 5','sage':'2, 4','merc':'2, 3','water':'3, 6','dark':'3, 5, 6','mage':'3, 5, 6','healer':'3, 5'}
for k,v in at.items():
    s,n=re.subn(rf"(    {k}: \{{ n: '[^']+', at: )\[[^\]]*\]",rf"\g<1>[{v}]",s);assert n==1,k
open(p,'w',encoding='utf-8',newline='').write(s)
p='site/duo.js';s=open(p,encoding='utf-8',newline='').read();r("const V = 10,","const V = 11,");open(p,'w',encoding='utf-8',newline='').write(s)
