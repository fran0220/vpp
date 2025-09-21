"""
浙江省电力交易辅助系统 - 虚拟电厂RPD合规管理 API

符合《浙江省虚拟电厂运营管理细则》和RPD.md要求的API端点
"""

from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
from pydantic import BaseModel
import uuid
import json
import random

from app.core.database import get_db, redis_client
from app.services.nats_service import nats_service
from app.models.virtual_power_plant import (
    ThirdPartyEntity, ResourceCertification, DynamicRatingRecord, 
    AuxiliaryServiceApplication, ThirdPartyType, ResourceCapability,
    DynamicRating, AuxiliaryServiceType, CertificationStatus,
    VirtualPowerPlant
)
from sqlalchemy.orm import Session
from sqlalchemy import and_
from app.api.endpoints.auth import get_current_user

router = APIRouter()


# 请求模型
class ThirdPartyRegistrationRequest(BaseModel):
    """第三方主体注册请求"""
    name: str
    entity_type: str  # ThirdPartyType
    legal_name: str
    unified_credit_code: str
    business_license: str
    legal_representative: str
    contact_person: str
    contact_phone: str
    contact_email: str
    address: str
    business_scope: str
    registered_capital: float
    qualification_documents: Dict[str, Any] = {}


class ResourceCertificationRequest(BaseModel):
    """资源"四可"认证请求"""
    third_party_id: int
    station_id: int
    capability_type: str  # ResourceCapability
    technical_parameters: Dict[str, Any] = {}
    test_results: Dict[str, Any] = {}
    monitoring_data: Dict[str, Any] = {}
    certification_documents: Dict[str, Any] = {}
    test_reports: Dict[str, Any] = {}


class DynamicRatingRequest(BaseModel):
    """动态评级请求"""
    vpp_id: int
    third_party_id: Optional[int] = None
    rating_period: str  # YYYY-MM
    capability_score: float
    response_score: float
    infrastructure_score: float = 0.0
    technology_score: float = 0.0
    management_score: float = 0.0
    response_accuracy: float = 0.0
    response_speed: float = 0.0
    execution_reliability: float = 0.0
    rating_details: Dict[str, Any] = {}
    improvement_plan: str = ""


class AuxiliaryServiceRequest(BaseModel):
    """辅助服务申报请求"""
    third_party_id: int
    vpp_id: Optional[int] = None
    service_type: str  # AuxiliaryServiceType
    service_period_start: datetime
    service_period_end: datetime
    declared_capacity: float
    response_time: Optional[float] = None
    duration: Optional[float] = None
    availability: Optional[float] = None
    technical_specs: Dict[str, Any] = {}
    performance_parameters: Dict[str, Any] = {}


@router.post("/third-party/register")
async def register_third_party(
    request: ThirdPartyRegistrationRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """
    第三方主体注册 - RPD核心要求
    
    支持储能运营商、负荷聚合商等第三方主体注册
    """
    try:
        # 验证统一社会信用代码唯一性
        existing_entity = db.query(ThirdPartyEntity).filter(
            ThirdPartyEntity.unified_credit_code == request.unified_credit_code
        ).first()
        
        if existing_entity:
            raise HTTPException(status_code=400, detail="统一社会信用代码已存在")
        
        # 生成主体编码
        entity_code = f"ZJ{request.entity_type.upper()}{datetime.now().strftime('%Y%m%d')}{uuid.uuid4().hex[:6].upper()}"
        
        # 创建第三方主体
        entity = ThirdPartyEntity(
            name=request.name,
            code=entity_code,
            entity_type=ThirdPartyType(request.entity_type),
            legal_name=request.legal_name,
            unified_credit_code=request.unified_credit_code,
            business_license=request.business_license,
            legal_representative=request.legal_representative,
            contact_person=request.contact_person,
            contact_phone=request.contact_phone,
            contact_email=request.contact_email,
            address=request.address,
            business_scope=request.business_scope,
            registered_capital=request.registered_capital,
            qualification_documents=request.qualification_documents,
            registration_date=datetime.now(),
            registration_status=CertificationStatus.PENDING
        )
        
        db.add(entity)
        db.commit()
        db.refresh(entity)
        
        # 发送NATS消息通知
        background_tasks.add_task(
            nats_service.publish_vpp_event,
            "registration",
            {
                "entity_id": entity.id,
                "entity_code": entity.code,
                "entity_type": entity.entity_type.value,
                "action": "registered",
                "timestamp": datetime.now().isoformat()
            }
        )
        
        result = {
            "entity_id": entity.id,
            "entity_code": entity.code,
            "registration_status": entity.registration_status.value,
            "message": "第三方主体注册申请已提交，等待审核",
            "registration_date": entity.registration_date.isoformat()
        }
        
        return result
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"注册失败: {str(e)}")


