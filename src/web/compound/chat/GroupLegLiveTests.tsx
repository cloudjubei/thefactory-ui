import { useState } from 'react'

import {
  groupLegLiveTestsRows,
  type GroupLaunchLiveTestsOff,
  type GroupLegLiveTestsOffer,
} from '../../../headless'
import LaunchLiveBackendRow from './LaunchLiveBackendRow'

export type GroupLegLiveTestsProps = {
  leg: { projectId: string; liveRelatedOffers?: readonly GroupLegLiveTestsOffer[] }
  off: GroupLaunchLiveTestsOff
  onToggle: (featureId: string) => void
  busy?: boolean
}

/**
 * One group leg's live backend tests: a "Live backend: 4 tests" chip per
 * feature the preview offers them for, named by the feature, opening its box —
 * the switch, the tests and the cost — as a single launch's proof editor does.
 * Nothing for a leg offered none. Native peer: `native/compound/chat/GroupLegLiveTests`.
 */
export default function GroupLegLiveTests({
  leg,
  off,
  onToggle,
  busy = false,
}: GroupLegLiveTestsProps) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set())
  const rows = groupLegLiveTestsRows(leg, off)
  if (rows.length === 0) return null
  const toggleOpen = (featureId: string) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(featureId)) next.delete(featureId)
      else next.add(featureId)
      return next
    })
  return (
    <div className="flex flex-col gap-1.5">
      {rows.map((row) => {
        const isOpen = open.has(row.featureId)
        return (
          <div key={row.featureId} className="flex flex-col gap-1.5">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <span className="min-w-0 flex-1 truncate text-[12px] text-(--text-primary)">
                {row.title}
              </span>
              <button
                type="button"
                disabled={busy}
                aria-expanded={isOpen}
                onClick={() => toggleOpen(row.featureId)}
                aria-label={`${row.view.chip}: ${row.title}`}
                className={`rounded-full border px-2 py-px text-[11px] enabled:hover:border-(--accent-primary) ${
                  row.view.on
                    ? 'border-transparent bg-(--accent-primary)/10 text-(--text-primary)'
                    : 'border-(--border-default) text-(--text-muted)'
                }`}
              >
                {row.view.chip}
              </button>
            </div>
            {isOpen ? (
              <div className="rounded-md border border-(--border-subtle) bg-(--surface-raised) px-2 py-1.5">
                <LaunchLiveBackendRow
                  view={row.view}
                  title={row.title}
                  busy={busy}
                  onToggle={() => onToggle(row.featureId)}
                />
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
