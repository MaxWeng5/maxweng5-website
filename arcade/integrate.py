from pathlib import Path as P
def sub(f,a,b):
 p=P(f);s=p.read_text();assert a in s,a;p.write_text(s.replace(a,b,1))
sub('players.mjs','return {emailAccount,account,admin','return {member:user,emailAccount,account,admin')
sub('routes.txt','const limits=',"import {community} from './community.mjs'\nconst wall=community(d,hub)\nconst limits=")
sub('routes.txt','result=hub.admin(b)',"result=['wallList','moderate'].includes(b.a)?wall.moderate(b):hub.admin(b)")
sub('handler.txt',"if(req.url==='/chat'||","if(req.url==='/social'||req.url==='/chat'||")
sub('handler.txt'," if(req.url==='/account'){",""" if(req.url==='/social'){
  if(!secure)throw '请通过游戏大厅进入社区'
  res.end(JSON.stringify(wall.handle(b,cookie)));return
 }
 if(req.url==='/account'){""")
sub('build.py',"+read('handler.txt')","+read('social-routes.txt')+read('handler.txt')")
sub('build.py',"s=s.replace('<main-root>'","""s=s.replace('<main-root>', '<link rel="stylesheet" href="/club.css?v=1"><main-root>').replace('<main-root>'""")
sub('build.py','<script src="/profile.js?v=email2"></script>','<script src="/profile.js?v=club1"></script><script src="/club.js?v=1"></script>')
sub('build.py',"'发布历史','游戏管理'","'发布历史','游戏管理','社区管理'")
sub('build.py',"hidden=tab===4;","hidden=tab>=4;if(tab===5){moderation();return}")
sub('build.py',"read('manage.js')+","read('manage.js')+read('moderate.js')+")
sub('profile.js',"if(p.room)el(row,'button','前往 '+p.room,()=>{location.hash=p.room;location.reload()})","if(p.room)el(row,'button','前往 '+p.room,()=>{if(location.pathname!=='/')location.assign('/#'+p.room);else{location.hash=p.room;location.reload()}})")
sub('profile.js','if(busy)return','if(busy){if(a===\'state\'&&modal.open)setTimeout(()=>{if(modal.open)send()},250);return}')
