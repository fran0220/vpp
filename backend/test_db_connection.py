#!/usr/bin/env python3
"""
数据库连接测试脚本
"""

import sys
import os
from pathlib import Path

# 添加项目根目录到 Python 路径
project_root = Path(__file__).parent
sys.path.insert(0, str(project_root))

import psycopg2
from app.core.config import settings


def test_postgresql_connection():
    """测试PostgreSQL连接"""
    print("🔄 测试PostgreSQL连接...")
    print(f"  - 主机: {settings.DB_HOST}")
    print(f"  - 端口: {settings.DB_PORT}")
    print(f"  - 数据库: {settings.DB_NAME}")
    print(f"  - 用户: {settings.DB_USER}")
    
    try:
        # 尝试连接数据库
        conn = psycopg2.connect(
            host=settings.DB_HOST,
            port=settings.DB_PORT,
            database=settings.DB_NAME,
            user=settings.DB_USER,
            password=settings.DB_PASSWORD,
            connect_timeout=5
        )
        
        # 测试查询
        cursor = conn.cursor()
        cursor.execute("SELECT version();")
        version = cursor.fetchone()
        
        print("✅ PostgreSQL连接成功!")
        print(f"  - 版本: {version[0]}")
        
        cursor.close()
        conn.close()
        return True
        
    except psycopg2.OperationalError as e:
        print(f"❌ PostgreSQL连接失败: {e}")
        return False
    except Exception as e:
        print(f"❌ 连接测试出错: {e}")
        return False


def test_alternative_connections():
    """测试其他可能的连接配置"""
    print("\n🔄 尝试其他连接配置...")
    
    # 常见的PostgreSQL端口
    alternative_ports = [5432, 5433, 5434]
    
    for port in alternative_ports:
        print(f"\n  测试端口 {port}...")
        try:
            conn = psycopg2.connect(
                host=settings.DB_HOST,
                port=port,
                database=settings.DB_NAME,
                user=settings.DB_USER,
                password=settings.DB_PASSWORD,
                connect_timeout=3
            )
            
            cursor = conn.cursor()
            cursor.execute("SELECT 1;")
            cursor.fetchone()
            
            print(f"✅ 端口 {port} 连接成功!")
            cursor.close()
            conn.close()
            return port
            
        except Exception as e:
            print(f"  ❌ 端口 {port} 连接失败: {e}")
    
    return None


def create_database_if_not_exists():
    """如果数据库不存在则创建"""
    print("\n🔄 检查数据库是否存在...")
    
    try:
        # 连接到默认数据库 postgres
        conn = psycopg2.connect(
            host=settings.DB_HOST,
            port=settings.DB_PORT,
            database="postgres",  # 连接到默认数据库
            user=settings.DB_USER,
            password=settings.DB_PASSWORD,
            connect_timeout=5
        )
        
        conn.autocommit = True
        cursor = conn.cursor()
        
        # 检查数据库是否存在
        cursor.execute(
            "SELECT 1 FROM pg_database WHERE datname = %s;",
            (settings.DB_NAME,)
        )
        
        if cursor.fetchone():
            print(f"✅ 数据库 '{settings.DB_NAME}' 已存在")
        else:
            print(f"🔄 创建数据库 '{settings.DB_NAME}'...")
            cursor.execute(f'CREATE DATABASE "{settings.DB_NAME}";')
            print(f"✅ 数据库 '{settings.DB_NAME}' 创建成功")
        
        cursor.close()
        conn.close()
        return True
        
    except Exception as e:
        print(f"❌ 数据库操作失败: {e}")
        return False


def main():
    """主函数"""
    print("=" * 60)
    print("🔍 PostgreSQL 数据库连接测试")
    print("=" * 60)
    
    # 测试主要连接
    if test_postgresql_connection():
        print("\n🎉 数据库连接测试成功!")
        return True
    
    # 尝试其他端口
    alternative_port = test_alternative_connections()
    if alternative_port:
        print(f"\n💡 建议使用端口 {alternative_port}")
        return True
    
    # 尝试创建数据库
    if create_database_if_not_exists():
        # 再次测试连接
        if test_postgresql_connection():
            print("\n🎉 数据库创建并连接成功!")
            return True
    
    print("\n❌ 所有连接尝试都失败了")
    print("\n💡 建议检查:")
    print("  1. PostgreSQL服务是否正在运行")
    print("  2. 网络连接是否正常")
    print("  3. 防火墙设置")
    print("  4. 数据库配置参数")
    
    return False


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
