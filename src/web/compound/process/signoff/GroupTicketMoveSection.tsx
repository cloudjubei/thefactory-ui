import { GROUP_TICKET_MOVE_COPY as COPY } from '../../../../headless/utils/groupTicketMoveConstants'
import type { GroupTicketMoveRow } from '../../../../headless/utils/groupTicketMoveTypes'
import { useGroupTicketMove } from '../../../../headless/hooks/useGroupTicketMove'
import { Button } from '../../../primitives/Button'
import ToneBadge from '../../chips/ToneBadge'

export type GroupTicketMovePanelProps = {
  rows: readonly GroupTicketMoveRow[]
  retrying: boolean
  error: string | null
  onRetry: () => void
}

/**
 * The Ticket section under a finished group run's pull requests: each ticket
 * Moved to its status, or Not moved with where it still is, the tracker's
 * reason and Retry. Nothing when no move was tried.
 */
export function GroupTicketMovePanel({
  rows,
  retrying,
  error,
  onRetry,
}: GroupTicketMovePanelProps) {
  if (rows.length === 0) return null
  return (
    <section aria-label={COPY.heading} className="flex min-w-0 flex-col gap-1.5">
      <span className="text-[10.5px] font-semibold uppercase tracking-wider text-(--text-muted)">
        {COPY.heading}
      </span>
      {rows.map((row) => (
        <div key={row.key} className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <ToneBadge tone={row.badge.tone}>{row.badge.label}</ToneBadge>
            <span className="text-[12.5px] text-(--text-primary)">{row.line}</span>
            {row.canRetry ? (
              <Button size="sm" variant="secondary" disabled={retrying} onClick={onRetry}>
                {retrying ? COPY.moving : COPY.retry}
              </Button>
            ) : null}
          </div>
          {row.reason ? (
            <span className="text-[12px] text-(--text-secondary)">{row.reason}</span>
          ) : null}
        </div>
      ))}
      {error ? (
        <span role="alert" className="text-[12.5px] text-(--status-stuck-soft-fg)">
          {error}
        </span>
      ) : null}
    </section>
  )
}

/** {@link GroupTicketMovePanel} on a group run's own ticket moves, read again as the run changes. */
export default function GroupTicketMoveSection({
  groupRunId,
  revision,
}: {
  groupRunId: string
  revision: unknown
}) {
  const { rows, retrying, error, retry } = useGroupTicketMove(groupRunId, revision)
  return <GroupTicketMovePanel rows={rows} retrying={retrying} error={error} onRetry={retry} />
}
