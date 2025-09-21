#!/usr/bin/env python3
"""
PowerTrading 环境变量配置检查脚本
检查所有必需的环境变量是否正确配置
"""

import os
import sys
from pathlib import Path
from typing import Dict, List, Tuple

# 项目根目录
PROJECT_ROOT = Path(__file__).parent.parent

# 必需的环境变量配置
REQUIRED_ENV_VARS = {
    "backend": {
        # 应用配置
        "DEBUG": "应用调试模式",
        "API_HOST": "API服务器主机",
        "API_PORT": "API服务器端口",
        "SECRET_KEY": "应用密钥",
        
        # 数据库配置
        "DATABASE_URL": "PostgreSQL数据库连接",
        "INFLUXDB_URL": "InfluxDB时序数据库连接",
        "INFLUXDB_TOKEN": "InfluxDB访问令牌",
        "INFLUXDB_ORG": "InfluxDB组织",
        "INFLUXDB_BUCKET": "InfluxDB存储桶",
        "REDIS_URL": "Redis缓存数据库连接",
        "REDIS_PASSWORD": "Redis密码",
        
        # 认证配置
        "JWT_SECRET_KEY": "JWT密钥",
        "JWT_ALGORITHM": "JWT算法",
        
        # NATS配置
        "NATS_URL": "NATS消息队列连接",
        "NATS_USER": "NATS用户名",
        "NATS_PASSWORD": "NATS密码",
        
        # 前端配置
        "NEXT_PUBLIC_API_BASE_URL": "前端API基础URL",
        "NEXT_PUBLIC_WS_URL": "WebSocket连接URL",
        "NEXTAUTH_URL": "NextAuth回调URL",
        "NEXTAUTH_SECRET": "NextAuth密钥",
    },
    
    "frontend": {
        # 应用配置
        "NEXT_PUBLIC_APP_NAME": "应用名称",
        "NEXT_PUBLIC_APP_VERSION": "应用版本",
        "NEXT_PUBLIC_API_BASE_URL": "API基础URL",
        "NEXT_PUBLIC_WS_URL": "WebSocket连接URL",
        
        # 认证配置
        "NEXTAUTH_URL": "NextAuth回调URL",
        "NEXTAUTH_SECRET": "NextAuth密钥",
    }
}

# 不应使用默认值的环境变量
SECURITY_VARS = [
    "SECRET_KEY",
    "JWT_SECRET_KEY", 
    "NEXTAUTH_SECRET",
    "ENCRYPTION_KEY"
]

# 默认值检查
DEFAULT_VALUES = [
    "your-secret-key-here",
    "your-jwt-secret-key-here",
    "your-nextauth-secret-key-here",
    "your-3des-encryption-key",
    "your-api-key",
    "your-api-secret"
]


def load_env_file(file_path: Path) -> Dict[str, str]:
    """加载环境变量文件"""
    env_vars = {}
    if not file_path.exists():
        return env_vars
    
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    env_vars[key.strip()] = value.strip()
    except Exception as e:
        print(f"❌ 读取环境文件失败 {file_path}: {e}")
    
    return env_vars


def check_env_vars(env_vars: Dict[str, str], required_vars: Dict[str, str], component: str) -> List[str]:
    """检查环境变量配置"""
    issues = []
    
    # 检查必需变量
    for var, desc in required_vars.items():
        if var not in env_vars:
            issues.append(f"❌ 缺失环境变量: {var} ({desc})")
        elif not env_vars[var]:
            issues.append(f"⚠️  环境变量为空: {var} ({desc})")
        elif var in SECURITY_VARS and env_vars[var] in DEFAULT_VALUES:
            issues.append(f"🔒 安全风险: {var} 仍使用默认值，请更换为安全密钥")
    
    return issues


def check_file_exists(file_path: Path, description: str) -> bool:
    """检查文件是否存在"""
    if file_path.exists():
        print(f"✅ {description}: {file_path}")
        return True
    else:
        print(f"❌ {description} 不存在: {file_path}")
        return False


def main():
    """主函数"""
    print("🔍 PowerTrading 环境变量配置检查")
    print("=" * 50)
    
    all_issues = []
    
    # 检查后端环境变量
    print("\n📋 检查后端环境变量...")
    backend_env_path = PROJECT_ROOT / "backend" / ".env"
    if check_file_exists(backend_env_path, "后端环境文件"):
        backend_env = load_env_file(backend_env_path)
        backend_issues = check_env_vars(backend_env, REQUIRED_ENV_VARS["backend"], "backend")
        all_issues.extend(backend_issues)
        
        if not backend_issues:
            print("✅ 后端环境变量配置正确")
    
    # 检查前端环境变量
    print("\n📋 检查前端环境变量...")
    frontend_env_path = PROJECT_ROOT / "frontend" / ".env.local"
    if check_file_exists(frontend_env_path, "前端环境文件"):
        frontend_env = load_env_file(frontend_env_path)
        frontend_issues = check_env_vars(frontend_env, REQUIRED_ENV_VARS["frontend"], "frontend")
        all_issues.extend(frontend_issues)
        
        if not frontend_issues:
            print("✅ 前端环境变量配置正确")
    
    # 检查根目录环境变量
    print("\n📋 检查根目录环境变量...")
    root_env_path = PROJECT_ROOT / ".env"
    check_file_exists(root_env_path, "根目录环境文件")
    
    # 输出检查结果
    print("\n" + "=" * 50)
    if all_issues:
        print("❌ 发现配置问题:")
        for issue in all_issues:
            print(f"  {issue}")
        print(f"\n总计发现 {len(all_issues)} 个问题")
        return 1
    else:
        print("✅ 所有环境变量配置正确!")
        return 0


if __name__ == "__main__":
    sys.exit(main())
