#!/bin/bash

# 虚拟电厂数据生成服务启动脚本

set -e

# 脚本目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# 配置
SERVICE_NAME="powertrading-data-generator"
PYTHON_SCRIPT="$PROJECT_ROOT/data_generator_daemon.py"
PID_FILE="/var/run/$SERVICE_NAME.pid"
LOG_FILE="/var/log/powertrading/data_generator.log"
USER="powertrading"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 日志函数
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查依赖
check_dependencies() {
    log_info "检查依赖..."
    
    # 检查Python
    if ! command -v python3 &> /dev/null; then
        log_error "Python3 未安装"
        exit 1
    fi
    
    # 检查项目文件
    if [ ! -f "$PYTHON_SCRIPT" ]; then
        log_error "数据生成脚本不存在: $PYTHON_SCRIPT"
        exit 1
    fi
    
    # 检查日志目录
    LOG_DIR="$(dirname "$LOG_FILE")"
    if [ ! -d "$LOG_DIR" ]; then
        log_info "创建日志目录: $LOG_DIR"
        sudo mkdir -p "$LOG_DIR"
        sudo chown -R $USER:$USER "$LOG_DIR"
    fi
    
    log_info "依赖检查完成"
}

# 检查服务状态
check_status() {
    if [ -f "$PID_FILE" ]; then
        PID=$(cat "$PID_FILE")
        if ps -p $PID > /dev/null 2>&1; then
            return 0  # 运行中
        else
            rm -f "$PID_FILE"
            return 1  # 未运行
        fi
    else
        return 1  # 未运行
    fi
}

# 启动服务
start_service() {
    log_info "启动虚拟电厂数据生成服务..."
    
    if check_status; then
        log_warn "服务已在运行中 (PID: $(cat $PID_FILE))"
        return 0
    fi
    
    check_dependencies
    
    # 切换到项目目录
    cd "$PROJECT_ROOT"
    
    # 启动服务
    nohup python3 "$PYTHON_SCRIPT" > "$LOG_FILE" 2>&1 &
    PID=$!
    
    # 保存PID
    echo $PID > "$PID_FILE"
    
    # 等待服务启动
    sleep 2
    
    if check_status; then
        log_info "服务启动成功 (PID: $PID)"
        log_info "日志文件: $LOG_FILE"
    else
        log_error "服务启动失败"
        exit 1
    fi
}

# 停止服务
stop_service() {
    log_info "停止虚拟电厂数据生成服务..."
    
    if ! check_status; then
        log_warn "服务未运行"
        return 0
    fi
    
    PID=$(cat "$PID_FILE")
    
    # 发送TERM信号
    kill -TERM $PID
    
    # 等待进程结束
    for i in {1..10}; do
        if ! ps -p $PID > /dev/null 2>&1; then
            break
        fi
        sleep 1
    done
    
    # 如果还在运行，强制杀死
    if ps -p $PID > /dev/null 2>&1; then
        log_warn "强制停止服务..."
        kill -KILL $PID
    fi
    
    rm -f "$PID_FILE"
    log_info "服务已停止"
}

# 重启服务
restart_service() {
    log_info "重启虚拟电厂数据生成服务..."
    stop_service
    sleep 2
    start_service
}

# 查看服务状态
status_service() {
    if check_status; then
        PID=$(cat "$PID_FILE")
        log_info "服务运行中 (PID: $PID)"
        
        # 显示进程信息
        ps -p $PID -o pid,ppid,cmd,etime
        
        # 显示最近的日志
        if [ -f "$LOG_FILE" ]; then
            echo ""
            log_info "最近的日志 (最后10行):"
            tail -n 10 "$LOG_FILE"
        fi
    else
        log_warn "服务未运行"
    fi
}

# 查看日志
view_logs() {
    if [ -f "$LOG_FILE" ]; then
        if [ "$1" = "-f" ]; then
            log_info "实时查看日志 (Ctrl+C 退出):"
            tail -f "$LOG_FILE"
        else
            log_info "显示最近50行日志:"
            tail -n 50 "$LOG_FILE"
        fi
    else
        log_warn "日志文件不存在: $LOG_FILE"
    fi
}

# 显示帮助
show_help() {
    echo "虚拟电厂数据生成服务管理脚本"
    echo ""
    echo "用法: $0 {start|stop|restart|status|logs|help}"
    echo ""
    echo "命令:"
    echo "  start    启动服务"
    echo "  stop     停止服务"
    echo "  restart  重启服务"
    echo "  status   查看服务状态"
    echo "  logs     查看日志 (使用 -f 参数实时查看)"
    echo "  help     显示此帮助信息"
    echo ""
    echo "示例:"
    echo "  $0 start"
    echo "  $0 logs -f"
}

# 主函数
main() {
    case "$1" in
        start)
            start_service
            ;;
        stop)
            stop_service
            ;;
        restart)
            restart_service
            ;;
        status)
            status_service
            ;;
        logs)
            view_logs "$2"
            ;;
        help|--help|-h)
            show_help
            ;;
        *)
            log_error "未知命令: $1"
            show_help
            exit 1
            ;;
    esac
}

# 检查参数
if [ $# -eq 0 ]; then
    log_error "缺少参数"
    show_help
    exit 1
fi

# 执行主函数
main "$@"
