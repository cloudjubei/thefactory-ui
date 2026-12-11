import { useState } from 'react'

import { FULL_AUTO_COPY } from '../../../headless/utils/fullAutoCardConstants'
import type { FullAutoCardView, FullAutoCheckView } from '../../../headless/utils/fullAutoCardTypes'
import { IconCheck, IconRevert, IconRobot, IconWarningTriangle } from '../../icons'

export type FullAutoCardProps = {
  card: FullAutoCardView
  /** When it happened, as the host formats it. */
  at: string
  /** Undo the answer; without it no Undo shows. */
  onUndo?: (actionId: string) => void
  /** Open the run it is about. */
  onOpenRun?: (runId: string) => void
}

const CAPTION = 'text-[11px] font-semibold uppercase tracking-wide text-(--text-secondary)'

const PILL = {
  answered: {
    background: 'color-mix(in srgb, var(--color-teal-500) 12%, transparent)',
    color: 'var(--color-teal-600)',
    borderColor: 'color-mix(in srgb, var(--color-teal-500) 45%, transparent)',
  },
  escalated: {
    background: 'var(--status-on_hold-soft-bg)',
    color: 'var(--status-on_hold-soft-fg)',
    borderColor: 'var(--status-on_hold-soft-border)',
  },
} as const

function checkTitle(check: FullAutoCheckView): string {
  const how = check.fired ? FULL_AUTO_COPY.firedWord : FULL_AUTO_COPY.clear
  const judged = check.judged ? ` · ${FULL_AUTO_COPY.judged}` : ''
  return `${check.label}: ${how} (${check.rule})${judged}`
}

/** The six trigger checks as one compact row: each tag clear or fired, its rule on hover. */
export function FullAutoChecks({ checks }: { checks: readonly FullAutoCheckView[] }) {
  return (
    <div className="flex flex-col gap-1">
      <ul aria-label={FULL_AUTO_COPY.checks} className="m-0 flex list-none flex-wrap gap-1 p-0">
        {checks.map((check) => (
          <li
            key={check.trigger}
            title={checkTitle(check)}
            aria-label={checkTitle(check)}
            data-fired={check.fired}
            className={`inline-flex h-[20px] items-center gap-1 rounded-md border px-1.5 text-[11px] font-semibold ${check.judged ? 'border-dashed' : ''}`}
            style={
              check.fired
                ? {
                    background: 'var(--status-on_hold-soft-bg)',
                    color: 'var(--status-on_hold-soft-fg)',
                    borderColor: 'var(--status-on_hold-soft-border)',
                  }
                : {
                    background: 'var(--surface-raised)',
                    color: 'var(--text-secondary)',
                    borderColor: 'var(--border-subtle)',
                  }
            }
          >
            {check.fired ? (
              <IconWarningTriangle className="size-3" />
            ) : (
              <IconCheck className="size-3" />
            )}
            <span>{check.fired ? check.label : check.tag}</span>
          </li>
        ))}
      </ul>
      {checks
        .filter((c) => c.fired && c.evidence.length > 0)
        .map((c) => (
          <ul key={c.trigger} className="m-0 list-none p-0 text-[12px] text-(--text-secondary)">
            {c.evidence.map((line) => (
              <li key={line}>
                <code className="text-[11.5px]">{line}</code>
              </li>
            ))}
          </ul>
        ))}
    </div>
  )
}

/**
 * One thing full auto did on a stop: an answer it gave — what it chose, why,
 * what it read, its six checks and Undo — or a stop it handed to the person,
 * naming the trigger that fired. An undone answer says so and what that
 * means. Native peer: `native/compound/supervisor/FullAutoCard`.
 */
export default function FullAutoCard({ card, at, onUndo, onOpenRun }: FullAutoCardProps) {
  const [showRead, setShowRead] = useState(false)
  const escalated = card.kind === 'escalated'
  const runId = card.runId ?? card.rootRunId
  return (
    <article
      aria-label={`${escalated ? FULL_AUTO_COPY.escalated : FULL_AUTO_COPY.answered}: ${card.headline}`}
      className="flex flex-col gap-2 rounded-[10px] border border-(--border-subtle) bg-(--surface-raised) px-3 py-2.5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2 text-[11px] font-semibold leading-[18px]"
          style={escalated ? PILL.escalated : PILL.answered}
        >
          {escalated ? (
            <IconWarningTriangle className="size-3" />
          ) : (
            <IconRobot className="size-3" />
          )}
          {escalated ? FULL_AUTO_COPY.escalated : FULL_AUTO_COPY.answered}
        </span>
        <span className="min-w-0 flex-1 text-[12px] text-(--text-secondary)">{card.stop}</span>
        {runId && onOpenRun ? (
          <button
            type="button"
            onClick={() => onOpenRun(runId)}
            className="text-[12px] text-(--accent-primary) hover:underline"
          >
            {at}
          </button>
        ) : (
          <span className="text-[12px] text-(--text-muted)">{at}</span>
        )}
      </div>
      <b
        className={`text-[13.5px] font-semibold text-(--text-primary) ${card.undo === 'undone' ? 'line-through opacity-70' : ''}`}
      >
        {card.headline}
      </b>
      <p className="m-0 text-[12.5px] leading-normal text-(--text-primary)">{card.why}</p>
      <FullAutoChecks checks={card.checks} />
      {card.evidence.length > 0 ? (
        <div className="flex flex-col gap-1">
          <button
            type="button"
            aria-expanded={showRead}
            onClick={() => setShowRead((s) => !s)}
            className={`${CAPTION} self-start hover:text-(--text-primary)`}
          >
            {FULL_AUTO_COPY.read} ({card.evidence.length})
          </button>
          {showRead ? (
            <ul className="m-0 list-none p-0 text-[12px] text-(--text-secondary)">
              {card.evidence.map((line) => (
                <li key={line}>
                  <code className="text-[11.5px]">{line}</code>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      {card.filed.length > 0 ? (
        <div className="flex flex-col gap-0.5">
          <span className={CAPTION}>{FULL_AUTO_COPY.filed}</span>
          {card.filed.map((line) => (
            <span key={line} className="text-[12px] text-(--text-secondary)">
              {line}
            </span>
          ))}
        </div>
      ) : null}
      {card.undo === 'available' && onUndo ? (
        <button
          type="button"
          onClick={() => onUndo(card.id)}
          className="inline-flex h-7 w-fit items-center gap-1.5 rounded-md border border-(--border-default) bg-(--surface-base) px-2.5 text-[12.5px] text-(--text-primary) hover:bg-(--surface-hover)"
        >
          <IconRevert className="size-3.5" />
          {FULL_AUTO_COPY.undo}
        </button>
      ) : null}
      {card.undo === 'undone' ? (
        <div className="text-[12px] text-(--text-secondary)">
          <b className="font-semibold text-(--text-primary)">{FULL_AUTO_COPY.undone}</b> ·{' '}
          {card.undoneDetail ?? FULL_AUTO_COPY.undoneDetail}
        </div>
      ) : null}
    </article>
  )
}
