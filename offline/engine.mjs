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
export function move(r,b){
 let ps=r.ps,i=ps.findIndex(x=>x.key===b.key),a=b.a
 if(a==='join'&&i<0){
 if(r.live||ps.length>=6)throw '牌局已开始或房间已满'
 let name=String(b.name||'').trim().slice(0,10)
 if(!name||ps.some(x=>x.name===name))throw '请换一个昵称'
 ps.push({name,key:b.key,h:[],wins:0});return
 }
 if(i<0)throw '请重新加入'
 if(a==='join'||a==='sync')return
 if(b.rev!==r.rev)throw '牌桌已更新'
 if(a==='leave'){ps.splice(i,1);r.live=false;r.win=null;r.log='有人退出，本局结束';return}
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