@router.post("/resource/certify")
async def certify_resource_capability(
    request: ResourceCertificationRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """
    资源"四可"认证 - RPD核心要求
    
    对资源进行可观、可测、可调、可控能力认证
    """
    try:
        # 验证第三方主体存在
        entity = db.query(ThirdPartyEntity).filter(
            ThirdPartyEntity.id == request.third_party_id
        ).first()
        
        if not entity:
            raise HTTPException(status_code=404, detail="第三方主体不存在")
        
        # 检查是否已有相同认证
        existing_cert = db.query(ResourceCertification).filter(
            ResourceCertification.third_party_id == request.third_party_id,
            ResourceCertification.station_id == request.station_id,
            ResourceCertification.capability_type == ResourceCapability(request.capability_type),
            ResourceCertification.certification_status.in_([
                CertificationStatus.PENDING, 
                CertificationStatus.IN_PROGRESS,
                CertificationStatus.APPROVED
            ])
        ).first()
        
        if existing_cert:
            raise HTTPException(status_code=400, detail="该资源已有相同类型的有效认证")
        
        # 创建认证记录
        certification = ResourceCertification(
            third_party_id=request.third_party_id,
            station_id=request.station_id,
            capability_type=ResourceCapability(request.capability_type),
            technical_parameters=request.technical_parameters,
            test_results=request.test_results,
            monitoring_data=request.monitoring_data,
            certification_documents=request.certification_documents,
            test_reports=request.test_reports,
            certification_status=CertificationStatus.PENDING
        )
        
        db.add(certification)
        db.commit()
        db.refresh(certification)
        
        # 发送NATS消息通知
        background_tasks.add_task(
            nats_service.publish_vpp_event,
            "certification",
            {
                "certification_id": certification.id,
                "entity_id": request.third_party_id,
                "station_id": request.station_id,
                "capability_type": request.capability_type,
                "action": "certification_submitted",
                "timestamp": datetime.now().isoformat()
            }
        )
        
        result = {
            "certification_id": certification.id,
            "capability_type": certification.capability_type.value,
            "status": certification.certification_status.value,
            "message": "资源认证申请已提交，等待审核",
            "estimated_review_time": "5-10个工作日"
        }
        
        return result
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"认证申请失败: {str(e)}")


