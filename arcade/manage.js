let search='',filter='all',page=0,sequence=0
async function arcade(action={}){
 const seq=++sequence,p=$('#page')
 p.replaceChildren()
 el('p',p,'正在读取牌桌…')
 try{
  const v=await api('arcade',{...action,search,filter,page})
  if(seq!==sequence||tab!==4)return
  p.replaceChildren()
  el('h2',p,'游戏管理')
  if(action.a==='deletePlayer')el('p',p,v.deleted===action.id?'已删除账号 '+action.id:'未确认删除，请检查服务器版本并刷新')
  el('p',p,'注册玩家 '+v.total+'　·　未过期房间 '+v.rooms.length+'　·　对局中 '+v.rooms.filter(r=>r.live).length)
  const accounts=el('article',p)
  accounts.style.marginBottom='24px'
  el('h3',accounts,'玩家账号 · 邮箱登录')
  if(v.bound==null){el('p',accounts,'牌桌服务尚未更新，请检查账号管理部署。');return}
  el('p',accounts,'已绑定邮箱 '+v.bound+'　·　未绑定 '+(v.total-v.bound))
  const q=el('input',accounts);q.placeholder='搜索邮箱、昵称或好友编号';q.value=search;q.type='search';q.maxLength=254
  function lookup(f=filter){search=q.value.trim();filter=f;page=0;arcade()}
  q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)lookup()}
  const buttons=el('div',accounts);buttons.className='row'
  el('button',buttons,'搜索',()=>lookup()).className='accent'
  for(const [k,text] of Object.entries({all:'全部',bound:'已绑定',legacy:'未绑定',blocked:'已停用'})){
   const btn=el('button',buttons,text,()=>lookup(k));btn.className=filter===k?'on':''
  }
  page=v.page
  el('p',accounts,v.count?'共 '+v.count+' 个账号':'没有匹配的玩家')
  for(const u of v.people){
   const row=el('div',accounts);row.className='row'
   const info=el('div',row);info.style.cssText='min-width:0;overflow-wrap:anywhere'
   el('strong',info,u.icon+' '+u.name+(u.blocked?' · 已停用':''))
   el('div',info,'编号 '+u.id+' · '+u.played+' 局 / '+u.wins+' 胜'+(u.lastGame?' · 上次对局 '+new Date(u.lastGame).toLocaleDateString():''))
   if(u.address){
    const line=el('div',info)
    const masked=u.address[0]+'***'+u.address.slice(u.address.lastIndexOf('@'))
    const label=el('span',line,masked+' ')
    const toggle=el('button',line,'查看邮箱',()=>{
     const show=toggle.textContent==='查看邮箱'
     label.textContent=(show?u.address:masked)+' '
     toggle.textContent=show?'隐藏':'查看邮箱'
    })
   }else el('div',info,'未绑定邮箱 · 私人登录码')
   const role=el('select',info)
   for(const t of ['','站长','管理员','元老用户'])el('option',role,t||'普通用户').value=t
   role.value=u.title
   const muted=el('input',el('label',info,'禁言 '));muted.type='checkbox';muted.style.width='auto';muted.checked=!!u.muted
   el('button',info,'保存身份和禁言',()=>{if(confirm('更新 '+u.name+'？身份仅作展示。'))arcade({a:'badge',id:u.id,title:role.value,muted:muted.checked})})
   const detail=el('div',info)
   el('button',info,'检查个人空间',async()=>{
    try{
     const data=await api('arcade',{a:'inspect',id:u.id});detail.replaceChildren()
     el('p',detail,data.bio||'未填写签名')
     previewPhoto(detail,data.avatar);previewPhoto(detail,data.cover)
     el('button',detail,'清除头像和背景',()=>{if(confirm('确定清除 '+u.name+' 的自定义图片？'))arcade({a:'clearPhotos',id:u.id})})
    }catch(e){alert(e.message)}
   })
   const remove=el('button',info,'删除账号',()=>{
    const value=prompt('永久删除「'+u.name+'」的账号？全部设备将退出，资料、战绩、好友、双方私信、群聊发言、动态及其下所有回复都会删除。原邮箱可以重新注册。此操作无法在后台撤销。\n请输入好友编号 '+u.id+' 确认')
    if(value===null)return
    if(value.trim()!==u.id)return alert('编号不匹配，未删除')
    arcade({a:'deletePlayer',id:u.id,name:u.name,confirmId:value.trim()})
   })
   remove.style.cssText='background:#a42121;color:white'
   const label=u.blocked?'恢复':'停用'
   el('button',row,label,()=>{if(confirm(label+'玩家 '+u.name+'（'+u.id+'）的账号？'))arcade({a:'block',id:u.id,blocked:!u.blocked})})
  }
  if(v.count>20){
   const pages=el('div',accounts);pages.className='row'
   el('button',pages,'上一页',()=>{page--;arcade()}).disabled=!page
   el('span',pages,(page+1)+' / '+Math.ceil(v.count/20))
   el('button',pages,'下一页',()=>{page++;arcade()}).disabled=(page+1)*20>=v.count
  }
  const box=el('article',p)
  el('h3',box,'联机大厅公告与维护')
  const msg=el('input',box);msg.value=v.cfg.notice;msg.maxLength=120;msg.placeholder='大厅公告，留空即撤下'
  const names={g:'干瞪眼',d:'斗地主',s:'双扣',f:'五子棋',w:'谁是卧底',t:'德州扑克'},checks={}
  for(const k in names){
   const c=el('input',el('label',box,'暂停 '+names[k]+' '));c.type='checkbox';c.checked=v.cfg.pause.includes(k);checks[k]=c
  }
  el('p',box,'维护会暂停建房、加入和开新局，正在进行的对局可继续。刷新大厅后可见新公告。')
  el('button',box,'立即应用',()=>{if(confirm('立即更新联机大厅公告及维护状态？'))arcade({a:'config',notice:msg.value,pause:Object.keys(checks).filter(k=>checks[k].checked)})}).className='accent'
  el('h3',p,'房间 · 最近 24 小时')
  el('button',p,'刷新列表',()=>arcade())
  for(const r of v.rooms){
   const row=el('div',p);row.className='row'
   el('span',row,r.id+'　'+names[r.mode]+' · '+r.n+' 人 · '+(r.live?'对局中':'等待中'))
   el('button',row,'解散',()=>{if(confirm('解散 '+r.id+'？本局将立即中断，不计战绩。'))arcade({a:'close',id:r.id,rev:r.rev,time:r.time})})
  }
 }catch(e){if(tab===4){p.textContent=e.message;el('button',p,'返回玩家列表',()=>arcade())}}
}
