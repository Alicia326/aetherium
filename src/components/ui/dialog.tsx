import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

/** 右侧滑出的设置抽屉（shadcn Sheet 风格，基于 Radix Dialog） */

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogClose = DialogPrimitive.Close

export function DialogContent({
  className,
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-[#142823]/35" />
      <DialogPrimitive.Content
        aria-describedby={undefined}
        className={cn(
          'fixed inset-y-0 right-0 z-50 flex w-[min(420px,92vw)] flex-col bg-surface shadow-[-8px_0_30px_rgba(0,0,0,0.12)] outline-none',
          className
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          className="cursor-pointer rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface-soft hover:text-ink"
          aria-label="关闭设置"
        >
          <X className="size-5" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

export function DialogTitle({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title className={cn('m-0 text-lg font-semibold', className)} {...props} />
  )
}
