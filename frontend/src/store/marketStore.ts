/**
 * 市场数据状态管理
 */

import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'
import { apiGet, API_ENDPOINTS } from '@/lib/api'

export interface MarketData {
  price: number
  change: string
  volume: number
  timestamp: string
  trend: 'rising' | 'falling' | 'stable'
  volatility: 'low' | 'medium' | 'high'
}

export interface UnitStatus {
  unitId: string
  status: 'running' | 'standby' | 'maintenance'
  currentOutput: number
  efficiency: number
  timestamp: string
}

export interface RiskAlert {
  id: string
  level: 'info' | 'warning' | 'critical'
  message: string
  source: string
  timestamp: string
  read: boolean
}

export interface MarketState {
  // 市场数据
  currentMarketData: MarketData | null
  priceHistory: MarketData[]
  
  // 机组状态
  unitStatuses: Map<string, UnitStatus>
  
  // 风险告警
  alerts: RiskAlert[]
  unreadAlertCount: number
  
  // 连接状态
  isConnected: boolean
  lastUpdate: Date | null
  
  // 操作
  updateMarketData: (data: MarketData) => void
  updateUnitStatus: (status: UnitStatus) => void
  addAlert: (alert: Omit<RiskAlert, 'id' | 'read'>) => void
  markAlertAsRead: (alertId: string) => void
  markAllAlertsAsRead: () => void
  clearAlerts: () => void
  setConnectionStatus: (connected: boolean) => void
  
  // 数据获取
  fetchMarketData: () => Promise<void>
  fetchUnitStatuses: () => Promise<void>
}

export const useMarketStore = create<MarketState>()(
  subscribeWithSelector((set, _get) => ({
    // 初始状态
    currentMarketData: null,
    priceHistory: [],
    unitStatuses: new Map(),
    alerts: [],
    unreadAlertCount: 0,
    isConnected: false,
    lastUpdate: null,

    // 更新市场数据
    updateMarketData: (data) => {
      set((state) => ({
        currentMarketData: data,
        priceHistory: [...state.priceHistory, data].slice(-100), // 保持最近100条记录
        lastUpdate: new Date()
      }))
    },

    // 更新机组状态
    updateUnitStatus: (status) => {
      set((state) => {
        const newUnitStatuses = new Map(state.unitStatuses)
        newUnitStatuses.set(status.unitId, status)
        return {
          unitStatuses: newUnitStatuses,
          lastUpdate: new Date()
        }
      })
    },

    // 添加告警
    addAlert: (alertData) => {
      const alert: RiskAlert = {
        ...alertData,
        id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        read: false
      }
      
      set((state) => ({
        alerts: [alert, ...state.alerts].slice(0, 50), // 保持最近50条告警
        unreadAlertCount: state.unreadAlertCount + 1
      }))
    },

    // 标记告警为已读
    markAlertAsRead: (alertId) => {
      set((state) => {
        const alerts = state.alerts.map(alert => 
          alert.id === alertId ? { ...alert, read: true } : alert
        )
        const unreadCount = alerts.filter(alert => !alert.read).length
        
        return {
          alerts,
          unreadAlertCount: unreadCount
        }
      })
    },

    // 标记所有告警为已读
    markAllAlertsAsRead: () => {
      set((state) => ({
        alerts: state.alerts.map(alert => ({ ...alert, read: true })),
        unreadAlertCount: 0
      }))
    },

    // 清除所有告警
    clearAlerts: () => {
      set({
        alerts: [],
        unreadAlertCount: 0
      })
    },

    // 设置连接状态
    setConnectionStatus: (connected) => {
      set({ isConnected: connected })
    },

    // 获取市场数据
    fetchMarketData: async () => {
      try {
        const data = await apiGet(API_ENDPOINTS.dashboard)
        // 这里可以处理获取到的数据
        console.log('Fetched market data:', data)
      } catch (_error) {
        console.error('Failed to fetch market data:', _error)
      }
    },

    // 获取机组状态
    fetchUnitStatuses: async () => {
      try {
        const data = await apiGet<{data: Array<{id: string, status: string, capacity: number, name: string}>}>(API_ENDPOINTS.data.units)
        // 处理机组数据
        if (data.data && Array.isArray(data.data)) {
          const unitStatuses = new Map()
          data.data.forEach((unit: { id: string; status: string; capacity: number; name: string }) => {
            unitStatuses.set(unit.id, {
              unitId: unit.id,
              status: unit.status,
              currentOutput: Math.random() * unit.capacity, // 模拟当前输出
              efficiency: 80 + Math.random() * 20, // 模拟效率
              timestamp: new Date().toISOString()
            })
          })
          set({ unitStatuses })
        }
      } catch (_error) {
        console.error('Failed to update market data:', _error)
      }
    }
  }))
)
