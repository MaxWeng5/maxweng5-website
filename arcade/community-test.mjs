import {DatabaseSync} from 'node:sqlite'
import {players} from './players.mjs'
import {community} from './community.mjs'
import assert from 'node:assert/strict'
import {Script} from 'node:vm'
import {readFileSync} from 'node:fs'
for(const file of ['index.html','admin.html'])for(const match of readFileSync(file,'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(match[1])
const d=new DatabaseSync(':memory:'),hub=players(d),wall=community(d,hub)
function make(name){
 let session
 const {me}=hub.account({a:'register',name,icon:'⚽'},'',t=>session=t)
 return {me,call:(a,b={})=>wall.handle({a,...b},session),bind:()=>d.prepare('insert into emails values(?,?)').run(name+'@example.com',me.id)}
}
const a=make('A'),b=make('B')
assert.throws(()=>wall.handle({a:'feed'},''))
assert.throws(()=>a.call('post',{text:'x',category:'日常'}))
a.bind();b.bind()
const {id}=a.call('post',{text:'<a> Hi',category:'约局'})
assert.throws(()=>a.call('post',{text:'x',category:'日常'}))
assert(!JSON.stringify(b.call('feed')).includes('example.com'))
assert.equal(b.call('feed',{category:'约局'}).rows[0].body,'<a> Hi')
assert.equal(b.call('like',{id,liked:true}).likes,1)
assert.equal(b.call('like',{id,liked:true}).likes,1)
assert.throws(()=>b.call('delete',{id}))
b.call('reply',{text:'好',id})
assert.equal(a.call('comments',{id}).rows[0].body,'好')
wall.moderate({a:'moderate',id,hidden:true})
assert.equal(a.call('feed').rows.length,0)
assert.throws(()=>b.call('comments',{id}))
wall.moderate({a:'moderate',id,hidden:false})
d.prepare('update players set blocked=1 where id=?').run(b.me.id)
assert.throws(()=>b.call('feed'))
assert.equal(a.call('comments',{id}).rows.length,0)
a.call('delete',{id})
assert.equal(wall.moderate({}).rows.length,0)
console.log('Community and moderation PASS')
const guest=make('C')
assert.throws(()=>guest.call('say',{text:'hi'}))
assert.equal(guest.call('messages').bound,false)
const send=a.call('say',{text:'你好！⚽'})
const mid=send.rows[0].id
assert(send.rows[0].mine)
assert.equal(guest.call('messages').rows[0].mine,0)
assert.throws(()=>a.call('say',{text:'again'}))
assert.throws(()=>guest.call('recall',{id:mid}))
assert.throws(()=>a.call('delete',{id:mid}))
assert.equal(a.call('feed').rows.length,0)
wall.moderate({a:'moderate',id:mid,hidden:true})
assert.equal(guest.call('messages').rows.length,0)
wall.moderate({a:'moderate',id:mid,hidden:false})
assert.equal(a.call('recall',{id:mid}).rows.length,0)
for(let i=0;i<60;i++)d.prepare("insert into wall(uid,body,stamp,category) values(?,?,?,'群聊')").run(a.me.id,String(i),i)
const recent=a.call('messages')
assert.equal(recent.rows.length,50)
assert.equal(recent.rows[0].body,'10')
assert.equal(a.call('messages',{limit:100}).rows.length,60)
assert.throws(()=>a.call('recall',{id:recent.rows[0].id}))
console.log('Group chat PASS')
