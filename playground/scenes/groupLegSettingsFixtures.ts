import type { ProcessGroupLeg, ProcessGroupRun } from 'thefactory-tools/types'
import { PROCESS_BASE_BRANCH_MISSING } from 'thefactory-tools/constants'

const NOW = Date.parse('2026-12-04T09:00:00Z')

const leg = (over: Partial<ProcessGroupLeg> & Pick<ProcessGroupLeg, 'id'>): ProcessGroupLeg => ({
  projectId: over.id,
  storyId: `story-${over.id}`,
  title: 'ABC-826 Persona evals',
  dependsOn: [],
  status: 'running',
  runId: `run-${over.id}`,
  ...over,
})

const run = (legs: ProcessGroupLeg[], over: Partial<ProcessGroupRun> = {}): ProcessGroupRun => ({
  id: 'group-run-abc-826',
  groupId: 'factory',
  title: 'ABC-826 Persona evals',
  status: 'running',
  buildMode: 'on-branch',
  legs,
  startedAt: NOW - 40 * 60_000,
  updatedAt: NOW,
  ...over,
})

const MISSING = `${PROCESS_BASE_BRANCH_MISSING('feature/abc-780-persona-evals', ['dev', 'main'])} Change this leg’s base in its settings on the group run, then run it again.`

const FAILED_LEG = leg({
  id: 'shop-admin',
  status: 'start-failed',
  runId: undefined,
  baseBranch: 'feature/abc-780-persona-evals',
  waitsFor: [{ label: 'ABC-780', branch: 'feature/abc-780-persona-evals' }],
  startError: MISSING,
})

/** The states the leg settings scene shows, web and phone alike. */
export const LEG_SETTINGS_STATES = {
  'failed-to-start': run([leg({ id: 'shop-api' }), FAILED_LEG]),
  'waiting-to-start': run([
    leg({ id: 'shop-api' }),
    leg({
      id: 'shop-api-2',
      projectId: 'shop-api',
      status: 'blocked',
      runId: undefined,
      dependsOn: ['shop-api'],
    }),
  ]),
  park: run([leg({ id: 'shop-api' }), FAILED_LEG], {
    status: 'parked',
    park: {
      reason: 'leg-start-failed',
      legId: 'shop-admin',
      message: `shop-admin could not start. ${MISSING}`,
      parkedAt: NOW,
    },
  }),
  'fell-back': run([
    leg({ id: 'shop-api' }),
    leg({
      id: 'shop-admin',
      baseBranch: 'dev',
      baseFellBack: { from: 'feature/abc-780-persona-evals', to: 'dev' },
      waitsFor: [{ label: 'ABC-780', branch: 'feature/abc-780-persona-evals' }],
    }),
  ]),
} satisfies Record<string, ProcessGroupRun>

export type LegSettingsStateId = keyof typeof LEG_SETTINGS_STATES
