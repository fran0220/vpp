import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-all duration-300 focus-ring",
  {
    variants: {
      variant: {
        default: "border-border bg-background-tertiary text-foreground",
        secondary: "border-border bg-background-card text-foreground",
        destructive: "border-status-error/40 bg-status-error/15 text-status-error",
        outline: "border-border text-foreground",
        success: "border-status-success/40 bg-status-success/15 text-status-success",
        warning: "border-status-warning/40 bg-status-warning/15 text-status-warning",
        electric: "border-electric-blue/40 bg-electric-blue/15 text-electric-blue",
        power: "border-electric-green/40 bg-electric-green/15 text-electric-green",
        status: "border-border bg-background-tertiary text-foreground-muted"
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
