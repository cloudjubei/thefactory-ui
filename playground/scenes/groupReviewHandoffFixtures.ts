import { useRef, useState } from 'react'
import {
  type GroupReviewHandoffAction,
  type GroupSignOffState,
  groupSignOffScreen,
  type GroupSignOffData,
  type GroupSignOffRepo,
} from 'thefactory-ui/headless'

import { EVIDENCE_IDS, EVIDENCE_PROJECT } from './evidenceLinksFixtures'

/** What the hand-off goes out with: a screenshot and a walkthrough, each a filed item its chip opens. */
const HANDOFF_ATTACHMENTS = [
  {
    name: 'Plan page — renewal date, AFTER.png',
    mediaType: 'image/png',
    projectId: EVIDENCE_PROJECT,
    evidenceId: EVIDENCE_IDS.shot,
    downloadPath: `/projects/${EVIDENCE_PROJECT}/review-evidence/${EVIDENCE_IDS.shot}/content?download=true`,
  },
  {
    name: 'Walkthrough — renewal date.webm',
    mediaType: 'video/webm',
    projectId: EVIDENCE_PROJECT,
    evidenceId: EVIDENCE_IDS.recording,
    downloadPath: `/projects/${EVIDENCE_PROJECT}/review-evidence/${EVIDENCE_IDS.recording}/content?download=true`,
  },
]

export const REVIEW_HANDOFF_CASES = [
  'ready',
  'blocked',
  'manual',
  'mixed',
  'no-pr',
  'sending',
  'failed',
  'repeated-refusal',
  'uncertain',
  'awaiting',
  'partial',
  'closed',
  'completed',
] as const
export type ReviewHandoffCase = (typeof REVIEW_HANDOFF_CASES)[number]

const repeatedRefusal = 'Slack did not post the update (Slack chat.postMessage: not_in_channel).'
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
  const after = id === 'awaiting' || id === 'partial' || id === 'closed' || id === 'completed'
  const firstMerged = after && id !== 'awaiting'
  const observed = (state: 'open' | 'merged' | 'approved' | 'closed') => ({
    state,
    verified: state === 'merged',
    at: 1,
  })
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
    status: id === 'completed' ? 'succeeded' : 'parked',
    canDecide: !after,
    canRetry: false,
    canEditOutputs: !after,
    tickets: [{ provider: 'jira', externalId: 'ENG-214', title: 'Renewal date on the plan page' }],
    repos: id === 'no-pr' ? [excluded] : [included, second, excluded],
    outputs: [],
    goingLive: { steps: [], words: id === 'no-pr' ? '' : 'Merge acme-be first, then acme-web.' },
    recordingRequired: true,
    recording: {
      script: [],
      extras: [],
      videos: [],
      ...(!blocked ? { primary: 'https://loom.example/share/renewal' } : {}),
    },
    canRevive: false,
    attachments: [],
    leftForYou: { needsYou: 0, followUps: 0, changes: 0, clean: true },
    ...(id === 'mixed' || id === 'no-pr'
      ? {}
      : {
          reviewHandoff: {
            offered: true,
            text,
            attachments: HANDOFF_ATTACHMENTS,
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
            delivery: after
              ? 'posted'
              : blocked
                ? 'blocked'
                : id === 'manual'
                  ? 'manual-only'
                  : id === 'repeated-refusal'
                    ? 'failed'
                    : id === 'failed' || id === 'uncertain'
                      ? id
                      : 'ready',
            ...(id === 'repeated-refusal' ? { deliveryDetail: repeatedRefusal } : {}),
            ...(id === 'failed' ? { deliveryDetail: 'Slack rejected the request.' } : {}),
            ...(after
              ? {
                  review: {
                    id: 'review',
                    by: 'person',
                    at: 1,
                    status: id === 'completed' ? 'complete' : 'awaiting-review',
                    held: {},
                    legs: {
                      'acme-be': {
                        role: 'required',
                        pullRequest: { url: backend, number: 481, provider: 'github' },
                      },
                      'acme-web': {
                        role: 'required',
                        pullRequest: { url: web, number: 1207, provider: 'github' },
                      },
                      'acme-docs': { role: 'excluded', reason: 'No changes.' },
                    },
                    observations: {
                      'acme-be': observed(firstMerged ? 'merged' : 'open'),
                      'acme-web': observed(
                        id === 'completed'
                          ? 'merged'
                          : id === 'closed'
                            ? 'closed'
                            : id === 'partial'
                              ? 'approved'
                              : 'open',
                      ),
                    },
                  },
                }
              : {}),
          },
        }),
  }
}

export function reviewHandoffState(
  data: GroupSignOffData,
  acting: GroupSignOffState['acting'],
): GroupSignOffState {
  return {
    data,
    readError: null,
    acting,
    actionError: null,
    documents: {},
    documentErrors: {},
    drafts: {},
    saving: [],
    testDetails: {},
    rewriting: [],
    rewriteErrors: {},
    fetches: {},
    recordingBusy: undefined,
    recordingError: null,
  }
}

/** Playground only. Each selected case represents a fresh read of a fixed server view.
 * Ready settles to a definite failure; Retry and manual confirmation settle to awaiting review.
 * Partial, closed, and completed are separately reloadable server snapshots.
 * Repeated refusal starts on a board that has already re-read the matching failed record.
 */
export function useReviewHandoffDemo(initial: ReviewHandoffCase) {
  const [id, setId] = useState(initial)
  const [pending, setPending] = useState<GroupReviewHandoffAction>()
  const inFlight = useRef(false)
  const [manual, setManual] = useState(false)
  const data = reviewHandoffFixture(id)
  if (manual && data.reviewHandoff) data.reviewHandoff.delivery = 'manual-confirmed'
  const acting = id === 'sending' ? 'send' : pending
  const state = reviewHandoffState(data, acting)
  if (id === 'repeated-refusal') {
    state.handoffUnconfirmed = true
    state.handoffRepeatedRefusal = repeatedRefusal
  }
  return {
    data,
    state,
    screen: groupSignOffScreen(data, state, (projectId) => projectId),
    deliver: async (action: GroupReviewHandoffAction) => {
      if (inFlight.current || !['ready', 'manual', 'failed', 'repeated-refusal'].includes(id))
        return false
      inFlight.current = true
      setPending(action)
      await new Promise<void>((resolve) => setTimeout(resolve, 900))
      if (action === 'confirm-manual') setManual(true)
      setId(id === 'ready' ? 'failed' : 'awaiting')
      setPending(undefined)
      inFlight.current = false
      return id !== 'ready'
    },
  }
}
