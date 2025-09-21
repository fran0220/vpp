#!/bin/bash

# PowerTrading Frontend 启动脚本
# 启动 React 开发服务器

set -e  # 遇到错误时退出

# 脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "🚀 启动 PowerTrading 前端服务..."

# 检查 Node.js 和 npm
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装，请先安装 Node.js"
    exit 1
fi

if ! command -v npm &> /dev/null; then
    echo "❌ npm 未安装，请先安装 npm"
    exit 1
fi

echo "📋 环境信息:"
echo "   - Node.js: $(node --version)"
echo "   - npm: $(npm --version)"
echo ""

# 检查是否安装了依赖
if [ ! -d "node_modules" ]; then
    echo "❌ 依赖未安装，正在安装..."
    npm install
    echo "✅ 依赖安装完成"
fi

# 检查环境配置文件
if [ ! -f ".env.local" ]; then
    echo "⚠️  .env.local 文件不存在，创建默认配置..."
    cat > .env.local << EOF
# PowerTrading Frontend 环境配置

# API 服务器地址 - 使用环境变量或默认值
NEXT_PUBLIC_API_BASE_URL=\${NEXT_PUBLIC_API_BASE_URL:-http://127.0.0.1:8000}
NEXT_PUBLIC_WS_URL=\${NEXT_PUBLIC_WS_URL:-ws://127.0.0.1:8000/ws/realtime}

# 应用配置
NEXT_PUBLIC_APP_NAME=浙江省虚拟电厂运营管理系统
NEXT_PUBLIC_APP_VERSION=2.0.0
NEXT_PUBLIC_APP_DESCRIPTION=浙江省虚拟电厂运营管理系统

# 开发配置
GENERATE_SOURCEMAP=true
FAST_REFRESH=true

# 浏览器配置
BROWSER=default
EOF
    echo "✅ 已创建 .env.local 文件"
fi

# 启动参数
HOST=${REACT_APP_HOST:-"localhost"}
PORT=${REACT_APP_PORT:-3000}

echo "📋 启动配置:"
echo "   - 主机: $HOST"
echo "   - 端口: $PORT"
echo "   - API地址: ${NEXT_PUBLIC_API_BASE_URL:-http://127.0.0.1:8000}"
echo "   - WebSocket地址: ${NEXT_PUBLIC_WS_URL:-ws://127.0.0.1:8000/ws/realtime}"
echo ""

# 构建并启动生产服务器
echo "📦 构建项目..."
npm run build

echo "🚀 启动生产服务器..."
HOST="$HOST" PORT="$PORT" npm start
