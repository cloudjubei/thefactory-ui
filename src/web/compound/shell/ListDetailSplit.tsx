import type { ReactNode } from 'react'

export type ListDetailSplitProps = {
  /** The list in the narrow column on the left. */
  list: ReactNode
  /** What is open from the list, filling the rest. */
  children: ReactNode
}

/**
 * A list beside what is open from it: the chats beside the open chat, the
 * tickets beside the open ticket or run. The list column shows from a tablet's
 * width up; below it the open item stands alone and the app bar's back goes
 * to the whole list.
 */
export default function ListDetailSplit({ list, children }: ListDetailSplitProps) {
  return (
    <div className="flex h-full w-full flex-row overflow-hidden">
      <aside
        className="hidden w-72 shrink-0 flex-col overflow-hidden border-r md:flex"
        style={{ borderColor: 'var(--border-subtle)', background: 'var(--surface-base)' }}
      >
        {list}
      </aside>
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">{children}</div>
    </div>
  )
}
