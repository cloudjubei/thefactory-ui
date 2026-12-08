import { useState } from 'react'

import { type PlanGateFeatureView } from '../../../headless'
import { IconChevronDown, IconChevronRight } from '../../icons'
import PlanGateFieldDetail from './PlanGateFieldDetail'
import PlanGateMarkChip from './PlanGateMarkChip'

export type PlanGateFeatureChangesProps = {
  feature: PlanGateFeatureView
  /** The field shown open at first, as a tap would open it. */
  initialOpen?: string
}

/**
 * A feature a plan adds or changes, at the plan gate: one line per drafted
 * field — its label, what changed in a few words and the start of what it
 * says now — that opens in place to what it was and is now. A new feature
 * shows only what it is. Native peer: `native/compound/process/PlanGateFeatureChanges`.
 */
export default function PlanGateFeatureChanges({
  feature,
  initialOpen,
}: PlanGateFeatureChangesProps) {
  const [open, setOpen] = useState<string | undefined>(initialOpen)
  const isNew = feature.mark === 'new'
  return (
    <div className="flex min-w-0 flex-col gap-1" data-plan-gate-feature={feature.featureId}>
      <div className="flex min-w-0 items-start gap-2 text-[12.5px]">
        <PlanGateMarkChip mark={feature.mark} />
        <span className="min-w-0 flex-1 text-(--text-primary)">{feature.title}</span>
      </div>
      <div
        className="ml-1 flex min-w-0 flex-col border-l pl-3"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        {feature.fields.map((f) => {
          const isOpen = open === f.field
          return (
            <div key={f.field} className="flex min-w-0 flex-col gap-1 py-1">
              <button
                type="button"
                aria-expanded={isOpen}
                className="flex min-w-0 items-center gap-2 text-left"
                onClick={() => setOpen(isOpen ? undefined : f.field)}
              >
                {isOpen ? (
                  <IconChevronDown className="size-3 shrink-0 text-(--text-muted)" />
                ) : (
                  <IconChevronRight className="size-3 shrink-0 text-(--text-muted)" />
                )}
                <span className="shrink-0 text-[12px] font-medium text-(--text-primary)">
                  {f.label}
                </span>
                {f.note ? (
                  <span className="shrink-0 text-[11px] text-(--text-muted)">{f.note}</span>
                ) : null}
                {!isOpen && f.preview ? (
                  <span className="min-w-0 flex-1 truncate text-[12px] text-(--text-secondary)">
                    {f.preview}
                  </span>
                ) : null}
              </button>
              {isOpen ? (
                <div className="pl-5">
                  <PlanGateFieldDetail field={f} isNew={isNew} />
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}
