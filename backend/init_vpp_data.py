#!/usr/bin/env python3
"""
虚拟电厂示例数据初始化脚本
"""

import sys
import os
from pathlib import Path
from datetime import datetime, timedelta
import random

# 添加项目根目录到 Python 路径
project_root = Path(__file__).parent
sys.path.insert(0, str(project_root))

from app.core.database import SessionLocal
from app.models.virtual_power_plant import (
    VirtualPowerPlant, PowerStation, VirtualPowerPlantStation,
    VirtualPowerPlantStatus, PowerStationType, PowerStationStatus
)
from app.services.vpp_data_simulator import vpp_simulator


def create_sample_power_stations(db):
    """创建示例电站"""
    print("🔄 创建示例电站...")
    
    stations_data = [
        # 火电站
        {
            "name": "杭州火电厂1号机组",
            "code": "HZ_THERMAL_001",
            "station_type": PowerStationType.THERMAL,
            "location": "杭州市萧山区",
            "latitude": 30.1833,
            "longitude": 120.2667,
            "owner": "浙江能源集团",
            "operator": "杭州电力公司",
            "installed_capacity": 600.0,
            "rated_power": 600.0,
            "min_output": 180.0,
            "max_output": 600.0,
            "efficiency": 0.45,
            "status": PowerStationStatus.ONLINE,
            "is_controllable": True,
            "is_observable": True,
            "is_measurable": True,
            "is_adjustable": True,
            "variable_cost": 350.0,
            "fixed_cost": 50000.0,
            "startup_cost": 100000.0
        },
        {
            "name": "宁波火电厂2号机组",
            "code": "NB_THERMAL_002",
            "station_type": PowerStationType.THERMAL,
            "location": "宁波市北仑区",
            "latitude": 29.9167,
            "longitude": 121.6167,
            "owner": "华能集团",
            "operator": "宁波电力公司",
            "installed_capacity": 800.0,
            "rated_power": 800.0,
            "min_output": 240.0,
            "max_output": 800.0,
            "efficiency": 0.48,
            "status": PowerStationStatus.ONLINE,
            "is_controllable": True,
            "is_observable": True,
            "is_measurable": True,
            "is_adjustable": True,
            "variable_cost": 340.0,
            "fixed_cost": 60000.0,
            "startup_cost": 120000.0
        },
        # 风电站
        {
            "name": "舟山海上风电场",
            "code": "ZS_WIND_001",
            "station_type": PowerStationType.WIND,
            "location": "舟山市普陀区海域",
            "latitude": 30.0333,
            "longitude": 122.3167,
            "owner": "中广核新能源",
            "operator": "舟山风电公司",
            "installed_capacity": 300.0,
            "rated_power": 300.0,
            "min_output": 0.0,
            "max_output": 300.0,
            "efficiency": 0.35,
            "status": PowerStationStatus.ONLINE,
            "is_controllable": False,
            "is_observable": True,
            "is_measurable": True,
            "is_adjustable": False,
            "variable_cost": 80.0,
            "fixed_cost": 20000.0,
            "startup_cost": 0.0
        },
        {
            "name": "台州陆上风电场",
            "code": "TZ_WIND_002",
            "station_type": PowerStationType.WIND,
            "location": "台州市临海市",
            "latitude": 28.8500,
            "longitude": 121.1333,
            "owner": "国电投新能源",
            "operator": "台州风电公司",
            "installed_capacity": 200.0,
            "rated_power": 200.0,
            "min_output": 0.0,
            "max_output": 200.0,
            "efficiency": 0.32,
            "status": PowerStationStatus.ONLINE,
            "is_controllable": False,
            "is_observable": True,
            "is_measurable": True,
            "is_adjustable": False,
            "variable_cost": 85.0,
            "fixed_cost": 15000.0,
            "startup_cost": 0.0
        },
        # 光伏电站
        {
            "name": "嘉兴光伏产业园",
            "code": "JX_SOLAR_001",
            "station_type": PowerStationType.SOLAR,
            "location": "嘉兴市秀洲区",
            "latitude": 30.7667,
            "longitude": 120.7500,
            "owner": "正泰新能源",
            "operator": "嘉兴光伏公司",
            "installed_capacity": 150.0,
            "rated_power": 150.0,
            "min_output": 0.0,
            "max_output": 150.0,
            "efficiency": 0.20,
            "status": PowerStationStatus.ONLINE,
            "is_controllable": False,
            "is_observable": True,
            "is_measurable": True,
            "is_adjustable": False,
            "variable_cost": 100.0,
            "fixed_cost": 10000.0,
            "startup_cost": 0.0
        },
        {
            "name": "湖州分布式光伏",
            "code": "HZ_SOLAR_002",
            "station_type": PowerStationType.SOLAR,
            "location": "湖州市吴兴区",
            "latitude": 30.8667,
            "longitude": 120.1000,
            "owner": "天合光能",
            "operator": "湖州光伏公司",
            "installed_capacity": 100.0,
            "rated_power": 100.0,
            "min_output": 0.0,
            "max_output": 100.0,
            "efficiency": 0.22,
            "status": PowerStationStatus.ONLINE,
            "is_controllable": False,
            "is_observable": True,
            "is_measurable": True,
            "is_adjustable": False,
            "variable_cost": 95.0,
            "fixed_cost": 8000.0,
            "startup_cost": 0.0
        },
        # 水电站
        {
            "name": "千岛湖水电站",
            "code": "QDH_HYDRO_001",
            "station_type": PowerStationType.HYDRO,
            "location": "杭州市淳安县",
            "latitude": 29.6000,
            "longitude": 119.0333,
            "owner": "浙江水利水电集团",
            "operator": "千岛湖电力公司",
            "installed_capacity": 400.0,
            "rated_power": 400.0,
            "min_output": 40.0,
            "max_output": 400.0,
            "efficiency": 0.90,
            "status": PowerStationStatus.ONLINE,
            "is_controllable": True,
            "is_observable": True,
            "is_measurable": True,
            "is_adjustable": True,
            "variable_cost": 150.0,
            "fixed_cost": 30000.0,
            "startup_cost": 10000.0
        },
        # 储能电站
        {
            "name": "温州储能电站",
            "code": "WZ_STORAGE_001",
            "station_type": PowerStationType.STORAGE,
            "location": "温州市瓯海区",
            "latitude": 28.0000,
            "longitude": 120.6667,
            "owner": "宁德时代",
            "operator": "温州储能公司",
            "installed_capacity": 100.0,
            "rated_power": 100.0,
            "min_output": -100.0,  # 可以充电
            "max_output": 100.0,
            "efficiency": 0.85,
            "status": PowerStationStatus.ONLINE,
            "is_controllable": True,
            "is_observable": True,
            "is_measurable": True,
            "is_adjustable": True,
            "variable_cost": 120.0,
            "fixed_cost": 15000.0,
            "startup_cost": 5000.0
        }
    ]
    
    created_stations = []
    for station_data in stations_data:
        # 检查是否已存在
        existing = db.query(PowerStation).filter(
            PowerStation.code == station_data["code"]
        ).first()
        
        if existing:
            print(f"  ⚠️ 电站 {station_data['name']} 已存在，跳过")
            created_stations.append(existing)
            continue
        
        station = PowerStation(**station_data)
        db.add(station)
        created_stations.append(station)
        print(f"  ✅ 创建电站: {station_data['name']}")
    
    db.commit()
    print(f"✅ 电站创建完成，共 {len(created_stations)} 个")
    return created_stations


