import type { WorkQueueEntry } from 'thefactory-tools/types'
import { workQueueEntryKey } from 'thefactory-tools/utils'

import {
  QUEUE_CHIP_COPY,
  SUPERVISOR_DRAWER_CLOSED,
  SUPERVISOR_DRAWER_COPY,
  SUPERVISOR_DRAWER_TAB_LABELS,
} from './supervisorDrawerConstants'
import type {
  QueueChipView,
  ScopedSupervisorDrawer,
  SupervisorButtonView,
  SupervisorDrawerState,
  SupervisorDrawerTabView,
} from './supervisorDrawerTypes'
import type { SupervisorPanelView } from './supervisorPanelTypes'
import type { WorkQueueView } from './workQueueTypes'

/** The asks waiting for the person: each stop asked alone, and each cause asked as one. */
function asksCount(supervisor: SupervisorPanelView | undefined): number {
  return (supervisor?.asks.length ?? 0) + (supervisor?.causeAsks?.length ?? 0)
}

/**
 * The header pill of a scope's supervisor: on or off, the slots in use while
 * on ("7/10") or "Off", and the asks waiting for the person. Pure.
 */
export function supervisorButtonView(
  supervisor: SupervisorPanelView | undefined,
  queue: WorkQueueView | undefined,
): SupervisorButtonView {
  const on = supervisor?.enabled ?? false
  const asks = asksCount(supervisor)
  const slots = !supervisor
    ? undefined
    : !on
      ? SUPERVISOR_DRAWER_COPY.off
      : queue?.slots
        ? SUPERVISOR_DRAWER_COPY.slots(queue.slots.working, queue.slots.cap)
        : undefined
  return {
    on,
    ...(slots ? { slots } : {}),
    asks,
    label: SUPERVISOR_DRAWER_COPY.buttonLabel(on, asks),
  }
}

/** One cell per slot, filled for each working run. Pure. */
export function supervisorSlotMeter({ working, cap }: { working: number; cap: number }): boolean[] {
  return Array.from({ length: cap }, (_, i) => i < working)
}

/**
 * The drawer's tabs: Asks and Queue with their counts, then What it did, and
 * Memory with its entry count when the drawer has the scope's memory. Pure.
 */
export function supervisorDrawerTabs(
  supervisor: SupervisorPanelView | undefined,
  queue: WorkQueueView | undefined,
  memory?: { count?: number },
): SupervisorDrawerTabView[] {
  return [
    { id: 'asks', label: SUPERVISOR_DRAWER_TAB_LABELS.asks, count: asksCount(supervisor) },
    { id: 'queue', label: SUPERVISOR_DRAWER_TAB_LABELS.queue, count: queue?.rows.length ?? 0 },
    { id: 'actions', label: SUPERVISOR_DRAWER_TAB_LABELS.actions },
    ...(memory
      ? [
          {
            id: 'memory' as const,
            label: SUPERVISOR_DRAWER_TAB_LABELS.memory,
            count: memory.count ?? 0,
          },
        ]
      : []),
  ]
}

/**
 * What a story or group story row shows of the scope's queue: its place,
 * toned by where it stands, once queued; "+ Queue" for work that is not
 * queued and could start; nothing for work done or running, or before the
 * queue is read. Pure.
 */
export function queueChipView(
  queue: WorkQueueView | undefined,
  entry: WorkQueueEntry,
  startable: boolean,
): QueueChipView | undefined {
  if (!queue) return undefined
  const key = workQueueEntryKey(entry)
  const row = queue.rows.find((r) => r.key === key)
  if (row) {
    return {
      kind: 'queued',
      key,
      label: QUEUE_CHIP_COPY.queued(row.index + 1),
      tone: row.tone,
      title: QUEUE_CHIP_COPY.queuedTitle(row.stateLabel),
    }
  }
  return startable
    ? { kind: 'add', label: QUEUE_CHIP_COPY.add, title: QUEUE_CHIP_COPY.addTitle }
    : undefined
}

/** The drawer as the header button toggles it: open on Asks, or closed. Pure. */
export function supervisorDrawerToggled(state: SupervisorDrawerState): SupervisorDrawerState {
  return state.open ? { ...SUPERVISOR_DRAWER_CLOSED } : { open: true }
}

/** The drawer as a queue chip opens it: on Queue, with that entry outlined. Pure. */
export function supervisorDrawerOnQueue(highlightKey: string): SupervisorDrawerState {
  return { open: true, tab: 'queue', highlightKey }
}

/**
 * The drawer shown for the scope on screen: as held while it is the scope the
 * drawer was opened for, closed for any other, so nothing in it acts on a
 * scope it was not opened for. Pure.
 */
export function supervisorDrawerShown(
  held: ScopedSupervisorDrawer,
  scopeKey: string | undefined,
): SupervisorDrawerState {
  return held.state.open && held.scopeKey === scopeKey
    ? held.state
    : { ...SUPERVISOR_DRAWER_CLOSED }
}