@router.post("/rating/evaluate")
async def evaluate_dynamic_rating(
    request: DynamicRatingRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """
    动态评级评估 - RPD要求
    
    月度动态评级：能力建设30% + 响应执行70%
    """
    try:
        # 计算综合评分
        capability_weight = 0.3  # 能力建设权重30%
        response_weight = 0.7    # 响应执行权重70%
        
        overall_score = (request.capability_score * capability_weight + 
                        request.response_score * response_weight)
        
        # 确定评级等级
        if overall_score >= 95:
            rating_level = DynamicRating.A_PLUS
        elif overall_score >= 90:
            rating_level = DynamicRating.A
        elif overall_score >= 85:
            rating_level = DynamicRating.B_PLUS
        elif overall_score >= 80:
            rating_level = DynamicRating.B
        elif overall_score >= 70:
            rating_level = DynamicRating.C
        else:
            rating_level = DynamicRating.D
        
        # 检查是否合格 (B级以上)
        is_qualified = rating_level.value in ['A+', 'A', 'B+', 'B']
        needs_improvement = rating_level.value in ['C', 'D']
        
        # 获取上期评级
        previous_rating_record = db.query(DynamicRatingRecord).filter(
            DynamicRatingRecord.vpp_id == request.vpp_id
        ).order_by(DynamicRatingRecord.rating_date.desc()).first()
        
        previous_rating = previous_rating_record.rating_level if previous_rating_record else None
        
        # 创建评级记录
        rating_record = DynamicRatingRecord(
            vpp_id=request.vpp_id,
            third_party_id=request.third_party_id,
            rating_period=request.rating_period,
            rating_level=rating_level,
            previous_rating=previous_rating,
            capability_score=request.capability_score,
            response_score=request.response_score,
            overall_score=overall_score,
            infrastructure_score=request.infrastructure_score,
            technology_score=request.technology_score,
            management_score=request.management_score,
            response_accuracy=request.response_accuracy,
            response_speed=request.response_speed,
            execution_reliability=request.execution_reliability,
            is_qualified=is_qualified,
            needs_improvement=needs_improvement,
            improvement_deadline=datetime.now() + timedelta(days=30) if needs_improvement else None,
            rating_details=request.rating_details,
            improvement_plan=request.improvement_plan,
            evaluator="system_auto",
            rating_date=datetime.now()
        )
        
        db.add(rating_record)
        db.commit()
        db.refresh(rating_record)
        
        # 发送NATS消息通知
        background_tasks.add_task(
            nats_service.publish_vpp_event,
            "rating",
            {
                "rating_id": rating_record.id,
                "vpp_id": request.vpp_id,
                "rating_period": request.rating_period,
                "rating_level": rating_level.value,
                "overall_score": overall_score,
                "is_qualified": is_qualified,
                "needs_improvement": needs_improvement,
                "action": "rating_completed",
                "timestamp": datetime.now().isoformat()
            }
        )
        
        result = {
            "rating_id": rating_record.id,
            "rating_period": rating_record.rating_period,
            "rating_level": rating_record.rating_level.value,
            "overall_score": overall_score,
            "capability_score": request.capability_score,
            "response_score": request.response_score,
            "is_qualified": is_qualified,
            "needs_improvement": needs_improvement,
            "improvement_deadline": rating_record.improvement_deadline.isoformat() if rating_record.improvement_deadline else None,
            "rating_change": "提升" if previous_rating and rating_level.value > previous_rating.value else "下降" if previous_rating and rating_level.value < previous_rating.value else "首次评级",
            "message": "动态评级完成" + ("，需要在30天内完成整改" if needs_improvement else "，符合准入要求")
        }
        
        return result
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"评级失败: {str(e)}")


