import {DatabaseSync} from 'node:sqlite'
import {players} from './players.mjs'
import {network} from './network.mjs'
import {community} from './community.mjs'
import {party,score,bot} from './party.mjs'
import assert from 'node:assert/strict'
const d=new DatabaseSync(':memory:')
d.exec('create table rooms(id text primary key,data text)')
const hub=players(d),net=network(d,hub,community(d,hub)),play=party(d,hub,net)
const people=Array.from({length:9},(_,j)=>{
 let c
 const p=hub.account({a:'register',name:'玩家'+j,icon:'⚽'},'',t=>c=t)
 return {c,id:p.me.id}
})
let v={}
const act=(i,a,b={})=>v=play({id:v.id,rev:v.rev,a,...b},people[i].c)
const raw=()=>JSON.parse(d.prepare('select data from rooms where id=?').get(v.id).data)
act(0,'create',{mode:'f'});act(1,'join')
assert.throws(()=>act(2,'join'));assert.throws(()=>act(1,'start'))
act(0,'start');assert.throws(()=>act(1,'stone',{pos:0}));assert.throws(()=>act(0,'stone',{pos:225}))
for(let j=0;j<4;j++){act(0,'stone',{pos:j});assert.throws(()=>act(1,'stone',{pos:j}));act(1,'stone',{pos:15+j})}
act(0,'stone',{pos:4});assert.equal(v.phase,'end')
assert.equal(d.prepare('select count(*) n from games').get().n,2)
act(0,'start');assert.equal(v.me,1);act(1,'leave')
act(0,'create',{mode:'f',cpu:true});act(0,'stone',{pos:112})
assert.equal(v.board.filter(Boolean).length,2);assert.equal(v.turn,0)
for(const step of [1,14,15,16]){
 const arr=Array(225).fill(0)
 for(let k=0;k<4;k++)arr[7+k*step]=1
 assert.equal(score(arr,7+4*step,1),5)
 assert.equal(score(arr,bot(arr),1),5)
}
const edge=Array(225).fill(0);edge.fill(1,12,16);assert.equal(score(edge,16,1),2)
act(0,'create',{mode:'w'})
for(let j=1;j<4;j++)act(j,'join')
act(0,'start');const {spy,words}=raw()
for(let i=0;i<4;i++){
 const x=act(i,'sync');assert.equal(x.word,words[+(i===spy)])
 for(const field of ['spy','words','votes','owner'])assert.ok(!(field in x))
 assert.ok(!JSON.stringify(x).includes(people[i].id))
}
assert.throws(()=>act(4,'sync'));assert.throws(()=>act(4,'join'))
assert.throws(()=>act(1,'describe',{text:'test'}))
assert.throws(()=>act(0,'describe',{text:v.word===words[+(spy===0)]?v.word:words[+(spy===0)]}))
for(let j=0;j<4;j++)act(j,'describe',{text:'我的描述'})
assert.throws(()=>act(0,'vote',{target:0}))
for(let j=0;j<4;j++)act(j,'vote',{target:(j+1)%4})
assert.equal(v.tie.length,4)
for(let j=0;j<4;j++)act(j,'vote',{target:j===spy?(spy+1)%4:spy})
assert.equal(v.result,'平民获胜')
assert.equal(v.spy,spy)
assert.equal(d.prepare("select count(*) n from games where mode='w' and score=1").get().n,3)
act(0,'start')
for(let k=0;k<2;k++){
 const alive=[0,1,2,3].filter(j=>!v.out.includes(j))
 for(const j of alive)act(j,'describe',{text:'描述'})
 const target=alive.find(j=>j!==raw().spy)
 for(const j of alive)act(j,'vote',{target:j===target?raw().spy:target})
}
assert.equal(v.result,'卧底获胜')
act(0,'create',{mode:'w'})
for(let j=1;j<8;j++)act(j,'join')
assert.throws(()=>act(8,'join'))
hub.admin({a:'config',notice:'',pause:['w','f']})
assert.throws(()=>act(0,'start'));assert.throws(()=>act(0,'create',{mode:'f'}))
console.log('五子棋、电脑防守、卧底发词、平票、双阵营胜负、人数和维护检查通过')
import {best7,settle} from './party.mjs'
assert.ok(best7([8,9,10,11,12,15,17])>best7([0,13,26,39,8,9,10]))
assert.equal(Math.floor(best7([12,0,14,28,42,7,22])/15**5),4)
let side={board:[0,16,32,47,11],ps:[[12,25],[10,23],[9,22]].map((cards,i)=>({cards,stack:0,paid:100+i*100})),dealer:0}
settle(side);assert.deepEqual(side.ps.map(p=>p.stack),[300,200,100])
side.board=[8,9,10,11,12];side.ps.forEach(p=>{p.stack=0;p.paid=55});side.ps[2].fold=true
settle(side);assert.deepEqual(side.ps.map(p=>p.stack),[82,83,0])
for(let n=2;n<=6;n++){
 act(0,'create',{mode:'t'})
 for(let j=1;j<n;j++)act(j,'join')
 act(0,'start')
 assert.equal(v.turn,n===2?0:3%n)
 assert.equal(v.seats[1].cards.length,0)
 assert.ok(!v.deck&&!v.ps[0].key)
 assert.throws(()=>act((v.turn+1)%n,'bet',{move:'call'}))
 assert.throws(()=>act(v.turn,'bet',{move:'raise',to:21}))
 for(let hand=0;hand<30;hand++){
  if(hand)act(0,'start')
  const sum=raw().ps.reduce((a,p)=>a+p.paid+p.stack,0)
  for(let k=0;v.phase!=='end';k++){
   assert.ok(k<150)
   const i=v.turn
   act(i,'sync')
   const move=hand===0?'call':hand===1?'fold':v.raise&&k%3===0?'raise':'call'
   act(i,'bet',{move,to:Math.min(v.max,v.min+hand*3)})
  }
  if(!hand)assert.equal(v.board.length,5)
  assert.equal(v.seats.reduce((a,p)=>a+p.stack,0),sum)
 }
}
console.log('Holdem 2–6, privacy, split pots, side pots, chip conservation PASS')
act(0,'create',{mode:'t'});act(1,'join');act(0,'start')
const expire=()=>d.prepare('update rooms set data=? where id=?').run(JSON.stringify({...raw(),until:1}),v.id)
expire();act(1,'sync');assert.equal(v.phase,'end');assert.equal(v.seats[0].fold,true)
act(0,'start');act(v.turn,'bet',{move:'call'});expire();act(0,'sync');assert.equal(v.phase,'翻牌')
act(v.turn,'bet',{move:'raise',to:v.seats[v.turn].stack})
act(v.turn,'bet',{move:'call'});assert.equal(v.phase,'end');assert.equal(v.board.length,5)
assert.ok(v.seats.every(s=>s.cards.length===2))
console.log('Timeout, all-in and showdown PASS')
const games=()=>d.prepare('select count(*) n from games').get().n
const beforePractice=games()
act(0,'create',{mode:'t',cpu:true})
assert.equal(v.cpu,true);expire();act(0,'sync');assert.equal(v.phase,'翻牌前')
for(let h=0;h<60;h++){
 if(h)act(0,'start')
 assert.throws(()=>act(1,'join'))
 for(let k=0;v.phase!=='end';k++){
  assert.ok(k<20);assert.equal(v.turn,0);assert.ok(v.current)
  assert.deepEqual(v.seats[1].cards,[])
  act(0,'bet',{move:h%3===0?'fold':h%3===1&&v.raise?'raise':'call',to:v.max})
 }
 assert.throws(()=>act(1,'join'))
}
assert.equal(games(),beforePractice)
act(0,'start');act(0,'leave');assert.ok(v.left)
console.log('Practice PASS')
