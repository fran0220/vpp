/**
 * API 配置和请求工具
 */

// API 基础配置
export const API_CONFIG = {
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || (() => {
    if (process.env.NODE_ENV === 'development') {
      console.warn('⚠️ NEXT_PUBLIC_API_BASE_URL 环境变量未设置，请检查 .env.local 文件')
    }
    return 'http://127.0.0.1:8000'
  })(),
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
}

/**
 * 验证API配置是否正确
 */
export function validateApiConfig(): boolean {
  if (!process.env.NEXT_PUBLIC_API_BASE_URL) {
    console.error('❌ API配置错误: NEXT_PUBLIC_API_BASE_URL 环境变量未设置')
    return false
  }

  if (!API_CONFIG.baseURL) {
    console.error('❌ API配置错误: baseURL 为空')
    return false
  }

  console.log('✅ API配置验证通过:', API_CONFIG.baseURL)
  return true
}

// API 端点配置
export const API_ENDPOINTS = {
  // 认证相关
  auth: {
    login: '/api/auth/login',
    logout: '/api/auth/logout',
    refresh: '/api/auth/refresh',
    profile: '/api/auth/profile',
  },
  
  // 仪表盘
  dashboard: '/api/dashboard/',
  
  // 数据相关
  data: {
    units: '/api/data/units',
    market: '/api/data/market',
    realtime: '/api/data/realtime',
  },
  
  // 交易相关
  trading: {
    records: '/api/trading/records',
    strategies: '/api/trading/strategies',
    bidding: '/api/trading/bidding',
  },
  
  // 结算相关
  settlement: {
    records: '/api/settlement/records',
    summary: '/api/settlement/summary',
  },
  
  // 虚拟电厂
  vpp: {
    list: '/api/vpp/',
    detail: '/api/vpp/{id}',
    stations: '/api/vpp/{id}/stations',
  },
  
  // 风险管理
  risk: {
    assessments: '/api/risk/assessments',
    alerts: '/api/risk/alerts',
  },
}

/**
 * 创建完整的API URL
 */
export function createApiUrl(endpoint: string): string {
  return `${API_CONFIG.baseURL}${endpoint}`
}

/**
 * 获取API基础URL（用于简单的fetch调用）
 */
export function getApiBaseUrl(): string {
  return API_CONFIG.baseURL
}

/**
 * 通用的 fetch 包装器
 */
export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = createApiUrl(endpoint)
  
  const config: RequestInit = {
    ...options,
    headers: {
      ...API_CONFIG.headers,
      ...options.headers,
    },
  }

  // 添加超时控制
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.timeout)
  config.signal = controller.signal

  try {
    const response = await fetch(url, config)
    clearTimeout(timeoutId)

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const contentType = response.headers.get('content-type')
    if (contentType && contentType.includes('application/json')) {
      return await response.json()
    }
    
    return await response.text() as T
  } catch (error) {
    clearTimeout(timeoutId)
    
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        throw new Error('请求超时')
      }
      throw error
    }
    
    throw new Error('请求失败')
  }
}

/**
 * GET 请求
 */
export function apiGet<T = unknown>(endpoint: string, params?: Record<string, string>): Promise<T> {
  let url = endpoint
  if (params) {
    const searchParams = new URLSearchParams(params)
    url += `?${searchParams.toString()}`
  }
  
  return apiRequest<T>(url, { method: 'GET' })
}

/**
 * POST 请求
 */
export function apiPost<T = unknown>(endpoint: string, data?: unknown): Promise<T> {
  return apiRequest<T>(endpoint, {
    method: 'POST',
    body: data ? JSON.stringify(data) : undefined,
  })
}

/**
 * PUT 请求
 */
export function apiPut<T = unknown>(endpoint: string, data?: unknown): Promise<T> {
  return apiRequest<T>(endpoint, {
    method: 'PUT',
    body: data ? JSON.stringify(data) : undefined,
  })
}

/**
 * DELETE 请求
 */
export function apiDelete<T = unknown>(endpoint: string): Promise<T> {
  return apiRequest<T>(endpoint, { method: 'DELETE' })
}

/**
 * 带认证的请求（如果需要）
 */
export function apiRequestWithAuth<T = unknown>(
  endpoint: string,
  options: RequestInit = {},
  token?: string
): Promise<T> {
  const authHeaders: Record<string, string> = {}
  
  if (token) {
    authHeaders.Authorization = `Bearer ${token}`
  }
  
  return apiRequest<T>(endpoint, {
    ...options,
    headers: {
      ...options.headers,
      ...authHeaders,
    },
  })
}