def create_sample_virtual_power_plants(db, stations):
    """创建示例虚拟电厂"""
    print("🔄 创建示例虚拟电厂...")
    
    vpps_data = [
        {
            "name": "浙北虚拟电厂",
            "code": "ZJ_VPP_NORTH",
            "description": "覆盖杭州、嘉兴、湖州地区的综合性虚拟电厂",
            "region": "浙北地区",
            "operator": "浙江电力交易中心",
            "contact_person": "张经理",
            "contact_phone": "0571-12345678",
            "status": VirtualPowerPlantStatus.ACTIVE,
            "is_certified": True,
            "certification_level": "A",
            "capability_score": 85.0,
            "response_score": 90.0,
            "overall_rating": 87.5
        },
        {
            "name": "浙东海洋虚拟电厂",
            "code": "ZJ_VPP_EAST",
            "description": "以海上风电为主的新能源虚拟电厂",
            "region": "浙东沿海",
            "operator": "舟山新能源公司",
            "contact_person": "李经理",
            "contact_phone": "0580-87654321",
            "status": VirtualPowerPlantStatus.ACTIVE,
            "is_certified": True,
            "certification_level": "B",
            "capability_score": 75.0,
            "response_score": 80.0,
            "overall_rating": 77.5
        },
        {
            "name": "浙南综合虚拟电厂",
            "code": "ZJ_VPP_SOUTH",
            "description": "包含火电、水电、储能的多元化虚拟电厂",
            "region": "浙南地区",
            "operator": "温州电力集团",
            "contact_person": "王经理",
            "contact_phone": "0577-11223344",
            "status": VirtualPowerPlantStatus.ACTIVE,
            "is_certified": False,
            "certification_level": "C",
            "capability_score": 70.0,
            "response_score": 75.0,
            "overall_rating": 72.5
        }
    ]
    
    created_vpps = []
    for vpp_data in vpps_data:
        # 检查是否已存在
        existing = db.query(VirtualPowerPlant).filter(
            VirtualPowerPlant.code == vpp_data["code"]
        ).first()
        
        if existing:
            print(f"  ⚠️ 虚拟电厂 {vpp_data['name']} 已存在，跳过")
            created_vpps.append(existing)
            continue
        
        vpp = VirtualPowerPlant(**vpp_data)
        db.add(vpp)
        created_vpps.append(vpp)
        print(f"  ✅ 创建虚拟电厂: {vpp_data['name']}")
    
    db.commit()
    
    # 为虚拟电厂分配电站
    print("🔄 为虚拟电厂分配电站...")
    
    # 浙北虚拟电厂：火电 + 光伏 + 水电
    if len(created_vpps) > 0:
        vpp_north = created_vpps[0]
        north_stations = [s for s in stations if s.code in ["HZ_THERMAL_001", "JX_SOLAR_001", "HZ_SOLAR_002", "QDH_HYDRO_001"]]
        for station in north_stations:
            association = VirtualPowerPlantStation(
                vpp_id=vpp_north.id,
                station_id=station.id,
                weight=1.0,
                priority=1,
                revenue_share=random.uniform(15, 25)
            )
            db.add(association)
            print(f"  ✅ {vpp_north.name} 添加电站: {station.name}")
    
    # 浙东海洋虚拟电厂：风电 + 储能
    if len(created_vpps) > 1:
        vpp_east = created_vpps[1]
        east_stations = [s for s in stations if s.code in ["ZS_WIND_001", "TZ_WIND_002", "WZ_STORAGE_001"]]
        for station in east_stations:
            association = VirtualPowerPlantStation(
                vpp_id=vpp_east.id,
                station_id=station.id,
                weight=1.0,
                priority=1,
                revenue_share=random.uniform(10, 20)
            )
            db.add(association)
            print(f"  ✅ {vpp_east.name} 添加电站: {station.name}")
    
    # 浙南综合虚拟电厂：火电
    if len(created_vpps) > 2:
        vpp_south = created_vpps[2]
        south_stations = [s for s in stations if s.code in ["NB_THERMAL_002"]]
        for station in south_stations:
            association = VirtualPowerPlantStation(
                vpp_id=vpp_south.id,
                station_id=station.id,
                weight=1.0,
                priority=1,
                revenue_share=random.uniform(20, 30)
            )
            db.add(association)
            print(f"  ✅ {vpp_south.name} 添加电站: {station.name}")
    
    db.commit()
    print(f"✅ 虚拟电厂创建完成，共 {len(created_vpps)} 个")
    return created_vpps


