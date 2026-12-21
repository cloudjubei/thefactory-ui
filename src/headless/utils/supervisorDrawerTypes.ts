import type { WorkQueueTone } from './workQueueTypes'

/** The drawer's tabs: what it asks the person, the queue, what it did, and what runs in the scope keep in mind. */
export type SupervisorDrawerTab = 'asks' | 'queue' | 'actions' | 'memory'

/** Whether a scope's supervisor drawer is open, on which tab, with which queue entry outlined. */
export interface SupervisorDrawerState {
  open: boolean
  tab?: SupervisorDrawerTab
  highlightKey?: string
}

/** The drawer as held, with the key of the scope it was opened for; absent without a scope. */
export interface ScopedSupervisorDrawer {
  scopeKey?: string
  state: SupervisorDrawerState
}

/** A page's supervisor drawer: shown only for the scope it was opened for, closed once that scope changes. */
export interface UseSupervisorDrawer {
  state: SupervisorDrawerState
  /** Open the drawer on Asks, or close it. */
  toggle: () => void
  /** Open the drawer's Queue tab with this entry outlined. */
  openQueue: (entryKey: string) => void
  close: () => void
}

/** The header pill's read of a scope's supervisor. */
export interface SupervisorButtonView {
  on: boolean
  /** "7/10" while on with the slots read, "Off" while off; absent until read. */
  slots?: string
  /** The asks waiting for the person. */
  asks: number
  /** The pill's accessible name. */
  label: string
}

/** One tab of the drawer, with its count where it has one. */
export interface SupervisorDrawerTabView {
  id: SupervisorDrawerTab
  label: string
  count?: number
}

/** What a story or group story row shows of the scope's queue. */
export type QueueChipView =
  | { kind: 'queued'; key: string; label: string; tone: WorkQueueTone; title: string }
  | { kind: 'add'; label: string; title: string }
