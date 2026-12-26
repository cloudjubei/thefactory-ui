import type { ScopeCauseAsk } from '../headless/utils/supervisorCauseAskTypes'
import type { ScopeStop } from '../headless/utils/supervisorPanelTypes'

export const MISSED_SCOPE = { kind: 'project' as const, projectId: 'recipes-web' }
export const MISSED_PARKED_AT = Date.parse('2026-12-22T02:18:00Z')
export const MISSED_DETAIL = 'The disk was full, so the test database did not start.'

/** The three runs that stopped on the full disk, by title and step. */
export const MISSED_RUNS = [
  { id: 'run-print', title: 'Print a recipe', step: 'Checks' },
  { id: 'run-units', title: 'Switch between cups and grams', step: 'Implement' },
  { id: 'run-timer', title: 'A timer on each step', step: 'Verify' },
] as const

const [LEAD] = MISSED_RUNS

export const MISSED_STOPS = MISSED_RUNS.map(
  ({ id, title, step }, at) =>
    ({
      runId: id,
      rootRunId: id,
      parkedAt: MISSED_PARKED_AT + at * 60_000,
      reason: 'step-errored',
      stepId: step.toLowerCase(),
      stepName: step,
      detail: MISSED_DETAIL,
      signature: 's',
      managerHandling: false,
      scope: MISSED_SCOPE,
      projectId: MISSED_SCOPE.projectId,
      title,
      asks: [],
      manager: { handling: false, escalated: false },
      causeKey: 'disk-full',
    }) as ScopeStop,
)

export const MISSED_CAUSE = {
  key: 'disk-full',
  kind: 'disk-full',
  detail: 'Test database could not start: disk full',
  projectId: MISSED_SCOPE.projectId,
  leadRunId: LEAD.id,
  leadRootRunId: LEAD.id,
  runIds: MISSED_RUNS.map((run) => run.id),
  spentUsd: 0,
  answers: [
    { choice: 'retry', label: 'Try again' },
    { choice: 'abandon', label: 'Stop here' },
  ],
} as unknown as ScopeCauseAsk
