import type { WorkScope } from 'thefactory-tools/types'

import { SUPERVISOR_DRAWER_COPY } from '../../../headless/utils/supervisorDrawerConstants'
import { SUPERVISOR_PANEL_COPY } from '../../../headless/utils/supervisorPanelConstants'
import type {
  SupervisorAnswerView,
  SupervisorAskView,
} from '../../../headless/utils/supervisorPanelTypes'
import { IconChevronRight } from '../../icons'
import SupervisorFindingLine from './SupervisorFindingLine'

export type SupervisorAskCardProps = {
  ask: SupervisorAskView
  /** Open the stopped run's page. */
  onOpenRun?: (runId: string, scope: WorkScope) => void
  /** Answer with one of its ready answers; without it the answers only show. */
  onAnswer?: (ask: SupervisorAskView, answer: SupervisorAnswerView) => void
}

/**
 * A stop the supervisor hands to the person: the run, where it stopped, the
 * question, what its agent found — flagged when the work is already built,
 * the full text a press away — its answers ready, then Open run.
 */
export default function SupervisorAskCard({ ask, onOpenRun, onAnswer }: SupervisorAskCardProps) {
  return (
    <div
      className="flex flex-col gap-2 rounded-xl border bg-(--surface-raised) px-3.5 py-3"
      style={{ borderColor: 'var(--status-on_hold-soft-border)' }}
    >
      <div className="flex flex-col">
        <span className="text-[14px] font-semibold text-(--text-primary)">{ask.title}</span>
        <span className="text-[12px] text-(--text-secondary)">
          {ask.scopeLabel} · {ask.where}
        </span>
      </div>
      <div className="text-[13px] text-(--text-primary)">{ask.question}</div>
      {ask.finding ? <SupervisorFindingLine finding={ask.finding} /> : null}
      <div className="flex flex-col gap-1.5">
        {ask.answers.map((answer) => {
          const body = (
            <>
              <span className="font-medium">{answer.label}</span>
              {answer.recommended ? (
                <span
                  className="rounded-full border px-1.5 text-[10.5px] font-semibold"
                  style={{
                    background: 'var(--status-done-soft-bg)',
                    color: 'var(--status-done-soft-fg)',
                    borderColor: 'var(--status-done-soft-border)',
                  }}
                >
                  {SUPERVISOR_PANEL_COPY.recommended}
                </span>
              ) : null}
              {answer.note ? (
                <span className="text-(--text-secondary)">— {answer.note}</span>
              ) : null}
            </>
          )
          const key = `${answer.choice}:${answer.label}`
          return onAnswer ? (
            <button
              key={key}
              type="button"
              onClick={() => onAnswer(ask, answer)}
              className="flex flex-wrap items-center gap-2 rounded-lg border border-(--border-subtle) px-2.5 py-1.5 text-left text-[13px] text-(--text-primary) hover:bg-(--surface-hover)"
            >
              {body}
            </button>
          ) : (
            <div
              key={key}
              className="flex flex-wrap items-center gap-2 text-[13px] text-(--text-primary)"
            >
              {body}
            </div>
          )
        })}
      </div>
      {ask.toolAsks > 0 ? (
        <div className="text-[12px] text-(--text-secondary)">
          {SUPERVISOR_PANEL_COPY.toolAsks(ask.toolAsks)}
        </div>
      ) : null}
      {onOpenRun ? (
        <button
          type="button"
          onClick={() => onOpenRun(ask.runId, ask.scope)}
          className="inline-flex items-center gap-0.5 self-start text-[13px] text-(--accent-primary) hover:underline"
        >
          {SUPERVISOR_DRAWER_COPY.openRun}
          <IconChevronRight className="size-3.5" />
        </button>
      ) : null}
    </div>
  )
}
