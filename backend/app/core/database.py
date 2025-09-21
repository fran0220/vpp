"""
浙江省电力交易辅助系统 - 数据库连接配置
"""

from sqlalchemy import create_engine, MetaData
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.pool import StaticPool
import redis
from influxdb_client import InfluxDBClient
from typing import Generator
import asyncio

from app.core.config import settings

# ================================
# PostgreSQL 数据库配置
# ================================

# 创建数据库引擎（使用 PostgreSQL）
try:
    # 使用 PostgreSQL 数据库
    engine = create_engine(
        settings.DATABASE_URL,
        pool_pre_ping=True,
        pool_recycle=300,
        pool_size=10,
        max_overflow=20,
        echo=settings.DEBUG
    )
    print(f"✅ 配置 PostgreSQL 数据库: {settings.DB_HOST}:{settings.DB_PORT}/{settings.DB_NAME}")
except Exception as e:
    print(f"❌ PostgreSQL 数据库连接配置错误: {e}")
    # 使用内存数据库作为后备
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        echo=False
    )
    print("⚠️ 使用内存数据库作为后备")

# 创建会话工厂
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# 创建基础模型类
Base = declarative_base()

# 元数据
metadata = MetaData()

def get_db() -> Generator[Session, None, None]:
    """获取数据库会话"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ================================
# Redis 缓存数据库配置
# ================================

class RedisClient:
    """Redis 客户端封装"""
    
    def __init__(self):
        self.client = None
        self._connect()
    
    def _connect(self):
        """连接 Redis"""
        try:
            # 开发环境下如果 Redis 不可用，使用内存模拟
            if settings.DEBUG:
                try:
                    self.client = redis.Redis(
                        host=settings.REDIS_HOST,
                        port=settings.REDIS_PORT,
                        password=settings.REDIS_PASSWORD,
                        decode_responses=True,
                        socket_connect_timeout=2,
                        socket_timeout=2,
                        retry_on_timeout=False
                    )
                    # 测试连接
                    self.client.ping()
                    print(f"✅ Redis 连接成功: {settings.REDIS_HOST}:{settings.REDIS_PORT}")
                except:
                    print("⚠️ Redis 不可用，使用内存模拟模式")
                    self.client = None
            else:
                self.client = redis.Redis(
                    host=settings.REDIS_HOST,
                    port=settings.REDIS_PORT,
                    password=settings.REDIS_PASSWORD,
                    decode_responses=True,
                    socket_connect_timeout=5,
                    socket_timeout=5,
                    retry_on_timeout=True,
                    health_check_interval=30
                )
                # 测试连接
                self.client.ping()
                print(f"✅ Redis 连接成功: {settings.REDIS_HOST}:{settings.REDIS_PORT}")
        except Exception as e:
            print(f"❌ Redis 连接失败: {e}")
            self.client = None
    
    def get(self, key: str):
        """获取缓存值"""
        if not self.client:
            return None
        try:
            return self.client.get(key)
        except Exception as e:
            print(f"Redis GET 错误: {e}")
            return None
    
    def set(self, key: str, value: str, ex: int = None):
        """设置缓存值"""
        if not self.client:
            return False
        try:
            return self.client.set(key, value, ex=ex)
        except Exception as e:
            print(f"Redis SET 错误: {e}")
            return False
    
    def delete(self, key: str):
        """删除缓存值"""
        if not self.client:
            return False
        try:
            return self.client.delete(key)
        except Exception as e:
            print(f"Redis DELETE 错误: {e}")
            return False
    
    def exists(self, key: str):
        """检查键是否存在"""
        if not self.client:
            return False
        try:
            return self.client.exists(key)
        except Exception as e:
            print(f"Redis EXISTS 错误: {e}")
            return False

# 创建全局 Redis 客户端实例
redis_client = RedisClient()

# ================================
# InfluxDB 时序数据库配置
# ================================

class InfluxDBManager:
    """InfluxDB 客户端管理器"""
    
    def __init__(self):
        self.client = None
        self.write_api = None
        self.query_api = None
        self._connect()
    
    def _connect(self):
        """连接 InfluxDB"""
        try:
            # 开发环境下如果 InfluxDB 不可用，跳过连接
            if settings.DEBUG:
                try:
                    self.client = InfluxDBClient(
                        url=settings.INFLUXDB_URL,
                        token=settings.INFLUXDB_TOKEN,
                        org=settings.INFLUXDB_ORG,
                        timeout=5000
                    )

                    # 创建写入和查询 API
                    self.write_api = self.client.write_api()
                    self.query_api = self.client.query_api()

                    # 测试连接
                    health = self.client.health()
                    if health.status == "pass":
                        print(f"✅ InfluxDB 连接成功: {settings.INFLUXDB_URL}")
                    else:
                        print(f"⚠️ InfluxDB 健康检查失败: {health.message}")
                except:
                    print("⚠️ InfluxDB 不可用，跳过时序数据存储")
                    self.client = None
            else:
                self.client = InfluxDBClient(
                    url=settings.INFLUXDB_URL,
                    token=settings.INFLUXDB_TOKEN,
                    org=settings.INFLUXDB_ORG,
                    timeout=10000
                )

                # 创建写入和查询 API
                self.write_api = self.client.write_api()
                self.query_api = self.client.query_api()

                # 测试连接
                health = self.client.health()
                if health.status == "pass":
                    print(f"✅ InfluxDB 连接成功: {settings.INFLUXDB_URL}")
                else:
                    print(f"⚠️ InfluxDB 健康检查失败: {health.message}")

        except Exception as e:
            print(f"❌ InfluxDB 连接失败: {e}")
            self.client = None
    
    def write_point(self, measurement: str, tags: dict, fields: dict, timestamp=None):
        """写入数据点"""
        if not self.write_api:
            return False
        
        try:
            from influxdb_client import Point
            
            point = Point(measurement)
            
            # 添加标签
            for key, value in tags.items():
                point = point.tag(key, value)
            
            # 添加字段
            for key, value in fields.items():
                point = point.field(key, value)
            
            # 添加时间戳
            if timestamp:
                point = point.time(timestamp)
            
            # 写入数据
            self.write_api.write(
                bucket=settings.INFLUXDB_BUCKET,
                org=settings.INFLUXDB_ORG,
                record=point
            )
            return True
            
        except Exception as e:
            print(f"InfluxDB 写入错误: {e}")
            return False
    
    def query_data(self, query: str):
        """查询数据"""
        if not self.query_api:
            return None
        
        try:
            result = self.query_api.query(query, org=settings.INFLUXDB_ORG)
            return result
        except Exception as e:
            print(f"InfluxDB 查询错误: {e}")
            return None
    
    def close(self):
        """关闭连接"""
        if self.client:
            self.client.close()

# 创建全局 InfluxDB 管理器实例
influxdb_manager = InfluxDBManager()

# ================================
# 数据库初始化函数
# ================================

def init_database():
    """初始化数据库"""
    try:
        # 创建所有表
        Base.metadata.create_all(bind=engine)
        print("✅ 数据库表创建成功")
        return True
    except Exception as e:
        print(f"❌ 数据库初始化失败: {e}")
        return False

def check_database_connection():
    """检查数据库连接"""
    try:
        from sqlalchemy import text
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        print("✅ PostgreSQL 数据库连接正常")
        return True
    except Exception as e:
        print(f"❌ PostgreSQL 数据库连接失败: {e}")
        return False
