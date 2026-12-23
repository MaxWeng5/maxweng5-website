import re,json,pathlib,html
p=pathlib.Path
s=p('homepage/index.html').read_text()
d=dict(ig='maxweng5',douyin='maxweng5',wechat='MV33-15',games=True,posts=[])
for lang in ('zh','en'):
 block=s.split('id="'+lang+'"')[1].split('</section>')[0]
 d[lang]=[html.unescape(re.sub('<.*?>','',x.replace('<br>','\n'))) for x in re.findall('<p>(.*?)</p>',block)]
 assert len(d[lang])==7
p('studio/default.json').write_text(json.dumps(d,ensure_ascii=False))
s=s.replace('</body>', '<script>\n'+p('studio/view.js').read_text()+'\n'+'\n</script></body>')
p('studio/index.html').write_text(s)
s=s.replace('</style></head>',p('studio/front.css').read_text()+'</style></head>')
s=s.replace('href="#about"','href="#story"').replace('SIDE A　 /　 ABOUT ME','SIDE A　 /　 MAX WENG').replace('<button id="lang">','<a hidden id="identity" href="https://play.maxweng5.com/?account">登录</a><button id="lang">')
s=re.sub('<section class="bar">.*?</section>','',s)
s=s.replace('</figure></article>','</figure></article>'+p('studio/front.html').read_text())
s=s.replace('nav a[href^="https://play."]','nav a[href="https://play.maxweng5.com/"]')
s=s.replace('</body>','<script>'+p('studio/front.js').read_text()+'</script></body>')
s=s.replace('data-en="Games ↗">游戏大厅 ↗</a>','data-en="Card club ↗">好友牌桌 ↗</a><a id="circle" data-en="Community ↗" href="https://play.maxweng5.com/community">社区 ↗</a>')
assert 'id="now"' not in s
p('studio/index.html').write_text(s)
s=s.replace('</style></head>',p('studio/desk.css').read_text()+'</style></head>').replace('<section class="social">',p('studio/desk.html').read_text()+'<section class="social">')
s=s.replace('</body>','<script>'+p('studio/writing.js').read_text()+p('studio/desk.js').read_text()+'</script></body>')
p('studio/index.html').write_text(s)
