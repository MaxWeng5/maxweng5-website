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
db.exec('CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,stamp INTEGER,action TEXT,target TEXT)')
function logAction(action,target=''){
 db.prepare('insert into audit(stamp,action,target) values(?,?,?)').run(Date.now(),action,String(target).slice(0,48))
 db.exec('delete from audit where id <= (select max(id)-2000 from audit)')
}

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
db.exec(`
 CREATE TABLE IF NOT EXISTS letters(id INTEGER PRIMARY KEY AUTOINCREMENT,question TEXT NOT NULL,answer TEXT DEFAULT '',visible INTEGER DEFAULT 0,stamp INTEGER,revision INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS essays(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT,body TEXT,category TEXT,pinned INTEGER,public TEXT,stamp INTEGER,revision INTEGER DEFAULT 0);
 CREATE INDEX IF NOT EXISTS visible_letters on letters(visible,stamp);
`)
const throttle=new Map()
setInterval(()=>throttle.clear(),600000).unref()
const one=(q,...p)=>db.prepare(q).get(...p),many=(q,...p)=>db.prepare(q).all(...p)
function desk(b,send){
 if(b.type==="life")return lifeAdmin(b,send)
 const {type,id,revision,action}=b
 if(!['letters','essays'].includes(type))return send(400,'未知栏目')
 const letter=type==='letters'
 if(action==='list'){
  const offset=Number.isSafeInteger(b.offset)&&b.offset>0?b.offset:0
  return send(200,{rows:many('select '+(letter?'*':'id,title,category,pinned,stamp,revision,public is not null as visible')+' from '+type+' order by id desc limit 21 offset ?',offset)})
 }
 const row=Number.isSafeInteger(id)&&one('select * from '+type+' where id=?',id)
 if(id!==0&&!row)return send(404,'内容不存在')
 if(action==='get'&&row)return send(200,row)
 if(row&&revision!==row.revision)return send(409,'内容已被修改，请重新打开')
 if(action==='delete'&&row){
  db.prepare('delete from '+type+' where id=?').run(id)
 }else if(action==='hide'&&row){
  db.prepare('update '+type+' set '+(letter?'visible=0':'public=NULL')+',revision=revision+1 where id=?').run(id)
 }else if(['save','publish'].includes(action)){
  const live=action==='publish'
  if(letter){
   if(!row||!valid(b.answer,5000)||live&&!b.answer.trim())return send(400,'发布前请填写回复，最多 5000 字')
   if(!live&&row.visible)return send(400,'请先撤下公开回答再保存草稿')
   db.prepare('update letters set answer=?,visible=?,stamp=?,revision=revision+1 where id=?').run(b.answer.trim(),+live,Date.now(),id)
  }else{
   if(!valid(b.title,100)||!b.title.trim()||!valid(b.body,40000)||live&&!b.body.trim()||!valid(b.category,24)||typeof b.pinned!=='boolean')return send(400,'请填写标题和正文，正文最多 40000 字')
   const entry={title:b.title.trim(),body:b.body,category:b.category.trim()||'随笔',pinned:b.pinned}
   const args=[entry.title,entry.body,entry.category,+entry.pinned,live?JSON.stringify(entry):row?.public??null,live?Date.now():row?.stamp??null]
   if(id===0)b.id=db.prepare('insert into essays(title,body,category,pinned,public,stamp) values(?,?,?,?,?,?)').run(...args).lastInsertRowid
   else db.prepare('update essays set title=?,body=?,category=?,pinned=?,public=?,stamp=?,revision=revision+1 where id=?').run(...args,id)
  }
 }else return send(400,'无效操作')
 logAction((letter?'提问箱':'个人专栏')+' · '+({save:'存稿',publish:'公开',hide:'撤下',delete:'删除'})[action],b.id)
 return send(200,{id:b.id})
}
db.exec("create table if not exists life(id integer primary key autoincrement,kind text,body text,reply text default '',visible integer,stamp integer,revision integer default 0)")
function lifeAdmin(b,send){
 const {kind,id,action,revision}=b
 if(!['moment','quote','now','guest'].includes(kind))return send(400,'栏目错误')
 if(action==='list')return send(200,{rows:many('select * from life where kind=? order by id desc limit 21 offset ?',kind,Number.isSafeInteger(b.offset)?b.offset:0)})
 const old=Number.isSafeInteger(id)&&one('select * from life where id=? and kind=?',id,kind)
 if(id!==0&&(!old||old.revision!==revision))return send(409,'记录已变化，请刷新')
 if(action==='delete'&&old)db.prepare('delete from life where id=?').run(id)
 else if(action==='hide'&&old)db.prepare('update life set visible=0,revision=revision+1 where id=?').run(id)
 else if(action==='publish'||action==='save'){
  const guest=kind==='guest',body=guest?old?.body:b.body,reply=guest?b.reply:'',live=+(action==='publish')
  if(!valid(body,kind==='moment'?3000:500)||!body.trim()||!valid(reply,1000))return send(400,'请检查内容和字数')
  if(old)db.prepare('update life set body=?,reply=?,visible=?,revision=revision+1,stamp=? where id=?').run(body.trim(),reply,live,kind==='now'?Date.now():old.stamp,id)
  else b.id=db.prepare('insert into life(kind,body,visible,stamp) values(?,?,?,?)').run(kind,body.trim(),live,Date.now()).lastInsertRowid
  if(kind==='now'&&live)db.prepare("update life set visible=0,revision=revision+1 where kind='now' and visible=1 and id<>?").run(b.id)
 }else return send(400,'操作无效')
 logAction(({guest:'访客留言',moment:'个人动态',quote:'个人语录',now:'近期状态'})[kind]+' · '+action,b.id)
 return send(200,{id:b.id})
}

