import {randomInt} from 'node:crypto'
const pairs='足球/橄榄球 单车/摩托车 吉他/贝斯 钢琴/电子琴 摄影/录像 海岛/半岛 地铁/高铁 机场/车站 礼物/红包 月亮/星星 浓雾/白云 瀑布/喷泉 沙漠/海滩 望远镜/显微镜 头盔/帽子 篮球/排球 教练/裁判 跑步/竞走 短信/邮件 手机/平板 冰箱/空调 打印机/复印机 铅笔/粉笔 电影/电视剧 泳池/浴缸 汽水/气泡水 咖啡/奶茶 水饺/馄饨 蛋糕/面包 烤肉/火锅 橙子/橘子 桃子/李子 熊猫/北极熊 鲨鱼/海豚 老虎/狮子 羽毛球/网球 眼镜/墨镜 商场/超市 演唱会/音乐节 日出/日落'.split(' ')
const dirs=[[1,0],[0,1],[1,1],[1,-1]]
function span(board,i,c,x,y){
 let n=0
 for(let a=i%15+x,b=Math.floor(i/15)+y;a>=0&&a<15&&b>=0&&b<15&&board[b*15+a]===c;a+=x,b+=y)n++
 return n
}
export function score(board,i,c){
 return Math.max(...dirs.map(([x,y])=>1+span(board,i,c,x,y)+span(board,i,c,-x,-y)))
}
export function bot(board){
 let best=-1,index
 for(let i=0;i<225;i++)if(!board[i]){
  const a=score(board,i,2),b=score(board,i,1)
  const value=(a>=5?1e6:b>=5?1e5:10**a+0.8*10**b)-Math.hypot(i%15-7,Math.floor(i/15)-7)
  if(value>best){best=value;index=i}
 }
 return index
}
function start(r){
 if(r.live||r.ps.length<(r.mode==='f'?2:4))throw '人数不足或已经开局'
 r.live=true;r.round++;r.log=[];r.result='';r.phase='play';r.turn=0;r.out=[];r.votes={};r.tie=[];r.day=1
 if(r.mode==='f'){
  r.board=Array(225).fill(0);r.last=-1
  if(!r.cpu&&r.round%2===0)r.ps.reverse()
 }else{
  const words=pairs[randomInt(pairs.length)].split('/')
  if(randomInt(2))words.reverse()
  r.words=words;r.spy=randomInt(r.ps.length);r.phase='describe'
 }
}
function end(r,winner){
 r.live=false;r.phase='end';r.winner=winner
 r.result=r.mode==='f'?(winner===-1?'平局':r.ps[winner].name+' 获胜'):(winner===r.spy?'卧底获胜':'平民获胜')
}
function stone(r,i){
 if(!Number.isInteger(i)||i<0||i>=225||r.board[i])throw '请选择空位'
 const c=r.turn+1;r.board[i]=c;r.last=i
 if(score(r.board,i,c)>=5)end(r,r.turn)
 else if(!r.board.includes(0))end(r,-1)
 else r.turn=1-r.turn
}
const living=r=>r.ps.map((p,i)=>i).filter(i=>!r.out.includes(i))
function describe(r,i,b){
 if(r.phase!=='describe'||i!==r.turn)throw '还没轮到你'
 const text=typeof b.text==='string'?b.text.trim():''
 if(!text||text.length>80||text.includes(r.words[+(i===r.spy)]))throw '请用 1–80 字描述，不要直接说出词语'
 r.log.push((i+1)+'号 '+r.ps[i].name+' · '+text)
 const next=living(r).find(j=>j>i)
 if(next===undefined)r.phase='vote'
 else r.turn=next
}
function vote(r,i,b){
 const alive=living(r)
 if(r.phase!=='vote'||!alive.includes(i)||i in r.votes||i===b.target||!(r.tie.length?r.tie:alive).includes(b.target))throw '无法这样投票'
 r.votes[i]=b.target
 if(Object.keys(r.votes).length<alive.length)return
 const counts=r.ps.map((_,j)=>Object.values(r.votes).filter(x=>x===j).length)
 const top=alive.filter(j=>counts[j]===Math.max(...counts))
 r.votes={}
 r.log.push('票数 · '+alive.map(j=>(j+1)+'号 '+counts[j]+'票').join(' / '))
 if(top.length>1&&!r.tie.length){r.tie=top;r.log.push('平票，请在最高票玩家中复投');return}
 if(top.length===1){
  r.out.push(top[0]);r.log.push((top[0]+1)+'号出局')
  if(top[0]===r.spy)return end(r,-1)
  if(living(r).length<=2)return end(r,r.spy)
 }else r.log.push('再次平票，本轮无人出局')
 r.tie=[];r.turn=living(r)[0];r.phase='describe';r.day++
 r.log.push('第 '+r.day+' 轮')
 r.log=r.log.slice(-80)
}
function view(r,i){
 if(r.mode==='t')return pokerView(r,i)
 const v={id:r.id,mode:r.mode,rev:r.rev,me:i,host:r.ps[i].key===r.owner,ps:r.ps.map(p=>p.name),phase:r.phase,round:r.round,cpu:r.cpu,result:r.result}
 if(r.phase==='wait')return v
 if(r.mode==='f')return {...v,turn:r.turn,board:r.board,last:r.last}
 return {...v,turn:r.turn,log:r.log,day:r.day,out:r.out,tie:r.tie,voted:i in r.votes,count:Object.keys(r.votes).length,word:r.words[+(i===r.spy)],...(r.live?{}:{spy:r.spy,words:r.words})}
}
export function party(d,hub,net){
 const read=d.prepare('select data from rooms where id=?'),write=d.prepare('insert or replace into rooms values(?,?)')
 return (b,c)=>{
  const user=hub.member(c)
  if(!['create','join','sync','leave','start','stone','describe','vote','bet'].includes(b.a))throw '操作无效'
  const fresh=b.a==='create'
  if(!fresh&&(typeof b.id!=='string'||!/^\d{6}$/.test(b.id)))throw '请输入六位房间码'
  hub.identify(b,c)
  net.check(b.a==='describe'?'chatSend':b.a,user)
  const name=typeof b.name==='string'?b.name.trim().slice(0,16):''
  let r
  if(fresh){
   if(!['f','w','t'].includes(b.mode)||!name)throw '请选择游戏并填写昵称'
   let id
   do{id=String(randomInt(100000,1000000))}while(read.get(id))
   r={id,mode:b.mode,owner:b.key,ps:[{key:b.key,name}],live:false,cpu:['t','f'].includes(b.mode)&&b.cpu===true,round:0,phase:'wait',rev:0}
   if(r.cpu){r.ps.push({key:'cpu',name:'电脑'});if(r.mode==='t')deal(r);else start(r)}
  }else{
   r=JSON.parse(read.get(b.id)?.data||'null')
   if(!r||!['f','w','t'].includes(r.mode)||Date.now()-r.time>=86400000)throw '房间不存在或已过期'
  }
  let i=r.ps.findIndex(p=>p.key===b.key)
  if(i>=0&&!r.cpu&&r.mode==='t'&&r.live&&Date.now()>=r.until){
   const j=r.turn
   wager(r,j,{move:r.ps[j].bet===r.high?'call':'fold'})
   b.a='timeout'
  }else if(i<0){
   if(r.cpu||b.a!=='join'||!name||r.live||r.ps.length>=(r.mode==='f'?2:r.mode==='t'?6:8))throw '请先加入未满的等待房间'
   i=r.ps.push({key:b.key,name})-1;r.phase='wait';r.result=''
  }else if(['sync','join'].includes(b.a))return view(r,i)
  if(b.a==='leave'){
   if(!r.cpu&&r.mode==='t'&&r.live)throw '请在本手结束后离桌'
   r.ps.splice(i,1)
   if(r.cpu||!r.ps.length){d.prepare('delete from rooms where id=?').run(r.id);return {left:true}}
   if(b.key===r.owner)r.owner=r.ps[0].key
   r.live=false;r.phase='wait';r.result='有玩家退出，等待重新开始'
  }else if(!fresh&&b.a!=='join'&&b.a!=='timeout'){
   if(b.rev!==r.rev&&!(b.a==='vote'&&r.phase==='vote'&&b.ballot===r.round+'-'+r.day+'-'+r.tie.length))throw '房间已更新，请重试'
   if(b.a==='start'){
    if(r.owner!==b.key)throw '仅房主可以开局'
    if(r.mode==='t')deal(r);else start(r);i=r.ps.findIndex(p=>p.key===b.key)
   }else{
    if(!r.live)throw '对局尚未开始'
    if(r.mode==='f'){
     if(b.a!=='stone'||i!==r.turn)throw '请等待对手落子'
     stone(r,b.pos)
     if(r.live&&r.cpu)stone(r,bot(r.board))
    }else if(r.mode==='t'&&b.a==='bet')wager(r,i,b)
    else if(r.mode==='t')throw '操作无效'
    else if(b.a==='describe')describe(r,i,b)
    else if(b.a==='vote')vote(r,i,b)
    else throw '操作无效'
   }
  }
  if(r.mode==='t'&&r.cpu)practiceTurns(r)
  r.time=Date.now();r.rev++
  d.exec('begin immediate')
  try{
   write.run(r.id,JSON.stringify(r))
   if(r.phase==='end'&&!r.cpu)r.ps.forEach((p,j)=>{
    if(!p.key.startsWith('u:'))return
    if(r.mode==='t'){d.prepare('insert into games values(?,?,?,?)').run(p.key.slice(2),'t',Math.sign(p.net),r.time);return}
    const win=r.mode==='f'?r.winner===j:(r.winner===r.spy)===(r.spy===j)
    d.prepare('insert into games values(?,?,?,?)').run(p.key.slice(2),r.mode,r.mode==='f'&&r.winner===-1?0:win?1:-1,r.time)
   })
   d.exec('commit')
  }catch(e){d.exec('rollback');throw e}
  return b.a==='leave'?{left:true}:view(r,i)
 }
}

