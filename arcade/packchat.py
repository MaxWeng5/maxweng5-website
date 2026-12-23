from pathlib import Path as P
import tarfile,io,base64
b=io.BytesIO()
with tarfile.open(fileobj=b,mode='w:gz') as t:
 for f in 'chat-install.sh chat.mjs chat.js chat-test.mjs server.mjs profile.js players.mjs admin.html test.mjs mail.mjs game.mjs'.split():t.add(f,arcname=f)
s=P('../update.command').read_text().split('\n#PAYLOAD\n')[0].replace('bash update.sh','bash chat-install.sh')
P('../room-chat.command').write_text(s+'\n#PAYLOAD\n'+base64.encodebytes(b.getvalue()).decode())