const sessions=new Map(),host='admin.maxweng5.com',origin='https://'+host
let hits=0
setInterval(()=>{hits=0;for(const [k,v] of sessions)if(v<Date.now())sessions.delete(k)},60000).unref()
export async function handle(req,res){
 const h=req.headers,path=req.url
 res.setHeader('Cache-Control','private,no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors "+(path==='/preview'?"'self'":"'none'")+"; base-uri 'none'; form-action 'self'")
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
 if(path==='/guest'||path==='/ask'||path.startsWith('/journal')){
  const allowed=['https://maxweng5.com','https://play.maxweng5.com']
  if(allowed.includes(h.origin)){res.setHeader('Access-Control-Allow-Origin',h.origin);res.setHeader('Vary','Origin')}
  if(get&&path==='/journal'){
   const entries=many("select id,stamp,json_extract(public,'$.title') title,json_extract(public,'$.category') category,json_extract(public,'$.pinned') pinned from essays where public is not null order by pinned desc,stamp desc,id desc")
   const life={}
   for(const k of ['moment','quote','guest','now'])life[k]=many('select body,reply,stamp from life where visible=1 and kind=? order by id desc limit ?',k,k==='quote'?200:50)
   return send(200,{entries,life,answers:many('select question,answer from letters where visible=1 order by stamp desc limit 50')})
  }
  if(get&&/^\/journal\/[0-9]{1,15}$/.test(path)){
   const row=one('select public,stamp from essays where id=? and public is not null',Number(path.slice(9)))
   return row?send(200,{...JSON.parse(row.public),stamp:row.stamp}):send(404,'文章已撤下')
  }
  if(!['/ask','/guest'].includes(path)||req.method!=='POST'||!allowed.includes(h.origin)||h['content-type']?.split(';')[0]!=='text/plain')return send(403,'请求无效')
  let size=0,parts=[]
  for await(const part of req){if((size+=part.length)>2400)return send(413,'问题太长');parts.push(part)}
  const text=Buffer.concat(parts).toString().trim()
  if(!text||text.length>500)return send(400,'请填写 1–500 字的问题')
  const ip=h['cf-connecting-ip']||req.socket.remoteAddress
  if((throttle.get(ip)||0)>=5||throttle.size>10000)return send(429,'提问频繁，请稍后再试')
  throttle.set(ip,(throttle.get(ip)||0)+1)
  if(path==='/guest'){
   if(!one("select 1 from life where kind='guest' and body=? and stamp>?",text,Date.now()-600000))
    db.prepare("insert into life(kind,body,visible,stamp) values('guest',?,0,?)").run(text,Date.now())
   return send(200,{ok:true})
  }
  if(!one('select 1 from letters where question=? and stamp>?',text,Date.now()-600000))
   db.prepare('insert into letters(question,stamp) values(?,?)').run(text,Date.now())
  return send(200,{ok:true})
 }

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
  logAction('登录');const token=rand();sessions.set(token,Date.now()+28800000)
  res.setHeader('Set-Cookie','__Host-studio='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800')
  return send(200,true)
 }
 if(!(sessions.get(sid)>Date.now()))return send(401,'请登录')
 if(!get&&path==='/logout'){logAction("退出");sessions.delete(sid);return send(200,true)}
 if(!get&&path==='/desk')return desk(input,send)
 if(!get&&path==='/audit')return send(200,{rows:db.prepare('select * from audit order by id desc limit 100').all()})
 if(!get&&path==='/arcade'){
  const response=await fetch('http://127.0.0.1:31884/',{method:'POST',headers:{Authorization:'Bearer '+readFileSync(process.env.CREDENTIALS_DIRECTORY+'/bridge','utf8')},body:JSON.stringify(input),signal:AbortSignal.timeout(4000)})
  const value=await response.json()
  const names={deletePlayer:'删除玩家账号',settings:'公告与板块设置',badge:'身份 '+(input.title||'普通用户')+(input.muted?' · 禁言':' · 允许发言'),clearPhotos:'清除个人图片',block:input.blocked?'封禁':'恢复账号',close:'关闭房间',config:'游戏维护与公告',moderate:input.hidden?'隐藏内容':'恢复内容',inspect:'查看个人空间'}
  if(!value.error&&Object.hasOwn(names,input.a))logAction(names[input.a],input.id||'')
  return send(value.error?400:200,value.error||value)
 }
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
   logAction(({'/save':'保存草稿','/publish':'发布主页','/restore':'恢复草稿'})[path],input.id||draft.rev+1)
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  draft.rev++;draft.data=data
 }else if(!get||path!=='/state')return send(404,'未找到')
 send(200,{rev:draft.rev,data:JSON.parse(draft.data),history:db.prepare('SELECT id,stamp FROM versions ORDER BY id DESC LIMIT 30').all()})
}
if(import.meta.main)createServer((q,r)=>handle(q,r).catch(()=>{r.writeHead(500);r.end()})).listen(31883,'127.0.0.1')
