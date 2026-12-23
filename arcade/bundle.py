from pathlib import Path as P
import tarfile,io,base64
b=io.BytesIO()
with tarfile.open(fileobj=b,mode='w:gz') as t:
 for f in 'upgrade.sh vault.mjs vault-install.sh vault-test.mjs party-test.mjs desk-test.mjs party.mjs party.html party.js party.css home.html app.webmanifest shell.css shell.js offline.html sw.js max-180.png max-192.png max-512.png server.mjs players.mjs profile.js chat.mjs chat.js mail.mjs club.css club.js network.mjs space.js space.html community.html community.mjs game.mjs studio.mjs test.mjs center-test.mjs network-test.mjs chat-test.mjs community-test.mjs check.mjs draw.mjs admin.html'.split():t.add(f.replace(".html","-app.html") if f in ["space.html","community.html"] else f,arcname=f)
 for f in ['ui.js','ui.css']:t.add('../work/pack/'+f,arcname=f)
 t.add('../studio/default.json',arcname='default.json')
 t.add('../studio/index.html',arcname='index.html')
s=P('../update.command').read_text().split('\n#PAYLOAD\n')[0].replace('bash update.sh','bash upgrade.sh')
P('../poker-practice.command').write_text(s+'\n#PAYLOAD\n'+base64.encodebytes(b.getvalue()).decode())
