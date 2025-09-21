#!/usr/bin/env python3
"""
数据库状态检查脚本
"""

import sys
import os
from pathlib import Path

# 添加项目根目录到 Python 路径
project_root = Path(__file__).parent
sys.path.insert(0, str(project_root))

from sqlalchemy import text
from app.core.database import engine, redis_client, influxdb_manager
from app.core.config import settings


def check_postgresql():
    """检查PostgreSQL连接和表状态"""
    print("🔍 检查 PostgreSQL 数据库...")
    try:
        with engine.connect() as conn:
            # 检查连接
            result = conn.execute(text("SELECT version();"))
            version = result.fetchone()[0]
            print(f"  ✅ 连接成功: {version}")
            
            # 检查表数量
            result = conn.execute(text("""
                SELECT COUNT(*) 
                FROM information_schema.tables 
                WHERE table_schema = 'public'
            """))
            table_count = result.fetchone()[0]
            print(f"  📊 数据表数量: {table_count}")
            
            # 检查用户数量
            result = conn.execute(text("SELECT COUNT(*) FROM users"))
            user_count = result.fetchone()[0]
            print(f"  👥 用户数量: {user_count}")
            
            return True
    except Exception as e:
        print(f"  ❌ PostgreSQL 连接失败: {e}")
        return False


def check_redis():
    """检查Redis连接"""
    print("\n🔍 检查 Redis 缓存...")
    try:
        if redis_client.client:
            # 测试连接
            redis_client.client.ping()
            
            # 获取信息
            info = redis_client.client.info()
            print(f"  ✅ 连接成功: Redis {info.get('redis_version', 'Unknown')}")
            print(f"  💾 已用内存: {info.get('used_memory_human', 'Unknown')}")
            print(f"  🔗 连接数: {info.get('connected_clients', 'Unknown')}")
            
            return True
        else:
            print("  ⚠️ Redis 客户端未初始化")
            return False
    except Exception as e:
        print(f"  ❌ Redis 连接失败: {e}")
        return False


def check_influxdb():
    """检查InfluxDB连接"""
    print("\n🔍 检查 InfluxDB 时序数据库...")
    try:
        if influxdb_manager.client:
            # 检查健康状态
            health = influxdb_manager.client.health()
            if health.status == "pass":
                print(f"  ✅ 连接成功: InfluxDB")
                print(f"  📊 状态: {health.status}")
                return True
            else:
                print(f"  ⚠️ 健康检查失败: {health.message}")
                return False
        else:
            print("  ⚠️ InfluxDB 客户端未初始化")
            return False
    except Exception as e:
        print(f"  ❌ InfluxDB 连接失败: {e}")
        return False


def show_database_config():
    """显示数据库配置信息"""
    print("\n📋 数据库配置信息:")
    print(f"  PostgreSQL: {settings.DB_HOST}:{settings.DB_PORT}/{settings.DB_NAME}")
    print(f"  Redis: {settings.REDIS_HOST}:{settings.REDIS_PORT}")
    print(f"  InfluxDB: {settings.INFLUXDB_URL}")


def main():
    """主函数"""
    print("=" * 60)
    print("🔍 浙江省电力交易辅助系统 - 数据库状态检查")
    print("=" * 60)
    
    show_database_config()
    
    # 检查各个数据库
    pg_ok = check_postgresql()
    redis_ok = check_redis()
    influx_ok = check_influxdb()
    
    # 总结
    print("\n" + "=" * 60)
    print("📊 检查结果汇总:")
    print(f"  PostgreSQL: {'✅ 正常' if pg_ok else '❌ 异常'}")
    print(f"  Redis: {'✅ 正常' if redis_ok else '❌ 异常'}")
    print(f"  InfluxDB: {'✅ 正常' if influx_ok else '❌ 异常'}")
    
    if pg_ok and redis_ok and influx_ok:
        print("\n🎉 所有数据库连接正常!")
        return True
    else:
        print("\n⚠️ 部分数据库连接异常，请检查配置")
        return False


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
