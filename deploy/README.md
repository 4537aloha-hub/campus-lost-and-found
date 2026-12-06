# 校园失物招领系统 — 云电脑部署说明（方案 B）

## 最终架构（实际验证）

```
Vercel 前端 (Vue3)
        │  VITE_API_BASE_URL / VITE_WS_URL
        ▼
Cloudflare Tunnel 容器 (clf-tunnel, Quick Tunnel, --protocol http2)
        ▼
Nginx 容器 (clf-nginx, 宿主机 127.0.0.1:8080)
        ├── /        → host.docker.internal:3000 (Express API + /uploads 静态图片)
        └── /ws      → host.docker.internal:3001 (ws WebSocket，经 Cloudflare 为 WSS)
        ▼
clf-api 容器 (node:22-alpine, host 网络, restart: unless-stopped)
        ▼
宿主机原生 MySQL 8.0.46 (仅监听 127.0.0.1:3306, systemd mysql.service)
```

**为何方案 B**：沙箱嵌套 Docker 缺少 CAP_SETFCAP，无法解包 mysql:8.0 官方镜像中含
security.capability xattr 的层（`failed to register layer: operation not permitted`，
journalctl 有记录，node/nginx/cloudflared 镜像均正常）。Node/Nginx/隧道仍容器化。

## 目录

- `deploy/` 本目录：Dockerfile、compose.yaml、nginx.conf、备份脚本
- `../api_server/` 后端源码（最小化环境变量化改造，未推送 GitHub）
- `/workspace/clf-data/`：uploads（图片持久化）、logs、mysql 备份输出
- MySQL 数据：宿主机 `/var/lib/mysql`（systemd 管理，开机自启）

## 源码最小改造清单

| 文件 | 改动 |
|---|---|
| app.js | HTTPS listen → `USE_HTTPS` 开关 + `PORT` + `trust proxy` |
| websocket/wsServer.js | 同上 + `WS_PORT` |
| config.js | JWT 密钥/有效期、SMTP 全环境变量化（原 QQ 授权码已泄露，必须更换） |
| db/index.js | 数据库连接全环境变量化 |

## 部署步骤

```bash
cd /workspace/campus-lost-and-found/deploy
cp .env.example .env   # 填写真实密码/JWT/SMTP
# 数据库（一次性）：见 initdb/ 说明，或 mysql < initdb/campus_lost_and_found.sql
bash deploy.sh         # 构建 + 启动 + 打印隧道地址
```

## 前端切换（需重新构建部署 Vercel）

- `VITE_API_BASE_URL=https://<隧道域名>`
- `VITE_WS_URL=wss://<隧道域名>/ws`

注意 Quick Tunnel 地址每次重启会变；长期建议 Cloudflare 免费账号 named tunnel。

## 运维

```bash
docker compose ps                  # 容器状态
docker compose logs -f api         # API 日志
systemctl status mysql             # 数据库
bash backup.sh                     # 备份（DB + uploads，保留 7 天）
```
