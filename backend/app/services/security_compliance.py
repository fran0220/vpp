"""
数据安全合规系统
实现3DES数据加密、审计追踪系统、Q/GDW 11509规范、合规性检查和报告
"""

import hashlib
import hmac
import base64
import json
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional, Union
import logging
from dataclasses import dataclass, asdict
from enum import Enum
from Crypto.Cipher import DES3
from Crypto.Random import get_random_bytes
from Crypto.Util.Padding import pad, unpad
import secrets

logger = logging.getLogger(__name__)


class SecurityLevel(Enum):
    """安全等级"""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class AuditEventType(Enum):
    """审计事件类型"""
    LOGIN = "login"
    LOGOUT = "logout"
    DATA_ACCESS = "data_access"
    DATA_MODIFY = "data_modify"
    DATA_DELETE = "data_delete"
    SYSTEM_CONFIG = "system_config"
    SECURITY_VIOLATION = "security_violation"
    API_CALL = "api_call"


class ComplianceStandard(Enum):
    """合规标准"""
    Q_GDW_11509 = "Q/GDW 11509"
    ISO_27001 = "ISO 27001"
    GDPR = "GDPR"
    CYBERSECURITY_LAW = "网络安全法"


@dataclass
class AuditRecord:
    """审计记录"""
    id: str
    timestamp: datetime
    event_type: str
    user_id: str
    user_ip: str
    resource: str
    action: str
    result: str
    details: Dict[str, Any]
    risk_level: str
    session_id: Optional[str] = None


@dataclass
class EncryptionConfig:
    """加密配置"""
    algorithm: str = "3DES"
    key_length: int = 192  # bits
    mode: str = "CBC"
    padding: str = "PKCS7"
    key_rotation_days: int = 90


@dataclass
class ComplianceRule:
    """合规规则"""
    rule_id: str
    standard: str
    category: str
    description: str
    requirement: str
    implementation_status: str
    last_check: datetime
    next_check: datetime
    compliance_score: float


class TripleDESEncryption:
    """3DES加密服务"""
    
    def __init__(self, config: EncryptionConfig):
        self.config = config
        self.logger = logging.getLogger(__name__)
        self._master_key = self._generate_master_key()
        self._key_created_at = datetime.now()
    
    def _generate_master_key(self) -> bytes:
        """生成主密钥"""
        # 生成192位(24字节)的3DES密钥
        key = get_random_bytes(24)
        self.logger.info("3DES主密钥已生成")
        return key
    
    def _check_key_rotation(self):
        """检查密钥轮换"""
        if datetime.now() - self._key_created_at > timedelta(days=self.config.key_rotation_days):
            self.logger.warning("密钥需要轮换")
            self._master_key = self._generate_master_key()
            self._key_created_at = datetime.now()
            self.logger.info("密钥轮换完成")
    
    def encrypt(self, plaintext: str, additional_data: Optional[str] = None) -> Dict[str, str]:
        """加密数据"""
        try:
            self._check_key_rotation()
            
            # 生成随机IV
            iv = get_random_bytes(8)  # 3DES块大小为8字节
            
            # 创建加密器
            cipher = DES3.new(self._master_key, DES3.MODE_CBC, iv)
            
            # 填充和加密
            padded_data = pad(plaintext.encode('utf-8'), DES3.block_size)
            ciphertext = cipher.encrypt(padded_data)
            
            # 编码为Base64
            encrypted_data = base64.b64encode(ciphertext).decode('utf-8')
            iv_b64 = base64.b64encode(iv).decode('utf-8')
            
            # 生成HMAC用于完整性验证
            hmac_key = hashlib.sha256(self._master_key).digest()[:16]
            mac = hmac.new(hmac_key, ciphertext, hashlib.sha256).hexdigest()
            
            result = {
                "encrypted_data": encrypted_data,
                "iv": iv_b64,
                "mac": mac,
                "algorithm": self.config.algorithm,
                "timestamp": datetime.now().isoformat()
            }
            
            if additional_data:
                result["metadata"] = base64.b64encode(additional_data.encode('utf-8')).decode('utf-8')
            
            self.logger.info("数据加密成功")
            return result
            
        except Exception as e:
            self.logger.error(f"数据加密失败: {str(e)}")
            raise
    
    def decrypt(self, encrypted_package: Dict[str, str]) -> str:
        """解密数据"""
        try:
            # 提取组件
            encrypted_data = base64.b64decode(encrypted_package["encrypted_data"])
            iv = base64.b64decode(encrypted_package["iv"])
            provided_mac = encrypted_package["mac"]
            
            # 验证HMAC
            hmac_key = hashlib.sha256(self._master_key).digest()[:16]
            calculated_mac = hmac.new(hmac_key, encrypted_data, hashlib.sha256).hexdigest()
            
            if not hmac.compare_digest(provided_mac, calculated_mac):
                raise ValueError("数据完整性验证失败")
            
            # 解密
            cipher = DES3.new(self._master_key, DES3.MODE_CBC, iv)
            padded_plaintext = cipher.decrypt(encrypted_data)
            
            # 去除填充
            plaintext = unpad(padded_plaintext, DES3.block_size)
            
            self.logger.info("数据解密成功")
            return plaintext.decode('utf-8')
            
        except Exception as e:
            self.logger.error(f"数据解密失败: {str(e)}")
            raise


