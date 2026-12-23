{
 const record=document.querySelector('.record')
 record.tabIndex=0;record.setAttribute('role','button');record.setAttribute('aria-label','切换唱片转动 / Toggle spin');record.setAttribute('aria-pressed','false')
 record.onclick=()=>{const on=record.classList.toggle('playing');record.setAttribute('aria-pressed',String(on));if(matchMedia('(prefers-reduced-motion: reduce)').matches)record.querySelector('svg').style.transform=on?'rotate(20deg)':''}
 record.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();record.click()}}
 let counted=false,ready=false
 byId('circle').onclick=async e=>{
  if(ready)return
  e.preventDefault()
  await identity()
  if(ready){location.assign(byId('circle').href);return}
  byId('status').textContent=english?'Community chat is not available yet.':'社区群聊暂未开放'
  setTimeout(()=>byId('status').textContent='',3000)
 }
 async function identity(){
  if(location.hostname!=='maxweng5.com')return
  try{
   const r=await fetch('https://play.maxweng5.com/identity'+(counted?'':'?view=1'),{credentials:'include',cache:'no-store'})
   if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))return
   const v=await r.json()
   if(!v.groupChat)return
   if(byId('mw-app'))byId('mw-app').hidden=!v.appReady
   counted=true
   const off=v.flags||[]
   ready=!off.includes('group')
   let css=byId('sections')
   if(!css){css=document.createElement('style');css.id='sections';document.head.append(css)}
   const selectors={bio:'.bio,nav a[href="#story"]',links:'.social',works:'#works',group:'#circle',games:'nav a[href="https://play.maxweng5.com/"]'}
   css.textContent=Object.keys(selectors).filter(k=>off.includes(k)).map(k=>selectors[k]+'{display:none!important}').join('')
   byId('circle').hidden=!ready
   let banner=byId('bulletin')
   if(!banner){banner=document.createElement('aside');banner.id='bulletin';document.querySelector('header').after(banner);banner.style.cssText='padding:14px 0;overflow-wrap:anywhere;border-bottom:1px solid #bbb'}
   banner.hidden=!v.notice;banner.textContent=v.notice||''
   const a=byId('identity');a.hidden=false
   a.dataset.en=v.name||'Sign in';a.dataset.zh=v.name||'登录';a.textContent=english?a.dataset.en:a.dataset.zh
  }catch{}
 }
 addEventListener('pageshow',identity)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)identity()})
 if(location.pathname==='/preview'||location.protocol==='file:')byId('circle').hidden=false
}
