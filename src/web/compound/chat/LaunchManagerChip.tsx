import { useState, type ReactNode } from 'react'

import {
  LAUNCH_MANAGER_COPY,
  PROCESS_MANAGER_AUTONOMY_OPTIONS,
  type LaunchManagerFallbackRow,
  type LaunchManagerView,
  type LaunchModelChipSlot,
  type ProcessManagerAutonomy,
  type ProcessManagerLimitKey,
} from '../../../headless'
import { IconChevron } from '../../icons'
import SegmentedControl from '../../primitives/SegmentedControl'
import { LaunchCapField } from './LaunchCapsFields'

export type LaunchManagerChipProps = {
  view: LaunchManagerView
  /** The slot the host's model chip draws the manager's model with. */
  modelSlot: LaunchModelChipSlot
  /** The app's model chip; without one the card shows the model it starts from only. */
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  busy?: boolean
  /** Starts unfolded. */
  defaultOpen?: boolean
  onLimit: (key: ProcessManagerLimitKey, text: string) => void
  onAutonomy: (autonomy: ProcessManagerAutonomy) => void
  /** The fallback model a credit stop moves a run to, where defaults are kept; launch cards show none. */
  fallback?: LaunchManagerFallbackRow
}

/**
 * The run's manager on a launch card, folded to "Manager · model" and how far
 * it goes with its limits. Open, it picks its model through the app's model
 * chip, how far it goes, and each limit — every one starting from the agent's
 * ask, else the scope's defaults.
 */
export default function LaunchManagerChip({
  view,
  modelSlot,
  renderModelChip,
  busy = false,
  defaultOpen = false,
  onLimit,
  onAutonomy,
  fallback,
}: LaunchManagerChipProps) {
  const [open, setOpen] = useState(defaultOpen)
  const shown = open || !view.valid
  const hint = PROCESS_MANAGER_AUTONOMY_OPTIONS.find((o) => o.value === view.autonomy)?.hint
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        aria-expanded={shown}
        onClick={() => setOpen(!open)}
        className="flex w-full min-w-0 items-center gap-2 text-left text-[12px]"
      >
        <IconChevron
          className={`size-3 shrink-0 text-(--text-muted) transition-transform ${shown ? 'rotate-90' : ''}`}
        />
        <span className="shrink-0 font-medium text-(--text-secondary)">{view.label}</span>
        <span className="min-w-0 truncate text-(--text-muted)">{view.summary}</span>
      </button>
      {shown ? (
        <div className="flex flex-col gap-2 pl-5">
          {renderModelChip ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11.5px] text-(--text-muted)">{LAUNCH_MANAGER_COPY.model}</span>
              {renderModelChip(modelSlot)}
            </div>
          ) : null}
          {fallback ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11.5px] text-(--text-muted)">
                {LAUNCH_MANAGER_COPY.fallback}
              </span>
              {renderModelChip ? renderModelChip(fallback.slot) : null}
              <span className="text-[11.5px] text-(--text-muted)">{fallback.line}</span>
              {fallback.onClear ? (
                <button
                  type="button"
                  onClick={fallback.onClear}
                  className="text-[11.5px] text-(--accent-primary) hover:underline"
                >
                  {LAUNCH_MANAGER_COPY.clearFallback}
                </button>
              ) : null}
            </div>
          ) : null}
          <div className="flex flex-col gap-1">
            <SegmentedControl
              size="sm"
              ariaLabel={LAUNCH_MANAGER_COPY.autonomy}
              options={PROCESS_MANAGER_AUTONOMY_OPTIONS.map(({ value, label }) => ({
                value,
                label,
              }))}
              value={view.autonomy}
              onChange={(value) => {
                if (!busy) onAutonomy(value as ProcessManagerAutonomy)
              }}
              className="w-fit"
            />
            {hint ? <span className="text-[11.5px] text-(--text-muted)">{hint}</span> : null}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {view.limits.map((field) => (
              <LaunchCapField
                key={field.key}
                field={field}
                busy={busy}
                onChange={(text) => onLimit(field.key, text)}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
