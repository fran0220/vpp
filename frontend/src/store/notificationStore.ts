/**
 * 通知状态管理
 */

import { create } from 'zustand'

export interface Notification {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message: string
  duration?: number // 自动消失时间（毫秒），0 表示不自动消失
  timestamp: Date
  read: boolean
  actions?: Array<{
    label: string
    action: () => void
    style?: 'primary' | 'secondary'
  }>
}

export interface NotificationState {
  notifications: Notification[]
  unreadCount: number
  
  // 操作
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => string
  removeNotification: (id: string) => void
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  clearAll: () => void
  
  // 便捷方法
  success: (title: string, message: string, duration?: number) => string
  error: (title: string, message: string, duration?: number) => string
  warning: (title: string, message: string, duration?: number) => string
  info: (title: string, message: string, duration?: number) => string
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,

  // 添加通知
  addNotification: (notificationData) => {
    const id = `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const notification: Notification = {
      ...notificationData,
      id,
      timestamp: new Date(),
      read: false,
      duration: notificationData.duration ?? 5000 // 默认5秒自动消失
    }

    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadCount: state.unreadCount + 1
    }))

    // 自动移除通知
    if (notification.duration && notification.duration > 0) {
      setTimeout(() => {
        get().removeNotification(id)
      }, notification.duration)
    }

    return id
  },

  // 移除通知
  removeNotification: (id) => {
    set((state) => {
      const notification = state.notifications.find(n => n.id === id)
      const wasUnread = notification && !notification.read
      
      return {
        notifications: state.notifications.filter(n => n.id !== id),
        unreadCount: wasUnread ? state.unreadCount - 1 : state.unreadCount
      }
    })
  },

  // 标记为已读
  markAsRead: (id) => {
    set((state) => {
      const notifications = state.notifications.map(notification =>
        notification.id === id ? { ...notification, read: true } : notification
      )
      const unreadCount = notifications.filter(n => !n.read).length
      
      return { notifications, unreadCount }
    })
  },

  // 标记所有为已读
  markAllAsRead: () => {
    set((state) => ({
      notifications: state.notifications.map(n => ({ ...n, read: true })),
      unreadCount: 0
    }))
  },

  // 清除所有通知
  clearAll: () => {
    set({
      notifications: [],
      unreadCount: 0
    })
  },

  // 便捷方法
  success: (title, message, duration) => {
    return get().addNotification({
      type: 'success',
      title,
      message,
      duration
    })
  },

  error: (title, message, duration = 0) => { // 错误通知默认不自动消失
    return get().addNotification({
      type: 'error',
      title,
      message,
      duration
    })
  },

  warning: (title, message, duration) => {
    return get().addNotification({
      type: 'warning',
      title,
      message,
      duration
    })
  },

  info: (title, message, duration) => {
    return get().addNotification({
      type: 'info',
      title,
      message,
      duration
    })
  }
}))

// 全局通知方法，可以在任何地方使用
export const notify = {
  success: (title: string, message: string, duration?: number) => 
    useNotificationStore.getState().success(title, message, duration),
  
  error: (title: string, message: string, duration?: number) => 
    useNotificationStore.getState().error(title, message, duration),
  
  warning: (title: string, message: string, duration?: number) => 
    useNotificationStore.getState().warning(title, message, duration),
  
  info: (title: string, message: string, duration?: number) => 
    useNotificationStore.getState().info(title, message, duration)
}
