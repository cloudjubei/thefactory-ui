import type { WorkQueueEntry } from 'thefactory-tools/types'

import type { UseWorkQueue } from '../../../headless/hooks/useWorkQueue'
import { queueChipView } from '../../../headless/utils/supervisorDrawer'

export type QueueChipProps = {
  /** The scope's queue hook: its view places the entry, and its `add` queues it at once. */
  queue: Pick<UseWorkQueue, 'view' | 'add'>
  entry: WorkQueueEntry
  /** False for work done or running: then only a queued entry shows. */
  startable: boolean
  /** Open the supervisor's Queue tab with this entry outlined. */
  onOpenQueue: (entryKey: string) => void
}

const PILL =
  'inline-flex shrink-0 items-center rounded-full border px-2 text-[11px] font-semibold leading-[18px] whitespace-nowrap hover:underline'

/**
 * A story or group story row's place in the scope's queue: "Queue #n", toned
 * by where it stands, opening the queue on it; "+ Queue" for work that could
 * start, queuing it at once; nothing for work done or running. A click never
 * reaches the row. Native peer: `native/compound/supervisor/QueueChip`.
 */
export default function QueueChip({ queue, entry, startable, onOpenQueue }: QueueChipProps) {
  const view = queueChipView(queue.view, entry, startable)
  if (!view) return null
  const stop = (e: React.SyntheticEvent) => e.stopPropagation()
  if (view.kind === 'add') {
    return (
      <button
        type="button"
        title={view.title}
        onKeyDown={stop}
        onClick={(e) => {
          e.stopPropagation()
          queue.add(entry)
        }}
        className={`${PILL} border-dashed border-(--border-strong) bg-transparent text-(--text-secondary)`}
      >
        {view.label}
      </button>
    )
  }
  return (
    <button
      type="button"
      title={view.title}
      data-tone={view.tone}
      onKeyDown={stop}
      onClick={(e) => {
        e.stopPropagation()
        onOpenQueue(view.key)
      }}
      className={PILL}
      style={{
        background: `var(--status-${view.tone}-soft-bg)`,
        color: `var(--status-${view.tone}-soft-fg)`,
        borderColor: `var(--status-${view.tone}-soft-border)`,
      }}
    >
      {view.label}
    </button>
  )
}
