const version='mw-public-1'
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(['/max-192.png','/max-512.png','/offline.html'])).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('mw-public-')&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==self.location.origin)return
 if(r.mode==='navigate')e.respondWith(fetch(r).catch(()=>caches.match('/offline.html')))
 else if(['/max-192.png','/max-512.png'].includes(u.pathname))e.respondWith(caches.match(r).then(x=>x||fetch(r)))
})
