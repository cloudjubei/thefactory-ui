import { useEffect, useState } from 'react'
import type { WorkScope } from 'thefactory-tools/types'

import { useDeferredAnswer } from '../../../headless/hooks/useDeferredAnswer'
import { supervisorCauseInvestigationLine } from '../../../headless/utils/supervisorCauseAsk'
import { causeAnsweredLine, causeMissedLine } from '../../../headless/utils/causeAnswer'
import type { CauseAnswered } from '../../../headless/utils/causeAnswerTypes'
import { SUPERVISOR_CAUSE_COPY } from '../../../headless/utils/supervisorCauseAskConstants'
import type {
  SupervisorCauseAnswerView,
  SupervisorCauseAskView,
} from '../../../headless/utils/supervisorCauseAskTypes'
import type {
  SupervisorAnswerView,
  SupervisorAskView,
} from '../../../headless/utils/supervisorPanelTypes'
import { PARK_ANSWERS_COPY } from '../../../headless/utils/processParkAnswersConstants'
import { IconChevron, IconChevronRight } from '../../icons'
import { PickTag } from '../process/PickUpFront'
import StopFindingCard from './StopFindingCard'
import SupervisorAskCard from './SupervisorAskCard'

export type SupervisorCauseCardProps = {
  cause: SupervisorCauseAskView
  /** Open a run's page. */
  onOpenRun?: (runId: string, scope: WorkScope) => void
  /** Answer one run alone, once the card is split. */
  onAnswer?: (ask: SupervisorAskView, answer: SupervisorAnswerView) => void
  /** Give one answer to every run on the cause. */
  onAnswerAll?: (cause: SupervisorCauseAskView, answer: SupervisorAnswerView) => void
  /** The answer its runs were sent, and the ones that did not take it. */
  answered?: CauseAnswered
  /** The runs start unfolded. */
  defaultRunsOpen?: boolean
  /** The card starts split into one ask per run. */
  defaultSplit?: boolean
  /** The time the look is read at; the clock, ticking, when absent. */
  now?: number
}

const LINK = 'border-0 bg-transparent p-0 text-[12.5px] hover:underline'
const TICK_MS = 15_000

function useNow(fixed: number | undefined): number {
  const [now, setNow] = useState(() => fixed ?? Date.now())
  useEffect(() => {
    if (fixed !== undefined) return undefined
    const id = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(id)
  }, [fixed])
  return fixed ?? now
}

/**
 * Several runs stopped on one cause, asked once: how many, the scope and the
 * cause; the known fault it is filed as, in a neutral pill; the manager's look
 * into it, live — how long and what it spent of its limit, then what it found;
 * the question with the finding and its evidence; the manager's pick and the
 * other answers, each for all the runs, applied at once with Undo; the runs
 * folded under "Runs waiting", each with where it stopped and Open run; and
 * Also: answering each run alone, or stopping all of them after a confirm.
 * An answer goes to the runs it was given to, not to one that stops on the
 * cause before it is sent.
 * Native peer: `native/compound/supervisor/SupervisorCauseCard`.
 */
