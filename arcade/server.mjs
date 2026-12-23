import {players} from './players.mjs'
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {networkInterfaces} from 'node:os'
import {api} from './game.mjs'
process.chdir(import.meta.dirname)
const d=new DatabaseSync('/var/lib/gandengyan/rooms.sqlite')
d.exec('create table if not exists rooms(id text primary key,data text not null)')
setInterval(()=>d.prepare("delete from rooms where json_extract(data,'$.time') < ?").run(Date.now()-86400000),3600000).unref()
import {mailer} from './mail.mjs'
const mailToken=process.env.RESEND_API_KEY||''
const mail=mailer(mailToken)
import {roomChat} from './chat.mjs'
const chat=roomChat(d)
const hub=players(d),bridge=readFileSync(process.env.CREDENTIALS_DIRECTORY+'/bridge','utf8')
import {community} from './community.mjs'
const wall=community(d,hub)
import {network} from './network.mjs'
const net=network(d,hub,wall,mail.revoke)
import {party} from './party.mjs'
const playParty=party(d,hub,net)
const limits=new Map()
setInterval(()=>limits.clear(),60000).unref()
async function body(req){
 let chunks=[],n=0
 for await(const c of req){if((n+=c.length)>(req.url==='/social'?216000:4096))throw '请求太长';chunks.push(c)}
 return JSON.parse(Buffer.concat(chunks).toString())
}
createServer(async(req,res)=>{
 if(req.method!=='POST'||req.headers.authorization!=='Bearer '+bridge){res.writeHead(403);res.end();return}
 try{const b=await body(req),result=net.admin(b);if(b.a==='close')chat.clear(b.id);res.end(JSON.stringify(result))}catch(e){res.end(JSON.stringify({error:typeof e==='string'?e:'操作失败'}))}
}).listen(31884,'127.0.0.1')

