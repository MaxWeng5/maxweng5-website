from pathlib import Path as P
def read(f):return P(f).read_text()
s=read('../work/pack/server.mjs')
s="import {players} from './players.mjs'\n"+s.replace('let db=',read('routes.txt')+'\nlet db=').replace('({meta:s.run(...args)})','hub.write(q,args)')
s=s[:s.index("if(req.url===")]+read('social-routes.txt')+read('handler.txt')+s[s.index('let path='):]
s=s.replace('<main-root>', '<link rel="stylesheet" href="/club.css?v=4"><main-root>').replace('<main-root>', '<div id="members"></div><main-root>').replace('</script></html>','</script><script src="/chat-v1.js"></script><script src="/profile.js?v=4"></script><script src="/club.js?v=4"></script></html>').replace('catch{res.writeHead(400);res.end()}',"catch(e){res.end(JSON.stringify({error:typeof e==='string'?e:'请求失败'}))}")
P('server.mjs').write_text(s)
s=read('../work/pack/game.mjs').replace("if(!/^[a-f0-9-]{36}$/.test(b.key))","if(!/^(?:[a-f0-9-]{36}|u:[a-f0-9]{10})$/.test(b.key))")
P('game.mjs').write_text(s)
s=read('../studio/server.mjs').replace(" if(get&&path==='/preview')",''' if(!get&&path==='/arcade'){
  const response=await fetch('http://127.0.0.1:31884/',{method:'POST',headers:{Authorization:'Bearer '+readFileSync(process.env.CREDENTIALS_DIRECTORY+'/bridge','utf8')},body:JSON.stringify(input),signal:AbortSignal.timeout(4000)})
  const value=await response.json()
  return send(value.error?400:200,value.error||value)
 }
 if(get&&path==='/preview')''')
P('studio.mjs').write_text(s.replace("default-src 'self';","default-src 'self'; img-src 'self' data:;"))
s=read('../studio/admin.html').replace("'发布历史']","'发布历史','游戏管理','社区管理','全站设置']").replace('if(tab===0){',"$('footer').hidden=tab>=4;if(tab===6){dashboard();return}if(tab===5){moderation();return}if(tab===4){arcade();return}if(tab===0){").replace('</script>',read('manage.js')+read('moderate.js')+'\n</script>')
P('admin.html').write_text(s)

exec(read('pwa-build.py'))
