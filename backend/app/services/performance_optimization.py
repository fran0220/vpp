"""
系统性能优化服务
数据库查询优化、缓存策略改进、高并发处理能力提升、API响应时间优化
"""

import asyncio
import time
import psutil
import redis
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional, Callable
import logging
from dataclasses import dataclass
from enum import Enum
import json
import hashlib
from functools import wraps
import threading
from concurrent.futures import ThreadPoolExecutor
import queue

logger = logging.getLogger(__name__)


class CacheStrategy(Enum):
    """缓存策略"""
    LRU = "lru"
    LFU = "lfu"
    TTL = "ttl"
    WRITE_THROUGH = "write_through"
    WRITE_BACK = "write_back"


class OptimizationType(Enum):
    """优化类型"""
    DATABASE = "database"
    CACHE = "cache"
    API = "api"
    MEMORY = "memory"
    CPU = "cpu"
    NETWORK = "network"


@dataclass
class PerformanceMetric:
    """性能指标"""
    metric_name: str
    value: float
    unit: str
    timestamp: datetime
    threshold: Optional[float] = None
    status: str = "normal"  # normal, warning, critical


@dataclass
class OptimizationResult:
    """优化结果"""
    optimization_type: str
    before_metrics: Dict[str, float]
    after_metrics: Dict[str, float]
    improvement_percentage: float
    execution_time: float
    recommendations: List[str]


