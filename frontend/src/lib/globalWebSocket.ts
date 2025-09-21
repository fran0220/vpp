/**
 * 全局WebSocket管理器
 * 单例模式，确保整个应用只有一个WebSocket连接
 */

const DEBUG_WS = process.env.NEXT_PUBLIC_DEBUG_WS === 'true' || process.env.NODE_ENV === 'development'

export interface WebSocketMessage {
  type: 'market_update' | 'unit_status' | 'risk_alert' | 'trading_result' | 'system_notification' | 'vpp_update' | 'pong'
  data: Record<string, unknown>
  timestamp: string
  sequence?: number
}

export interface MarketUpdateData {
  price: number
  change: string
  volume: number
  timestamp: string
  trend: 'rising' | 'falling' | 'stable'
  volatility: 'low' | 'medium' | 'high'
}

export interface UnitStatusData {
  unitId: string
  status: 'running' | 'standby' | 'maintenance'
  currentOutput: number
  efficiency: number
  timestamp: string
}

export interface RiskAlertData {
  level: 'info' | 'warning' | 'critical'
  message: string
  timestamp: string
  source: string
}

export interface VPPUpdateData {
  vppId: number
  totalActivePower: number
  onlineStations: number
  totalStations: number
  avgEfficiency: number
  netProfit: number
  timestamp: string
}

type EventCallback = (data: unknown) => void
type EventType = 'connected' | 'disconnected' | 'error' | 'reconnect_failed' | 'market_update' | 'unit_status' | 'risk_alert' | 'trading_result' | 'system_notification' | 'vpp_update'

class GlobalWebSocketManager {
  private static instance: GlobalWebSocketManager | null = null
  private socket: WebSocket | null = null
  private reconnectAttempts = 0
  private maxReconnectAttempts = 10
  private reconnectDelay = 2000
  private maxReconnectDelay = 30000
  private listeners: Map<EventType, Set<EventCallback>> = new Map()
  private isConnecting = false
  private heartbeatInterval: NodeJS.Timeout | null = null
  private heartbeatTimeout: NodeJS.Timeout | null = null
  private heartbeatIntervalMs = 30000 // 30秒心跳间隔
  private wsUrl: string = ''
  private isInitialized = false

  private constructor() {
    this.initializeWebSocketUrl()
  }

  /**
   * 获取单例实例
   */
  public static getInstance(): GlobalWebSocketManager {
    if (!GlobalWebSocketManager.instance) {
      GlobalWebSocketManager.instance = new GlobalWebSocketManager()
    }
    return GlobalWebSocketManager.instance
  }

  /**
   * 初始化WebSocket URL
   */
  private initializeWebSocketUrl() {
    if (typeof window !== 'undefined') {
      if (!process.env.NEXT_PUBLIC_WS_URL) {
        if (DEBUG_WS) console.warn('⚠️ NEXT_PUBLIC_WS_URL 环境变量未设置，请检查 .env.local 文件')
      }
      this.wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://127.0.0.1:8000/ws/realtime'
      if (DEBUG_WS) console.log('🌐 全局WebSocket URL初始化:', this.wsUrl)
    }
  }

  /**
   * 检查是否应该在当前环境中启用WebSocket
   */
  private shouldEnableWebSocket(): boolean {
    // 在开发模式下，如果后端服务未启动，暂时禁用WebSocket以避免错误
    if (process.env.NODE_ENV === 'development') {
      // 可以通过环境变量控制是否启用
      return process.env.NEXT_PUBLIC_ENABLE_WEBSOCKET !== 'false'
    }
    return true
  }

  /**
   * 初始化连接（只能调用一次）
   */
  public init() {
    if (DEBUG_WS) console.log('🚀 全局WebSocket管理器初始化')

    if (this.isInitialized) {
      if (DEBUG_WS) console.log('⚠️ 全局WebSocket已经初始化，跳过重复初始化')
      return
    }

    if (!this.shouldEnableWebSocket()) {
      if (DEBUG_WS) console.log('⚠️ WebSocket在当前环境中被禁用')
      return
    }

    if (typeof window !== 'undefined') {
      if (DEBUG_WS) console.log('🔌 开始建立全局WebSocket连接')
      this.isInitialized = true

      // 延迟连接，避免重复初始化和与Next.js HMR冲突
      setTimeout(() => {
        if (!this.isConnected() && !this.isConnecting) {
          this.connect()
        }
      }, 500) // 增加延迟时间，避免与Next.js的WebSocket冲突
    }
  }

