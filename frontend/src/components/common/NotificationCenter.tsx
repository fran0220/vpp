'use client'

// import { useEffect } from 'react' // Unused import
import { useNotificationStore, type Notification } from '@/store/notificationStore'

const NotificationCenter = () => {
  const { notifications, removeNotification, markAsRead } = useNotificationStore()

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'success': return '✅'
      case 'error': return '❌'
      case 'warning': return '⚠️'
      case 'info': return 'ℹ️'
      default: return '📢'
    }
  }

  const getNotificationColor = (type: string) => {
    // 使用设计令牌，兼容深浅色主题
    switch (type) {
      case 'success': return 'bg-status-success/15 border-status-success/40 text-status-success'
      case 'error': return 'bg-status-error/15 border-status-error/40 text-status-error'
      case 'warning': return 'bg-status-warning/15 border-status-warning/40 text-status-warning'
      case 'info': return 'bg-status-info/15 border-status-info/40 text-status-info'
      default: return 'bg-background-card border-border text-foreground'
    }
  }

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.read) {
      markAsRead(notification.id)
    }
  }

  const handleClose = (e: React.MouseEvent, notificationId: string) => {
    e.stopPropagation()
    removeNotification(notificationId)
  }

  if (notifications.length === 0) {
    return null
  }

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm" aria-live="polite" role="status">
      {notifications.slice(0, 5).map((notification) => (
        <div
          key={notification.id}
          className={`p-4 rounded-lg border shadow-electric-md cursor-pointer transition-all duration-300 transform hover:scale-105 ${
            getNotificationColor(notification.type)
          } ${!notification.read ? 'focus-ring' : ''}`}
          onClick={() => handleNotificationClick(notification)}
        >
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 text-lg">
              {getNotificationIcon(notification.type)}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h4 className="text-sm font-medium">
                    {notification.title}
                  </h4>
                  <p className="text-sm mt-1 opacity-90">
                    {notification.message}
                  </p>
                  <p className="text-xs mt-2 opacity-75">
                    {notification.timestamp.toLocaleTimeString('zh-CN')}
                  </p>
                </div>
                
                <button
                  onClick={(e) => handleClose(e, notification.id)}
                  type="button"
                  aria-label="关闭通知"
                  className="ml-2 text-foreground-muted hover:text-foreground transition-colors focus-ring rounded"
                >
                  ✕
                </button>
              </div>
              
              {/* 操作按钮 */}
              {notification.actions && notification.actions.length > 0 && (
                <div className="mt-3 flex space-x-2">
                  {notification.actions.map((action, _index) => (
                    <button
                      key={_index}
                      onClick={(e) => {
                        e.stopPropagation()
                        action.action()
                      }}
                      type="button"
                  className={`px-3 py-1 text-xs rounded transition-colors focus-ring ${
                    action.style === 'primary'
                      ? 'bg-electric-blue text-background hover:bg-electric-cyan'
                      : 'bg-background-tertiary text-foreground hover:bg-background-hover border border-border'
                  }`}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
      
      {notifications.length > 5 && (
        <div className="text-center">
          <div className="bg-background-card rounded-lg border border-border shadow p-2">
            <span className="text-xs text-foreground-muted">
              还有 {notifications.length - 5} 条通知...
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

export default NotificationCenter
