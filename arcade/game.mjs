function shuffle(d){
 for(let j=d.length-1;j>0;j--){let k=crypto.getRandomValues(new Uint32Array(1))[0]%(j+1);[d[j],d[k]]=[d[k],d[j]]}
}
export function shape(cards,last){
 let a=cards.filter(x=>x<52).map(x=>x>>2).sort((x,y)=>x-y),n=cards.length
 if(!a.length)return n===2?{t:'炸弹',v:13,n}:null
 let v=a[0],m=a.at(-1)
 if(m===v&&n<=4)return {t:['','单张','对子','炸弹','炸弹'][n],v,n}
 if(n>=3&&m<12&&m-v<n&&new Set(a).size===a.length){
 let low=Math.max(0,m-n+1),high=Math.min(v,12-n),want=last?.v+1
 return {t:'顺子',v:want>=low&&want<=high?want:low,n}
 }
}
export function legal(p,l){
 if(!p)return false
 if(!l)return true
 if(p.t==='炸弹')return l.t!=='炸弹'||p.v===13&&l.v!==13||l.v!==13&&(p.n>l.n||p.n===l.n&&p.v>l.v)
 return p.t===l.t&&p.n===l.n&&p.v>l.v&&(p.v===l.v+1||p.v===12)
}
export const games={g:'干瞪眼',d:'斗地主',s:'双扣'}
export const size={g:6,d:3,s:4}
export function rank(x){let y=x%54;return y<52?y>>2:y-39}
export function order(a,b){return rank(a)-rank(b)||a-b}
function groups(cards){
 let a=Array.from({length:15},()=>[])
 for(let c of cards)a[rank(c)].push(c)
 return a
}
export function hand(cards,mode,last){
 if(!cards.length)return
 if(!mode||mode==='g')return shape(cards,last)
 const a=groups(cards).map(g=>g.length),n=cards.length,s=mode==='s',k=a.map((x,i)=>i).filter(i=>a[i]),v=k[0]
 const p=(t,vv=v,bomb=0)=>({t,v:vv,n,bomb})
 if(v>=13&&(!s&&n===2||s&&n>=3))return p(s?n===4?'四王炸':'三王炸':'火箭',15,n===3?6:10)
 if(k.length===1)return n>=4?p('炸弹',v,n):p(['','单张','对子','三张'][n])
 if(k.at(-1)<12&&k.at(-1)-v===k.length-1&&k.every(i=>a[i]===a[v])&&k.length>=[0,5,3,2][a[v]])return p(['','顺子','连对','连三'][a[v]])
 if(s)return
 let four=a.indexOf(4)
 if(four>=0){
 if(n===6)return p('四带二',four)
 if(n===8&&k.filter(i=>a[i]===2).length===2)return p('四带两对',four)
 }
 for(let w of [1,2]){
 let m=n/(3+w)
 if(!Number.isInteger(m))continue
 for(let i=0;i+m<=(m===1?13:12);i++){
 if(!a.slice(i,i+m).every(x=>x===3))continue
 let rest=k.filter(j=>j<i||j>=i+m)
 if(w===2&&!rest.every(j=>a[j]===2))continue
 let h=p((m===1?'三带':'飞机带')+(w===1?'单':'对'),i)
 if(!last||last.t===h.t&&last.n===n&&i>last.v)return h
 }
 }
}
export function beats(p,l,mode){
 if(!mode||mode==='g')return legal(p,l)
 if(!p||!l)return !!p
 if(p.bomb||l.bomb)return p.bomb>l.bomb||p.bomb===l.bomb&&p.v>l.v
 return p.t===l.t&&p.n===l.n&&p.v>l.v
}
function deal(r,first){
 let s=r.mode==='s',deck=Array.from({length:s?108:54},(_,i)=>i)
 shuffle(deck)
 r.ps.forEach(x=>x.h=deck.splice(0,s?27:17))
 Object.assign(r,{turn:first,d:deck,live:true,bidding:!s,high:0,bids:[],boss:null,last:null,win:null,result:null,finish:[],passes:0,log:r.ps[first].name+(s?' 先出牌':' 先叫分')})
}
function extra(r,b,i){
 let ps=r.ps,x=ps[i],s=r.mode==='s',a=b.a
 if(a==='start'){
 if(i||r.live||ps.length!==size[r.mode])throw '请等玩家到齐后由房主开局'
 deal(r,r.win??Math.floor(Math.random()*ps.length));return
 }
 if(!r.live||r.turn!==i)throw '还没轮到你'
 if(r.bidding){
 let score=b.bid
 if(a!=='bid'||![0,1,2,3].includes(score)||score&&score<=r.high)throw '请重新叫分'
 r.bids[i]=score;r.log=x.name+(score?' 叫 '+score+' 分':' 不叫')
 if(score){r.high=score;r.boss=i}
 r.turn=(i+1)%3
 if(score===3||r.bids.filter(Number.isInteger).length===3){
 if(!r.high){deal(r,r.turn);r.log='无人叫分，已重新发牌';return}
 r.bidding=false;r.turn=r.boss;ps[r.boss].h.push(...r.d);r.log=ps[r.boss].name+' 当地主'
 }
 return
 }
 if(a==='play'){
 let c=b.cards
 if(!Array.isArray(c)||!c.length||new Set(c).size!==c.length||!c.every(y=>x.h.includes(y)))throw '请选择自己的手牌'
 let p=hand(c,r.mode,r.last)
 if(!beats(p,r.last,r.mode))throw '牌型不符或点数不够大'
 x.h=x.h.filter(y=>!c.includes(y));r.last={...p,c:c.sort(order),i};r.passes=0;r.log=x.name+' · '+p.t
 if(!x.h.length){
 let f=r.finish;f.push(i)
 let team=f[0]%2
 if(!s||f.length===3||f.length===2&&team===i%2){
 r.live=false;r.win=f[0]
 let tie=s&&f.length===3&&i%2!==team
 r.result=s?tie?'平扣 · 平局':(team?'蓝队':'金队')+(f.length===2?'双扣':'单扣'):(i===r.boss?'地主获胜':'农民获胜')
 ps.forEach((y,j)=>{if(!tie&&(s?j%2===team:(i===r.boss)===(j===r.boss)))y.wins++})
 return
 }
 }
 }else if(a==='pass'&&r.last){
 r.log=x.name+' 过牌'
 let leader=r.last.i
 if(++r.passes>=ps.filter((y,j)=>j!==leader&&y.h.length).length){
 let wind=!ps[leader].h.length
 r.turn=wind?(leader+2)%4:leader;r.last=null;r.passes=0
 r.log=ps[r.turn].name+(wind?' 接风':' 重新出牌');return
 }
 }else throw '请先出牌'
 do{r.turn=(r.turn+1)%ps.length}while(!ps[r.turn].h.length)
}

