import type {
  ProcessDefinition,
  ProcessProposal,
  ProcessStep,
  ProjectChecksSelection,
} from 'thefactory-tools/types'

import type { ProjectChecksListing } from '../../headless/api/generated/types.gen'

const BUILD: ProcessStep = { id: 'build', name: 'Build', kind: 'agent', agentType: 'developer' }

const SIGN_OFF: ProcessStep = { id: 'signoff', name: 'Sign-off', kind: 'gate' }

const process = (
  id: string,
  name: string,
  over: Partial<ProcessDefinition>,
): ProcessDefinition => ({
  id,
  name,
  description: '',
  steps: [BUILD, SIGN_OFF],
  loops: [],
  version: 1,
  updatedAt: 0,
  scope: 'project',
  ...over,
})

const checksProcess = (
  id: string,
  name: string,
  checks: ProjectChecksSelection | undefined,
): ProcessDefinition =>
  process(id, name, {
    steps: [
      BUILD,
      { id: 'checks', name: 'Checks', kind: 'check', ...(checks ? { checks } : {}) },
      SIGN_OFF,
    ],
  })

/** A checks step in each way it can pick its checks, one process each, for the editor. */
export const FAKE_CHECKS_PICK_PROCESSES = {
  default: checksProcess('checks-default', 'Checks: default', undefined),
  plus: checksProcess('checks-plus', 'Checks: default plus e2e', {
    mode: 'default-plus',
    checkIds: ['test:e2e'],
  }),
  without: checksProcess('checks-without', 'Checks: default without lint', {
    mode: 'select',
    checkIds: ['lint'],
  }),
  only: checksProcess('checks-only', 'Checks: only build and test', {
    mode: 'only',
    checkIds: ['build', 'test'],
  }),
  unknown: checksProcess('checks-unknown', 'Checks: a check the project lacks', {
    mode: 'only',
    checkIds: ['build', 'test:smoke'],
  }),
} as const

/** One process holding a checks step of every kind, for its page. */
export const FAKE_CHECKS_PICKS_PROCESS: ProcessDefinition = process(
  'checks-picks',
  'Checks, picked',
  {
    steps: [
      BUILD,
      { id: 'usual', name: 'Usual checks', kind: 'check' },
      {
        id: 'with-e2e',
        name: 'With e2e',
        kind: 'check',
        checks: { mode: 'default-plus', checkIds: ['test:e2e'] },
      },
      {
        id: 'no-lint',
        name: 'No lint',
        kind: 'check',
        checks: { mode: 'select', checkIds: ['lint'] },
      },
      {
        id: 'just-build',
        name: 'Just build and test',
        kind: 'check',
        checks: { mode: 'only', checkIds: ['build', 'test'] },
      },
      SIGN_OFF,
    ],
  },
)

/** A process that runs, round after round, the process its launch names. */
export const FAKE_REPEAT_PROCESS: ProcessDefinition = process('repeat-named', 'Repeat a process', {
  description: 'Runs the process you name again and again while each round succeeds.',
  inputs: [{ name: 'process', label: 'Process to repeat', kind: 'text', required: true }],
  steps: [
    {
      id: 'round',
      name: 'Round',
      kind: 'process',
      processFromInput: 'process',
      description: 'One run of the process you named.',
    },
    SIGN_OFF,
  ],
  loops: [{ id: 'repeat', from: 'round', to: 'round', when: ['passed'], maxIterations: 100 }],
  defaultSpendUsdCap: 20,
})

/** The same process before its step was switched to the launch's input: it runs a fixed one. */
export const FAKE_REPEAT_FIXED_PROCESS: ProcessDefinition = {
  ...FAKE_REPEAT_PROCESS,
  id: 'repeat-fixed',
  name: 'Repeat a fixed process',
  steps: [{ id: 'round', name: 'Round', kind: 'process', processId: 'check-a-flow' }, SIGN_OFF],
}

const sweep = (id: string, name: string, over: Partial<ProcessDefinition>): ProcessDefinition =>
  process(id, name, {
    inputs: [{ name: 'area', label: 'What to sweep', kind: 'text', required: true }],
    steps: [
      { id: 'sweep', name: 'Sweep', kind: 'agent', agentType: 'developer' },
      { id: 'checks', name: 'Checks', kind: 'check' },
      SIGN_OFF,
    ],
    loops: [{ id: 'retry', from: 'checks', to: 'sweep', when: ['failed'], maxIterations: 50 }],
    ...over,
  })

