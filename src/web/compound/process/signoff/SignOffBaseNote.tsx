import { SIGN_OFF_BASE_STANDING_COPY, type SignOffBaseStandingRow } from '../../../../headless'
import { Button } from '../../../primitives/Button'
import ToneBadge from '../../chips/ToneBadge'

export interface SignOffBaseNoteProps {
  view: SignOffBaseStandingRow
  /** Bring the base in; no button without it. */
  onBringIn?: () => void
}

/** Where a repo's branch stands against its base on a sign-off: the badge, the conflicting files, the approve warning and "Bring in <base>". */
export default function SignOffBaseNote({ view, onBringIn }: SignOffBaseNoteProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1 text-[12px] text-(--text-secondary)">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <ToneBadge tone={view.badge.tone}>{view.badge.label}</ToneBadge>
        <span className="wrap-break-word">{view.text}</span>
      </div>
      {view.files.length > 0 ? (
        <span className="wrap-anywhere font-mono text-[11.5px] text-(--text-muted)">
          {SIGN_OFF_BASE_STANDING_COPY.files}: {view.files.join(', ')}
        </span>
      ) : null}
      {view.approveWarning ? (
        <span className="wrap-break-word" style={{ color: 'var(--status-review-soft-fg)' }}>
          {view.approveWarning}
        </span>
      ) : null}
      {view.bringIn && onBringIn ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="primary"
            loading={view.bringIn.busy}
            disabled={view.bringIn.busy}
            onClick={onBringIn}
          >
            {view.bringIn.label}
          </Button>
          <span className="text-(--text-muted)">{view.bringIn.detail}</span>
        </div>
      ) : null}
    </div>
  )
}