  /**
   * 建立WebSocket连接
   */
  private connect() {
    if (this.isConnecting || this.isConnected()) {
      if (DEBUG_WS) console.log('⚠️ WebSocket正在连接或已连接，跳过重复连接')
      return
    }

    try {
      this.isConnecting = true
      if (DEBUG_WS) console.log('🔌 正在建立全局WebSocket连接到:', this.wsUrl)

      const ws = new WebSocket(this.wsUrl)

      ws.onopen = () => {
        if (DEBUG_WS) console.log('✅ 全局WebSocket连接已建立')
        this.isConnecting = false
        this.reconnectAttempts = 0
        this.startHeartbeat()
        this.emit('connected', null)
      }

      ws.onmessage = (event) => {
        try {
          if (!event.data || event.data === 'null' || event.data.trim() === '') {
            if (DEBUG_WS) console.warn('收到空的WebSocket消息，忽略')
            return
          }

          const message: WebSocketMessage = JSON.parse(event.data)
          if (message && message.type) {
            // 处理心跳响应
            if (message.type === 'pong') {
              this.handlePongMessage()
              return
            }
            this.handleMessage(message)
          } else {
            if (DEBUG_WS) console.warn('收到无效的WebSocket消息格式:', event.data)
          }
        } catch (error) {
          if (DEBUG_WS) console.error('WebSocket消息解析失败:', error, '原始数据:', event.data)
        }
      }

      ws.onclose = (event) => {
        if (DEBUG_WS) console.log('❌ 全局WebSocket连接已关闭', {
          code: event.code,
          reason: event.reason,
          wasClean: event.wasClean
        })
        this.cleanup()
        this.emit('disconnected', { code: event.code, reason: event.reason })

        // 只有在非正常关闭时才尝试重连
        if (event.code !== 1000 && event.code !== 1001) {
          this.scheduleReconnect()
        }
      }

      ws.onerror = (error) => {
        const errorMessage = `WebSocket连接错误: ${error.type || 'Unknown error'}`
        console.error('❌ 全局WebSocket连接错误:', errorMessage)
        this.cleanup()
        this.emit('error', { message: errorMessage, type: error.type })
      }

      this.socket = ws
    } catch (error) {
      console.error('全局WebSocket连接失败:', error)
      this.cleanup()
      this.scheduleReconnect()
    }
  }

  /**
   * 清理连接状态
   */
  private cleanup() {
    this.isConnecting = false
    this.stopHeartbeat()
  }

  /**
   * 开始心跳
   */
  private startHeartbeat() {
    this.stopHeartbeat()
    
    this.heartbeatInterval = setInterval(() => {
      if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        this.socket.send(JSON.stringify({ type: 'ping', timestamp: Date.now() }))
        if (DEBUG_WS) console.log('💓 全局WebSocket发送心跳')
        
        // 设置心跳超时
        this.heartbeatTimeout = setTimeout(() => {
          console.warn('💔 心跳超时，关闭连接')
          if (this.socket) {
            this.socket.close()
          }
        }, 10000) // 10秒超时
      }
    }, this.heartbeatIntervalMs)
  }

  /**
   * 停止心跳
   */
  private stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval)
      this.heartbeatInterval = null
    }
    if (this.heartbeatTimeout) {
      clearTimeout(this.heartbeatTimeout)
      this.heartbeatTimeout = null
    }
  }

  /**
   * 处理心跳响应
   */
  private handlePongMessage() {
    if (this.heartbeatTimeout) {
      clearTimeout(this.heartbeatTimeout)
      this.heartbeatTimeout = null
    }
    if (DEBUG_WS) console.log('💓 收到全局WebSocket心跳响应')
  }

  /**
   * 安排重连
   */
  private scheduleReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++
      const delay = Math.min(
        this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1),
        this.maxReconnectDelay
      )

      if (DEBUG_WS) console.log(`🔄 安排全局WebSocket重连 (${this.reconnectAttempts}/${this.maxReconnectAttempts}) 延迟: ${delay}ms`)

      setTimeout(() => {
        if (!this.isConnected() && !this.isConnecting) {
          this.connect()
        }
      }, delay)
    } else {
      console.error('❌ 全局WebSocket重连失败，已达到最大重试次数')
      this.emit('reconnect_failed', null)
    }
  }

  /**
   * 处理接收到的消息
   */
  private handleMessage(message: WebSocketMessage) {
    if (DEBUG_WS) console.log('📨 全局WebSocket收到消息:', message.type, message.data)
    
    // 分发消息到对应的监听器
    this.emit(message.type as EventType, message.data)
  }

  /**
   * 添加事件监听器
   */
  public on(event: EventType, callback: EventCallback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event)!.add(callback)
    if (DEBUG_WS) console.log(`📡 添加全局WebSocket监听器: ${event}`)
  }

  /**
   * 移除事件监听器
   */
  public off(event: EventType, callback: EventCallback) {
    const eventListeners = this.listeners.get(event)
    if (eventListeners) {
      eventListeners.delete(callback)
      if (DEBUG_WS) console.log(`📡 移除全局WebSocket监听器: ${event}`)
    }
  }

  /**
   * 触发事件
   */
  private emit(event: EventType, data: unknown) {
    const eventListeners = this.listeners.get(event)
    if (eventListeners) {
      eventListeners.forEach(callback => {
        try {
          callback(data)
        } catch (error) {
          if (DEBUG_WS) console.error('全局WebSocket事件回调执行失败:', error)
        }
      })
    }
  }

  /**
   * 发送消息到服务器
   */
  public send(message: Record<string, unknown>) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(message))
    } else {
      console.warn('全局WebSocket连接未建立，无法发送消息')
    }
  }

  /**
   * 获取连接状态
   */
  public isConnected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN
  }

  /**
   * 手动重连
   */
  public reconnect() {
    if (DEBUG_WS) console.log('🔄 手动重连全局WebSocket')
    this.cleanup()
    if (this.socket) {
      this.socket.close()
      this.socket = null
    }
    this.reconnectAttempts = 0
    this.connect()
  }

  /**
   * 销毁连接
   */
  public destroy() {
    if (DEBUG_WS) console.log('🧹 销毁全局WebSocket连接')
    this.cleanup()
    if (this.socket) {
      this.socket.close()
      this.socket = null
    }
    this.listeners.clear()
    this.isInitialized = false
    GlobalWebSocketManager.instance = null
  }
}

// 导出单例实例
export const globalWebSocketManager = GlobalWebSocketManager.getInstance()
