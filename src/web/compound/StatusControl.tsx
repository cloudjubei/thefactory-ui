import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../utils/cn'
import {
  SETTABLE_STATUS_ORDER,
  STATUS_LABELS,
  STATUS_ORDER,
  isStoryStatus,
  statusKey,
  statusLabel,
  statusSettableFrom,
  type StatusPickerValue,
  type StatusSemanticKey,
  type StoryStatus,
} from '../../headless/utils/status'

export { STATUS_LABELS, STATUS_ORDER, statusKey, type StatusSemanticKey }
export type { StatusPickerValue }

/**
 * Story/feature status control. Renders the shared `.badge.badge--soft.badge--{semantic}`
 * recipe from the package's badges stylesheet and opens a portal-rendered
 * `StatusPicker` when interactive (i.e. `onChange` is provided).
 */

function mapStatusToSemantic(status: StoryStatus | string): {
  key: StatusSemanticKey
  label: string
} {
  return {
    key: isStoryStatus(status) ? statusKey(status) : 'queued',
    label: statusLabel(status),
  }
}

function useOutsideClick(refs: React.RefObject<HTMLElement | null>[], onOutside: () => void) {
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      const t = e.target as Node
      const inside = refs.some((r) => r.current && r.current.contains(t))
      if (!inside) onOutside()
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [refs, onOutside])
}

function positionFor(
  anchor: HTMLElement,
  gap = 8,
): { top: number; left: number; minWidth: number; side: 'top' | 'bottom' } {
  const r = anchor.getBoundingClientRect()
  const threshold = 180
  const side = window.innerHeight - r.bottom < threshold ? 'top' : 'bottom'
  const top =
    side === 'bottom' ? r.bottom + window.scrollY + gap : r.top + window.scrollY - threshold - gap
  const left = r.left + window.scrollX
  return { top, left, minWidth: r.width, side }
}

export type StatusPickerProps = {
  anchorEl: HTMLElement
  value: StatusPickerValue
  isAllAllowed?: boolean
  includeNotDone?: boolean
  /** The statuses offered, in order. Defaults to every status — right for a filter. */
  options?: StoryStatus[]
  onSelect: (s: StatusPickerValue) => void
  onClose: () => void
}

export function StatusPicker({
  anchorEl,
  value,
  isAllAllowed = false,
  includeNotDone = false,
  options = STATUS_ORDER,
  onSelect,
  onClose,
}: StatusPickerProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [coords, setCoords] = useState<{
    top: number
    left: number
    minWidth: number
    side: 'top' | 'bottom'
  } | null>(null)

  useLayoutEffect(() => {
    setCoords(positionFor(anchorEl))
  }, [anchorEl])

  useOutsideClick([panelRef], onClose)

  const [active, setActive] = useState<StatusPickerValue>(value)
  useEffect(() => setActive(value), [value])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!panelRef.current) return
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      const idx =
        active === 'all' || active === 'not-done' ? options.length : options.indexOf(active)
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault()
        setActive(options[(idx + 1) % options.length])
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault()
        setActive(options[(idx - 1 + options.length) % options.length])
      } else if (e.key === 'Enter') {
        e.preventDefault()
        onSelect(active)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [active, onClose, onSelect, options])

  if (!coords) return null

  return createPortal(
    <div
      ref={panelRef}
      className={`standard-picker standard-picker--${coords.side}`}
      role="menu"
      aria-label="Select status"
      style={{ top: coords.top, left: coords.left, minWidth: Math.max(120, coords.minWidth + 8) }}
    >
      {isAllAllowed && (
        <button
          key="all"
          role="menuitemradio"
          aria-checked={value === 'all'}
          className={`standard-picker__item ${active === 'all' ? 'is-active' : ''}`}
          onClick={(e) => {
            e.stopPropagation()
            onSelect('all')
          }}
        >
          <span className="status-bullet status-bullet--empty" aria-hidden />
          <span className="standard-picker__label">All</span>
          {value === 'all' && (
            <span className="standard-picker__check" aria-hidden>
              ✓
            </span>
          )}
        </button>
      )}

      {includeNotDone && (
        <button
          key="not-done"
          role="menuitemradio"
          aria-checked={value === 'not-done'}
          className={`standard-picker__item ${active === 'not-done' ? 'is-active' : ''}`}
          onClick={(e) => {
            e.stopPropagation()
            onSelect('not-done')
          }}
        >
          <span className="status-bullet status-bullet--queued" aria-hidden />
          <span className="standard-picker__label">Not done</span>
          {value === 'not-done' && (
            <span className="standard-picker__check" aria-hidden>
              ✓
            </span>
          )}
        </button>
      )}

      {options.map((s) => {
        const k = statusKey(s)
        const selected = s === value
        const activeItem = s === active
        return (
          <button
            key={s}
            role="menuitemradio"
            aria-checked={selected}
            className={`standard-picker__item ${activeItem ? 'is-active' : ''}`}
            onClick={(e) => {
              e.stopPropagation()
              onSelect(s)
            }}
          >
            <span className={`status-bullet status-bullet--${k}`} aria-hidden />
            <span className="standard-picker__label">{STATUS_LABELS[s]}</span>
            {selected && (
              <span className="standard-picker__check" aria-hidden>
                ✓
              </span>
            )}
          </button>
        )
      })}
    </div>,
    document.body,
  )
}

export type StatusControlProps = {
  status: StoryStatus | string
  className?: string
  title?: string
  onChange?: (next: StoryStatus) => void
}

export default function StatusControl({
  status,
  className = '',
  title,
  onChange,
}: StatusControlProps) {
  const { key, label } = mapStatusToSemantic(status)
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const bulletRef = useRef<HTMLButtonElement>(null)

  const isEditable = !!onChange && statusSettableFrom(status)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!bulletRef.current) return
      if (document.activeElement === bulletRef.current && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <div
        ref={containerRef}
        className={cn('status-inline max-w-[140px]', isEditable && 'editable', className)}
      >
        <span
          className={cn(
            'badge badge--soft',
            `badge--${key}`,
            isEditable && 'status-badge--editable',
          )}
          aria-label={`${label} status`}
          title={title || label}
          onClick={(e) => {
            if (isEditable) {
              e.stopPropagation()
              setOpen(true)
            }
          }}
          role={isEditable ? 'button' : undefined}
          tabIndex={isEditable ? 0 : undefined}
        >
          {label}
        </span>
      </div>
      {open && containerRef.current && (
        <StatusPicker
          anchorEl={containerRef.current}
          value={status as StoryStatus}
          options={SETTABLE_STATUS_ORDER}
          onSelect={(s) => {
            onChange?.(s as StoryStatus)
            setOpen(false)
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}
