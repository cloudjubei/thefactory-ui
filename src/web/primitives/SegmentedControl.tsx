import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '../utils/cn'

export type SegmentedOption = {
  value: string
  label: string
  icon?: ReactNode
  /** Drawn after the label — a count the option carries. */
  badge?: ReactNode
  /** Shown but not choosable: arrow keys pass over it. */
  disabled?: boolean
}

export type SegmentedSize = 'sm' | 'md'

export type SegmentedControlProps = {
  options: SegmentedOption[]
  value: string
  onChange: (value: string) => void
  size?: SegmentedSize
  ariaLabel?: string
  className?: string
  /**
   * When true, visually hide the per-option labels (keeping them accessible
   * to screen readers via `sr-only`). Useful for icon-only switches when the
   * `icon` field is supplied on every option. Each option's `label` is also
   * forwarded as the option's `title` so a hover tooltip is preserved.
   */
  hideLabels?: boolean
}

export default function SegmentedControl({
  options,
  value,
  onChange,
  size = 'md',
  ariaLabel = 'View switch',
  className,
  hideLabels = false,
}: SegmentedControlProps) {
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )
  const groupRef = useRef<HTMLDivElement>(null)

  const focusIndex = (i: number) => {
    const el = groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[i]
    el?.focus()
  }

  const enabledFrom = (start: number, step: number): number => {
    const count = options.length
    for (let n = 1; n <= count; n++) {
      const i = (((start + step * n) % count) + count) % count
      if (!options[i]?.disabled) return i
    }
    return start
  }

  const move = (next: number) => {
    onChange(options[next].value)
    focusIndex(next)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = options.length
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      move(enabledFrom(index, 1))
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      move(enabledFrom(index, -1))
    } else if (e.key === 'Home') {
      e.preventDefault()
      move(enabledFrom(count - 1, 1))
    } else if (e.key === 'End') {
      e.preventDefault()
      move(enabledFrom(0, -1))
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!options[index].disabled) onChange(options[index].value)
    }
  }

  return (
    <div
      ref={groupRef}
      className={cn('segmented', `segmented--${size}`, className)}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {options.map((opt, i) => {
        const active = i === selectedIndex
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            disabled={opt.disabled}
            className={cn('segmented__option', active && 'is-active')}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            title={hideLabels ? opt.label : undefined}
          >
            {opt.icon && (
              <span className="segmented__icon" aria-hidden="true">
                {opt.icon}
              </span>
            )}
            <span className={cn('segmented__label', hideLabels && 'sr-only')}>{opt.label}</span>
            {opt.badge}
          </button>
        )
      })}
    </div>
  )
}
