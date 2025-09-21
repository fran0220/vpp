#!/bin/bash

# PowerTrading 开发环境启动脚本
# 同时启动前端和后端服务

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 日志函数
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查依赖
check_dependencies() {
    log_info "检查系统依赖..."
    
    # 检查 Node.js
    if ! command -v node &> /dev/null; then
        log_error "Node.js 未安装，请先安装 Node.js 18+"
        exit 1
    fi
    
    # 检查 Python
    if ! command -v python3 &> /dev/null; then
        log_error "Python3 未安装，请先安装 Python 3.11+"
        exit 1
    fi
    
    # 检查 UV
    if ! command -v uv &> /dev/null; then
        log_warning "UV 未安装，将使用 pip 安装依赖"
        USE_UV=false
    else
        USE_UV=true
    fi
    
    log_success "依赖检查完成"
}

# 安装前端依赖
install_frontend_deps() {
    log_info "安装前端依赖..."
    cd frontend
    
    if [ ! -d "node_modules" ]; then
        npm install
        log_success "前端依赖安装完成"
    else
        log_info "前端依赖已存在，跳过安装"
    fi
    
    cd ..
}

# 安装后端依赖
install_backend_deps() {
    log_info "安装后端依赖..."
    cd backend
    
    if [ "$USE_UV" = true ]; then
        uv sync
        log_success "后端依赖安装完成 (使用 UV)"
    else
        pip install -r requirements.txt
        log_success "后端依赖安装完成 (使用 pip)"
    fi
    
    cd ..
}

# 检查环境配置
check_env_config() {
    log_info "检查环境配置..."
    
    # 检查后端环境配置
    if [ ! -f "backend/.env" ]; then
        log_warning "后端 .env 文件不存在，从模板复制..."
        cp backend/.env.example backend/.env
    fi
    
    # 检查前端环境配置
    if [ ! -f "frontend/.env.local" ]; then
        log_warning "前端 .env.local 文件不存在，请检查配置"
    fi
    
    log_success "环境配置检查完成"
}

# 启动后端服务
start_backend() {
    log_info "启动后端服务..."
    cd backend
    
    if [ "$USE_UV" = true ]; then
        uv run python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 &
    else
        python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 &
    fi
    
    BACKEND_PID=$!
    echo $BACKEND_PID > ../backend.pid
    cd ..
    
    log_success "后端服务已启动 (PID: $BACKEND_PID)"
}

# 启动前端服务
start_frontend() {
    log_info "启动前端服务..."
    cd frontend
    
    npm run dev &
    FRONTEND_PID=$!
    echo $FRONTEND_PID > ../frontend.pid
    cd ..
    
    log_success "前端服务已启动 (PID: $FRONTEND_PID)"
}

# 等待服务启动
wait_for_services() {
    log_info "等待服务启动..."
    
    # 等待后端服务
    for i in {1..30}; do
        if curl -s http://localhost:8000/ > /dev/null 2>&1; then
            log_success "后端服务已就绪 (http://localhost:8000)"
            break
        fi
        sleep 1
    done
    
    # 等待前端服务
    for i in {1..30}; do
        if curl -s http://localhost:3000/ > /dev/null 2>&1; then
            log_success "前端服务已就绪 (http://localhost:3000)"
            break
        fi
        sleep 1
    done
}

# 清理函数
cleanup() {
    log_info "正在停止服务..."
    
    if [ -f "backend.pid" ]; then
        BACKEND_PID=$(cat backend.pid)
        kill $BACKEND_PID 2>/dev/null || true
        rm backend.pid
        log_info "后端服务已停止"
    fi
    
    if [ -f "frontend.pid" ]; then
        FRONTEND_PID=$(cat frontend.pid)
        kill $FRONTEND_PID 2>/dev/null || true
        rm frontend.pid
        log_info "前端服务已停止"
    fi
    
    log_success "清理完成"
}

# 信号处理
trap cleanup EXIT INT TERM

# 主函数
main() {
    log_info "启动 PowerTrading 开发环境..."
    
    check_dependencies
    install_frontend_deps
    install_backend_deps
    check_env_config
    
    start_backend
    sleep 3
    start_frontend
    
    wait_for_services
    
    log_success "开发环境启动完成！"
    log_info "前端地址: http://localhost:3000"
    log_info "后端地址: http://localhost:8000"
    log_info "API 文档: http://localhost:8000/docs"
    log_info ""
    log_info "按 Ctrl+C 停止服务"
    
    # 保持脚本运行
    wait
}

# 运行主函数
main "$@"
