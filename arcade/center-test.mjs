import {DatabaseSync} from 'node:sqlite'
import {players} from './players.mjs'
import assert from 'node:assert/strict'
const d=new DatabaseSync(':memory:'),h=players(d)
function player(name){
 let c=''
 const call=(a,data={})=>h.account({a,...data},c,t=>c=t)
 const {me,card}=call('register',{name,icon:'⚽'})
 assert.ok(card.joined)
 return {call,id:me.id}
}
const a=player('甲'),b=player('乙')
a.call('edit',{bio:'测试',name:'Max',icon:'🚲'})
assert.throws(()=>a.call('edit',{bio:'a'.repeat(81),name:'x',icon:'⚽'}))
for(const mode of ['g','s','d'])d.prepare('insert into games values(?,?,1,1)').run(a.id,mode)
const {card}=b.call('card',{id:a.id})
assert.equal(card.bio,'测试')
assert.equal(card.xp,45)
assert.equal(card.badges.length,3)
assert.deepEqual(Object.keys(card).sort(),['badges','bio','icon','id','joined','level','n','name','wins','xp'])
assert.equal(a.call('add',{id:b.id}).friends[0].online,undefined)
assert.equal(b.call('add',{id:a.id}).friends[0].online,true)
a.call('logout')
assert.equal(b.call('state').friends[0].online,false)
assert.ok(!a.call('card',{id:b.id}).card)
d.prepare('update players set blocked=1 where id=?').run(a.id)
assert.throws(()=>b.call('card',{id:a.id}))
console.log('个人中心通过')
