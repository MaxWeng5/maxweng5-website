export function network(d,hub,wall,revoke=()=>{}){
 d.exec(`
 CREATE TABLE IF NOT EXISTS badges(uid TEXT PRIMARY KEY,title TEXT DEFAULT '',muted INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS photos(k TEXT PRIMARY KEY, jpg TEXT);
 CREATE TRIGGER IF NOT EXISTS remove_photo AFTER DELETE ON wall BEGIN DELETE FROM photos WHERE k='post'||OLD.id; END;
 CREATE TABLE IF NOT EXISTS dm(id INTEGER PRIMARY KEY AUTOINCREMENT,src TEXT,dst TEXT,msg TEXT,stamp INTEGER,seen INTEGER DEFAULT 0);
 CREATE INDEX IF NOT EXISTS dm_pair ON dm(src,dst,id);
 CREATE INDEX IF NOT EXISTS dm_unread ON dm(dst,seen);
 CREATE TABLE IF NOT EXISTS alerts(id INTEGER PRIMARY KEY AUTOINCREMENT,dst TEXT,src TEXT,kind TEXT,ref INTEGER,stamp INTEGER,seen INTEGER DEFAULT 0);
 CREATE INDEX IF NOT EXISTS alerts_dst ON alerts(dst,id);
 CREATE TRIGGER IF NOT EXISTS request_alert AFTER INSERT ON friends BEGIN
 INSERT INTO alerts(dst,src,kind,stamp) VALUES(NEW.dst,NEW.src,CASE WHEN EXISTS(SELECT 1 FROM friends WHERE src=NEW.dst AND dst=NEW.src) THEN '接受了好友申请' ELSE '申请加你为好友' END,unixepoch()*1000);
 END;
 CREATE TRIGGER IF NOT EXISTS like_alert AFTER INSERT ON hearts BEGIN
 INSERT INTO alerts(dst,src,kind,ref,stamp) SELECT uid,NEW.uid,'赞了你的动态',NEW.post,unixepoch()*1000 FROM wall WHERE id=NEW.post AND uid<>NEW.uid AND NOT EXISTS(SELECT 1 FROM alerts WHERE src=NEW.uid AND ref=NEW.post AND kind='赞了你的动态');
 END;
 CREATE TRIGGER IF NOT EXISTS comment_alert AFTER INSERT ON wall WHEN NEW.parent IS NOT NULL BEGIN
 INSERT INTO alerts(dst,src,kind,ref,stamp) SELECT uid,NEW.uid,'评论了你的动态',NEW.parent,NEW.stamp FROM wall WHERE id=NEW.parent AND uid<>NEW.uid;
 END;
 CREATE TABLE IF NOT EXISTS dashboard(id INTEGER PRIMARY KEY,flags TEXT,notice TEXT,revision INTEGER);
 INSERT OR IGNORE INTO dashboard VALUES(1,'[]','',0);
 CREATE TABLE IF NOT EXISTS visits(day TEXT PRIMARY KEY,pv INTEGER);
 CREATE TABLE IF NOT EXISTS dau(day TEXT,uid TEXT,PRIMARY KEY(day,uid));
 CREATE TABLE IF NOT EXISTS notified(uid TEXT PRIMARY KEY,revision INTEGER);
 `)
 const get=(q,...p)=>d.prepare(q).get(...p),all=(q,...p)=>d.prepare(q).all(...p),run=(q,...p)=>d.prepare(q).run(...p)
 const sections=['games','group','feed','dm','space','bio','works','links']
 const settings=()=>{const x=get('select * from dashboard');return {...x,flags:JSON.parse(x.flags)}}
 const day=()=>new Date(Date.now()+28800000).toISOString().slice(0,10)
 function visit(user,pv=false){
  if(pv)run('insert into visits values(?,1) on conflict(day) do update set pv=pv+1',day())
  if(user&&!user.blocked)run('insert or ignore into dau values(?,?)',day(),user.id)
 }
 const badge=id=>get('select title,muted from badges where uid=?',id)||{title:'',muted:0}
 function speak(id){if(badge(id).muted)throw '账号已被禁言'}
 function check(a,u,b){
  const f=settings().flags
  if(f.includes('games')&&['create','start','join'].includes(a))throw '游戏大厅维护中'
  if(u&&['chatSend','say','post','reply','send','edit','photo','invite','add'].includes(a))speak(u.id)
  if(['say','messages','recall'].includes(a)&&f.includes('group'))throw '群聊维护中'
  if(['feed','post','comments','like','reply'].includes(a)&&f.includes('feed'))throw '动态维护中'
  if(['send','thread','unsend'].includes(a)&&f.includes('dm'))throw '私信维护中'
  if(['photo','card'].includes(a)&&f.includes('space'))throw '空间维护中'
 }
 function image(v){
  if(typeof v!=='string'||v.length>210000||!/^[A-Za-z0-9+/]+={0,2}$/.test(v))throw '请压缩图片'
  const x=Buffer.from(v,'base64')
  if(x.length<30||x[0]!==255||x[1]!==216||x.at(-2)!==255||x.at(-1)!==217)throw '仅支持 JPEG'
  let found=false
  for(let i=2;i+9<x.length;){
   if(x[i]!==255)break
   const tag=x[i+1],n=x.readUInt16BE(i+2)
   if(n<2||i+n+2>x.length)break
   if(tag===192||tag===194){
    if(found||!x.readUInt16BE(i+5)||!x.readUInt16BE(i+7)||Math.max(x.readUInt16BE(i+5),x.readUInt16BE(i+7))>1280)throw '图片尺寸不符'
    found=true
   }else if(tag===218&&found)return v
   i+=n+2
  }
  throw '图片格式不符'
 }
 const pic=k=>get('select jpg from photos where k=?',k)?.jpg
 const put=(k,v)=>run('insert or replace into photos values(?,?)',k,v)
 function decorate(p){
  p.title=badge(p.id).title
  if(!settings().flags.includes('space')){p.avatar=pic('avatar'+p.id);p.cover=pic('cover'+p.id)}
  return p
 }
 function admin(b){
  if(b.a==='settings'){
   if(!Array.isArray(b.flags)||b.flags.length>sections.length||!b.flags.every(k=>sections.includes(k))||typeof b.notice!=='string'||b.notice.length>160)throw '配置错误'
   run('update dashboard set flags=?,revision=revision+(notice<>?),notice=?',JSON.stringify(b.flags),b.notice,b.notice)
  }
  if(['badge','clearPhotos','inspect'].includes(b.a)){
   if(typeof b.id!=='string'||!get('select 1 from players where id=?',b.id))throw '账号不存在'
   if(b.a==='badge'){
    if(!['','站长','管理员','元老用户'].includes(b.title)||typeof b.muted!=='boolean')throw '参数错误'
    run('insert or replace into badges values(?,?,?)',b.id,b.title,+b.muted)
   }
   if(b.a==='clearPhotos')run('delete from photos where k in (?,?)','avatar'+b.id,'cover'+b.id)
   if(b.a==='inspect')return {avatar:pic('avatar'+b.id),cover:pic('cover'+b.id),bio:get('select bio from profiles where uid=?',b.id)?.bio}
  }
  if(['dashboard','settings'].includes(b.a))return {...settings(),days:all('select day,coalesce(pv,0) pv,(select count(*) from dau where dau.day=t.day) active from (select day from visits union select day from dau) t left join visits using(day) order by day desc limit 30')}
  if(['wallList','moderate'].includes(b.a)){
   const out=wall.moderate(b)
   for(const r of out.rows)r.photo=pic('post'+r.id)
   return out
  }
  if(b.a==='deletePlayer'){
   const id=b.id
   if(typeof id!=='string'||!/^[a-f0-9]{10}$/.test(id)||b.confirmId!==id)throw '请准确输入好友编号'
   d.exec('BEGIN IMMEDIATE')
   let address
   try{
    const p=get('select name,address from players left join emails on uid=id where id=?',id)
    if(!p||p.name!==b.name)throw '账号不存在或昵称已变更，请刷新'
    address=p.address
    for(const row of all('select id,data from rooms where instr(data,?)>0','u:'+id)){
     const room=JSON.parse(row.data)
     if(!room.ps.some(x=>x.key==='u:'+id))continue
     if(Date.now()-room.time<86400000)throw '请先让玩家退出房间 '+row.id+'，或在游戏管理中关闭该房间'
     run('delete from rooms where id=?',row.id)
    }
    for(const table of ['sessions','emails','profiles','games','badges','dau','notified','hearts','wall'])run('delete from '+table+' where uid=?',id)
    for(const table of ['friends','dm','alerts'])run('delete from '+table+' where src=? or dst=?',id,id)
    run('delete from photos where k in (?,?)','avatar'+id,'cover'+id)
    run('delete from players where id=?',id)
    d.exec('COMMIT')
   }catch(e){d.exec('ROLLBACK');throw e}
   revoke(address,id)
  }
  const out=hub.admin(b)
  if(b.a==='deletePlayer')out.deleted=b.id
  for(const p of out.people)Object.assign(p,badge(p.id))
  return out
 }
 const mutual=(id,peer)=>typeof peer==='string'&&!!get('select 1 from friends f join friends g on f.src=g.dst and f.dst=g.src join players p on p.id=f.dst where f.src=? and f.dst=? and p.blocked=0',id,peer)
 function handle(b,c){
  const me=hub.member(c),s=settings(),a=b.a
  if(a==='visit'||a==='startInfo'){visit(me,a==='visit');return {...s,name:me&&!me.blocked?me.icon+' '+me.name:null}}
  if(!me||me.blocked)throw '请先登录有效账号'
  const id=me.id,peer=b.peer,now=Date.now()
  check(a,me,b)
  const verified=()=>{if(!get('select 1 from emails where uid=?',id))throw '请先绑定邮箱'}
  if(a==='avatars'){
   if(!Array.isArray(b.ids)||b.ids.length>20||s.flags.includes('space'))return {}
   const out={}
   for(const key of b.ids)if(typeof key==='string'&&/^[a-f0-9]{10}$/.test(key)&&get('select 1 from players where id=? and blocked=0',key))out[key]=pic('avatar'+key)||''
   return out
  }
  if(a==='photo'){
   verified()
   if(!['avatar','cover'].includes(b.kind))throw '图片类型错误'
   if(b.jpg==='')run('delete from photos where k=?',b.kind+id)
   else put(b.kind+id,image(b.jpg))
   return {ok:true}
  }
  if(['inbox','read','count'].includes(a)){
   if(a==='read'){
    if(!Number.isSafeInteger(b.until))throw '参数错误'
    run('update alerts set seen=1 where dst=? and id<=?',id,b.until)
    if(b.revision===s.revision)run('insert or replace into notified values(?,?)',id,s.revision)
   }
   const unread=s.flags.includes('dm')?[]:all('select src,count(*) n from dm join players on players.id=dm.src where dst=? and seen=0 and blocked=0 and exists(select 1 from friends f where f.src=dm.dst and f.dst=dm.src) and exists(select 1 from friends f where f.src=dm.src and f.dst=dm.dst) group by src',id)
   const count=unread.reduce((n,r)=>n+r.n,0)+get('select count(*) n from alerts where dst=? and seen=0',id).n+Number(!!s.notice&&get('select revision from notified where uid=?',id)?.revision!==s.revision)
   if(a==='count')return {count,...s}
   return {...s,count,unread,rows:all('select a.*,case when p.blocked=0 then p.name else ? end name from alerts a left join players p on a.src=p.id where dst=? order by a.id desc limit 100','用户',id)}
  }
  if(['thread','send','unsend'].includes(a)){
   if(!mutual(id,peer))throw '仅限互为好友的玩家'
   if(a==='send'){
    verified()
    const text=typeof b.text==='string'?b.text.trim():''
    if(!text||text.length>500)throw '请输入 1–500 字'
    if(get('select 1 from dm where src=? and stamp>?',id,now-800))throw '发送太快'
    run('insert into dm(src,dst,msg,stamp) values(?,?,?,?)',id,peer,text,now)
   }
   if(a==='unsend'&&!run('update dm set msg=NULL,seen=1 where id=? and src=? and dst=? and stamp>=? and msg is not null',b.id,id,peer,now-120000).changes)throw '只能撤回自己两分钟内的消息'
   const rows=all('select id,src,msg,stamp from dm where ((src=? and dst=?) or (dst=? and src=?)) and id<? order by id desc limit 60',id,peer,id,peer,Number.isSafeInteger(b.before)?b.before:Number.MAX_SAFE_INTEGER)
   if(!b.before&&b.read===true&&rows.length)run('update dm set seen=1 where src=? and dst=? and id>=?',peer,id,rows.at(-1).id)
   if(b.before&&b.read===true&&rows.length)run('update dm set seen=1 where src=? and dst=? and id>=? and id<?',peer,id,rows.at(-1).id,b.before)
   return {rows:rows.reverse(),me:id,now}
  }
  if(a==='post'&&b.jpg){
   const jpg=image(b.jpg)
   if(get("select count(*) n from wall where uid=? and stamp>? and category!='群聊'",id,now-86400000).n>=30)throw '今日图片额度用完'
   if(get('select count(*) n from photos').n>=15000)throw '图库已满'
   const out=wall.handle(b,c);put('post'+out.id,jpg);return out
  }
  const out=wall.handle(b,c)
  for(const r of out.rows||[]){
   r.title=badge(r.uid).title
   if(a==='feed')r.photo=pic('post'+r.id)
  }
  return out
 }
 return {admin,handle,check,settings,visit,decorate}
}
