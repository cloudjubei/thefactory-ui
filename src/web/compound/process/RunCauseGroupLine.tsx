import { SUPERVISOR_CAUSE_COPY } from '../../../headless/utils/supervisorCauseAskConstants'
import type {
  RunCauseAnswerScope,
  RunCauseGroupView,
} from '../../../headless/utils/supervisorCauseAskTypes'
import SegmentedControl from '../../primitives/SegmentedControl'

export type RunCauseGroupLineProps = {
  view: RunCauseGroupView
  answerScope: RunCauseAnswerScope
  onAnswerScope: (scope: RunCauseAnswerScope) => void
}

/**
 * On a run's "Needs you" when other runs wait on the same cause: the known
 * fault it is filed as, how many runs wait with it, and who the answer goes
 * to — all of them, picked first, or this run alone. Native peer:
 * `native/compound/process/RunCauseGroupLine`.
 */
export default function RunCauseGroupLine({
  view,
  answerScope,
  onAnswerScope,
}: RunCauseGroupLineProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        {view.fault ? (
          <span
            title={view.fault.line}
            className="inline-flex items-center rounded-full border px-2 text-[11px] font-semibold leading-[18px]"
            style={{
              background: 'var(--status-empty-soft-bg)',
              color: 'var(--status-empty-soft-fg)',
              borderColor: 'var(--status-empty-soft-border)',
            }}
          >
            {SUPERVISOR_CAUSE_COPY.knownFault}
          </span>
        ) : null}
        <span className="text-[12.5px] text-(--text-secondary)">{view.waitingLine}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[12px] text-(--text-muted)">
          {SUPERVISOR_CAUSE_COPY.answerGoesTo}
        </span>
        <SegmentedControl
          size="sm"
          ariaLabel={SUPERVISOR_CAUSE_COPY.answerGoesTo}
          value={answerScope}
          onChange={(v) => onAnswerScope(v === 'one' ? 'one' : 'all')}
          options={[
            { value: 'all', label: SUPERVISOR_CAUSE_COPY.allRuns(view.count) },
            { value: 'one', label: SUPERVISOR_CAUSE_COPY.onlyThis },
          ]}
        />
      </div>
    </div>
  )
}
