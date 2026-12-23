import re
art=[
'''<g transform="rotate(-17 48 48)"><rect x="18" y="11" width="53" height="73" rx="6" fill="#ffcd54"/><path d="M29 20v14m-7-7h14"/></g><g transform="rotate(12 78 52)"><rect x="47" y="11" width="55" height="76" rx="6" fill="ivory"/><path fill="#20201e" d="M74 30Q45 56 71 55L67 64H81L77 55Q103 56 74 30"/></g>''',
'''<path fill="#ffd25d" d="M38 39Q38 21 72 21T108 48Q108 61 96 67L99 83 80 73Q38 76 38 39Z"/><path fill="ivory" d="M10 38Q10 10 49 10T86 36Q86 64 44 63L21 76 25 59Q10 53 10 38Z"/><path stroke-width="8" d="M30 37h.1M48 37h.1M66 37h.1"/>''',
'''<g transform="rotate(-9 60 50)"><rect x="16" y="28" width="88" height="55" rx="5" fill="#fff9e7"/><path d="M17 30 60 61 103 30M17 81 48 53M103 81 72 53"/><circle cx="65" cy="31" r="25" fill="#ff6747"/><path stroke-width="5" d="M57 25C57 13 78 15 72 27L65 34V36M65 44v.3"/></g>''',
'''<path fill="#ff694b" d="M10 22H110V81L60 85 10 81Z"/><path fill="ivory" d="M60 24Q39 9 15 13V72Q39 68 60 81Q78 68 105 72V13Q80 10 60 24V81"/><path d="M25 29Q38 27 49 34M25 41Q38 39 49 46M25 53Q38 51 44 56M72 34Q81 28 94 29M72 46Q81 40 94 41"/>''']
hub='<nav id="hub" aria-label="站点导航">'
for i,(url,cn,en,bg) in enumerate([('https://play.maxweng5.com/','好友牌桌','Card club','#ff684b'),('https://play.maxweng5.com/community','社区','Community','#acc9ff'),('#ask','匿名提问箱','Ask Max','#ffda71'),('#journal','个人专栏','Journal','#b3dbbc')]):
 attr=' id="circle"' if i==1 else ''
 if i<2:s=re.sub('<a [^>]*href="'+re.escape(url)+'"[^>]*>[^<]+</a>','',s,count=1)
 hub+=f'<a{attr} href="{url}" style="background:{bg}"><span>0{i+1} / {en.upper()}</span><svg aria-hidden="true" viewBox="0 0 120 94" fill="none" stroke="#20201e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">{art[i]}</svg><b data-en="{en}">{cn}</b></a>'
hub+='</nav><div id="pending" role="status"></div>'
s=s.replace('</header>','</header>'+hub).replace('header nav a[href=', '#hub a[href=').replace("observe(document.querySelector('header'),","observe(document.querySelector('#hub'),")
s=s.replace('</style></head>','<\/style>'.replace('\\','')+'<style>'+read('hub.css')+'</style></head>')
s=s.replace('</body>',"""<script>
for(const a of document.querySelectorAll('#hub a[href^="#"]'))a.onclick=()=>{
 if(byId('desk').hidden)byId('pending').textContent=english?'This section is temporarily unavailable. Please refresh later.':'此栏目暂时无法连接，请稍后刷新。'
}
</script></body>""").replace('desk.hidden=false',"desk.hidden=false;byId('pending').textContent=''")
s=s.replace("document.querySelector('.mw-actions')?.prepend(links)","")
