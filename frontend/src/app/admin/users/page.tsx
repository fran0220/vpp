'use client'

import { useState } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// PageHeader 已移除
// import { AdminOnly } from '@/components/auth/PermissionGate' // Unused import
import { getRoleDisplayName, UserRole } from '@/lib/auth'
// import { Users } from 'lucide-react'

interface User {
  id: string
  username: string
  email?: string
  name?: string
  role: UserRole
  permissions: string[]
  avatar?: string
  lastLogin?: string
  status: 'active' | 'inactive' | 'suspended'
}

const mockUsers: User[] = [
  {
    id: '1',
    username: 'admin',
    email: 'admin@powertrading.com',
    name: '系统管理员',
    role: 'admin',
    permissions: ['read', 'write', 'delete', 'admin'],
    lastLogin: '2025-01-22 10:30:00',
    status: 'active'
  },
  {
    id: '2',
    username: 'trader1',
    email: 'trader1@powertrading.com',
    name: '张三',
    role: 'trader',
    permissions: ['read', 'write'],
    lastLogin: '2025-01-22 09:15:00',
    status: 'active'
  },
  {
    id: '3',
    username: 'observer1',
    email: 'observer1@powertrading.com',
    name: '李四',
    role: 'observer',
    permissions: ['read'],
    lastLogin: '2025-01-21 16:45:00',
    status: 'active'
  }
]

export default function UsersManagementPage() {
  const [users, setUsers] = useState<User[]>(mockUsers)
  const [_selectedUser, _setSelectedUser] = useState<User | null>(null)
  const [_isModalOpen, _setIsModalOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all')

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesRole = roleFilter === 'all' || user.role === roleFilter
    return matchesSearch && matchesRole
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'badge-success'
      case 'inactive': return 'badge-electric'
      case 'suspended': return 'badge-error'
      default: return 'badge-electric'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return '活跃'
      case 'inactive': return '非活跃'
      case 'suspended': return '已暂停'
      default: return '未知'
    }
  }

  const handleEditUser = (user: User) => {
    _setSelectedUser(user)
    _setIsModalOpen(true)
  }

  const handleDeleteUser = (userId: string) => {
    if (confirm('确定要删除这个用户吗？')) {
      setUsers(users.filter(user => user.id !== userId))
    }
  }

  const handleToggleStatus = (userId: string) => {
    setUsers(users.map(user => 
      user.id === userId 
        ? { ...user, status: user.status === 'active' ? 'suspended' : 'active' as 'active' | 'inactive' | 'suspended' }
        : user
    ))
  }

  return (
    <ProtectedRoute requiredRole="admin">
      <Layout>
        <div className="page-content">
          {/* 顶部工具条占位（无操作时可省略） */}

          {/* 搜索和筛选 */}
          <div className="card-electric rounded-lg p-spacing-lg mb-spacing-lg">
            <div className="responsive-flex-col gap-4">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="搜索用户名、姓名或邮箱..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="form-input"
                />
              </div>
              <div>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as UserRole | 'all')}
                  className="select-base"
                >
                  <option value="all">所有角色</option>
                  <option value="admin">管理员</option>
                  <option value="trader">交易员</option>
                  <option value="observer">观察员</option>
                </select>
              </div>
              <button className="btn-electric button-md rounded-md">
                新增用户
              </button>
            </div>
          </div>

          {/* 用户列表 */}
          <div className="table-container">
            <div className="overflow-x-auto">
              <table className="table-electric">
                <thead className="table-header">
                  <tr>
                    <th className="table-head-cell">
                      用户信息
                    </th>
                    <th className="table-head-cell">
                      角色
                    </th>
                    <th className="table-head-cell">
                      状态
                    </th>
                    <th className="table-head-cell">
                      最后登录
                    </th>
                    <th className="table-head-cell">
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="table-body-row">
                      <td className="table-body-cell">
                        <div className="flex-start">
                          <div className="w-10 h-10 bg-background-tertiary rounded-full flex-center">
                            <span className="text-foreground-muted font-medium">
                              {user.name?.charAt(0) || user.username.charAt(0)}
                            </span>
                          </div>
                          <div className="ml-4">
                            <div className="text-body font-medium text-foreground">
                              {user.name || user.username}
                            </div>
                            <div className="text-body-small text-foreground-muted">{user.email}</div>
                            <div className="text-caption text-foreground-muted">@{user.username}</div>
                          </div>
                        </div>
                      </td>
                      <td className="table-body-cell">
                        <span className="badge-electric">
                          {getRoleDisplayName(user.role)}
                        </span>
                      </td>
                      <td className="table-body-cell">
                        <span className={getStatusColor(user.status)}>
                          {getStatusText(user.status)}
                        </span>
                      </td>
                      <td className="table-body-cell text-body-small text-foreground-muted">
                        {user.lastLogin || '从未登录'}
                      </td>
                      <td className="table-body-cell">
                        <div className="nav-item-content">
                          <button
                            onClick={() => handleEditUser(user)}
                            className="text-electric-blue hover:text-electric-cyan transition-colors"
                          >
                            编辑
                          </button>
                          <button
                            onClick={() => handleToggleStatus(user.id)}
                            className={user.status === 'active' ? 'text-status-error hover:text-electric-red transition-colors' : 'text-status-success hover:text-electric-green transition-colors'}
                          >
                            {user.status === 'active' ? '暂停' : '激活'}
                          </button>
                          {user.role !== 'admin' && (
                            <button
                              onClick={() => handleDeleteUser(user.id)}
                              className="text-status-error hover:text-electric-red transition-colors"
                            >
                              删除
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 统计信息 */}
          <div className="mt-spacing-lg card-grid card-grid-3">
            <div className="card-electric rounded-lg p-spacing-lg text-center">
              <div className="power-metric-value">{users.length}</div>
              <div className="power-metric-label">总用户数</div>
            </div>
            <div className="card-electric rounded-lg p-spacing-lg text-center">
              <div className="text-3xl font-bold text-status-success">
                {users.filter(u => u.status === 'active').length}
              </div>
              <div className="power-metric-label">活跃用户</div>
            </div>
            <div className="card-electric rounded-lg p-spacing-lg text-center">
              <div className="text-3xl font-bold text-electric-blue">
                {users.filter(u => u.role === 'admin').length}
              </div>
              <div className="power-metric-label">管理员</div>
            </div>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  )
}
