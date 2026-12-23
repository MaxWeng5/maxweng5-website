import {move} from './game.mjs'
import assert from 'node:assert/strict'
for(let n=2;n<=6;n++)for(let i=0;i<n;i++)for(let left=0;left<=n+1;left++){
 const ps=Array.from({length:n},(_,key)=>({key,name:String(key),wins:0,h:[key,key+6,key+12]}))
 const r={ps,live:true,turn:i,d:Array.from({length:left},(_,k)=>k+30)}
 for(let round=0;round<2;round++){
 const expected=ps.map(p=>p.h.slice()),d=r.d.slice()
 move(r,{key:i,a:'play',cards:[expected[i].shift()]})
 for(let j=1;j<n;j++)move(r,{key:(i+j)%n,a:'pass'})
 for(let j=0;j<n&&d.length;j++)expected[(i+j)%n].push(d.pop())
 assert.deepEqual(ps.map(p=>p.h),expected);assert.deepEqual(r.d,d);assert.equal(r.turn,i)
 }
 assert.equal(r.d.length,0)
}
console.log('2-6 人补牌与空堆测试通过')
