;(()=>{
 const play=location.hostname==='play.maxweng5.com',base=play?'':'https://play.maxweng5.com'
 const home=document.querySelector('#story'),members=document.querySelector('#members')
 const dock=document.createElement('nav');dock.id='mw-dock';dock.setAttribute('aria-label','主导航')
 const paths=['M3 11 12 3l9 8v10h-6v-7H9v7H3Z','M7 6h10q3 0 4 6l1 6q-1 4-6-2H8q-5 6-6 2l1-6q1-6 4-6M6 11h5m-2.5-2.5v5M16 10h.1M18 13h.1','M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M2 21q0-6 8-6t8 6M17 5q6 3 0 7m2 3q3 1 3 5','M3 4h18v13H10l-6 4v-4H3ZM7 9h10m-10 4h6','M17 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0M3 21q1-6 9-6t9 6']
 const dest=[play?'/home':'/',base+'/',base+'/community',base+'/space#inbox',base+'/space#me']
 const en=['Home','Play','Club','Inbox','Me']
 const items=['首页','游戏','社区','消息','我的'].map((label,i)=>{
  const a=document.createElement('a');a.href=dest[i]
  a.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg><span data-en="'+en[i]+'">'+label+'</span>'
  dock.append(a);return a
 })
 document.body.append(dock)
 function current(){
  const i=home?0:['/','/party'].includes(location.pathname)?1:location.hash==='#me'?4:/^#(inbox|dm)/.test(location.hash)?3:2
  items.forEach((a,j)=>{if(i===j)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})
 }
 current();addEventListener('hashchange',current)
 if(home){
  const syncHome=()=>{
   const game=document.querySelector('header nav a[href="https://play.maxweng5.com/"]')
   items[1].hidden=game?.style.display==='none'
   items[2].hidden=!!document.querySelector('#circle')?.hidden
  }
  new MutationObserver(syncHome).observe(document.querySelector('header'),{subtree:true,attributes:true})
  syncHome()
 }
 if(members){
  members.querySelector('.mark').href='/home'
  const inbox=document.querySelector('#inbox')
  const update=()=>{
   items[3].classList.toggle('unread',/\d/.test(inbox.textContent))
   items[1].hidden=members.querySelector('nav a[href="/"]').style.display==='none'
   items[2].hidden=members.querySelector('nav a[href="/community"]').style.display==='none'
  }
  new MutationObserver(update).observe(members.querySelector('nav'),{attributes:true,subtree:true})
  new MutationObserver(update).observe(inbox,{childList:true});update()
 }
 const controls=document.createElement('div');controls.className='mw-actions'
 const theme=document.createElement('button');theme.title='切换外观';controls.append(theme)
 const modes=['auto','dark','light']
 let index=0
 try{index=Math.max(0,modes.indexOf(localStorage.mwTheme))}catch{}
 const system=matchMedia('(prefers-color-scheme:dark)')
 function paint(){
  document.documentElement.dataset.dark=String(index===1||(!index&&system.matches))
  theme.textContent=['◐ 自动','☾ 深色','☀ 浅色'][index]
 }
 theme.onclick=()=>{index=(index+1)%3;try{localStorage.mwTheme=modes[index]}catch{}paint()}
 paint();system.addEventListener('change',paint)
 if(home)document.querySelector('header').after(controls)
 else if(members)members.append(controls)
 if(!play){
  if(location.hostname==='maxweng5.com'){
   const app=document.createElement('a');app.id='mw-app';app.hidden=true;app.href='https://play.maxweng5.com/home';app.textContent='手机应用 ↗';app.style.fontSize='13px';controls.append(app)
  }
  return
 }
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
 if(matchMedia('(display-mode:standalone)').matches||navigator.standalone)return
 const install=document.createElement('button');install.textContent='添加到桌面';controls.append(install)
 let prompt
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e})
 install.onclick=async()=>{
  if(prompt){await prompt.prompt();prompt=null;return}
  const d=document.createElement('dialog');d.className='mw-guide'
  d.innerHTML='<h2>安装 Max W.</h2><p>iPhone 或 iPad 上，用 Safari 打开此页，点分享，再选「添加到主屏幕」。如果看到「作为网页 App 打开」，请开启它。</p><p>安卓手机上，打开 Chrome 菜单，选择「安装应用」或「添加到主屏幕」。</p><button>知道了</button>'
  d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();document.body.append(d);d.showModal()
 }
 addEventListener('appinstalled',()=>install.remove())
})()
