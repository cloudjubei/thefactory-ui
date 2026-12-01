import type { ReactNode } from 'react'
import { GROUP_MEMBER_TAB_TEXT, type GroupMemberTabRow } from '../../../headless'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Spinner from '../../primitives/Spinner'
import { BranchChip } from '../BranchChip'

export type GroupMemberTabListProps = {
  rows: readonly GroupMemberTabRow[]
  loaded: boolean
  error?: string | undefined
  onRetry?: () => void
  /** Opens the member's own tab inside the group. */
  onOpen: (projectId: string) => void
  /** The member's project icon. */
  iconOf?: (projectId: string) => ReactNode
}

const TONE_CLASS: Record<GroupMemberTabRow['tone'], string> = {
  neutral: 'text-(--text-secondary)',
  attention: 'text-(--status-working-soft-fg)',
  muted: 'text-(--text-muted)',
}

/**
 * A group's Files, Git or Knowledge tab: each member in the group's order with
 * one line about it in this tab. A row opens the member's own tab inside the group.
 */
export default function GroupMemberTabList({
  rows,
  loaded,
  error,
  onRetry,
  onOpen,
  iconOf,
}: GroupMemberTabListProps) {
  if (error && rows.length === 0) {
    return (
      <div className="mx-auto max-w-3xl p-4">
        <Alert>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            {onRetry ? (
              <Button size="sm" variant="secondary" onClick={onRetry}>
                {GROUP_MEMBER_TAB_TEXT.retry}
              </Button>
            ) : null}
          </div>
        </Alert>
      </div>
    )
  }
  if (!loaded && rows.length === 0) {
    return (
      <div className="flex justify-center p-8">
        <Spinner size={16} label={GROUP_MEMBER_TAB_TEXT.loading} />
      </div>
    )
  }
  if (rows.length === 0) {
    return (
      <p className="p-8 text-center text-sm text-(--text-secondary)">
        {GROUP_MEMBER_TAB_TEXT.empty}
      </p>
    )
  }
  return (
    <div className="mx-auto max-w-3xl p-4">
      <ul className="divide-y divide-(--border-subtle) overflow-hidden rounded-lg border border-(--border-subtle) bg-(--surface-raised)">
        {rows.map((row) => (
          <li key={row.projectId}>
            <button
              type="button"
              onClick={() => onOpen(row.projectId)}
              className="flex w-full min-w-0 items-center gap-3 px-4 py-3 text-left hover:bg-(--surface-overlay)"
            >
              {iconOf ? <span className="shrink-0">{iconOf(row.projectId)}</span> : null}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-sm font-medium text-(--text-primary)">
                    {row.title}
                  </span>
                  {row.branch ? <BranchChip type="current" label={row.branch} /> : null}
                </span>
                <span className={`line-clamp-2 text-[12.5px] ${TONE_CLASS[row.tone]}`}>
                  {row.detail}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
