s=open('dev/gallery-chess.src.css',encoding='utf-8').read()
P='#app #chess#chess#chess#chess'
s=s.replace('§§',P).replace('§',P+' ').replace('¤','#app #view .clob.clob')
open('site/gallery-chess.css','w',encoding='utf-8',newline='\n').write(s)