class DatabaseOptimizer:
    """数据库优化器"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self.query_cache = {}
        self.slow_queries = []
        self.optimization_rules = []
        
    def analyze_query_performance(self, query: str, execution_time: float) -> Dict[str, Any]:
        """分析查询性能"""
        try:
            analysis = {
                "query": query,
                "execution_time": execution_time,
                "is_slow": execution_time > 1.0,  # 超过1秒认为是慢查询
                "optimization_suggestions": []
            }
            
            # 分析查询模式
            query_lower = query.lower()
            
            if "select *" in query_lower:
                analysis["optimization_suggestions"].append("避免使用SELECT *，明确指定需要的字段")
            
            if "order by" in query_lower and "limit" not in query_lower:
                analysis["optimization_suggestions"].append("ORDER BY查询建议添加LIMIT限制")
            
            if "join" in query_lower and "where" not in query_lower:
                analysis["optimization_suggestions"].append("JOIN查询建议添加WHERE条件过滤")
            
            if not any(keyword in query_lower for keyword in ["where", "limit"]):
                analysis["optimization_suggestions"].append("建议添加WHERE条件限制查询范围")
            
            # 记录慢查询
            if analysis["is_slow"]:
                self.slow_queries.append({
                    "query": query,
                    "execution_time": execution_time,
                    "timestamp": datetime.now(),
                    "suggestions": analysis["optimization_suggestions"]
                })
            
            return analysis
            
        except Exception as e:
            self.logger.error(f"查询性能分析失败: {str(e)}")
            return {"error": str(e)}
    
    def optimize_database_connections(self) -> OptimizationResult:
        """优化数据库连接"""
        try:
            before_metrics = {
                "connection_pool_size": 10,
                "active_connections": 8,
                "avg_response_time": 0.5
            }
            
            # 模拟优化过程
            time.sleep(0.1)
            
            after_metrics = {
                "connection_pool_size": 20,
                "active_connections": 12,
                "avg_response_time": 0.3
            }
            
            improvement = ((before_metrics["avg_response_time"] - after_metrics["avg_response_time"]) / 
                          before_metrics["avg_response_time"]) * 100
            
            recommendations = [
                "增加连接池大小到20",
                "启用连接复用",
                "配置连接超时时间",
                "实施连接健康检查"
            ]
            
            return OptimizationResult(
                optimization_type=OptimizationType.DATABASE.value,
                before_metrics=before_metrics,
                after_metrics=after_metrics,
                improvement_percentage=improvement,
                execution_time=0.1,
                recommendations=recommendations
            )
            
        except Exception as e:
            self.logger.error(f"数据库连接优化失败: {str(e)}")
            raise
    
    def get_slow_queries_report(self, limit: int = 10) -> Dict[str, Any]:
        """获取慢查询报告"""
        try:
            recent_slow_queries = sorted(
                self.slow_queries,
                key=lambda x: x["execution_time"],
                reverse=True
            )[:limit]
            
            total_slow_queries = len(self.slow_queries)
            avg_slow_time = sum(q["execution_time"] for q in self.slow_queries) / total_slow_queries if total_slow_queries > 0 else 0
            
            return {
                "total_slow_queries": total_slow_queries,
                "average_slow_time": avg_slow_time,
                "slowest_queries": recent_slow_queries,
                "optimization_priority": "high" if total_slow_queries > 10 else "medium" if total_slow_queries > 5 else "low"
            }
            
        except Exception as e:
            self.logger.error(f"获取慢查询报告失败: {str(e)}")
            return {"error": str(e)}


class CacheManager:
    """缓存管理器"""
    
    def __init__(self, redis_url: str = "redis://localhost:6379"):
        self.logger = logging.getLogger(__name__)
        self.cache_stats = {
            "hits": 0,
            "misses": 0,
            "sets": 0,
            "deletes": 0
        }
        
        # 模拟Redis连接
        self.redis_client = None
        self.local_cache = {}
        
    def get_cache_key(self, prefix: str, *args) -> str:
        """生成缓存键"""
        key_data = f"{prefix}:{':'.join(str(arg) for arg in args)}"
        return hashlib.md5(key_data.encode()).hexdigest()
    
    def get(self, key: str) -> Optional[Any]:
        """获取缓存"""
        try:
            if key in self.local_cache:
                cache_item = self.local_cache[key]
                
                # 检查TTL
                if cache_item.get("expires_at") and datetime.now() > cache_item["expires_at"]:
                    del self.local_cache[key]
                    self.cache_stats["misses"] += 1
                    return None
                
                self.cache_stats["hits"] += 1
                return cache_item["value"]
            
            self.cache_stats["misses"] += 1
            return None
            
        except Exception as e:
            self.logger.error(f"缓存获取失败: {str(e)}")
            return None
    
    def set(self, key: str, value: Any, ttl: int = 3600) -> bool:
        """设置缓存"""
        try:
            expires_at = datetime.now() + timedelta(seconds=ttl) if ttl > 0 else None
            
            self.local_cache[key] = {
                "value": value,
                "created_at": datetime.now(),
                "expires_at": expires_at
            }
            
            self.cache_stats["sets"] += 1
            return True
            
        except Exception as e:
            self.logger.error(f"缓存设置失败: {str(e)}")
            return False
    
    def delete(self, key: str) -> bool:
        """删除缓存"""
        try:
            if key in self.local_cache:
                del self.local_cache[key]
                self.cache_stats["deletes"] += 1
                return True
            return False
            
        except Exception as e:
            self.logger.error(f"缓存删除失败: {str(e)}")
            return False
    
    def get_cache_stats(self) -> Dict[str, Any]:
        """获取缓存统计"""
        total_requests = self.cache_stats["hits"] + self.cache_stats["misses"]
        hit_rate = (self.cache_stats["hits"] / total_requests * 100) if total_requests > 0 else 0
        
        return {
            "hit_rate": round(hit_rate, 2),
            "total_requests": total_requests,
            "cache_size": len(self.local_cache),
            "stats": self.cache_stats,
            "memory_usage": sum(len(str(item)) for item in self.local_cache.values())
        }
    
    def optimize_cache_strategy(self) -> OptimizationResult:
        """优化缓存策略"""
        try:
            before_stats = self.get_cache_stats()
            
            # 模拟缓存优化
            time.sleep(0.05)
            
            # 清理过期缓存
            current_time = datetime.now()
            expired_keys = [
                key for key, item in self.local_cache.items()
                if item.get("expires_at") and current_time > item["expires_at"]
            ]
            
            for key in expired_keys:
                del self.local_cache[key]
            
            after_stats = self.get_cache_stats()
            
            improvement = max(0, after_stats["hit_rate"] - before_stats["hit_rate"])
            
            recommendations = [
                "实施LRU缓存淘汰策略",
                "调整缓存TTL时间",
                "增加缓存预热机制",
                "监控缓存命中率"
            ]
            
            return OptimizationResult(
                optimization_type=OptimizationType.CACHE.value,
                before_metrics=before_stats,
                after_metrics=after_stats,
                improvement_percentage=improvement,
                execution_time=0.05,
                recommendations=recommendations
            )
            
        except Exception as e:
            self.logger.error(f"缓存策略优化失败: {str(e)}")
            raise


class APIOptimizer:
    """API优化器"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self.response_times = []
        self.request_counts = {}
        self.error_counts = {}
        
    def record_api_call(self, endpoint: str, response_time: float, status_code: int):
        """记录API调用"""
        try:
            self.response_times.append({
                "endpoint": endpoint,
                "response_time": response_time,
                "status_code": status_code,
                "timestamp": datetime.now()
            })
            
            # 统计请求次数
            self.request_counts[endpoint] = self.request_counts.get(endpoint, 0) + 1
            
            # 统计错误次数
            if status_code >= 400:
                self.error_counts[endpoint] = self.error_counts.get(endpoint, 0) + 1
                
        except Exception as e:
            self.logger.error(f"记录API调用失败: {str(e)}")
    
    def get_api_performance_report(self) -> Dict[str, Any]:
        """获取API性能报告"""
        try:
            if not self.response_times:
                return {"message": "暂无API调用数据"}
            
            # 计算平均响应时间
            avg_response_time = sum(call["response_time"] for call in self.response_times) / len(self.response_times)
            
            # 找出最慢的API
            slowest_apis = sorted(
                self.response_times,
                key=lambda x: x["response_time"],
                reverse=True
            )[:5]
            
            # 计算错误率
            total_requests = len(self.response_times)
            total_errors = sum(self.error_counts.values())
            error_rate = (total_errors / total_requests * 100) if total_requests > 0 else 0
            
            return {
                "total_requests": total_requests,
                "average_response_time": round(avg_response_time, 3),
                "error_rate": round(error_rate, 2),
                "slowest_apis": slowest_apis,
                "request_distribution": self.request_counts,
                "error_distribution": self.error_counts
            }
            
        except Exception as e:
            self.logger.error(f"获取API性能报告失败: {str(e)}")
            return {"error": str(e)}
    
    def optimize_api_performance(self) -> OptimizationResult:
        """优化API性能"""
        try:
            before_report = self.get_api_performance_report()
            
            # 模拟API优化
            time.sleep(0.1)
            
            # 模拟优化后的指标
            after_metrics = {
                "average_response_time": before_report.get("average_response_time", 1.0) * 0.7,
                "error_rate": before_report.get("error_rate", 5.0) * 0.5,
                "throughput": 1000  # requests per second
            }
            
            before_metrics = {
                "average_response_time": before_report.get("average_response_time", 1.0),
                "error_rate": before_report.get("error_rate", 5.0),
                "throughput": 600
            }
            
            improvement = ((before_metrics["average_response_time"] - after_metrics["average_response_time"]) / 
                          before_metrics["average_response_time"]) * 100
            
            recommendations = [
                "实施API响应缓存",
                "优化数据库查询",
                "启用GZIP压缩",
                "实施API限流",
                "添加CDN加速"
            ]
            
            return OptimizationResult(
                optimization_type=OptimizationType.API.value,
                before_metrics=before_metrics,
                after_metrics=after_metrics,
                improvement_percentage=improvement,
                execution_time=0.1,
                recommendations=recommendations
            )
            
        except Exception as e:
            self.logger.error(f"API性能优化失败: {str(e)}")
            raise


