import type {
  DeploymentRecipe,
  DeploymentRun,
  DeploymentStep,
  DeploymentStepAttempt,
  DeploymentStepStatus,
} from 'thefactory-tools/types'

export const T0 = Date.UTC(2026, 10, 30, 9, 0, 0)

export const OSC_STEPS: DeploymentStep[] = [
  { id: 'checkout-dev', kind: 'checkout', branch: 'dev' },
  {
    id: 'slack-tests',
    kind: 'command',
    label: 'Prepare Slack tests',
    command: 'npm run prepare_slack_tests',
    optional: true,
    fixWithAgent: true,
  },
  { id: 'release', kind: 'command', command: 'npm run release:prepare' },
  { id: 'commit', kind: 'commit', message: 'Release v{file:VERSION}' },
  { id: 'push-dev', kind: 'push', branch: 'dev', confirm: true },
  { id: 'ci-dev', kind: 'wait-ci', branch: 'dev' },
  { id: 'merge-staging', kind: 'merge', from: 'dev', branch: 'staging', confirm: true },
  { id: 'ci-staging', kind: 'wait-ci', branch: 'staging' },
]

export const OSC_RECIPE: DeploymentRecipe = { version: 1, steps: OSC_STEPS, updatedAt: T0 }

export const ONE_STEP_RECIPE: DeploymentRecipe = {
  version: 1,
  steps: [{ id: 'deploy', kind: 'command', command: 'npm run deploy', folder: '/srv/hosting' }],
  updatedAt: T0,
}

/** A recipe that builds a package, publishes it to npm, then moves the projects that use it. */
export const NPM_STEPS: DeploymentStep[] = [
  { id: 'checkout', kind: 'checkout', branch: 'main' },
  { id: 'build', kind: 'command', command: 'npm run build' },
  { id: 'publish', kind: 'publish-npm' },
  { id: 'bump', kind: 'bump-dependents', branch: 'dev' },
]

export const NPM_RECIPE: DeploymentRecipe = { version: 1, steps: NPM_STEPS, updatedAt: T0 }

const attempt = (over: Partial<DeploymentStepAttempt> = {}): DeploymentStepAttempt => ({
  startedAt: T0,
  endedAt: T0 + 65_000,
  logBytes: 120,
  ...over,
})

/**
 * A run of `recipe` at `cursor`: every step before it passed, the one at it in
 * `atStatus`, the rest pending.
 */
export function runAt(
  cursor: number,
  atStatus: DeploymentStepStatus,
  over: Partial<DeploymentRun> = {},
  recipe: DeploymentRecipe = OSC_RECIPE,
): DeploymentRun {
  const steps = Object.fromEntries(
    recipe.steps.map((s, i) => {
      if (i < cursor)
        return [s.id, { status: 'passed' as const, attempts: [attempt({ sha: 'a'.repeat(40) })] }]
      if (i === cursor) {
        const ended = atStatus === 'failed' || atStatus === 'passed'
        return [
          s.id,
          {
            status: atStatus,
            attempts:
              atStatus === 'pending'
                ? []
                : [
                    attempt({
                      ...(ended ? { error: 'Tests: 4 failing' } : { endedAt: undefined }),
                    }),
                  ],
          },
        ]
      }
      return [s.id, { status: 'pending' as const, attempts: [] }]
    }),
  )
  return {
    id: 'run-1',
    projectId: 'compass-be',
    title: 'compass-be',
    recipe,
    skippedStepIds: [],
    status: 'running',
    cursor,
    steps,
    decisions: [{ action: 'start', decidedBy: 'person', decidedVia: 'web', at: T0 }],
    createdAt: T0,
    updatedAt: T0 + 1000,
    ...over,
  }
}
