"""
监控告警系统
系统性能监控、业务指标监控、自动告警通知、健康检查机制
"""

import asyncio
import smtplib
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional, Callable
import logging
from dataclasses import dataclass, asdict
from enum import Enum
import json
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import requests
import threading
import time

logger = logging.getLogger(__name__)


class AlertLevel(Enum):
    """告警级别"""
    INFO = "info"
    WARNING = "warning"
    ERROR = "error"
    CRITICAL = "critical"


class AlertChannel(Enum):
    """告警渠道"""
    EMAIL = "email"
    SMS = "sms"
    WEBHOOK = "webhook"
    DINGTALK = "dingtalk"
    WECHAT = "wechat"


class MetricType(Enum):
    """指标类型"""
    SYSTEM = "system"
    BUSINESS = "business"
    SECURITY = "security"
    PERFORMANCE = "performance"


@dataclass
class AlertRule:
    """告警规则"""
    rule_id: str
    name: str
    metric_name: str
    metric_type: str
    condition: str  # >, <, >=, <=, ==, !=
    threshold: float
    level: str
    channels: List[str]
    enabled: bool = True
    cooldown_minutes: int = 5
    description: str = ""


@dataclass
class Alert:
    """告警"""
    alert_id: str
    rule_id: str
    metric_name: str
    current_value: float
    threshold: float
    level: str
    message: str
    timestamp: datetime
    resolved: bool = False
    resolved_at: Optional[datetime] = None
    acknowledged: bool = False
    acknowledged_by: Optional[str] = None


@dataclass
class HealthCheck:
    """健康检查"""
    check_id: str
    name: str
    check_type: str
    endpoint: Optional[str] = None
    expected_status: int = 200
    timeout: int = 30
    interval: int = 60
    enabled: bool = True
    last_check: Optional[datetime] = None
    status: str = "unknown"  # healthy, unhealthy, unknown


