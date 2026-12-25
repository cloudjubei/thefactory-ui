import type { ProcessRun } from 'thefactory-tools/types'
import {
  fakeRepoUnchangedIntegrationOptions,
  fakeRepoUnchangedRun,
} from '../../src/fakeBackend/fixtures/repoUnchangedRun'
import { fakeVariantEvidence } from '../../src/fakeBackend/fixtures/variantRun'
import { MANAGER_PICK_RUN } from '../scenes/managerPickFixtures'
import { FixtureRefusal, type FixtureRoutes } from '../scenes/onFixtures'

/** What the manager's first answer carries. */
export const PRESSED_NOTE = 'Run one export test first.'

/** Out of turns, handed over with one answer that carries words beside the stop's own of the same choice. */
export const STOPPED_RUN = {
  ...MANAGER_PICK_RUN,
  manager: {
    questions: 1,
    turnCosts: [],
    escalation: {
      runId: MANAGER_PICK_RUN.id,
      parkedAt: MANAGER_PICK_RUN.park!.parkedAt,
      at: 6,
      signature: 'pressed',
      why: 'person',
      what: 'Raise it?',
      found: '',
      tried: [],
      recommendation: 'Raise it.',
      recommendedChoice: 'retry',
      answers: [{ choice: 'retry', note: PRESSED_NOTE }],
    },
  },
} as unknown as ProcessRun

/** A sign-off with no story, waiting to be decided. */
export const SIGN_OFF_RUN = fakeRepoUnchangedRun('repo-free')

/** Why the host refuses an answer given for a stop the run has left. */
export const STALE_ANSWER = 'The run is at another stop now, so your answer was not used.'

/**
 * The reads of a run's page whose answer came too late, while the run is at
 * `next`: the refusal answers it, or, `silent`, only reading it again does.
 */
export const staleRoutes = (
  run: ProcessRun,
  next: ProcessRun,
  sent: (body: unknown) => void,
  silent = false,
): FixtureRoutes => {
  let shown = run
  return {
    ...pipelineRoutes(run, sent),
    '/api/v1/process-runs/{runId}': () => shown,
    'POST /api/v1/process-runs/{runId}/resume': (_, __, body) => {
      sent(body)
      if (silent) shown = next
      throw new FixtureRefusal(409, {
        error: STALE_ANSWER,
        code: 'stop-moved-on',
        ...(silent ? {} : { run: next }),
      })
    },
  }
}

/** The reads of a run's page; an answer sent is told to `sent` and never answered. */
export const pipelineRoutes = (run: ProcessRun, sent: (body: unknown) => void): FixtureRoutes => ({
  '/api/v1/process-runs/{runId}': () => run,
  '/api/v1/process-runs/{runId}/evidence': () => fakeVariantEvidence('done'),
  '/api/v1/process-runs/{runId}/integration-options': () =>
    fakeRepoUnchangedIntegrationOptions('repo-free'),
  'POST /api/v1/process-runs/{runId}/resume': (_, __, body) => {
    sent(body)
    return new Promise(() => {})
  },
  'POST /api/v1/projects/{projectId}/review-evidence/texts': () => [],
  '/api/v1/process-runs/{runId}/ticket-post': () => ({ tickets: [] }),
  '/api/v1/process-runs/{runId}/diagnostics': () => ({}),
  '/api/v1/process-runs/{runId}/cleanup': () => ({ items: [], off: false }),
})
