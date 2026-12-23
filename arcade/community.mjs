export function community(d,hub){
 d.exec(`
 CREATE TABLE IF NOT EXISTS wall(id INTEGER PRIMARY KEY AUTOINCREMENT,uid TEXT NOT NULL,body TEXT NOT NULL,stamp INTEGER NOT NULL,parent INTEGER,category TEXT NOT NULL,hidden INTEGER DEFAULT 0);
 CREATE INDEX IF NOT EXISTS wall_threads ON wall(parent,id);
 CREATE INDEX IF NOT EXISTS wall_author ON wall(uid,stamp);
 CREATE TABLE IF NOT EXISTS hearts(post INTEGER,uid TEXT,PRIMARY KEY(post,uid));
 CREATE TRIGGER IF NOT EXISTS cleanup_post AFTER DELETE ON wall BEGIN
 DELETE FROM hearts WHERE post=OLD.id;
 DELETE FROM wall WHERE parent=OLD.id;
 END;`)
 const get=(q,...p)=>d.prepare(q).get(...p),run=(q,...p)=>d.prepare(q).run(...p),all=(q,...p)=>d.prepare(q).all(...p)
 d.exec("CREATE INDEX IF NOT EXISTS wall_chat ON wall(category,id)")
 const cats=['日常','约局','创作','建议']
 const columns='w.id,w.body,w.stamp,w.category,p.name,p.icon'
 const from=' from wall w join players p on p.id=w.uid '
 const visible='w.hidden=0 and p.blocked=0'
 function moderate(b){
  if(b.a==='moderate'){
   if(!Number.isSafeInteger(b.id)||typeof b.hidden!=='boolean')throw '无效操作'
   run('update wall set hidden=? where id=?',+b.hidden,b.id)
  }
  const before=Number.isSafeInteger(b.before)?b.before:Number.MAX_SAFE_INTEGER
  return {rows:all('select '+columns+',w.hidden,w.parent,p.id as author'+from+'where w.id<? order by w.id desc limit 31',before)}
 }
 function handle(b,c){
  const me=hub.member(c)
  if(!me||me.blocked)throw '请先登录有效账号'
  const uid=me.id
  const id=Number.isSafeInteger(b.id)?b.id:0
  if(b.a==='messages'||b.a==='say'||b.a==='recall'){
   const now=Date.now()
   const bound=!!get('select 1 from emails where uid=?',uid)
   if(b.a==='say'){
    if(!bound)throw '请先在账号中绑定邮箱'
    const body=typeof b.text==='string'?b.text.trim():''
    if(!body||body.length>400)throw '请输入 1–400 个字符'
    if(get("select 1 from wall where uid=? and category='群聊' and stamp>?",uid,now-900))throw '发送太快，请稍等一秒'
    run("insert into wall(uid,body,stamp,category) values(?,?,?,'群聊')",uid,body,now)
   }
   if(b.a==='recall'&&!run("delete from wall where uid=? and id=? and category='群聊' and stamp>=?",uid,id,now-120000).changes)throw '只能撤回自己两分钟内的消息'
   const limit=[50,100,150,200].includes(b.limit)?b.limit:50
   const items=all(`select ${columns},w.uid,w.uid=? as mine ${from}where w.category='群聊' and ${visible} order by w.id desc limit ?`,uid,limit+1)
   const more=items.length>limit
   if(more)items.pop()
   return {bound,more,rows:items.reverse(),now,me:uid}
  }
  const thread=()=>{if(!get('select w.id'+from+'where w.id=? and w.parent is null and w.category<>? and '+visible,id,'群聊'))throw '动态不可用'}
  const before=Number.isSafeInteger(b.before)?b.before:Number.MAX_SAFE_INTEGER
  if(b.a==='feed'){
   const cat=cats.includes(b.category)?b.category:''
   return {rows:all(`select ${columns},w.uid,w.uid=? as mine,
    (select count(*) from hearts where post=w.id) likes,
    exists(select 1 from hearts where post=w.id and uid=?) liked,
    (select count(*) from wall a join players u on a.uid=u.id where a.parent=w.id and a.hidden=0 and u.blocked=0) replies
    ${from}where w.parent is null and w.category!='群聊' and ${visible} and w.id<? and (?='' or category=?) order by w.id desc limit 13`,uid,uid,before,cat,cat)}
  }
  if(b.a==='comments'){
   thread()
   return {rows:all('select '+columns+',w.uid,w.uid=? as mine'+from+'where w.parent=? and '+visible+' and w.id<? order by w.id desc limit 31',uid,id,before)}
  }
  if(b.a==='like'){
   thread()
   if(typeof b.liked!=='boolean')throw '操作无效'
   run(b.liked?'insert or ignore into hearts values(?,?)':'delete from hearts where post=? and uid=?',id,uid)
   return get('select count(*) likes from hearts where post=?',id)
  }
  if(b.a==='delete'){
   if(!run("delete from wall where id=? and uid=? and category!='群聊'",id,uid).changes)throw '只能删除自己的内容'
   return {ok:true}
  }
  if(b.a==='post'||b.a==='reply'){
   if(!get('select 1 from emails where uid=?',uid))throw '请先在账号中绑定邮箱'
   const reply=b.a==='reply'
   if(reply)thread()
   else if(!cats.includes(b.category))throw '请选择分类'
   const text=typeof b.text==='string'?b.text.trim():''
   if(!text||text.length>(reply?200:600))throw '内容为空或过长'
   const now=Date.now()
   if(get('select 1 from wall where uid=? and stamp>?',uid,now-3000))throw '请稍等 3 秒再发送'
   return {id:run('insert into wall(uid,body,stamp,parent,category) values(?,?,?,?,?)',uid,text,now,reply?id:null,reply?'评论':b.category).lastInsertRowid}
  }
  throw '未知操作'
 }
 return {handle,moderate}
}
