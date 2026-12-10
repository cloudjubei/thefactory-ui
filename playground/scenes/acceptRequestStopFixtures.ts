import type { FeatureRequest, ProcessRun } from 'thefactory-tools/types'
import { processRunAttentionSections } from 'thefactory-ui/headless'
import { upsertFeatureRequest } from '../../src/headless/hooks/featureRequestsStore'

/** The scene's clock. */
export const ACCEPT_REQUEST_NOW = Date.parse('2026-12-05T16:00:00Z')

const PARKED_AT = ACCEPT_REQUEST_NOW - 3 * 60 * 60_000

/** The request the run's manager held its stop on: sent to shop-api, which accepts by hand. */
export const ACCEPT_REQUEST: FeatureRequest = {
  id: 'fr-export-api-reports',
  title: 'Export API for reports',
  summary: 'An endpoint that streams a report as CSV, so the web app can offer Download.',
  doneWhen: [{ text: 'GET /reports/:id/export streams CSV' }],
  targetProjectId: 'shop-api',
  requestedBy: {
    fromProjectId: 'shop-web',
    fromChatContext: { type: 'PROJECT', projectId: 'shop-web' },
  },
  acceptance: 'manual',
  status: 'pending',
  createdAt: '2026-12-05T12:30:00.000Z',
  updatedAt: '2026-12-05T12:30:00.000Z',
}

upsertFeatureRequest(ACCEPT_REQUEST)

const run = (id: string, title: string, over: Partial<ProcessRun>): ProcessRun => ({
  id,
  projectId: 'shop-web',
  scope: { kind: 'project', projectId: 'shop-web' },
  title,
  status: 'running',
  loopCounts: {},
  ledger: [],
  startedAt: PARKED_AT - 40 * 60_000,
  updatedAt: PARKED_AT,
  workBranch: { name: `factory/${id}`, baseRef: 'main', baseSha: '0'.repeat(40) },
  plan: {
    definitionId: 'story',
    definitionScope: 'global',
    definitionVersion: 1,
    name: 'Story',
    steps: [
      { id: 'implement', name: 'Implement', kind: 'agent', agentType: 'developer' },
      { id: 'checks', name: 'Checks', kind: 'check' },
      { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
    ],
    loops: [],
    frozenAt: 0,
  },
  ...over,
})

/** A run whose manager held its stop on a request, then let the hold go: the request waits on a person to accept it. */
const heldOnRequest = (requestId: string): ProcessRun =>
  run('run-report-download', 'Download a report as CSV', {
    status: 'parked',
    park: {
      reason: 'step-waiting',
      stepId: 'implement',
      message: 'The developer is blocked',
      parkedAt: PARKED_AT,
      ask: {
        kind: 'blocker',
        agent: 'developer',
        title: 'The developer is blocked',
        detail: 'Needs the report export endpoint from shop-api.',
      },
    },
    manager: {
      releasedHold: {
        runId: 'run-report-download',
        parkedAt: PARKED_AT,
        dependsOn: { kind: 'feature-request', requestId, projectId: 'shop-api' },
        resume: 'resolved',
        stuck: 'with-person',
        releasedAt: PARKED_AT + 60_000,
      },
    } as ProcessRun['manager'],
  })

/** Another stop beside it, for contrast: a question the person answers in place. */
const QUESTION = run('run-empty-state', 'Empty state for the reports list', {
  status: 'parked',
  park: {
    reason: 'step-waiting',
    stepId: 'implement',
    message: 'The developer has a question',
    parkedAt: PARKED_AT,
    ask: {
      kind: 'question',
      agent: 'developer',
      title: 'The developer has a question',
      detail: 'Should the empty state offer “Create a report”?',
    },
  },
})

/** The Needs you section with the request's title read from the request feed. */
export const ACCEPT_REQUEST_SECTIONS = processRunAttentionSections(
  [heldOnRequest(ACCEPT_REQUEST.id), QUESTION],
  ACCEPT_REQUEST_NOW,
)

/** The same before the request is read: it still says what to accept, and where. */
export const ACCEPT_REQUEST_UNREAD_SECTIONS = processRunAttentionSections(
  [heldOnRequest('fr-not-read-yet'), QUESTION],
  ACCEPT_REQUEST_NOW,
)
