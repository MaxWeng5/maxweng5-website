set -eEu
g=/opt/gandengyan
s=/opt/maxweng-studio
for unit in gandengyan maxweng-studio; do systemctl is-active --quiet "$unit"; done
for file in server.mjs studio.mjs profile.js;do "$g/node" --check "$file"; done
"$g/node" test.mjs
"$g/node" draw.mjs
"$g/node" check.mjs
backup=$(mktemp -d /opt/maxweng-backup.XXXXXXXX)
echo "备份目录 $backup"
mkdir "$backup/game" "$backup/admin"
for f in server.mjs game.mjs profile.js players.mjs mail.mjs;do if test -f "$g/$f";then cp -p "$g/$f" "$backup/game/";fi;done
cp -p "$s"/{admin.html,server.mjs,index.html} "$backup/admin/"
umask 077
if ! test -s /etc/maxweng-bridge;then "$g/node" -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))" >/etc/maxweng-bridge;fi
for unit in gandengyan maxweng-studio;do
 path=/etc/systemd/system/$unit.service.d
 mkdir -p "$path"
 if test -f "$path/arcade.conf";then cp "$path/arcade.conf" "$backup/$unit.conf";fi
done
rollback(){
 trap - ERR
 cp -p "$backup/game/"* "$g/"
 cp -p "$backup/admin/"* "$s/"
 for unit in gandengyan maxweng-studio;do
  f=/etc/systemd/system/$unit.service.d/arcade.conf
  if test -f "$backup/$unit.conf";then cp "$backup/$unit.conf" "$f";else rm -f "$f";fi
 done
 systemctl daemon-reload
 systemctl restart gandengyan maxweng-studio
 echo '更新失败，已恢复原服务文件'
 exit 1
}
trap rollback ERR
for unit in gandengyan maxweng-studio;do
 printf '[Service]\nLoadCredential=bridge:/etc/maxweng-bridge\n' >/etc/systemd/system/$unit.service.d/arcade.conf
done
install -m644 server.mjs game.mjs players.mjs mail.mjs profile.js "$g/"
install -m644 studio.mjs "$s/server.mjs"
install -m644 admin.html index.html "$s/"
echo 'EnvironmentFile=-/etc/maxweng-mail.env' >>/etc/systemd/system/gandengyan.service.d/arcade.conf
systemctl daemon-reload
systemctl restart gandengyan maxweng-studio
curl --retry 5 --retry-connrefused --retry-delay 1 -fsS http://127.0.0.1:31882/profile.js -o served.js
cmp served.js profile.js
curl -fsS -H 'Host: play.maxweng5.com' -H 'Origin: https://play.maxweng5.com' -H 'X-Forwarded-Proto: https' -H 'Content-Type: application/json' -d '{"a":"state"}' http://127.0.0.1:31882/account | grep -q '"cfg"'
curl --retry 5 --retry-connrefused --retry-delay 1 -fsS -H 'Host: admin.maxweng5.com' -H 'X-Forwarded-Proto: https' http://127.0.0.1:31883/ -o served.html
cmp served.html admin.html
"$g/node" --input-type=module <<'JS'
import {readFileSync} from 'node:fs'
const r=await fetch('http://127.0.0.1:31884/',{method:'POST',headers:{Authorization:'Bearer '+readFileSync('/etc/maxweng-bridge','utf8')},body:'{}'})
if(!Array.isArray((await r.json()).rooms))throw Error('后台连接异常')
JS
trap - ERR
echo '玩家账号和游戏管理已更新，刷新牌桌和管理台即可。'
