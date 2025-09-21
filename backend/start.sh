#!/bin/bash

# PowerTrading Backend 启动脚本
# 使用 UV 管理的虚拟环境启动后端服务

set -e  # 遇到错误时退出

# 脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "🚀 启动 PowerTrading 后端服务..."

# 检查是否存在虚拟环境
if [ ! -d ".venv" ]; then
    echo "❌ 虚拟环境不存在，正在创建..."
    uv venv --python python3.11
    echo "✅ 虚拟环境创建完成"
fi

# 检查是否安装了依赖
if [ ! -f ".venv/pyvenv.cfg" ] || [ ! -d ".venv/lib" ]; then
    echo "❌ 依赖未安装，正在安装..."
    uv pip install -r requirements.txt
    echo "✅ 依赖安装完成"
fi

# UV会自动管理虚拟环境，无需手动激活
echo "🔧 使用UV管理的虚拟环境..."

# 检查环境配置文件
if [ ! -f ".env" ]; then
    echo "⚠️  .env 文件不存在，从模板复制..."
    cp .env.example .env
    echo "✅ 已创建 .env 文件，请根据需要修改配置"
fi

# 设置环境变量
export PYTHONPATH="${SCRIPT_DIR}:${PYTHONPATH}"

# 启动参数
HOST=${API_HOST:-"0.0.0.0"}
PORT=${API_PORT:-8000}
WORKERS=${API_WORKERS:-1}
RELOAD=${API_RELOAD:-true}

echo "📋 启动配置:"
echo "   - 主机: $HOST"
echo "   - 端口: $PORT"
echo "   - 工作进程: $WORKERS"
echo "   - 热重载: $RELOAD"
echo ""

# 启动服务
echo "🌟 启动 FastAPI 服务器..."
if [ "$RELOAD" = "true" ]; then
    # 开发模式：启用热重载
    uv run uvicorn app.main:app \
        --host "$HOST" \
        --port "$PORT" \
        --reload \
        --reload-dir app \
        --log-level info
else
    # 生产模式：多进程
    uv run uvicorn app.main:app \
        --host "$HOST" \
        --port "$PORT" \
        --workers "$WORKERS" \
        --log-level info
fi
