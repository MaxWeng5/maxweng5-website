干瞪眼 · 2–6 人
使用 Node.js 24 或更高版本，无需 npm install。在解压目录运行 node server.mjs，Mac 也可运行 ./start.command。
自己打开 http://localhost:3000 。同 Wi-Fi 的朋友使用终端打印的局域网地址，例如 http://192.168.1.8:3000 。请从这个地址创建房间并复制邀请链接。保持终端运行。
跨网络使用需部署到公网服务器。可在支持 Docker 和 HTTPS 的托管服务部署本目录，端口 3000 或环境变量 PORT，保持一个实例，使用可写持久磁盘保存 rooms.sqlite。若用 VPS，请用 HTTPS 反向代理，限制外网直接访问 3000。适用于小范围朋友局，未配置公开服务的限流和账号系统。
同一浏览器共用玩家身份。断线后用原浏览器刷新。房间最后一次操作 24 小时后失效。退出将终止当前对局。
src 为界面源码，已提供编译好的 ui.js 和 ui.css。重新构建可运行 npm install react react-dom esbuild 后执行 npx esbuild src/main.jsx --bundle --jsx=automatic --minify --outfile=ui.js，并复制 src/globals.css 为 ui.css。
