import { useState } from 'react'

import { STOP_FINDING_COPY, STOP_FINDING_TONE } from '../../../headless/utils/stopFindingConstants'
import type { StopFindingView } from '../../../headless/utils/stopFindingTypes'

export type StopFindingCardProps = {
  finding: StopFindingView
  /** Show the ready answer and the others; off where the answers sit right below. */
  withAnswers?: boolean
}

/**
 * What was found on a stop: led by what it is — Did, Asks or Already built —
 * its line, the ready answer and the others for an ask, the evidence it points
 * at, and Why opening the rest. The same on the supervisor's ask, a run's
 * "Needs you" and an ask in the chat; where the answers sit right below it,
 * as on a run's "Needs you", it leaves them out (`withAnswers` false). Native peer:
 * `native/compound/supervisor/StopFindingCard`.
 */
export default function StopFindingCard({ finding, withAnswers = true }: StopFindingCardProps) {
  const [open, setOpen] = useState(false)
  const tone = STOP_FINDING_TONE[finding.kind]
  return (
    <div
      data-finding={finding.kind}
      className="flex flex-col gap-1.5 rounded-lg border px-2.5 py-2"
      style={{
        background: `var(--status-${tone}-soft-bg)`,
        borderColor: `var(--status-${tone}-soft-border)`,
      }}
    >
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[13px]">
        <span className="font-semibold" style={{ color: `var(--status-${tone}-soft-fg)` }}>
          {finding.lead}
        </span>
        <span className="text-(--text-primary)">{finding.line}</span>
        {finding.detail ? (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="text-[12px] text-(--accent-primary) hover:underline"
          >
            {open ? STOP_FINDING_COPY.hideWhy : STOP_FINDING_COPY.showWhy}
          </button>
        ) : null}
      </div>
      {withAnswers && finding.readyAnswer ? (
        <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
          <span className="text-(--text-muted)">{STOP_FINDING_COPY.ready}</span>
          <span className="rounded-md border border-(--border-default) bg-(--surface-raised) px-1.5 py-0.5 font-medium text-(--text-primary)">
            {finding.readyAnswer}
          </span>
          {finding.options.length > 0 ? (
            <>
              <span className="text-(--text-muted)">{STOP_FINDING_COPY.others}</span>
              {finding.options.map((option) => (
                <span key={option} className="text-(--text-secondary)">
                  {option}
                </span>
              ))}
            </>
          ) : null}
        </div>
      ) : null}
      {finding.evidence.length > 0 ? (
        <div
          aria-label={STOP_FINDING_COPY.evidence}
          className="flex flex-wrap items-center gap-1 text-[11.5px]"
        >
          {finding.evidence.map((link) => (
            <span
              key={`${link.kind}:${link.ref}`}
              title={link.ref}
              className="rounded border border-(--border-subtle) bg-(--surface-base) px-1.5 py-[1px] font-mono text-(--text-secondary)"
            >
              {link.label}
            </span>
          ))}
        </div>
      ) : null}
      {open && finding.detail ? (
        <div className="max-h-60 overflow-y-auto whitespace-pre-wrap text-[12px] text-(--text-secondary)">
          {finding.detail}
        </div>
      ) : null}
    </div>
  )
}
