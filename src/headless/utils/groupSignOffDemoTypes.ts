import type { ProcessGroupDemoView } from 'thefactory-tools/types'

import type { ProcessStatusTone } from './processView'

/** A group run's demo as its route answers: the demo, and whether one can be asked for now. */
export interface GroupSignOffDemoData {
  demo?: ProcessGroupDemoView
  canBuild: boolean
}

/** What the person is writing on the ask: the note and the repos ticked, by leg id. */
export interface GroupSignOffDemoDraft {
  note: string
  legIds: string[]
}

/** The demo card's store: what was read, the ask being written, and the action under way. */
export interface GroupSignOffDemoState {
  data: GroupSignOffDemoData | undefined
  /** The ask is open over a demo there is: Change the demo. */
  editing: boolean
  draft: GroupSignOffDemoDraft
  acting: 'build' | 'rebuild' | 'stop' | 'delete' | undefined
  error: string | null
}

/** A repo the demo can be built in: its leg and its name. */
export interface GroupSignOffDemoRepo {
  legId: string
  name: string
}

/** Which of its states the card shows. */
export type GroupSignOffDemoPhase = 'ask' | 'building' | 'ready' | 'stale' | 'failed'

/** One repo's row on the card. */
export interface GroupSignOffDemoRow {
  legId: string
  name: string
  badge: { label: string; tone: ProcessStatusTone }
  /** `branch · what it adds`. */
  line?: string
  error?: string
}

/** The demo card as it shows now. */
export interface GroupSignOffDemoScreen {
  phase: GroupSignOffDemoPhase
  /** The repos to tick on the ask. */
  repos: Array<GroupSignOffDemoRepo & { ticked: boolean }>
  note: string
  canSend: boolean
  /** An ask over a demo there is: it can be closed again. */
  canCancel: boolean
  rows: GroupSignOffDemoRow[]
  /** When its last build started, for the time it has taken. */
  startedAt?: number
  /** `git checkout <branch>`, once ready. */
  checkout?: string
  /** Each repo's line on how to use its demo. */
  howTo: string[]
  /** What passed on every repo. */
  checksLine?: string
}
