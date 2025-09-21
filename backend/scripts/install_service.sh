#!/bin/bash

# 安装虚拟电厂数据生成服务

set -e

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查权限
check_permissions() {
    if [ "$EUID" -ne 0 ]; then
        log_error "请使用 sudo 运行此脚本"
        exit 1
    fi
}

# 创建用户和组
create_user() {
    log_info "创建系统用户和组..."
    
    if ! id "powertrading" &>/dev/null; then
        useradd --system --shell /bin/false --home-dir /opt/powertrading --create-home powertrading
        log_info "创建用户: powertrading"
    else
        log_info "用户已存在: powertrading"
    fi
}

# 创建目录结构
create_directories() {
    log_info "创建目录结构..."
    
    # 应用目录
    mkdir -p /opt/powertrading
    
    # 日志目录
    mkdir -p /var/log/powertrading
    
    # 运行时目录
    mkdir -p /var/run/powertrading
    
    # 设置权限
    chown -R powertrading:powertrading /opt/powertrading
    chown -R powertrading:powertrading /var/log/powertrading
    chown -R powertrading:powertrading /var/run/powertrading
    
    log_info "目录创建完成"
}

# 复制项目文件
copy_project_files() {
    log_info "复制项目文件..."
    
    SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
    PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
    
    # 复制后端代码
    cp -r "$PROJECT_ROOT"/* /opt/powertrading/backend/
    
    # 设置权限
    chown -R powertrading:powertrading /opt/powertrading/backend
    chmod +x /opt/powertrading/backend/data_generator_daemon.py
    
    log_info "项目文件复制完成"
}

# 安装Python依赖
install_dependencies() {
    log_info "安装Python依赖..."
    
    cd /opt/powertrading/backend
    
    # 检查requirements.txt
    if [ -f "requirements.txt" ]; then
        pip3 install -r requirements.txt
        log_info "Python依赖安装完成"
    else
        log_warn "未找到 requirements.txt 文件"
    fi
}

# 安装systemd服务
install_systemd_service() {
    log_info "安装systemd服务..."
    
    # 复制服务文件
    cp /opt/powertrading/backend/scripts/powertrading-data-generator.service /etc/systemd/system/
    
    # 重新加载systemd
    systemctl daemon-reload
    
    # 启用服务
    systemctl enable powertrading-data-generator.service
    
    log_info "systemd服务安装完成"
}

# 配置日志轮转
configure_logrotate() {
    log_info "配置日志轮转..."
    
    cat > /etc/logrotate.d/powertrading << 'EOF'
/var/log/powertrading/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 powertrading powertrading
    postrotate
        systemctl reload powertrading-data-generator.service > /dev/null 2>&1 || true
    endscript
}
EOF
    
    log_info "日志轮转配置完成"
}

# 创建管理脚本链接
create_management_script() {
    log_info "创建管理脚本..."
    
    # 复制管理脚本
    cp /opt/powertrading/backend/scripts/start_data_generator.sh /usr/local/bin/powertrading-data-service
    chmod +x /usr/local/bin/powertrading-data-service
    
    log_info "管理脚本创建完成: /usr/local/bin/powertrading-data-service"
}

# 显示安装信息
show_installation_info() {
    log_info "安装完成！"
    echo ""
    echo "服务管理命令:"
    echo "  启动服务: sudo systemctl start powertrading-data-generator"
    echo "  停止服务: sudo systemctl stop powertrading-data-generator"
    echo "  重启服务: sudo systemctl restart powertrading-data-generator"
    echo "  查看状态: sudo systemctl status powertrading-data-generator"
    echo "  查看日志: sudo journalctl -u powertrading-data-generator -f"
    echo ""
    echo "或使用管理脚本:"
    echo "  powertrading-data-service start"
    echo "  powertrading-data-service stop"
    echo "  powertrading-data-service status"
    echo "  powertrading-data-service logs -f"
    echo ""
    echo "配置文件位置:"
    echo "  应用目录: /opt/powertrading/backend"
    echo "  日志目录: /var/log/powertrading"
    echo "  服务文件: /etc/systemd/system/powertrading-data-generator.service"
    echo ""
    log_warn "请确保已正确配置数据库连接信息后再启动服务"
}

# 主安装流程
main() {
    log_info "开始安装虚拟电厂数据生成服务..."
    
    check_permissions
    create_user
    create_directories
    copy_project_files
    install_dependencies
    install_systemd_service
    configure_logrotate
    create_management_script
    show_installation_info
}

# 执行安装
main "$@"
