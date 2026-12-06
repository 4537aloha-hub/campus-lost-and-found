FROM node:22-alpine

WORKDIR /app

# 先复制依赖清单以利用层缓存
COPY package.json package-lock.json pnpm-lock.yaml ./

# 与本地一致使用 npm（package-lock.json 存在）；不升级依赖版本
RUN npm ci --omit=dev || npm install --omit=dev

# 时区数据：容器内 Node 与宿主/MySQL(Asia/Shanghai)时间基准对齐
RUN apk add --no-cache tzdata

# 复制后端源码
COPY . .

# 上传目录结构（banners 目录仓库中不存在，运行时必需）
RUN mkdir -p /app/uploads/items /app/uploads/avatars /app/uploads/banners

ENV NODE_ENV=production \
    PORT=3000 \
    WS_PORT=3001 \
    USE_HTTPS=false \
    TZ=Asia/Shanghai

EXPOSE 3000 3001

# 无 curl/wget，用 node 做健康检查
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/category').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# app.js 与 wsServer.js 在同一进程（ws 由 chat 路由的副作用 import 启动）
CMD ["node", "app.js"]
