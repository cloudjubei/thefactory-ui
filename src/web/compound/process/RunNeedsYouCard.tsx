import { useState, type ReactNode } from 'react'

import {
  PARK_ANSWERS_COPY,
  PROCESS_MANAGER_FOUND_LABEL,
  PROCESS_MANAGER_TRIED_LABEL,
  useRunManagerAskOnce,
  type ProcessManagerAskOnceLine,
  type ProcessManagerEscalationView,
  type StopFindingView,
} from '../../../headless'
import { Button } from '../../primitives/Button'
import { IconChat } from '../../icons'
import StopFindingCard from '../supervisor/StopFindingCard'

/** Where the "Needs you" card sits, for the steps that point up to it. */
export const RUN_NEEDS_YOU_CARD_ID = 'run-needs-you'

export type RunNeedsYouCardProps = {
  /** The step it stopped at, as chips — a feature's reference, then the step. */
  where: ReactNode
  /** What the card is headed — "Needs you" unless the run waits on someone else. */
  label?: string
  /** On hold for a stop, in review for a decision at a gate. */
  tone: 'on_hold' | 'review'
  /** Open the run's chat to ask the manager about it. */
  onAskManager?: () => void
  /** What was found on the stop first, its full text behind Why; the answers stay with the card's own, below. */
  finding?: StopFindingView
  children: ReactNode
  className?: string
}

/**
 * The one thing that needs the person, at the top of the run: where it
 * stopped, what was found on it, what happened, the manager's word on it and
 * the answers to choose from. Everything else on the page sits below it.
 */
export default function RunNeedsYouCard({
  where,
  label = PARK_ANSWERS_COPY.needsYou,
  tone,
  onAskManager,
  finding,
  children,
  className = 'mx-3 mt-3',
}: RunNeedsYouCardProps) {
  return (
    <section
      id={RUN_NEEDS_YOU_CARD_ID}
      aria-label={label}
      className={`flex scroll-mt-3 flex-col gap-2.5 rounded-xl px-4 py-3.5 sm:px-5 ${className}`}
      style={{
        background: `color-mix(in srgb, var(--status-${tone}-soft-bg) 55%, var(--surface-raised))`,
        border: `1px solid var(--status-${tone}-soft-border)`,
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        {where}
        <span className="text-[12px] font-semibold text-(--text-secondary)">{label}</span>
        {onAskManager ? (
          <Button size="sm" variant="ghost" className="ml-auto gap-1.5" onClick={onAskManager}>
            <IconChat className="size-3.5" />
            {PARK_ANSWERS_COPY.askManager}
          </Button>
        ) : null}
      </div>
      {finding ? <StopFindingCard finding={finding} withAnswers={false} /> : null}
      {children}
    </section>
  )
}

/** Asking the manager once, on its line: the link, then that it is asking, then that it answered. */
function AskOnce({ line }: { line: ProcessManagerAskOnceLine }) {
  if (line.state === 'asking') {
    return (
      <span className="text-[12.5px] italic text-(--text-muted)">
        {PARK_ANSWERS_COPY.askingOnce}
      </span>
    )
  }
  if (line.state === 'answered') {
    return (
      <span className="text-[12.5px] text-(--text-secondary)">
        {PARK_ANSWERS_COPY.answeredOnce}
      </span>
    )
  }
  if (line.state !== 'offered' || !line.ask) return null
  return (
    <button
      type="button"
      onClick={line.ask}
      className="text-[12.5px] font-medium text-(--accent-primary) hover:underline"
    >
      {PARK_ANSWERS_COPY.askOnce}
    </button>
  )
}

/**
 * The manager's word on a stop in one line — what it recommends, or which limit
 * it used up when it handed the stop over for its budget — with "Why"
 * opening what it found and what it tried. At a spent limit it leads with
 * whether more tries would help, and the evidence. On a stop it handed over
 * for its budget, "Ask it once" runs one turn of it on the stop, its limits
 * unchanged: the line says it is asking from the click, then that it answered.
 */
export function ManagerLine({ view }: { view: ProcessManagerEscalationView }) {
  const [open, setOpen] = useState(false)
  const askOnce = useRunManagerAskOnce(view.runId, view.parkedAt, view.askOnce)
  const moreTries = view.moreTries
  const triesTone = moreTries?.verdict === 'helps' ? 'done' : 'stuck'
  return (
    <div className="flex flex-col gap-1.5 border-t border-(--border-subtle) pt-2.5">
      {moreTries ? (
        <div
          className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 rounded-lg px-3 py-2 text-[13px] leading-snug"
          style={{
            background: `var(--status-${triesTone}-soft-bg)`,
            border: `1px solid var(--status-${triesTone}-soft-border)`,
          }}
        >
          <span className="font-semibold" style={{ color: `var(--status-${triesTone}-soft-fg)` }}>
            {PARK_ANSWERS_COPY.moreTries[moreTries.verdict]}
          </span>
          <span className="min-w-0 flex-[1_1_260px] text-(--text-primary)">{moreTries.why}</span>
        </div>
      ) : null}
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[13px] leading-snug">
        <span className="text-[10.5px] font-semibold uppercase tracking-wider text-(--text-muted)">
          {PARK_ANSWERS_COPY.manager}
        </span>
        <span className="min-w-0 flex-[1_1_320px] text-(--text-primary)">{view.line}</span>
        <AskOnce line={askOnce} />
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="text-[12.5px] font-medium text-(--accent-primary) hover:underline"
        >
          {open ? PARK_ANSWERS_COPY.hideWhy : PARK_ANSWERS_COPY.why}
        </button>
        <span className="text-[12px] text-(--text-muted)">{view.handedOn}</span>
      </div>
      {askOnce.error ? (
        <span role="alert" className="text-[12px] text-(--status-stuck-soft-fg)">
          {askOnce.error}
        </span>
      ) : null}
      {open ? (
        <div className="flex max-w-[90ch] flex-col gap-1.5 rounded-lg border border-(--border-subtle) bg-(--surface-base) px-3 py-2.5 text-[12.5px] leading-relaxed text-(--text-secondary)">
          <span>
            <strong className="text-(--text-primary)">{PROCESS_MANAGER_FOUND_LABEL}: </strong>
            {view.found}
          </span>
          {view.tried.length > 0 ? (
            <div className="flex flex-col gap-0.5">
              <strong className="text-(--text-primary)">{PROCESS_MANAGER_TRIED_LABEL}</strong>
              {view.tried.map((t) => (
                <span key={t}>• {t}</span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