// Five-card strength as six base-15 digits, including all tie breakers.
const titles=['高牌','一对','两对','三条','顺子','同花','葫芦','四条','同花顺']
function five(cards){
 const ranks=cards.map(c=>c%13+2).sort((a,b)=>b-a)
 const count=x=>ranks.filter(y=>x===y).length
 const g=[...new Set(ranks)].sort((a,b)=>count(b)-count(a)||b-a)
 const flush=cards.every(c=>Math.floor(c/13)===Math.floor(cards[0]/13))
 const high=g.length===5?(g[0]-g[4]===4?g[0]:g.join()==='14,5,4,3,2'?5:0):0
 const n=count(g[0]),m=count(g[1])
 const type=flush&&high?8:n===4?7:n===3&&m===2?6:flush?5:high?4:n===3?3:n===2?m===2?2:1:0
 let score=type
 for(let i=0;i<5;i++)score=score*15+(high?(i?0:high):g[i]||0)
 return score
}
export function best7(cards){
 let best=0
 for(let i=0;i<7;i++)for(let j=i+1;j<7;j++)best=Math.max(best,five(cards.filter((_,k)=>k!==i&&k!==j)))
 return best
}
const standing=p=>!p.fold,able=p=>standing(p)&&p.stack>0
function pay(p,n){n=Math.min(n,p.stack);p.stack-=n;p.bet+=n;p.paid+=n}
export function settle(r){
 const ps=r.ps,remaining=ps.filter(standing)
 for(const p of ps){
  p.score=p.fold||remaining.length===1?0:best7([...p.cards,...r.board])
  p.award=0
 }
 let prev=0
 for(const cap of [...new Set(ps.map(p=>p.paid))].sort((a,b)=>a-b)){
  const contributors=ps.filter(p=>p.paid>=cap)
  const pot=(cap-prev)*contributors.length;prev=cap
  const eligible=contributors.filter(standing)
  if(!eligible.length){for(const p of contributors)p.award+=pot/contributors.length;continue}
  const high=Math.max(...eligible.map(p=>p.score))
  const wins=eligible.filter(p=>p.score===high)
  let odd=pot%wins.length
  for(let k=1;k<=ps.length;k++){
   const p=ps[(r.dealer+k)%ps.length]
   if(wins.includes(p))p.award+=Math.floor(pot/wins.length)+(odd-->0?1:0)
  }
 }
 for(const p of ps){p.stack+=p.award;p.net=p.award-p.paid;p.hand=p.score?titles[Math.floor(p.score/15**5)]:''}
 r.live=false;r.phase='end';r.turn=-1
 r.result=ps.filter(p=>p.net>0).map(p=>p.name+' +'+p.net).join(' · ')||'平分底池'
}
function advance(r,i){
 const ps=r.ps
 while(true){
  if(ps.filter(standing).length===1)return settle(r)
  const can=ps.filter(able)
  for(let j=1;j<=ps.length;j++){
   const k=(i+j)%ps.length,p=ps[k]
   if(able(p)&&(p.bet<r.high||can.length>1&&p.acted===null)){
    r.turn=k;r.until=Date.now()+60000;return
   }
  }
  if(r.board.length===5)return settle(r)
  r.deck.pop()
  r.board.push(...r.deck.splice(r.board.length?-1:-3))
  r.phase=({3:'翻牌',4:'转牌',5:'河牌'})[r.board.length]
  r.log.push(r.phase)
  for(const p of ps){p.bet=0;p.acted=null}
  i=r.dealer;r.high=0;r.step=20
 }
}
function deal(r){
 const n=r.ps.length
 if(r.live||n<2)throw '需要至少两人，且上一手已结束'
 const deck=Array.from({length:52},(_,i)=>i)
 for(let i=51;i>0;i--){const j=randomInt(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}
 r.dealer=((r.dealer??-1)+1)%n;r.sb=(r.dealer+(n===2?0:1))%n;r.bb=(r.sb+1)%n
 r.live=true;r.phase='翻牌前';r.round++;r.board=[];r.deck=deck;r.high=r.step=20;r.result=''
 r.log=['小盲 10 · 大盲 20']
 for(const p of r.ps)Object.assign(p,{cards:deck.splice(-2),stack:p.stack>=20?p.stack:1000,paid:0,bet:0,acted:null,fold:false,hand:'',net:0})
 pay(r.ps[r.sb],10);pay(r.ps[r.bb],20);advance(r,r.bb)
}
function canRaise(r,p){
 return r.ps.some(q=>q!==p&&able(q))&&p.stack+p.bet>r.high&&(p.acted===null||r.high-p.acted>=r.step)
}
function wager(r,i,b){
 if(i!==r.turn)throw '请等待你的回合'
 const p=r.ps[i],max=p.bet+p.stack
 let label
 if(b.move==='fold'){p.fold=true;label='弃牌'}
 else if(b.move==='call'){label=r.high===p.bet?'过牌':'跟注';pay(p,r.high-p.bet)}
 else if(b.move==='raise'){
  const t=b.to
  if(!canRaise(r,p)||!Number.isSafeInteger(t)||t>max||t<=r.high||t<r.high+r.step&&t!==max)throw '加注金额无效'
  pay(p,t-p.bet);r.step=Math.max(r.step,t-r.high);r.high=t;label='加注至'
 }else throw '操作无效'
 p.acted=r.high
 r.log.push(p.name+' '+(p.stack===0?'全下':label)+(p.fold||label==='过牌'?'':' '+p.bet))
 advance(r,i)
}
function pokerView(r,i){
 const me=r.ps[i],end=r.phase==='end',turn=r.live&&r.turn===i
 return {mode:'t',cpu:r.cpu,current:r.cpu?titles[strength([...me.cards,...r.board])]:'',id:r.id,rev:r.rev,round:r.round,phase:r.phase,result:r.result,host:r.owner===me.key,me:i,turn:r.turn,until:r.until,
 ps:r.ps.map(p=>p.name),dealer:r.dealer,sb:r.sb,bb:r.bb,board:r.board||[],log:r.log||[],
 pot:r.ps.reduce((s,p)=>s+(p.paid||0),0),call:turn?Math.min(me.stack,r.high-me.bet):0,
 min:r.high+r.step,max:me.stack+me.bet,raise:turn&&canRaise(r,me),
 seats:r.ps.map((p,j)=>({stack:p.stack??1000,bet:p.bet,fold:p.fold,net:p.net,hand:p.hand,
 cards:r.phase==='wait'?[]:j===i||end&&p.score?p.cards:[]}))}
}
function strength(cards){
 if(cards.length===2)return cards[0]%13===cards[1]%13?1:0
 let score=0
 for(let mask=1;mask<1<<cards.length;mask++){
  const pick=cards.filter((_,k)=>mask&(1<<k))
  if(pick.length===5)score=Math.max(score,five(pick))
 }
 return Math.floor(score/15**5)
}
function practiceMove(cards,board,stack,due,min,raise){
 const rank=strength([...cards,...board])
 const strong=rank>=2||(!board.length&&rank===1)
 const roll=randomInt(100)
 if(due>0&&!strong&&roll<(due>=stack?65:due>60?42:due>20?16:0))return {move:'fold'}
 if(raise&&min<=stack&&min<=80&&roll>(strong?62:rank?80:94))return {move:'raise',to:min}
 return {move:'call'}
}
function practiceTurns(r){
 while(r.live&&r.turn===1){
  const p=r.ps[1]
  wager(r,1,practiceMove(p.cards,r.board,p.stack,r.high-p.bet,r.high+r.step,canRaise(r,p)))
 }
}