export default function SupervisorCauseCard({
  cause: live,
  onOpenRun,
  onAnswer,
  onAnswerAll,
  answered,
  defaultRunsOpen = false,
  defaultSplit = false,
  now: fixedNow,
}: SupervisorCauseCardProps) {
  const now = useNow(fixedNow)
  const [runsOpen, setRunsOpen] = useState(defaultRunsOpen)
  const [split, setSplit] = useState(defaultSplit)
  const [stopping, setStopping] = useState<SupervisorCauseAskView | undefined>()
  const answer = useDeferredAnswer<{
    cause: SupervisorCauseAskView
    picked: SupervisorCauseAnswerView
  }>(({ cause: asked, picked }) => {
    if (!picked.waits) onAnswerAll?.(asked, picked.one)
  })
  const picked = answer.given?.picked
  const cause = !answered && answer.given && !picked?.waits ? answer.given.cause : live
  const stopAll = cause.answers.find((a) => a.one.choice === 'abandon')
  const shown = cause.answers.filter((a) => a.one.choice !== 'abandon')

  const said =
    answered ?? (picked ? { label: picked.one.label, taken: cause.count, missed: [] } : undefined)

  if (split || (cause.runs.length === 1 && !said)) {
    return (
      <div className="flex flex-col gap-2">
        {cause.runs.map((run) => (
          <SupervisorAskCard
            key={run.ask.key}
            ask={run.ask}
            undo
            {...(onAnswer ? { onAnswer } : {})}
            {...(onOpenRun ? { onOpenRun } : {})}
          />
        ))}
      </div>
    )
  }

  return (
    <div
      data-cause={cause.key}
      className="flex flex-col gap-2 rounded-xl border bg-(--surface-raised) px-3.5 py-3"
      style={{ borderColor: 'var(--status-on_hold-soft-border)' }}
    >
      <div className="flex flex-col">
        <span className="text-[14px] font-semibold text-(--text-primary)">{cause.title}</span>
        <span className="text-[12px] text-(--text-secondary)">{cause.sub}</span>
      </div>
      {cause.fault ? (
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center rounded-full border px-2 text-[11px] font-semibold leading-[18px]"
            style={{
              background: 'var(--status-empty-soft-bg)',
              color: 'var(--status-empty-soft-fg)',
              borderColor: 'var(--status-empty-soft-border)',
            }}
          >
            {SUPERVISOR_CAUSE_COPY.knownFault}
          </span>
          <span className="text-[12px] text-(--text-muted)">{cause.fault.line}</span>
        </div>
      ) : null}
      {cause.investigation ? (
        <div className="flex items-center gap-2 text-[12.5px] text-(--text-secondary)">
          <span
            aria-hidden
            className="size-2 shrink-0 rounded-full"
            style={{
              background:
                cause.investigation.state === 'looking'
                  ? 'var(--status-running-soft-border)'
                  : 'var(--status-done-soft-border)',
            }}
          />
          <span data-investigation={cause.investigation.state}>
            {supervisorCauseInvestigationLine(cause.investigation, now)}
          </span>
        </div>
      ) : null}
      {cause.finding?.line !== cause.question ? (
        <div className="text-[13px] text-(--text-primary)">{cause.question}</div>
      ) : null}
      {cause.finding ? <StopFindingCard finding={cause.finding} withAnswers={false} /> : null}
      {said ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-base) px-2.5 py-1.5 text-[13px] text-(--text-primary)">
          <span>
            {picked?.waits && !answered
              ? SUPERVISOR_CAUSE_COPY.waiting(cause.count)
              : causeAnsweredLine(cause.count, said)}
          </span>
          {answer.undoable && !answered ? (
            <button
              type="button"
              className={`${LINK} text-(--accent-primary)`}
              onClick={answer.undo}
            >
              {SUPERVISOR_CAUSE_COPY.undo}
            </button>
          ) : null}
          {said.missed.map((run) => (
            <span key={run.runId} className="basis-full text-[12.5px] text-(--text-secondary)">
              {causeMissedLine(run)}{' '}
              {onOpenRun ? (
                <button
                  type="button"
                  onClick={() => onOpenRun(run.runId, run.scope)}
                  className="inline-flex items-center gap-0.5 text-(--accent-primary) hover:underline"
                >
                  {SUPERVISOR_CAUSE_COPY.openRun}
                  <IconChevronRight className="size-3.5" />
                </button>
              ) : null}
            </span>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {shown.map((a) => (
            <button
              key={`${a.one.choice}:${a.one.label}`}
              type="button"
              onClick={() => answer.give({ cause, picked: a })}
              className="flex flex-wrap items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[13px] text-(--text-primary) hover:bg-(--surface-hover)"
              style={{
                borderColor: a.one.recommended
                  ? 'var(--accent-soft-border)'
                  : 'var(--border-subtle)',
              }}
            >
              <span className="font-medium">{a.label}</span>
              {a.one.recommended && a.one.pickBy === 'manager' ? (
                <PickTag>{PARK_ANSWERS_COPY.pick}</PickTag>
              ) : a.one.recommended ? (
                <PickTag suggested>{PARK_ANSWERS_COPY.suggested}</PickTag>
              ) : null}
              {a.one.note ? <span className="text-(--text-secondary)">— {a.one.note}</span> : null}
            </button>
          ))}
        </div>
      )}
      <section className="flex flex-col gap-1">
        <button
          type="button"
          aria-expanded={runsOpen}
          onClick={() => setRunsOpen((v) => !v)}
          className="flex items-center gap-1.5 self-start border-0 bg-transparent px-0 py-0.5 text-left"
        >
          <IconChevron
            className="size-3 shrink-0 text-(--text-muted)"
            style={{ transform: runsOpen ? 'rotate(90deg)' : 'none' }}
          />
          <span className="text-[10px] font-semibold tracking-wider text-(--text-muted) uppercase">
            {SUPERVISOR_CAUSE_COPY.runsWaiting}
          </span>
          <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-(--border-default) bg-(--surface-raised) px-1.5 text-[11px] font-semibold text-(--text-secondary)">
            {cause.count}
          </span>
        </button>
        {runsOpen ? (
          <ul className="m-0 flex list-none flex-col overflow-hidden rounded-lg border border-(--border-subtle) p-0">
            {cause.runs.map((run) => (
              <li
                key={run.runId}
                className="flex flex-wrap items-center gap-2 border-b border-(--border-subtle) px-2.5 py-1.5 text-[13px] last:border-b-0"
              >
                <span className="min-w-0 flex-1 truncate text-(--text-primary)">{run.title}</span>
                <span
                  className="inline-flex items-center rounded-full border px-2 text-[11px] font-semibold leading-[18px]"
                  style={{
                    background: 'var(--status-on_hold-soft-bg)',
                    color: 'var(--status-on_hold-soft-fg)',
                    borderColor: 'var(--status-on_hold-soft-border)',
                  }}
                >
                  {run.where}
                </span>
                {onOpenRun ? (
                  <button
                    type="button"
                    onClick={() => onOpenRun(run.runId, run.scope)}
                    className="inline-flex items-center gap-0.5 text-[12.5px] text-(--accent-primary) hover:underline"
                  >
                    {SUPERVISOR_CAUSE_COPY.openRun}
                    <IconChevronRight className="size-3.5" />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
      {stopping && stopAll ? (
        <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-(--text-primary)">
          <span>{SUPERVISOR_CAUSE_COPY.stopAllConfirm(stopping.count)}</span>
          <button
            type="button"
            className={`${LINK} font-semibold text-(--status-stuck-soft-fg)`}
            onClick={() => {
              setStopping(undefined)
              answer.give({ cause: stopping, picked: stopAll })
            }}
          >
            {SUPERVISOR_CAUSE_COPY.stopAllYes}
          </button>
          <button
            type="button"
            className={`${LINK} text-(--text-secondary)`}
            onClick={() => setStopping(undefined)}
          >
            {SUPERVISOR_CAUSE_COPY.cancel}
          </button>
        </div>
      ) : said ? null : (
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px]">
          <span className="text-(--text-muted)">{SUPERVISOR_CAUSE_COPY.also}</span>
          <button
            type="button"
            className={`${LINK} text-(--accent-primary)`}
            onClick={() => setSplit(true)}
          >
            {SUPERVISOR_CAUSE_COPY.alone}
          </button>
          {stopAll ? (
            <button
              type="button"
              className={`${LINK} text-(--status-stuck-soft-fg)`}
              onClick={() => setStopping(cause)}
            >
              {SUPERVISOR_CAUSE_COPY.stopAll(cause.count)}
            </button>
          ) : null}
        </div>
      )}
    </div>
  )
}
