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
