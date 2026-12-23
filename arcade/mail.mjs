import {randomInt,randomBytes,createHmac,timingSafeEqual} from 'node:crypto'
export function mailer(token,request=fetch,clock=Date.now){
 const pending=new Map(),rates=new Map(),salt=randomBytes(32)
 const digest=s=>createHmac('sha256',salt).update(s).digest()
 function limit(k,max,ms){
  const r=rates.get(k)
  if(!r||r.end<=clock())rates.set(k,{end:clock()+ms,n:1})
  else if(++r.n>max)throw '发送过于频繁，请稍后再试'
 }
 function clean(){
  for(const [k,r] of rates)if(r.end<=clock())rates.delete(k)
  for(const [k,r] of pending)if(r.end<=clock())pending.delete(k)
 }
 function revoke(address,id){for(const [k,v] of pending)if(k===address||v.uid===id)pending.delete(k)}
 return Object.assign(async function email(b,ip,uid){
  if(!token)throw '邮箱登录尚未启用'
  if(typeof b.email!=='string')throw '请输入邮箱'
  const addr=b.email.trim().toLowerCase()
  if(addr.length>254||!/^[-a-z0-9._+]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(addr))throw '邮箱格式不正确'
  clean()
  if(b.a==='sendCode'){
   limit('ip'+ip,8,600000);limit('addr'+addr,1,60000);limit('all',60,3600000)
   const code=String(randomInt(100000,1000000)),id=randomBytes(20).toString('hex')
   const r={id,uid,end:clock()+300000,left:5,d:digest(id+code)}
   pending.set(addr,r)
   try{
    const res=await request('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({from:'Max W. <login@auth.maxweng5.com>',to:[addr],subject:'好友牌桌 · 邮箱验证码',text:'你的'+(uid?'绑定':'登录')+'验证码为 '+code+'，5 分钟内有效。请勿转发。若非本人操作，请忽略。'}),signal:AbortSignal.timeout(8000)})
    if(!res.ok)throw Error()
   }catch{if(pending.get(addr)===r)pending.delete(addr);throw '邮件发送失败，请稍后再试'}
   return {challenge:id}
  }
  const r=pending.get(addr)
  if(!r||r.id!==b.challenge||r.uid!==uid)throw '请重新获取验证码'
  if(--r.left===0)pending.delete(addr)
  if(typeof b.code!=='string'||!/^\d{6}$/.test(b.code)||!timingSafeEqual(digest(r.id+b.code),r.d))throw '验证码错误或已失效'
  pending.delete(addr)
  return addr
 },{revoke})
}
