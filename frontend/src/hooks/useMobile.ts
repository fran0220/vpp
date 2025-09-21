/**
 * 移动端适配Hook
 * 提供移动端检测、响应式布局等功能
 */

import { useState, useEffect } from 'react'

interface MobileState {
  isMobile: boolean
  isTablet: boolean
  isDesktop: boolean
  screenWidth: number
  screenHeight: number
  orientation: 'portrait' | 'landscape'
  isTouchDevice: boolean
  isHighDPI: boolean
}

interface MobileBreakpoints {
  mobile: number
  tablet: number
  desktop: number
}

const defaultBreakpoints: MobileBreakpoints = {
  mobile: 768,
  tablet: 1024,
  desktop: 1200
}

export function useMobile(breakpoints: MobileBreakpoints = defaultBreakpoints) {
  const [mobileState, setMobileState] = useState<MobileState>({
    isMobile: false,
    isTablet: false,
    isDesktop: true,
    screenWidth: 0,
    screenHeight: 0,
    orientation: 'landscape',
    isTouchDevice: false,
    isHighDPI: false
  })

  useEffect(() => {
    const updateMobileState = () => {
      const width = window.innerWidth
      const height = window.innerHeight

      // 设备类型判断
      const isMobile = width < breakpoints.mobile
      const isTablet = width >= breakpoints.mobile && width < breakpoints.tablet
      const isDesktop = width >= breakpoints.tablet

      // 方向判断
      const orientation = width > height ? 'landscape' : 'portrait'

      // 触摸设备判断
      const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0

      // 高DPI屏幕判断
      const isHighDPI = window.devicePixelRatio > 1

      setMobileState({
        isMobile,
        isTablet,
        isDesktop,
        screenWidth: width,
        screenHeight: height,
        orientation,
        isTouchDevice,
        isHighDPI
      })
    }

    // 初始化
    updateMobileState()

    // 监听窗口大小变化
    window.addEventListener('resize', updateMobileState)
    window.addEventListener('orientationchange', updateMobileState)

    return () => {
      window.removeEventListener('resize', updateMobileState)
      window.removeEventListener('orientationchange', updateMobileState)
    }
  }, [breakpoints.mobile, breakpoints.tablet, breakpoints.desktop])

  return mobileState
}

/**
 * 移动端样式类名Hook
 */
export function useMobileClasses() {
  const { isMobile, isTablet, isTouchDevice } = useMobile()

  const getResponsiveClass = (mobileClass: string, tabletClass?: string, desktopClass?: string) => {
    if (isMobile) return mobileClass
    if (isTablet && tabletClass) return tabletClass
    return desktopClass || ''
  }

  const getTouchClass = (touchClass: string, noTouchClass?: string) => {
    return isTouchDevice ? touchClass : (noTouchClass || '')
  }

  const getGridCols = (mobile: number, tablet?: number, desktop?: number) => {
    if (isMobile) return `grid-cols-${mobile}`
    if (isTablet && tablet) return `grid-cols-${tablet}`
    return `grid-cols-${desktop || 3}`
  }

  const getTextSize = (mobile: string, tablet?: string, desktop?: string) => {
    if (isMobile) return `text-${mobile}`
    if (isTablet && tablet) return `text-${tablet}`
    return `text-${desktop || 'base'}`
  }

  const getSpacing = (mobile: string, tablet?: string, desktop?: string) => {
    if (isMobile) return mobile
    if (isTablet && tablet) return tablet
    return desktop || mobile
  }

  return {
    getResponsiveClass,
    getTouchClass,
    getGridCols,
    getTextSize,
    getSpacing,
    isMobile,
    isTablet,
    isTouchDevice
  }
}

/**
 * 移动端导航Hook
 */
export function useMobileNavigation() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const { isMobile } = useMobile()

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen)
  const closeMenu = () => setIsMenuOpen(false)
  const openMenu = () => setIsMenuOpen(true)

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen)
  const closeSidebar = () => setIsSidebarOpen(false)
  const openSidebar = () => setIsSidebarOpen(true)

  // 移动端自动关闭菜单
  useEffect(() => {
    if (!isMobile) {
      closeMenu()
      closeSidebar()
    }
  }, [isMobile])

  // 点击外部关闭菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element
      if (isMenuOpen && !target.closest('.mobile-menu')) {
        closeMenu()
      }
      if (isSidebarOpen && !target.closest('.mobile-sidebar')) {
        closeSidebar()
      }
    }

    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [isMenuOpen, isSidebarOpen])

  return {
    isMenuOpen,
    isSidebarOpen,
    toggleMenu,
    closeMenu,
    openMenu,
    toggleSidebar,
    closeSidebar,
    openSidebar,
    isMobile
  }
}