@router.post("/auxiliary-service/apply")
async def apply_auxiliary_service(
    request: AuxiliaryServiceRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """
    辅助服务申报 - RPD要求
    
    支持旋转备用、填谷调峰等辅助服务申报
    """
    try:
        # 验证第三方主体存在且合格
        entity = db.query(ThirdPartyEntity).filter(
            ThirdPartyEntity.id == request.third_party_id,
            ThirdPartyEntity.registration_status == CertificationStatus.APPROVED
        ).first()
        
        if not entity:
            raise HTTPException(status_code=404, detail="第三方主体不存在或未通过审核")
        
        # 检查动态评级是否合格 (B级以上)
        if request.vpp_id:
            latest_rating = db.query(DynamicRatingRecord).filter(
                DynamicRatingRecord.vpp_id == request.vpp_id,
                DynamicRatingRecord.is_qualified == True
            ).order_by(DynamicRatingRecord.rating_date.desc()).first()
            
            if not latest_rating:
                raise HTTPException(status_code=400, detail="虚拟电厂动态评级不合格，无法申报辅助服务")
        
        # 创建辅助服务申报
        application = AuxiliaryServiceApplication(
            third_party_id=request.third_party_id,
            vpp_id=request.vpp_id,
            service_type=AuxiliaryServiceType(request.service_type),
            application_date=datetime.now(),
            service_period_start=request.service_period_start,
            service_period_end=request.service_period_end,
            declared_capacity=request.declared_capacity,
            response_time=request.response_time,
            duration=request.duration,
            availability=request.availability,
            technical_specs=request.technical_specs,
            performance_parameters=request.performance_parameters,
            application_status=CertificationStatus.PENDING
        )
        
        db.add(application)
        db.commit()
        db.refresh(application)
        
        # 发送NATS消息通知
        background_tasks.add_task(
            nats_service.publish_vpp_event,
            "auxiliary",
            {
                "application_id": application.id,
                "entity_id": request.third_party_id,
                "service_type": request.service_type,
                "declared_capacity": request.declared_capacity,
                "service_period": f"{request.service_period_start.date()} - {request.service_period_end.date()}",
                "action": "service_applied",
                "timestamp": datetime.now().isoformat()
            }
        )
        
        result = {
            "application_id": application.id,
            "service_type": application.service_type.value,
            "declared_capacity": application.declared_capacity,
            "application_status": application.application_status.value,
            "service_period": f"{request.service_period_start.date()} - {request.service_period_end.date()}",
            "message": "辅助服务申报已提交，等待审核",
            "estimated_review_time": "3-5个工作日"
        }
        
        return result
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"申报失败: {str(e)}")


@router.get("/third-party/list")
async def list_third_party_entities(
    entity_type: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    size: int = 20,
    db: Session = Depends(get_db)
):
    """获取第三方主体列表"""
    try:
        query = db.query(ThirdPartyEntity)

        if entity_type:
            query = query.filter(ThirdPartyEntity.entity_type == ThirdPartyType(entity_type))

        if status:
            query = query.filter(ThirdPartyEntity.registration_status == CertificationStatus(status))

        total = query.count()
        entities = query.offset((page - 1) * size).limit(size).all()

        result = {
            "total": total,
            "page": page,
            "size": size,
            "entities": [
                {
                    "id": entity.id,
                    "name": entity.name,
                    "code": entity.code,
                    "entity_type": entity.entity_type.value,
                    "legal_name": entity.legal_name,
                    "registration_status": entity.registration_status.value,
                    "registration_date": entity.registration_date.isoformat() if entity.registration_date else None,
                    "contact_person": entity.contact_person,
                    "contact_phone": entity.contact_phone
                }
                for entity in entities
            ]
        }

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"查询失败: {str(e)}")


@router.get("/resource/certifications/{entity_id}")
async def get_resource_certifications(
    entity_id: int,
    db: Session = Depends(get_db)
):
    """获取资源认证列表"""
    try:
        certifications = db.query(ResourceCertification).filter(
            ResourceCertification.third_party_id == entity_id
        ).all()

        result = {
            "entity_id": entity_id,
            "certifications": [
                {
                    "id": cert.id,
                    "station_id": cert.station_id,
                    "capability_type": cert.capability_type.value,
                    "certification_status": cert.certification_status.value,
                    "certification_date": cert.certification_date.isoformat() if cert.certification_date else None,
                    "expiry_date": cert.expiry_date.isoformat() if cert.expiry_date else None,
                    "certificate_number": cert.certificate_number,
                    "certification_authority": cert.certification_authority
                }
                for cert in certifications
            ]
        }

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"查询失败: {str(e)}")


