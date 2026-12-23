;(()=>{
 const base='https://admin.maxweng5.com'
 const desk=byId('desk'),entries=byId('entries'),form=byId('letter'),field=form.querySelector('textarea'),out=form.querySelector('output'),reader=byId('reader')
 const add=(p,t,text)=>{const e=document.createElement(t);e.textContent=text;p.append(e);return e}
 let seq=0
 async function openArticle(){
  const n=++seq,match=location.hash.match(/^#essay-(\d+)$/)
  reader.hidden=!match;entries.hidden=!!match
  if(!match)return
  const target=byId('copy');target.replaceChildren()
  byId('journal').scrollIntoView()
  try{
   const r=await fetch(base+'/journal/'+match[1],{credentials:'omit'})
   if(!r.ok)throw Error()
   const v=await r.json()
   if(n!==seq)return
   add(target,'h2',v.title);add(target,'small',new Date(v.stamp).toLocaleDateString()+'　/　'+v.category)
   renderWriting(target,v.body)
  }catch{if(n===seq)target.textContent=english?'Article unavailable.':'文章暂时无法打开。'}
 }
 field.oninput=()=>byId('length').textContent=field.value.length+' / 500'
 form.onsubmit=async e=>{
  e.preventDefault()
  const button=form.querySelector('button'),text=field.value.trim()
  if(!text||button.disabled)return
  button.disabled=true;out.textContent=english?'Sending…':'发送中…'
  try{
   const r=await fetch(base+'/ask',{method:'POST',credentials:'omit',body:text,signal:AbortSignal.timeout(12000)})
   if(!r.ok){out.textContent=r.status===429?'提问过于频繁，请稍后再试。':'发送失败，请稍后重试。';return}
   if(!(await r.json()).ok)throw Error()
   if(field.value.trim()===text){field.value='';field.oninput()}
   out.textContent=english?'Sent. Thank you!':'问题已送达，谢谢你的提问。'
  }catch{out.textContent='暂时无法确认送达，请稍后再试。'}finally{button.disabled=false}
 }
 async function loadDesk(){
  const r=await fetch(base+'/journal',{credentials:'omit',cache:'no-store'})
  if(!r.ok)return
  const v=await r.json()
  if(!Array.isArray(v.entries))return
  desk.hidden=false
  if(v.life){
   const {moment,quote,guest,now}=v.life
   const panel=byId('life');panel.hidden=false
   const signs=document.createElement('div');signs.id='signals'
   const anchor=byId('hub')||byId('about')
   if(byId('hub'))anchor.after(signs);else anchor.before(signs)
   const label=(node,zh,en)=>{node.dataset.zh=zh;node.dataset.en=en;node.textContent=english?en:zh;return node}
   const top=add(signs,'div','')
   if(now.length){label(add(top,'small',''),'近期状态','NOW');add(top,'p',now[0].body)}
   label(add(top,'a',''),'个人动态 ↓','Moments ↓').href='#moments'
   label(add(top,'a',''),'访客留言簿 ↓','Guestbook ↓').href='#guestbook'
   if(quote.length){
    const line=add(signs,'div','');add(line,'small','MAX W.')
    let index=Math.floor(Math.random()*quote.length)
    const saying=add(line,'p',quote[index].body);saying.id='saying'
    if(quote.length>1)label(add(line,'button',''),'换一句 ↻','Shuffle ↻').onclick=()=>{
     index=(index+1+Math.floor(Math.random()*(quote.length-1)))%quote.length;saying.textContent=quote[index].body
    }
   }
   byId('zero').hidden=!!moment.length
   for(const [rows,parent] of [[moment,'updates'],[guest,'notes']]){
    rows.forEach((x,i)=>{
     const card=add(byId(parent),'div','');card.hidden=i>=5
     add(card,'time',new Date(x.stamp).toLocaleDateString())
     add(card,'p',x.body)
     if(x.reply)add(card,'blockquote','Max W. · '+x.reply)
    })
    if(rows.length>5){
     const more=label(add(byId(parent),'button',''),'查看更多 ↓','Show more ↓')
     more.onclick=()=>{for(const c of more.parentNode.children)c.hidden=false;more.remove()}
    }
   }
   const guestForm=byId('guest-form')
   guestForm.onsubmit=async e=>{
    e.preventDefault()
    const field=guestForm.querySelector('textarea'),btn=guestForm.querySelector('button'),result=guestForm.querySelector('output'),text=field.value.trim()
    if(!text||btn.disabled)return
    btn.disabled=true;result.textContent='…'
    try{
     const r=await fetch(base+'/guest',{method:'POST',credentials:'omit',body:text,signal:AbortSignal.timeout(12000)})
     if(r.status===429){result.textContent=english?'Please try again later.':'提交频繁，请稍后再试。';return}
     if(!r.ok||!(await r.json()).ok)throw Error()
     if(field.value.trim()===text)field.value=''
     result.textContent=english?'Sent for review.':'已送达，等待审核。'
    }catch{result.textContent=english?'Please retry.':'提交失败，请稍后再试。'}finally{btn.disabled=false}
   }
   if(['#moments','#guestbook'].includes(location.hash))byId(location.hash.slice(1)).scrollIntoView()
  }

  const links=document.createElement('div');links.id='desk-links'
  for(const [label,en,hash] of [['个人专栏','Journal','#journal'],['匿名提问','Ask Max','#ask']]){
   const a=add(links,'a',english?en:label);a.href=hash;a.dataset.zh=label;a.dataset.en=en
  }
  document.querySelector('.mw-actions')?.prepend(links)
  byId('nothing').hidden=!!v.entries.length
  for(const x of v.entries){
   const a=add(entries,'a','');a.href='#essay-'+x.id
   add(a,'span',(x.pinned?'★　':'')+x.category+'　/　'+new Date(x.stamp).toLocaleDateString())
   add(a,'strong',x.title+' ↗')
  }
  const box=byId('answered');box.hidden=!v.answers.length
  for(const x of v.answers){
   const item=add(box,'div','');add(item,'b',x.question);add(item,'p',x.answer)
  }
  addEventListener('hashchange',openArticle);openArticle()
  if(['#ask','#journal'].includes(location.hash))byId(location.hash.slice(1)).scrollIntoView()
 }
 if(['maxweng5.com','play.maxweng5.com'].includes(location.hostname))loadDesk().catch(()=>{})
})()
