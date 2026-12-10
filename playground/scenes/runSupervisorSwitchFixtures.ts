import type { ProcessGroupRun, ProcessRun } from 'thefactory-tools/types'
import type { PendingToolGrant } from 'thefactory-ui/headless'
import { processRunManagerView } from 'thefactory-ui/headless'
import { GROUP_RUN_HEADER_STATES } from './groupRunHeaderFixtures'
import { planFirstGrant } from './supervisorQueueFixtures'

export type SupervisorSwitchCase = 'on' | 'off'
export type SupervisorSwitchWhere = 'launch' | 'header' | 'group' | 'ended'

export const SUPERVISOR_SWITCH_CASES: readonly {
  id: SupervisorSwitchCase
  label: string
  note: string
}[] = [
  {
    id: 'on',
    label: 'On by default',
    note: 'The supervisor handles the run: Start run sends nothing of it.',
  },
  {
    id: 'off',
    label: 'Off',
    note: 'The agent’s ask had it off: the chip starts off, the hint says the run is yours, and Start run sends supervisor: false.',
  },
]

export const SUPERVISOR_SWITCH_WHERE: readonly { id: SupervisorSwitchWhere; label: string }[] = [
  { id: 'launch', label: 'Launch card' },
  { id: 'header', label: 'Run page head' },
  { id: 'group', label: 'Group run head' },
  { id: 'ended', label: 'Ended run' },
]

export const supervisorSwitchCase = (value: string | null | undefined): SupervisorSwitchCase =>
  SUPERVISOR_SWITCH_CASES.find((c) => c.id === value)?.id ?? 'on'

export const supervisorSwitchWhere = (value: string | null | undefined): SupervisorSwitchWhere =>
  SUPERVISOR_SWITCH_WHERE.find((c) => c.id === value)?.id ?? 'launch'

/** The story launch card's grant, its agent having asked for the supervisor off in the off case. */
export function supervisorSwitchGrant(
  which: SupervisorSwitchCase,
  onLaunch: (metadata: Record<string, unknown>) => void,
): PendingToolGrant {
  const grant = planFirstGrant('on', onLaunch)
  if (which === 'on') return grant
  const args = { ...(grant.args as Record<string, unknown>), supervisor: false }
  return { ...grant, args, detail: { tool: grant.toolName, args } }
}

/** What Start run sent of the switch, as the scene shows it. */
export const supervisorSwitchSentLine = (sent: Record<string, unknown>): string =>
  `Sent supervisor: ${JSON.stringify(sent.supervisor ?? null)}`

/** A live run waiting at its sign-off, its manager on, for the run page head. */
export function supervisorSwitchRun(which: SupervisorSwitchCase): ProcessRun {
  return {
    id: 'run-hand',
    projectId: 'p',
    scope: { kind: 'project', projectId: 'p' },
    title: 'Video export',
    status: 'parked',
    plan: {
      definitionId: 'story-default',
      definitionScope: 'global',
      definitionVersion: 1,
      name: 'Story',
      steps: [{ id: 'sign-off', name: 'Sign-off', kind: 'gate' }],
      loops: [],
      frozenAt: 0,
    },
    loopCounts: {},
    ledger: [],
    startedAt: 1,
    updatedAt: 1,
    ...(which === 'off' ? { supervisorOff: { at: 1 } } : {}),
  } as ProcessRun
}

/** The run's manager chip beside the switch, as its page head shows it. */
export const supervisorSwitchManagerView = (run: ProcessRun) => processRunManagerView(run, 1)

/** A running group run, the supervisor switched off for it in the off case, for the group run page head. */
export function supervisorSwitchGroupRun(which: SupervisorSwitchCase): ProcessGroupRun {
  const group = GROUP_RUN_HEADER_STATES.running.group
  return which === 'off' ? { ...group, supervisorOff: { at: 1 } } : group
}