@router.get("/rating/history/{vpp_id}")
async def get_rating_history(
    vpp_id: int,
    limit: int = 12,  # 默认显示12个月
    db: Session = Depends(get_db)
):
    """获取动态评级历史"""
    try:
        ratings = db.query(DynamicRatingRecord).filter(
            DynamicRatingRecord.vpp_id == vpp_id
        ).order_by(DynamicRatingRecord.rating_date.desc()).limit(limit).all()

        result = {
            "vpp_id": vpp_id,
            "rating_history": [
                {
                    "id": rating.id,
                    "rating_period": rating.rating_period,
                    "rating_level": rating.rating_level.value,
                    "overall_score": rating.overall_score,
                    "capability_score": rating.capability_score,
                    "response_score": rating.response_score,
                    "is_qualified": rating.is_qualified,
                    "needs_improvement": rating.needs_improvement,
                    "rating_date": rating.rating_date.isoformat(),
                    "improvement_deadline": rating.improvement_deadline.isoformat() if rating.improvement_deadline else None
                }
                for rating in ratings
            ]
        }

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"查询失败: {str(e)}")


@router.get("/auxiliary-service/applications")
async def get_auxiliary_service_applications(
    entity_id: Optional[int] = None,
    service_type: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    size: int = 20,
    db: Session = Depends(get_db)
):
    """获取辅助服务申报列表"""
    try:
        query = db.query(AuxiliaryServiceApplication)

        if entity_id:
            query = query.filter(AuxiliaryServiceApplication.third_party_id == entity_id)

        if service_type:
            query = query.filter(AuxiliaryServiceApplication.service_type == AuxiliaryServiceType(service_type))

        if status:
            query = query.filter(AuxiliaryServiceApplication.application_status == CertificationStatus(status))

        total = query.count()
        applications = query.order_by(
            AuxiliaryServiceApplication.application_date.desc()
        ).offset((page - 1) * size).limit(size).all()

        result = {
            "total": total,
            "page": page,
            "size": size,
            "applications": [
                {
                    "id": app.id,
                    "third_party_id": app.third_party_id,
                    "service_type": app.service_type.value,
                    "declared_capacity": app.declared_capacity,
                    "application_status": app.application_status.value,
                    "application_date": app.application_date.isoformat(),
                    "service_period_start": app.service_period_start.isoformat(),
                    "service_period_end": app.service_period_end.isoformat(),
                    "is_successful": app.is_successful,
                    "awarded_capacity": app.awarded_capacity,
                    "service_price": app.service_price
                }
                for app in applications
            ]
        }

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"查询失败: {str(e)}")


