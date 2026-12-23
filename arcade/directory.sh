set -eEu
g=/opt/gandengyan
s=/opt/maxweng-studio
test -s /etc/maxweng-bridge
test -s /etc/maxweng-mail.env
"$g/node" test.mjs
"$g/node" --check server.mjs
"$g/node" --check profile.js
backup=$(mktemp -d /opt/email-admin-backup.XXXXXXXX)
cp -p "$g"/{players.mjs,profile.js,server.mjs} "$s/admin.html" "$backup/"
echo "原文件已备份到 $backup"
rollback(){
 trap - ERR
 cp -p "$backup"/{players.mjs,profile.js,server.mjs} "$g/"
 cp -p "$backup/admin.html" "$s/"
 systemctl restart gandengyan
 echo '检查失败，已恢复原文件'
 exit 1
}
trap rollback ERR
install -m644 players.mjs profile.js server.mjs "$g/"
install -m644 admin.html "$s/"
systemctl restart gandengyan
curl -fsS --retry 6 --retry-connrefused --retry-delay 1 'http://127.0.0.1:31882/profile.js?v=email2' -o verify.js
cmp profile.js verify.js
curl -fsS -H 'Host: admin.maxweng5.com' -H 'X-Forwarded-Proto: https' http://127.0.0.1:31883/ -o verify.html
cmp admin.html verify.html
curl -fsS http://127.0.0.1:31882/account -H 'Host: play.maxweng5.com' -H 'Origin: https://play.maxweng5.com' -H 'Content-Type: application/json' -H 'X-Forwarded-Proto: https' -d '{"a":"state"}'|grep -q '"mail":true'
"$g/node" --input-type=module <<'JS'
import {readFileSync} from 'node:fs'
const r=await fetch('http://127.0.0.1:31884/',{method:'POST',headers:{Authorization:'Bearer '+readFileSync('/etc/maxweng-bridge','utf8')},body:'{"filter":"bound"}'})
const v=await r.json()
if(!Number.isInteger(v.bound)||v.bound!==v.count||!v.people.every(x=>x.address))throw Error('邮箱查询检查失败')
console.log('账号总数',v.total,'已绑定邮箱',v.bound)
JS
trap - ERR
echo '邮箱账号管理已更新，请刷新管理台，进入游戏管理。'
