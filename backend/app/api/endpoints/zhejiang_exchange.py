"""
浙江交易中心API端点
"""

from fastapi import APIRouter, HTTPException, Depends, Query, BackgroundTasks
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field
from datetime import datetime, timedelta
import logging

from app.services.zhejiang_api_adapter import (
    get_zhejiang_adapter,
    BiddingData,
    APICredentials,
    MessageType,
    ProtocolType
)

logger = logging.getLogger(__name__)
router = APIRouter()


class BiddingSubmissionRequest(BaseModel):
    """报价提交请求"""
    unit_id: str = Field(description="机组ID")
    trading_date: str = Field(description="交易日期 (YYYY-MM-DD)")
    time_periods: List[Dict[str, Any]] = Field(description="时段数据")
    total_capacity: float = Field(description="总容量 (MW)")
    bid_segments: List[Dict[str, float]] = Field(description="分段报价")
    backup_capacity: float = Field(default=0.0, description="备用容量 (MW)")


class MarketDataRequest(BaseModel):
    """市场数据请求"""
    data_type: str = Field(description="数据类型 (price/load/generation)")
    start_date: str = Field(description="开始日期")
    end_date: str = Field(description="结束日期")
    granularity: str = Field(default="hourly", description="数据粒度")


class ConnectionTestRequest(BaseModel):
    """连接测试请求"""
    protocol: str = Field(default="webservice", description="协议类型")
    timeout: int = Field(default=30, description="超时时间（秒）")


