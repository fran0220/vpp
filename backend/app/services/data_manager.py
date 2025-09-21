"""
数据管理服务 - 处理实时数据和历史数据
"""

import asyncio
import random
from datetime import datetime, timedelta
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_, desc, func

from app.core.database import SessionLocal
from app.models.virtual_power_plant import (
    VirtualPowerPlant, PowerStation, StationData, VirtualPowerPlantAggregation,
    PowerStationStatus, VirtualPowerPlantStatus
)
from app.services.vpp_data_simulator import VPPDataSimulator


class DataManager:
    """数据管理器 - 负责实时数据和历史数据的生成与管理"""
    
    def __init__(self):
        self.db = SessionLocal()
        self.simulator = VPPDataSimulator()
        self.is_running = False
        self.update_interval = 30  # 30秒更新一次实时数据
        
    async def start_realtime_data_generation(self):
        """启动实时数据生成"""
        if self.is_running:
            return
        
        self.is_running = True
        print("🔄 启动实时数据生成服务...")
        
        while self.is_running:
            try:
                # 生成实时数据
                self.simulator.current_time = datetime.now()
                self.simulator.simulate_all_data()
                
                # 清理旧数据（保留最近7天的详细数据）
                await self.cleanup_old_data()
                
                print(f"✅ 实时数据更新完成 - {datetime.now().strftime('%H:%M:%S')}")
                
                # 等待下次更新
                await asyncio.sleep(self.update_interval)
                
            except Exception as e:
                print(f"❌ 实时数据生成错误: {e}")
                await asyncio.sleep(5)  # 错误时短暂等待
    
    def stop_realtime_data_generation(self):
        """停止实时数据生成"""
        self.is_running = False
        print("🛑 停止实时数据生成服务")
    
    async def cleanup_old_data(self):
        """清理旧数据"""
        try:
            # 删除7天前的电站数据
            cutoff_date = datetime.now() - timedelta(days=7)
            
            deleted_station_data = self.db.query(StationData).filter(
                StationData.timestamp < cutoff_date
            ).delete()
            
            # 删除7天前的虚拟电厂聚合数据
            deleted_vpp_data = self.db.query(VirtualPowerPlantAggregation).filter(
                VirtualPowerPlantAggregation.timestamp < cutoff_date
            ).delete()
            
            self.db.commit()
            
            if deleted_station_data > 0 or deleted_vpp_data > 0:
                print(f"🗑️ 清理旧数据: 电站数据 {deleted_station_data} 条, VPP数据 {deleted_vpp_data} 条")
                
        except Exception as e:
            print(f"❌ 清理旧数据失败: {e}")
            self.db.rollback()
    
    def generate_historical_data(self, days: int = 30):
        """生成历史数据"""
        print(f"🔄 开始生成 {days} 天的历史数据...")
        
        try:
            # 获取所有活跃的电站和虚拟电厂
            stations = self.db.query(PowerStation).all()
            vpps = self.db.query(VirtualPowerPlant).filter(
                VirtualPowerPlant.status == VirtualPowerPlantStatus.ACTIVE
            ).all()
            
            if not stations:
                print("⚠️ 没有找到电站数据")
                return
            
            # 生成历史数据
            start_date = datetime.now() - timedelta(days=days)
            current_date = start_date
            
            # 每小时生成一次数据
            while current_date < datetime.now():
                self.simulator.current_time = current_date
                self.simulator.simulate_all_data()
                
                # 每天显示进度
                if current_date.hour == 0:
                    progress = (current_date - start_date).days
                    print(f"  📅 生成历史数据进度: {progress}/{days} 天")
                
                current_date += timedelta(hours=1)
            
            print(f"✅ 历史数据生成完成: {days} 天")
            
        except Exception as e:
            print(f"❌ 生成历史数据失败: {e}")
            self.db.rollback()
    
    def get_realtime_data(self) -> Dict:
        """获取实时数据摘要"""
        try:
            # 获取最新的电站数据
            latest_station_data = self.db.query(
                StationData.station_id,
                func.max(StationData.timestamp).label('latest_time')
            ).group_by(StationData.station_id).subquery()
            
            current_station_data = self.db.query(StationData).join(
                latest_station_data,
                and_(
                    StationData.station_id == latest_station_data.c.station_id,
                    StationData.timestamp == latest_station_data.c.latest_time
                )
            ).all()
            
            # 获取最新的虚拟电厂数据
            latest_vpp_data = self.db.query(
                VirtualPowerPlantAggregation.vpp_id,
                func.max(VirtualPowerPlantAggregation.timestamp).label('latest_time')
            ).group_by(VirtualPowerPlantAggregation.vpp_id).subquery()
            
            current_vpp_data = self.db.query(VirtualPowerPlantAggregation).join(
                latest_vpp_data,
                and_(
                    VirtualPowerPlantAggregation.vpp_id == latest_vpp_data.c.vpp_id,
                    VirtualPowerPlantAggregation.timestamp == latest_vpp_data.c.latest_time
                )
            ).all()
            
            # 统计数据
            total_stations = self.db.query(PowerStation).count()
            online_stations = self.db.query(PowerStation).filter(
                PowerStation.status == PowerStationStatus.ONLINE
            ).count()
            
            total_vpps = self.db.query(VirtualPowerPlant).count()
            active_vpps = self.db.query(VirtualPowerPlant).filter(
                VirtualPowerPlant.status == VirtualPowerPlantStatus.ACTIVE
            ).count()
            
            # 计算总容量和出力
            total_capacity = sum(data.active_power for data in current_station_data) if current_station_data else 0
            total_output = sum(data.total_active_power for data in current_vpp_data) if current_vpp_data else 0
            
            return {
                "timestamp": datetime.now().isoformat(),
                "stations": {
                    "total": total_stations,
                    "online": online_stations,
                    "offline": total_stations - online_stations
                },
                "vpps": {
                    "total": total_vpps,
                    "active": active_vpps,
                    "inactive": total_vpps - active_vpps
                },
                "power": {
                    "totalCapacity": round(total_capacity, 2),
                    "totalOutput": round(total_output, 2),
                    "utilizationRate": round((total_output / total_capacity * 100) if total_capacity > 0 else 0, 2)
                },
                "stationData": [
                    {
                        "stationId": data.station_id,
                        "activePower": round(data.active_power, 2),
                        "efficiency": round(data.efficiency * 100, 2),
                        "availability": round(data.availability, 2),
                        "timestamp": data.timestamp.isoformat()
                    } for data in current_station_data
                ],
                "vppData": [
                    {
                        "vppId": data.vpp_id,
                        "totalActivePower": round(data.total_active_power, 2),
                        "onlineStations": data.online_stations,
                        "totalStations": data.total_stations,
                        "avgEfficiency": round(data.avg_efficiency * 100, 2),
                        "netProfit": round(data.net_profit, 2),
                        "timestamp": data.timestamp.isoformat()
                    } for data in current_vpp_data
                ]
            }
            
        except Exception as e:
            print(f"❌ 获取实时数据失败: {e}")
            return {
                "timestamp": datetime.now().isoformat(),
                "error": str(e)
            }
    
    def get_historical_data(self, 
                          station_id: Optional[int] = None, 
                          vpp_id: Optional[int] = None,
                          hours: int = 24) -> Dict:
        """获取历史数据"""
        try:
            start_time = datetime.now() - timedelta(hours=hours)
            
            result = {
                "startTime": start_time.isoformat(),
                "endTime": datetime.now().isoformat(),
                "hours": hours
            }
            
            if station_id:
                # 获取电站历史数据
                station_data = self.db.query(StationData).filter(
                    and_(
                        StationData.station_id == station_id,
                        StationData.timestamp >= start_time
                    )
                ).order_by(StationData.timestamp).all()
                
                result["stationData"] = [
                    {
                        "timestamp": data.timestamp.isoformat(),
                        "activePower": round(data.active_power, 2),
                        "efficiency": round(data.efficiency * 100, 2),
                        "availability": round(data.availability, 2),
                        "revenue": round(data.revenue, 2),
                        "generationCost": round(data.generation_cost, 2)
                    } for data in station_data
                ]
            
            if vpp_id:
                # 获取虚拟电厂历史数据
                vpp_data = self.db.query(VirtualPowerPlantAggregation).filter(
                    and_(
                        VirtualPowerPlantAggregation.vpp_id == vpp_id,
                        VirtualPowerPlantAggregation.timestamp >= start_time
                    )
                ).order_by(VirtualPowerPlantAggregation.timestamp).all()
                
                result["vppData"] = [
                    {
                        "timestamp": data.timestamp.isoformat(),
                        "totalActivePower": round(data.total_active_power, 2),
                        "onlineStations": data.online_stations,
                        "avgEfficiency": round(data.avg_efficiency * 100, 2),
                        "totalRevenue": round(data.total_revenue, 2),
                        "netProfit": round(data.net_profit, 2),
                        "upwardRegulation": round(data.upward_regulation, 2),
                        "downwardRegulation": round(data.downward_regulation, 2)
                    } for data in vpp_data
                ]
            
            return result
            
        except Exception as e:
            print(f"❌ 获取历史数据失败: {e}")
            return {
                "error": str(e),
                "startTime": start_time.isoformat(),
                "endTime": datetime.now().isoformat()
            }
    
    def get_data_statistics(self) -> Dict:
        """获取数据统计信息"""
        try:
            # 电站数据统计
            station_count = self.db.query(StationData).count()
            latest_station_data = self.db.query(func.max(StationData.timestamp)).scalar()
            
            # 虚拟电厂数据统计
            vpp_count = self.db.query(VirtualPowerPlantAggregation).count()
            latest_vpp_data = self.db.query(func.max(VirtualPowerPlantAggregation.timestamp)).scalar()
            
            # 数据覆盖时间范围
            earliest_data = self.db.query(func.min(StationData.timestamp)).scalar()
            
            return {
                "stationDataCount": station_count,
                "vppDataCount": vpp_count,
                "latestStationData": latest_station_data.isoformat() if latest_station_data else None,
                "latestVppData": latest_vpp_data.isoformat() if latest_vpp_data else None,
                "earliestData": earliest_data.isoformat() if earliest_data else None,
                "dataRangeDays": (datetime.now() - earliest_data).days if earliest_data else 0
            }
            
        except Exception as e:
            print(f"❌ 获取数据统计失败: {e}")
            return {"error": str(e)}
    
    def close(self):
        """关闭数据库连接"""
        self.db.close()
        self.simulator.close()


# 创建全局数据管理器实例
data_manager = DataManager()
