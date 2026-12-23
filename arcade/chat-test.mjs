import {roomChat} from './chat.mjs'
import {players} from './players.mjs'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
db.exec('create table rooms(id text primary key,data text not null)')
const hub=players(db)
let now=Date.now(),cookie=''
const chat=roomChat(db,()=>now)
const {me}=hub.account({a:'register',name:'Max',icon:'⚽'},'',x=>cookie=x)
const id='123456',key='a'.repeat(36),third='c'.repeat(36)
const r={time:now,live:true,rev:3,ps:[{key,name:'游客',h:[1]},{key:'u:'+me.id,name:'Max',h:[2]}]}
const save=()=>db.prepare('insert or replace into rooms values(?,?)').run(id,JSON.stringify(r))
save()
const post=(text,opts={},c='')=>{
 const b={id,key,a:text===null?'chatRead':'chatSend',text,...opts}
 hub.identify(b,c)
 return chat.handle(b)
}
assert.throws(()=>post('   '))
assert.throws(()=>post('x'.repeat(161)))
const msg=post('来一局！🎴',{name:'冒名'}).items[0]
assert.equal(msg.name,'游客')
assert.throws(()=>post('太快'))
assert.throws(()=>post(null,{key:third}))
assert.throws(()=>post(null,{id:'456789'}))
assert.throws(()=>post(null,{key:'u:'+me.id}))
const got=post(null,{},cookie)
assert(!got.items[0].mine);assert.equal(got.items[0].text,msg.text)
assert(!JSON.stringify(got).includes(key))
assert.equal(post(null,{after:msg.id}).items.length,0)
assert.equal(post('<img>',{},cookie).items[1].name,'Max')
assert.deepEqual(JSON.parse(db.prepare('select data from rooms').get().data),r)
r.ps.push({key:third,name:'新玩家'});save()
assert.equal(post(null,{key:third}).items.length,0)
for(let i=0;i<55;i++){now+=1050;post(String(i))}
assert.equal(post(null,{key:third}).items.length,50)
r.ps.shift();save()
assert.throws(()=>post(null))
now+=3600001
assert.equal(post(null,{},cookie).items.length,0)
post('test',{},cookie);chat.clear(id)
assert.equal(post(null,{},cookie).items.length,0)
console.log('Room chat PASS')
