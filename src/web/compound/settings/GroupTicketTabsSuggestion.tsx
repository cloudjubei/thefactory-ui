import {
  GROUP_TICKET_TABS_TEXT as TEXT,
  useGroupTicketTabsProposal,
  type GroupTicketTabsSuggestionView,
} from '../../../headless'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'

export type GroupTicketTabsSuggestionCardProps = {
  view: GroupTicketTabsSuggestionView
  /** A line above the board's name, e.g. asking whether to set them up. */
  ask?: string
  cancelLabel?: string
  onAccept: () => void
  onCancel: () => void
}

/**
 * Tabs suggested from the board, looked over before anything changes: each
 * tab with what it shows, Use these tabs to put them in, or Cancel.
 */
export function GroupTicketTabsSuggestionCard({
  view,
  ask,
  cancelLabel = TEXT.cancel,
  onAccept,
  onCancel,
}: GroupTicketTabsSuggestionCardProps) {
  if (view.kind === 'reading') {
    return <p className="m-0 text-[12.5px] text-(--text-secondary)">{view.line}</p>
  }
  if (view.kind === 'failed') {
    return <Alert onDismiss={onCancel}>{view.error}</Alert>
  }
  return (
    <section
      aria-label={view.heading}
      className="flex min-w-0 flex-col gap-2 rounded-lg border border-(--accent-primary)/40 bg-(--accent-primary)/6 p-3"
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        {ask ? (
          <span className="text-[13px] font-semibold text-(--text-primary)">{ask}</span>
        ) : null}
        <span className="text-[12.5px] font-medium text-(--text-primary)">{view.heading}</span>
        <span className="text-[12px] text-(--text-secondary)">{view.intro}</span>
      </div>
      <ol className="m-0 flex list-none flex-col divide-y divide-(--border-subtle) rounded-md border border-(--border-subtle) bg-(--surface-raised) p-0">
        {view.rows.map((row) => (
          <li key={row.id} className="flex min-w-0 flex-col px-2.5 py-1.5">
            <span className="text-[12.5px] font-medium text-(--text-primary)">{row.name}</span>
            <span className="truncate text-[11.5px] text-(--text-muted)">{row.summary}</span>
          </li>
        ))}
      </ol>
      {view.replaces ? (
        <span className="text-[12px] text-(--text-secondary)">{view.replaces}</span>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={onAccept}>
          {TEXT.useSuggested}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          {cancelLabel}
        </Button>
      </div>
    </section>
  )
}

export type GroupTicketTabsProposalProps = {
  groupId: string
  /** The group's ticket connection as saved: binding one, or another, proposes the board's tabs. */
  connectionId: string | undefined
}

/**
 * Under a group's ticket connection: once one is bound, or changed to
 * another, while the group has the default tabs, the tabs its board suggests,
 * to use or leave.
 */
export default function GroupTicketTabsProposal({
  groupId,
  connectionId,
}: GroupTicketTabsProposalProps) {
  const proposal = useGroupTicketTabsProposal(groupId, connectionId)
  if (!proposal.view) return null
  return (
    <GroupTicketTabsSuggestionCard
      view={proposal.view}
      ask={TEXT.proposalHeading}
      cancelLabel={TEXT.notNow}
      onAccept={proposal.accept}
      onCancel={proposal.dismiss}
    />
  )
}