let db={prepare(q){let s=d.prepare(q);return {bind(...args){return {first:()=>s.get(...args)?.data,run:()=>hub.write(q,args)}}}}}
const port=Number(process.env.PORT||3000)
createServer(async(req,res)=>{
try{
const pathOnly=req.url.split('?')[0]
const resources=new Map([['/party','text/html'],['/party.css','text/css'],['/party.js','application/javascript'],['/home','text/html'],['/sw.js','application/javascript'],['/app.webmanifest','application/manifest+json'],['/offline.html','text/html'],['/shell.js','application/javascript'],['/shell.css','text/css'],...['180','192','512'].map(n=>['/max-'+n+'.png','image/png'])])
if(req.method==='GET'&&resources.has(pathOnly)){
 const data=readFileSync(pathOnly==='/party'?'party.html':pathOnly==='/home'?'home.html':pathOnly.slice(1))
 res.writeHead(200,{'Content-Type':resources.get(pathOnly)+(pathOnly.endsWith('.png')?'':'; charset=utf-8'),'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'})
 res.end(data);return
}
if(req.method==='GET'&&pathOnly==='/site-content'){
 const {get}=await import('node:http')
 const data=await new Promise((resolve,reject)=>{
  const r=get('http://127.0.0.1:31883/public',{headers:{Host:'admin.maxweng5.com'}},reply=>{
   const parts=[]
   reply.on('data',c=>parts.push(c))
   reply.on('end',()=>reply.statusCode===200?resolve(Buffer.concat(parts)):reject(Error()))
   reply.on('error',reject)
  })
  r.setTimeout(4000,()=>r.destroy(Error()))
  r.on('error',reject)
 })
 res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
 res.end(data);return
}

if(req.method==='GET'&&pathOnly==='/identity'){
 const site='https://maxweng5.com'
 if(req.headers.origin!==site||req.headers.host!=='play.maxweng5.com'||req.headers['x-forwarded-proto']!=='https'){res.writeHead(403);res.end();return}
 const u=hub.member(req.headers.cookie?.match(/(?:^|; *)__Host-mw=([0-9a-f]{64})(?:;|$)/)?.[1]||'')
 if(req.url==='/identity?view=1')net.visit(u,true)
 res.writeHead(200,{'Access-Control-Allow-Origin':site,'Access-Control-Allow-Credentials':'true','Vary':'Origin','Content-Type':'application/json','Cache-Control':'private,no-store'})
 res.end(JSON.stringify({community:true,groupChat:true,appReady:true,...net.settings(),name:u&&!u.blocked?u.icon+' '+u.name:null}));return
}
if(req.method==='GET'&&['/space','/space.js','/community','/community/','/club.css','/club.js'].includes(pathOnly)){
 const [file,mime]=pathOnly==='/space'?['space.html','text/html']:pathOnly==='/space.js'?['space.js','application/javascript']:pathOnly==='/club.css'?['club.css','text/css']:pathOnly==='/club.js'?['club.js','application/javascript']:['community.html','text/html']
 res.writeHead(200,{'Content-Type':mime+'; charset=utf-8','Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"})
 res.end(readFileSync(file));return
}
if(req.url==='/chat-v1.js'){res.setHeader('Content-Type','application/javascript');res.setHeader('Cache-Control','no-store');res.end(readFileSync('chat.js'));return}
if(req.url==='/party-api'||req.url==='/social'||req.url==='/chat'||req.url==='/table'||req.url==='/account'){
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type','application/json')
 const secure=req.headers.host==='play.maxweng5.com'&&req.headers['x-forwarded-proto']==='https'&&req.headers.origin==='https://play.maxweng5.com'
 if(req.method!=='POST'||req.headers['content-type']!=='application/json')throw '请求无效'
 const cookie=secure?req.headers.cookie?.match(/(?:^|; *)__Host-mw=([0-9a-f]{64})(?:;|$)/)?.[1]||'':''
 const b=await body(req)
 if(req.url==='/party-api'){
  if(!secure)throw '请从游戏大厅进入'
  if(b.a==='create'){
   const k='newparty:'+(req.headers['cf-connecting-ip']||req.socket.remoteAddress)
   const n=(limits.get(k)||0)+1;limits.set(k,n)
   if(n>20)throw '创建频繁，请稍后重试'
  }
  res.end(JSON.stringify(playParty(b,cookie)));return
 }
 if(req.url==='/table'&&b.a==='create'&&!['g','s','d'].includes(b.mode))throw '请从对应入口开房'
 if((req.url==='/table'||req.url==='/chat')&&b.a!=='create'&&/^\d{6}$/.test(String(b.id))){
  const row=d.prepare('select data from rooms where id=?').get(String(b.id))
  if(row&&['f','w','t'].includes(JSON.parse(row.data).mode))throw '请从相应游戏入口加入'
 }
 if(req.url==='/social'){
  if(!secure)throw '请通过游戏大厅进入社区'
  if(['photo','post','reply','like','send','visit','avatars'].includes(b.a)){
   const k='social:'+b.a+':'+(req.headers['cf-connecting-ip']||req.socket.remoteAddress)
   const n=(limits.get(k)||0)+1;limits.set(k,n)
   if(n>(b.a==='photo'?12:90))throw '操作频繁，请稍后重试'
  }
  res.end(JSON.stringify(net.handle(b,cookie)));return
 }
 if(req.url==='/account'){
  if(!secure)throw '请通过 https://play.maxweng5.com 登录'
  const member=hub.member(cookie)
  net.check(b.a,member)
  if(b.a==='pulse')net.visit(member)
  if(!['state','pulse'].includes(b.a)){
   const ip=req.headers['cf-connecting-ip']||req.socket.remoteAddress
   const n=(limits.get(ip)||0)+1;limits.set(ip,n)
   if(n>30)throw '请求频繁，稍后再试'
  }
  if(['sendCode','verifyCode'].includes(b.a)&&req.socket.remoteAddress!=='127.0.0.1')throw '请通过牌桌域名访问'
  const set=t=>res.setHeader('Set-Cookie','__Host-mw='+t+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+(t?2592000:0))
  const result=['sendCode','verifyCode'].includes(b.a)?await hub.emailAccount(b,cookie,set,mail,req.headers['cf-connecting-ip']||req.socket.remoteAddress):hub.account(b,cookie,set)
  if(result.card)net.decorate(result.card)
  result.flags=net.settings().flags
  result.mail=!!mailToken
  res.end(JSON.stringify(result));return
 }
 net.check(b.a,hub.member(cookie))
 if(req.url==='/chat'){
  if(!secure||!['chatRead','chatSend'].includes(b.a))throw '聊天请求无效'
  hub.identify(b,cookie)
  res.end(JSON.stringify(chat.handle(b)));return
 }
 hub.identify(b,cookie)
 const result=await api(new Request('http://localhost/table',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}),db)
 const out=await result.json()
 if(!out.error&&(b.a==='create'||(b.a==='leave'&&!out.ps.length)))chat.clear(out.id)
 res.end(JSON.stringify(out));return
}
if(req.url.split('?')[0]==='/profile.js'){res.setHeader('Cache-Control','private, no-store');res.setHeader('Content-Type','application/javascript');res.end(readFileSync('profile.js'));return}
let path=req.url.split('?')[0];let type={'/ui.js':'application/javascript','/ui.css':'text/css'}[path]
res.setHeader('Cache-Control','no-cache');res.setHeader('Content-Type',(type||'text/html')+'; charset=utf-8')
res.end(type?readFileSync(path.slice(1)):'<!doctype html><html lang="zh"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#09302b"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Max W."><link rel="apple-touch-icon" href="/max-180.png"><link rel="manifest" href="/app.webmanifest"><title>好友牌桌 · 干瞪眼 / 斗地主 / 双扣</title><link rel=stylesheet href="/ui.css?v=4"><link rel="stylesheet" href="/club.css?v=6"><link rel="stylesheet" href="/shell.css?v=6"><div id="members"></div><main-root></main-root><script src="/ui.js?v=4"></script><script src="/chat-v1.js"></script><script src="/profile.js?v=4"></script><script src="/club.js?v=holdem2"></script><script src="/shell.js?v=6"></script></html>')
}catch(e){res.end(JSON.stringify({error:typeof e==='string'?e:'请求失败'}))}
}).listen(port,'0.0.0.0',()=>{for(let x of Object.values(networkInterfaces()).flat())if(x.family==='IPv4')console.log('http://'+x.address+':'+port)})
