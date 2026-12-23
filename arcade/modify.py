from pathlib import Path as P
def sub(f,a,b):
 p=P(f);s=p.read_text();assert a in s,a;p.write_text(s.replace(a,b,1))
sub('players.mjs',' CREATE TABLE IF NOT EXISTS sessions',' CREATE TABLE IF NOT EXISTS emails(address TEXT PRIMARY KEY,uid TEXT UNIQUE);\n CREATE TABLE IF NOT EXISTS sessions')
sub('players.mjs','function account(b,c,set){','''async function emailAccount(b,c,set,mailer,ip){
  const m=user(c)
  if(m?.blocked)throw '账号已停用'
  if(m&&get('select 1 from emails where uid=?',m.id))throw '当前账号已绑定邮箱'
  const address=await mailer(b,ip,m?.id)
  if(b.a==='sendCode')return address
  if(m&&user(c)?.id!==m.id)throw '登录状态已变化'
  let uid=get('select uid from emails where address=?',address)?.uid
  if(m&&uid)throw '邮箱已被使用，请退出后用该邮箱登录'
  if(!uid){
   uid=m?.id||random(5)
   db.exec('begin immediate')
   try{
    if(!m)run('insert into players(id,name,icon,secret) values(?,?,?,?)',uid,'玩家'+uid.slice(-5),'⚽',hash(random(32)))
    run('insert into emails values(?,?)',address,uid)
    db.exec('commit')
   }catch(e){db.exec('rollback');throw e}
  }
  if(!get('select 1 from players where id=? and blocked=0',uid))throw '账号已停用'
  if(!m){
   c=random(32);run('delete from sessions where expires<=?',Date.now())
   run('insert into sessions values(?,?,?)',hash(c),uid,Date.now()+2592000000);set(c)
  }
  return account({a:'state'},c,set)
 }
 function account(b,c,set){''')
sub('players.mjs','return {cfg:cfg(),me,key','return {bound:!!get("select 1 from emails where uid=?",me.id),cfg:cfg(),me,key')
sub('players.mjs','return {account,admin','return {emailAccount,account,admin')
sub('routes.txt','const hub=',"""import {mailer} from './mail.mjs'
const mailToken=process.env.RESEND_API_KEY||''
const mail=mailer(mailToken)
const hub=""")
sub('handler.txt','  const result=hub.account(b,cookie,t=>res.setHeader','  const set=t=>res.setHeader')
sub('handler.txt','2592000:0)))','''2592000:0))
  const result=['sendCode','verifyCode'].includes(b.a)?await hub.emailAccount(b,cookie,set,mail,req.headers['cf-connecting-ip']||req.socket.remoteAddress):hub.account(b,cookie,set)
  result.mail=!!mailToken''')
sub('profile.js',"if(v.error)throw Error(v.error)","""if(v.error)throw Error(v.error)
 if(a==='sendCode'){
  panel.dataset.challenge=v.challenge
  status.textContent='验证码已发送，5 分钟内有效，请检查收件箱和垃圾邮件。'
  return
 }""")
sub('profile.js'," if(!me){\n  el(panel,'p'", """ if(v.mail&&!v.bound){
  const box=el(panel,'section')
  el(box,'h3',me?'绑定邮箱，保留战绩':'邮箱登录 / 注册')
  el(box,'p',me?'验证后即可用邮箱登录此账号。':'新邮箱验证后自动注册。已有登录码？请先在下方登录旧账号，再绑定邮箱。')
  const email=field(box,'邮箱地址');email.type='email';email.autocomplete='email'
  el(box,'button','发送验证码',()=>send('sendCode',{email:email.value}))
  const code=field(box,'6 位验证码');code.inputMode='numeric';code.maxLength=6;code.autocomplete='one-time-code'
  el(box,'button',me?'确认绑定':'验证并登录',()=>send('verifyCode',{email:email.value,code:code.value.trim(),challenge:panel.dataset.challenge}))
 }
 if(v.bound)el(panel,'p','邮箱已绑定 · 可使用验证码登录')
 if(!me){
  el(panel,'p'""")
sub('profile.js',"el(panel,'h3','新建账号')","if(v.mail)return\n  el(panel,'h3','新建账号')")
sub('profile.js',"if(confirm('请确认已保存登录码，并已离开牌桌。'))","if(confirm(v.bound?'确定退出账号？':'请确认已保存登录码，并已离开牌桌。'))")
sub('install.sh','profile.js players.mjs;','profile.js players.mjs mail.mjs;')
sub('install.sh','install -m644 server.mjs game.mjs players.mjs profile.js','install -m644 server.mjs game.mjs players.mjs mail.mjs profile.js')
sub('install.sh','systemctl daemon-reload\nsystemctl restart','''echo 'EnvironmentFile=-/etc/maxweng-mail.env' >>/etc/systemd/system/gandengyan.service.d/arcade.conf
systemctl daemon-reload
systemctl restart''')
sub('pack.py','install.sh server.mjs','install.sh mail.mjs server.mjs')
sub('pack.py',"p=P('../arcade.command')","p=P('../email-login.command')")
