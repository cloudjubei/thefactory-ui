import type { TicketUpdateInReviewView } from '../../../headless'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'

export type TicketInReviewLineProps = {
  view: TicketUpdateInReviewView
  /** Try the refused move again. Without it, no "Try again" is offered. */
  onRetry?: () => unknown
}

/**
 * Under a posted ticket update: where its ticket moved for review, or why it
 * did not with "Try again". Native peer: `native/compound/process/TicketInReviewLine`.
 */
export default function TicketInReviewLine({ view, onRetry }: TicketInReviewLineProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex min-w-0 flex-wrap items-center gap-2 text-[12.5px]">
        <span
          className={`min-w-0 wrap-break-word ${
            view.failed ? 'text-(--status-on_hold-soft-fg)' : 'text-(--text-secondary)'
          }`}
        >
          {view.line}
        </span>
        {onRetry && (view.canRetry || view.retrying) ? (
          <Button
            size="sm"
            variant="secondary"
            disabled={!view.canRetry}
            loading={view.retrying}
            onClick={() => void onRetry()}
          >
            {view.button}
          </Button>
        ) : null}
      </div>
      {view.error ? <Alert variant="error">{view.error}</Alert> : null}
    </div>
  )
}