@router.post("/connect")
async def connect_to_exchange():
    """连接到浙江交易中心"""
    try:
        adapter = get_zhejiang_adapter()
        
        # 执行认证
        success = await adapter.authenticate()
        
        if success:
            status = adapter.get_connection_status()
            return {
                "success": True,
                "message": "连接成功",
                "data": status
            }
        else:
            raise HTTPException(status_code=401, detail="认证失败")
            
    except Exception as e:
        logger.error(f"连接失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"连接失败: {str(e)}")


@router.get("/connection-status")
async def get_connection_status():
    """获取连接状态"""
    try:
        adapter = get_zhejiang_adapter()
        status = adapter.get_connection_status()
        
        return {
            "success": True,
            "data": status
        }
        
    except Exception as e:
        logger.error(f"获取连接状态失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取连接状态失败: {str(e)}")


@router.post("/submit-bidding")
async def submit_bidding(request: BiddingSubmissionRequest, background_tasks: BackgroundTasks):
    """提交报价数据"""
    try:
        adapter = get_zhejiang_adapter()
        
        # 构建报价数据
        bidding_data = BiddingData(
            unit_id=request.unit_id,
            trading_date=request.trading_date,
            time_periods=request.time_periods,
            total_capacity=request.total_capacity,
            bid_segments=request.bid_segments,
            backup_capacity=request.backup_capacity
        )
        
        # 提交报价
        response = await adapter.submit_bidding(bidding_data)
        
        if response.success:
            return {
                "success": True,
                "message": "报价提交成功",
                "data": {
                    "message_id": response.message_id,
                    "submission_id": response.data.get("submission_id"),
                    "status": response.data.get("status"),
                    "processing_time": response.data.get("processing_time"),
                    "next_check_time": response.data.get("next_check_time")
                }
            }
        else:
            raise HTTPException(status_code=400, detail=response.response_message)
            
    except Exception as e:
        logger.error(f"报价提交失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"报价提交失败: {str(e)}")


@router.get("/download-results/{trading_date}")
async def download_trading_results(trading_date: str):
    """下载交易结果"""
    try:
        adapter = get_zhejiang_adapter()
        
        # 下载结果
        response = await adapter.download_results(trading_date)
        
        if response.success:
            return {
                "success": True,
                "message": "交易结果下载成功",
                "data": response.data
            }
        else:
            raise HTTPException(status_code=400, detail=response.response_message)
            
    except Exception as e:
        logger.error(f"交易结果下载失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"交易结果下载失败: {str(e)}")


@router.post("/get-market-data")
async def get_market_data(request: MarketDataRequest):
    """获取市场数据"""
    try:
        adapter = get_zhejiang_adapter()
        
        date_range = {
            "start_date": request.start_date,
            "end_date": request.end_date,
            "granularity": request.granularity
        }
        
        # 获取市场数据
        response = await adapter.get_market_data(request.data_type, date_range)
        
        if response.success:
            return {
                "success": True,
                "message": "市场数据获取成功",
                "data": response.data
            }
        else:
            raise HTTPException(status_code=400, detail=response.response_message)
            
    except Exception as e:
        logger.error(f"市场数据获取失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"市场数据获取失败: {str(e)}")


@router.get("/message-history")
async def get_message_history(
    limit: int = Query(50, ge=1, le=200, description="返回数量限制"),
    message_type: Optional[str] = Query(None, description="消息类型筛选")
):
    """获取消息历史"""
    try:
        adapter = get_zhejiang_adapter()
        history = adapter.get_message_history(limit)
        
        # 如果指定了消息类型，进行筛选
        if message_type:
            sent_filtered = [
                msg for msg in history["sent_messages"]
                if msg.get("header", {}).get("message_type") == message_type
            ]
            received_filtered = [
                msg for msg in history["received_messages"]
                if msg.get("header", {}).get("message_type") == message_type
            ]
            
            history["sent_messages"] = sent_filtered
            history["received_messages"] = received_filtered
        
        return {
            "success": True,
            "data": history
        }
        
    except Exception as e:
        logger.error(f"获取消息历史失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取消息历史失败: {str(e)}")


@router.post("/test-connection")
async def test_connection(request: ConnectionTestRequest):
    """测试连接"""
    try:
        adapter = get_zhejiang_adapter()
        
        # 执行连接测试
        start_time = datetime.now()
        success = await adapter.authenticate()
        end_time = datetime.now()
        
        response_time = (end_time - start_time).total_seconds()
        
        test_result = {
            "protocol": request.protocol,
            "success": success,
            "response_time": f"{response_time:.2f}秒",
            "timestamp": datetime.now().isoformat(),
            "status": "连接正常" if success else "连接失败",
            "details": {
                "timeout_setting": f"{request.timeout}秒",
                "actual_response_time": response_time,
                "connection_quality": "优秀" if response_time < 2 else "良好" if response_time < 5 else "一般"
            }
        }
        
        return {
            "success": True,
            "data": test_result
        }
        
    except Exception as e:
        logger.error(f"连接测试失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"连接测试失败: {str(e)}")


@router.get("/supported-protocols")
async def get_supported_protocols():
    """获取支持的协议"""
    try:
        protocols = [
            {
                "type": "webservice",
                "name": "Web Service",
                "description": "基于SOAP的Web服务协议",
                "supported": True,
                "features": ["实时通信", "数据验证", "错误处理"]
            },
            {
                "type": "edi",
                "name": "EDI",
                "description": "电子数据交换协议",
                "supported": True,
                "features": ["标准化格式", "批量处理", "可靠传输"]
            },
            {
                "type": "rest_api",
                "name": "REST API",
                "description": "RESTful API接口",
                "supported": True,
                "features": ["简单易用", "HTTP标准", "JSON格式"]
            },
            {
                "type": "ftp",
                "name": "FTP",
                "description": "文件传输协议",
                "supported": True,
                "features": ["文件传输", "批量上传", "定时同步"]
            }
        ]
        
        return {
            "success": True,
            "data": {
                "protocols": protocols,
                "default_protocol": "webservice",
                "recommended_protocol": "webservice"
            }
        }
        
    except Exception as e:
        logger.error(f"获取协议信息失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取协议信息失败: {str(e)}")


@router.get("/data-formats")
async def get_supported_data_formats():
    """获取支持的数据格式"""
    try:
        formats = [
            {
                "format": "XML",
                "description": "可扩展标记语言",
                "use_cases": ["WebService通信", "结构化数据交换"],
                "example": "<?xml version='1.0'?><Message>...</Message>"
            },
            {
                "format": "JSON",
                "description": "JavaScript对象表示法",
                "use_cases": ["REST API", "轻量级数据交换"],
                "example": '{"message_type": "bidding", "data": {...}}'
            },
            {
                "format": "EDI",
                "description": "电子数据交换格式",
                "use_cases": ["标准化业务文档", "批量数据传输"],
                "example": "UNH+1+ORDERS:D:03B:UN:EAN008'"
            },
            {
                "format": "CSV",
                "description": "逗号分隔值",
                "use_cases": ["数据导出", "批量数据处理"],
                "example": "timestamp,price,volume\\n2025-06-22 14:00,450.5,1000"
            }
        ]
        
        return {
            "success": True,
            "data": {
                "formats": formats,
                "default_format": "XML",
                "encoding": "UTF-8"
            }
        }
        
    except Exception as e:
        logger.error(f"获取数据格式信息失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取数据格式信息失败: {str(e)}")


@router.post("/validate-data")
async def validate_data_format(
    data: Dict[str, Any],
    format_type: str = Query("xml", description="数据格式类型")
):
    """验证数据格式"""
    try:
        validation_result = {
            "format": format_type,
            "valid": True,
            "errors": [],
            "warnings": [],
            "suggestions": []
        }
        
        # 模拟数据验证
        if format_type == "xml":
            # XML格式验证
            required_fields = ["message_id", "message_type", "timestamp"]
            for field in required_fields:
                if field not in data:
                    validation_result["errors"].append(f"缺少必需字段: {field}")
                    validation_result["valid"] = False
        
        elif format_type == "json":
            # JSON格式验证
            if not isinstance(data, dict):
                validation_result["errors"].append("数据必须是JSON对象格式")
                validation_result["valid"] = False
        
        # 添加建议
        if validation_result["valid"]:
            validation_result["suggestions"].append("数据格式正确，建议添加数字签名确保数据完整性")
        
        return {
            "success": True,
            "data": validation_result
        }
        
    except Exception as e:
        logger.error(f"数据验证失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"数据验证失败: {str(e)}")


@router.get("/system-status")
async def get_system_status():
    """获取系统状态"""
    try:
        adapter = get_zhejiang_adapter()
        connection_status = adapter.get_connection_status()
        
        system_status = {
            "overall_status": "operational",
            "connection": connection_status,
            "services": {
                "bidding_service": "online",
                "market_data_service": "online",
                "settlement_service": "online",
                "notification_service": "online"
            },
            "performance": {
                "avg_response_time": "1.2秒",
                "success_rate": "99.5%",
                "uptime": "99.9%",
                "last_maintenance": "2025-06-20 02:00:00"
            },
            "statistics": {
                "daily_transactions": 156,
                "total_volume": "12,450 MW",
                "active_units": 23,
                "pending_settlements": 3
            }
        }
        
        return {
            "success": True,
            "data": system_status
        }
        
    except Exception as e:
        logger.error(f"获取系统状态失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取系统状态失败: {str(e)}")


@router.post("/disconnect")
async def disconnect_from_exchange():
    """断开连接"""
    try:
        adapter = get_zhejiang_adapter()
        
        # 清理会话
        adapter.session_token = None
        adapter.connection_status = "disconnected"
        
        return {
            "success": True,
            "message": "已断开连接",
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"断开连接失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"断开连接失败: {str(e)}")
