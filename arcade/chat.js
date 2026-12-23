;(()=>{
 const mount=document.querySelector('main-root')
 const dock=document.createElement('div')
 dock.id='roomchat'
 dock.hidden=true
 dock.innerHTML=`<style>
 #roomchat{position:relative;margin:0 auto 8px;width:min(94%,600px);font:14px system-ui;color:#fff5db;text-align:left}
 #roomchat button{padding:9px 13px;width:auto;font-size:14px}
 #roomchat [hidden]{display:none!important}
 #roomchat .toggle{display:flex;align-items:center;gap:10px;width:100%;background:#063c34;border-radius:14px}
 #roomchat .preview{flex:1;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:400;color:#c5e7d8}
 #roomchat .badge{border-radius:22px;background:#ffd578;color:#14372d;padding:1px 7px}
 #roomchat .sheet{padding:10px;border:1px solid #ffffff30;background:#052e29;border-radius:15px;margin-top:5px}
 #roomchat .log{overflow:auto;max-height:min(24dvh,190px);overscroll-behavior:contain;line-height:1.55}
 #roomchat .line{overflow-wrap:anywhere;white-space:normal;margin:6px 0}
 #roomchat time{color:#a3c8bd;font-size:11px;margin-right:6px}
 #roomchat strong{color:#ffdc8e}
 #roomchat .own{color:#8ae1c2}
 #roomchat form{display:flex;gap:6px;margin-top:7px}
 #roomchat input{font-size:16px;min-width:0;flex:1;width:0;padding:8px}
 #roomchat .send{background:#ffda86;color:#11372c}
 #roomchat .hint{color:#aacdc2;font-size:12px}
 #roomchat .error{color:#ffb999}
 </style><button type="button" class="toggle" aria-expanded="false">聊天<span class="preview">同桌可见</span><span hidden class="badge"></span><span class="arrow">＋</span></button>
 <div class="sheet" hidden><div class="hint">同桌可见 · 最近 50 条 · 仅本次房间</div><div class="log" role="log" aria-live="polite"></div>
 <form><input maxlength="160" aria-label="聊天消息" autocomplete="off" placeholder="和牌友说点什么…" enterkeyhint="send"><button class="send">发送</button></form><div role="status" class="error"></div></div>`
 mount.before(dock)
 const $=s=>dock.querySelector(s),sheet=$('.sheet'),log=$('.log'),toggle=$('.toggle'),input=$('input'),err=$('.error')
 let room='',generation=0,after='',unread=0,busy=false,posting=false
 function badge(){ $('.badge').hidden=!unread;$('.badge').textContent=unread }
 function expand(open){
  sheet.hidden=!open;toggle.setAttribute('aria-expanded',String(open));$('.arrow').textContent=open?'−':'＋'
  if(open){unread=0;badge();log.scrollTop=log.scrollHeight;input.focus({preventScroll:true})}
 }
 toggle.onclick=()=>expand(sheet.hidden)
 async function request(text){
  if(!room||(!text&&(busy||posting||document.hidden)))return
  const gen=generation
  if(text){posting=true;$('.send').disabled=true;err.textContent=''}else busy=true
  try{
   const result=await fetch('/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:room,key:localStorage.player,a:text?'chatSend':'chatRead',text,after}),signal:AbortSignal.timeout(7000)})
   const data=await result.json()
   if(gen!==generation)return
   if(data.error)throw new Error(data.error)
   if(text&&input.value.trim()===text)input.value=''
   const scroll=text||log.scrollHeight-log.scrollTop-log.clientHeight<32
   if(data.reset){after='';log.replaceChildren();$('.preview').textContent='同桌可见';unread=0}
   for(const m of data.items){
    const row=document.createElement('div'),stamp=document.createElement('time'),who=document.createElement('strong')
    row.className='line';stamp.textContent=new Date(m.at).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})
    who.textContent=(m.mine?'我':m.name)+'　';if(m.mine)who.className='own'
    row.append(stamp,who,document.createTextNode(m.text));log.append(row)
    if(log.children.length>50)log.firstChild.remove()
    $('.preview').textContent=(m.mine?'我':m.name)+' · '+m.text
    if(sheet.hidden&&!m.mine)unread++
    after=m.id
   }
   badge();if(scroll)log.scrollTop=log.scrollHeight
   if(!text&&err.dataset.network){err.textContent='';delete err.dataset.network}
  }catch(e){if(gen===generation){err.textContent=text?(e.message||'发送失败，请重试'):'聊天连接中断，正在重试';if(!text)err.dataset.network='1'}}
  finally{if(gen===generation){if(text){posting=false;$('.send').disabled=false}else busy=false}}
 }
 $('form').onsubmit=e=>{
  e.preventDefault()
  const text=input.value.trim()
  if(!text||posting)return
  if(busy){generation++;busy=false}
  request(text)
 }
 input.onkeydown=e=>{if(e.key==='Escape')expand(false)}
 function detect(){
  const id=mount.querySelector('article > .row button')?.textContent.match(/房间\s*(\d{6})/)?.[1]||''
  if(id===room)return
  generation++;room=id;busy=posting=false;dock.hidden=!room;expand(false)
  after=input.value=err.textContent='';$('.preview').textContent='同桌可见';$('.send').disabled=false
  log.replaceChildren();unread=0;badge();request()
 }
 new MutationObserver(detect).observe(mount,{childList:true,subtree:true,characterData:true})
 detect();setInterval(()=>request(),1600)
})()
