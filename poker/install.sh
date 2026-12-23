set -euo pipefail
test "$(uname -m)" = x86_64
dir=/opt/gandengyan
unit=/etc/systemd/system/gandengyan.service
if [ -e "$dir" ] || [ -e "$unit" ] || ss -ltnH 'sport = :31882' | grep -q .; then echo '目录、服务或端口已占用，已停止。'; exit 1; fi
url=https://nodejs.org/dist/latest-v24.x
curl -fsS --max-time 45 "$url/SHASUMS256.txt" > sums
grep '  node-v24\.[0-9]*\.[0-9]*-linux-x64.tar\.gz$' sums > check
file=$(awk '{print $2}' check)
curl -fsS --max-time 240 "$url/$file" -o "$file"
sha256sum -c check
tar -xzf "$file" --strip-components=2 "${file%.tar.gz}/bin/node"
mkdir "$dir"
install -m755 node "$dir/"
install -m644 ui.js ui.css game.mjs server.mjs "$dir/"
cat > "$unit" <<'UNIT'
[Unit]
Description=Gandengyan
After=network.target
[Service]
DynamicUser=yes
StateDirectory=gandengyan
WorkingDirectory=/opt/gandengyan
Environment=PORT=31882
ExecStart=/opt/gandengyan/node /opt/gandengyan/server.mjs
Restart=on-failure
NoNewPrivileges=yes
PrivateTmp=yes
ProtectHome=yes
ProtectSystem=strict
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now gandengyan
sleep 2
curl -fsS http://127.0.0.1:31882/ >/dev/null
echo 'VPS 本机检查成功。外网待测 http://45.62.127.175:31882/ （临时 HTTP 测试，无加密）'
