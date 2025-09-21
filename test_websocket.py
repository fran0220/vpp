#!/usr/bin/env python3
"""
WebSocket连接测试脚本
用于验证PowerTrading系统的WebSocket端点是否正常工作
"""

import asyncio
import websockets
import json
from datetime import datetime

async def test_websocket_connection():
    """测试WebSocket连接"""
    uri = "ws://localhost:8000/ws/realtime"
    
    try:
        print(f"🔗 尝试连接到: {uri}")
        
        async with websockets.connect(uri) as websocket:
            print("✅ WebSocket连接成功建立!")
            
            # 等待欢迎消息
            try:
                welcome_message = await asyncio.wait_for(websocket.recv(), timeout=5.0)
                print(f"📨 收到欢迎消息: {welcome_message}")
                
                # 解析消息
                try:
                    message_data = json.loads(welcome_message)
                    print(f"📋 消息类型: {message_data.get('type')}")
                    print(f"📋 消息内容: {message_data.get('data', {}).get('message')}")
                except json.JSONDecodeError:
                    print(f"⚠️  消息不是有效的JSON格式")
                
            except asyncio.TimeoutError:
                print("⏰ 等待欢迎消息超时")
            
            # 等待实时数据推送
            print("📡 等待实时数据推送...")
            message_count = 0
            
            try:
                while message_count < 3:  # 接收3条消息后退出
                    message = await asyncio.wait_for(websocket.recv(), timeout=10.0)
                    message_count += 1
                    
                    try:
                        data = json.loads(message)
                        msg_type = data.get('type', 'unknown')
                        timestamp = data.get('timestamp', 'N/A')
                        
                        print(f"📊 [{message_count}] 收到消息:")
                        print(f"   类型: {msg_type}")
                        print(f"   时间: {timestamp}")
                        
                        if msg_type == 'market_update':
                            market_data = data.get('data', {})
                            print(f"   价格: {market_data.get('price')} 元/MWh")
                            print(f"   变化: {market_data.get('change')}")
                            print(f"   趋势: {market_data.get('trend')}")
                        elif msg_type == 'unit_status':
                            unit_data = data.get('data', {})
                            print(f"   机组: {unit_data.get('unitId')}")
                            print(f"   状态: {unit_data.get('status')}")
                            print(f"   出力: {unit_data.get('currentOutput')} MW")
                        elif msg_type == 'risk_alert':
                            risk_data = data.get('data', {})
                            print(f"   风险级别: {risk_data.get('level')}")
                            print(f"   风险描述: {risk_data.get('description')}")
                        
                        print()
                        
                    except json.JSONDecodeError:
                        print(f"⚠️  收到非JSON消息: {message}")
                        
            except asyncio.TimeoutError:
                print("⏰ 等待数据推送超时")
            
            print("🎉 WebSocket连接测试完成!")
            
    except websockets.exceptions.ConnectionRefused:
        print("❌ WebSocket连接被拒绝 - 请检查后端服务是否运行")
        return False
    except websockets.exceptions.InvalidURI:
        print("❌ WebSocket URI无效")
        return False
    except Exception as e:
        print(f"❌ WebSocket连接错误: {e}")
        return False
    
    return True

async def main():
    """主函数"""
    print("🧪 PowerTrading WebSocket连接测试")
    print("=" * 50)
    
    success = await test_websocket_connection()
    
    print("=" * 50)
    if success:
        print("✅ 测试结果: WebSocket连接正常工作!")
    else:
        print("❌ 测试结果: WebSocket连接存在问题")
    
    return success

if __name__ == "__main__":
    try:
        result = asyncio.run(main())
        exit(0 if result else 1)
    except KeyboardInterrupt:
        print("\n⏹️  测试被用户中断")
        exit(1)
