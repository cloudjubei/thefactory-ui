import { useState } from 'react'

import { STOP_FINDING_COPY } from '../../../headless/utils/stopFindingConstants'
import type { StopFindingEvidenceView } from '../../../headless/utils/stopFindingTypes'

export type EvidenceChipsProps = {
  evidence: StopFindingEvidenceView[]
}

/**
 * A finding's evidence as chips: pressing one opens a callout under them
 * saying what it points at — a commit's subject and date, a file's line, a
 * test — and pressing it again, or another, closes it. Native peer:
 * `native/compound/supervisor/EvidenceChips`.
 */
export default function EvidenceChips({ evidence }: EvidenceChipsProps) {
  const [open, setOpen] = useState<string | undefined>(undefined)
  if (evidence.length === 0) return null
  const shown = evidence.find((link) => `${link.kind}:${link.ref}` === open)
  return (
    <div className="flex flex-col gap-1">
      <div
        aria-label={STOP_FINDING_COPY.evidence}
        className="flex flex-wrap items-center gap-1 text-[11.5px]"
      >
        {evidence.map((link) => {
          const key = `${link.kind}:${link.ref}`
          const on = key === open
          return (
            <button
              key={key}
              type="button"
              aria-expanded={on}
              title={link.ref}
              onClick={() => setOpen(on ? undefined : key)}
              className="rounded border bg-(--surface-base) px-1.5 py-[1px] font-mono text-(--text-secondary) hover:border-(--accent-primary) hover:text-(--accent-primary)"
              style={{ borderColor: on ? 'var(--accent-primary)' : 'var(--border-subtle)' }}
            >
              {link.label}
            </button>
          )
        })}
      </div>
      {shown ? (
        <div
          role="note"
          className="flex flex-col gap-0.5 rounded-md border border-(--border-default) bg-(--surface-overlay) px-2.5 py-1.5 text-[12px] shadow-sm"
        >
          <span className="font-mono text-[11.5px] font-semibold text-(--text-primary)">
            {shown.head}
          </span>
          {shown.lines.map((line, i) => (
            <span key={i} className="whitespace-pre-wrap text-(--text-secondary)">
              {line}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  )
}
