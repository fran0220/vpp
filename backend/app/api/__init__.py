"""
浙江省电力交易辅助系统 - API 路由模块
"""

from fastapi import APIRouter
from app.api.endpoints import dashboard, trading, settlement, data, auth, virtual_power_plant, realtime_data, risk_management, vpp_rpd_compliance, price_prediction, zhejiang_exchange, security_compliance, system_optimization, external_systems, data_collection, maintenance, data_compliance, advanced_prediction, market, units

# 创建主 API 路由器
api_router = APIRouter()

# 注册各个模块的路由
api_router.include_router(auth.router, prefix="/auth", tags=["认证"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["仪表盘"])
api_router.include_router(trading.router, prefix="/trading", tags=["交易管理"])
api_router.include_router(settlement.router, prefix="/settlement", tags=["结算中心"])
api_router.include_router(data.router, prefix="/data", tags=["数据管理"])
api_router.include_router(virtual_power_plant.router, prefix="/vpp", tags=["虚拟电厂"])
api_router.include_router(realtime_data.router, prefix="/realtime", tags=["实时数据"])
api_router.include_router(risk_management.router, prefix="/risk", tags=["风险管理"])
api_router.include_router(vpp_rpd_compliance.router, prefix="/vpp-rpd", tags=["虚拟电厂RPD合规"])
api_router.include_router(price_prediction.router, prefix="/prediction", tags=["电价预测"])
api_router.include_router(zhejiang_exchange.router, prefix="/zhejiang", tags=["浙江交易中心"])
api_router.include_router(security_compliance.router, prefix="/security", tags=["数据安全合规"])
api_router.include_router(system_optimization.router, prefix="/system", tags=["系统优化"])
api_router.include_router(external_systems.router, prefix="/external", tags=["外部系统集成"])
api_router.include_router(data_collection.router, prefix="/data-collection", tags=["数据采集管理"])
api_router.include_router(maintenance.router, prefix="/maintenance", tags=["检修计划管理"])
api_router.include_router(data_compliance.router, prefix="/data-compliance", tags=["数据规范合规"])
api_router.include_router(advanced_prediction.router, prefix="/advanced-prediction", tags=["高级预测模型"])
api_router.include_router(market.router, prefix="/market", tags=["市场数据"])
api_router.include_router(units.router, prefix="/units", tags=["机组管理"])
