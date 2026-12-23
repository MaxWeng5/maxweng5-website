function renderSite(data){
 for(const lang of ['zh','en'])byId(lang).querySelectorAll('p').forEach((p,i)=>{
  const el=p.querySelector('strong')||p
  el.style.whiteSpace='pre-line'
  el.textContent=data[lang][i]
 })
 const ig=document.querySelector('.social a')
 ig.href='https://www.instagram.com/'+encodeURIComponent(data.ig)+'/'
 ig.textContent='Instagram @'+data.ig+' ↗'
 document.querySelectorAll('[data-copy]').forEach((b,i)=>{
  b.dataset.copy=i?data.wechat:data.douyin
  b.dataset.zh=(i?'微信 ':'抖音 @')+b.dataset.copy+' ⧉'
  b.dataset.en=(i?'WeChat ':'Douyin @')+b.dataset.copy+' ⧉'
  b.textContent=english?b.dataset.en:b.dataset.zh
 })
 document.querySelectorAll('.bar,nav a[href^="https://play."]').forEach(el=>el.style.display=data.games?'':'none')
 const feed=document.createElement('div');feed.id='works'
 document.querySelector('footer').before(feed)
 for(const post of data.posts){
  const item=document.createElement('details'),title=document.createElement('summary'),body=document.createElement('p')
  item.style.cssText='padding:24px 0;border-top:1px solid;overflow-wrap:anywhere'
  title.style.cssText='font-size:22px;font-weight:bold;cursor:pointer'
  title.textContent=post.title
  body.style.cssText='white-space:pre-wrap;line-height:1.8'
  body.textContent=post.body
  item.append(title,body)
  if(post.link && post.link.startsWith('https://')){
   const a=document.createElement('a')
   a.href=post.link;a.textContent='↗ '+new URL(post.link).hostname;a.rel='noopener noreferrer';a.target='_blank';item.append(a)
  }
  feed.append(item)
 }
}
if(location.pathname==='/preview' && window.parent!==window){
 addEventListener('message',e=>{if(e.origin===location.origin&&e.source===parent)renderSite(e.data)},{once:true})
}else if(location.hostname==='maxweng5.com'){
 fetch('https://admin.maxweng5.com/public',{credentials:'omit',cache:'no-store'}).then(r=>r.json()).then(renderSite).catch(()=>{})
}
