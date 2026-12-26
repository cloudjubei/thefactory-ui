import type { WorkScope } from 'thefactory-tools/types'

import { useDeferredAnswer } from '../../../headless/hooks/useDeferredAnswer'
import { SUPERVISOR_CAUSE_COPY } from '../../../headless/utils/supervisorCauseAskConstants'
import { supervisorAnswerOpensRun } from '../../../headless/utils/supervisorCauseAsk'
import { SUPERVISOR_DRAWER_COPY } from '../../../headless/utils/supervisorDrawerConstants'
import { SUPERVISOR_PANEL_COPY } from '../../../headless/utils/supervisorPanelConstants'
import type {
  SupervisorAnswerView,
  SupervisorAskView,
} from '../../../headless/utils/supervisorPanelTypes'
import { FULL_AUTO_COPY } from '../../../headless/utils/fullAutoCardConstants'
import { PARK_ANSWERS_COPY } from '../../../headless/utils/processParkAnswersConstants'
import { IconChevronRight, IconWarningTriangle } from '../../icons'
import { PickLine, PickTag } from '../process/PickUpFront'
import StopFindingCard from './StopFindingCard'

export type SupervisorAskCardProps = {
  ask: SupervisorAskView
  /** Open the stopped run's page. */
  onOpenRun?: (runId: string, scope: WorkScope) => void
  /** Answer with one of its ready answers; without it the answers only show. */
  onAnswer?: (ask: SupervisorAskView, answer: SupervisorAnswerView) => void
  /** An answer shows at once and goes once its Undo closed, as the card of its cause does; else it goes at once. */
  undo?: boolean
}

/**
 * A stop the supervisor hands to the person: the run, where it stopped, the
 * question, what its agent found — flagged when the work is already built,
 * the full text a press away — its answers ready, the recommended one tagged
 * “Manager’s pick” when the run's manager picked it, else “Suggested” (a pick
 * in the manager's own words is one line above them) — then Open run. One full
 * auto handed over names the trigger that fired beside the title.
 */
export default function SupervisorAskCard({
  ask,
  onOpenRun,
  onAnswer,
  undo = false,
}: SupervisorAskCardProps) {
  const answered = useDeferredAnswer<SupervisorAnswerView>((picked) => onAnswer?.(ask, picked))
  const give = (picked: SupervisorAnswerView) =>
    undo && !supervisorAnswerOpensRun(picked) ? answered.give(picked) : onAnswer?.(ask, picked)
  return (
    <div
      className="flex flex-col gap-2 rounded-xl border bg-(--surface-raised) px-3.5 py-3"
      style={{ borderColor: 'var(--status-on_hold-soft-border)' }}
    >
      <div className="flex flex-col">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-[14px] font-semibold text-(--text-primary)">{ask.title}</span>
          {ask.trigger ? (
            <span
              title={FULL_AUTO_COPY.triggerTitle}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2 text-[11px] font-semibold leading-[18px]"
              style={{
                background: 'var(--status-on_hold-soft-bg)',
                color: 'var(--status-on_hold-soft-fg)',
                borderColor: 'var(--status-on_hold-soft-border)',
              }}
            >
              <IconWarningTriangle className="size-3" />
              {ask.trigger}
            </span>
          ) : null}
        </span>
        <span className="text-[12px] text-(--text-secondary)">
          {ask.scopeLabel} · {ask.where}
        </span>
      </div>
      <div className="text-[13px] text-(--text-primary)">{ask.question}</div>
      {ask.finding ? <StopFindingCard finding={ask.finding} withAnswers={false} /> : null}
      {ask.managerPick ? (
        <PickLine label={PARK_ANSWERS_COPY.pickLine} text={ask.managerPick} />
      ) : null}
      {answered.given ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-base) px-2.5 py-1.5 text-[13px] text-(--text-primary)">
          <span>{SUPERVISOR_CAUSE_COPY.answeredOne(answered.given.label)}</span>
          {answered.undoable ? (
            <button
              type="button"
              className="border-0 bg-transparent p-0 text-[12.5px] text-(--accent-primary) hover:underline"
              onClick={answered.undo}
            >
              {SUPERVISOR_CAUSE_COPY.undo}
            </button>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {ask.answers.map((answer) => {
            const body = (
              <>
                <span className="font-medium">{answer.label}</span>
                {answer.recommended && answer.pickBy === 'manager' ? (
                  <PickTag>{PARK_ANSWERS_COPY.pick}</PickTag>
                ) : answer.recommended ? (
                  <PickTag suggested>{PARK_ANSWERS_COPY.suggested}</PickTag>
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
                onClick={() => give(answer)}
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
      )}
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
