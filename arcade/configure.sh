set -eu
umask 077
read -rs -p 'Resend API Key (隐藏输入): ' key
echo
[[ "$key" =~ ^re_[a-zA-Z0-9_-]+$ ]] || exit 1
t=$(mktemp /etc/maxweng-mail.XXXXXX)
printf 'RESEND_API_KEY=%s\n' "$key" > "$t"
mv "$t" /etc/maxweng-mail.env
unset key
systemctl restart gandengyan
echo '发信配置已保存，请在牌桌测试邮箱登录。'
