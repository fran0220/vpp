#!/usr/bin/env python3
"""
数据库初始化脚本
"""

import sys
import os
from pathlib import Path

# 添加项目根目录到 Python 路径
project_root = Path(__file__).parent
sys.path.insert(0, str(project_root))

from app.core.database import engine, Base, check_database_connection, init_database
from app.core.config import settings

# 导入所有模型以确保它们被注册
from app.models import (
    User, MarketData, UnitStatus, TradingRecord,
    BiddingStrategy, BiddingTemplate, BiddingHistory,
    SettlementRecord, FinancialSummary,
    RiskAssessment, RiskAlert
)


def create_tables():
    """创建所有数据库表"""
    try:
        print("🔄 开始创建数据库表...")
        
        # 检查数据库连接
        if not check_database_connection():
            print("❌ 数据库连接失败，无法创建表")
            return False
        
        # 创建所有表
        Base.metadata.create_all(bind=engine)
        print("✅ 数据库表创建成功")
        
        # 显示创建的表
        print("\n📋 已创建的表:")
        for table_name in Base.metadata.tables.keys():
            print(f"  - {table_name}")
        
        return True
        
    except Exception as e:
        print(f"❌ 创建数据库表失败: {e}")
        return False


def create_default_users():
    """创建默认用户"""
    try:
        from sqlalchemy.orm import sessionmaker
        from app.models.user import User, UserRole
        from passlib.context import CryptContext
        import json
        
        Session = sessionmaker(bind=engine)
        session = Session()
        
        # 密码加密
        pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
        
        # 检查是否已有用户
        existing_users = session.query(User).count()
        if existing_users > 0:
            print("ℹ️ 数据库中已存在用户，跳过默认用户创建")
            session.close()
            return True
        
        print("🔄 创建默认用户...")
        
        # 创建管理员用户
        admin_user = User(
            username="admin",
            email="admin@powertrading.com",
            name="系统管理员",
            hashed_password=pwd_context.hash("admin123"),
            role=UserRole.ADMIN,
            is_active=True,
            permissions=json.dumps(["read", "write", "delete", "admin"])
        )
        
        # 创建交易员用户
        trader_user = User(
            username="trader",
            email="trader@powertrading.com", 
            name="交易员",
            hashed_password=pwd_context.hash("trader123"),
            role=UserRole.TRADER,
            is_active=True,
            permissions=json.dumps(["read", "write"])
        )
        
        # 创建观察员用户
        observer_user = User(
            username="observer",
            email="observer@powertrading.com",
            name="观察员", 
            hashed_password=pwd_context.hash("observer123"),
            role=UserRole.OBSERVER,
            is_active=True,
            permissions=json.dumps(["read"])
        )
        
        # 添加用户到数据库
        session.add_all([admin_user, trader_user, observer_user])
        session.commit()
        
        print("✅ 默认用户创建成功:")
        print("  - admin / admin123 (管理员)")
        print("  - trader / trader123 (交易员)")
        print("  - observer / observer123 (观察员)")
        
        session.close()
        return True
        
    except Exception as e:
        print(f"❌ 创建默认用户失败: {e}")
        return False


def main():
    """主函数"""
    print("=" * 60)
    print("🚀 浙江省电力交易辅助系统 - 数据库初始化")
    print("=" * 60)
    
    print(f"\n📊 数据库配置:")
    print(f"  - 类型: PostgreSQL")
    print(f"  - 主机: {settings.DB_HOST}:{settings.DB_PORT}")
    print(f"  - 数据库: {settings.DB_NAME}")
    print(f"  - 用户: {settings.DB_USER}")
    
    # 创建数据库表
    if not create_tables():
        sys.exit(1)
    
    # 创建默认用户
    if not create_default_users():
        print("⚠️ 默认用户创建失败，但数据库表已创建成功")
    
    print("\n🎉 数据库初始化完成!")
    print("\n💡 提示:")
    print("  - 可以使用默认用户登录系统")
    print("  - 建议在生产环境中修改默认密码")
    print("  - 数据库表结构已创建完成")


if __name__ == "__main__":
    main()
