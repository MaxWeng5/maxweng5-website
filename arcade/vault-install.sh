set -eu
install -m600 vault.mjs /opt/gandengyan/vault.mjs
cat >/usr/local/sbin/maxweng-backup <<'SH'
#!/bin/bash
set -eu
exec flock -n /run/maxweng-backup.lock /opt/gandengyan/node /opt/gandengyan/vault.mjs "$@"
SH
chmod 700 /usr/local/sbin/maxweng-backup
cat >/etc/systemd/system/maxweng-backup.service <<'UNIT'
[Unit]
Description=Max W SQLite backup
[Service]
Type=oneshot
UMask=0077
Nice=15
ExecStart=/usr/local/sbin/maxweng-backup save
UNIT
cat >/etc/systemd/system/maxweng-backup.timer <<'UNIT'
[Unit]
Description=Max W daily snapshot
[Timer]
OnCalendar=*-*-* 04:00:00 Asia/Shanghai
Persistent=true
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl start maxweng-backup.service
systemctl enable --now maxweng-backup.timer
systemctl is-active --quiet maxweng-backup.timer
/usr/local/sbin/maxweng-backup list