class AuditTrailSystem:
    """审计追踪系统"""
    
    def __init__(self, retention_years: int = 3):
        self.logger = logging.getLogger(__name__)
        self.retention_years = retention_years
        self.audit_records: List[AuditRecord] = []
        self.encryption_service = TripleDESEncryption(EncryptionConfig())
    
    def log_event(
        self,
        event_type: AuditEventType,
        user_id: str,
        user_ip: str,
        resource: str,
        action: str,
        result: str,
        details: Dict[str, Any],
        risk_level: SecurityLevel = SecurityLevel.MEDIUM,
        session_id: Optional[str] = None
    ) -> str:
        """记录审计事件"""
        try:
            # 生成审计记录ID
            audit_id = f"AUDIT_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{secrets.token_hex(4)}"
            
            # 创建审计记录
            record = AuditRecord(
                id=audit_id,
                timestamp=datetime.now(),
                event_type=event_type.value,
                user_id=user_id,
                user_ip=user_ip,
                resource=resource,
                action=action,
                result=result,
                details=details,
                risk_level=risk_level.value,
                session_id=session_id
            )
            
            # 加密敏感信息
            if risk_level in [SecurityLevel.HIGH, SecurityLevel.CRITICAL]:
                encrypted_details = self.encryption_service.encrypt(
                    json.dumps(details),
                    f"audit_{audit_id}"
                )
                record.details = {"encrypted": True, "data": encrypted_details}
            
            # 存储记录
            self.audit_records.append(record)
            
            self.logger.info(f"审计事件已记录: {audit_id}")
            return audit_id
            
        except Exception as e:
            self.logger.error(f"审计事件记录失败: {str(e)}")
            raise
    
    def query_audit_records(
        self,
        start_time: Optional[datetime] = None,
        end_time: Optional[datetime] = None,
        user_id: Optional[str] = None,
        event_type: Optional[str] = None,
        risk_level: Optional[str] = None,
        limit: int = 100
    ) -> List[Dict[str, Any]]:
        """查询审计记录"""
        try:
            filtered_records = self.audit_records
            
            # 应用筛选条件
            if start_time:
                filtered_records = [r for r in filtered_records if r.timestamp >= start_time]
            
            if end_time:
                filtered_records = [r for r in filtered_records if r.timestamp <= end_time]
            
            if user_id:
                filtered_records = [r for r in filtered_records if r.user_id == user_id]
            
            if event_type:
                filtered_records = [r for r in filtered_records if r.event_type == event_type]
            
            if risk_level:
                filtered_records = [r for r in filtered_records if r.risk_level == risk_level]
            
            # 限制返回数量
            filtered_records = filtered_records[-limit:]
            
            # 转换为字典格式
            result = []
            for record in filtered_records:
                record_dict = asdict(record)
                record_dict['timestamp'] = record.timestamp.isoformat()
                
                # 解密敏感信息（如果需要）
                if isinstance(record.details, dict) and record.details.get("encrypted"):
                    try:
                        decrypted_details = self.encryption_service.decrypt(record.details["data"])
                        record_dict['details'] = json.loads(decrypted_details)
                    except Exception as e:
                        record_dict['details'] = {"error": "解密失败", "message": str(e)}
                
                result.append(record_dict)
            
            return result
            
        except Exception as e:
            self.logger.error(f"查询审计记录失败: {str(e)}")
            raise
    
    def cleanup_old_records(self):
        """清理过期记录"""
        try:
            cutoff_date = datetime.now() - timedelta(days=self.retention_years * 365)
            
            before_count = len(self.audit_records)
            self.audit_records = [r for r in self.audit_records if r.timestamp > cutoff_date]
            after_count = len(self.audit_records)
            
            cleaned_count = before_count - after_count
            
            if cleaned_count > 0:
                self.logger.info(f"清理了 {cleaned_count} 条过期审计记录")
            
            return cleaned_count
            
        except Exception as e:
            self.logger.error(f"清理审计记录失败: {str(e)}")
            raise
    
    def generate_audit_report(
        self,
        start_date: datetime,
        end_date: datetime
    ) -> Dict[str, Any]:
        """生成审计报告"""
        try:
            records = self.query_audit_records(start_date, end_date, limit=10000)
            
            # 统计分析
            total_events = len(records)
            event_types = {}
            risk_levels = {}
            users = {}
            
            for record in records:
                # 事件类型统计
                event_type = record['event_type']
                event_types[event_type] = event_types.get(event_type, 0) + 1
                
                # 风险等级统计
                risk_level = record['risk_level']
                risk_levels[risk_level] = risk_levels.get(risk_level, 0) + 1
                
                # 用户活动统计
                user_id = record['user_id']
                users[user_id] = users.get(user_id, 0) + 1
            
            # 安全事件分析
            security_violations = [r for r in records if r['event_type'] == 'security_violation']
            failed_logins = [r for r in records if r['event_type'] == 'login' and r['result'] == 'failed']
            
            report = {
                "report_period": {
                    "start_date": start_date.isoformat(),
                    "end_date": end_date.isoformat()
                },
                "summary": {
                    "total_events": total_events,
                    "security_violations": len(security_violations),
                    "failed_logins": len(failed_logins),
                    "unique_users": len(users)
                },
                "statistics": {
                    "event_types": event_types,
                    "risk_levels": risk_levels,
                    "top_users": dict(sorted(users.items(), key=lambda x: x[1], reverse=True)[:10])
                },
                "security_analysis": {
                    "risk_score": self._calculate_risk_score(records),
                    "compliance_status": "compliant" if len(security_violations) == 0 else "non_compliant",
                    "recommendations": self._generate_recommendations(records)
                },
                "generated_at": datetime.now().isoformat()
            }
            
            return report
            
        except Exception as e:
            self.logger.error(f"生成审计报告失败: {str(e)}")
            raise
    
    def _calculate_risk_score(self, records: List[Dict[str, Any]]) -> float:
        """计算风险评分"""
        if not records:
            return 0.0
        
        risk_weights = {
            "low": 1,
            "medium": 3,
            "high": 7,
            "critical": 10
        }
        
        total_weight = sum(risk_weights.get(r['risk_level'], 1) for r in records)
        max_possible = len(records) * 10
        
        return round((total_weight / max_possible) * 100, 2)
    
    def _generate_recommendations(self, records: List[Dict[str, Any]]) -> List[str]:
        """生成安全建议"""
        recommendations = []
        
        # 分析失败登录
        failed_logins = [r for r in records if r['event_type'] == 'login' and r['result'] == 'failed']
        if len(failed_logins) > 10:
            recommendations.append("检测到大量登录失败，建议加强账户安全策略")
        
        # 分析高风险事件
        high_risk_events = [r for r in records if r['risk_level'] in ['high', 'critical']]
        if len(high_risk_events) > 5:
            recommendations.append("存在多个高风险安全事件，建议立即审查")
        
        # 分析用户活动
        users = {}
        for record in records:
            user_id = record['user_id']
            users[user_id] = users.get(user_id, 0) + 1
        
        if users:
            max_activity = max(users.values())
            if max_activity > 100:
                recommendations.append("检测到异常高频用户活动，建议审查用户行为")
        
        if not recommendations:
            recommendations.append("系统安全状况良好，继续保持当前安全策略")
        
        return recommendations


