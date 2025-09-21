/**
 * API 辅助工具函数
 * 用于统一处理API调用
 */

import { API_CONFIG, validateApiConfig } from '@/lib/api'

/**
 * 获取完整的API URL
 * @param endpoint API端点路径（如 '/api/data/units'）
 * @returns 完整的API URL
 */
export function getFullApiUrl(endpoint: string): string {
  // 验证API配置
  if (!validateApiConfig()) {
    console.warn('⚠️ API配置验证失败，使用默认配置')
  }

  // 确保endpoint以/开头
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`
  return `${API_CONFIG.baseURL}${normalizedEndpoint}`
}

/**
 * 通用的fetch包装器，自动添加基础URL
 * @param endpoint API端点路径
 * @param options fetch选项
 * @returns Promise<Response>
 */
export async function apiFetch(endpoint: string, options?: RequestInit): Promise<Response> {
  const url = getFullApiUrl(endpoint)
  return fetch(url, options)
}

/**
 * 带认证的API调用
 * @param endpoint API端点路径
 * @param options fetch选项
 * @returns Promise<Response>
 */
export async function apiAuthFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const token = localStorage.getItem('token')
  const headers = {
    ...options.headers,
    ...(token && { 'Authorization': `Bearer ${token}` })
  }
  
  return apiFetch(endpoint, {
    ...options,
    headers
  })
}
