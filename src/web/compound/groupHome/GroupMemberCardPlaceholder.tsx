import type { ReactNode } from 'react'
import Skeleton from '../../primitives/Skeleton'

export type GroupMemberCardPlaceholderProps = {
  title: string
  icon: ReactNode
  onSelect: () => void
}

/**
 * A member's card while the group's status is still being read: its name and
 * icon at once, already opening the project, with the status lines pulsing
 * where they will appear.
 */
export default function GroupMemberCardPlaceholder({
  title,
  icon,
  onSelect,
}: GroupMemberCardPlaceholderProps) {
  return (
    <button
      type="button"
      aria-label={title}
      aria-busy
      onClick={onSelect}
      className="flex min-w-0 flex-col gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-raised) p-4 text-left transition-colors hover:bg-(--surface-overlay)"
    >
      <span className="flex min-w-0 items-center gap-3">
        <span className="text-xl text-(--accent-primary)">{icon}</span>
        <span className="min-w-0 flex-1 truncate font-medium">{title}</span>
      </span>
      <Skeleton className="h-1 w-full rounded-full" />
      <Skeleton className="h-3 w-2/5 rounded" />
      <Skeleton className="h-4 w-1/3 rounded" />
    </button>
  )
}
