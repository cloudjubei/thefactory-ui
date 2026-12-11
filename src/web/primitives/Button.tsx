import { forwardRef } from 'react'
import type { ButtonHTMLAttributes } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cn } from '../utils/cn'
import Spinner from './Spinner'

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'success'
  | 'run'
  | 'handoff'
  | 'link'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  /** A toggle: pressed draws it pressed (accent border and tint) and says so; left out, it is no toggle. */
  pressed?: boolean
}

const variantClass: Record<ButtonVariant, string> = {
  primary: 'btn btn-primary',
  secondary: 'btn btn-secondary',
  outline: 'btn btn-primary',
  ghost: 'btn btn-ghost',
  danger: 'btn btn-danger',
  success: 'btn btn-success',
  run: 'btn btn-run',
  handoff: 'btn btn-handoff',
  link: 'btn btn-link',
}

const sizeClass: Record<ButtonSize, string> = {
  sm: 'btn-sm',
  md: '',
  lg: 'btn-lg',
  icon: 'btn-icon',
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    asChild = false,
    variant = 'primary',
    size = 'md',
    loading = false,
    pressed,
    disabled,
    children,
    ...props
  },
  ref,
) {
  const Comp = asChild ? Slot : 'button'
  const isDisabled = disabled || loading

  return (
    <Comp
      className={cn(
        variantClass[variant],
        sizeClass[size],
        loading && 'relative',
        pressed && 'btn-pressed',
        className,
      )}
      ref={ref}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...(pressed !== undefined ? { 'aria-pressed': pressed } : {})}
      {...props}
    >
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner size={16} />
        </span>
      )}
      <span className={cn('inline-flex items-center gap-2', loading && 'opacity-0')}>
        {children}
      </span>
    </Comp>
  )
})

export { Button }
