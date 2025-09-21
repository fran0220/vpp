'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LandingNavbar = () => {
  const pathname = usePathname()

  const navigation = [
    { name: '首页', href: '/landing' },
    { name: '功能特色', href: '/landing/features' },
    { name: '技术架构', href: '/landing/architecture' },
    { name: '系统演示', href: '/landing/demo' },
  ]

  const isActive = (href: string) => {
    if (href === '/landing') {
      return pathname === '/landing'
    }
    return pathname.startsWith(href)
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/landing" className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
              <span className="text-background font-bold text-sm">⚡</span>
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground">浙江省电力交易辅助系统</h1>
              <p className="text-xs text-foreground-muted">Power Trading Assistant System</p>
            </div>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex space-x-1">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive(item.href)
                    ? 'bg-background-secondary text-foreground shadow-sm border border-border'
                    : 'text-foreground-muted hover:text-foreground hover:bg-background-secondary/60'
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* Login Button */}
          <div className="flex items-center space-x-4">
            <Link
              href="/login"
              className="px-4 py-2 bg-accent text-background rounded-lg font-medium text-sm hover:bg-accent/90 transition-colors"
            >
              登录系统
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}

export default LandingNavbar