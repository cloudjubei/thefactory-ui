import type { PlanDismissal } from './planDismissalTypes'

/**
 * A plan approved while the implementation it started runs: the compact line
 * the story page, the group story page and the group run keep showing until
 * the implementation ends or the person dismisses it.
 */
export type PlanApprovedView = {
  /** What a dismissal is kept by: the planning run, or the group run. */
  key: string
  line: string
  /** Who approved it and when, in words; empty when neither was recorded. */
  meta: string
  /** The implementation run it opens. */
  runId: string
  /** The project of a story's implementation run; absent for a group run. */
  projectId?: string
  /** Where a dismissal is kept: on the story's implementation run, or on the group run. */
  on: PlanDismissal['on']
  /** The words of the link to the implementation run, where they are not the usual ones. */
  openLabel?: string
}
