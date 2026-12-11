import { useState } from 'react'
import type {
  ProcessManagerAutonomy,
  ProcessManagerSettings,
  ProcessManagerSettingsInput,
  ProcessRun,
  ProcessRunModel,
} from 'thefactory-tools/types'
import {
  NO_LAUNCH_MANAGER_PICK,
  launchManagerMetadata,
  launchManagerModelSlotOf,
  launchManagerView,
  pickLaunchApi,
  pickLaunchCli,
  pickLaunchEffort,
  pickLaunchModel,
  type LaunchManagerPick,
  type LaunchModelChipSlot,
  type PendingToolGrant,
  type ProcessManagerLimitKey,
} from 'thefactory-ui/headless'
import type { FixtureRoutes } from './onFixtures'
import { planFirstGrant, planFirstLaunchRoutes } from './supervisorQueueFixtures'

export type LaunchManagerCase = 'defaults' | 'edited' | 'recommend' | 'full-auto' | 'invalid'
export type LaunchManagerWhere = 'chip' | 'launch' | 'head'

/** What the run's agents run on in every state: the manager runs on it unless something names its own. */
export const LAUNCH_MANAGER_RUN_MODEL: ProcessRunModel = {
  runner: 'cli',
  cli: 'claude-code',
  model: 'claude-opus-5-5',
}

/** The project's manager defaults the fake backend answers with: fewer turns and a tighter spend than built in. */
export const LAUNCH_MANAGER_SCOPE_DEFAULTS: ProcessManagerSettings = {
  limits: { turns: 12, spendUsd: 6, wallClockMs: 90 * 60_000, questions: 3 },
  autonomy: 'act',
}

export const LAUNCH_MANAGER_CASES: readonly {
  id: LaunchManagerCase
  label: string
  note: string
  pick: LaunchManagerPick
  /** What the agent's launch ask named of the manager. */
  asked?: ProcessManagerSettingsInput
}[] = [
  {
    id: 'defaults',
    label: 'Defaults',
    note: 'Nothing picked: the run’s model, the project’s defaults, Act. Start run sends nothing of it.',
    pick: NO_LAUNCH_MANAGER_PICK,
  },
  {
    id: 'edited',
    label: 'Edited limits',
    note: 'Turns and spend typed over the defaults, its own model picked: the summary and Start run carry them.',
    pick: {
      model: { api: false, cli: 'codex', model: 'gpt-5.3-codex' },
      limits: { turns: '6', spendUsd: '2.5' },
    },
  },
  {
    id: 'recommend',
    label: 'Recommend only',
    note: 'The agent asked for Recommend: the manager prepares each answer for one click and acts on none.',
    pick: NO_LAUNCH_MANAGER_PICK,
    asked: { autonomy: 'recommend' },
  },
  {
    id: 'full-auto',
    label: 'Full auto',
    note: 'Full auto picked: it acts as far as Act and asks only what it must.',
    pick: { ...NO_LAUNCH_MANAGER_PICK, autonomy: 'fullAuto' },
  },
  {
    id: 'invalid',
    label: 'A limit that cannot be one',
    note: 'Half a minute is not a time limit: the chip stays open on the error and Start run waits.',
    pick: { ...NO_LAUNCH_MANAGER_PICK, limits: { wallClockMs: '0.5' } },
  },
]

export const LAUNCH_MANAGER_WHERE: readonly { id: LaunchManagerWhere; label: string }[] = [
  { id: 'chip', label: 'Chip, open' },
  { id: 'launch', label: 'Launch card' },
  { id: 'head', label: 'Run page head' },
]

export const launchManagerCase = (value: string | null | undefined) =>
  LAUNCH_MANAGER_CASES.find((c) => c.id === value) ?? LAUNCH_MANAGER_CASES[0]!

export const launchManagerWhere = (value: string | null | undefined): LaunchManagerWhere =>
  LAUNCH_MANAGER_WHERE.find((c) => c.id === value)?.id ?? 'chip'

/** The story launch card's reads, with the project's manager defaults. */
export function launchManagerRoutes(): FixtureRoutes {
  return {
    ...planFirstLaunchRoutes('on'),
    '/api/v1/projects/{projectId}/manager-defaults': ({ projectId }) => ({
      scope: { kind: 'project', projectId },
      defaults: LAUNCH_MANAGER_SCOPE_DEFAULTS,
      effective: LAUNCH_MANAGER_SCOPE_DEFAULTS,
    }),
  }
}

