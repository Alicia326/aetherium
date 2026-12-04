import * as React from 'react'
import { cn } from '@/lib/utils'

type DivProps = React.ComponentPropsWithRef<'div'>

export function Card({ className, ...props }: DivProps) {
  return (
    <div
      className={cn(
        'rounded-[16px] border border-line/90 bg-white/88 shadow-[0_10px_28px_rgba(15,61,52,0.06)] backdrop-blur-sm transition-shadow duration-300 hover:shadow-[0_14px_34px_rgba(15,61,52,0.09)]',
        className
      )}
      {...props}
    />
  )
}

/** 标题区：靠上留白，避免字块视觉上悬在卡片正中 */
export function CardHeader({ className, ...props }: DivProps) {
  return <div className={cn('px-5 pt-5 pb-2', className)} {...props} />
}

export function CardTitle({ className, ...props }: React.ComponentPropsWithRef<'h2'>) {
  return (
    <h2
      className={cn(
        'font-display m-0 text-[17px] font-semibold leading-snug tracking-[0.02em]',
        className
      )}
      {...props}
    />
  )
}

export function CardDescription({ className, ...props }: React.ComponentPropsWithRef<'p'>) {
  return (
    <p className={cn('mt-1 text-[13px] leading-snug text-ink-muted', className)} {...props} />
  )
}

export function CardContent({ className, ...props }: DivProps) {
  return <div className={cn('px-5 pb-5 pt-2', className)} {...props} />
}
