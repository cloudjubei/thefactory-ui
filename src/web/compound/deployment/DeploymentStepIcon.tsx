import type { DeploymentStepState } from '../../../headless'
import { IconCheckmarkCircle, IconPause, IconStopCircle, IconXCircle } from '../../icons'
import Spinner from '../../primitives/Spinner'

const RING = 'inline-block h-4 w-4 shrink-0 rounded-full border-[1.6px]'

/** A deployment step's state as one glyph: the run pipeline's colours. */
export default function DeploymentStepIcon({ state }: { state: DeploymentStepState }) {
  switch (state) {
    case 'done':
      return <IconCheckmarkCircle className="h-4 w-4 shrink-0 text-(--status-done-soft-fg)" />
    case 'running':
    case 'checks':
      return <Spinner size={16} />
    case 'failed':
      return <IconXCircle className="h-4 w-4 shrink-0 text-(--status-stuck-soft-fg)" />
    case 'needs':
      return <IconPause className="h-4 w-4 shrink-0 text-(--status-on_hold-soft-fg)" />
    case 'stopped':
      return <IconStopCircle className="h-4 w-4 shrink-0 text-(--text-muted)" />
    case 'skipped':
    case 'carried':
      return <span aria-hidden className={`${RING} border-dashed border-(--text-muted)`} />
    case 'queued':
      return <span aria-hidden className={`${RING} border-(--border-default)`} />
  }
}