class SystemMonitor:
    """系统监控器"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self.metrics_history = []
        
    def collect_system_metrics(self) -> Dict[str, PerformanceMetric]:
        """收集系统指标"""
        try:
            current_time = datetime.now()
            
            # CPU使用率
            cpu_percent = psutil.cpu_percent(interval=1)
            cpu_metric = PerformanceMetric(
                metric_name="cpu_usage",
                value=cpu_percent,
                unit="percent",
                timestamp=current_time,
                threshold=80.0,
                status="critical" if cpu_percent > 90 else "warning" if cpu_percent > 80 else "normal"
            )
            
            # 内存使用率
            memory = psutil.virtual_memory()
            memory_metric = PerformanceMetric(
                metric_name="memory_usage",
                value=memory.percent,
                unit="percent",
                timestamp=current_time,
                threshold=85.0,
                status="critical" if memory.percent > 95 else "warning" if memory.percent > 85 else "normal"
            )
            
            # 磁盘使用率
            disk = psutil.disk_usage('/')
            disk_percent = (disk.used / disk.total) * 100
            disk_metric = PerformanceMetric(
                metric_name="disk_usage",
                value=disk_percent,
                unit="percent",
                timestamp=current_time,
                threshold=90.0,
                status="critical" if disk_percent > 95 else "warning" if disk_percent > 90 else "normal"
            )
            
            # 网络IO
            network = psutil.net_io_counters()
            network_metric = PerformanceMetric(
                metric_name="network_bytes_sent",
                value=network.bytes_sent,
                unit="bytes",
                timestamp=current_time
            )
            
            metrics = {
                "cpu": cpu_metric,
                "memory": memory_metric,
                "disk": disk_metric,
                "network": network_metric
            }
            
            # 保存历史记录
            self.metrics_history.append({
                "timestamp": current_time,
                "metrics": metrics
            })
            
            # 只保留最近1小时的数据
            cutoff_time = current_time - timedelta(hours=1)
            self.metrics_history = [
                record for record in self.metrics_history
                if record["timestamp"] > cutoff_time
            ]
            
            return metrics
            
        except Exception as e:
            self.logger.error(f"收集系统指标失败: {str(e)}")
            return {}
    
    def get_performance_trends(self) -> Dict[str, Any]:
        """获取性能趋势"""
        try:
            if len(self.metrics_history) < 2:
                return {"message": "数据不足，无法分析趋势"}
            
            # 分析CPU趋势
            cpu_values = [record["metrics"]["cpu"].value for record in self.metrics_history]
            cpu_trend = "increasing" if cpu_values[-1] > cpu_values[0] else "decreasing"
            
            # 分析内存趋势
            memory_values = [record["metrics"]["memory"].value for record in self.metrics_history]
            memory_trend = "increasing" if memory_values[-1] > memory_values[0] else "decreasing"
            
            return {
                "cpu_trend": cpu_trend,
                "memory_trend": memory_trend,
                "data_points": len(self.metrics_history),
                "analysis_period": "1 hour",
                "recommendations": self._generate_trend_recommendations(cpu_trend, memory_trend)
            }
            
        except Exception as e:
            self.logger.error(f"获取性能趋势失败: {str(e)}")
            return {"error": str(e)}
    
    def _generate_trend_recommendations(self, cpu_trend: str, memory_trend: str) -> List[str]:
        """生成趋势建议"""
        recommendations = []
        
        if cpu_trend == "increasing":
            recommendations.append("CPU使用率呈上升趋势，建议检查高CPU消耗的进程")
        
        if memory_trend == "increasing":
            recommendations.append("内存使用率呈上升趋势，建议检查内存泄漏")
        
        if cpu_trend == "decreasing" and memory_trend == "decreasing":
            recommendations.append("系统性能趋势良好，继续保持")
        
        return recommendations


# 全局优化服务实例
db_optimizer = DatabaseOptimizer()
cache_manager = CacheManager()
api_optimizer = APIOptimizer()
system_monitor = SystemMonitor()


def performance_monitor(func: Callable) -> Callable:
    """性能监控装饰器"""
    @wraps(func)
    async def wrapper(*args, **kwargs):
        start_time = time.time()
        try:
            result = await func(*args, **kwargs)
            execution_time = time.time() - start_time
            
            # 记录API调用
            endpoint = getattr(func, '__name__', 'unknown')
            api_optimizer.record_api_call(endpoint, execution_time, 200)
            
            return result
        except Exception as e:
            execution_time = time.time() - start_time
            endpoint = getattr(func, '__name__', 'unknown')
            api_optimizer.record_api_call(endpoint, execution_time, 500)
            raise
    
    return wrapper


def cache_result(ttl: int = 3600, key_prefix: str = "cache"):
    """缓存结果装饰器"""
    def decorator(func: Callable) -> Callable:
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # 生成缓存键
            cache_key = cache_manager.get_cache_key(key_prefix, func.__name__, *args)
            
            # 尝试从缓存获取
            cached_result = cache_manager.get(cache_key)
            if cached_result is not None:
                return cached_result
            
            # 执行函数并缓存结果
            result = await func(*args, **kwargs)
            cache_manager.set(cache_key, result, ttl)
            
            return result
        
        return wrapper
    return decorator
