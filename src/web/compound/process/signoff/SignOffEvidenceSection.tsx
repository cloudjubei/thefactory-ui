import type { SignOffEvidenceRowView, SignOffEvidenceSectionView } from '../../../../headless'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import ToneBadge from '../../chips/ToneBadge'

export interface SignOffEvidenceSectionProps {
  view: SignOffEvidenceSectionView
  /** Copy the files into the folder and show it in Finder. */
  onReveal?: () => void
  revealing?: boolean
  /** Why showing the folder failed. */
  error?: string | null
  /** Open a filed item in place. */
  onOpen?: (evidenceId: string) => void
  /** Ask the run to capture a missing item again, with what to tell it. */
  onCapture?: (note: string) => void
}

function Row({
  row,
  onOpen,
  onCapture,
}: {
  row: SignOffEvidenceRowView
  onOpen: SignOffEvidenceSectionProps['onOpen']
  onCapture: SignOffEvidenceSectionProps['onCapture']
}) {
  const { action } = row
  const act =
    action.kind === 'open'
      ? onOpen && (() => onOpen(action.evidenceId))
      : onCapture && (() => onCapture(action.note))
  return (
    <li className="flex min-w-0 items-center gap-3 border-b border-(--border-subtle) px-3.5 py-2.5 last:border-b-0">
      <span
        aria-hidden
        className={`flex h-10 w-16 shrink-0 items-center justify-center rounded-md text-[10px] text-(--text-secondary) ${
          action.kind === 'open'
            ? 'bg-(--surface-sunken)'
            : 'border border-dashed border-(--border-default) bg-(--surface-base)'
        }`}
      >
        {row.thumb}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[13px] font-medium text-(--text-primary)">{row.title}</span>
        <span className="truncate text-[12px] text-(--text-secondary)">{row.detail}</span>
      </div>
      <ToneBadge tone={row.state.tone}>{row.state.label}</ToneBadge>
      <Button type="button" variant="secondary" size="sm" disabled={!act} onClick={act}>
        {action.label}
      </Button>
    </li>
  )
}

/**
 * The Evidence section of a sign-off: how many promised items were filed,
 * Show in Finder for their folder, one row per item — Filed with Open, Missing
 * with Capture again — and a line naming what is missing and what that does to
 * Approve. Native peer: `native/compound/process/signoff/SignOffEvidenceSection`.
 */
export default function SignOffEvidenceSection({
  view,
  onReveal,
  revealing = false,
  error,
  onOpen,
  onCapture,
}: SignOffEvidenceSectionProps) {
  return (
    <section
      aria-label={view.heading}
      className="flex min-w-0 flex-col gap-2.5 border-t border-(--border-subtle) pt-3.5"
    >
      <div className="flex min-w-0 items-center gap-2">
        <h3 className="m-0 text-[13px] font-semibold text-(--text-primary)">{view.heading}</h3>
        <span className="text-[12px] text-(--text-secondary)">{view.count}</span>
        <span className="flex-1" />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!onReveal || revealing}
          onClick={onReveal}
        >
          {view.revealLabel}
        </Button>
      </div>
      {view.rows.length > 0 ? (
        <ul className="m-0 flex list-none flex-col overflow-hidden rounded-lg border border-(--border-subtle) p-0">
          {view.rows.map((row) => (
            <Row key={row.key} row={row} onOpen={onOpen} onCapture={onCapture} />
          ))}
        </ul>
      ) : null}
      {view.warning ? (
        <div
          role="note"
          className="rounded-lg border border-(--status-review-soft-border) bg-(--status-review-soft-bg) px-3 py-2 text-[12.5px] text-(--status-review-soft-fg)"
        >
          {view.warning}
        </div>
      ) : null}
      {error ? <Alert variant="error">{error}</Alert> : null}
    </section>
  )
}
