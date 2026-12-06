#!/bin/bash
# 备份脚本：MySQL 全量 + 上传图片打包，保留 7 天
# 用法: bash backup.sh  （mysqldump 走宿主机 root socket 认证，clfapp 权限不足以导出视图/结构）
set -e
cd "$(dirname "$0")"
BACKUP_DIR=/workspace/clf-data/backups
mkdir -p "$BACKUP_DIR"
STAMP=$(date +%Y%m%d_%H%M%S)
mysqldump --single-transaction --routines --triggers campus_lost_and_found | gzip > "$BACKUP_DIR/db_$STAMP.sql.gz"
tar czf "$BACKUP_DIR/uploads_$STAMP.tar.gz" -C /workspace/clf-data/uploads .
find "$BACKUP_DIR" -name "*.gz" -mtime +7 -delete
# 自检：确认 dump 包含全部 12 张表
TB=$(gunzip -c "$BACKUP_DIR/db_$STAMP.sql.gz" | grep -c "CREATE TABLE")
echo "备份完成: $STAMP (包含 ${TB} 张表结构)"
[ "$TB" -lt 12 ] && echo "警告: 表数量不足 12，备份可能不完整!" || true
ls -lh "$BACKUP_DIR" | tail -4
