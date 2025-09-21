'use client'

import React from 'react'

interface SkeletonProps {
  className?: string
  width?: string | number
  height?: string | number
  rounded?: string
}

export default function Skeleton({ className = '', width = '100%', height = '1rem', rounded = '0.5rem' }: SkeletonProps) {
  const style: React.CSSProperties = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
    borderRadius: rounded,
  }
  return (
    <div
      className={`animate-pulse bg-background-secondary/60 border border-border ${className}`}
      style={style}
    />
  )
}

