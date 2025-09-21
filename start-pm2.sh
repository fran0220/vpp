#!/bin/bash

# PowerTrading PM2 启动脚本

# 颜色定义
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🚀 使用 PM2 启动 PowerTrading 系统...${NC}"

# 检查 PM2 是否安装
if ! command -v pm2 &> /dev/null; then
    echo "❌ PM2 未安装，正在安装..."
    npm install -g pm2
fi

# 创建日志目录
mkdir -p logs

# 启动服务
pm2 start ecosystem.config.js

echo -e "${GREEN}✅ PowerTrading 系统已启动！${NC}"
echo ""
echo "常用命令："
echo "  pm2 status     - 查看进程状态"
echo "  pm2 logs       - 查看实时日志"
echo "  pm2 restart all - 重启所有服务"
echo "  pm2 stop all   - 停止所有服务"
echo "  pm2 delete all - 删除所有进程"