export function move(r,b){
 let ps=r.ps,i=ps.findIndex(x=>x.key===b.key),a=b.a
 if(a==='join'&&i<0){
 if(r.live||ps.length>=size[r.mode||"g"])throw '牌局已开始或房间已满'
 let name=String(b.name||'').trim().slice(0,10)
 if(!name||ps.some(x=>x.name===name))throw '请换一个昵称'
 ps.push({name,key:b.key,h:[],wins:0});return
 }
 if(i<0)throw '请重新加入'
 if(a==='join'||a==='sync')return
 if(b.rev!==r.rev)throw '牌桌已更新'
 if(a==="leave"){Object.assign(r,{result:null,boss:null,bidding:false,last:null,finish:[],bids:[]});ps.splice(i,1);r.live=false;r.win=null;r.log='有人退出，本局结束';return}
 if(r.mode==='s'||r.mode==='d')return extra(r,b,i)
 if(a==='start'&&i===0&&!r.live&&ps.length>=2){
 let d=Array.from({length:54},(_,j)=>j)
 shuffle(d)
 let turn=r.win??0
 ps.forEach((x,j)=>x.h=d.splice(0,5+(j===turn?1:0)))
 Object.assign(r,{d,turn,live:true,win:null,last:null,log:ps[turn].name+' 先出牌'});return
 }
 if(!r.live||r.turn!==i)throw '还没轮到你'
 let x=ps[i],c=b.cards,l=r.last
 if(a==='play'){
 if(!Array.isArray(c)||!c.length||new Set(c).size!==c.length||!c.every(y=>x.h.includes(y)))throw '请选择手牌'
 let p=shape(c,l)
 if(!legal(p,l))throw '这手牌不符合规则'
 x.h=x.h.filter(y=>!c.includes(y));r.last={...p,c,i};r.log=x.name+' · '+p.t
 if(!x.h.length){r.win=i;r.live=false;x.wins++;return}
 }else if(a==='pass'&&l)r.log=x.name+' 过牌'
 else throw '请先出牌'
 r.turn=(i+1)%ps.length
 if(r.last.i===r.turn){
 r.last=null
 const count=Math.min(ps.length,r.d.length)
 for(let offset=0;offset<count;offset++){
   ps[(r.turn+offset)%ps.length].h.push(r.d.pop())
 }
 r.log=(count===ps.length?'每人补一张':count?'前 '+count+' 人各补一张':'')+(r.d.length?'':(count?' · ':'')+'牌堆已空，只打手牌')+' · '+ps[r.turn].name+' 领出' 

 }
}
export async function api(req,db){
 try{
 if(req.method!=='POST'||req.headers.get('content-type')!=='application/json')throw '请求无效'
 let b=await req.json(),id=b.id,fresh=b.a==='create'
 if(!/^(?:[a-f0-9-]{36}|u:[a-f0-9]{10})$/.test(b.key))throw '身份无效'
 if(fresh){id=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);b.a='join'}
 if(!/^\d{6}$/.test(id))throw '请输入六位房间码'
 let old=fresh?null:await db.prepare('select data from rooms where id=?').bind(id).first('data')
 if(!fresh&&!old)throw '房间不存在'
 let r=old?JSON.parse(old):{ps:[],rev:0,mode:["d","s"].includes(b.mode)?b.mode:"g"}
 if(!fresh&&(!r.ps.length||Date.now()-r.time>86400000))throw '房间已关闭'
 move(r,b)
 if(b.a!=='sync'){
 r.rev++;r.time=Date.now()
 let data=JSON.stringify(r)
 let q=fresh?db.prepare('insert or ignore into rooms values(?,?)').bind(id,data):db.prepare('update rooms set data=? where id=? and data=?').bind(data,id,old)
 if(!(await q.run()).meta.changes)throw '牌桌已更新，请重试'
 }
 let me=r.ps.findIndex(x=>x.key===b.key)
 return Response.json({ ...r,id,me,bottom:r.mode==='d'&&!r.bidding&&r.boss!=null?r.d:undefined,d:r.d?.length,ps:r.ps.map(({name,h,wins},j)=>({name,wins,n:h.length,h:j===me?h:undefined}))},{headers:{'Cache-Control':'no-store'}})
 }catch(e){return Response.json({error:typeof e==='string'?e:'连接异常，请重试'})}
}
export function pick(h,last){
 const ranks=Array.from({length:14},()=>[])
 for(let c of h)ranks[c>>2].push(c)
 const w=ranks[13]
 let best=null,score=-Infinity
 function consider(c){
 let p=shape(c,last)
 if(!legal(p,last))return
 let left=h.length-c.length
 let value=left===0?10000:c.length*7-p.v*.36-c.filter(x=>x>=52).length*4-(last&&p.t==='炸弹'?40:0)
 if(left===1&&w.some(x=>!c.includes(x)))value-=50
 if(value>score){score=value;best=c}
 }
 if(w.length===2)consider(w)
 for(let i=0;i<13;i++){
 let b=ranks[i]
 for(let k=1;k<=b.length;k++)for(let j=0;j<=w.length&&k+j<=4;j++)consider([...b.slice(0,k),...w.slice(0,j)])
 let c=[],j=0
 for(let a=i;a<12;a++){
 if(ranks[a].length)c.push(ranks[a][0])
 else if(j<w.length)c.push(w[j++])
 else break
 if(c.length>=3)consider([...c])
 }
 }
 return best
}
export function suggest(h,l,m){
 if(m==='g')return pick(h,l)
 const g=groups(h),opts=[]
 function add(c){let p=hand(c,m,l);if(beats(p,l,m))opts.push([c,(h.length===c.length?1000:0)+c.length*5-p.v-(p.bomb?45:0)])}
 add(h.slice())
 for(let i=0;i<15;i++){
 for(let j=1;j<=g[i].length;j++)add(g[i].slice(0,j))
 for(let j=1;j<=3;j++){
 let body=[]
 for(let k=i;k<15&&g[k].length>=j;k++){
 if(k>i&&k>=12)break
 body.push(...g[k].slice(0,j))
 if(k>i)add(body.slice())
 if(m==='d'&&j===3){
 let rest=g.filter((_,x)=>x<i||x>k),n=k-i+1
 for(let w of [1,2]){
 let wings=w===1?rest.flat().slice(0,n):rest.filter(a=>a.length>=2).slice(0,n).flatMap(a=>a.slice(0,2))
 if(wings.length===w*n)add([...body,...wings])
 }
 }
 }
 }
 }
 let jokers=[...g[13],...g[14]]
 if(jokers.length>=2)add(jokers)
 if(m==='d')for(let a of g.filter(x=>x.length===4)){
 let others=g.filter(x=>x!==a)
 add([...a,...others.flat().slice(0,2)])
 add([...a,...others.filter(x=>x.length>=2).slice(0,2).flatMap(x=>x.slice(0,2))])
 }
 return opts.sort((a,b)=>b[1]-a[1])[0]?.[0]
}
