import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[11px] border text-sm font-semibold transition-all duration-200 active:translate-y-px disabled:pointer-events-none disabled:opacity-55 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary:
          'border-primary bg-primary text-white shadow-[0_6px_14px_rgba(12,125,102,0.22)] hover:border-primary-dark hover:bg-primary-dark hover:shadow-[0_8px_18px_rgba(8,99,82,0.28)]',
        ghost:
          'border-line bg-white/60 text-ink hover:border-[#c3d3ce] hover:bg-surface-soft',
        soft: 'border-[#bcd4cd] bg-primary-soft text-primary-dark hover:border-primary hover:bg-primary hover:text-white',
        danger:
          'border-danger bg-danger text-white hover:border-[#a32d2d] hover:bg-[#a32d2d]',
      },
      size: {
        default: 'h-10 px-4',
        sm: 'h-8 rounded-lg px-3 text-xs',
        block: 'h-10 w-full px-4',
        'block-sm': 'h-8 w-full rounded-lg px-3 text-xs',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'default',
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
    )
  }
)
Button.displayName = 'Button'

export { buttonVariants }
