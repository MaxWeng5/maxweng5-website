import {randomBytes,createHash} from 'node:crypto'
const random=n=>randomBytes(n).toString('hex'),hash=s=>createHash('sha256').update(s).digest('hex')
export function players(db){
 db.exec(`
 CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY,name TEXT,icon TEXT,secret TEXT UNIQUE,blocked INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS profiles(uid TEXT PRIMARY KEY,bio TEXT DEFAULT '',joined INTEGER);
 CREATE TRIGGER IF NOT EXISTS player_join AFTER INSERT ON players BEGIN
 INSERT OR IGNORE INTO profiles(uid,joined) VALUES(NEW.id,unixepoch()*1000);
 END;
 CREATE TABLE IF NOT EXISTS emails(address TEXT PRIMARY KEY,uid TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS games(uid TEXT,mode TEXT,score INTEGER,stamp INTEGER);
 CREATE INDEX IF NOT EXISTS gamesByUser ON games(uid,stamp);
 CREATE TABLE IF NOT EXISTS friends(src TEXT,dst TEXT,room TEXT,PRIMARY KEY(src,dst));
 CREATE TABLE IF NOT EXISTS config(k INTEGER PRIMARY KEY,data TEXT);
 INSERT OR IGNORE INTO config VALUES(1,'{"notice":"","pause":[]}');`)
 const get=(s,...a)=>db.prepare(s).get(...a),all=(s,...a)=>db.prepare(s).all(...a),run=(s,...a)=>db.prepare(s).run(...a)
 const cfg=()=>JSON.parse(get('select data from config').data)
 const room=id=>JSON.parse(get('select data from rooms where id=?',id)?.data||'null')
 const active=r=>r&&r.ps.length&&Date.now()-r.time<86400000
 const user=c=>get('select id,name,icon,blocked from players join sessions on players.id=sessions.uid where token=? and expires>?',hash(c),Date.now())
 const profile=b=>{
  if(typeof b.name!=='string'||!b.name.trim()||b.name.trim().length>8||!['⚽','🚲','🐼','🦊','🐳','🎧'].includes(b.icon))throw '昵称需 1–8 个字，头像请选择列表中的图案'
  return [b.name.trim(),b.icon]
 }
 async function emailAccount(b,c,set,mailer,ip){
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
    if(m){
     run('update players set secret=NULL where id=?',uid)
     run('delete from sessions where uid=? and token<>?',uid,hash(c))
    }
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
 const seen=new Map()
 const online=id=>Date.now()-(seen.get(id)||0)<75000
 function card(id){
  const p=get('select id,name,icon,coalesce(bio,?) bio,joined from players left join profiles on uid=id where id=? and blocked=0','',id)
  if(!p)throw '资料不可用'
  const {n,wins,modes}=get('select count(*) n,count(case when score=1 then 1 end) wins,count(distinct mode) modes from games where uid=?',id)
  const xp=n*10+wins*5
  return {...p,n,wins,xp,level:1+Math.floor(xp/100),badges:[n&&'初次上桌',wins&&'首胜',modes>=3&&'三项全能',n>=100&&'百局常客'].filter(Boolean)}
 }
 function account(b,c,set){
  let me=user(c),key
  if(b.a==='logout'){if(me)seen.delete(me.id);run('delete from sessions where token=?',hash(c));set('');return {}}
  if(['register','login'].includes(b.a)){
   if(me)throw '请先退出'
   if(b.a==='register'){
    key=random(24)
    run('insert into players(id,name,icon,secret) values(?,?,?,?)',random(5),...profile(b),hash(key))
   }
   const p=get('select id from players where secret=? and blocked=0 and not exists(select 1 from emails where uid=players.id)',hash(key||String(b.key)))
   if(!p)throw '登录码无效或账号已停用'
   c=random(32);run('delete from sessions where expires<=?',Date.now())
   run('insert into sessions values(?,?,?)',hash(c),p.id,Date.now()+30*86400000);set(c);me=user(c)
  }
  if(!me)return {cfg:cfg()}
  if(me.blocked)throw '账号已停用，请退出'
  seen.set(me.id,Date.now())
  if(b.a==='pulse'){
   for(const id of seen.keys())if(!online(id))seen.delete(id)
   return {ok:true}
  }
  if(b.a==='card'){
   if(typeof b.id!=='string'||!/^[a-f0-9]{10}$/.test(b.id))throw '无效编号'
   return {card:card(b.id),mine:b.id===me.id}
  }
  if(b.a==='edit'&&b.bio!==undefined){
   profile(b)
   if(typeof b.bio!=='string'||b.bio.length>80)throw '签名最多 80 字'
   run('insert into profiles(uid,bio) values(?,?) on conflict(uid) do update set bio=excluded.bio',me.id,b.bio.trim())
  }
  if(b.a==='edit'){run('update players set name=?,icon=? where id=?',...profile(b),me.id);me=user(c)}
  if(['add','remove','invite'].includes(b.a)){
   if(me.id===b.id||!get('select id from players where id=? and blocked=0',b.id))throw '好友编号无效'
   if(b.a==='add')run('insert or ignore into friends values(?,?,NULL)',me.id,b.id)
   if(b.a==='remove')run('delete from friends where (src=? and dst=?) or (src=? and dst=?)',me.id,b.id,b.id,me.id)
   if(b.a==='invite'){
    let r=room(b.room)
    if(!active(r)||r.live||!r.ps.some(p=>p.key==='u:'+me.id))throw '请先进入等待中的房间'
    if(!run('update friends set room=? where src=? and dst=? and exists(select 1 from friends where src=? and dst=?)',b.room,me.id,b.id,b.id,me.id).changes)throw '需双方确认好友'
   }
  }
  const friends=all('select id,name,icon from players where blocked=0 and id in (select dst from friends where src=? union select src from friends where dst=?)',me.id,me.id)
  for(const p of friends){
   const sent=get('select room from friends where src=? and dst=?',me.id,p.id),recv=get('select room from friends where src=? and dst=?',p.id,me.id)
   p.state=sent&&recv?'好友':sent?'已申请':'待接受'
   if(sent&&recv)p.online=online(p.id)
   if(sent&&recv?.room){const r=room(recv.room);if(active(r)&&!r.live&&r.ps.some(x=>x.key==='u:'+p.id)){p.room=recv.room;p.mode=r.mode}}
  }
  return {bound:!!get("select 1 from emails where uid=?",me.id),cfg:cfg(),me,key,card:card(me.id),friends,stats:get('select count(*) n,count(case when score=1 then 1 end) wins from games where uid=?',me.id),recent:all('select mode,score,stamp from games where uid=? order by stamp desc limit 10',me.id)}
 }
 function admin(b){
  if(b.a==='config'){
   if(typeof b.notice!=='string'||b.notice.length>120||!Array.isArray(b.pause)||!b.pause.every(m=>['g','d','s','f','w','t'].includes(m)))throw '配置无效'
   run('update config set data=?',JSON.stringify({notice:b.notice,pause:b.pause}))
  }
  if(b.a==='close'){
   const r=room(b.id)
   if(!r||r.rev!==b.rev||r.time!==b.time)throw '牌桌状态已变化，请刷新'
   run('delete from rooms where id=?',b.id)
  }
  if(b.a==='block'&&typeof b.blocked==='boolean')run('update players set blocked=? where id=?',+b.blocked,b.id)
  const rooms=all('select id,data from rooms').flatMap(({id,data})=>{
   const r=JSON.parse(data)
   return active(r)?[{id,mode:r.mode,live:!!r.live,n:r.ps.length,rev:r.rev,time:r.time}]:[]
  })
  const query=String(b.search||'').trim().slice(0,254).toLowerCase()
  const filter=({bound:'e.uid is not null',legacy:'e.uid is null',blocked:'p.blocked=1'})[b.filter]||'1'
  const where=` from players p left join emails e on e.uid=p.id where (${filter}) and (instr(lower(p.id),?) or instr(lower(p.name),?) or instr(lower(coalesce(e.address,'')),?))`
  const params=[query,query,query]
  const count=get('select count(*) n'+where,...params).n
  const page=Math.min(Math.max(0,Math.ceil(count/20)-1),Number.isSafeInteger(b.page)?Math.max(0,b.page):0)
  const people=all(`select p.id,p.name,p.icon,p.blocked,e.address,
   (select count(*) from games g where g.uid=p.id) played,
   (select count(*) from games g where g.uid=p.id and score=1) wins,
   (select max(stamp) from games g where g.uid=p.id) lastGame`+where+' order by p.rowid desc limit 20 offset ?',...params,page*20)
  return {cfg:cfg(),rooms,total:get('select count(*) n from players').n,bound:get('select count(*) n from emails').n,people,count,page}

 }
 function identify(b,c){
  const p=user(c)
  if(p?.blocked&&b.a!=='leave')throw '账号已停用'
  if(p){b.key='u:'+p.id;b.name=p.icon+p.name}
  else if(typeof b.key!=='string'||!/^([a-f0-9-]{36})$/.test(b.key))throw '身份无效'
  if(['create','start','join'].includes(b.a)){
   const r=b.a==='create'?null:room(b.id)
   if(cfg().pause.includes(r?.mode||(['d','s','f','w','t'].includes(b.mode)?b.mode:'g'))&&!(b.a==='join'&&r?.ps.some(x=>x.key===b.key)))throw '该玩法维护中'
  }
 }
 function write(q,args){
  db.exec('begin immediate')
  try{
   const meta=run(q,...args)
   if(meta.changes&&args.length===3){
    const next=JSON.parse(args[0]),old=JSON.parse(args[2])
    if(old.live&&!next.live&&next.win!=null)for(const [i,p] of next.ps.entries())if(p.key.startsWith('u:'))
     run('insert into games values(?,?,?,?)',p.key.slice(2),next.mode,next.result==='平扣 · 平局'?0:p.wins>old.ps[i].wins?1:-1,next.time)
   }
   db.exec('commit');return {meta}
  }catch(e){db.exec('rollback');throw e}
 }
 return {member:user,emailAccount,account,admin,identify,write}
}
