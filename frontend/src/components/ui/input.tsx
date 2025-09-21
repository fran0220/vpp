import * as React from "react"
import { cn } from "@/lib/utils"

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-md border border-border bg-background-card px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted",
          "ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium",
          "focus-ring focus-visible:border-electric-blue/50",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "hover:border-electric-blue/30 hover:bg-background-hover",
          "transition-all duration-300",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
