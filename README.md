# 校园失物招领管理系统

基于 Vue 3 + Express 5 + MySQL + WebSocket 构建的校园失物招领平台，包含学生用户端与管理员后台，支持失物/招领发布、多维检索、认领审核、实时聊天与数据统计。

![Vue 3](https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vuedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Element Plus](https://img.shields.io/badge/Element_Plus-2.13-409EFF?logo=element&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)
![WebSocket](https://img.shields.io/badge/WebSocket-ws-010101)

## 核心功能

### 用户端

| 模块 | 主要能力 |
| --- | --- |
| 首页与公告 | 轮播图展示、系统公告查看、最新失物/招领推荐 |
| 失物招领大厅 | 按类型（寻物/招领）、分类、关键词与状态多维筛选，查看物品详情 |
| 信息发布 | 发布与编辑失物/招领信息，支持图片上传与预览 |
| 认领流程 | 提交认领申请、查看我的申请、处理待审核认领及历史记录 |
| 实时聊天 | 基于原生 WebSocket 的一对一即时沟通、在线状态与消息同步 |
| 个人中心与安全 | 资料与头像更新、邮箱验证码注册/修改密码/换绑邮箱 |

### 管理后台

| 模块 | 主要能力 |
| --- | --- |
| 数据仪表盘 | 核心指标统计、ECharts 趋势与分布可视化 |
| 物品管理 | 失物/招领信息详情查看、审核与状态维护 |
| 认领审核 | 审核用户认领申请、跟踪流转状态 |
| 分类管理 | 主分类与子分类层级配置 |
| 用户管理 | 学生用户列表查询、账号封禁/解封 |
| 公告与轮播图 | 公告发布管理、首页轮播图上传与上下架 |

## 技术栈

- **前端**：Vue 3.5、Vite 7、Vue Router 4、Pinia（含持久化）、Element Plus、ECharts 6、Axios、Sass、Lucide Icons、Day.js、原生 WebSocket
- **后端**：Node.js（ESM）、Express 5、MySQL（`mysql2`）、`ws`、JWT（`jsonwebtoken` / `express-jwt`）、Joi（`@escook/express-joi`）、Multer、Nodemailer、bcryptjs
- **部署**：Docker Compose、Nginx、Cloudflare Tunnel、宿主机 MySQL 8.0

## 系统架构

```mermaid
flowchart LR
    Client["前端 (Vue 3 / Vite)"]
    Proxy["Nginx / Cloudflare Tunnel (生产环境)"]
    API["Express API (:3000)\nREST + /uploads 静态资源"]
    WS["WebSocket 服务 (:3001)\n实时消息推送"]
    DB[("MySQL 8.0")]
    SMTP["SMTP 邮件服务"]
    Disk["本地存储 (/uploads)"]

    Client -->|HTTP / WS| Proxy
    Proxy -->|"/"| API
    Proxy -->|"/ws"| WS
    API --> DB
    API --> SMTP
    API --> Disk
    API <--> WS
```

## 目录结构

```text
campus-lost-and-found/
├── api_server/               # Node.js 后端服务
│   ├── app.js                # Express 入口（同时启动 WS 服务）
│   ├── config.js             # JWT 与 SMTP 配置（支持环境变量覆盖）
│   ├── db/                   # MySQL 连接池
│   ├── middlewares/          # 中间件（权限、限流等）
│   ├── router/               # 用户端与管理端路由
│   ├── router_handle/        # 路由业务处理
│   ├── schema/               # Joi 参数校验规则
│   ├── services/             # 业务服务（邮件等）
│   ├── uploads/              # 图片上传持久化目录
│   ├── utils/                # 后端工具函数
│   └── websocket/            # WebSocket 服务（wsServer.js）
├── client/                   # Vue 3 前端项目
│   ├── src/
│   │   ├── Views/            # 页面（frontend / admin / auth / layout / components）
│   │   ├── api/              # Axios 接口封装
│   │   ├── directives/       # 自定义指令（节流点击等）
│   │   ├── router/           # 前端与后台路由
│   │   ├── stores/           # Pinia 状态管理
│   │   ├── styles/           # 全局与后台主题样式（SCSS）
│   │   └── utils/            # 请求拦截器、WS 客户端、日期格式化等
│   ├── .env.development      # 本地开发环境变量
│   └── .env.production       # 生产构建环境变量
├── database/
│   └── campus_lost_and_found.sql  # 数据库初始化脚本
├── deploy/                   # 生产部署脚本与配置（Dockerfile / compose / nginx / backup）
└── README.md
```

## 快速开始

### 环境要求

- Node.js `^20.19.0 || >=22.12.0`
- pnpm（推荐）或 npm
- MySQL `>= 5.7`（推荐 `8.0`）

### 1. 克隆项目

```bash
git clone https://github.com/4537aloha-hub/campus-lost-and-found.git
cd campus-lost-and-found
```

### 2. 初始化数据库

创建数据库并导入初始化脚本：

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS campus_lost_and_found DEFAULT CHARSET utf8mb4;"
mysql -u root -p campus_lost_and_found < database/campus_lost_and_found.sql
```

### 3. 配置环境变量

后端关键配置均支持通过环境变量注入（默认值见 `api_server/config.js`、`api_server/db/index.js`、`api_server/app.js`、`api_server/websocket/wsServer.js`）：

| 变量名 | 说明 | 默认值 |
| --- | --- | --- |
| `PORT` | HTTP API 监听端口 | `3000` |
| `WS_PORT` | WebSocket 监听端口 | `3001` |
| `USE_HTTPS` | 是否启用后端直连 HTTPS | `false` |
| `WS_REQUIRE_TOKEN` | 是否强制 WebSocket 登录携带 JWT | `false` |
| `DB_HOST` / `DB_PORT` | MySQL 地址与端口 | `127.0.0.1` / `3306` |
| `DB_USER` / `DB_PASSWORD` | MySQL 账号与密码 | `root` / `123456` |
| `DB_NAME` | 数据库名 | `campus_lost_and_found` |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | JWT 密钥与有效期（生产环境务必覆盖） | `user_token` / `24h` |
| `SMTP_HOST` / `SMTP_PORT` | 邮件服务器与端口 | `smtp.qq.com` / `465` |
| `SMTP_USER` / `SMTP_PASS` | 发件邮箱与 SMTP 授权码 | 空 |

前端接口地址配置在 `client/.env.development`（本地默认如下）：

```env
VITE_API_BASE_URL=http://localhost:3000
VITE_WS_URL=ws://localhost:3001
```

### 4. 安装依赖并启动

```bash
# 1. 启动后端（HTTP :3000 + WebSocket :3001）
cd api_server
pnpm install
node app.js

# 2. 新开终端启动前端（:5173）
cd client
pnpm install
pnpm dev
```

启动后访问：

- 用户端：`http://localhost:5173`
- 管理后台：`http://localhost:5173/admin`

### 5. 前端常用脚本

```bash
cd client
pnpm dev      # 本地开发
pnpm build    # 生产构建
pnpm preview  # 预览构建产物
pnpm lint     # ESLint 检查与修复
```

## 生产部署

仓库 `deploy/` 目录提供了一套基于 Docker Compose 的部署配置，采用 **Nginx + Node API 容器 + Cloudflare Tunnel + 宿主机 MySQL 8.0** 架构（前端可独立部署至 Vercel 等静态托管平台）：

```bash
cd deploy
cp .env.example .env   # 填写数据库、JWT_SECRET、SMTP 授权码等配置
bash deploy.sh         # 构建并启动容器
```

部署后在前端生产环境变量中指向代理域名：

```env
VITE_API_BASE_URL=https://<your-domain>
VITE_WS_URL=wss://<your-domain>/ws
```

常用运维命令（在 `deploy/` 目录下执行）：

```bash
docker compose ps            # 查看容器状态
docker compose logs -f api   # 查看后端日志
bash backup.sh               # 备份数据库与 uploads 图片目录
bash restore.sh              # 恢复备份
```

## 安全机制

- **身份认证与鉴权**：基于 JWT（`HS256`）的无状态认证，区分普通用户与管理员路由权限
- **WebSocket 鉴权**：支持通过 `WS_REQUIRE_TOKEN=true` 强制从 Token 解析真实用户身份
- **密码与敏感信息保护**：用户密码经 `bcryptjs` 加盐哈希存储；密钥与 SMTP 凭证支持全环境变量注入
- **输入校验与频控**：后端使用 `Joi` 进行请求参数校验，邮箱验证码发送具备频率限制

## 许可证

MIT License
