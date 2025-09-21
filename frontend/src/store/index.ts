/**
 * Zustand 全局状态管理
 * 统一管理应用的全局状态
 */

export { useUserStore } from './userStore'
export { useMarketStore } from './marketStore'
export { useNotificationStore } from './notificationStore'
export { useAppStore } from './appStore'

export type { UserState, User } from './userStore'
export type { MarketState, MarketData } from './marketStore'
export type { NotificationState, Notification } from './notificationStore'
export type { AppState } from './appStore'