class ComplianceManager:
    """合规管理器"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self.compliance_rules: List[ComplianceRule] = []
        self._initialize_rules()
    
    def _initialize_rules(self):
        """初始化合规规则"""
        # Q/GDW 11509规范相关规则
        q_gdw_rules = [
            ComplianceRule(
                rule_id="QGD_001",
                standard=ComplianceStandard.Q_GDW_11509.value,
                category="数据安全",
                description="数据传输加密要求",
                requirement="所有敏感数据传输必须使用加密协议",
                implementation_status="implemented",
                last_check=datetime.now(),
                next_check=datetime.now() + timedelta(days=30),
                compliance_score=95.0
            ),
            ComplianceRule(
                rule_id="QGD_002",
                standard=ComplianceStandard.Q_GDW_11509.value,
                category="访问控制",
                description="用户身份认证要求",
                requirement="系统必须实施多因素身份认证",
                implementation_status="partial",
                last_check=datetime.now(),
                next_check=datetime.now() + timedelta(days=15),
                compliance_score=75.0
            ),
            ComplianceRule(
                rule_id="QGD_003",
                standard=ComplianceStandard.Q_GDW_11509.value,
                category="审计追踪",
                description="操作日志记录要求",
                requirement="系统必须记录所有关键操作的审计日志",
                implementation_status="implemented",
                last_check=datetime.now(),
                next_check=datetime.now() + timedelta(days=30),
                compliance_score=98.0
            )
        ]
        
        self.compliance_rules.extend(q_gdw_rules)
    
    def check_compliance(self, standard: Optional[str] = None) -> Dict[str, Any]:
        """检查合规性"""
        try:
            rules_to_check = self.compliance_rules
            
            if standard:
                rules_to_check = [r for r in self.compliance_rules if r.standard == standard]
            
            total_rules = len(rules_to_check)
            implemented_rules = len([r for r in rules_to_check if r.implementation_status == "implemented"])
            partial_rules = len([r for r in rules_to_check if r.implementation_status == "partial"])
            
            overall_score = sum(r.compliance_score for r in rules_to_check) / total_rules if total_rules > 0 else 0
            
            compliance_status = "compliant" if overall_score >= 90 else "partial" if overall_score >= 70 else "non_compliant"
            
            result = {
                "overall_status": compliance_status,
                "overall_score": round(overall_score, 2),
                "total_rules": total_rules,
                "implemented_rules": implemented_rules,
                "partial_rules": partial_rules,
                "pending_rules": total_rules - implemented_rules - partial_rules,
                "rules_detail": [asdict(rule) for rule in rules_to_check],
                "recommendations": self._generate_compliance_recommendations(rules_to_check),
                "check_time": datetime.now().isoformat()
            }
            
            return result
            
        except Exception as e:
            self.logger.error(f"合规性检查失败: {str(e)}")
            raise
    
    def _generate_compliance_recommendations(self, rules: List[ComplianceRule]) -> List[str]:
        """生成合规建议"""
        recommendations = []
        
        partial_rules = [r for r in rules if r.implementation_status == "partial"]
        pending_rules = [r for r in rules if r.implementation_status == "pending"]
        
        if partial_rules:
            recommendations.append(f"完善 {len(partial_rules)} 项部分实施的合规要求")
        
        if pending_rules:
            recommendations.append(f"实施 {len(pending_rules)} 项待实施的合规要求")
        
        # 检查即将到期的检查
        upcoming_checks = [r for r in rules if r.next_check <= datetime.now() + timedelta(days=7)]
        if upcoming_checks:
            recommendations.append(f"即将进行 {len(upcoming_checks)} 项合规检查")
        
        if not recommendations:
            recommendations.append("合规状况良好，继续保持")
        
        return recommendations


# 全局服务实例
encryption_service = TripleDESEncryption(EncryptionConfig())
audit_system = AuditTrailSystem()
compliance_manager = ComplianceManager()
