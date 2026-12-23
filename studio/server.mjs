import {createServer} from 'node:http'
import {randomBytes,timingSafeEqual} from 'node:crypto'
import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
const dir=process.env.STATE_DIRECTORY||'.',key=dir+'/key'
const rand=()=>randomBytes(32).toString('hex')
if(!existsSync(key))writeFileSync(key,rand(),{mode:0o600,flag:'wx'})
const secret=readFileSync(key,'utf8').trim()
if(!/^[a-f0-9]{64}$/.test(secret))throw Error('Invalid key')
const db=new DatabaseSync(dir+'/studio.db')
db.exec('CREATE TABLE IF NOT EXISTS versions(id INTEGER PRIMARY KEY, stamp TEXT, data TEXT); CREATE TABLE IF NOT EXISTS draft(id INTEGER PRIMARY KEY, rev INTEGER, data TEXT);')
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const seed=read('default.json')
db.prepare('INSERT OR IGNORE INTO draft VALUES(1,0,?)').run(seed)
const publish=data=>db.prepare('INSERT INTO versions(stamp,data) VALUES(?,?)').run(new Date().toISOString(),data)
if(!db.prepare('SELECT id FROM versions LIMIT 1').get())publish(seed)
const valid=(s,n)=>typeof s==='string'&&s.length<=n
function check(d){
 if(!d||!['zh','en'].every(k=>Array.isArray(d[k])&&d[k].length===7&&d[k].every(x=>valid(x,2000))))return false
 if(!['ig','douyin','wechat'].every(k=>valid(d[k],50)&&/^[a-zA-Z0-9_.-]+$/.test(d[k]))||typeof d.games!=='boolean')return false
 return Array.isArray(d.posts)&&d.posts.length<=40&&d.posts.every(p=>p&&valid(p.title,100)&&p.title.trim()&&valid(p.body,8000)&&valid(p.link,1000)&&(!p.link||(p.link.startsWith('https://')&&URL.canParse(p.link)&&new URL(p.link).protocol==='https:')))
}
const sessions=new Map(),host='admin.maxweng5.com',origin='https://'+host
let hits=0
setInterval(()=>{hits=0;for(const [k,v] of sessions)if(v<Date.now())sessions.delete(k)},60000).unref()
export async function handle(req,res){
 const h=req.headers,path=req.url
 res.setHeader('Cache-Control','private,no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors "+(path==='/preview'?"'self'":"'none'")+"; base-uri 'none'; form-action 'self'")
 function send(code,value,html=false){
  res.writeHead(code,{'Content-Type':(html?'text/html':'application/json')+'; charset=utf-8'})
  res.end(html?value:JSON.stringify(value))
 }
 if(h.host!==host)return send(403,'域名错误')
 const get=req.method==='GET'
 if(get&&path==='/public'){
  res.setHeader('Access-Control-Allow-Origin','https://maxweng5.com')
  return send(200,JSON.parse(db.prepare('SELECT data FROM versions ORDER BY id DESC LIMIT 1').get().data))
 }
 if(h['x-forwarded-proto']!=='https')return send(403,'请使用 HTTPS')
 if(get&&path==='/')return send(200,read('admin.html'),true)
 let input={}
 if(!get){
  if(req.method!=='POST'||h.origin!==origin||h['content-type']!=='application/json')return send(403,'拒绝请求')
  let n=0,parts=[]
  for await(const b of req){if((n+=b.length)>512000)return send(413,'内容太长');parts.push(b)}
  try{input=JSON.parse(Buffer.concat(parts).toString())||{}}catch{return send(400,'请求格式错误')}
 }
 const sid=h.cookie?.match(/(?:^|; *)__Host-studio=([a-f0-9]{64})(?:;|$)/)?.[1]
 if(!get&&path==='/login'){
  if(++hits>20)return send(429,'请稍后再试')
  if(!valid(input.key,64)||!/^[a-f0-9]{64}$/.test(input.key)||!timingSafeEqual(Buffer.from(secret),Buffer.from(input.key)))return send(401,'密钥错误')
  const token=rand();sessions.set(token,Date.now()+28800000)
  res.setHeader('Set-Cookie','__Host-studio='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800')
  return send(200,true)
 }
 if(!(sessions.get(sid)>Date.now()))return send(401,'请登录')
 if(!get&&path==='/logout'){sessions.delete(sid);return send(200,true)}
 if(get&&path==='/preview')return send(200,read('index.html'),true)
 const draft=db.prepare('SELECT rev,data FROM draft').get()
 if(!get&&['/save','/publish','/restore'].includes(path)){
  if(input.rev!==draft.rev)return send(409,'其他窗口已更新，请先保留修改再刷新')
  if(path==='/restore'){
   const old=Number.isSafeInteger(input.id)&&db.prepare('SELECT data FROM versions WHERE id=?').get(input.id)
   if(!old)return send(404,'版本不存在')
   input.data=JSON.parse(old.data)
  }
  if(!check(input.data))return send(400,'检查账号、标题、内容长度及 HTTPS 链接')
  const data=JSON.stringify(input.data)
  db.exec('BEGIN IMMEDIATE')
  try{
   if(path==='/publish')publish(data)
   db.prepare('UPDATE draft SET rev=rev+1,data=?').run(data)
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  draft.rev++;draft.data=data
 }else if(!get||path!=='/state')return send(404,'未找到')
 send(200,{rev:draft.rev,data:JSON.parse(draft.data),history:db.prepare('SELECT id,stamp FROM versions ORDER BY id DESC LIMIT 30').all()})
}
if(import.meta.main)createServer((q,r)=>handle(q,r).catch(()=>{r.writeHead(500);r.end()})).listen(31883,'127.0.0.1')
