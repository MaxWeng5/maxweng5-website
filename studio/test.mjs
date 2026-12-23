import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {Script} from 'node:vm'
for(const file of ['admin.html','index.html'])for(const m of readFileSync(file,'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(m[1])
const dir=process.env.STATE_DIRECTORY=mkdtempSync(tmpdir()+'/mw-')
try{
const {handle}=await import('./server.mjs')
const host='admin.maxweng5.com'
let cookie=''
async function call(url,data,status=200,origin='https://'+host){
 const q=Object.assign([Buffer.from(JSON.stringify(data||{}))],{headers:{host,origin,'content-type':'application/json','x-forwarded-proto':'https',cookie},url:'/'+url,method:data?'POST':'GET'})
 let result
 await handle(q,{setHeader(k,v){if(k==='Set-Cookie')cookie=v.split(';')[0]},writeHead(n){assert.equal(n,status)},end(s){result=JSON.parse(s)}})
 return result
}
await call('state',null,401);await call('login',{key:'bad'},401)
await call('login',{key:readFileSync(dir+'/key','utf8')})
const {data}=await call('state');data.zh[0]='TEST'
await call('save',{data,rev:0},403,'https://x.test')
await call('save',{data,rev:0});await call('save',{data,rev:0},409)
assert.notEqual((await call('public')).zh[0],'TEST')
await call('publish',{data:{...data,posts:[{title:'x',body:'',link:'javascript:test'}]},rev:1},400)
await call('publish',{data,rev:1});assert.equal((await call('public')).zh[0],'TEST')
const restored=await call('restore',{rev:2,id:1});assert.notEqual(restored.data.zh[0],'TEST')
assert.equal((await call('public')).zh[0],'TEST')
await call('logout',{});await call('state',null,401)
console.log('PASS')
}finally{rmSync(dir,{recursive:true})}
