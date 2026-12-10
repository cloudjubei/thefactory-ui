/** The approved line's words, wherever a plan's implementation started from it. */
export const PLAN_APPROVED_LINE = 'Plan approved · implementation started'

/** The line on a planning run's page once its plan was approved and a run builds it, naming that run. */
export const PLAN_APPROVED_BUILDING_LINE = (run: string): string =>
  `Plan approved · building in “${run}”`

export const PLAN_APPROVED_COPY = {
  openRun: 'Open the run',
  open: 'Open',
  dismiss: 'Dismiss',
} as const
