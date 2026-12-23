from pathlib import Path as P
import tarfile,io,base64
b=io.BytesIO()
with tarfile.open(fileobj=b,mode='w:gz') as t:
 for f in 'install.sh mail.mjs server.mjs game.mjs players.mjs profile.js admin.html studio.mjs test.mjs draw.mjs check.mjs'.split():t.add(f,arcname=f)
 t.add('../studio/index.html',arcname='index.html')
s=P('../update.command').read_text().split('\n#PAYLOAD\n')[0].replace('bash update.sh','bash install.sh')
import shlex
a="if read -r -p '已验证 auth.maxweng5.com 且准备好 Resend 密钥？输入 y 启用，回车跳过：' reply && [ \"$reply\" = y ]; then\nssh -t -o StrictHostKeyChecking=yes root@45.62.127.175 "+shlex.quote('bash -c '+shlex.quote(P('configure.sh').read_text()))+"\nfi\nexit 0"
s=s.replace('exit 0',a)
p=P('../email-login.command');p.write_text(s+'\n#PAYLOAD\n'+base64.encodebytes(b.getvalue()).decode());p.chmod(0o755)