def generate_initial_data(db, vpps):
    """生成初始数据"""
    print("🔄 生成初始数据...")
    
    # 运行数据模拟器生成一些历史数据
    for i in range(10):
        vpp_simulator.current_time = datetime.now() - timedelta(minutes=i*5)
        vpp_simulator.simulate_all_data()
        print(f"  ✅ 生成第 {i+1}/10 批数据")
    
    print("✅ 初始数据生成完成")


def main():
    """主函数"""
    print("=" * 60)
    print("🚀 虚拟电厂示例数据初始化")
    print("=" * 60)
    
    db = SessionLocal()
    
    try:
        # 创建示例电站
        stations = create_sample_power_stations(db)
        
        # 创建示例虚拟电厂
        vpps = create_sample_virtual_power_plants(db, stations)
        
        # 生成初始数据
        generate_initial_data(db, vpps)
        
        print("\n🎉 虚拟电厂示例数据初始化完成!")
        print("\n💡 提示:")
        print("  - 已创建 8 个示例电站")
        print("  - 已创建 3 个示例虚拟电厂")
        print("  - 已生成初始运行数据")
        print("  - 可以通过 API 查看和管理虚拟电厂")
        
    except Exception as e:
        print(f"❌ 初始化失败: {e}")
        db.rollback()
    finally:
        db.close()
        vpp_simulator.close()


if __name__ == "__main__":
    main()
