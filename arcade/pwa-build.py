from pathlib import Path as P
from json import dumps
def read(n):return P(n).read_text()
head='<meta name="theme-color" content="#09302b"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Max W."><link rel="apple-touch-icon" href="/max-180.png"><link rel="manifest" href="/app.webmanifest">'
css='<link rel="stylesheet" href="/shell.css?v=6">'
js='<script src="/shell.js?v=6"></script>'
s=read('server.mjs').replace('const pathOnly=req.url.split(\'?\')[0]',"const pathOnly=req.url.split('?')[0]\n"+read('pwa-routes.txt')).replace('initial-scale=1"><title>', 'initial-scale=1,viewport-fit=cover">'+head+'<title>').replace('club.css?v=4">','club.css?v=6">'+css).replace('club.js?v=4"></script>','club.js?v=holdem2"></script>'+js)
P('server.mjs').write_text(s)
for f in ['community','space']:
 s=read(f+'.html').replace('initial-scale=1','initial-scale=1,viewport-fit=cover').replace('<title>',head+'<title>').replace('<body',css+'<body').replace('</body>',js+'</body>').replace('v=4','v=6')
 P(f+'-app.html').write_text(s)
s=read('../studio/index.html').replace('initial-scale=1','initial-scale=1,viewport-fit=cover').replace('</style></head>',read('shell.css')+'</style></head>').replace('</body>','<script>'+read('shell.js')+'</script></body>')
exec(read('hub.py'))
P('publish').mkdir(exist_ok=True)
P('publish/index.html').write_text(s)
s=s.replace('</head>',head+'</head>').replace("location.hostname==='maxweng5.com'","location.hostname==='play.maxweng5.com'").replace("location.hostname!=='maxweng5.com'","location.hostname!=='play.maxweng5.com'").replace('https://admin.maxweng5.com/public','/site-content')
i=s.index("   const r=await fetch('https://play.maxweng5.com/identity")
s=s[:i]+"""   const r=await fetch('/social',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a:counted?'startInfo':'visit'})})
   const v=await r.json()
"""+s[s.index('   counted=true',i):]
P('home.html').write_text(s)
s=read('studio.mjs').replace('const read=name',read('audit.txt')+'\nconst read=name').replace("const token=rand();","logAction('登录');const token=rand();").replace('sessions.delete(sid);','logAction("退出");sessions.delete(sid);').replace(" if(!get&&path==='/arcade'){",""" if(!get&&path==='/audit')return send(200,{rows:db.prepare('select * from audit order by id desc limit 100').all()})
 if(!get&&path==='/arcade'){""").replace('  return send(value.error?',"""  const names={deletePlayer:'删除玩家账号',settings:'公告与板块设置',badge:'身份 '+(input.title||'普通用户')+(input.muted?' · 禁言':' · 允许发言'),clearPhotos:'清除个人图片',block:input.blocked?'封禁':'恢复账号',close:'关闭房间',config:'游戏维护与公告',moderate:input.hidden?'隐藏内容':'恢复内容',inspect:'查看个人空间'}
  if(!value.error&&Object.hasOwn(names,input.a))logAction(names[input.a],input.id||'')
  return send(value.error?""").replace("   db.exec('COMMIT')","   logAction(({'/save':'保存草稿','/publish':'发布主页','/restore':'恢复草稿'})[path],input.id||draft.rev+1)\n   db.exec('COMMIT')")
P('studio.mjs').write_text(s)
s=read('admin.html').replace("'社区管理','全站设置']","'社区管理','全站设置','操作日志']").replace('if(tab===6){','if(tab===7){auditPage();return}if(tab===6){').replace('</style>',"""@media(prefers-color-scheme:dark){body,footer,article,form,dialog{background:#12231f;color:#f7f3e7}button,input,select,textarea{background:#213d37;color:#fff;border-color:#648479}button.on,button.accent{background:#ffae8d;color:#152822}small,output{color:#fbc2a9}}nav{flex-wrap:wrap}</style>""")
P('admin.html').write_text(s)
s=read('studio.mjs').replace('const sessions=new Map()',read('../studio/desk.txt')+'\nconst sessions=new Map()').replace(" if(get&&path==='/')",read('../studio/desk-routes.txt')+"\n if(get&&path==='/')").replace(" if(!get&&path==='/audit')"," if(!get&&path==='/desk')return desk(input,send)\n if(!get&&path==='/audit')")
P('studio.mjs').write_text(s)
s=read('admin.html').replace("'全站设置','操作日志']","'全站设置','操作日志','匿名提问箱','个人专栏']").replace("if(tab===7){","if(tab===8||tab===9){editorial(tab===8?'letters':'essays');return}if(tab===7){").replace('</script>',read('../studio/writing.js')+read('../studio/desk-admin.js')+'\n</script>')
P('admin.html').write_text(s)
s=read('admin.html').replace("'匿名提问箱','个人专栏']","'匿名提问箱','个人专栏','个人动态','个人语录','访客留言簿','近期状态']").replace('if(tab===8||','if(tab>=10){lifePage(["moment","quote","guest","now"][tab-10]);return}if(tab===8||')
P('admin.html').write_text(s)
