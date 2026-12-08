import { useState, type ReactNode } from 'react'
import { IconChevron } from '../icons'

export type FoldLineProps = {
  /** What the line says, closed or open. */
  label: string
  /** Open from the start. */
  defaultOpen?: boolean
  /** What the line holds, shown once it is opened. */
  children: ReactNode
}

/** One line that folds what it holds: closed until it is clicked, then what it stands for. */
export default function FoldLine({ label, defaultOpen = false, children }: FoldLineProps) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="w-full">
      <button
        type="button"
        className="flex w-full items-center gap-1.5 rounded-md border border-(--border-subtle) bg-(--surface-overlay) px-3 py-1.5 text-left text-[13px] text-(--text-secondary) hover:text-(--text-primary)"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((value) => !value)}
      >
        <IconChevron
          className="h-3.5 w-3.5 shrink-0 transition-transform"
          style={{ transform: `rotate(${open ? 90 : 0}deg)` }}
        />
        <span className="font-medium">{label}</span>
      </button>
      {open ? <div className="mt-1.5 flex flex-col gap-1.5">{children}</div> : null}
    </div>
  )
}
