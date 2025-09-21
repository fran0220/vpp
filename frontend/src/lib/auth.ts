// 用户角色定义（前端 UI 使用）
export type UserRole = 'admin' | 'trader' | 'observer'

// 权限检查函数
export interface User {
  id: string
  username?: string
  email?: string
  name?: string
  role: UserRole
  permissions?: string[]
  avatar?: string
}

// 权限检查函数（默认 admin 放行；否则按 permissions 列表）
export function hasPermission(user: User | null, permission: string): boolean {
  if (!user) return false
  return user.role === 'admin' || (user.permissions || []).includes(permission)
}

// 角色检查函数
export function hasRole(user: User | null, role: UserRole): boolean {
  if (!user) return false
  return user.role === role || user.role === 'admin'
}

// 获取用户角色显示名称
export function getRoleDisplayName(role: UserRole): string {
  switch (role) {
    case 'admin': return '管理员'
    case 'trader': return '交易员'
    case 'observer': return '观察员'
    default: return '未知角色'
  }
}

// 获取角色权限描述
export function getRolePermissions(role: UserRole): string[] {
  switch (role) {
    case 'admin': 
      return ['系统管理', '用户管理', '数据管理', '交易操作', '报告查看']
    case 'trader': 
      return ['交易操作', '数据查看', '报告生成']
    case 'observer': 
      return ['数据查看', '报告查看']
    default: 
      return []
  }
}
