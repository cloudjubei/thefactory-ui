import type { WorkQueueRead } from 'thefactory-tools/types'

import type { ScopeStop, SupervisorPanelPicks, SupervisorRecord } from './supervisorPanelTypes'
import type { WorkQueueSlots } from './workQueueTypes'

/** What a scope's work queue shows: its last read with any change on its way, and the run slots. */
export interface WorkQueueShown {
  queue: WorkQueueRead
  slots?: WorkQueueSlots
}

/** What a scope's supervisor shows: its last read, its stops, and what the person picked while on its way. */
export interface SupervisorShown {
  record: SupervisorRecord
  stops: ScopeStop[]
  picks: SupervisorPanelPicks
}

/** What a hook shows, with the cache key of the scope it was shown for. */
export interface HeldShown<T> {
  key: string
  shown: T
}
