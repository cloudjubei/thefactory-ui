import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { useMenuKeys } from '../hooks/useMenuKeys'
import { IconDotsVertical } from '../icons'

export type OverflowMenuItem = {
  key: string
  label: string
  icon?: ReactNode
  /** The value it sits at, drawn muted after the label — `Everything ›`. */
  hint?: string
  /** A heading the item sits under, after a divider; consecutive items share it. */
  section?: string
  /** Drawn in the danger tone, after a divider. */
  destructive?: boolean
  disabled?: boolean
  onSelect: () => void
}

export type OverflowMenuProps = {
  items: readonly OverflowMenuItem[]
  /** Names the button for a screen reader and its tooltip. */
  label?: string
  /** The button's glyph. Defaults to the ⋯ dots. */
  icon?: ReactNode
  className?: string
}

const EDGE_GAP_PX = 6

/**
 * An icon-only "more actions" button and its popover menu — the web peer of
 * native's `ActionMenu`. Each item closes the menu before it acts, so a confirm
 * it opens is never hidden behind the menu. It opens upwards where there is no
 * room below, and over a panel it stands in, with the keyboard in it.
 */
export default function OverflowMenu({
  items,
  label = 'More actions',
  icon,
  className,
}: OverflowMenuProps) {
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const btnRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!open || !btnRef.current) return
    const measure = () => setAnchor(btnRef.current?.getBoundingClientRect() ?? null)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setOpen(false)
    }
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    document.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex size-8 items-center justify-center rounded-md border ${open ? 'border-(--accent-primary) bg-(--accent-primary)/10 text-(--accent-primary)' : 'border-(--border-default) bg-(--surface-raised) text-(--text-secondary) hover:bg-(--surface-hover)'} ${className ?? ''}`}
      >
        {icon ?? <IconDotsVertical className="size-4 rotate-90" />}
      </button>
      {open ? (
        <Menu
          items={items}
          label={label}
          anchor={anchor}
          opener={btnRef.current}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  )
}

function Menu({
  items,
  label,
  anchor,
  opener,
  onClose,
}: Required<Pick<OverflowMenuProps, 'items' | 'label'>> & {
  /** Where the button stands. */
  anchor: DOMRect | null
  opener: HTMLElement | null
  onClose: () => void
}) {
  const menuRef = useRef<HTMLDivElement | null>(null)
  const onKeyDown = useMenuKeys(menuRef, opener)
  const [top, setTop] = useState(0)
  useLayoutEffect(() => {
    if (!anchor) return
    const height = menuRef.current?.offsetHeight ?? 0
    const below = anchor.bottom + EDGE_GAP_PX
    const isTooLow = below + height > window.innerHeight - EDGE_GAP_PX
    setTop(isTooLow ? Math.max(EDGE_GAP_PX, anchor.top - EDGE_GAP_PX - height) : below)
  }, [anchor])

  const safe = items.filter((i) => !i.destructive)
  const destructive = items.filter((i) => i.destructive)

  return createPortal(
    <>
      <button
        type="button"
        tabIndex={-1}
        aria-label="Dismiss menu"
        onClick={onClose}
        className="fixed inset-0 z-[1300] cursor-default"
      />
      <div
        ref={menuRef}
        role="menu"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="fixed z-[1300] flex w-60 flex-col rounded-lg border border-(--border-subtle) bg-(--surface-raised) p-1.5 shadow-xl"
        style={{
          top,
          right: Math.max(8, window.innerWidth - (anchor?.right ?? window.innerWidth - 8)),
        }}
      >
        {safe.map((item, i) => (
          <Fragment key={item.key}>
            {item.section && item.section !== safe[i - 1]?.section ? (
              <div
                className={`px-2.5 pb-0.5 pt-2 text-[10.5px] font-semibold uppercase tracking-wider text-(--text-muted) ${i > 0 ? 'mt-1 border-t border-(--border-subtle)' : ''}`}
              >
                {item.section}
              </div>
            ) : null}
            <MenuRow item={item} onDone={onClose} />
          </Fragment>
        ))}
        {safe.length > 0 && destructive.length > 0 ? (
          <div className="my-1 h-px bg-(--border-subtle)" />
        ) : null}
        {destructive.map((item) => (
          <MenuRow key={item.key} item={item} onDone={onClose} />
        ))}
      </div>
    </>,
    document.body,
  )
}

function MenuRow({ item, onDone }: { item: OverflowMenuItem; onDone: () => void }) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={item.disabled}
      onClick={() => {
        onDone()
        item.onSelect()
      }}
      className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] hover:bg-(--surface-hover) disabled:opacity-50 ${item.destructive ? 'text-(--status-stuck-soft-fg)' : 'text-(--text-primary)'}`}
    >
      {item.icon}
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.hint ? (
        <span className="shrink-0 text-[12px] text-(--text-secondary)">{item.hint}</span>
      ) : null}
    </button>
  )
}
