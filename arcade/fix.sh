set -eEu
g=/opt/gandengyan
test -s /etc/maxweng-mail.env
"$g/node" test.mjs
"$g/node" --check server.mjs
"$g/node" --check profile.js
backup=$(mktemp -d /opt/players-backup.XXXXXXXX)
cp -p "$g"/{players.mjs,profile.js,server.mjs} "$backup/"
rollback(){
 trap - ERR
 cp -p "$backup/"* "$g/"
 systemctl restart gandengyan
 echo '检查失败，已恢复原文件'
 exit 1
}
trap rollback ERR
install -m644 players.mjs profile.js server.mjs "$g/"
systemctl restart gandengyan
curl -fsS --retry 6 --retry-connrefused --retry-delay 1 'http://127.0.0.1:31882/profile.js?v=email2' -o verify.js
cmp profile.js verify.js
curl -fsS http://127.0.0.1:31882/ | grep -q 'profile.js?v=email2'
curl -fsS http://127.0.0.1:31882/account -H 'Host: play.maxweng5.com' -H 'Origin: https://play.maxweng5.com' -H 'X-Forwarded-Proto: https' -H 'Content-Type: application/json' -d '{"a":"state"}' | grep -q '"mail":true'
trap - ERR
echo '已更新并检查邮箱入口，请刷新牌桌后点击昵称绑定邮箱'
