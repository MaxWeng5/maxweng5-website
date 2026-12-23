async function editorial(type,offset=0){
 const page=$('#page'),index=tab,isQ=type==='letters'
 const call=(action,data={})=>api('desk',{type,action,...data})
 const report=e=>alert(e.message)
 function edit(row){
  page.replaceChildren()
  const box=el('article',page)
  el('h2',box,isQ?'回复匿名提问':'撰写专栏')
  function fieldInput(label,key,max,rows){
   const x=el(rows?'textarea':'input',el('label',box,label))
   if(rows)x.rows=rows
   x.maxLength=max;x.value=row[key]||''
   return x
  }
  let title,category,body,pinned
  if(isQ){
   el('p',box,row.question).style.whiteSpace='pre-wrap'
   el('p',box,'公开后所有访客都能看到原问题和回复。请先确认两者都不含私人信息。')
   body=fieldInput('我的回复','answer',5000,8)
  }else{
   title=fieldInput('标题','title',100)
   category=fieldInput('分类','category',24)
   pinned=el('input',el('label',box,'置顶 '));pinned.type='checkbox';pinned.checked=!!row.pinned;pinned.style.width='auto'
   body=fieldInput('正文 · 用 ## 加空格写小标题，用 > 加空格写引用，空行分段','body',40000,16)
   el('p',box,'存草稿不会改变已发布的文章。')
   const preview=el('div',box)
   el('button',box,'预览正文',()=>{preview.replaceChildren();el('h2',preview,title.value);renderWriting(preview,body.value)})
  }
  const controls=el('div',box);controls.className='row'
  const mutate=async action=>{
   if(action!=='save'&&!confirm(({publish:'确认向所有访客公开？',hide:'撤下线上内容？未保存的更改将丢失。',delete:'确认彻底删除这条内容？'})[action]))return
   controls.inert=true
   try{
    await call(action,{id:row.id,revision:row.revision,...(isQ?{answer:body.value}:{title:title.value,category:category.value,body:body.value,pinned:pinned.checked})})
    if(tab===index)editorial(type,action==='delete'?0:offset)
   }catch(e){report(e)}finally{controls.inert=false}
  }
  if(!isQ||!row.visible)el('button',controls,'存草稿',()=>mutate('save'))
  el('button',controls,isQ?'公开问题与回复':'发布文章',()=>mutate('publish')).className='accent'
  if(isQ?row.visible:row.public)el('button',controls,'撤下',()=>mutate('hide'))
  if(row.id)el('button',controls,'删除',()=>mutate('delete'))
  el('button',controls,'返回列表',()=>editorial(type,offset))
 }
 try{
  const {rows}=await call('list',{offset})
  if(tab!==index)return
  page.replaceChildren()
  el('h2',page,isQ?'匿名提问箱':'个人专栏')
  if(!isQ)el('button',page,'＋ 写文章',()=>edit({id:0})).className='accent'
  el('button',page,'刷新',()=>editorial(type,offset))
  if(!rows.length)el('p',page,isQ?'还没有收到问题。':'还没有文章。')
  for(const row of rows.slice(0,20)){
   const item=el('div',page);item.className='row';item.style.overflowWrap='anywhere'
   el('small',item,row.visible?'已公开':isQ&&!row.answer?'待回复':'未公开')
   el('b',item,(isQ?row.question:row.title).slice(0,80))
   el('button',item,isQ?'查看与回复':'编辑',async()=>{try{const data=await call('get',{id:row.id});if(tab===index)edit(data)}catch(e){report(e)}})
  }
  if(offset)el('button',page,'上一页',()=>editorial(type,offset-20))
  if(rows.length>20)el('button',page,'下一页',()=>editorial(type,offset+20))
 }catch(e){page.textContent=e.message}
}
async function lifePage(kind,offset=0){
 const index=tab,page=$('#page'),guest=kind==='guest'
 const call=(action,data={})=>api('desk',{type:'life',kind,action,offset,...data})
 const title={moment:'个人动态',quote:'个人语录',now:'近期状态',guest:'访客留言簿'}[kind]
 try{
 const {rows}=await call('list')
 if(index!==tab)return
 page.replaceChildren();el('h2',page,title)
 el('p',page,({guest:'审核后才会公开。可直接通过，也可填写回复。',moment:'主页按新到旧展示最近 50 条公开动态。',quote:'每次打开主页随机展示一条公开语录。',now:'发布新状态后，旧状态会自动撤下。'})[kind])
 function editor(row){
  const card=el('article',page)
  el('strong',card,row.id?(row.visible?'已公开':guest?'待审核 / 已隐藏':'未公开')+' · '+new Date(row.stamp).toLocaleString():'新增'+title)
  if(guest)el('p',card,row.body).style.whiteSpace='pre-wrap'
  const input=el('textarea',card);input.rows=kind==='moment'?5:3;input.maxLength=guest?1000:kind==='moment'?3000:500
  input.placeholder=guest?'站长回复（可选）':'写下你的内容';input.value=(guest?row.reply:row.body)||''
  function btn(label,action){
   const button=el('button',card,label,async()=>{
    if(action==='delete'&&!confirm('永久删除这条内容？'))return
    button.disabled=true
    try{
     await call(action,{id:row.id,revision:row.revision,[guest?'reply':'body']:input.value})
     if(index===tab)lifePage(kind,action==='delete'||!row.id?0:offset)
    }catch(e){alert(e.message);button.disabled=false}
   })
   if(action==='publish')button.className='accent'
  }
  btn(guest?'通过并公开':'发布','publish')
  if(!row.visible&&!guest)btn('保存草稿','save')
  if(row.visible)btn('撤下','hide')
  if(row.id)btn('删除','delete')
 }
 if(!guest&&!offset)editor({id:0})
 rows.slice(0,20).forEach(editor)
 if(guest&&!rows.length)el('p',page,'暂时没有留言')
 if(offset)el('button',page,'上一页',()=>lifePage(kind,offset-20))
 if(rows.length>20)el('button',page,'下一页',()=>lifePage(kind,offset+20))
 }catch(e){if(index===tab)page.textContent=e.message}
}
