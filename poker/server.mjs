import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {networkInterfaces} from 'node:os'
import {api} from './game.mjs'
process.chdir(import.meta.dirname)
const d=new DatabaseSync('rooms.sqlite')
d.exec('create table if not exists rooms(id text primary key,data text not null)')
setInterval(()=>d.prepare("delete from rooms where json_extract(data,'$.time') < ?").run(Date.now()-86400000),3600000).unref()
let db={prepare(q){let s=d.prepare(q);return {bind(...args){return {first:()=>s.get(...args)?.data,run:()=>({meta:s.run(...args)})}}}}}
const port=Number(process.env.PORT||3000)
createServer(async(req,res)=>{
try{
if(req.url==='/table'){
let chunks=[],n=0
for await(let c of req){if((n+=c.length)>4096)throw Error();chunks.push(c)}
let result=await api(new Request('http://localhost/table',{method:req.method,headers:req.headers,body:Buffer.concat(chunks)}),db)
res.writeHead(200, Object.fromEntries(result.headers));res.end(await result.text());return
}
let path=req.url.split('?')[0];let type={'/ui.js':'application/javascript','/ui.css':'text/css'}[path]
res.setHeader('Cache-Control','no-cache');res.setHeader('Content-Type',(type||'text/html')+'; charset=utf-8')
res.end(type?readFileSync(path.slice(1)):'<!doctype html><html lang="zh"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>好友牌桌 · 干瞪眼 / 斗地主 / 双扣</title><link rel=stylesheet href="/ui.css?v=4"><main-root></main-root><script src="/ui.js?v=4"></script></html>')
}catch{res.writeHead(400);res.end()}
}).listen(port,'0.0.0.0',()=>{for(let x of Object.values(networkInterfaces()).flat())if(x.family==='IPv4')console.log('http://'+x.address+':'+port)})
