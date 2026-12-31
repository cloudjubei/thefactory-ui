import type { ProcessTally } from './badgeAggregationTypes'
import type { ProjectView, ProjectViewFlags } from './projectViewTypes'

/**
 * A project's runs as its App tab carries them in the Template view: the counts
 * the Processes tab shows in Dev, the runs that finished since the App was last
 * opened, and the expired sign-ins the runs use.
 */
export type AppRunCounts = ProcessTally & {
  finished: number
  signInExpired: readonly string[]
}

/** The view a project's badges are counted for. */
export type ProjectBadgeView = {
  view: ProjectView
  metadata: ProjectViewFlags
  /** Its runs that finished since its App was last opened; none in Dev. */
  finishedRuns: number
}
