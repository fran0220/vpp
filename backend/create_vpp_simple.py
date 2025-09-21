#!/usr/bin/env python3
"""
简化版虚拟电厂数据生成器 - 专注核心功能
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.core.database import SessionLocal
from sqlalchemy import text
import datetime
import random

def create_simple_vpp_data():
    """创建简化的虚拟电厂演示数据"""
    db = SessionLocal()
    
    try:
        print("=== 清理现有VPP数据 ===")
        # 清理现有数据（保持正确的删除顺序）
        db.execute(text("DELETE FROM vpp_aggregations"))
        db.execute(text("DELETE FROM station_data"))
        db.execute(text("DELETE FROM vpp_stations"))
        db.execute(text("DELETE FROM power_stations"))
        db.execute(text("DELETE FROM virtual_power_plants"))
        db.commit()
        print("✅ 现有数据已清理")

        print("\n=== 创建虚拟电厂 ===")
        # 创建虚拟电厂
        vpps_data = [
            {
                'name': '浙江杭州智慧虚拟电厂',
                'code': 'VPP-HZ-001',
                'description': '集成杭州市区分布式光伏、储能和可调负荷的智慧虚拟电厂，服务于长三角一体化电力市场',
                'region': '杭州市',
                'operator': '浙江省电力公司杭州供电分公司',
                'contact_person': '陈明华',
                'contact_phone': '0571-87654321',
                'total_capacity': 15000.0,
                'available_capacity': 12500.0,
                'current_output': 8900.0,
                'status': 'ACTIVE',
                'is_certified': True,
                'certification_level': 'A',
                'capability_score': 92.5,
                'response_score': 89.3,
                'overall_rating': 90.2
            },
            {
                'name': '宁波港口工业虚拟电厂',
                'code': 'VPP-NB-002', 
                'description': '整合宁波港区工业负荷、海上风电和储能系统的大型虚拟电厂，支持港口绿色发展',
                'region': '宁波市',
                'operator': '宁波港集团能源管理有限公司',
                'contact_person': '王建国',
                'contact_phone': '0574-87123456',
                'total_capacity': 25000.0,
                'available_capacity': 22000.0,
                'current_output': 18500.0,
                'status': 'ACTIVE',
                'is_certified': True,
                'certification_level': 'A+',
                'capability_score': 95.8,
                'response_score': 93.2,
                'overall_rating': 94.1
            },
            {
                'name': '温州民营经济虚拟电厂',
                'code': 'VPP-WZ-003',
                'description': '服务温州民营企业的分布式虚拟电厂，重点支持制造业用电优化和节能减排',
                'region': '温州市',
                'operator': '温州市能源集团有限公司',
                'contact_person': '李小红',
                'contact_phone': '0577-88567890',
                'total_capacity': 18000.0,
                'available_capacity': 15600.0,
                'current_output': 12800.0,
                'status': 'ACTIVE',
                'is_certified': True,
                'certification_level': 'B+',
                'capability_score': 87.2,
                'response_score': 85.7,
                'overall_rating': 86.2
            },
            {
                'name': '湖州绿色能源虚拟电厂',
                'code': 'VPP-HuZ-004',
                'description': '湖州市"两山"理念实践示范区的绿色虚拟电厂，100%可再生能源驱动',
                'region': '湖州市',
                'operator': '湖州绿色能源发展有限公司',
                'contact_person': '张环保',
                'contact_phone': '0572-2123456',
                'total_capacity': 12000.0,
                'available_capacity': 10800.0,
                'current_output': 9200.0,
                'status': 'ACTIVE',
                'is_certified': True,
                'certification_level': 'A',
                'capability_score': 91.5,
                'response_score': 88.9,
                'overall_rating': 89.8
            },
            {
                'name': '嘉兴数字经济虚拟电厂',
                'code': 'VPP-JX-005',
                'description': '支撑嘉兴数字经济发展的智慧虚拟电厂，重点服务数据中心和高新技术产业',
                'region': '嘉兴市',
                'operator': '嘉兴智慧能源科技有限公司',
                'contact_person': '刘数字',
                'contact_phone': '0573-82345678',
                'total_capacity': 20000.0,
                'available_capacity': 17500.0,
                'current_output': 14200.0,
                'status': 'ACTIVE',
                'is_certified': True,
                'certification_level': 'A',
                'capability_score': 90.8,
                'response_score': 92.1,
                'overall_rating': 91.7
            }
        ]
        
        vpp_ids = []
        for vpp_data in vpps_data:
            result = db.execute(text("""
                INSERT INTO virtual_power_plants (
                    name, code, description, region, operator, contact_person, contact_phone,
                    total_capacity, available_capacity, current_output, status, is_certified,
                    certification_level, capability_score, response_score, overall_rating,
                    last_rating_date, created_at, updated_at
                ) VALUES (
                    :name, :code, :description, :region, :operator, :contact_person, :contact_phone,
                    :total_capacity, :available_capacity, :current_output, :status, :is_certified,
                    :certification_level, :capability_score, :response_score, :overall_rating,
                    :last_rating_date, :created_at, :updated_at
                ) RETURNING id
            """), {
                **vpp_data,
                'last_rating_date': datetime.datetime.now(),
                'created_at': datetime.datetime.now(),
                'updated_at': datetime.datetime.now()
            })
            vpp_id = result.fetchone()[0]
            vpp_ids.append(vpp_id)
            print(f"✅ 创建VPP: {vpp_data['name']} (ID: {vpp_id})")

        print(f"\n=== 创建电站 ===")
        # 为每个VPP创建电站
        stations_data = [
            # 杭州VPP电站
            {'vpp_id': vpp_ids[0], 'name': '杭州西湖区光伏电站', 'code': 'PS-HZ-PV-001', 'type': 'SOLAR', 'location': '杭州市西湖区', 'capacity': 2000.0, 'output': 1500.0},
            {'vpp_id': vpp_ids[0], 'name': '杭州滨江储能电站', 'code': 'PS-HZ-ES-002', 'type': 'STORAGE', 'location': '杭州市滨江区', 'capacity': 1500.0, 'output': 800.0},
            {'vpp_id': vpp_ids[0], 'name': '杭州余杭工业负荷', 'code': 'PS-HZ-LD-003', 'type': 'LOAD', 'location': '杭州市余杭区', 'capacity': 3000.0, 'output': 2200.0},
            {'vpp_id': vpp_ids[0], 'name': '杭州萧山风电场', 'code': 'PS-HZ-WD-004', 'type': 'WIND', 'location': '杭州市萧山区', 'capacity': 2500.0, 'output': 1800.0},
            
            # 宁波VPP电站
            {'vpp_id': vpp_ids[1], 'name': '宁波舟山港储能电站', 'code': 'PS-NB-ES-001', 'type': 'STORAGE', 'location': '宁波舟山港', 'capacity': 5000.0, 'output': 4000.0},
            {'vpp_id': vpp_ids[1], 'name': '宁波海上风电场', 'code': 'PS-NB-WD-002', 'type': 'WIND', 'location': '宁波近海', 'capacity': 8000.0, 'output': 6500.0},
            {'vpp_id': vpp_ids[1], 'name': '宁波港口工业负荷', 'code': 'PS-NB-LD-003', 'type': 'LOAD', 'location': '宁波港区', 'capacity': 6000.0, 'output': 4500.0},
            {'vpp_id': vpp_ids[1], 'name': '宁波镇海热电厂', 'code': 'PS-NB-TH-004', 'type': 'THERMAL', 'location': '宁波镇海区', 'capacity': 6000.0, 'output': 3500.0},
            
            # 温州VPP电站
            {'vpp_id': vpp_ids[2], 'name': '温州乐清光伏园区', 'code': 'PS-WZ-PV-001', 'type': 'SOLAR', 'location': '温州乐清市', 'capacity': 3000.0, 'output': 2200.0},
            {'vpp_id': vpp_ids[2], 'name': '温州瑞安工业负荷', 'code': 'PS-WZ-LD-002', 'type': 'LOAD', 'location': '温州瑞安市', 'capacity': 4000.0, 'output': 3100.0},
            
            # 湖州VPP电站
            {'vpp_id': vpp_ids[3], 'name': '湖州安吉竹海风电', 'code': 'PS-HuZ-WD-001', 'type': 'WIND', 'location': '湖州安吉县', 'capacity': 3000.0, 'output': 2400.0},
            {'vpp_id': vpp_ids[3], 'name': '湖州德清光伏电站', 'code': 'PS-HuZ-PV-002', 'type': 'SOLAR', 'location': '湖州德清县', 'capacity': 2500.0, 'output': 1900.0},
            
            # 嘉兴VPP电站
            {'vpp_id': vpp_ids[4], 'name': '嘉兴秀洲光伏电站', 'code': 'PS-JX-PV-001', 'type': 'SOLAR', 'location': '嘉兴秀洲区', 'capacity': 4000.0, 'output': 3000.0},
            {'vpp_id': vpp_ids[4], 'name': '嘉兴桐乡数据中心负荷', 'code': 'PS-JX-LD-002', 'type': 'LOAD', 'location': '嘉兴桐乡市', 'capacity': 5000.0, 'output': 3800.0},
        ]

        station_ids = []
        for station_data in stations_data:
            result = db.execute(text("""
                INSERT INTO power_stations (
                    name, code, station_type, location, owner, operator, installed_capacity, current_output,
                    status, efficiency, availability, is_controllable, is_observable, is_measurable,
                    is_adjustable, variable_cost, created_at
                ) VALUES (
                    :name, :code, :station_type, :location, :owner, :operator, :installed_capacity, :current_output,
                    :status, :efficiency, :availability, :is_controllable, :is_observable, :is_measurable,
                    :is_adjustable, :variable_cost, :created_at
                ) RETURNING id
            """), {
                'name': station_data['name'],
                'code': station_data['code'],
                'station_type': station_data['type'],
                'location': station_data['location'],
                'owner': '浙江省能源集团',
                'operator': '省电力公司',
                'installed_capacity': station_data['capacity'],
                'current_output': station_data['output'],
                'status': random.choice(['ONLINE', 'OFFLINE', 'MAINTENANCE', 'STANDBY']),
                'efficiency': round(random.uniform(0.75, 0.95), 3),
                'availability': round(random.uniform(0.85, 0.98), 3),
                'is_controllable': random.choice([True, False]),
                'is_observable': random.choice([True, False]),
                'is_measurable': random.choice([True, False]),
                'is_adjustable': random.choice([True, False]),
                'variable_cost': round(random.uniform(200, 800), 2),
                'created_at': datetime.datetime.now()
            })
            station_id = result.fetchone()[0]
            station_ids.append(station_id)
            print(f"✅ 创建电站: {station_data['name']} (ID: {station_id})")

        print(f"\n=== 创建VPP-电站关联 ===")
        # 创建VPP-电站关联关系
        for i, station_data in enumerate(stations_data):
            db.execute(text("""
                INSERT INTO vpp_stations (
                    vpp_id, station_id, join_date, weight, priority, revenue_share, created_at
                ) VALUES (
                    :vpp_id, :station_id, :join_date, :weight, :priority, :revenue_share, :created_at
                )
            """), {
                'vpp_id': station_data['vpp_id'],
                'station_id': station_ids[i],
                'join_date': datetime.datetime.now() - datetime.timedelta(days=random.randint(30, 365)),
                'weight': round(random.uniform(0.1, 1.0), 2),
                'priority': random.randint(1, 10),
                'revenue_share': round(random.uniform(0.05, 0.25), 3),
                'created_at': datetime.datetime.now()
            })

        print(f"\n=== 创建VPP聚合数据 ===")
        # 为每个VPP创建聚合数据
        for vpp_id in vpp_ids:
            db.execute(text("""
                INSERT INTO vpp_aggregations (
                    vpp_id, total_active_power, total_capacity, available_capacity,
                    online_stations, total_stations, avg_efficiency, total_revenue,
                    net_profit, upward_regulation, downward_regulation, timestamp, created_at
                ) VALUES (
                    :vpp_id, :total_active_power, :total_capacity, :available_capacity,
                    :online_stations, :total_stations, :avg_efficiency, :total_revenue,
                    :net_profit, :upward_regulation, :downward_regulation, :timestamp, :created_at
                )
            """), {
                'vpp_id': vpp_id,
                'total_active_power': round(random.uniform(8000, 20000), 2),
                'total_capacity': round(random.uniform(12000, 25000), 2),
                'available_capacity': round(random.uniform(10000, 22000), 2),
                'online_stations': random.randint(2, 4),
                'total_stations': random.randint(3, 4),
                'avg_efficiency': round(random.uniform(0.82, 0.94), 3),
                'total_revenue': round(random.uniform(50000, 150000), 2),
                'net_profit': round(random.uniform(15000, 80000), 2),
                'upward_regulation': round(random.uniform(1000, 3000), 2),
                'downward_regulation': round(random.uniform(800, 2500), 2),
                'timestamp': datetime.datetime.now(),
                'created_at': datetime.datetime.now()
            })

        db.commit()
        
        # 验证数据创建结果
        print(f"\n=== 数据创建完成 ===")
        vpp_count = db.execute(text("SELECT COUNT(*) FROM virtual_power_plants")).fetchone()[0]
        station_count = db.execute(text("SELECT COUNT(*) FROM power_stations")).fetchone()[0]
        vpp_station_count = db.execute(text("SELECT COUNT(*) FROM vpp_stations")).fetchone()[0]
        
        print(f"✅ 虚拟电厂: {vpp_count}")
        print(f"✅ 电站: {station_count}")
        print(f"✅ VPP-电站关联: {vpp_station_count}")
        
        return True
        
    except Exception as e:
        print(f"❌ 数据创建失败: {str(e)}")
        db.rollback()
        return False
        
    finally:
        db.close()

if __name__ == "__main__":
    print("🚀 开始创建简化版虚拟电厂演示数据...")
    success = create_simple_vpp_data()
    if success:
        print("\n🎉 虚拟电厂数据创建成功！")
        print("📊 系统已准备好进行VPP功能演示")
    else:
        print("\n💥 数据创建失败，请检查错误信息")