class AlertManager:
    """告警管理器"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self.alert_rules: List[AlertRule] = []
        self.active_alerts: List[Alert] = []
        self.alert_history: List[Alert] = []
        self.notification_channels = {}
        self.last_alert_times = {}  # 用于冷却时间控制
        
        # 初始化默认告警规则
        self._initialize_default_rules()
        
        # 初始化通知渠道
        self._initialize_notification_channels()
    
    def _initialize_default_rules(self):
        """初始化默认告警规则"""
        default_rules = [
            AlertRule(
                rule_id="cpu_high",
                name="CPU使用率过高",
                metric_name="cpu_usage",
                metric_type=MetricType.SYSTEM.value,
                condition=">",
                threshold=80.0,
                level=AlertLevel.WARNING.value,
                channels=[AlertChannel.EMAIL.value, AlertChannel.WEBHOOK.value],
                cooldown_minutes=5,
                description="CPU使用率超过80%"
            ),
            AlertRule(
                rule_id="memory_high",
                name="内存使用率过高",
                metric_name="memory_usage",
                metric_type=MetricType.SYSTEM.value,
                condition=">",
                threshold=85.0,
                level=AlertLevel.ERROR.value,
                channels=[AlertChannel.EMAIL.value, AlertChannel.SMS.value],
                cooldown_minutes=3,
                description="内存使用率超过85%"
            ),
            AlertRule(
                rule_id="disk_full",
                name="磁盘空间不足",
                metric_name="disk_usage",
                metric_type=MetricType.SYSTEM.value,
                condition=">",
                threshold=90.0,
                level=AlertLevel.CRITICAL.value,
                channels=[AlertChannel.EMAIL.value, AlertChannel.SMS.value, AlertChannel.WEBHOOK.value],
                cooldown_minutes=10,
                description="磁盘使用率超过90%"
            ),
            AlertRule(
                rule_id="api_response_slow",
                name="API响应时间过慢",
                metric_name="api_response_time",
                metric_type=MetricType.PERFORMANCE.value,
                condition=">",
                threshold=2.0,
                level=AlertLevel.WARNING.value,
                channels=[AlertChannel.EMAIL.value],
                cooldown_minutes=5,
                description="API平均响应时间超过2秒"
            ),
            AlertRule(
                rule_id="trading_volume_low",
                name="交易量异常偏低",
                metric_name="trading_volume",
                metric_type=MetricType.BUSINESS.value,
                condition="<",
                threshold=1000.0,
                level=AlertLevel.WARNING.value,
                channels=[AlertChannel.EMAIL.value, AlertChannel.DINGTALK.value],
                cooldown_minutes=15,
                description="小时交易量低于1000MW"
            ),
            AlertRule(
                rule_id="security_violation",
                name="安全违规事件",
                metric_name="security_violations",
                metric_type=MetricType.SECURITY.value,
                condition=">",
                threshold=0,
                level=AlertLevel.CRITICAL.value,
                channels=[AlertChannel.EMAIL.value, AlertChannel.SMS.value, AlertChannel.WEBHOOK.value],
                cooldown_minutes=0,  # 安全事件不设冷却时间
                description="检测到安全违规事件"
            )
        ]
        
        self.alert_rules.extend(default_rules)
    
    def _initialize_notification_channels(self):
        """初始化通知渠道"""
        self.notification_channels = {
            AlertChannel.EMAIL.value: {
                "enabled": True,
                "smtp_server": "smtp.example.com",
                "smtp_port": 587,
                "username": "alerts@powertrading.com",
                "password": "mock_password",
                "recipients": ["admin@powertrading.com", "ops@powertrading.com"]
            },
            AlertChannel.SMS.value: {
                "enabled": True,
                "api_url": "https://api.sms-provider.com/send",
                "api_key": "mock_sms_api_key",
                "phone_numbers": ["+86138****1234", "+86139****5678"]
            },
            AlertChannel.WEBHOOK.value: {
                "enabled": True,
                "url": "https://hooks.slack.com/services/mock/webhook/url",
                "headers": {"Content-Type": "application/json"}
            },
            AlertChannel.DINGTALK.value: {
                "enabled": True,
                "webhook_url": "https://oapi.dingtalk.com/robot/send?access_token=mock_token",
                "secret": "mock_secret"
            }
        }
    
    def check_metric(self, metric_name: str, value: float, timestamp: Optional[datetime] = None) -> List[Alert]:
        """检查指标是否触发告警"""
        try:
            if timestamp is None:
                timestamp = datetime.now()
            
            triggered_alerts = []
            
            # 查找匹配的告警规则
            matching_rules = [rule for rule in self.alert_rules if rule.metric_name == metric_name and rule.enabled]
            
            for rule in matching_rules:
                # 检查冷却时间
                last_alert_key = f"{rule.rule_id}_{metric_name}"
                last_alert_time = self.last_alert_times.get(last_alert_key)
                
                if last_alert_time and rule.cooldown_minutes > 0:
                    cooldown_end = last_alert_time + timedelta(minutes=rule.cooldown_minutes)
                    if timestamp < cooldown_end:
                        continue  # 还在冷却期内
                
                # 检查条件
                condition_met = self._evaluate_condition(value, rule.condition, rule.threshold)
                
                if condition_met:
                    # 生成告警
                    alert = Alert(
                        alert_id=f"ALERT_{timestamp.strftime('%Y%m%d_%H%M%S')}_{rule.rule_id}",
                        rule_id=rule.rule_id,
                        metric_name=metric_name,
                        current_value=value,
                        threshold=rule.threshold,
                        level=rule.level,
                        message=f"{rule.name}: {metric_name}当前值{value}，{rule.condition}{rule.threshold}",
                        timestamp=timestamp
                    )
                    
                    triggered_alerts.append(alert)
                    self.active_alerts.append(alert)
                    self.alert_history.append(alert)
                    
                    # 更新最后告警时间
                    self.last_alert_times[last_alert_key] = timestamp
                    
                    # 发送通知
                    asyncio.create_task(self._send_alert_notifications(alert, rule))
                    
                    self.logger.warning(f"触发告警: {alert.message}")
            
            return triggered_alerts
            
        except Exception as e:
            self.logger.error(f"检查指标告警失败: {str(e)}")
            return []
    
    def _evaluate_condition(self, value: float, condition: str, threshold: float) -> bool:
        """评估条件"""
        if condition == ">":
            return value > threshold
        elif condition == "<":
            return value < threshold
        elif condition == ">=":
            return value >= threshold
        elif condition == "<=":
            return value <= threshold
        elif condition == "==":
            return value == threshold
        elif condition == "!=":
            return value != threshold
        else:
            return False
    
    async def _send_alert_notifications(self, alert: Alert, rule: AlertRule):
        """发送告警通知"""
        try:
            for channel in rule.channels:
                if channel in self.notification_channels and self.notification_channels[channel]["enabled"]:
                    await self._send_notification(channel, alert, rule)
                    
        except Exception as e:
            self.logger.error(f"发送告警通知失败: {str(e)}")
    
    async def _send_notification(self, channel: str, alert: Alert, rule: AlertRule):
        """发送单个通知"""
        try:
            if channel == AlertChannel.EMAIL.value:
                await self._send_email_notification(alert, rule)
            elif channel == AlertChannel.SMS.value:
                await self._send_sms_notification(alert, rule)
            elif channel == AlertChannel.WEBHOOK.value:
                await self._send_webhook_notification(alert, rule)
            elif channel == AlertChannel.DINGTALK.value:
                await self._send_dingtalk_notification(alert, rule)
                
        except Exception as e:
            self.logger.error(f"发送{channel}通知失败: {str(e)}")
    
    async def _send_email_notification(self, alert: Alert, rule: AlertRule):
        """发送邮件通知（模拟）"""
        try:
            config = self.notification_channels[AlertChannel.EMAIL.value]
            
            # 模拟邮件发送
            await asyncio.sleep(0.1)
            
            self.logger.info(f"邮件通知已发送: {alert.message} -> {config['recipients']}")
            
        except Exception as e:
            self.logger.error(f"发送邮件通知失败: {str(e)}")
    
    async def _send_sms_notification(self, alert: Alert, rule: AlertRule):
        """发送短信通知（模拟）"""
        try:
            config = self.notification_channels[AlertChannel.SMS.value]
            
            # 模拟短信发送
            await asyncio.sleep(0.1)
            
            self.logger.info(f"短信通知已发送: {alert.message} -> {config['phone_numbers']}")
            
        except Exception as e:
            self.logger.error(f"发送短信通知失败: {str(e)}")
    
    async def _send_webhook_notification(self, alert: Alert, rule: AlertRule):
        """发送Webhook通知（模拟）"""
        try:
            config = self.notification_channels[AlertChannel.WEBHOOK.value]
            
            payload = {
                "alert_id": alert.alert_id,
                "level": alert.level,
                "message": alert.message,
                "metric": alert.metric_name,
                "value": alert.current_value,
                "threshold": alert.threshold,
                "timestamp": alert.timestamp.isoformat()
            }
            
            # 模拟Webhook发送
            await asyncio.sleep(0.1)
            
            self.logger.info(f"Webhook通知已发送: {config['url']}")
            
        except Exception as e:
            self.logger.error(f"发送Webhook通知失败: {str(e)}")
    
    async def _send_dingtalk_notification(self, alert: Alert, rule: AlertRule):
        """发送钉钉通知（模拟）"""
        try:
            config = self.notification_channels[AlertChannel.DINGTALK.value]
            
            message = {
                "msgtype": "text",
                "text": {
                    "content": f"【PowerTrading告警】\n{alert.message}\n时间: {alert.timestamp.strftime('%Y-%m-%d %H:%M:%S')}"
                }
            }
            
            # 模拟钉钉发送
            await asyncio.sleep(0.1)
            
            self.logger.info(f"钉钉通知已发送: {alert.message}")
            
        except Exception as e:
            self.logger.error(f"发送钉钉通知失败: {str(e)}")
    
    def resolve_alert(self, alert_id: str, resolved_by: str = "system") -> bool:
        """解决告警"""
        try:
            for alert in self.active_alerts:
                if alert.alert_id == alert_id:
                    alert.resolved = True
                    alert.resolved_at = datetime.now()
                    
                    # 从活跃告警中移除
                    self.active_alerts.remove(alert)
                    
                    self.logger.info(f"告警已解决: {alert_id} by {resolved_by}")
                    return True
            
            return False
            
        except Exception as e:
            self.logger.error(f"解决告警失败: {str(e)}")
            return False
    
    def acknowledge_alert(self, alert_id: str, acknowledged_by: str) -> bool:
        """确认告警"""
        try:
            for alert in self.active_alerts:
                if alert.alert_id == alert_id:
                    alert.acknowledged = True
                    alert.acknowledged_by = acknowledged_by
                    
                    self.logger.info(f"告警已确认: {alert_id} by {acknowledged_by}")
                    return True
            
            return False
            
        except Exception as e:
            self.logger.error(f"确认告警失败: {str(e)}")
            return False
    
    def get_active_alerts(self, level: Optional[str] = None) -> List[Dict[str, Any]]:
        """获取活跃告警"""
        try:
            alerts = self.active_alerts
            
            if level:
                alerts = [alert for alert in alerts if alert.level == level]
            
            return [asdict(alert) for alert in alerts]
            
        except Exception as e:
            self.logger.error(f"获取活跃告警失败: {str(e)}")
            return []
    
    def get_alert_statistics(self) -> Dict[str, Any]:
        """获取告警统计"""
        try:
            total_alerts = len(self.alert_history)
            active_alerts = len(self.active_alerts)
            resolved_alerts = len([a for a in self.alert_history if a.resolved])
            
            # 按级别统计
            level_stats = {}
            for level in AlertLevel:
                level_stats[level.value] = len([a for a in self.alert_history if a.level == level.value])
            
            # 按类型统计
            type_stats = {}
            for alert in self.alert_history:
                metric_type = next((rule.metric_type for rule in self.alert_rules if rule.rule_id == alert.rule_id), "unknown")
                type_stats[metric_type] = type_stats.get(metric_type, 0) + 1
            
            return {
                "total_alerts": total_alerts,
                "active_alerts": active_alerts,
                "resolved_alerts": resolved_alerts,
                "resolution_rate": (resolved_alerts / total_alerts * 100) if total_alerts > 0 else 0,
                "level_distribution": level_stats,
                "type_distribution": type_stats,
                "last_24_hours": len([a for a in self.alert_history if a.timestamp > datetime.now() - timedelta(hours=24)])
            }
            
        except Exception as e:
            self.logger.error(f"获取告警统计失败: {str(e)}")
            return {}


class HealthCheckManager:
    """健康检查管理器"""
    
    def __init__(self, alert_manager: AlertManager):
        self.logger = logging.getLogger(__name__)
        self.alert_manager = alert_manager
        self.health_checks: List[HealthCheck] = []
        self.check_results = {}
        self.running = False
        
        # 初始化默认健康检查
        self._initialize_default_checks()
    
    def _initialize_default_checks(self):
        """初始化默认健康检查"""
        default_checks = [
            HealthCheck(
                check_id="api_health",
                name="API服务健康检查",
                check_type="http",
                endpoint="http://localhost:8000/health",
                expected_status=200,
                timeout=10,
                interval=60
            ),
            HealthCheck(
                check_id="database_health",
                name="数据库连接检查",
                check_type="database",
                timeout=5,
                interval=120
            ),
            HealthCheck(
                check_id="redis_health",
                name="Redis连接检查",
                check_type="redis",
                timeout=5,
                interval=120
            ),
            HealthCheck(
                check_id="disk_space",
                name="磁盘空间检查",
                check_type="system",
                timeout=5,
                interval=300
            )
        ]
        
        self.health_checks.extend(default_checks)
    
    async def start_monitoring(self):
        """开始监控"""
        self.running = True
        self.logger.info("健康检查监控已启动")
        
        while self.running:
            try:
                for check in self.health_checks:
                    if check.enabled:
                        await self._perform_health_check(check)
                
                await asyncio.sleep(10)  # 每10秒检查一次
                
            except Exception as e:
                self.logger.error(f"健康检查监控异常: {str(e)}")
                await asyncio.sleep(30)
    
    def stop_monitoring(self):
        """停止监控"""
        self.running = False
        self.logger.info("健康检查监控已停止")
    
    async def _perform_health_check(self, check: HealthCheck):
        """执行健康检查"""
        try:
            current_time = datetime.now()
            
            # 检查是否到了检查时间
            if check.last_check:
                next_check_time = check.last_check + timedelta(seconds=check.interval)
                if current_time < next_check_time:
                    return
            
            # 执行检查
            if check.check_type == "http":
                result = await self._check_http_endpoint(check)
            elif check.check_type == "database":
                result = await self._check_database(check)
            elif check.check_type == "redis":
                result = await self._check_redis(check)
            elif check.check_type == "system":
                result = await self._check_system(check)
            else:
                result = {"status": "unknown", "message": "未知检查类型"}
            
            # 更新检查状态
            check.last_check = current_time
            check.status = result["status"]
            
            # 保存结果
            self.check_results[check.check_id] = {
                "check_time": current_time,
                "result": result
            }
            
            # 如果检查失败，触发告警
            if result["status"] == "unhealthy":
                await self.alert_manager.check_metric(
                    f"health_check_{check.check_id}",
                    0,  # 0表示不健康
                    current_time
                )
            
        except Exception as e:
            self.logger.error(f"执行健康检查失败 {check.check_id}: {str(e)}")
            check.status = "error"
    
    async def _check_http_endpoint(self, check: HealthCheck) -> Dict[str, Any]:
        """检查HTTP端点"""
        try:
            # 模拟HTTP检查
            await asyncio.sleep(0.1)
            
            # 模拟成功响应
            return {
                "status": "healthy",
                "response_time": 0.1,
                "status_code": 200,
                "message": "HTTP端点响应正常"
            }
            
        except Exception as e:
            return {
                "status": "unhealthy",
                "message": f"HTTP检查失败: {str(e)}"
            }
    
    async def _check_database(self, check: HealthCheck) -> Dict[str, Any]:
        """检查数据库连接"""
        try:
            # 模拟数据库检查
            await asyncio.sleep(0.05)
            
            return {
                "status": "healthy",
                "response_time": 0.05,
                "message": "数据库连接正常"
            }
            
        except Exception as e:
            return {
                "status": "unhealthy",
                "message": f"数据库检查失败: {str(e)}"
            }
    
    async def _check_redis(self, check: HealthCheck) -> Dict[str, Any]:
        """检查Redis连接"""
        try:
            # 模拟Redis检查
            await asyncio.sleep(0.02)
            
            return {
                "status": "healthy",
                "response_time": 0.02,
                "message": "Redis连接正常"
            }
            
        except Exception as e:
            return {
                "status": "unhealthy",
                "message": f"Redis检查失败: {str(e)}"
            }
    
    async def _check_system(self, check: HealthCheck) -> Dict[str, Any]:
        """检查系统资源"""
        try:
            # 模拟系统检查
            await asyncio.sleep(0.01)
            
            return {
                "status": "healthy",
                "message": "系统资源正常"
            }
            
        except Exception as e:
            return {
                "status": "unhealthy",
                "message": f"系统检查失败: {str(e)}"
            }
    
    def get_health_status(self) -> Dict[str, Any]:
        """获取健康状态"""
        try:
            overall_status = "healthy"
            unhealthy_checks = []
            
            for check in self.health_checks:
                if check.enabled and check.status == "unhealthy":
                    overall_status = "unhealthy"
                    unhealthy_checks.append(check.name)
            
            return {
                "overall_status": overall_status,
                "total_checks": len(self.health_checks),
                "healthy_checks": len([c for c in self.health_checks if c.status == "healthy"]),
                "unhealthy_checks": unhealthy_checks,
                "check_details": [
                    {
                        "check_id": check.check_id,
                        "name": check.name,
                        "status": check.status,
                        "last_check": check.last_check.isoformat() if check.last_check else None
                    }
                    for check in self.health_checks
                ]
            }
            
        except Exception as e:
            self.logger.error(f"获取健康状态失败: {str(e)}")
            return {"error": str(e)}


# 全局监控服务实例
alert_manager = AlertManager()
health_check_manager = HealthCheckManager(alert_manager)
