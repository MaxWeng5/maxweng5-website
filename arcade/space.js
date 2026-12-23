;(()=>{
 const $=s=>document.querySelector(s),root=$('#stream'),status=$('#space output')
 let seq=0,timer
 function error(e){status.textContent=e.message;status.scrollIntoView({block:'nearest'})}
 function el(p,t,text='',cls=''){const n=document.createElement(t);n.textContent=text;n.className=cls;p.append(n);return n}
 function btn(p,t,fn,cls){
  const b=el(p,'button',t,cls)
  b.onclick=async()=>{b.disabled=true;status.textContent='';try{await fn()}catch(e){error(e)}finally{b.disabled=false}}
  return b
 }
 function pic(p,data,cls){if(data)el(p,'img','',cls).src='data:image/jpeg;base64,'+data}
 function link(p,t,hash){el(p,'a',t).href='#'+hash}
 function view(id){$('#members').dispatchEvent(new CustomEvent('viewplayer',{detail:id}))}
 const when=n=>new Date(n).toLocaleString('zh-CN')
 async function api(a,b={},path='/social'){
  const v=await (await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a,...b})})).json()
  if(v.error)throw Error(v.error)
  return v
 }
 const account=(a,b)=>api(a,b,'/account')
 function input(p,placeholder,maxLength){
  const n=el(p,'textarea');Object.assign(n,{placeholder,maxLength,rows:2});return n
 }
 function file(p){
  const n=el(p,'input');n.type='file';n.accept='image/jpeg,image/png,image/webp';return n
 }
 async function jpeg(f,size){
  if(!f)return ''
  if(f.size>12582912||!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error('请选择 12 MB 以内的 JPG、PNG 或 WebP 图片')
  const img=await createImageBitmap(f),c=document.createElement('canvas')
  try{
   for(let w=size;w>=120;w=Math.floor(w*.76)){
    const k=Math.min(1,w/Math.max(img.width,img.height))
    c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k))
    const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height)
    const jpg=c.toDataURL('image/jpeg',.8).split(',')[1]
    if(jpg.length<=210000)return jpg
   }
   throw Error('图片过大')
  }finally{img.close()}
 }
 function author(p,r){btn(p,r.icon+' '+r.name+(r.title?' · '+r.title:''),()=>view(r.uid)).dataset.portrait=r.uid;el(p,'small',when(r.stamp))}
 async function comments(p,id,before){
  const v=await api('comments',{id,before})
  if(!before)p.replaceChildren()
  for(const r of v.rows.slice(0,30)){
   const line=el(p,'div');author(line,r);el(line,'p',r.body)
   if(r.mine)btn(line,'删除评论',async()=>{if(confirm('删除自己的评论？')){await api('delete',{id:r.id});line.remove()}})
  }
  if(v.rows.length>30){const more=btn(p,'更多评论',async()=>{await comments(p,id,v.rows[29].id);more.remove()})}
 }
 async function feed(p,before){
  const v=await api('feed',{before})
  if(!v.rows.length)el(p,'p','还没有动态，分享第一条吧。')
  for(const r of v.rows.slice(0,12)){
   const box=el(p,'article');author(box,r);el(box,'small',' · '+r.category);el(box,'p',r.body);pic(box,r.photo)
   const label=()=> (r.liked?'♥ ':'♡ ')+r.likes
   const like=btn(box,label(),async()=>{const x=await api('like',{id:r.id,liked:!r.liked});r.likes=x.likes;r.liked=!r.liked;like.textContent=label()})
   const reply=btn(box,'评论 '+r.replies,async()=>{
    if(!area.hidden){area.hidden=true;return}
    await comments(list,r.id);area.hidden=false
   })
   if(r.mine)btn(box,'删除',async()=>{if(confirm('删除这条动态及其评论？')){await api('delete',{id:r.id});box.remove()}})
   const area=el(box,'div'),list=el(area,'div'),text=input(area,'写下评论',200);area.hidden=true
   btn(area,'发送评论',async()=>{await api('reply',{id:r.id,text:text.value});text.value='';reply.textContent='评论 '+(++r.replies);await comments(list,r.id)},'primary')
  }
  if(v.rows.length>12){const more=btn(p,'加载更早动态',async()=>{await feed(p,v.rows[11].id);more.remove()})}
 }
 async function draw(){
  clearInterval(timer);const n=++seq
  const [tab,peer]=(location.hash.slice(1)||'feed').split('-')
  const pane=document.createElement('div');root.replaceChildren(pane);status.textContent=''
  const info=await account('state')
  if(n!==seq)return
  for(const a of document.querySelectorAll('#members nav a'))a.classList.toggle('active',a.id===(tab==='inbox'||tab==='dm'?'inbox':'square'))
  if(!info.me){btn(pane,'登录后使用好友空间',()=>$('#members button').click(),'primary');return}
  const v=await api('inbox')
  if(n!==seq)return
  $('#inbox').textContent='消息'+(v.count?' '+v.count:'')
  for(const a of document.querySelectorAll('#space nav a')){
   a.className=a.hash==='#'+tab?'on':''
   a.hidden=v.flags.includes(a.hash==='#me'?'space':a.hash.slice(1))
  }
  if(v.flags.includes(tab==='me'?'space':tab)){link(pane,'此板块维护中，返回消息中心','inbox');return}
  if(tab==='me'){
   const box=el(pane,'article'),p=info.card
   pic(box,p.cover);pic(box,p.avatar,'portrait')
   el(box,'h2',p.name+' · Lv.'+p.level);el(box,'p',p.bio||'还没有签名')
   el(box,'p',[p.title,...p.badges].filter(Boolean).join('　✦　'))
   btn(box,'编辑昵称与签名',()=>$('#members button').click())
   for(const [kind,title] of [['avatar','头像'],['cover','背景图']]){
    const panel=el(pane,'article');el(panel,'b',title);const f=file(panel)
    btn(panel,'保存'+title,async()=>{if(!f.files.length)throw Error('请先选择图片');await api('photo',{kind,jpg:await jpeg(f.files[0],kind==='avatar'?256:1080)});await draw()},'primary')
    if(p[kind])btn(panel,'移除',async()=>{await api('photo',{kind,jpg:''});await draw()})
   }
  }else if(tab==='dm'){
   const friends=info.friends.filter(f=>f.state==='好友')
   const target=friends.find(f=>f.id===peer)
   if(!target){
    if(!friends.length)el(pane,'p','在个人中心添加好友，双方确认后就能私信。')
    for(const f of friends){
     const unread=v.unread.find(r=>r.src===f.id)?.n
     link(el(pane,'article'),f.icon+' '+f.name+' · '+(f.online?'在线':'离线')+(unread?'　'+unread+' 条未读':'')+' ↗','dm-'+f.id)
    }
    return
   }
   const box=el(pane,'article');link(box,'‹ 好友列表　','dm');btn(box,target.name,()=>view(peer))
   const older=btn(box,'更早消息',()=>sync('thread',{before:first})),latest=btn(box,'回到最新',()=>sync())
   const log=el(box,'div','','thread'),msg=input(box,'发给 '+target.name,500)
   let first,history=false,last='',req=0
   async function sync(a='thread',extra={}){
    const q=++req
    const x=await api(a,{peer,read:!document.hidden,...extra})
    if(n!==seq||q!==req)return
    if(x.me!==info.me.id){location.reload();return}
    history=!!extra.before;first=x.rows[0]?.id;older.hidden=x.rows.length<60;latest.hidden=!history
    const snap=JSON.stringify([x.rows,x.rows.filter(r=>x.now-r.stamp<120000).length])
    if(last===snap)return
    const bottom=!last||log.scrollHeight-log.scrollTop-log.clientHeight<60||a==='send'
    last=snap;log.replaceChildren()
    if(!first)el(log,'small','仅双方可见。发送后两分钟内可撤回。')
    for(const r of x.rows){
     const mine=r.src===x.me,row=el(log,'p',r.msg??'消息已撤回',mine?'mine':'')
     el(row,'br');el(row,'small',when(r.stamp))
     if(mine&&r.msg&&x.now-r.stamp<120000)btn(row,'撤回',()=>sync('unsend',{id:r.id}))
    }
    if(bottom)log.scrollTop=log.scrollHeight
   }
   const send=btn(box,'发送',async()=>{const text=msg.value;await sync('send',{text});if(text===msg.value)msg.value=''},'primary')
   msg.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send.click()}}
   await sync()
   if(n===seq)timer=setInterval(()=>{if(!history&&!document.hidden&&!send.disabled)sync().catch(()=>{clearInterval(timer);log.replaceChildren();error(Error('会话不可用，请刷新'))})},3000)
  }else if(tab==='inbox'){
   if(v.notice)el(el(pane,'article'),'p','系统公告 · '+v.notice)
   for(const u of v.unread)link(el(pane,'article'),(info.friends.find(f=>f.id===u.src)?.name||'好友')+' · '+u.n+' 条新私信','dm-'+u.src)
   btn(pane,'刷新',draw)
   btn(pane,'标记通知已读',async()=>{await api('read',{until:v.rows[0]?.id||0,revision:v.revision});await draw()})
   if(!v.rows.length&&!v.notice&&!v.unread.length)el(pane,'p','暂时没有消息')
   for(const r of v.rows){
    const box=el(pane,'article');el(box,'small',(r.seen?'':'● ')+when(r.stamp));el(box,'p',r.name+' '+r.kind+(r.ref?' #'+r.ref:''))
    if(r.ref)link(box,'查看动态广场','feed')
    else btn(box,'管理好友',()=>$('#members button').click())
   }
  }else{
   const box=el(pane,'article'),text=input(box,'分享近况，或约朋友来一局…',600),f=file(box),cat=el(box,'select')
   for(const x of ['日常','约局','创作','建议'])el(cat,'option',x)
   btn(box,'发布动态',async()=>{const jpg=await jpeg(f.files[0],1080);await api('post',{jpg,text:text.value.trim()||(jpg?'📷':''),category:cat.value});await draw()},'primary')
   el(box,'small','所有登录玩家可见 · 可附一张图片')
   await feed(pane)
  }
 }
 const refresh=()=>draw().catch(error)
 addEventListener('hashchange',refresh)
 $('#members dialog').addEventListener('close',()=>{if(!root.querySelector('textarea')||location.hash==='#me')refresh()})
 refresh()
})()