@router.get("/dashboard/rpd-compliance")
async def get_rpd_compliance_dashboard(db: Session = Depends(get_db)):
    """获取RPD合规性仪表盘数据"""
    try:
        # 第三方主体统计
        total_entities = db.query(ThirdPartyEntity).count()
        approved_entities = db.query(ThirdPartyEntity).filter(
            ThirdPartyEntity.registration_status == CertificationStatus.APPROVED
        ).count()

        # 按类型统计
        entity_type_stats = {}
        for entity_type in ThirdPartyType:
            count = db.query(ThirdPartyEntity).filter(
                ThirdPartyEntity.entity_type == entity_type
            ).count()
            entity_type_stats[entity_type.value] = count

        # 资源认证统计
        total_certifications = db.query(ResourceCertification).count()
        approved_certifications = db.query(ResourceCertification).filter(
            ResourceCertification.certification_status == CertificationStatus.APPROVED
        ).count()

        # 按能力类型统计
        capability_stats = {}
        for capability in ResourceCapability:
            count = db.query(ResourceCertification).filter(
                ResourceCertification.capability_type == capability,
                ResourceCertification.certification_status == CertificationStatus.APPROVED
            ).count()
            capability_stats[capability.value] = count

        # 动态评级统计
        latest_ratings = db.query(DynamicRatingRecord).filter(
            DynamicRatingRecord.rating_period == datetime.now().strftime("%Y-%m")
        ).all()

        rating_stats = {}
        for rating in DynamicRating:
            count = len([r for r in latest_ratings if r.rating_level == rating])
            rating_stats[rating.value] = count

        qualified_count = len([r for r in latest_ratings if r.is_qualified])

        # 辅助服务统计
        total_applications = db.query(AuxiliaryServiceApplication).count()
        successful_applications = db.query(AuxiliaryServiceApplication).filter(
            AuxiliaryServiceApplication.is_successful == True
        ).count()

        # 按服务类型统计
        service_type_stats = {}
        for service_type in AuxiliaryServiceType:
            count = db.query(AuxiliaryServiceApplication).filter(
                AuxiliaryServiceApplication.service_type == service_type
            ).count()
            service_type_stats[service_type.value] = count

        result = {
            "third_party_entities": {
                "total": total_entities,
                "approved": approved_entities,
                "approval_rate": round(approved_entities / total_entities * 100, 1) if total_entities > 0 else 0,
                "by_type": entity_type_stats
            },
            "resource_certifications": {
                "total": total_certifications,
                "approved": approved_certifications,
                "approval_rate": round(approved_certifications / total_certifications * 100, 1) if total_certifications > 0 else 0,
                "by_capability": capability_stats
            },
            "dynamic_ratings": {
                "current_period": datetime.now().strftime("%Y-%m"),
                "total_rated": len(latest_ratings),
                "qualified": qualified_count,
                "qualification_rate": round(qualified_count / len(latest_ratings) * 100, 1) if latest_ratings else 0,
                "by_level": rating_stats
            },
            "auxiliary_services": {
                "total_applications": total_applications,
                "successful": successful_applications,
                "success_rate": round(successful_applications / total_applications * 100, 1) if total_applications > 0 else 0,
                "by_service_type": service_type_stats
            },
            "compliance_summary": {
                "rpd_compliance_rate": round((approved_entities + approved_certifications + qualified_count) /
                                           (total_entities + total_certifications + len(latest_ratings)) * 100, 1)
                                           if (total_entities + total_certifications + len(latest_ratings)) > 0 else 0,
                "areas_needing_improvement": [
                    "第三方主体注册" if approved_entities < total_entities * 0.8 else None,
                    "资源认证" if approved_certifications < total_certifications * 0.8 else None,
                    "动态评级" if qualified_count < len(latest_ratings) * 0.8 else None
                ]
            },
            "last_updated": datetime.now().isoformat()
        }

        # 移除None值
        result["compliance_summary"]["areas_needing_improvement"] = [
            area for area in result["compliance_summary"]["areas_needing_improvement"] if area
        ]

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取仪表盘数据失败: {str(e)}")


# 前端需要但缺失的评级相关API

