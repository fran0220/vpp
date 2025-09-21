#!/bin/bash

# PowerTrading 全栈启动脚本
# 同时启动前端和后端服务

set -e  # 遇到错误时退出

# 脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# 打印带颜色的消息
print_message() {
    local color=$1
    local message=$2
    echo -e "${color}${message}${NC}"
}

# 打印标题
print_title() {
    echo ""
    print_message $CYAN "=================================="
    print_message $CYAN "$1"
    print_message $CYAN "=================================="
    echo ""
}

# 检查端口是否被占用
check_port() {
    local port=$1
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1; then
        return 0  # 端口被占用
    else
        return 1  # 端口空闲
    fi
}

# 等待端口可用
wait_for_port() {
    local port=$1
    local service=$2
    local max_wait=30
    local count=0
    
    print_message $YELLOW "等待 $service 在端口 $port 启动..."
    
    while [ $count -lt $max_wait ]; do
        if check_port $port; then
            print_message $GREEN "✅ $service 已在端口 $port 启动"
            return 0
        fi
        sleep 1
        count=$((count + 1))
        echo -n "."
    done
    
    print_message $RED "❌ $service 启动超时"
    return 1
}

# 清理函数
cleanup() {
    print_message $YELLOW "\n🛑 正在停止服务..."
    
    # 杀死所有子进程
    jobs -p | xargs -r kill 2>/dev/null || true
    
    # 等待进程结束
    sleep 2
    
    print_message $GREEN "✅ 所有服务已停止"
    exit 0
}

# 设置信号处理
trap cleanup SIGINT SIGTERM

# 主函数
main() {
    print_title "PowerTrading 虚拟电厂运营管理系统"
    print_message $PURPLE "🏭 浙江省虚拟电厂运营管理系统 v2.0.0"
    print_message $BLUE "🚀 正在启动全栈服务..."
    
    # 检查必要的命令
    print_message $YELLOW "🔍 检查系统环境..."
    
    if ! command -v uv &> /dev/null; then
        print_message $RED "❌ UV 未安装，请先安装 UV"
        exit 1
    fi
    
    if ! command -v node &> /dev/null; then
        print_message $RED "❌ Node.js 未安装，请先安装 Node.js"
        exit 1
    fi
    
    if ! command -v npm &> /dev/null; then
        print_message $RED "❌ npm 未安装，请先安装 npm"
        exit 1
    fi
    
    print_message $GREEN "✅ 系统环境检查通过"
    
    # 配置端口
    BACKEND_PORT=${API_PORT:-8000}
    FRONTEND_PORT=${REACT_APP_PORT:-3000}
    
    # 检查端口占用
    if check_port $BACKEND_PORT; then
        print_message $YELLOW "⚠️  后端端口 $BACKEND_PORT 已被占用"
        read -p "是否继续？(y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 1
        fi
    fi
    
    if check_port $FRONTEND_PORT; then
        print_message $YELLOW "⚠️  前端端口 $FRONTEND_PORT 已被占用"
        read -p "是否继续？(y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 1
        fi
    fi
    
    print_title "启动后端服务"
    
    # 启动后端
    print_message $BLUE "🔧 启动后端服务 (端口: $BACKEND_PORT)..."
    cd backend
    chmod +x start.sh
    ./start.sh &
    BACKEND_PID=$!
    cd ..
    
    # 等待后端启动
    if ! wait_for_port $BACKEND_PORT "后端服务"; then
        print_message $RED "❌ 后端服务启动失败"
        cleanup
        exit 1
    fi
    
    print_title "启动前端服务"
    
    # 启动前端
    print_message $BLUE "🎨 启动前端服务 (端口: $FRONTEND_PORT)..."
    cd frontend
    chmod +x start.sh
    ./start.sh &
    FRONTEND_PID=$!
    cd ..
    
    # 等待前端启动
    if ! wait_for_port $FRONTEND_PORT "前端服务"; then
        print_message $RED "❌ 前端服务启动失败"
        cleanup
        exit 1
    fi
    
    print_title "服务启动完成"
    
    print_message $GREEN "🎉 PowerTrading 系统启动成功！"
    echo ""
    print_message $CYAN "📋 服务信息:"
    print_message $BLUE "   🎨 前端服务: http://localhost:$FRONTEND_PORT"
    print_message $BLUE "   🔧 后端服务: http://localhost:$BACKEND_PORT"
    print_message $BLUE "   📚 API文档: http://localhost:$BACKEND_PORT/docs"
    print_message $BLUE "   📖 ReDoc: http://localhost:$BACKEND_PORT/redoc"
    echo ""
    print_message $YELLOW "💡 提示:"
    print_message $YELLOW "   - 按 Ctrl+C 停止所有服务"
    print_message $YELLOW "   - 前端支持热重载，修改代码会自动刷新"
    print_message $YELLOW "   - 后端支持热重载，修改代码会自动重启"
    echo ""
    
    # 等待用户中断
    print_message $GREEN "✨ 系统运行中，按 Ctrl+C 停止服务..."
    wait
}

# 运行主函数
main "$@"
