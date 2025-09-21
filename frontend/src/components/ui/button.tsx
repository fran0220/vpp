'use client'

import React from 'react'
import { cn } from '@/lib/utils'

type ButtonVariant = 'primary' | 'ghost' | 'danger' | 'outline' | 'electric' | 'power' | 'default' | 'secondary'
type ButtonSize = 'sm' | 'md' | 'lg' | 'default'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
}

const sizeClass: Record<ButtonSize, string> = {
  sm: 'button-sm',
  md: 'button-md',
  lg: 'button-lg',
  default: 'button-md',
}

const variantClass: Record<ButtonVariant, string> = {
  primary: 'btn-semantic-primary',
  ghost: 'btn-semantic-ghost',
  danger: 'btn-danger',
  outline: 'btn-semantic-outline',
  electric: 'btn-semantic-primary',
  power: 'btn-semantic-primary',
  default: 'btn-semantic-primary',
  secondary: 'btn-semantic-ghost',
}

const Button = ({
  className = '',
  variant = 'primary',
  size = 'md',
  loading = false,
  type = 'button',
  disabled,
  children,
  ...rest
}: ButtonProps) => {
  const isDisabled = disabled || loading
  return (
    <button
      className={cn(variantClass[variant], sizeClass[size], 'inline-flex items-center justify-center rounded-md disabled:opacity-60 disabled:cursor-not-allowed', className)}
      disabled={isDisabled}
      type={type}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && (
        <span className="inline-block w-4 h-4 mr-2 border-2 border-current border-t-transparent rounded-full animate-spin" aria-hidden="true" />
      )}
      {children}
    </button>
  )
}

export default Button
export { Button }
