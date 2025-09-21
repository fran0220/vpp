import * as React from "react"

import { cn } from "@/lib/utils"

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[80px] w-full rounded-md border border-border bg-background-card px-3 py-2 text-sm text-foreground",
          "ring-offset-background placeholder:text-foreground-muted focus-ring focus-visible:border-electric-blue/50",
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
Textarea.displayName = "Textarea"

export { Textarea }
