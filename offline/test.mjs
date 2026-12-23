import {move,pick} from './engine.mjs'
import assert from 'node:assert/strict'
for(let n=2;n<=6;n++)for(let j=0;j<30;j++){
let r={ps:Array.from({length:n},(_,key)=>({key,h:[],wins:0,name:String(key)}))}
move(r,{a:'start',key:0})
for(let t=0;t<5000&&r.live;t++){
let key=r.turn,cards=pick(r.ps[key].h,r.last)
move(r,{a:cards?'play':'pass',key,cards})
let a=r.ps.flatMap(x=>x.h).concat(r.d)
assert.equal(new Set(a).size,a.length)
}
assert(!r.live)
}
console.log('150 games passed')
