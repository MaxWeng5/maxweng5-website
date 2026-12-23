export function roomChat(db,clock=Date.now){
 const rooms=new Map()
 const lookup=db.prepare('select data from rooms where id=?')
 const clear=id=>rooms.delete(id)
 function sweep(){
  for(const [id,c] of rooms)if(c.last+3600000<=clock()||!lookup.get(id))clear(id)
 }
 const timer=setInterval(sweep,60000);timer.unref()
 function handle(b){
  if(typeof b.id!=='string'||!/^\d{6}$/.test(b.id))throw '无效房间'
  const r=JSON.parse(lookup.get(b.id)?.data||'null')
  if(!r||clock()-r.time>86400000)throw '房间已关闭'
  const member=r.ps.find(p=>p.key===b.key)
  if(!member)throw '请先加入房间'
  const now=clock()
  let c=rooms.get(b.id)
  if(c&&c.last+3600000<=now){clear(b.id);c=null}
  if(b.a==='chatSend'){
   if(typeof b.text!=='string')throw '请输入消息'
   const text=b.text.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim()
   if(!text||text.length>160)throw '请输入 1–160 个字符'
   if(!c)c={items:[],last:now}
   if(c.items.some(m=>m.sender===b.key&&now-m.at<1000))throw '发送太快，请稍等一秒'
   c.last=now
   c.items.push({id:crypto.randomUUID(),at:now,text,name:member.name,sender:b.key,to:new Set(r.ps.map(p=>p.key))})
   if(c.items.length>50)c.items.shift()
   rooms.set(b.id,c)
  }
  const items=(c?.items||[]).filter(m=>m.to.has(b.key))
  const pos=items.findIndex(m=>m.id===b.after)
  return {reset:pos===-1,items:items.slice(pos+1).map(({id,at,text,name,sender})=>({id,at,text,name,mine:sender===b.key}))}
 }
 return {handle,clear}
}
