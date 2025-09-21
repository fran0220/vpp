'use client'

import React, { useEffect, useRef } from 'react'

interface ModalFocusTrapProps {
  children: React.ReactNode
  onEscape?: () => void
  className?: string
}

function getFocusable(container: HTMLElement): HTMLElement[] {
  const selectors = [
    'a[href]', 'button:not([disabled])', 'textarea:not([disabled])',
    'input:not([disabled])', 'select:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ]
  return Array.from(container.querySelectorAll(selectors.join(','))) as HTMLElement[]
}

export default function ModalFocusTrap({ children, onEscape, className = '' }: ModalFocusTrapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const previouslyFocused = useRef<Element | null>(null)

  useEffect(() => {
    previouslyFocused.current = document.activeElement
    const container = containerRef.current
    if (!container) return
    const focusables = getFocusable(container)
    focusables[0]?.focus()

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onEscape?.()
      } else if (e.key === 'Tab') {
        const list = getFocusable(container)
        if (list.length === 0) return
        const first = list[0]
        const last = list[list.length - 1]
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault()
            last.focus()
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault()
            first.focus()
          }
        }
      }
    }
    container.addEventListener('keydown', onKeyDown)
    return () => {
      container.removeEventListener('keydown', onKeyDown)
      if (previouslyFocused.current instanceof HTMLElement) {
        previouslyFocused.current.focus()
      }
    }
  }, [onEscape])

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  )
}

