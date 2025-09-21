"""
市场数据自动爬取模拟器
模拟从各种数据源自动采集市场数据的功能
"""

import random
import asyncio
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
from dataclasses import dataclass
from enum import Enum
import logging
import json
import aiohttp
from urllib.parse import urljoin

logger = logging.getLogger(__name__)


class DataSource(Enum):
    """数据源类型"""
    ZHEJIANG_EXCHANGE = "zhejiang_exchange"  # 浙江电力交易中心
    NATIONAL_GRID = "national_grid"  # 国家电网
    ENERGY_BUREAU = "energy_bureau"  # 能源局
    WEATHER_SERVICE = "weather_service"  # 气象服务
    FUEL_MARKET = "fuel_market"  # 燃料市场


class DataType(Enum):
    """数据类型"""
    DAY_AHEAD_PRICE = "day_ahead_price"  # 日前电价
    REAL_TIME_PRICE = "real_time_price"  # 实时电价
    CLEARING_RESULT = "clearing_result"  # 出清结果
    LOAD_FORECAST = "load_forecast"  # 负荷预测
    GENERATION_PLAN = "generation_plan"  # 发电计划
    AUXILIARY_SERVICE = "auxiliary_service"  # 辅助服务
    WEATHER_DATA = "weather_data"  # 气象数据
    FUEL_PRICE = "fuel_price"  # 燃料价格


@dataclass
class CrawlerConfig:
    """爬虫配置"""
    source: DataSource
    data_type: DataType
    url: str
    headers: Dict[str, str]
    params: Dict[str, Any]
    interval_minutes: int
    enabled: bool
    last_crawl_time: Optional[datetime] = None


@dataclass
class MarketDataRecord:
    """市场数据记录"""
    source: DataSource
    data_type: DataType
    timestamp: datetime
    data: Dict[str, Any]
    quality: str  # GOOD, BAD, UNCERTAIN
    crawl_time: datetime