/**
 * 移动端手势Hook
 */
export function useMobileGestures() {
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null)
  const [touchEnd, setTouchEnd] = useState<{ x: number; y: number } | null>(null)

  const handleTouchStart = (e: TouchEvent) => {
    setTouchEnd(null)
    setTouchStart({
      x: e.targetTouches[0].clientX,
      y: e.targetTouches[0].clientY
    })
  }

  const handleTouchMove = (e: TouchEvent) => {
    setTouchEnd({
      x: e.targetTouches[0].clientX,
      y: e.targetTouches[0].clientY
    })
  }

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return

    const distanceX = touchStart.x - touchEnd.x
    const distanceY = touchStart.y - touchEnd.y
    const isLeftSwipe = distanceX > 50
    const isRightSwipe = distanceX < -50
    const isUpSwipe = distanceY > 50
    const isDownSwipe = distanceY < -50

    return {
      isLeftSwipe,
      isRightSwipe,
      isUpSwipe,
      isDownSwipe,
      distanceX,
      distanceY
    }
  }

  return {
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    touchStart,
    touchEnd
  }
}

/**
 * 移动端性能优化Hook
 */
export function useMobilePerformance() {
  const { isMobile } = useMobile()
  const [isLowPerformance, setIsLowPerformance] = useState(false)

  useEffect(() => {
    // 检测设备性能
    const checkPerformance = () => {
      const connection = (navigator as { connection?: { effectiveType?: string; downlink?: number } }).connection
      const memory = (performance as { memory?: { usedJSHeapSize?: number; totalJSHeapSize?: number; jsHeapSizeLimit?: number } }).memory

      let lowPerformance = false

      // 网络连接检测
      if (connection && connection.effectiveType) {
        const slowConnections = ['slow-2g', '2g', '3g']
        if (slowConnections.includes(connection.effectiveType)) {
          lowPerformance = true
        }
      }

      // 内存检测
      if (memory && memory.usedJSHeapSize && memory.jsHeapSizeLimit) {
        const memoryUsage = memory.usedJSHeapSize / memory.jsHeapSizeLimit
        if (memoryUsage > 0.8) {
          lowPerformance = true
        }
      }

      // CPU核心数检测
      if (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4) {
        lowPerformance = true
      }

      setIsLowPerformance(lowPerformance)
    }

    checkPerformance()
  }, [])

  const getOptimizedSettings = () => {
    if (isLowPerformance || isMobile) {
      return {
        animationsEnabled: false,
        chartAnimations: false,
        autoRefreshInterval: 30000, // 30秒
        maxDataPoints: 50,
        imageQuality: 'low'
      }
    }

    return {
      animationsEnabled: true,
      chartAnimations: true,
      autoRefreshInterval: 5000, // 5秒
      maxDataPoints: 200,
      imageQuality: 'high'
    }
  }

  return {
    isLowPerformance,
    isMobile,
    getOptimizedSettings
  }
}

/**
 * 移动端存储Hook
 */
export function useMobileStorage() {
  const setMobilePreference = (key: string, value: unknown) => {
    try {
      localStorage.setItem(`mobile_${key}`, JSON.stringify(value))
    } catch (_error) {
      console.warn('Failed to save mobile preference:', _error)
    }
  }

  const getMobilePreference = <T>(key: string, defaultValue: T = null as T): T => {
    try {
      const item = localStorage.getItem(`mobile_${key}`)
      return item ? JSON.parse(item) : defaultValue
    } catch (_error) {
      console.warn('Failed to get mobile preference:', _error)
      return defaultValue
    }
  }

  const removeMobilePreference = (key: string) => {
    try {
      localStorage.removeItem(`mobile_${key}`)
    } catch (_error) {
      console.warn('Failed to remove mobile preference:', _error)
    }
  }

  return {
    setMobilePreference,
    getMobilePreference,
    removeMobilePreference
  }
}
