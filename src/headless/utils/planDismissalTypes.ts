/**
 * A plan line the person dismissed: the approved line, or a group's plan that
 * ended without going ahead — by key, and the run it is kept on.
 */
export type PlanDismissal = {
  /** What a dismissal is kept by: the planning run, or the group run. */
  key: string
  /** The run it is kept on. */
  runId: string
  /** Where it is kept: on a story's implementation run, or on the group run. */
  on: 'run' | 'group-run'
}