class MarketDataCrawler:
    """市场数据爬虫"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self.is_running = False
        self.crawl_tasks = []
        self.configs = self._initialize_crawler_configs()
        self.session = None
        
    def _initialize_crawler_configs(self) -> List[CrawlerConfig]:
        """初始化爬虫配置"""
        configs = []
        
        # 浙江电力交易中心 - 日前电价
        configs.append(CrawlerConfig(
            source=DataSource.ZHEJIANG_EXCHANGE,
            data_type=DataType.DAY_AHEAD_PRICE,
            url="https://api.zj-exchange.com/market/day-ahead-price",
            headers={"User-Agent": "PowerTrading-Crawler/1.0"},
            params={"format": "json", "granularity": "15min"},
            interval_minutes=60,  # 每小时爬取一次
            enabled=True
        ))
        
        # 浙江电力交易中心 - 实时电价
        configs.append(CrawlerConfig(
            source=DataSource.ZHEJIANG_EXCHANGE,
            data_type=DataType.REAL_TIME_PRICE,
            url="https://api.zj-exchange.com/market/real-time-price",
            headers={"User-Agent": "PowerTrading-Crawler/1.0"},
            params={"format": "json"},
            interval_minutes=15,  # 每15分钟爬取一次
            enabled=True
        ))
        
        # 浙江电力交易中心 - 出清结果
        configs.append(CrawlerConfig(
            source=DataSource.ZHEJIANG_EXCHANGE,
            data_type=DataType.CLEARING_RESULT,
            url="https://api.zj-exchange.com/market/clearing-results",
            headers={"User-Agent": "PowerTrading-Crawler/1.0"},
            params={"format": "json", "include_details": "true"},
            interval_minutes=30,  # 每30分钟爬取一次
            enabled=True
        ))
        
        # 国家电网 - 负荷预测
        configs.append(CrawlerConfig(
            source=DataSource.NATIONAL_GRID,
            data_type=DataType.LOAD_FORECAST,
            url="https://api.sgcc.com.cn/forecast/load",
            headers={"User-Agent": "PowerTrading-Crawler/1.0", "Authorization": "Bearer TOKEN"},
            params={"region": "zhejiang", "horizon": "24h"},
            interval_minutes=120,  # 每2小时爬取一次
            enabled=True
        ))
        
        # 气象服务 - 天气数据
        configs.append(CrawlerConfig(
            source=DataSource.WEATHER_SERVICE,
            data_type=DataType.WEATHER_DATA,
            url="https://api.weather.gov.cn/data/current",
            headers={"User-Agent": "PowerTrading-Crawler/1.0"},
            params={"location": "zhejiang", "include": "temperature,humidity,wind,solar"},
            interval_minutes=30,  # 每30分钟爬取一次
            enabled=True
        ))
        
        # 燃料市场 - 燃料价格
        configs.append(CrawlerConfig(
            source=DataSource.FUEL_MARKET,
            data_type=DataType.FUEL_PRICE,
            url="https://api.fuel-market.com/prices/current",
            headers={"User-Agent": "PowerTrading-Crawler/1.0"},
            params={"types": "coal,gas,oil", "region": "east_china"},
            interval_minutes=240,  # 每4小时爬取一次
            enabled=True
        ))
        
        return configs
    
    async def start_crawling(self):
        """启动数据爬取"""
        if self.is_running:
            self.logger.warning("数据爬取已在运行中")
            return
        
        self.is_running = True
        self.session = aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=30))
        
        # 为每个配置启动爬取任务
        for config in self.configs:
            if config.enabled:
                task = asyncio.create_task(self._crawl_loop(config))
                self.crawl_tasks.append(task)
        
        self.logger.info(f"✅ 启动了 {len(self.crawl_tasks)} 个数据爬取任务")
    
    async def stop_crawling(self):
        """停止数据爬取"""
        self.is_running = False
        
        # 取消所有爬取任务
        for task in self.crawl_tasks:
            if not task.done():
                task.cancel()
        
        # 等待所有任务完成
        if self.crawl_tasks:
            await asyncio.gather(*self.crawl_tasks, return_exceptions=True)
        
        # 关闭HTTP会话
        if self.session:
            await self.session.close()
        
        self.crawl_tasks.clear()
        self.logger.info("🛑 数据爬取已停止")
    
    async def _crawl_loop(self, config: CrawlerConfig):
        """单个数据源的爬取循环"""
        try:
            while self.is_running:
                try:
                    # 检查是否需要爬取
                    if self._should_crawl(config):
                        data = await self._crawl_data(config)
                        if data:
                            await self._process_crawled_data(data)
                            config.last_crawl_time = datetime.now()
                            self.logger.info(f"✅ 成功爬取 {config.source.value} - {config.data_type.value}")
                    
                    # 等待下次爬取
                    await asyncio.sleep(60)  # 每分钟检查一次
                    
                except Exception as e:
                    self.logger.error(f"❌ 爬取失败 {config.source.value} - {config.data_type.value}: {e}")
                    await asyncio.sleep(300)  # 出错后等待5分钟再重试
                    
        except asyncio.CancelledError:
            self.logger.info(f"爬取任务已取消: {config.source.value} - {config.data_type.value}")
    
    def _should_crawl(self, config: CrawlerConfig) -> bool:
        """判断是否需要爬取数据"""
        if not config.last_crawl_time:
            return True
        
        time_since_last_crawl = datetime.now() - config.last_crawl_time
        return time_since_last_crawl.total_seconds() >= config.interval_minutes * 60
    
    async def _crawl_data(self, config: CrawlerConfig) -> Optional[MarketDataRecord]:
        """爬取数据（模拟实现）"""
        try:
            # 模拟HTTP请求延迟
            await asyncio.sleep(random.uniform(0.5, 2.0))
            
            # 模拟网络请求成功率
            if random.random() < 0.05:  # 5%失败率
                raise Exception("网络请求失败")
            
            # 根据数据类型生成模拟数据
            data = self._generate_mock_data(config.data_type)
            
            return MarketDataRecord(
                source=config.source,
                data_type=config.data_type,
                timestamp=datetime.now(),
                data=data,
                quality="GOOD",
                crawl_time=datetime.now()
            )
            
        except Exception as e:
            self.logger.error(f"爬取数据失败: {e}")
            return None
    
    def _generate_mock_data(self, data_type: DataType) -> Dict[str, Any]:
        """生成模拟数据"""
        current_time = datetime.now()
        
        if data_type == DataType.DAY_AHEAD_PRICE:
            # 日前电价数据
            prices = []
            base_price = random.uniform(400, 600)
            for hour in range(24):
                # 模拟峰谷电价
                if 8 <= hour <= 11 or 18 <= hour <= 21:  # 峰时
                    price = base_price * random.uniform(1.2, 1.5)
                elif 23 <= hour or hour <= 6:  # 谷时
                    price = base_price * random.uniform(0.6, 0.8)
                else:  # 平时
                    price = base_price * random.uniform(0.9, 1.1)
                
                prices.append({
                    "hour": hour,
                    "price": round(price, 2),
                    "unit": "元/MWh"
                })
            
            return {
                "trading_date": (current_time + timedelta(days=1)).strftime("%Y-%m-%d"),
                "prices": prices,
                "total_volume": round(random.uniform(50000, 80000), 2),
                "avg_price": round(sum(p["price"] for p in prices) / len(prices), 2)
            }
        
        elif data_type == DataType.REAL_TIME_PRICE:
            # 实时电价数据
            return {
                "timestamp": current_time.isoformat(),
                "price": round(random.uniform(450, 550), 2),
                "unit": "元/MWh",
                "volume": round(random.uniform(2000, 4000), 2),
                "marginal_unit": f"UNIT_{random.randint(1, 10):03d}"
            }
        
        elif data_type == DataType.CLEARING_RESULT:
            # 出清结果数据
            return {
                "clearing_time": current_time.isoformat(),
                "clearing_price": round(random.uniform(480, 520), 2),
                "total_demand": round(random.uniform(45000, 55000), 2),
                "total_supply": round(random.uniform(46000, 56000), 2),
                "successful_bids": random.randint(80, 120),
                "total_bids": random.randint(150, 200)
            }
        
        elif data_type == DataType.LOAD_FORECAST:
            # 负荷预测数据
            forecasts = []
            base_load = random.uniform(40000, 50000)
            for hour in range(24):
                # 模拟负荷曲线
                if 8 <= hour <= 22:  # 白天高负荷
                    load = base_load * random.uniform(1.1, 1.3)
                else:  # 夜间低负荷
                    load = base_load * random.uniform(0.7, 0.9)
                
                forecasts.append({
                    "hour": hour,
                    "forecast_load": round(load, 2),
                    "confidence": round(random.uniform(0.85, 0.95), 3)
                })
            
            return {
                "forecast_date": (current_time + timedelta(days=1)).strftime("%Y-%m-%d"),
                "forecasts": forecasts,
                "peak_load": round(max(f["forecast_load"] for f in forecasts), 2),
                "valley_load": round(min(f["forecast_load"] for f in forecasts), 2)
            }
        
        elif data_type == DataType.WEATHER_DATA:
            # 气象数据
            return {
                "timestamp": current_time.isoformat(),
                "temperature": round(random.uniform(15, 35), 1),
                "humidity": round(random.uniform(40, 80), 1),
                "wind_speed": round(random.uniform(2, 15), 1),
                "solar_radiation": round(random.uniform(200, 1000), 2),
                "weather_condition": random.choice(["晴", "多云", "阴", "小雨", "雾"])
            }
        
        elif data_type == DataType.FUEL_PRICE:
            # 燃料价格数据
            return {
                "timestamp": current_time.isoformat(),
                "coal_price": round(random.uniform(600, 800), 2),
                "gas_price": round(random.uniform(3.5, 4.5), 2),
                "oil_price": round(random.uniform(70, 90), 2),
                "unit": {"coal": "元/吨", "gas": "元/立方米", "oil": "美元/桶"}
            }
        
        else:
            return {"message": "未知数据类型"}
    
    async def _process_crawled_data(self, data: MarketDataRecord):
        """处理爬取到的数据"""
        # 这里可以将数据存储到数据库、发送到消息队列等
        # 目前只是记录日志
        self.logger.info(f"处理数据: {data.source.value} - {data.data_type.value}")
        
        # 可以在这里添加数据验证、清洗、转换等逻辑
        if data.quality == "GOOD":
            # 存储到数据库或缓存
            pass
    
    def get_crawler_status(self) -> Dict[str, Any]:
        """获取爬虫状态"""
        status = {
            "is_running": self.is_running,
            "total_crawlers": len(self.configs),
            "active_crawlers": len([c for c in self.configs if c.enabled]),
            "crawlers": []
        }
        
        for config in self.configs:
            status["crawlers"].append({
                "source": config.source.value,
                "data_type": config.data_type.value,
                "enabled": config.enabled,
                "interval_minutes": config.interval_minutes,
                "last_crawl_time": config.last_crawl_time.isoformat() if config.last_crawl_time else None,
                "next_crawl_time": (config.last_crawl_time + timedelta(minutes=config.interval_minutes)).isoformat() 
                                 if config.last_crawl_time else "立即"
            })
        
        return status


# 全局市场数据爬虫实例
market_data_crawler = MarketDataCrawler()
