import * as React from 'react'
import { cn } from '@/lib/utils'

type DivProps = React.ComponentPropsWithRef<'div'>

export function Card({ className, ...props }: DivProps) {
  return (
    <div
      className={cn(
        'rounded-[14px] border border-line bg-surface shadow-[0_2px_12px_rgba(15,61,52,0.06)]',
        className
      )}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }: DivProps) {
  return <div className={cn('mb-4', className)} {...props} />
}

export function CardTitle({ className, ...props }: React.ComponentPropsWithRef<'h2'>) {
  return <h2 className={cn('m-0 text-[17px] font-semibold', className)} {...props} />
}

export function CardDescription({ className, ...props }: React.ComponentPropsWithRef<'p'>) {
  return <p className={cn('mt-1 text-[13px] text-ink-muted', className)} {...props} />
}

export function CardContent({ className, ...props }: DivProps) {
  return <div className={cn('p-5', className)} {...props} />
}
