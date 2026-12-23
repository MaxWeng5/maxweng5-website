async function moderation(before){
 const box=$('#page')
 box.replaceChildren()
 el('h2',box,'社区管理')
 el('p',box,'隐藏群聊消息后，所有玩家将在下次同步时看到更新。可审核动态、配图和评论，私信不在此处展示。')
 try{
  const {rows}=await api('arcade',{a:'wallList',before})
  if(tab!==5)return
  el('button',box,'最近发布',()=>moderation())
  if(!rows.length)el('p',box,'暂无内容')
  for(const item of rows.slice(0,30)){
   const card=el('article',box)
   el('strong',card,'#'+item.id+' · '+(item.parent?'评论 #'+item.parent:item.category)+' · '+item.name+' ('+item.author+')')
   previewPhoto(card,item.photo)
   const body=el('p',card,item.body);body.style.overflowWrap='anywhere'
   el('p',card,new Date(item.stamp).toLocaleString())
   const label=item.hidden?'恢复':'隐藏'
   el('button',card,label,async()=>{if(confirm(label+'这条内容？')){try{await api('arcade',{a:'moderate',id:item.id,hidden:!item.hidden});moderation(before)}catch(e){alert(e.message)}}})
  }
  if(rows.length>30)el('button',box,'更早内容',()=>moderation(rows[29].id))
 }catch(e){box.textContent=e.message}
}
function previewPhoto(p,jpg){
 if(!jpg)return
 const img=el('img',p);img.src='data:image/jpeg;base64,'+jpg
 img.style.cssText='display:block;max-width:100%;max-height:320px;object-fit:contain'
}
async function dashboard(){
 const p=$('#page')
 try{
  const s=await api('arcade',{a:'dashboard'})
  if(tab!==6)return
  p.replaceChildren()
  el('h2',p,'全站设置')
  const box=el('article',p)
  el('h3',box,'全站公告')
  const msg=el('textarea',box);msg.maxLength=160;msg.value=s.notice;msg.placeholder='留空撤下公告'
  el('h3',box,'开放板块')
  el('p',box,'勾选即开放。关闭游戏保留已开始的对局。主页显示开关只控制展示，已公开内容仍可能通过公开接口读取。')
  const choices={}
  for(const [k,t] of Object.entries({games:'游戏大厅',group:'社区群聊',feed:'动态广场',dm:'好友私信',space:'个人空间',bio:'主页简介',works:'文章与作品',links:'社交链接'})){
   const l=el('label',box,t+' '),c=el('input',l);c.type='checkbox';c.style.width='auto';c.checked=!s.flags.includes(k);choices[k]=c
  }
  const save=el('button',box,'应用全站设置',async()=>{
   if(!confirm('发布当前公告和板块设置？'))return
   save.disabled=true
   try{await api('arcade',{a:'settings',flags:Object.keys(choices).filter(k=>!choices[k].checked),notice:msg.value.trim()});save.textContent='已保存 · 再次应用'}catch(e){alert(e.message)}finally{save.disabled=false}
  });save.className='accent'
  el('h2',p,'每日访问与活跃')
  el('p',p,'北京时间 · 最近 30 个有数据的日期。访问量按页面加载统计，活跃人数按登录账号每日去重。')
  el('button',p,'刷新数据',()=>dashboard())
  if(!s.days.length)el('p',p,'等待首次访问')
  for(const r of s.days){
   const item=el('div',p);item.className='row'
   el('b',item,r.day);el('span',item,r.pv+' 次访问');el('span',item,r.active+' 位活跃用户')
  }
 }catch(e){p.textContent=e.message}
}
async function auditPage(){
 const p=$('#page')
 try{
  const {rows}=await api('audit',{})
  if(tab!==7)return
  p.replaceChildren()
  el('h2',p,'管理操作日志')
  el('p',p,'最近 100 次操作 · 使用同一管理员密钥的操作无法区分具体人员。')
  el('button',p,'刷新',auditPage)
  for(const r of rows){
   const line=el('div',p);line.className='row'
   el('span',line,new Date(r.stamp).toLocaleString());el('strong',line,r.action);el('span',line,r.target||'—')
  }
 }catch(e){p.textContent=e.message}
}
