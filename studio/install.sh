set -eu
test -x /opt/gandengyan/node
/opt/gandengyan/node test.mjs
install -d -m 755 /opt/maxweng-studio
install -m 755 /opt/gandengyan/node /opt/maxweng-studio/node
install -m 644 server.mjs default.json index.html admin.html /opt/maxweng-studio/
cat >/etc/systemd/system/maxweng-studio.service <<'UNIT'
[Unit]
Description=Max W Studio
After=network.target
[Service]
DynamicUser=yes
StateDirectory=maxweng-studio
StateDirectoryMode=0700
WorkingDirectory=/opt/maxweng-studio
ExecStart=/opt/maxweng-studio/node server.mjs
Restart=on-failure
NoNewPrivileges=yes
PrivateTmp=yes
ProtectHome=yes
ProtectSystem=strict
UMask=0077
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable maxweng-studio
systemctl restart maxweng-studio
curl -fsS --retry 6 --retry-connrefused --retry-delay 1 -H 'Host: admin.maxweng5.com' http://127.0.0.1:31883/public >/dev/null
echo '后台本机检查成功。管理员密钥请存入密码管理器，不要截图或转发。'
cat /var/lib/maxweng-studio/key
echo
