#!/usr/bin/env python3
"""
简单的数据库连接测试
"""

import sys
import os
from pathlib import Path

# 添加项目根目录到 Python 路径
project_root = Path(__file__).parent
sys.path.insert(0, str(project_root))

import psycopg2
from app.core.config import settings


def test_connection():
    """测试数据库连接"""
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
            connect_timeout=10
        )
        
        # 测试查询
        cursor = conn.cursor()
        cursor.execute("SELECT version();")
        version = cursor.fetchone()
        
        print("✅ PostgreSQL连接成功!")
        print(f"  - 版本: {version[0]}")
        
        # 测试创建表权限
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS test_table (
                id SERIAL PRIMARY KEY,
                name VARCHAR(50)
            );
        """)
        
        cursor.execute("DROP TABLE IF EXISTS test_table;")
        print("✅ 数据库权限正常 (可创建/删除表)")
        
        cursor.close()
        conn.close()
        return True
        
    except Exception as e:
        print(f"❌ 连接失败: {e}")
        return False


if __name__ == "__main__":
    print("=" * 60)
    print("🔍 PostgreSQL 数据库连接测试")
    print("=" * 60)
    
    if test_connection():
        print("\n🎉 数据库连接测试成功!")
        sys.exit(0)
    else:
        print("\n❌ 数据库连接测试失败!")
        sys.exit(1)
