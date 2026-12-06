#!/bin/bash
# 一键部署脚本（在云电脑 /workspace/campus-lost-and-found/deploy 下执行）
set -e
cd "$(dirname "$0")"

[ -f .env ] || { echo "缺少 .env，请先: cp .env.example .env 并填写密码/密钥"; exit 1; }
source .env

# 1. 初始化 SQL（仅结构，无用户数据，已审计）
mkdir -p initdb
cp ../database/campus_lost_and_found.sql initdb/ 2>/dev/null || true

# 2. 构建并启动
docker compose up -d --build

# 3. 等待并输出隧道地址
sleep 10
docker compose logs cloudflared 2>&1 | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | tail -1 || echo "隧道地址请稍后: docker compose logs cloudflared"
docker compose ps