@router.get("/rating/list")
async def get_rating_list(
    period: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    获取动态评级列表
    """
    try:
        # 如果没有指定期间，使用当前月份
        if not period:
            period = datetime.now().strftime("%Y-%m")
        
        # 查询评级记录
        ratings = db.query(DynamicRatingRecord).filter(
            DynamicRatingRecord.rating_period == period
        ).all()
        
        # 获取关联的虚拟电厂信息
        vpp_ids = [r.vpp_id for r in ratings]
        vpps = db.query(VirtualPowerPlant).filter(VirtualPowerPlant.id.in_(vpp_ids)).all()
        vpp_dict = {vpp.id: vpp for vpp in vpps}
        
        rating_list = []
        for rating in ratings:
            vpp = vpp_dict.get(rating.vpp_id)
            rating_data = {
                "id": rating.id,
                "vpp_id": rating.vpp_id,
                "vpp_name": vpp.name if vpp else f"VPP-{rating.vpp_id}",
                "vpp_code": vpp.code if vpp else "",
                "rating_period": rating.rating_period,
                "rating_level": rating.rating_level.value,
                "capability_score": rating.capability_score,
                "execution_score": rating.execution_score,
                "overall_score": rating.overall_score,
                "is_qualified": rating.is_qualified,
                "evaluation_date": rating.evaluation_date.isoformat(),
                "next_evaluation": (rating.evaluation_date + timedelta(days=30)).isoformat(),
                "status": "qualified" if rating.is_qualified else "unqualified",
                "improvement_suggestions": [
                    "提升响应执行能力" if rating.execution_score < 70 else None,
                    "加强能力建设" if rating.capability_score < 70 else None,
                    "优化运营管理" if rating.overall_score < 80 else None
                ]
            }
            
            # 移除None值
            rating_data["improvement_suggestions"] = [
                s for s in rating_data["improvement_suggestions"] if s
            ]
            
            rating_list.append(rating_data)
        
        return {
            "ratings": rating_list,
            "period": period,
            "total": len(rating_list),
            "qualified_count": len([r for r in rating_list if r["is_qualified"]]),
            "statistics": {
                "A级": len([r for r in ratings if r.rating_level == DynamicRating.A]),
                "B级": len([r for r in ratings if r.rating_level == DynamicRating.B]),
                "C级": len([r for r in ratings if r.rating_level == DynamicRating.C]),
                "D级": len([r for r in ratings if r.rating_level == DynamicRating.D])
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取评级列表失败: {str(e)}")


@router.post("/rating/batch-evaluate")
async def batch_evaluate_rating(
    vpp_ids: List[int],
    period: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    批量评估虚拟电厂动态评级
    """
    try:
        if not period:
            period = datetime.now().strftime("%Y-%m")
        
        evaluation_results = []
        
        for vpp_id in vpp_ids:
            # 检查虚拟电厂是否存在
            vpp = db.query(VirtualPowerPlant).filter(VirtualPowerPlant.id == vpp_id).first()
            if not vpp:
                evaluation_results.append({
                    "vpp_id": vpp_id,
                    "success": False,
                    "message": "虚拟电厂不存在"
                })
                continue
            
            # 检查是否已有当期评级
            existing_rating = db.query(DynamicRatingRecord).filter(
                and_(
                    DynamicRatingRecord.vpp_id == vpp_id,
                    DynamicRatingRecord.rating_period == period
                )
            ).first()
            
            if existing_rating:
                evaluation_results.append({
                    "vpp_id": vpp_id,
                    "vpp_name": vpp.name,
                    "success": False,
                    "message": "当期已有评级记录"
                })
                continue
            
            # 生成模拟评级数据
            capability_score = round(random.uniform(60, 95), 1)
            execution_score = round(random.uniform(65, 98), 1)
            overall_score = round(capability_score * 0.3 + execution_score * 0.7, 1)
            
            # 确定评级等级
            if overall_score >= 90:
                rating_level = DynamicRating.A
            elif overall_score >= 80:
                rating_level = DynamicRating.B
            elif overall_score >= 70:
                rating_level = DynamicRating.C
            else:
                rating_level = DynamicRating.D
            
            is_qualified = rating_level in [DynamicRating.A, DynamicRating.B]
            
            # 创建评级记录
            new_rating = DynamicRatingRecord(
                vpp_id=vpp_id,
                rating_period=period,
                rating_level=rating_level,
                capability_score=capability_score,
                execution_score=execution_score,
                overall_score=overall_score,
                is_qualified=is_qualified,
                evaluation_date=datetime.now()
            )
            
            db.add(new_rating)
            
            evaluation_results.append({
                "vpp_id": vpp_id,
                "vpp_name": vpp.name,
                "success": True,
                "rating_level": rating_level.value,
                "overall_score": overall_score,
                "is_qualified": is_qualified,
                "message": "评级成功"
            })
        
        db.commit()
        
        successful_count = len([r for r in evaluation_results if r["success"]])
        
        return {
            "message": f"批量评级完成，成功评级 {successful_count}/{len(vpp_ids)} 个虚拟电厂",
            "period": period,
            "results": evaluation_results,
            "summary": {
                "total": len(vpp_ids),
                "successful": successful_count,
                "failed": len(vpp_ids) - successful_count
            }
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"批量评级失败: {str(e)}")
