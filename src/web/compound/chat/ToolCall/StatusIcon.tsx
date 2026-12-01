import {
  IconCheckmarkCircle,
  IconError,
  IconHourglass,
  IconStopCircle,
  IconWarningTriangle,
  IconXCircle,
} from '../../../icons'
import { TOOL_AWAITING_DECISION_LABEL } from '../../../../headless'
import {
  BACKGROUND_TOOL_LABEL,
  BACKGROUND_TOOL_RESULT_TYPE,
} from '../../../../headless/utils/backgroundJobsConstants'
import {
  TOOL_ALREADY_HANDLED_LABEL,
  TOOL_STOPPED_LABEL,
} from '../../../../headless/utils/cliRunnerConstants'
import type { ToolResultType } from './types'

/**
 * The single lifecycle status chip shown at the right of a tool card's first
 * row — identical for CLI and API tools. Exactly one of: "Queued" (pending, not
 * yet executing), a spinner (running), "Stopped" (aborted, in the stop icon's
 * orange), or the elapsed time (terminal). Nothing for
 * require_confirmation/not_allowed (the left icon / Switch convey those). The
 * blue pill style is shared so the running and finished states read the same.
 */
/**
 * The duration/status pill, as one string so every surface that shows a run's
 * time is literally the same chip. Sign-off reuses it rather than re-typing the
 * classes, which is how the two copies would drift.
 */
export const DURATION_CHIP_CLASS =
  'inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 bg-blue-500/10 rounded-full px-1.5 py-0.5 shrink-0 tabular-nums'

export function StatusChip({
  resultType,
  timeLabel,
  awaitingDecision = false,
  slowLabel,
  alreadyHandled = false,
  label,
}: {
  resultType?: ToolResultType
  timeLabel?: string
  /** What the row's own state says in place of the chip it would show — a background job's end. */
  label?: string
  /** The call waits on the user's decision elsewhere: say so rather than spin. */
  awaitingDecision?: boolean
  /** A running call that has run a while: where it waits, and for how long. */
  slowLabel?: string
  /** Its ask closed itself: what it acted on was already settled elsewhere. */
  alreadyHandled?: boolean
}) {
  const chip = DURATION_CHIP_CLASS
  if (alreadyHandled) {
    return (
      <span className="inline-flex items-center text-[11px] font-medium text-(--text-secondary) bg-neutral-500/15 rounded-full px-2 py-0.5 shrink-0">
        {TOOL_ALREADY_HANDLED_LABEL}
      </span>
    )
  }
  if (label) return <span className={chip}>{label}</span>
  if (awaitingDecision && (resultType === 'running' || resultType === 'pending')) {
    return (
      <span className="inline-flex items-center text-[11px] font-medium text-teal-700 dark:text-teal-300 bg-teal-500/15 rounded-full px-2 py-0.5 shrink-0">
        {TOOL_AWAITING_DECISION_LABEL}
      </span>
    )
  }
  if (resultType === 'pending') return <span className={chip}>Queued</span>
  if (resultType === 'aborted') {
    return (
      <span className="inline-flex items-center text-[11px] font-medium text-orange-600 dark:text-orange-400 bg-orange-500/10 rounded-full px-1.5 py-0.5 shrink-0">
        {TOOL_STOPPED_LABEL}
      </span>
    )
  }
  if (resultType === BACKGROUND_TOOL_RESULT_TYPE) {
    return <span className={chip}>{BACKGROUND_TOOL_LABEL}</span>
  }
  if (resultType === 'running') {
    return (
      <span className={`${chip} px-2`} aria-label={slowLabel ?? 'Running'}>
        <span className="inline-block w-3 h-3 rounded-full border-2 border-current border-t-transparent animate-spin" />
        {slowLabel ? <span>{slowLabel}</span> : null}
      </span>
    )
  }
  if ((resultType === 'success' || resultType === 'errored') && timeLabel) {
    return <span className={chip}>{timeLabel}</span>
  }
  return null
}

export default function StatusIcon({
  resultType,
  fellShort = false,
  alreadyHandled = false,
}: {
  resultType?: ToolResultType
  /** It ran, but did not do what it was asked: warn instead of ticking. */
  fellShort?: boolean
  /** Its ask closed itself as already handled: a muted tick, nothing to decide. */
  alreadyHandled?: boolean
}) {
  const cls = 'w-4 h-4'
  if (alreadyHandled) return <IconCheckmarkCircle className={`${cls} text-neutral-500`} />
  if (fellShort) return <IconWarningTriangle className={`${cls} text-amber-500`} />
  switch (resultType) {
    case 'errored':
      return <IconError className={`${cls} text-red-500`} />
    case 'aborted':
      return <IconStopCircle className={`${cls} text-orange-500`} />
    case 'not_allowed':
      return <IconXCircle className={`${cls} text-neutral-500`} />
    case 'pending':
    case 'running':
    case BACKGROUND_TOOL_RESULT_TYPE:
      return <IconHourglass className={`${cls} text-blue-500`} />
    case 'require_confirmation':
      return <IconHourglass className={`${cls} text-teal-500`} />
    default:
      return <IconCheckmarkCircle className={`${cls} text-green-500`} />
  }
}

export function StatusPill({ resultType }: { resultType?: ToolResultType }) {
  if (!resultType) return null
  const base =
    'text-[10px] text-center uppercase tracking-wider font-semibold px-1.5 py-0.5 rounded-full'
  const colors = (() => {
    switch (resultType) {
      case 'success':
        return 'bg-green-500/20 text-green-600 dark:text-green-400'
      case 'errored':
        return 'bg-red-500/20 text-red-600 dark:text-red-400'
      case 'aborted':
        return 'bg-orange-500/20 text-orange-600 dark:text-orange-400'
      case 'not_allowed':
        return 'bg-neutral-500/20 text-neutral-600 dark:text-neutral-400'
      case 'require_confirmation':
        return 'bg-teal-500/20 text-teal-600 dark:text-teal-400'
      case 'pending':
      case 'running':
        return 'bg-blue-500/20 text-blue-600 dark:text-blue-400'
      default:
        return 'bg-neutral-500/20 text-neutral-600 dark:text-neutral-400'
    }
  })()
  const label = resultType === 'require_confirmation' ? 'needs confirmation' : resultType
  return <div className={`${base} ${colors}`}>{label.replace(/_/g, ' ')}</div>
}
