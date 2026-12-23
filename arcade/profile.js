;(()=>{
const root=document.querySelector('#members')
root.innerHTML=`<style>#members{padding:8px 5%;background:#042f2a;font-size:14px;overflow-wrap:anywhere}#members button{font-size:14px;padding:8px 13px}#members dialog{color:#fff5d8;background:#073e34;border:1px solid #fff4;border-radius:18px;width:min(440px,95vw);max-height:88dvh;padding:20px}#members dialog::backdrop{background:#001b18bb}#members input,#members select{background:#00322b;color:white;border:1px solid #fff4;padding:10px;border-radius:9px;margin:4px;width:auto;max-width:94%}#members section{margin:10px 0;padding:10px}#members output{color:#ffca84;display:block}#members .friend{border-top:1px solid #fff3;padding:10px 0}#members a{color:#ffdc88}</style><button>我的账号</button> <span></span><dialog><button style="float:right">关闭</button><div></div><output></output></dialog>`
const modal=root.querySelector('dialog'),panel=modal.querySelector('div'),status=modal.querySelector('output'),open=root.querySelector('button'),notice=root.querySelector('span')
const names={g:'干瞪眼',d:'斗地主',s:'双扣',f:'五子棋',w:'谁是卧底',t:'德州扑克'}
let busy=false,secret=''
function el(parent,tag,text,click){const e=document.createElement(tag);e.textContent=text||'';parent.append(e);if(click)e.onclick=click;return e}
function field(box,label){const e=el(box,'input');e.placeholder=label;e.setAttribute('aria-label',label);return e}
modal.querySelector('button').onclick=()=>modal.close()
modal.oncancel=e=>{if(secret&&!confirm('登录码只显示一次，已保存好了吗？'))e.preventDefault()}
modal.querySelector('button').onclick=()=>{if(!secret||confirm('登录码只显示一次，已保存好了吗？'))modal.close()}
modal.onclose=()=>{secret='';panel.replaceChildren()}
function showCard(p){
 const box=el(panel,'div');box.className='player-card'
 if(p.cover){box.style.backgroundImage='linear-gradient(#002b24b0,#002b24df),url(data:image/jpeg;base64,'+p.cover+')';box.style.backgroundSize='cover';box.style.backgroundPosition='center'}
 if(p.avatar){const img=el(box,'img');img.src='data:image/jpeg;base64,'+p.avatar;img.style.cssText='width:60px;height:60px;border-radius:50%;object-fit:cover;display:block;margin-bottom:10px'}
 if(p.title)el(box,'em','✦ '+p.title)
 el(box,'strong',(p.avatar?'':p.icon)+'  '+p.name+' · Lv.'+p.level)
 el(box,'small','ID '+p.id+'  /  '+(p.joined?new Date(p.joined).toLocaleDateString('zh-CN')+' 加入':'早期成员'))
 el(box,'p',p.bio||'还没有写签名')
 el(box,'b',p.n+' 局　'+p.wins+' 胜　胜率 '+(p.n?Math.round(p.wins*100/p.n)+'%':'—'))
 const bar=el(box,'progress');bar.max=100;bar.value=p.xp%100
 el(box,'small','距下一级 '+(100-bar.value)+' XP · 联机每局 +10，获胜再 +5')
 for(const badge of p.badges)el(box,'em','✦ '+badge)
}
root.addEventListener('viewplayer',e=>{if(!busy&&!modal.open){modal.showModal();send('card',{id:e.detail})}})
setInterval(()=>{if(!document.hidden)fetch('/account',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"a":"pulse"}'}).catch(()=>{})},30000)
open.onclick=()=>{modal.showModal();send()}
async function send(a='state',extra={}){
 if(busy){if(a==='state'&&modal.open)setTimeout(()=>{if(modal.open)send()},250);return}
 busy=true;status.textContent=''
 try{
 const v=await (await fetch('/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a,...extra})})).json()
 if(v.error)throw Error(v.error)
 if(a==='sendCode'){
  panel.dataset.challenge=v.challenge
  status.textContent='验证码已发送，5 分钟内有效，请检查收件箱和垃圾邮件。'
  return
 }
 if(a==='logout'){localStorage.removeItem('nick');location.reload();return}
 if(a==='card'&&v.card){
  panel.replaceChildren()
  el(panel,'h2','玩家资料')
  showCard(v.card)
  if(!v.mine)el(panel,'button','申请好友',()=>send('add',{id:v.card.id}))
  el(panel,'button','个人中心',()=>send())
  return
 }
 const {me,cfg}=v
 open.textContent=me?me.icon+' 个人中心':'登录 / 注册'
 notice.textContent=[cfg.notice,...cfg.pause.map(k=>names[k]+'维护中')].filter(Boolean).join(' · ')
 if(!modal.open)return
 panel.replaceChildren()
 el(panel,'h2',me?'个人中心':'玩家账号')
 if(v.bound)secret=''
 if(v.key)secret=v.key
 if(secret){
  el(panel,'p','请立即保存私人登录码。关闭后不再显示，换设备时凭它登录，不要分享。')
  el(panel,'code',secret)
  el(panel,'br')
  el(panel,'button','复制登录码',async()=>{try{await navigator.clipboard.writeText(secret);status.textContent='已复制'}catch{status.textContent='请长按手动复制'}})
 }
 if(v.mail&&!v.bound){
  const box=el(panel,'section')
  el(box,'h3',me?'绑定邮箱，保留战绩':'邮箱登录 / 注册')
  el(box,'p',me?'绑定后旧登录码失效，其他设备需用邮箱重新登录。':'新邮箱验证后自动注册。已有登录码？请先在下方登录旧账号，再绑定邮箱。')
  const email=field(box,'邮箱地址');email.type='email';email.autocomplete='email'
  el(box,'button','发送验证码',()=>send('sendCode',{email:email.value}))
  const code=field(box,'6 位验证码');code.inputMode='numeric';code.maxLength=6;code.autocomplete='one-time-code'
  el(box,'button',me?'确认绑定':'验证并登录',()=>send('verifyCode',{email:email.value,code:code.value.trim(),challenge:panel.dataset.challenge}))
 }
 if(v.bound)el(panel,'p','邮箱已绑定 · 可使用验证码登录')
 if(!me){
  el(panel,'p','不注册也能玩。注册后可保存联机战绩、添加好友。')
  const key=field(panel,'私人登录码');key.type='password'
  el(panel,'button','登录',()=>send('login',{key:key.value.trim()}))
  if(v.mail)return
  el(panel,'h3','新建账号')
 }else{
  localStorage.nick=me.name
  showCard(v.card)
  if(!v.flags?.includes('space'))el(panel,'a','装扮个人空间 ↗').href='/space#me'
  el(panel,'br')
  el(panel,'small','登录玩家可查看你的编号、签名、加入日期和战绩概览。')
 }
 const icon=el(panel,'select')
 for(const i of ['⚽','🚲','🐼','🦊','🐳','🎧'])el(icon,'option',i)
 icon.value=me?.icon||'⚽'
 const nick=field(panel,'昵称');nick.value=me?.name||'';nick.maxLength=8
 const bio=me?field(panel,'个性签名（最多 80 字）'):null
 if(bio){bio.value=v.card.bio;bio.maxLength=80;bio.style.width='94%'}
 el(panel,'button',me?'更新资料':'注册',()=>send(me?'edit':'register',{name:nick.value,icon:icon.value,bio:bio?.value}))
 if(!me)return
 if(!secret&&a==='login')status.textContent='已登录，请使用账号昵称开房'
 el(panel,'h3','好友与邀请')
 const id=field(panel,'对方的好友编号')
 el(panel,'button','申请',()=>send('add',{id:id.value.trim()}))
 el(panel,'button','刷新',()=>send())
 for(const p of v.friends){
  const row=el(panel,'div');row.className='friend'
  el(row,'button',p.icon+' '+p.name,()=>send('card',{id:p.id}))
  row.append(' '+(p.state==='好友'?(p.online?'● 在线':'离线'):p.state)+' ')
  if(p.state==='待接受')el(row,'button','接受',()=>send('add',{id:p.id}))
  if(p.state==='好友'&&!v.flags?.includes('dm'))el(row,'a',' 私信 ').href='/space#dm-'+p.id
  if(p.state==='好友')el(row,'button','邀请进房',()=>send('invite',{id:p.id,room:location.pathname==='/party'?location.hash.slice(1):localStorage.room||''}))
  el(row,'button','移除',()=>send('remove',{id:p.id}))
  if(p.room)el(row,'button','前往 '+p.room,()=>{if(['f','w','t'].includes(p.mode))location.assign('/party?mode='+p.mode+'#'+p.room);else if(location.pathname!=='/')location.assign('/#'+p.room);else{location.hash=p.room;location.reload()}})
 }
 el(panel,'h3','最近 10 局')
 for(const r of v.recent)el(panel,'p',names[r.mode]+' · '+['负','平','胜'][r.score+1]+' · '+new Date(r.stamp).toLocaleString())
 el(panel,'button','退出账号',()=>{if(confirm(v.bound?'确定退出账号？':'请确认已保存登录码，并已离开牌桌。'))send('logout')})
 if(a==='invite')status.textContent='邀请已发送，请好友刷新好友列表'
 }catch(e){status.textContent=e.message;if(!panel.children.length&&modal.open)el(panel,'button','退出账号',()=>send('logout'))}
 finally{busy=false}
}
send()
})()
