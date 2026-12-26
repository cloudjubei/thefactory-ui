import type { RunDiagnostics } from 'thefactory-tools/types'

import type { FixtureRoutes } from './onFixtures'

export const RUN_DIAGNOSTICS_RUN_ID = 'run-diagnostics'

const AT = Date.UTC(2026, 11, 20, 9, 30)

/** A run's flight recorder with an event of every level. */
const RUN_DIAGNOSTICS = {
  runId: RUN_DIAGNOSTICS_RUN_ID,
  events: [
    { at: AT, level: 'info', phase: 'launch', message: 'Started on the project’s usual agent.' },
    {
      at: AT + 60_000,
      level: 'warn',
      phase: 'preflight',
      message: 'The checkout has two changed files; they are left out.',
      data: { files: ['README.md', 'docs/notes.md'] },
    },
    { at: AT + 9 * 60_000, level: 'info', phase: 'step', message: '“Implement” passed.' },
    {
      at: AT + 12 * 60_000,
      level: 'error',
      phase: 'step',
      message: '“Checks” failed: 2 of 418 tests.',
      data: { failed: 2, total: 418 },
    },
  ],
} as unknown as RunDiagnostics

export const RUN_DIAGNOSTICS_ROUTES: FixtureRoutes = {
  '/api/v1/process-runs/{runId}/diagnostics': () => RUN_DIAGNOSTICS,
}
