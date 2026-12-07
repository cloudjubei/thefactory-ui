import { useEffect, useRef, useState } from 'react'
import { workQueueEntryKey } from 'thefactory-tools/utils'

import type { UseWorkQueue } from '../../../headless/hooks/useWorkQueue'
import { SUPERVISOR_DRAWER_COPY } from '../../../headless/utils/supervisorDrawerConstants'
import { WORK_QUEUE_COPY } from '../../../headless/utils/workQueueConstants'
import type { WorkQueueRowView } from '../../../headless/utils/workQueueTypes'
import { IconArrowDown, IconArrowUp, IconClose, IconPlus } from '../../icons'

export type SupervisorQueueListProps = {
  /** The queue's hook; its `candidates` are the stories and group stories the person may add. */
  queue: Pick<
    UseWorkQueue,
    'view' | 'candidates' | 'error' | 'moveUp' | 'moveDown' | 'remove' | 'add'
  >
  /** Open an entry's story or group story. */
  onOpen?: (row: WorkQueueRowView) => void
  /** The key of the entry to outline and scroll to. */
  highlightKey?: string
}

const ICON_BUTTON =
  'inline-flex size-7 items-center justify-center rounded-md text-(--text-muted) enabled:hover:bg-(--surface-hover) disabled:opacity-35'

/**
 * The drawer's Queue tab: the order queued work starts in, each entry with
 * where it stands, moved up and down, removed, and added from the unfinished
 * work the queue's read offers. A row opens its story.
 */
export default function SupervisorQueueList({
  queue,
  onOpen,
  highlightKey,
}: SupervisorQueueListProps) {
  const [adding, setAdding] = useState(false)
  const highlighted = useRef<HTMLLIElement>(null)
  const view = queue.view
  const candidates = queue.candidates
  useEffect(() => {
    highlighted.current?.scrollIntoView?.({ block: 'nearest' })
  }, [highlightKey])
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2">
        <span className="flex-1 text-[12px] text-(--text-secondary)">
          {SUPERVISOR_DRAWER_COPY.queueHint}
        </span>
        {candidates.length > 0 ? (
          <button
            type="button"
            aria-expanded={adding}
            onClick={() => setAdding((open) => !open)}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-(--border-default) bg-(--surface-raised) px-2 text-[12px] text-(--text-primary) hover:bg-(--surface-hover)"
          >
            <IconPlus className="size-3.5" />
            {WORK_QUEUE_COPY.add}
          </button>
        ) : null}
      </div>
      {view?.capReached ? (
        <div className="text-[12px] text-(--status-on_hold-soft-fg)">
          {WORK_QUEUE_COPY.capReached}
        </div>
      ) : null}
      {queue.error ? (
        <div className="text-[12px] text-(--status-stuck-fg)">{queue.error}</div>
      ) : null}
      {adding ? (
        <div
          role="group"
          aria-label={WORK_QUEUE_COPY.addPick}
          className="flex flex-col overflow-hidden rounded-lg border border-(--border-subtle) bg-(--surface-raised)"
        >
          {candidates.map((candidate) => (
            <button
              key={workQueueEntryKey(candidate.entry)}
              type="button"
              className="flex flex-col px-3 py-2 text-left hover:bg-(--surface-hover)"
              onClick={() => {
                queue.add(candidate.entry)
                setAdding(false)
              }}
            >
              <span className="text-[13px] text-(--text-primary)">{candidate.title}</span>
              {candidate.where ? (
                <span className="text-[12px] text-(--text-secondary)">{candidate.where}</span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
      {view && view.rows.length === 0 ? (
        <div className="text-[13px] text-(--text-secondary)">{WORK_QUEUE_COPY.empty}</div>
      ) : null}
      {view && view.rows.length > 0 ? (
        <ol className="m-0 flex list-none flex-col gap-2 p-0" aria-label={WORK_QUEUE_COPY.title}>
          {view.rows.map((row) => {
            const lit = row.key === highlightKey
            return (
              <li
                key={row.key}
                ref={lit ? highlighted : undefined}
                data-queue-row
                data-highlighted={lit || undefined}
                onClick={() => onOpen?.(row)}
                className={`flex items-center gap-2 rounded-xl bg-(--surface-raised) py-2.5 pr-2.5 pl-3 ${
                  lit ? 'border-2 border-(--accent-primary)' : 'border border-(--border-subtle)'
                } ${onOpen ? 'cursor-pointer hover:bg-(--surface-hover)' : ''}`}
              >
                <span className="w-4 shrink-0 text-right text-[13px] text-(--text-muted)">
                  {row.index + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate text-[13.5px] font-medium text-(--text-primary)">
                    {row.title}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="inline-flex shrink-0 items-center rounded-full border px-2 text-[11px] font-semibold leading-[18px] whitespace-nowrap"
                      style={{
                        background: `var(--status-${row.tone}-soft-bg)`,
                        color: `var(--status-${row.tone}-soft-fg)`,
                        borderColor: `var(--status-${row.tone}-soft-border)`,
                      }}
                    >
                      {row.stateLabel}
                    </span>
                    <span className="truncate text-[12px] text-(--text-secondary)">
                      {row.where}
                      {row.skipsPlanning ? ` · ${WORK_QUEUE_COPY.skipsPlanning}` : ''}
                    </span>
                  </div>
                  {row.detail ? (
                    <span className="text-[12px] text-(--text-secondary)">{row.detail}</span>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    aria-label={WORK_QUEUE_COPY.moveUp}
                    disabled={!row.canMoveUp}
                    onClick={() => queue.moveUp(row.entry)}
                    className={ICON_BUTTON}
                  >
                    <IconArrowUp className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={WORK_QUEUE_COPY.moveDown}
                    disabled={!row.canMoveDown}
                    onClick={() => queue.moveDown(row.entry)}
                    className={ICON_BUTTON}
                  >
                    <IconArrowDown className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={WORK_QUEUE_COPY.remove}
                    onClick={() => queue.remove(row.entry)}
                    className={ICON_BUTTON}
                  >
                    <IconClose className="size-3.5" />
                  </button>
                </div>
              </li>
            )
          })}
        </ol>
      ) : null}
    </div>
  )
}
