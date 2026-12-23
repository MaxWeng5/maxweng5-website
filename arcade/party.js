;(()=>{
 const root=document.querySelector('#party section'),notice=document.querySelector('#party output')
 const names={f:'五子棋',w:'谁是卧底',t:'德州扑克'}
 const key=localStorage.partyPlayer||(localStorage.partyPlayer=crypto.randomUUID())
 const modeGuess=new URLSearchParams(location.search).get('mode'),mode=['t','w'].includes(modeGuess)?modeGuess:'f'
 let queued,state,pending=false,show=false,draft=''
 const el=(p,t,label='',cls='')=>{const x=document.createElement(t);x.textContent=label;x.className=cls;p.append(x);return x}
 function button(p,text,fn,cls){
  const b=el(p,'button',text,cls);b.onclick=fn;return b
 }
 function field(p,placeholder,max){
  const x=el(p,'input');x.placeholder=placeholder;x.maxLength=max;x.setAttribute('aria-label',placeholder);return x
 }
 function url(id){return location.origin+'/party?mode='+(state?.mode||mode)+'#'+id}
 function lobby(){
  root.replaceChildren()
  const box=el(root,'article')
  el(box,'small','MAX W.　 /　 '+(mode==='t'?'HOLD’EM　03':mode==='f'?'BOARD　01':'PARTY　02'))
  el(box,'h1',names[mode])
  el(box,'p',mode==='t'?'2–6 人无限注。每人 1000 娱乐筹码，小盲 10、大盲 20。两张底牌与五张公共牌任选五张比大小。每手结束后保留余额，不足 20 自动补至 1000。无充值、提现或兑换。':mode==='f'?'15 × 15 棋盘，黑先白后。横、竖或斜向连成五颗或以上即可获胜。':'4–8 人，一名卧底。每轮依次描述手中的词，再匿名投票。找出卧底，或作为卧底坚持到最后两人。')
  const nick=field(box,'游客昵称 · 已登录则使用账号昵称',8);nick.value=localStorage.partyName||'玩家'
  const act=(a,opt)=>{localStorage.partyName=nick.value.trim();request(a,opt)}
  if(mode==='t'){
   button(box,'人机练习 · 对战电脑',()=>act('create',{mode,cpu:true}),'go')
   el(box,'p','单人在线练习 · 不计战绩 · 无倒计时 · 每轮有提示','hint')
  }
  button(box,'创建好友房',()=>act('create',{mode}),'go')
  if(mode==='f')button(box,'人机练习',()=>act('create',{mode,cpu:true}))
  const join=el(root,'article')
  el(join,'strong','加入好友房')
  const room=field(join,'六位房间码',6);room.inputMode='numeric';room.value=location.hash.slice(1)
  button(join,'加入房间',()=>act('join',{id:room.value.trim()}),'go')
  if(localStorage.partyRoom)button(join,'返回上次房间',()=>request('sync',{id:localStorage.partyRoom}))
 }
 async function request(a,extra={}){
  if(pending){if(a!=='sync'&&!queued)queued={a,extra,rev:state?.rev};return}
  pending=true
  try{
   const res=await fetch('/party-api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a,key,name:localStorage.partyName||'玩家',id:state?.id,rev:state?.rev,...extra}),signal:AbortSignal.timeout(9000)})
   const v=await res.json()
   if(v.error){
    if(a==='sync'&&/不存在|过期|等待房间|停用/.test(v.error)){state=null;localStorage.removeItem('partyRoom');lobby()}
    if(state||a!=='sync'||!location.hash)notice.textContent=v.error
    return
   }
   if(v.left){
    localStorage.removeItem('partyRoom');state=null;show=false;draft='';notice.textContent=''
    history.replaceState(null,'',location.pathname+location.search);lobby();return
   }
   if(state&&state.id===v.id&&v.rev===state.rev&&a==='sync'&&v.me===state.me)return
   if(!state||v.round!==state.round||a==='describe'){show=false;draft=''}
   if(state&&a==='sync'&&v.me!==state.me)show=false
   state=v;localStorage.partyRoom=v.id
   history.replaceState(null,'',url(v.id))
   notice.textContent='';paint(v)
  }catch{notice.textContent='网络连接异常，请稍后重试'}finally{pending=false;if(queued){const q=queued;queued=null;if(q.rev===state?.rev||q.a==='vote')request(q.a,q.extra);else notice.textContent='房间刚刚更新，请再试一次'}}
 }
 function poker(v,box){
  const wait=v.phase==='wait',done=v.phase==='end',mine=v.turn===v.me
  el(box,'h2',wait?'等待好友加入':done?v.result:'第 '+v.round+' 手 · '+v.phase+' · 底池 '+v.pot)
  function cards(parent,values,n){
   const row=el(parent,'div','','p-cards')
   for(let k=0;k<n;k++){
    const c=values[k],s=Math.floor(c/13)
    el(row,'span',c==null?'·':['2','3','4','5','6','7','8','9','10','J','Q','K','A'][c%13]+'♠♥♣♦'[s],c==null?'empty':s%2?'red':'')
   }
  }
  if(!wait){
   const felt=el(box,'div','','felt')
   el(felt,'small','公共牌');cards(felt,v.board,5)
   el(felt,'small','你的底牌');cards(felt,v.seats[v.me].cards,2)
  }
  v.seats.forEach((p,i)=>{
   const row=el(box,'div','',i===v.turn&&!wait?'seat active':'seat')
   const name=el(row,'div',v.ps[i]+(i===v.me?'（你）':''))
   if(!wait)el(name,'small',[i===v.dealer?'庄':'',i===v.sb?'小盲':i===v.bb?'大盲':'',p.fold?'弃牌':done?p.hand:!p.stack?'全下':'本轮 '+p.bet].filter(Boolean).join(' · '))
   if(done&&i!==v.me&&p.cards.length)cards(row,p.cards,2)
   el(row,'strong',String(p.stack)+(done?' ('+(p.net>0?'+':'')+p.net+')':''))
  })
  if(wait||done){
   if(!v.cpu)button(box,'复制邀请链接',async()=>{try{await navigator.clipboard.writeText(url(v.id));notice.textContent='邀请链接已复制'}catch{notice.textContent=url(v.id)}})
   if(v.cpu&&done){
    const [you,bot]=v.seats
    el(box,'p',you.fold?'你弃牌了，电脑赢得底池。':bot.fold?'电脑弃牌了，你赢得底池。':'你是'+you.hand+'，电脑是'+bot.hand+'。'+(you.net===0?'双方最强五张牌一样大，平分底池。':(you.net>0?'你赢了。':'电脑赢了。')+(you.hand===bot.hand?'同牌型要继续比较组成牌型的点数和踢脚牌。':'')),'coach')
   }
   if(v.host)button(box,done?'下一手':'开始发牌',()=>request('start'),'go').disabled=v.ps.length<2
   else el(box,'p','等待房主开局')
  }else{
   el(box,'h2',mine?'轮到你行动':'等待 '+v.ps[v.turn])
   const clock=el(box,'small','',v.cpu?'':'timer')
   clock.textContent=v.cpu?'练习不限时 · 不计入战绩':'每次行动 60 秒，超时自动过牌或弃牌'
   if(v.cpu){
    const guide=el(box,'div','','coach')
    el(guide,'strong',v.phase+' · '+(v.board.length?'当前牌型':'起手牌')+'：'+v.current)
    el(guide,'p',({'翻牌前':'每人两张底牌，只有自己能看。开局自动放入的小盲和大盲分别是 10 和 20。','翻牌':'亮出三张公共牌。接下来还有两张，两人都能用。','转牌':'第四张公共牌。你能从六张牌里挑出最好的五张，还剩一张未翻。','河牌':'最后一张公共牌已亮出。行动结束后自动比较双方最强的五张牌。'})[v.phase])
    el(guide,'p',v.call?'跟注需再放入 '+v.call+' 枚筹码。弃牌会放弃这一手，已经放入的筹码不退。':'可以点「过牌」，无需再放筹码就能继续。')
    if(v.raise)el(guide,'p','加注框填本轮总额，你已放入 '+v.seats[v.me].bet+'。全下会把剩余筹码全部放入底池。')
   }
   if(mine){
    const move=(move,to)=>request('bet',{move,to})
    button(box,'弃牌',()=>move('fold'))
    button(box,v.call?'跟注 '+v.call:'过牌',()=>move('call'),'go')
    if(v.raise){
     if(v.min<v.max){
      const x=field(box,'加注至本轮总额',6);x.type='number';x.min=v.min;x.max=v.max;x.value=v.min;x.inputMode='numeric'
      button(box,'加注至 '+v.min,b=>{if(x.reportValidity())move('raise',Number(x.value))},'go')
      x.oninput=()=>x.nextElementSibling.textContent='加注至 '+x.value
     }
     button(box,'全下至 '+v.max,()=>{if(confirm('确定全下？'))move('raise',v.max)})
    }
   }
  }
  if(v.cpu){
   const tips=el(box,'details')
   el(tips,'summary','怎么看大小？查看牌型表')
   el(tips,'p','从底牌和公共牌中任选最强五张，花色不分大小。以下从强到弱。')
   for(const t of ['同花顺 · 同花色的连续五张','四条 · 四张同点数','葫芦 · 三条加一对','同花 · 五张同花色','顺子 · 连续五张，A 可接 2 或 K','三条 · 三张同点数','两对 · 两组对子','一对 · 两张同点数','高牌 · 依次比较最大点数'])el(tips,'p',t)
  }
  if(!wait)el(box,'p',v.log.slice(-5).join(' · '),'hint')
  button(root,v.cpu?'退出练习':wait||done?'退出房间':'暂离桌面',()=>{if(v.cpu||wait||done)request('leave');else location.assign('/')})
 }
 setInterval(()=>{const t=root.querySelector('.timer');if(t&&state)t.textContent=Math.max(0,Math.ceil((state.until-Date.now())/1000))+' 秒 · 超时自动过牌或弃牌'},1000)
 function paint(v){
  root.replaceChildren()
  const box=el(root,'article'),wait=v.phase==='wait',done=v.phase==='end'
  el(box,'small',(v.cpu?'人机练习':'房间 '+v.id)+'　 /　 '+names[v.mode])
  if(v.mode==='t')return poker(v,box)
  el(box,'h2',v.result||(wait?'等待好友加入':v.mode==='f'?(v.me===v.turn?'轮到你落子':'等待对手落子'):'第 '+v.day+' 轮 · '+(v.phase==='vote'?'匿名投票':'轮流描述')))
  if(!v.cpu&&(wait||done))button(box,'复制邀请链接',async()=>{try{await navigator.clipboard.writeText(url(v.id));notice.textContent='已复制，发给好友后点击加入房间'}catch{notice.textContent=url(v.id)}})
  el(box,'p',v.ps.map((p,j)=>(v.mode==='f'?(j?'○ ':'● '):(j+1)+'号 ')+p+(v.me===j?'（你）':'')+(v.out?.includes(j)?'［出局］':'')).join('　'),'hint')
  if(wait||done){
   const min=v.mode==='f'?2:4
   if(v.cpu&&done){
    const [you,bot]=v.seats
    el(box,'p',you.fold?'你弃牌了，电脑赢得底池。':bot.fold?'电脑弃牌了，你赢得底池。':'你是'+you.hand+'，电脑是'+bot.hand+'。'+(you.net===0?'双方最强五张牌一样大，平分底池。':(you.net>0?'你赢了。':'电脑赢了。')+(you.hand===bot.hand?'同牌型要继续比较组成牌型的点数和踢脚牌。':'')),'coach')
   }
   if(v.host)button(box,done?'再来一局':'开始游戏',()=>request('start'),'go').disabled=v.ps.length<min
   el(box,'small',v.ps.length<min?'还差 '+(min-v.ps.length)+' 人':v.host?'你是房主':'等待房主开始')
  }
  if(!wait&&v.mode==='f'){
   const grid=el(box,'div','','grid')
   for(let i=0;i<225;i++){
    const cls=v.board[i]===1?'black':v.board[i]===2?'white':[48,56,112,168,176].includes(i)?'star':''
    const b=button(grid,'',()=>request('stone',{pos:i}),cls+(i===v.last?' last':''))
    b.disabled=done||v.me!==v.turn||!!v.board[i]
    b.setAttribute('aria-label',(Math.floor(i/15)+1)+' 行 '+(i%15+1)+' 列 '+['空位','黑棋','白棋'][v.board[i]])
   }
   el(box,'small','你执'+(v.me?'白':'黑')+'棋 · 红点标记最后一手')
  }else if(!wait){
   if(done)el(box,'p','卧底是 '+(v.spy+1)+'号 · 平民词「'+v.words[0]+'」 · 卧底词「'+v.words[1]+'」')
   else{
    const flip=button(box,show?v.word:'点击查看自己的词',()=>{show=!show;flip.textContent=show?v.word:'点击查看自己的词'},'word')
    if(v.out.includes(v.me))el(box,'p','已出局，可以继续观战')
    else if(v.phase==='describe'){
     if(v.turn===v.me){
      const x=field(box,'轮到你了，别直接说出词语',80);x.value=draft;x.oninput=()=>draft=x.value
      button(box,'提交描述',()=>request('describe',{text:x.value}),'go')
     }else el(box,'p','等待 '+(v.turn+1)+'号描述')
    }else{
     el(box,'p',(v.voted?'已投票':v.tie.length?'平票复投，请选一人':'谁是卧底？')+' · '+v.count+'/'+(v.ps.length-v.out.length)+' 票')
     if(!v.voted)v.ps.forEach((p,j)=>{if(j!==v.me&&!v.out.includes(j)&&(!v.tie.length||v.tie.includes(j)))button(box,(j+1)+'号 '+p,()=>{if(confirm('投给 '+(j+1)+'号？'))request('vote',{target:j,ballot:v.round+'-'+v.day+'-'+v.tie.length})})})
    }
   }
   const log=el(box,'div','','log');for(const line of v.log)el(log,'p',line);log.scrollTop=log.scrollHeight
   el(box,'small','最高票出局，平票复投一次，再平则进入下一轮。')
  }
  button(root,'退出房间',()=>{if(wait||done||confirm('退出会结束当前对局，确定退出？'))request('leave')})
 }
 lobby()
 if(/^\d{6}$/.test(location.hash.slice(1)))request('sync',{id:location.hash.slice(1)})
 setInterval(()=>{if(state&&!document.hidden&&!state.cpu)request('sync')},1800)
 addEventListener('hashchange',()=>location.reload())
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&show){show=false;paint(state)}})
})()