/** The story launch card's grant, its agent having named the case's manager settings. */
export function launchManagerGrant(
  which: LaunchManagerCase,
  onLaunch: (metadata: Record<string, unknown>) => void,
): PendingToolGrant {
  const grant = planFirstGrant('on', onLaunch)
  const asked = launchManagerCase(which).asked
  if (!asked) return grant
  const args = { ...(grant.args as Record<string, unknown>), manager: asked }
  return { ...grant, args, detail: { tool: grant.toolName, args } }
}

/** What Start run sent of the manager, as the scene shows it. */
export const launchManagerSentLine = (sent: Record<string, unknown>): string =>
  `Sent manager: ${JSON.stringify(sent.manager ?? null)}`

/** A live run whose launch froze the case's manager, for the run page head. */
export function launchManagerRun(which: LaunchManagerCase): ProcessRun {
  const frozen: Record<LaunchManagerCase, ProcessManagerSettingsInput> = {
    defaults: LAUNCH_MANAGER_SCOPE_DEFAULTS,
    edited: {
      ...LAUNCH_MANAGER_SCOPE_DEFAULTS,
      model: { runner: 'cli', cli: 'codex', model: 'gpt-5.3-codex' },
      limits: { ...LAUNCH_MANAGER_SCOPE_DEFAULTS.limits, turns: 6, spendUsd: 2.5 },
    },
    recommend: { ...LAUNCH_MANAGER_SCOPE_DEFAULTS, autonomy: 'recommend' },
    'full-auto': { ...LAUNCH_MANAGER_SCOPE_DEFAULTS, autonomy: 'fullAuto' },
    invalid: LAUNCH_MANAGER_SCOPE_DEFAULTS,
  }
  return {
    id: 'run-manager-head',
    projectId: 'p',
    scope: { kind: 'project', projectId: 'p' },
    title: 'Video export',
    status: 'running',
    input: {
      runner: 'cli',
      cliRunner: { cli: LAUNCH_MANAGER_RUN_MODEL.cli, model: LAUNCH_MANAGER_RUN_MODEL.model },
      manager: frozen[which],
    },
    plan: {
      definitionId: 'story-default',
      definitionScope: 'global',
      definitionVersion: 1,
      name: 'Story',
      steps: [{ id: 'implement', name: 'Implement', kind: 'agent' }],
      loops: [],
      frozenAt: 0,
    },
    loopCounts: {},
    ledger: [],
    startedAt: 1,
    updatedAt: 1,
  } as ProcessRun
}

/** The chip on its own, starting from the case and changed as it is played with. */
export function useLaunchManagerPlay(which: LaunchManagerCase) {
  const start = launchManagerCase(which)
  const [pick, setPick] = useState<LaunchManagerPick>(start.pick)
  const view = launchManagerView({
    ...(start.asked ? { asked: start.asked } : {}),
    defaults: LAUNCH_MANAGER_SCOPE_DEFAULTS,
    pick,
    runModel: LAUNCH_MANAGER_RUN_MODEL,
  })
  const own: LaunchModelChipSlot = {
    model: pick.model.model,
    onPick: (model) => setPick((p) => ({ ...p, model: pickLaunchModel(p.model, model) })),
    cli: pick.model.cli,
    onPickCli: (cli, credentialId, model) =>
      setPick((p) => ({ ...p, model: pickLaunchCli(cli, credentialId, model) })),
    api: pick.model.api,
    onPickApi: () => setPick((p) => ({ ...p, model: pickLaunchApi() })),
    effort: pick.model.effort,
    onPickEffort: (effort) => setPick((p) => ({ ...p, model: pickLaunchEffort(p.model, effort) })),
  }
  const run: LaunchModelChipSlot = {
    ...own,
    cli: LAUNCH_MANAGER_RUN_MODEL.cli,
    model: LAUNCH_MANAGER_RUN_MODEL.model,
    api: false,
  }
  return {
    view,
    modelSlot: launchManagerModelSlotOf(own, view.model, run),
    sent: launchManagerSentLine(
      launchManagerMetadata({ ...(start.asked ? { asked: start.asked } : {}), pick }),
    ),
    onLimit: (key: ProcessManagerLimitKey, text: string) =>
      setPick((p) => ({ ...p, limits: { ...p.limits, [key]: text } })),
    onAutonomy: (autonomy: ProcessManagerAutonomy) => setPick((p) => ({ ...p, autonomy })),
  }
}
