// 通用类型定义

// 价格历史数据类型
export interface PriceHistoryData {
  timestamp: string
  price: number
  volume: number
}

// 机组状态数据类型
export interface UnitStatusData {
  status: 'running' | 'standby' | 'maintenance'
  count: number
  capacity: number
}

// 收益数据类型
export interface RevenueData {
  period: string
  revenue: number
  cost: number
  target: number
}

// 市场数据类型
export interface MarketData {
  timestamp: string
  price: number
  volume: number
  change?: number
  changePercent?: number
}

// 图表数据类型
export interface ChartDataPoint {
  name: string
  value: number
  [key: string]: string | number
}

// ECharts 相关类型
export interface ChartTooltipParams {
  componentType: string
  seriesType: string
  seriesIndex: number
  seriesName: string
  name: string
  dataIndex: number
  data: ChartDataPoint | number | string
  value: number | number[]
  color: string
  percent?: number
  marker: string
}

export interface ChartFormatterParams extends ChartTooltipParams {
  axisValue?: string
  axisValueLabel?: string
}

export type ChartFormatter = string | ((params: ChartFormatterParams | ChartFormatterParams[]) => string)

export interface EChartsOption {
  title?: {
    text?: string
    left?: string
    top?: string
    textStyle?: {
      fontSize?: number
      fontWeight?: string | number
      color?: string
    }
  }
  tooltip?: {
    trigger?: string
    axisPointer?: {
      type?: string
    }
    formatter?: ChartFormatter
  }
  legend?: {
    data?: string[]
    top?: string
    right?: string
  }
  grid?: {
    left?: string
    right?: string
    bottom?: string
    top?: string
    containLabel?: boolean
  }
  xAxis?: {
    type?: string
    data?: string[]
    boundaryGap?: boolean
    axisLabel?: {
      formatter?: string | ((value: string | number) => string)
    }
  }
  yAxis?: {
    type?: string
    name?: string
    axisLabel?: {
      formatter?: string | ((value: string | number) => string)
    }
  }
  series?: Array<{
    name?: string
    type?: string
    data?: (number | string | ChartDataPoint)[]
    smooth?: boolean
    lineStyle?: {
      width?: number
    }
    itemStyle?: {
      color?: string
    }
    areaStyle?: {
      opacity?: number
    }
    [key: string]: unknown
  }>
  [key: string]: unknown
}

// 事件处理器类型
export type EventHandler<T = Event> = (event: T) => void

// WebSocket 消息类型
export interface WebSocketMessage {
  type: string
  data: unknown
  timestamp?: string
}

// 用户类型
export interface User {
  id: string
  username: string
  email: string
  role: string
  avatar?: string
}

// 通知类型
export interface Notification {
  id: string
  type: 'info' | 'success' | 'warning' | 'error'
  title: string
  message: string
  timestamp: string
  read: boolean
}

// 虚拟电厂类型
export interface VirtualPowerPlant {
  id: string
  name: string
  capacity: number
  status: 'online' | 'offline' | 'maintenance'
  location: string
  type: string
  registrationDate: string
  certificationStatus: 'pending' | 'approved' | 'rejected'
}

// 电站类型
export interface PowerStation {
  id: string
  name: string
  type: string
  capacity: number
  status: 'running' | 'standby' | 'maintenance'
  location: string
  efficiency: number
  lastMaintenance: string
}

// 交易记录类型
export interface TradingRecord {
  id: string
  timestamp: string
  type: 'buy' | 'sell'
  quantity: number
  price: number
  status: 'pending' | 'completed' | 'cancelled'
  market: string
}

// 风险指标类型
export interface RiskMetric {
  name: string
  value: number
  threshold: number
  status: 'normal' | 'warning' | 'critical'
  unit: string
}

// 导出数据类型
export interface ExportData {
  headers: string[]
  rows: (string | number)[][]
  filename: string
  format: 'csv' | 'excel' | 'pdf'
}

// 表单字段类型
export interface FormField {
  name: string
  label: string
  type: 'text' | 'number' | 'select' | 'date' | 'checkbox'
  required: boolean
  options?: { label: string; value: string | number }[]
  validation?: {
    min?: number
    max?: number
    pattern?: string
    message?: string
  }
}

// API 响应类型
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  message?: string
  error?: string
  code?: number
}

// 分页类型
export interface Pagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

// 查询参数类型
export interface QueryParams {
  page?: number
  pageSize?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  filters?: Record<string, string | number | boolean>
  search?: string
}
