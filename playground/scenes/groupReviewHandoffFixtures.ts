import {
  groupSignOffScreen,
  type GroupSignOffData,
  type GroupSignOffRepo,
} from 'thefactory-ui/headless'

export const REVIEW_HANDOFF_CASES = ['ready', 'blocked', 'manual', 'mixed', 'no-pr'] as const
export type ReviewHandoffCase = (typeof REVIEW_HANDOFF_CASES)[number]

const backend = 'https://github.com/acme/acme-be/pull/481'
const web = 'https://github.com/acme/acme-web/pull/1207'

function repo(projectId: string, pullRequest: GroupSignOffRepo['pullRequest']): GroupSignOffRepo {
  return {
    legId: projectId,
    projectId,
    title: projectId,
    status: pullRequest.state === 'left-out' ? 'skipped' : 'at-sign-off',
    evidence: [],
    pullRequest,
    leftForYou: { needsYou: 0, followUps: 0, changes: 0 },
  }
}

/** Each case stays settled on its selected server view, independently of copy or dialog actions. */
export function reviewHandoffFixture(id: ReviewHandoffCase): GroupSignOffData {
  const blocked = id === 'blocked'
  const included = repo('acme-be', { state: 'opened', title: 'PR #481', url: backend })
  const excluded = repo('acme-docs', { state: 'left-out', leftOut: 'No changes.' })
  const second =
    id === 'mixed'
      ? repo('acme-web', { state: 'to-open' })
      : repo('acme-web', { state: 'opened', title: 'PR #1207', url: web })
  const text = `ENG-214 · Renewal date on the plan page is ready for review.\n\nBackend: ${backend}\nWeb: ${blocked ? '[missing link]' : web}\nWalkthrough: ${blocked ? '{{loom}}' : 'https://loom.example/share/renewal'}\n\nMerge the backend first, then the web.`
  return {
    groupRunId: 'review-handoff',
    title: 'Renewal date on the plan page',
    status: 'parked',
    canDecide: true,
    canRetry: false,
    canEditOutputs: true,
    tickets: [{ provider: 'jira', externalId: 'ENG-214', title: 'Renewal date on the plan page' }],
    repos: id === 'no-pr' ? [excluded] : [included, second, excluded],
    outputs: [],
    goingLive: { steps: [], words: id === 'no-pr' ? '' : 'Merge acme-be first, then acme-web.' },
    walkthrough: [],
    attachments: [],
    leftForYou: { needsYou: 0, followUps: 0, changes: 0, clean: true },
    ...(id === 'mixed' || id === 'no-pr'
      ? {}
      : {
          reviewHandoff: {
            offered: true,
            text,
            channel: {
              kind: 'thread',
              name: 'eng-reviews',
              permalink: 'https://acme.slack.com/archives/C123/p123',
            },
            problems: blocked
              ? [
                  'Include the acme-web pull request link before sending.',
                  'Add the walkthrough link ({{loom}}) before sending.',
                ]
              : [],
            delivery: blocked ? 'blocked' : id === 'manual' ? 'manual-only' : 'ready',
          },
        }),
  }
}

export function reviewHandoffScreen(id: ReviewHandoffCase) {
  const data = reviewHandoffFixture(id)
  return groupSignOffScreen(
    data,
    {
      data,
      readError: null,
      acting: undefined,
      actionError: null,
      documents: {},
      documentErrors: {},
      drafts: {},
      saving: [],
      testDetails: {},
      rewriting: [],
      rewriteErrors: {},
      fetches: {},
    },
    (projectId) => projectId,
  )
}
