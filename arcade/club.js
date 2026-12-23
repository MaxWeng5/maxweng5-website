;(()=>{
 const $=s=>document.querySelector(s),members=$('#members'),wall=$('#club')
 const nav=document.createElement('nav')
 nav.innerHTML='<a class="mark" href="https://maxweng5.com/">Max W<i>.</i></a><a href="/">游戏</a><a href="/community">社区</a>'
 nav.innerHTML+='<a href="/space" id="square">动态</a><a href="/space#inbox" id="inbox">消息</a>'
 members.prepend(nav)
 nav.querySelectorAll('a')[document.querySelector('#space')?(location.hash==='#inbox'?4:3):wall?2:1].className='active'
 if(document.querySelector('#space,#party'))return
 const shelf=document.createElement('div')
 shelf.id='party-games'
 shelf.innerHTML='<a href="/party?mode=t"><i>♠</i><strong>德州扑克</strong><small>人机练习 · 2–6 人好友房</small></a><a href="/party?mode=f"><i>● ○</i><strong>五子棋</strong><small>双人 · 人机</small></a><a href="/party?mode=w"><i>？</i><strong>谁是卧底</strong><small>4–8 人 · 推理</small></a>'
 if(!wall){
  const update=()=>{
   const active=$('main-root article')
   const main=$('main-root main')
   if(main&&!active&&!shelf.isConnected)main.before(shelf)
   shelf.hidden=!!active||!main
   nav.querySelectorAll('a').forEach(a=>a.hidden=!!active)
   const buttons=document.querySelectorAll('main-root main .choices:first-child button')
   buttons.forEach((b,i)=>{if(!b.dataset.note)b.dataset.note=['2–6 人','3 人','4 人 · 组队'][i]||''})
  }
  new MutationObserver(update).observe($('main-root'),{childList:true,subtree:true});update()
  if(location.search==='?account')members.querySelector('button').click()
  return
 }
 const list=$('#messages'),scroll=$('#scroll'),form=$('#compose'),input=$('textarea'),jump=$('#jump'),signin=$('#signin'),older=$('#older')
 let limit=50,pending=false,last='',snapshot='',viewer='',unread=0,authorized=false
 function down(){scroll.scrollTop=scroll.scrollHeight;jump.hidden=true;unread=0}
 function near(){return scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight<65}
 scroll.onscroll=()=>{if(near()){unread=0;jump.hidden=true}}
 jump.onclick=down
 function make(p,tag,text,cls){const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=text;p.append(e);return e}
 function paint(v,action){
  const changedUser=v.me!==viewer
  if(changedUser){if(viewer)input.value='';viewer=v.me;last='';snapshot='';unread=0;jump.hidden=true}
  const bottom=near()||action==='say'||!last
  const height=scroll.scrollHeight,top=scroll.scrollTop
  signin.hidden=v.bound;signin.textContent='绑定邮箱后发言';form.hidden=!v.bound
  $('#connection').textContent='已连接'
  $('#empty').textContent=v.rows.length?'':'群里还没有消息，来打个招呼吧。'
  $('#empty').hidden=!!v.rows.length
  const snap=JSON.stringify([v.rows,v.more,limit,v.rows.filter(m=>m.mine&&v.now-m.stamp<120000).length])
  if(snapshot===snap)return
  snapshot=snap
  older.hidden=!v.more||limit>=200
  const frag=document.createDocumentFragment()
  for(const m of v.rows){
   const row=make(frag,'article','',m.mine?'mine':'')
   const avatar=make(row,'button',m.icon,'avatar')
   avatar.dataset.portrait=m.uid
   avatar.setAttribute('aria-label','查看'+m.name+'的资料')
   avatar.onclick=()=>members.dispatchEvent(new CustomEvent('viewplayer',{detail:m.uid}))
   const content=make(row,'div','','content'),meta=make(content,'div','','meta')
   make(meta,'b',(m.mine?'我':m.name)+(m.title?' · '+m.title:''))
   make(meta,'time',new Date(m.stamp).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))
   if(m.mine&&v.now-m.stamp<120000)make(meta,'button','撤回').onclick=()=>{if(confirm('撤回这条群聊消息？'))sync('recall',{id:m.id})}
   make(content,'div',m.body,'bubble')
  }
  list.replaceChildren(frag)
  if(action==='older')scroll.scrollTop=top+scroll.scrollHeight-height
  else if(bottom)down()
  else{
   unread+=v.rows.filter(x=>x.id>last&&!x.mine).length
   if(unread){jump.textContent='↓ '+unread+' 条新消息';jump.hidden=false}
  }
  last=v.rows.at(-1)?.id||0
 }
 let sequence=0
 async function sync(action='messages',extra={}){
  if(action==='messages'&&pending)return
  const seq=++sequence
  pending=true
  try{
   const response=await fetch('/social',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a:action==='older'?'messages':action,limit,...extra}),signal:AbortSignal.timeout(9000)})
   const v=await response.json()
   if(seq!==sequence)return
   if(v.error){
    if(v.error.includes('维护')){
     authorized=false;list.replaceChildren();form.hidden=older.hidden=jump.hidden=signin.hidden=true;$('#connection').textContent='维护中';$('#empty').hidden=false;$('#empty').textContent=v.error;return
    }
    if(v.error.includes('登录')){
     authorized=false;viewer=last=snapshot='';list.replaceChildren();form.hidden=older.hidden=jump.hidden=true;signin.hidden=false;input.value=''
     signin.textContent='登录 / 注册';$('#connection').textContent='未登录';$('#empty').hidden=false;$('#empty').textContent='用牌桌账号登录，加入大家的群聊。';return
    }
    throw Error(v.error)
   }
   authorized=true
   if(action==='say'&&input.value.trim()===extra.text){input.value='';input.style.height='auto'}
   paint(v,action)
   if(action!=='messages')$('#feedback').textContent=''
  }catch(e){
   if(seq!==sequence)return
   if(action==='messages')$('#connection').textContent='重新连接中'
   else $('#feedback').textContent=e.message||'发送失败，消息已保留'
  }finally{if(seq===sequence)pending=false}
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const text=input.value.trim(),b=$('#compose button')
  if(!text||b.disabled)return
  b.disabled=true;input.focus()
  await sync('say',{text});b.disabled=false
 }
 input.oninput=()=>{input.style.height='auto';input.style.height=input.scrollHeight+'px'}
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();form.requestSubmit()}}
 older.onclick=()=>{limit=Math.min(200,limit+50);sync('older')}
 signin.onclick=()=>members.querySelector('button').click()
 members.querySelector('dialog').addEventListener('close',()=>sync())
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
 sync();setInterval(()=>{if(authorized&&!document.hidden)sync()},1500)
})()
;(()=>{
 const bar=document.querySelector('#members'),banner=document.createElement('div')
 banner.style.cssText='width:100%;overflow-wrap:anywhere;color:#ffda8e'
 bar.append(banner)
 async function load(a){
  try{
   const v=await (await fetch('/social',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a})})).json()
   if(!v.flags)return
   banner.textContent=v.notice;banner.hidden=!v.notice
   document.querySelector('#inbox').textContent='消息'+(v.count?' '+v.count:'')
   for(const [href,k] of [['/','games'],['/community','group'],['/space','feed']]){
    bar.querySelector('nav a[href="'+href+'"]').style.display=v.flags.includes(k)?'none':''
   }
   if(v.flags.includes('games')&&document.querySelector('main-root')&&!document.querySelector('main-root article')){
    document.querySelector('main-root').hidden=true
    banner.hidden=false;banner.textContent+=' 游戏大厅维护中'
   }
  }catch{}
 }
 load('visit').then(()=>load('count'))
 setInterval(()=>{if(!document.hidden)load('count')},15000)
})()
;(()=>{
 const page=document.querySelector('#messages,#stream')
 if(!page)return
 const photos=new Map()
 let pending=false
 const sync=async()=>{
  if(pending)return
  pending=true
  try{
   const nodes=[...page.querySelectorAll('[data-portrait]')]
   const ids=[...new Set(nodes.map(x=>x.dataset.portrait))].filter(id=>/^[a-f0-9]{10}$/.test(id)&&!photos.has(id))
   while(ids.length){
    const batch=ids.splice(0,20)
    const data=await (await fetch('/social',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a:'avatars',ids:batch})})).json()
    for(const id of batch)photos.set(id,data[id]||'')
   }
   for(const node of nodes){
    const jpg=photos.get(node.dataset.portrait)
    if(!jpg||node.querySelector('img'))continue
    const img=document.createElement('img');img.src='data:image/jpeg;base64,'+jpg;img.alt=''
    if(node.classList.contains('avatar')){node.replaceChildren(img);img.style.cssText='width:36px;height:36px;border-radius:50%;object-fit:cover'}
    else{node.textContent=node.textContent.slice(node.textContent.indexOf(' '));node.prepend(img);img.style.cssText='width:26px;height:26px;display:inline-block;margin:0;vertical-align:middle;object-fit:cover;border-radius:50%'}
   }
  }catch{}finally{pending=false}
 }
 new MutationObserver(sync).observe(page,{childList:true,subtree:true})
 sync()
})()
