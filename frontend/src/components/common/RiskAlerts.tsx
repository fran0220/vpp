'use client'

import { useState, useEffect } from 'react'
// import { useRiskAlerts } from '@/hooks/useWebSocket' // 避免与仪表盘WebSocket冲突
import { useMarketStore } from '@/store/marketStore'

const RiskAlerts = () => {
  // 避免与仪表盘WebSocket冲突，只使用Store中的告警
  // const { alerts, unreadCount, markAsRead, clearAlerts } = useRiskAlerts()
  const { alerts: storeAlerts, unreadAlertCount, markAllAlertsAsRead, clearAlerts: clearStoreAlerts } = useMarketStore()
  const [isExpanded, setIsExpanded] = useState(false)

  // 只使用 Store 告警，避免WebSocket冲突
  const allAlerts = storeAlerts.map(alert => ({
    level: alert.level,
    message: alert.message,
    source: alert.source,
    timestamp: alert.timestamp
  }))

  const totalUnreadCount = unreadAlertCount

  // 当有新告警时自动展开
  useEffect(() => {
    if (totalUnreadCount > 0) {
      setIsExpanded(true)
    }
  }, [totalUnreadCount])

  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'critical': return '🚨'
      case 'warning': return '⚠️'
      case 'info': return 'ℹ️'
      default: return '📢'
    }
  }

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'critical': return 'bg-status-error/15 border-status-error/40 text-status-error'
      case 'warning': return 'bg-status-warning/15 border-status-warning/40 text-status-warning'
      case 'info': return 'bg-status-info/15 border-status-info/40 text-status-info'
      default: return 'bg-background-card border-border text-foreground'
    }
  }

  const handleToggle = () => {
    setIsExpanded(!isExpanded)
    if (!isExpanded && totalUnreadCount > 0) {
      // markAsRead() // WebSocket告警已禁用
      markAllAlertsAsRead()
    }
  }

  const handleClearAll = () => {
    // clearAlerts() // WebSocket告警已禁用
    clearStoreAlerts()
  }

  if (allAlerts.length === 0) {
    return null
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-md" aria-live="polite" role="region" aria-label="风险告警">
      {/* 告警按钮 */}
      <div className="bg-background-card rounded-lg shadow-electric-md border border-border">
        <button
          onClick={handleToggle}
          type="button"
          aria-expanded={isExpanded}
          className="w-full p-4 flex items-center justify-between hover:bg-background-hover rounded-lg transition-colors focus-ring"
        >
          <div className="flex items-center space-x-3">
            <div className="relative">
              <span className="text-2xl">🔔</span>
              {totalUnreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-status-error text-background text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {totalUnreadCount > 9 ? '9+' : totalUnreadCount}
                </span>
              )}
            </div>
            <div className="text-left">
              <div className="font-medium text-foreground">风险告警</div>
              <div className="text-sm text-foreground-muted">
                {allAlerts.length > 0 ? `${allAlerts.length} 条告警` : '暂无告警'}
              </div>
            </div>
          </div>
          <div className={`transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}>
            ⬇️
          </div>
        </button>

        {/* 告警列表 */}
        {isExpanded && (
          <div className="border-t border-border" onKeyDown={(e) => { if (e.key === 'Escape') setIsExpanded(false) }}>
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-foreground">最近告警</h3>
                {allAlerts.length > 0 && (
                  <button
                    onClick={handleClearAll}
                    type="button"
                    className="text-xs text-foreground-muted hover:text-foreground focus-ring rounded"
                  >
                    清空
                  </button>
                )}
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {allAlerts.slice(0, 10).map((alert, _index) => (
                  <div
                    key={_index}
                    className={`p-3 rounded-md border ${getLevelColor(alert.level)}`}
                  >
                    <div className="flex items-start space-x-2">
                      <span className="text-lg flex-shrink-0">
                        {getLevelIcon(alert.level)}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">
                          {alert.message}
                        </p>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-xs text-foreground-muted">
                            {alert.source}
                          </span>
                          <span className="text-xs text-foreground-muted">
                            {new Date(alert.timestamp).toLocaleTimeString('zh-CN')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {allAlerts.length > 10 && (
                <div className="text-center mt-3">
                  <span className="text-xs text-foreground-muted">
                    还有 {allAlerts.length - 10} 条告警...
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default RiskAlerts
