#!/bin/bash

# PowerTrading Frontend 生产启动脚本

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "🏗️ 构建并启动生产环境..."

# 构建项目
echo "📦 构建项目..."
npm run build

# 启动生产服务器
echo "🚀 启动生产服务器..."
HOST=${REACT_APP_HOST:-"localhost"} PORT=${REACT_APP_PORT:-3000} npm start