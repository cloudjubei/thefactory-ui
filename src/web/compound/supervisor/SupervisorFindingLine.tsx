import { useState } from 'react'

import { SUPERVISOR_PANEL_COPY } from '../../../headless/utils/supervisorPanelConstants'
import type { SupervisorFindingView } from '../../../headless/utils/supervisorPanelTypes'

export type SupervisorFindingLineProps = {
  finding: SupervisorFindingView
}

/**
 * What was found on a stop in one line — flagged when the work is already
 * built — with Why opening its full text. The same on the supervisor's card,
 * a run's "Needs you" and an ask in the chat.
 */
export default function SupervisorFindingLine({ finding }: SupervisorFindingLineProps) {
  const [open, setOpen] = useState(false)
  const tone = finding.alreadyBuilt ? 'on_hold' : 'review'
  return (
    <div
      className="flex flex-col gap-1 rounded-lg border px-2.5 py-2"
      style={{
        background: `var(--status-${tone}-soft-bg)`,
        borderColor: `var(--status-${tone}-soft-border)`,
      }}
    >
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[13px]">
        <span className="font-semibold" style={{ color: `var(--status-${tone}-soft-fg)` }}>
          {finding.label}
        </span>
        <span className="text-(--text-primary)">{finding.summary}</span>
        {finding.why ? (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="text-[12px] text-(--accent-primary) hover:underline"
          >
            {open ? SUPERVISOR_PANEL_COPY.hideWhy : SUPERVISOR_PANEL_COPY.showWhy}
          </button>
        ) : null}
      </div>
      {open && finding.why ? (
        <div className="max-h-60 overflow-y-auto whitespace-pre-wrap text-[12px] text-(--text-secondary)">
          {finding.why}
        </div>
      ) : null}
    </div>
  )
}
