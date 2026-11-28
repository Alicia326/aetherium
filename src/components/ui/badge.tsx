import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
  {
    variants: {
      variant: {
        primary: 'bg-primary-soft text-primary-dark',
        accent: 'bg-accent-soft text-[#8a5a12]',
        danger: 'bg-danger-soft text-danger',
        info: 'bg-[#eef3ff] text-[#4a56a8]',
        muted: 'bg-surface-soft text-ink-muted border border-line',
      },
    },
    defaultVariants: {
      variant: 'primary',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
