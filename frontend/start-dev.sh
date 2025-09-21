#!/bin/bash

# PowerTrading Frontend 开发启动脚本

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "🚀 启动 PowerTrading 前端开发服务器..."

# 检查依赖
if [ ! -d "node_modules" ]; then
    echo "❌ 依赖未安装，正在安装..."
    npm install
fi

# 启动参数
HOST=${REACT_APP_HOST:-"localhost"}
PORT=${REACT_APP_PORT:-3000}

echo "🌟 启动开发服务器 (支持热重载)..."
HOST="$HOST" PORT="$PORT" npm run dev