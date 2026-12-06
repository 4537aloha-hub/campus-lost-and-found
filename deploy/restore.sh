#!/bin/bash
# 数据库恢复脚本：bash restore.sh /workspace/campus-backups/db_XXXX.sql.gz
set -e
cd "$(dirname "$0")"
source .env
FILE=$1
[ -f "$FILE" ] || { echo "用法: bash restore.sh <backup.sql.gz>"; exit 1; }
gunzip -c "$FILE" | docker exec -i clf-mysql sh -c "exec mysql -uroot -p\"$MYSQL_ROOT_PASSWORD\""
echo "恢复完成: $FILE"
