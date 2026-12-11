import { SIGN_OFF_BASE_STANDING_COPY, type SignOffBaseStandingRow } from '../../../../headless'
import { Button } from '../../../primitives/Button'
import ToneBadge from '../../chips/ToneBadge'

export interface SignOffBaseNoteProps {
  view: SignOffBaseStandingRow
  /** Bring the base in; no button without it. */
  onBringIn?: () => void
  /** Bring in the commits pushed to its pull request since publish; no button without it. */
  onBringInPushed?: () => void
}

/**
 * Where a repo's branch stands against its base on a sign-off: the badge, the
 * conflicting files, the approve warning and "Bring in <base>", then the
 * commits pushed to its pull request since publish with "Bring them in".
 * Native peer: `native/compound/process/signoff/SignOffBaseNote`.
 */
export default function SignOffBaseNote({
  view,
  onBringIn,
  onBringInPushed,
}: SignOffBaseNoteProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1 text-[12px] text-(--text-secondary)">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <ToneBadge tone={view.badge.tone}>{view.badge.label}</ToneBadge>
        <span className="wrap-break-word">{view.text}</span>
      </div>
      {view.proof ? (
        <span className="wrap-break-word text-(--text-muted)">{view.proof.text}</span>
      ) : null}
      {view.proof?.stale ? (
        <span className="wrap-break-word" style={{ color: 'var(--status-review-soft-fg)' }}>
          {view.proof.stale}
        </span>
      ) : null}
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
      {view.pushed ? (
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <ToneBadge tone="review">{view.pushed.text}</ToneBadge>
          {onBringInPushed ? (
            <Button
              size="sm"
              variant="primary"
              loading={view.pushed.bringIn.busy}
              disabled={view.pushed.bringIn.busy}
              onClick={onBringInPushed}
            >
              {view.pushed.bringIn.label}
            </Button>
          ) : null}
          <span className="text-(--text-muted)">{view.pushed.bringIn.detail}</span>
        </div>
      ) : null}
    </div>
  )
}
