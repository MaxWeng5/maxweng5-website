import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {Script} from 'node:vm'
for(const file of ['admin.html','home.html'])for(const m of readFileSync(file,'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(m[1])
const dir=process.env.STATE_DIRECTORY=mkdtempSync(tmpdir()+'/desk-')
try{
 const {handle}=await import('./studio.mjs')
 const host='admin.maxweng5.com',site='https://maxweng5.com'
 let cookie=''
 async function call(path,b,code=200,origin='https://'+host){
  const ask=path==='/ask'||path==='/guest'
  const q=Object.assign([Buffer.from(ask?b:JSON.stringify(b||{}))],{headers:{host,origin,'content-type':ask?'text/plain;charset=UTF-8':'application/json','cf-connecting-ip':'127.0.0.1','x-forwarded-proto':'https',cookie},url:path,method:b===undefined?'GET':'POST'})
  let result
  await handle(q,{setHeader(k,v){if(k==='Set-Cookie')cookie=v.split(';')[0]},writeHead(n){assert.equal(n,code)},end(s){result=JSON.parse(s)}})
  return result
 }
 const listing=()=>call('/journal',undefined,200,site)
 await call('/desk',{type:'letters',action:'list'},401)
 await call('/ask','test',403,'https://bad.example')
 await call('/ask','x'.repeat(501),400,site)
 await call('/ask','secret',200,site)
 await call('/ask','secret',200,site)
 assert.deepEqual((await listing()).answers,[])
 await call('/guest','hello',200,site)
 assert.deepEqual((await listing()).life.guest,[])
 await call('/login',{key:readFileSync(dir+'/key','utf8')})
 const list=await call('/desk',{type:'letters',action:'list'})
 assert.equal(list.rows.length,1)
 assert.equal(JSON.stringify(list).includes('127.0.0.1'),false)
 const q={type:'letters',id:1,revision:0,answer:'reply'}
 await call('/desk',{...q,action:'save'})
 assert.deepEqual((await listing()).answers,[])
 await call('/desk',{...q,action:'publish'},409)
 await call('/desk',{...q,action:'publish',revision:1})
 assert.equal((await listing()).answers[0].answer,'reply')
 await call('/desk',{...q,action:'hide',revision:2})
 assert.deepEqual((await listing()).answers,[])
 const post={type:'essays',id:0,title:'First',body:'Draft',category:'AI',pinned:true}
 await call('/desk',{...post,action:'save'})
 assert.equal((await listing()).entries.length,0)
 await call('/journal/1',undefined,404)
 await call('/desk',{...post,action:'publish',id:1,revision:0,body:'Live'})
 await call('/desk',{...post,action:'save',id:1,revision:1,title:'Private'})
 assert.equal((await listing()).entries[0].title,'First')
 assert.equal((await call('/journal/1')).body,'Live')
 await call('/desk',{...post,action:'hide',id:1,revision:2})
 await call('/journal/1',undefined,404)
 await call('/desk',{...post,action:'delete',id:1,revision:3})
 assert.equal((await call('/desk',{type:'essays',action:'list'})).rows.length,0)
 const change=(kind,body)=>call('/desk',{type:'life',kind,action:'publish',id:0,body})
 await change('now','old');await change('now','new');await change('quote','hello');await change('moment','first')
 const letter={type:'life',kind:'guest',id:1,revision:0,reply:'thanks'}
 await call('/desk',{...letter,action:'publish'})
 const {life}=await listing()
 assert.deepEqual(life.now.map(x=>x.body),['new'])
 assert.equal(life.guest[0].reply,'thanks')
 assert.equal(life.moment[0].body,'first')
 assert.equal(life.quote[0].body,'hello')
 await call('/desk',{...letter,action:'hide',revision:1})
 assert.deepEqual((await listing()).life.guest,[])
 for(let j=0;j<2;j++)await call('/ask','another'+j,200,site)
 await call('/ask','limit',429,site)
 console.log('提问隐私、限流、管理员权限、专栏草稿隔离、发布与撤下测试通过')
}finally{rmSync(dir,{recursive:true,force:true})}
