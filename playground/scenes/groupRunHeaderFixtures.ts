import type { ProcessGroupLeg, ProcessGroupRun } from 'thefactory-tools/types'
import { processGroupRevivedShown } from 'thefactory-ui/headless'

export const GROUP_RUN_HEADER_NOW = Date.parse('2026-12-08T10:00:00.000Z')

const leg = (id: string, over: Partial<ProcessGroupLeg> = {}): ProcessGroupLeg => ({
  id,
  projectId: id,
  storyId: `story-${id}`,
  title: 'ABC-412 Renewal reminders',
  dependsOn: [],
  status: 'running',
  runId: `run-${id}`,
  ...over,
})

const group = (over: Partial<ProcessGroupRun>): ProcessGroupRun => ({
  id: 'group-run-abc-412',
  groupId: 'shop',
  title: 'ABC-412 Renewal reminders',
  status: 'running',
  buildMode: 'on-branch',
  legs: [leg('shop-api'), leg('shop-web', { dependsOn: ['shop-api'], status: 'blocked' })],
  startedAt: GROUP_RUN_HEADER_NOW - 3_600_000,
  updatedAt: GROUP_RUN_HEADER_NOW - 60_000,
  ...over,
})

const STOPPED_LEGS = [
  leg('shop-api', { status: 'cancelled' }),
  leg('shop-web', { dependsOn: ['shop-api'], status: 'cancelled' }),
]

const STOPPED = group({ status: 'cancelled', legs: STOPPED_LEGS })

export type GroupRunHeaderStateId = 'running' | 'stopped' | 'revived' | 'stopped-by-a-run'

export const GROUP_RUN_HEADER_STATES: Record<
  GroupRunHeaderStateId,
  { title: string; description: string; group: ProcessGroupRun }
> = {
  running: {
    title: 'Running',
    description: 'Stop while it runs; no Revive.',
    group: group({}),
  },
  stopped: {
    title: 'Stopped',
    description:
      'A stopped group run offers Revive in its header, whatever it was building. Pressing it shows the run going again at once, Stop back in place; refused, it goes back with why.',
    group: STOPPED,
  },
  revived: {
    title: 'Revive pressed',
    description: 'Shown going again the moment Revive is pressed, before the answer comes.',
    group: processGroupRevivedShown(STOPPED),
  },
  'stopped-by-a-run': {
    title: 'Stopped, started by another run',
    description:
      'A group run another run’s step started has no Revive: that run is taken back up instead.',
    group: group({ status: 'cancelled', legs: STOPPED_LEGS, parentRunId: 'run-parent-1' }),
  },
}
