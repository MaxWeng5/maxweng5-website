set -eEu
g=/opt/gandengyan
test -s /etc/maxweng-bridge
test -s /etc/maxweng-mail.env
"$g/node" chat-test.mjs
"$g/node" test.mjs
"$g/node" --check server.mjs
"$g/node" --check chat.js
backup=$(mktemp -d /opt/chat-backup.XXXXXXXX)
for file in players.mjs profile.js server.mjs chat.mjs chat.js;do
 if test -f "$g/$file";then cp -p "$g/$file" "$backup/";fi
done
echo "原文件已备份到 $backup"
rollback(){
 trap - ERR
 cp -p "$backup/"* "$g/"
 systemctl restart gandengyan
 echo '检查失败，已恢复原版牌桌'
 exit 1
}
trap rollback ERR
install -m644 players.mjs profile.js server.mjs chat.mjs chat.js "$g/"
systemctl restart gandengyan
curl -fsS --retry 6 --retry-connrefused --retry-delay 1 http://127.0.0.1:31882/chat-v1.js -o check.js
cmp chat.js check.js
curl -fsS http://127.0.0.1:31882/ | grep -q 'chat-v1.js'
headers=(-H 'Host: play.maxweng5.com' -H 'Origin: https://play.maxweng5.com' -H 'Content-Type: application/json' -H 'X-Forwarded-Proto: https')
curl -fsS http://127.0.0.1:31882/account "${headers[@]}" -d '{"a":"state"}'|grep -q '"mail":true'
curl -fsS http://127.0.0.1:31882/chat "${headers[@]}" -d '{"a":"chatRead"}'|grep -q '身份无效'
trap - ERR
echo '房间文字聊天已更新，请所有玩家刷新牌桌。'
