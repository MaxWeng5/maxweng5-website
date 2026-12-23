import {DatabaseSync} from 'node:sqlite'
import {players} from './players.mjs'
import {api,pick} from './game.mjs'
import assert from 'node:assert/strict'
import {Script} from 'node:vm'
import {readFileSync} from 'node:fs'
new Script(readFileSync('admin.html','utf8').split('<script>')[1].split('</script>')[0])
const d=new DatabaseSync(':memory:')
d.exec('create table rooms(id text primary key,data text not null)')
const h=players(d),db={prepare(q){return {bind(...args){return {first:()=>d.prepare(q).get(...args)?.data,run:()=>h.write(q,args)}}}}}
function make(name){
 let c=''
 const call=(a='state',extra={})=>h.account({a,...extra},c,t=>c=t)
 const {me,key}=call('register',{name,icon:'⚽'})
 call('logout');assert.equal(call('login',{key}).me.id,me.id)
 return {call,id:me.id,async play(a,b={}){
  const body={a,...b};h.identify(body,c)
  const r=await (await api(new Request('https://play.maxweng5.com/table',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),db)).json()
  assert(!r.error,r.error);return r
 }}
}
const a=make('A'),b=make('B')
a.call('add',{id:b.id})
const {id}=await a.play('create',{mode:'g'})
assert.throws(()=>a.call('invite',{id:b.id,room:id}))
b.call('add',{id:a.id})
a.call('invite',{id:b.id,room:id});assert.equal(b.call().friends[0].room,id)
let r=await b.play('join',{id})
assert(!JSON.stringify(r).includes('u:'))
h.admin({a:'config',notice:'Hi',pause:['g']})
await assert.rejects(a.play('start',{id,rev:r.rev}))
h.admin({a:'config',notice:'',pause:[]})
r=await a.play('start',{id,rev:r.rev})
for(let i=0;i<60;i++){
 r=await a.play('play',{id,rev:r.rev,cards:pick(r.ps[0].h,null)})
 if(!r.live)break
 await b.play('pass',{id,rev:r.rev})
 r=await a.play('sync',{id})

}
assert.equal(a.call().stats.wins,1);assert.equal(b.call().stats.n,1)
const room=h.admin({}).rooms[0]
assert(!JSON.stringify(room).includes('key'))
h.admin({a:'block',id:b.id,blocked:true});await assert.rejects(b.play('sync',{id}))
assert.throws(()=>h.admin({...room,a:'close',rev:0}))
h.admin({...room,a:'close'});assert.equal(h.admin({}).rooms.length,0)
assert.throws(()=>h.identify({key:'u:'+a.id},''))
console.log('Accounts, invitations, stats and moderation PASS')
const {mailer}=await import('./mail.mjs')
let now=0,code,session=''
const deliver=mailer('mock',async(url,opts)=>{code=JSON.parse(opts.body).text.match(/\d{6}/)[0];return {ok:true}},()=>now)
const use=(action,email,challenge,value)=>h.emailAccount({a:action,email,challenge,code:value},session,t=>session=t,deliver,'local')
const email='name@example.com'
const first=await use('sendCode',email)
await assert.rejects(use('sendCode',email))
await assert.rejects(use('verifyCode',email,first.challenge,'000000'))
const logged=await use('verifyCode',email,first.challenge,code)
assert(logged.bound)
session=''
await assert.rejects(use('verifyCode',email,first.challenge,code))
now+=61000
const next=await use('sendCode',email)
assert.equal((await use('verifyCode',email,next.challenge,code)).me.id,logged.me.id)
session=''
const old=h.account({a:'register',name:'测试',icon:'⚽'},'',t=>session=t)
const addr='legacy@example.com'
let other
h.account({a:'login',key:old.key},'',t=>other=t)
const l=await use('sendCode',addr)
assert.equal((await use('verifyCode',addr,l.challenge,code)).me.id,old.me.id)
assert.throws(()=>h.account({a:'login',key:old.key},'',()=>{}))
assert(!h.account({a:'state'},other).me)
assert.equal(h.account({a:'state'},session).me.id,old.me.id)
session=''
now+=61000
const expired=await use('sendCode',addr)
now+=300001
await assert.rejects(use('verifyCode',addr,expired.challenge,code))
console.log('Mock email verification, expiry, replay, binding PASS')
const byMail=h.admin({search:addr.toUpperCase(),filter:'bound'})
assert.equal(byMail.count,1)
assert.equal(byMail.people[0].id,old.me.id)
assert.equal(byMail.people[0].address,addr)
assert.equal(h.admin({search:addr,filter:'legacy'}).count,0)
assert.equal(h.admin({search:'测试'}).people[0].id,old.me.id)
assert.equal(h.admin({search:a.id}).people[0].wins,1)
assert.equal(h.admin({filter:'blocked'}).count,1)
assert(!JSON.stringify(byMail).includes('secret'))
assert(!JSON.stringify(h.account({a:'state'},'',()=>{})).includes(addr))
for(let i=0;i<23;i++)make('新玩家'+i)
assert.equal(h.admin({page:1}).people.length,7)
console.log('Email lookup, nickname, filters, stats and pagination PASS')
