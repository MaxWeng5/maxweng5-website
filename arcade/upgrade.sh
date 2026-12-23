set -eEu
g=/opt/gandengyan
s=/opt/maxweng-studio
test -s /etc/maxweng-bridge
test -s /etc/maxweng-mail.env
for f in *.js *.mjs; do "$g/node" --check "$f"; done
for f in vault-test.mjs party-test.mjs desk-test.mjs test.mjs center-test.mjs network-test.mjs chat-test.mjs community-test.mjs check.mjs draw.mjs; do "$g/node" "$f"; done
bash vault-install.sh
backup=$(mktemp -d /opt/maxweng-club.XXXXXXXX)
mkdir "$backup/game" "$backup/admin"
game=(party.mjs party.html party.js party.css home.html app.webmanifest shell.css shell.js offline.html sw.js max-180.png max-192.png max-512.png server.mjs players.mjs profile.js chat.mjs chat.js mail.mjs club.css club.js network.mjs space.js space.html community.html community.mjs game.mjs ui.js ui.css)
for f in "${game[@]}";do if test -f "$g/$f";then cp -p "$g/$f" "$backup/game/";fi;done
cp -p "$s"/{server.mjs,index.html,admin.html} "$backup/admin/"
echo "旧版本位置 $backup"
rollback(){
 trap - ERR
 cp -p "$backup/game/"* "$g/"
 cp -p "$backup/admin/"* "$s/"
 systemctl restart gandengyan maxweng-studio
 echo '检查未通过，已恢复原服务文件'
 exit 1
}
trap rollback ERR
install -m644 "${game[@]}" "$g/"
install -m644 admin.html index.html "$s/"
install -m644 studio.mjs "$s/server.mjs"
systemctl restart gandengyan maxweng-studio
url=http://127.0.0.1:31882
curl -fsS --retry 6 --retry-connrefused --retry-delay 1 "$url/community" -o check.html
cmp community.html check.html
curl -fsS "$url/space" -o check.html
cmp space.html check.html
curl -fsS "$url/"|grep -q 'club.js'
headers=(-H 'Host: play.maxweng5.com' -H 'X-Forwarded-Proto: https')
curl -fsS "$url/identity" "${headers[@]}" -H 'Origin: https://maxweng5.com' |grep -q '"community":true'
headers+=(-H 'Origin: https://play.maxweng5.com' -H 'Content-Type: application/json')
curl -fsS "$url/account" "${headers[@]}" -d '{"a":"state"}'|grep -q '"mail":true'
curl -fsS "$url/social" "${headers[@]}" -d '{"a":"messages"}'|grep -q '先登录'
curl -fsS --retry 4 --retry-connrefused -H 'Host: admin.maxweng5.com' -H 'X-Forwarded-Proto: https' http://127.0.0.1:31883/ -o check.html
cmp admin.html check.html
curl -fsS -H 'Host: admin.maxweng5.com' -H 'X-Forwarded-Proto: https' http://127.0.0.1:31883/journal -o journal.json
"$g/node" -e 'if(!Array.isArray(require("./journal.json").answers))process.exit(1)'
"$g/node" --input-type=module <<'JS'
import {readFileSync} from 'node:fs'
const r=await fetch('http://127.0.0.1:31884/',{method:'POST',headers:{Authorization:'Bearer '+readFileSync('/etc/maxweng-bridge','utf8')},body:'{"a":"wallList"}'})
if(!Array.isArray((await r.json()).rows))throw Error('社区管理自检失败')
JS
curl -fsS "$url/party" -o check.html
cmp party.html check.html
for f in party.js party.css home app.webmanifest max-180.png max-192.png max-512.png sw.js shell.css shell.js offline.html; do
 curl -fsS "$url/$f" -o check.asset
 if [ "$f" = home ];then cmp home.html check.asset;else cmp "$f" check.asset;fi
done
curl -fsS "$url/site-content" -o content.json
"$g/node" -e 'if(!Array.isArray(require("./content.json").zh))process.exit(1)'
trap - ERR
echo '匿名提问箱和个人专栏已安装。请刷新 https://admin.maxweng5.com/'
