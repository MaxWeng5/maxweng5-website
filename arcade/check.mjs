import assert from 'node:assert/strict'
import {move,hand,beats,suggest,size,rank} from './game.mjs'
let classify=(v,m='d')=>hand(v.map((k,i)=>k===13?52:k===14?53:k*4+v.slice(0,i).filter(j=>j===k).length),m)?.t
for(let [v,t] of [[[0,1,2,3,4],'顺子'],[[8,9,10,11,12],undefined],[[0,0,1,1,2,2],'连对'],[[1,1,1,2,2,2,3,4],'飞机带单'],[[1,1,1,2,2,2,3,3,4,4],'飞机带对'],[[3,3,3,3,1,2],'四带二'],[[13,14],'火箭']])assert.equal(classify(v),t)
assert(beats(hand([52,53,106,107],'s'),hand([0,1,2,3,54,55,56,57],'s'),'s'))
const create=mode=>({mode,ps:Array.from({length:size[mode]},(_,key)=>({key,name:String(key),wins:0,h:[]}))})
const act=(q,a,cards,bid)=>move(q,{key:a==='start'?0:q.turn,a,cards,bid})
let q=create('d');act(q,'start');for(let i=0;i<3;i++)act(q,'bid',null,0)
assert(q.bidding);act(q,'bid',null,1);assert.throws(()=>act(q,'bid',null,1));act(q,'bid',null,3);assert.equal(q.ps[q.turn].h.length,20)
q=create('s');act(q,'start');q.turn=0;q.ps[0].h=[0];act(q,'play',[0]);for(let i=0;i<3;i++)act(q,'pass');assert.equal(q.turn,2);assert(!q.last)
let summary={}
for(let mode of ['d','s'])for(let k=0;k<Number(process.argv[2]||2);k++){
 q=create(mode);act(q,'start')
 assert.equal(new Set(q.ps.flatMap(x=>x.h).concat(q.d)).size,mode==='s'?108:54)
 if(mode==='d')for(let i=0;i<3;i++)act(q,'bid',null,i===1?2:0)
 for(let t=0;q.live&&t<600;t++){
 let h=q.ps[q.turn].h,c=suggest(h,q.last,mode)
 act(q,c?'play':'pass',c)
 }
 assert(!q.live);summary[q.result]=(summary[q.result]||0)+1
 assert.equal(q.ps.reduce((n,x)=>n+x.wins,0),q.result.includes('平局')?0:q.result.includes('地主')?1:2)
 act(q,'start');assert(q.live&&!q.last&&!q.finish.length)
}
console.log(summary)