/** A process whose large loop carries a spend cap. */
export const FAKE_CAPPED_PROCESS = sweep('nightly-sweep', 'Nightly sweep', {
  defaultSpendUsdCap: 15,
})

/** The same large loop with no spend cap: a save is refused. */
export const FAKE_UNCAPPED_PROCESS = sweep('nightly-uncapped', 'Nightly sweep, no cap', {})

/** A small loop with no spend cap, which needs none. */
export const FAKE_SMALL_LOOP_PROCESS = sweep('fix-loop', 'Fix until checks pass', {
  loops: [{ id: 'retry', from: 'checks', to: 'sweep', when: ['failed'], maxIterations: 3 }],
})

/** A one-shot process: started with just a model. */
export const FAKE_ONE_SHOT_PROCESS = process('weekly-notes', 'Weekly notes: sum up', {
  description: 'Reads the week’s notes and writes one page from them.',
  oneShot: true,
})

/** Processes a launch can name, beside the ones above. */
const LAUNCHABLE: ProcessDefinition[] = [
  process('check-a-flow', 'Check a flow', {
    inputs: [{ name: 'focus', label: 'What to check', kind: 'text', required: true }],
  }),
  process('explore', 'Explore a screen', {
    inputs: [{ name: 'screen', label: 'Screen', kind: 'text', required: true }],
  }),
  process('improvement-round', 'Improvement round', {}),
  process('story-build', 'Build a story', {
    steps: [
      {
        id: 'build',
        name: 'Build',
        kind: 'process',
        processId: 'check-a-flow',
        expand: 'features',
      },
    ],
  }),
]

/** The library the step rules' scenes read. */
export const FAKE_ONE_SHOT_PROPOSAL: ProcessProposal = {
  processId: FAKE_ONE_SHOT_PROCESS.id,
  name: FAKE_ONE_SHOT_PROCESS.name,
  description: FAKE_ONE_SHOT_PROCESS.description!,
  oneShot: true,
  steps: [],
}

/** Every process of the project, the ones above. */
export const FAKE_STEP_RULES_LIBRARY: ProcessDefinition[] = [
  ...Object.values(FAKE_CHECKS_PICK_PROCESSES),
  FAKE_CHECKS_PICKS_PROCESS,
  FAKE_REPEAT_PROCESS,
  FAKE_REPEAT_FIXED_PROCESS,
  FAKE_CAPPED_PROCESS,
  FAKE_UNCAPPED_PROCESS,
  FAKE_SMALL_LOOP_PROCESS,
  FAKE_ONE_SHOT_PROCESS,
  ...LAUNCHABLE,
]

const check = (
  id: string,
  kind: ProjectChecksListing['checks'][number]['kind'],
  label: string,
  tier: 'compile' | 'unit' | 'e2e',
): ProjectChecksListing['checks'][number] => ({
  id,
  kind,
  label,
  tier,
  argv: ['npm', 'run', id],
  command: `npm run ${id}`,
  source: 'package.json',
})

/** What the project's scan found to check. */
export const FAKE_STEP_RULES_CHECKS: ProjectChecksListing = {
  ecosystem: 'node',
  checks: [
    check('build', 'build', 'Build', 'compile'),
    check('typecheck', 'typecheck', 'Type check', 'compile'),
    check('lint', 'lint', 'Lint', 'compile'),
    check('test', 'test', 'Unit tests', 'unit'),
    check('test:e2e', 'test', 'End-to-end tests', 'e2e'),
  ],
  hidden: [],
  variants: [],
  notes: [],
  scannedAt: 0,
  head: 'a1b2c3d',
  fingerprint: 'fake',
  lastRuns: [],
  freshness: 'stored',
}

/** What a launch's preview answers for a process of the library, with the project's default caps. */
export function fakeStepRulesPreview(processId: string) {
  const definition = FAKE_STEP_RULES_LIBRARY.find((item) => item.id === processId)
  return {
    proposal: { processId, name: definition?.name ?? processId, steps: [] },
    inputs: definition?.inputs ?? [],
    baseBranches: { current: 'main', preselected: 'main', branches: ['main', 'dev'] },
    defaultCaps: { spendUsdCap: 5, maxIterations: 2 },
  }
}
