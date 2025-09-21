"""
浙江省电力交易辅助系统 - 核心配置
"""

from pydantic_settings import BaseSettings
from typing import List, Optional
import os
from pathlib import Path

class Settings(BaseSettings):
    """应用配置类"""
    
    # ================================
    # 应用基础配置
    # ================================
    APP_NAME: str = "浙江省电力交易辅助系统"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000
    
    # ================================
    # 数据库配置
    # ================================
    # PostgreSQL
    DATABASE_URL: str = "postgresql://sophon:p9unPdicriCogmEEQosw@pgm-bp1u8g26k633n1at9o.pg.rds.aliyuncs.com:5432/powertrading"
    DB_HOST: str = "pgm-bp1u8g26k633n1at9o.pg.rds.aliyuncs.com"
    DB_PORT: int = 5432
    DB_NAME: str = "powertrading"
    DB_USER: str = "sophon"
    DB_PASSWORD: str = "p9unPdicriCogmEEQosw"
    
    # InfluxDB 时序数据库
    INFLUXDB_URL: str = "http://192.168.31.162:8086"
    INFLUXDB_TOKEN: str = "tMXwgfalrDs_wKPBSbn8V_GKYYmq978T4tLhP13Vo3vxN8PwuLPzUkQk0jT9GH4_ljB0akgaX9JsNF2xoyMkWw=="
    INFLUXDB_ORG: str = "powertrading-org"
    INFLUXDB_BUCKET: str = "powertrading"
    
    # Redis 缓存数据库
    REDIS_URL: str = "redis://192.168.31.162:6379"
    REDIS_HOST: str = "192.168.31.162"
    REDIS_PORT: int = 6379
    REDIS_PASSWORD: str = "redis_rEXt8A"
    
    # ================================
    # 认证配置
    # ================================
    JWT_SECRET: str = "your-jwt-secret-key-here-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # ================================
    # 安全配置
    # ================================
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:8000",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
        "http://127.0.0.1:8000"
    ]
    RATE_LIMIT_PER_MINUTE: int = 100
    
    # ================================
    # 数据模拟配置
    # ================================
    DATA_SOURCE_TYPE: str = "mock"  # mock | real | hybrid
    MOCK_DATA_SCENARIO: str = "normal"  # normal | volatile | crisis
    SIMULATION_UPDATE_INTERVAL: int = 5  # 秒
    
    # ================================
    # 外部 API 配置
    # ================================
    ZHEJIANG_POWER_API_URL: Optional[str] = None
    ZHEJIANG_POWER_API_KEY: Optional[str] = None
    
    # ================================
    # 日志配置
    # ================================
    LOG_LEVEL: str = "INFO"
    LOG_FILE_PATH: str = "./logs/app.log"
    
    # ================================
    # WebSocket 配置
    # ================================
    WS_MAX_CONNECTIONS: int = 1000
    WS_HEARTBEAT_INTERVAL: int = 30
    
    # ================================
    # 缓存配置
    # ================================
    CACHE_TTL_REALTIME: int = 30  # 实时数据缓存时间（秒）
    CACHE_TTL_OPTIMIZATION: int = 300  # 优化结果缓存时间（秒）
    CACHE_TTL_SESSION: int = 86400  # 会话缓存时间（秒）
    
    # ================================
    # 业务配置
    # ================================
    # 风险阈值配置
    RISK_THRESHOLD_LOW: float = 0.3
    RISK_THRESHOLD_MEDIUM: float = 0.6
    RISK_THRESHOLD_HIGH: float = 0.8
    
    # 报价策略配置
    DEFAULT_STRATEGY: str = "balanced"  # conservative | balanced | aggressive
    MAX_BID_SEGMENTS: int = 10
    
    # 数据保留策略
    HOT_DATA_RETENTION_DAYS: int = 7
    WARM_DATA_RETENTION_DAYS: int = 30
    COLD_DATA_RETENTION_DAYS: int = 365
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True
        extra = "allow"  # 允许额外字段

# 创建全局配置实例
settings = Settings()

# 确保日志目录存在
log_dir = Path(settings.LOG_FILE_PATH).parent
log_dir.mkdir(parents=True, exist_ok=True)
