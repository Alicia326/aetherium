import * as React from 'react'
import { cn } from '@/lib/utils'

const base =
  'w-full rounded-[11px] border border-line bg-surface-soft/90 px-3 py-2.5 text-sm text-ink outline-none transition-all duration-200 placeholder:text-[#9aaba5] focus:border-primary focus:bg-white focus:shadow-[0_0_0_3px_rgba(12,125,102,0.12)] disabled:cursor-not-allowed disabled:opacity-55'

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn(base, className)} {...props} />
  )
)
Input.displayName = 'Input'

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(base, 'resize-y', className)} {...props} />
))
Textarea.displayName = 'Textarea'

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => (
    <select ref={ref} className={cn(base, 'cursor-pointer', className)} {...props} />
  )
)
Select.displayName = 'Select'
