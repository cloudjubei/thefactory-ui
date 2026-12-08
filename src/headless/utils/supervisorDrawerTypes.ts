import type { WorkQueueTone } from './workQueueTypes'

/** The drawer's tabs: what it asks the person, the queue, and what it did. */
export type SupervisorDrawerTab = 'asks' | 'queue' | 'actions'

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
