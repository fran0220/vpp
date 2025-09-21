"""
数据安全合规API端点
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field
from datetime import datetime, timedelta
import logging

from app.services.security_compliance import (
    encryption_service,
    audit_system,
    compliance_manager,
    AuditEventType,
    SecurityLevel,
    ComplianceStandard
)

logger = logging.getLogger(__name__)
router = APIRouter()


class EncryptionRequest(BaseModel):
    """加密请求"""
    data: str = Field(description="待加密数据")
    additional_data: Optional[str] = Field(None, description="附加数据")


class DecryptionRequest(BaseModel):
    """解密请求"""
    encrypted_package: Dict[str, str] = Field(description="加密数据包")


class AuditLogRequest(BaseModel):
    """审计日志请求"""
    event_type: str = Field(description="事件类型")
    user_id: str = Field(description="用户ID")
    user_ip: str = Field(description="用户IP")
    resource: str = Field(description="资源")
    action: str = Field(description="操作")
    result: str = Field(description="结果")
    details: Dict[str, Any] = Field(description="详细信息")
    risk_level: str = Field(default="medium", description="风险等级")
    session_id: Optional[str] = Field(None, description="会话ID")


@router.post("/encrypt")
async def encrypt_data(request: EncryptionRequest):
    """数据加密"""
    try:
        encrypted_result = encryption_service.encrypt(
            request.data,
            request.additional_data
        )
        
        return {
            "success": True,
            "message": "数据加密成功",
            "data": encrypted_result
        }
        
    except Exception as e:
        logger.error(f"数据加密失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"数据加密失败: {str(e)}")


@router.post("/decrypt")
async def decrypt_data(request: DecryptionRequest):
    """数据解密"""
    try:
        decrypted_data = encryption_service.decrypt(request.encrypted_package)
        
        return {
            "success": True,
            "message": "数据解密成功",
            "data": {
                "decrypted_data": decrypted_data,
                "timestamp": datetime.now().isoformat()
            }
        }
        
    except Exception as e:
        logger.error(f"数据解密失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"数据解密失败: {str(e)}")


@router.post("/audit/log")
async def log_audit_event(request: AuditLogRequest):
    """记录审计事件"""
    try:
        # 验证事件类型
        try:
            event_type = AuditEventType(request.event_type)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"无效的事件类型: {request.event_type}")
        
        # 验证风险等级
        try:
            risk_level = SecurityLevel(request.risk_level)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"无效的风险等级: {request.risk_level}")
        
        # 记录审计事件
        audit_id = audit_system.log_event(
            event_type=event_type,
            user_id=request.user_id,
            user_ip=request.user_ip,
            resource=request.resource,
            action=request.action,
            result=request.result,
            details=request.details,
            risk_level=risk_level,
            session_id=request.session_id
        )
        
        return {
            "success": True,
            "message": "审计事件记录成功",
            "data": {
                "audit_id": audit_id,
                "timestamp": datetime.now().isoformat()
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"审计事件记录失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"审计事件记录失败: {str(e)}")


@router.get("/audit/records")
async def get_audit_records(
    start_time: Optional[str] = Query(None, description="开始时间 (ISO格式)"),
    end_time: Optional[str] = Query(None, description="结束时间 (ISO格式)"),
    user_id: Optional[str] = Query(None, description="用户ID"),
    event_type: Optional[str] = Query(None, description="事件类型"),
    risk_level: Optional[str] = Query(None, description="风险等级"),
    limit: int = Query(100, ge=1, le=1000, description="返回数量限制")
):
    """查询审计记录"""
    try:
        # 解析时间参数
        start_dt = None
        end_dt = None
        
        if start_time:
            try:
                start_dt = datetime.fromisoformat(start_time.replace('Z', '+00:00'))
            except ValueError:
                raise HTTPException(status_code=400, detail="无效的开始时间格式")
        
        if end_time:
            try:
                end_dt = datetime.fromisoformat(end_time.replace('Z', '+00:00'))
            except ValueError:
                raise HTTPException(status_code=400, detail="无效的结束时间格式")
        
        # 查询审计记录
        records = audit_system.query_audit_records(
            start_time=start_dt,
            end_time=end_dt,
            user_id=user_id,
            event_type=event_type,
            risk_level=risk_level,
            limit=limit
        )
        
        return {
            "success": True,
            "data": {
                "records": records,
                "total_count": len(records),
                "query_params": {
                    "start_time": start_time,
                    "end_time": end_time,
                    "user_id": user_id,
                    "event_type": event_type,
                    "risk_level": risk_level,
                    "limit": limit
                }
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"查询审计记录失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"查询审计记录失败: {str(e)}")


@router.get("/audit/report")
async def generate_audit_report(
    start_date: str = Query(description="开始日期 (YYYY-MM-DD)"),
    end_date: str = Query(description="结束日期 (YYYY-MM-DD)")
):
    """生成审计报告"""
    try:
        # 解析日期
        try:
            start_dt = datetime.strptime(start_date, "%Y-%m-%d")
            end_dt = datetime.strptime(end_date, "%Y-%m-%d") + timedelta(days=1)
        except ValueError:
            raise HTTPException(status_code=400, detail="无效的日期格式，请使用 YYYY-MM-DD")
        
        # 生成报告
        report = audit_system.generate_audit_report(start_dt, end_dt)
        
        return {
            "success": True,
            "message": "审计报告生成成功",
            "data": report
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"生成审计报告失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"生成审计报告失败: {str(e)}")


@router.post("/audit/cleanup")
async def cleanup_audit_records():
    """清理过期审计记录"""
    try:
        cleaned_count = audit_system.cleanup_old_records()
        
        return {
            "success": True,
            "message": f"清理完成，删除了 {cleaned_count} 条过期记录",
            "data": {
                "cleaned_count": cleaned_count,
                "cleanup_time": datetime.now().isoformat()
            }
        }
        
    except Exception as e:
        logger.error(f"清理审计记录失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"清理审计记录失败: {str(e)}")


@router.get("/compliance/check")
async def check_compliance(
    standard: Optional[str] = Query(None, description="合规标准")
):
    """检查合规性"""
    try:
        # 验证标准
        if standard:
            try:
                ComplianceStandard(standard)
            except ValueError:
                raise HTTPException(status_code=400, detail=f"无效的合规标准: {standard}")
        
        # 执行合规检查
        compliance_result = compliance_manager.check_compliance(standard)
        
        return {
            "success": True,
            "message": "合规性检查完成",
            "data": compliance_result
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"合规性检查失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"合规性检查失败: {str(e)}")


@router.get("/compliance/standards")
async def get_compliance_standards():
    """获取支持的合规标准"""
    try:
        standards = [
            {
                "code": ComplianceStandard.Q_GDW_11509.value,
                "name": "国家电网企业标准 Q/GDW 11509",
                "description": "电力系统网络安全防护技术规范",
                "category": "电力行业",
                "mandatory": True
            },
            {
                "code": ComplianceStandard.ISO_27001.value,
                "name": "ISO/IEC 27001",
                "description": "信息安全管理体系要求",
                "category": "国际标准",
                "mandatory": False
            },
            {
                "code": ComplianceStandard.GDPR.value,
                "name": "GDPR",
                "description": "通用数据保护条例",
                "category": "数据保护",
                "mandatory": False
            },
            {
                "code": ComplianceStandard.CYBERSECURITY_LAW.value,
                "name": "网络安全法",
                "description": "中华人民共和国网络安全法",
                "category": "国家法律",
                "mandatory": True
            }
        ]
        
        return {
            "success": True,
            "data": {
                "standards": standards,
                "total_count": len(standards),
                "mandatory_count": len([s for s in standards if s["mandatory"]])
            }
        }
        
    except Exception as e:
        logger.error(f"获取合规标准失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取合规标准失败: {str(e)}")


@router.get("/security/status")
async def get_security_status():
    """获取安全状态"""
    try:
        # 获取最近24小时的审计记录
        end_time = datetime.now()
        start_time = end_time - timedelta(hours=24)
        
        recent_records = audit_system.query_audit_records(
            start_time=start_time,
            end_time=end_time,
            limit=1000
        )
        
        # 统计安全指标
        total_events = len(recent_records)
        security_violations = len([r for r in recent_records if r['event_type'] == 'security_violation'])
        failed_logins = len([r for r in recent_records if r['event_type'] == 'login' and r['result'] == 'failed'])
        high_risk_events = len([r for r in recent_records if r['risk_level'] in ['high', 'critical']])
        
        # 计算安全评分
        security_score = 100
        if security_violations > 0:
            security_score -= security_violations * 10
        if failed_logins > 10:
            security_score -= (failed_logins - 10) * 2
        if high_risk_events > 0:
            security_score -= high_risk_events * 5
        
        security_score = max(0, security_score)
        
        # 确定安全状态
        if security_score >= 90:
            security_status = "excellent"
        elif security_score >= 70:
            security_status = "good"
        elif security_score >= 50:
            security_status = "warning"
        else:
            security_status = "critical"
        
        # 获取合规状态
        compliance_result = compliance_manager.check_compliance()
        
        status_data = {
            "overall_status": security_status,
            "security_score": security_score,
            "last_24_hours": {
                "total_events": total_events,
                "security_violations": security_violations,
                "failed_logins": failed_logins,
                "high_risk_events": high_risk_events
            },
            "compliance": {
                "status": compliance_result["overall_status"],
                "score": compliance_result["overall_score"]
            },
            "encryption": {
                "algorithm": "3DES",
                "status": "active",
                "key_rotation": "automatic"
            },
            "audit_trail": {
                "status": "active",
                "retention_period": "3 years",
                "total_records": len(audit_system.audit_records)
            },
            "last_updated": datetime.now().isoformat()
        }
        
        return {
            "success": True,
            "data": status_data
        }
        
    except Exception as e:
        logger.error(f"获取安全状态失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取安全状态失败: {str(e)}")


@router.get("/encryption/config")
async def get_encryption_config():
    """获取加密配置"""
    try:
        config = {
            "algorithm": encryption_service.config.algorithm,
            "key_length": encryption_service.config.key_length,
            "mode": encryption_service.config.mode,
            "padding": encryption_service.config.padding,
            "key_rotation_days": encryption_service.config.key_rotation_days,
            "key_created_at": encryption_service._key_created_at.isoformat(),
            "next_rotation": (encryption_service._key_created_at + 
                            timedelta(days=encryption_service.config.key_rotation_days)).isoformat()
        }
        
        return {
            "success": True,
            "data": config
        }
        
    except Exception as e:
        logger.error(f"获取加密配置失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取加密配置失败: {str(e)}")


@router.get("/event-types")
async def get_audit_event_types():
    """获取审计事件类型"""
    try:
        event_types = [
            {
                "type": AuditEventType.LOGIN.value,
                "name": "用户登录",
                "description": "用户登录系统事件",
                "risk_level": "medium"
            },
            {
                "type": AuditEventType.LOGOUT.value,
                "name": "用户登出",
                "description": "用户登出系统事件",
                "risk_level": "low"
            },
            {
                "type": AuditEventType.DATA_ACCESS.value,
                "name": "数据访问",
                "description": "访问敏感数据事件",
                "risk_level": "medium"
            },
            {
                "type": AuditEventType.DATA_MODIFY.value,
                "name": "数据修改",
                "description": "修改数据事件",
                "risk_level": "high"
            },
            {
                "type": AuditEventType.DATA_DELETE.value,
                "name": "数据删除",
                "description": "删除数据事件",
                "risk_level": "high"
            },
            {
                "type": AuditEventType.SYSTEM_CONFIG.value,
                "name": "系统配置",
                "description": "修改系统配置事件",
                "risk_level": "critical"
            },
            {
                "type": AuditEventType.SECURITY_VIOLATION.value,
                "name": "安全违规",
                "description": "安全策略违规事件",
                "risk_level": "critical"
            },
            {
                "type": AuditEventType.API_CALL.value,
                "name": "API调用",
                "description": "API接口调用事件",
                "risk_level": "low"
            }
        ]
        
        return {
            "success": True,
            "data": {
                "event_types": event_types,
                "total_count": len(event_types)
            }
        }
        
    except Exception as e:
        logger.error(f"获取事件类型失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取事件类型失败: {str(e)}")
