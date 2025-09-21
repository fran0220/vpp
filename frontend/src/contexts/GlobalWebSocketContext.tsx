'use client'

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode, useRef } from 'react'
import { globalWebSocketManager, MarketUpdateData, UnitStatusData, RiskAlertData, VPPUpdateData } from '@/lib/globalWebSocket'
import { useMarketStore } from '@/store/marketStore'

const DEBUG_WS = process.env.NEXT_PUBLIC_DEBUG_WS === 'true' || process.env.NODE_ENV === 'development'

interface GlobalWebSocketContextType {
  // WebSocket连接状态
  isConnected: boolean
  isReconnecting: boolean

  // 控制方法
  reconnect: () => void

  // 错误状态
  error: string | null
}

const GlobalWebSocketContext = createContext<GlobalWebSocketContextType | undefined>(undefined)

interface GlobalWebSocketProviderProps {
  children: ReactNode
}

export function GlobalWebSocketProvider({ children }: GlobalWebSocketProviderProps) {
  const [isConnected, setIsConnected] = useState(false)
  const [isReconnecting, setIsReconnecting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 使用选择器模式获取稳定的函数引用
  const _updateMarketData = useMarketStore(state => state.updateMarketData)
  const _setConnectionStatus = useMarketStore(state => state.setConnectionStatus)

  // 使用ref来防止重复初始化
  const isInitializedRef = useRef(false)

  // 连接状态处理 - 移除依赖项以避免无限循环
  const handleConnected = useCallback(() => {
    if (DEBUG_WS) console.log('✅ 全局WebSocket连接成功')
    setIsConnected(true)
    setIsReconnecting(false)
    setError(null)
    // 直接调用store方法，不依赖于useCallback的依赖项
    useMarketStore.getState().setConnectionStatus(true)
  }, [])

  const handleDisconnected = useCallback((data: unknown) => {
    if (DEBUG_WS) console.log('❌ 全局WebSocket连接断开:', data)
    setIsConnected(false)
    setIsReconnecting(true)
    // 直接调用store方法，不依赖于useCallback的依赖项
    useMarketStore.getState().setConnectionStatus(false)
  }, [])

  const handleError = useCallback((error: unknown) => {
    console.error('❌ 全局WebSocket连接错误:', error)
    setError('WebSocket连接错误')
    setIsReconnecting(false)
  }, [])

  const handleReconnectFailed = useCallback(() => {
    console.error('❌ 全局WebSocket重连失败')
    setIsReconnecting(false)
    setError('WebSocket重连失败')
  }, [])

  // 数据处理 - 移除依赖项以避免无限循环
  const handleMarketUpdate = useCallback((data: unknown) => {
    if (DEBUG_WS) console.log('📈 收到市场数据更新:', data)
    // 直接调用store方法，不依赖于useCallback的依赖项
    useMarketStore.getState().updateMarketData(data as MarketUpdateData)
  }, [])

  const handleUnitStatus = useCallback((data: unknown) => {
    if (DEBUG_WS) console.log('🏭 收到机组状态更新:', data)
    // 这里可以添加机组状态的store更新
  }, [])

  const handleRiskAlert = useCallback((data: unknown) => {
    if (DEBUG_WS) console.log('⚠️ 收到风险告警:', data)
    // 这里可以添加风险告警的处理逻辑
  }, [])

  const handleVPPUpdate = useCallback((data: unknown) => {
    if (DEBUG_WS) console.log('⚡ 收到虚拟电厂更新:', data)
    // 这里可以添加虚拟电厂数据的store更新
  }, [])

  const handleTradingResult = useCallback((data: unknown) => {
    if (DEBUG_WS) console.log('💰 收到交易结果:', data)
    // 这里可以添加交易结果的处理逻辑
  }, [])

  const handleSystemNotification = useCallback((data: unknown) => {
    if (DEBUG_WS) console.log('🔔 收到系统通知:', data)
    // 这里可以添加系统通知的处理逻辑
  }, [])

  // 手动重连
  const reconnect = useCallback(() => {
    if (DEBUG_WS) console.log('🔄 手动重连全局WebSocket')
    globalWebSocketManager.reconnect()
  }, [])

  // 初始化WebSocket连接和事件监听 - 添加严格的初始化检查
  useEffect(() => {
    // 防止重复初始化
    if (isInitializedRef.current) {
      console.log('⚠️ 全局WebSocket Provider已初始化，跳过重复初始化')
      return
    }

    if (DEBUG_WS) console.log('🚀 全局WebSocket Provider初始化')
    isInitializedRef.current = true

    // 添加连接状态监听器
    globalWebSocketManager.on('connected', handleConnected)
    globalWebSocketManager.on('disconnected', handleDisconnected)
    globalWebSocketManager.on('error', handleError)
    globalWebSocketManager.on('reconnect_failed', handleReconnectFailed)

    // 添加数据监听器
    globalWebSocketManager.on('market_update', handleMarketUpdate)
    globalWebSocketManager.on('unit_status', handleUnitStatus)
    globalWebSocketManager.on('risk_alert', handleRiskAlert)
    globalWebSocketManager.on('vpp_update', handleVPPUpdate)
    globalWebSocketManager.on('trading_result', handleTradingResult)
    globalWebSocketManager.on('system_notification', handleSystemNotification)

    // 设置初始连接状态
    setIsConnected(globalWebSocketManager.isConnected())

    // 延迟初始化连接，避免重复初始化
    const initTimer = setTimeout(() => {
      globalWebSocketManager.init()
    }, 300) // 增加延迟时间

    return () => {
      if (DEBUG_WS) console.log('🧹 全局WebSocket Provider清理')
      isInitializedRef.current = false

      clearTimeout(initTimer)

      // 移除连接状态监听器
      globalWebSocketManager.off('connected', handleConnected)
      globalWebSocketManager.off('disconnected', handleDisconnected)
      globalWebSocketManager.off('error', handleError)
      globalWebSocketManager.off('reconnect_failed', handleReconnectFailed)

      // 移除数据监听器
      globalWebSocketManager.off('market_update', handleMarketUpdate)
      globalWebSocketManager.off('unit_status', handleUnitStatus)
      globalWebSocketManager.off('risk_alert', handleRiskAlert)
      globalWebSocketManager.off('vpp_update', handleVPPUpdate)
      globalWebSocketManager.off('trading_result', handleTradingResult)
      globalWebSocketManager.off('system_notification', handleSystemNotification)
    }
  }, []) // 保持空依赖数组，确保只执行一次

  const contextValue: GlobalWebSocketContextType = {
    isConnected,
    isReconnecting,
    reconnect,
    error
  }

  return (
    <GlobalWebSocketContext.Provider value={contextValue}>
      {children}
    </GlobalWebSocketContext.Provider>
  )
}

export function useGlobalWebSocket(): GlobalWebSocketContextType {
  const context = useContext(GlobalWebSocketContext)
  if (context === undefined) {
    throw new Error('useGlobalWebSocket must be used within a GlobalWebSocketProvider')
  }
  return context
}

/**
 * 订阅特定类型数据的Hook - 优化以避免无限循环
 */
export function useWebSocketData<T = unknown>(dataType: 'market_update' | 'unit_status' | 'risk_alert' | 'vpp_update' | 'trading_result' | 'system_notification') {
  const [data, setData] = useState<T | null>(null)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)

  useEffect(() => {
    const handleData = (newData: unknown) => {
      setData(newData as T)
      setLastUpdate(new Date())
    }

    globalWebSocketManager.on(dataType, handleData)

    return () => {
      globalWebSocketManager.off(dataType, handleData)
    }
  }, [dataType]) // dataType 通常是常量，不会频繁变化

  return { data, lastUpdate }
}

/**
 * 获取市场数据的Hook
 */
export function useMarketData() {
  return useWebSocketData<MarketUpdateData>('market_update')
}

/**
 * 获取机组状态的Hook
 */
export function useUnitStatus() {
  return useWebSocketData<UnitStatusData>('unit_status')
}

/**
 * 获取风险告警的Hook
 */
export function useRiskAlerts() {
  return useWebSocketData<RiskAlertData>('risk_alert')
}

/**
 * 获取虚拟电厂数据的Hook
 */
export function useVPPData() {
  return useWebSocketData<VPPUpdateData>('vpp_update')
}

/**
 * 获取交易结果的Hook
 */
export function useTradingResults() {
  return useWebSocketData('trading_result')
}

/**
 * 获取系统通知的Hook
 */
export function useSystemNotifications() {
  return useWebSocketData('system_notification')
}
