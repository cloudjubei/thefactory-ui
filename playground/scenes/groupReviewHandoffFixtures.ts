import { useRef, useState } from 'react'
import {
  type GroupReviewHandoffAction,
  type GroupSignOffState,
  attachmentCitation,
  groupSignOffFilePlaces,
  groupSignOffScreen,
  joinSignOffMessage,
  signOffOutputChips,
  signOffSectionKey,
  splitSignOffMessage,
  withAttachmentCited,
  type GroupSignOffAttachment,
  type GroupSignOffData,
  type GroupSignOffRepo,
  type SignOffAttachmentFlag,
  type SignOffOutputActions,
  type SignOffOutputDraft,
  type UseSignOffFiles,
} from 'thefactory-ui/headless'
import { signOffOutputWithoutFile } from 'thefactory-tools/utils'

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
  {
    name: 'Renewal date proof.pdf',
    mediaType: 'application/pdf',
    projectId: EVIDENCE_PROJECT,
    evidenceId: EVIDENCE_IDS.pdf,
    downloadPath: `/projects/${EVIDENCE_PROJECT}/review-evidence/${EVIDENCE_IDS.pdf}/content?download=true`,
  },
  {
    name: 'Voice note.wav',
    mediaType: 'audio/wav',
    projectId: EVIDENCE_PROJECT,
    evidenceId: EVIDENCE_IDS.audio,
    downloadPath: `/projects/${EVIDENCE_PROJECT}/review-evidence/${EVIDENCE_IDS.audio}/content?download=true`,
  },
  {
    name: 'Notes.md',
    mediaType: 'text/markdown',
    projectId: EVIDENCE_PROJECT,
    evidenceId: EVIDENCE_IDS.notes,
    downloadPath: `/projects/${EVIDENCE_PROJECT}/review-evidence/${EVIDENCE_IDS.notes}/content?download=true`,
  },
]

export const REVIEW_HANDOFF_CASES = [
  'ready',
  'blocked',
  'manual',
  'recording-own',
  'posted-myself',
  'posted-myself-unlinked',
  'mixed',
  'no-pr',
  'sending',
  'failed',
  'repeated-refusal',
  'uncertain',
  'awaiting',
  'merge-myself',
  'partial',
  'closed',
  'completed',
  'attachments',
  'attachments-removed',
  'attachments-removing',
  'attachments-remove-confirm',
  'attachments-flagged',
  'attachments-flagged-editing',
  'attachments-editing',
  'attachments-uncited',
  'attachments-add',
  'attachments-added',
  'ticket-moves',
  'ticket-not-moved',
] as const
export type ReviewHandoffCase = (typeof REVIEW_HANDOFF_CASES)[number]

const OWN_POST_CASES = [
  'ready',
  'manual',
  'failed',
  'repeated-refusal',
] as const satisfies readonly ReviewHandoffCase[]
const OWN_POST_LINK =
  'https://acme.slack.com/archives/C123/p1700000600000200?thread_ts=1700000000.000100&cid=C123'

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
  const mergeMyself = id === 'merge-myself'
  const ownRecorded =
    id === 'posted-myself' ? 'linked' : id === 'posted-myself-unlinked' ? 'unlinked' : undefined
  const after =
    id === 'awaiting' ||
    mergeMyself ||
    id === 'partial' ||
    id === 'closed' ||
    id === 'completed' ||
    Boolean(ownRecorded)
  const firstMerged = after && id !== 'awaiting'
  const observed = (state: 'open' | 'merged' | 'approved' | 'closed') => ({
    state,
    verified: state === 'merged',
    at: 1,
  })
  const onDev = (r: GroupSignOffRepo): GroupSignOffRepo =>
    mergeMyself ? { ...r, baseRef: 'dev' } : r
  const included = onDev(repo('acme-be', { state: 'opened', title: 'PR #481', url: backend }))
  const excluded = repo('acme-docs', { state: 'left-out', leftOut: 'No changes.' })
  const second =
    id === 'mixed'
      ? repo('acme-web', { state: 'to-open' })
      : onDev(repo('acme-web', { state: 'opened', title: 'PR #1207', url: web }))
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
    ...(mergeMyself
      ? { complete: { pullRequests: 2, ticketKeys: ['ENG-214'], moveTo: 'In QA' } }
      : {}),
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
            delivery:
              ownRecorded === 'unlinked'
                ? 'manual-confirmed'
                : after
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
            ...(ownRecorded === 'linked'
              ? {
                  posted: {
                    channel: 'C123',
                    ts: '1700000600.000200',
                    permalink: OWN_POST_LINK,
                    postedAt: '2026-12-11T10:00:00.000Z',
                    byHand: true,
                  },
                }
              : {}),
            ...(id === 'ticket-moves'
              ? { inReviewPlan: { ticketKeys: ['ENG-214'], status: 'In Review' } }
              : {}),
            ...(id === 'ticket-not-moved'
              ? {
                  inReviewPlan: {
                    ticketKeys: ['ENG-214'],
                    warning:
                      'Posting won’t move ENG-214 to in review: the group names no in-review status. Set one on its Tickets tab.',
                  },
                }
              : {}),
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

/** Playground only. A run taken over with Complete reads as the server's: the review set aside, Complete under way. */
function mergingFixture(data: GroupSignOffData): GroupSignOffData {
  const { reviewHandoff: _review, ...rest } = data
  return {
    ...rest,
    canDecide: false,
    ...(data.complete ? { complete: { ...data.complete, completing: true } } : {}),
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
 * Merge it myself, once confirmed, shows the Complete under way.
 * Partial, closed, and completed are separately reloadable server snapshots.
 * Repeated refusal starts on a board that has already re-read the matching failed record.
 */
export function useReviewHandoffDemo(initial: ReviewHandoffCase) {
  const [id, setId] = useState(initial)
  const [pending, setPending] = useState<GroupReviewHandoffAction>()
  const inFlight = useRef(false)
  const [manual, setManual] = useState<'linked' | 'unlinked'>()
  const [merging, setMerging] = useState(false)
  const slack = useSlackMessageDemo(initial)
  const fixed = merging ? mergingFixture(reviewHandoffFixture(id)) : reviewHandoffFixture(id)
  if (manual === 'unlinked' && fixed.reviewHandoff)
    fixed.reviewHandoff.delivery = 'manual-confirmed'
  if (manual === 'linked' && fixed.reviewHandoff) {
    fixed.reviewHandoff.posted = {
      channel: 'C123',
      ts: '1700000600.000200',
      permalink: OWN_POST_LINK,
      postedAt: '2026-12-11T10:00:00.000Z',
      byHand: true,
    }
  }
  const acting = id === 'sending' ? 'send' : id === 'recording-own' ? 'confirm-manual' : pending
  const base = reviewHandoffState(fixed, acting)
  if (id === 'repeated-refusal') {
    base.handoffUnconfirmed = true
    base.handoffRepeatedRefusal = repeatedRefusal
  }
  const withSlack = isAttachmentCase(initial) ? withSlackMessage(fixed, base, slack) : undefined
  const data = withSlack?.data ?? fixed
  const state = withSlack ? { ...withSlack.state, data } : base
  const nameOf = (projectId: string) => projectId
  return {
    data,
    state,
    screen: groupSignOffScreen(data, state, nameOf),
    outputs: signOffOutputChips(data, state, nameOf),
    outputActions: slack.actions,
    ...(withSlack
      ? {
          removeAttachment: slack.removeAttachment,
          ...(slack.confirming ? { removeConfirming: slack.confirming } : {}),
        }
      : {}),
    ...(initial === 'attachments-add' ? { addOpen: true } : {}),
    complete: async () => {
      if (id !== 'merge-myself' || merging) return false
      setMerging(true)
      return true
    },
    deliver: async (action: GroupReviewHandoffAction, link?: string) => {
      if (inFlight.current || !(OWN_POST_CASES as readonly ReviewHandoffCase[]).includes(id))
        return false
      inFlight.current = true
      setPending(action)
      await new Promise<void>((resolve) => setTimeout(resolve, 900))
      if (action === 'confirm-manual') setManual(link?.trim() ? 'linked' : 'unlinked')
      setId(id === 'ready' && action === 'send' ? 'failed' : 'awaiting')
      setPending(undefined)
      inFlight.current = false
      return id !== 'ready' || action !== 'send'
    },
  }
}

const SLACK = 'Slack Message'
const SLACK_PROJECT = 'acme-be'
const SLACK_KEY = signOffSectionKey(SLACK, SLACK_PROJECT)
const SHOT_CITED = `\`&${EVIDENCE_PROJECT}/evidence/${EVIDENCE_IDS.shot}\``
const WALK_CITED = `\`&${EVIDENCE_PROJECT}/evidence/${EVIDENCE_IDS.recording}\``
const SHOT_FILE = HANDOFF_ATTACHMENTS[0]!
const WALK_FILE = HANDOFF_ATTACHMENTS[1]!

const ATTACHMENT_CASES = [
  'attachments',
  'attachments-removed',
  'attachments-removing',
  'attachments-remove-confirm',
  'attachments-flagged',
  'attachments-flagged-editing',
  'attachments-editing',
  'attachments-uncited',
  'attachments-add',
  'attachments-added',
] as const satisfies readonly ReviewHandoffCase[]

const isAttachmentCase = (id: ReviewHandoffCase) =>
  (ATTACHMENT_CASES as readonly ReviewHandoffCase[]).includes(id)

const cite = (evidenceId: string) => `\`&${EVIDENCE_PROJECT}/evidence/${evidenceId}\``

/**
 * The shared Slack Message as filed: the screenshot cited in a sentence, the
 * walkthrough on a line of its own, and a PDF, a voice note and notes.
 */
const SLACK_TEXT = `ENG-214 · Renewal date on the plan page is ready for review.

Backend: ${backend}
Web: ${web}
Walkthrough: https://loom.example/share/renewal

*Proof:*
The plan page before and after, with its renewal date ${SHOT_CITED}
• ${WALK_CITED}
• ${cite(EVIDENCE_IDS.pdf)} ${cite(EVIDENCE_IDS.audio)} ${cite(EVIDENCE_IDS.notes)}`

/** A file as an output names it: by its id, and by its name in backticks. */
const named = (file: { evidenceId: string; name: string }) => ({
  evidenceId: file.evidenceId,
  names: [file.name],
})

/** The text with one file taken out, and each line that keeps words after losing it. */
const without = (text: string, file: { evidenceId: string; name: string }) =>
  signOffOutputWithoutFile(text, named(file))

/** The words as they go out: each citation dropped, a line left with none dropped too. */
const postedText = (text: string) =>
  HANDOFF_ATTACHMENTS.reduce((left, file) => without(left, file).text, text)

/** What the post attaches: each file its words cite. */
const attachedTo = (text: string) =>
  HANDOFF_ATTACHMENTS.filter((file) => text.includes(`/evidence/${file.evidenceId}`))

const FLAGGED = without(SLACK_TEXT, SHOT_FILE)

/** The person's own Proof words, the two items they kept left in the block: neither cited in the words. */
const UNCITED_TEXT = joinSignOffMessage(
  `${splitSignOffMessage(SLACK_TEXT).words.split('*Proof:*')[0]}*Proof:*\nLoom + screenshots showing the plan page before and after.`,
  [attachmentCitation(SHOT_FILE), attachmentCitation(WALK_FILE)],
)

/** Only the screenshot attached: the rest is filed, for Add to offer. */
const ADD_TEXT = HANDOFF_ATTACHMENTS.slice(1).reduce(
  (left, file) => without(left, file).text,
  SLACK_TEXT,
)

/** Playground only. Add's own file from the disk: its button shows, and nothing is filed. */
export const HANDOFF_UPLOAD: {
  places: ReturnType<typeof groupSignOffFilePlaces>
  files: UseSignOffFiles
} = {
  places: groupSignOffFilePlaces('review-handoff', [
    { legId: 'acme-be', name: 'acme-be', runId: 'run-be' },
  ]),
  files: { adding: null, error: null, added: [], add: async () => undefined },
}

/** Everything filed for the work, as the sign-off lists it: what Add offers what is not attached from. */
const FILED: GroupSignOffAttachment[] = HANDOFF_ATTACHMENTS.map((file) => ({
  ...file,
  kind: file.mediaType.startsWith('image/')
    ? 'screenshot'
    : file.mediaType.startsWith('video/')
      ? 'recording'
      : 'file',
}))

/**
 * Where each attachments case starts: the message filed, the edit already open
 * on it, the files left out of the sign-off and the lines still speaking of
 * them, the file whose removal the host has not answered yet, and the one
 * whose Remove is being confirmed.
 */
function attachmentStart(id: ReviewHandoffCase): {
  text: string
  draft?: SignOffOutputDraft
  flags?: SignOffAttachmentFlag[]
  leftOut?: string[]
  removing?: string[]
  confirming?: string
} {
  if (id === 'attachments-removed') {
    return { text: without(SLACK_TEXT, WALK_FILE).text, leftOut: [WALK_FILE.evidenceId] }
  }
  if (id === 'attachments-removing') {
    return { text: SLACK_TEXT, removing: [WALK_FILE.evidenceId] }
  }
  if (id === 'attachments-remove-confirm') {
    return { text: SLACK_TEXT, confirming: SHOT_FILE.evidenceId }
  }
  if (id === 'attachments-flagged') {
    return {
      text: FLAGGED.text,
      flags: [{ name: SHOT_FILE.name, lines: FLAGGED.flagged }],
      leftOut: [SHOT_FILE.evidenceId],
    }
  }
  if (id === 'attachments-flagged-editing') {
    return {
      text: FLAGGED.text,
      draft: { text: FLAGGED.text, baseEvidenceId: 'slack-1' },
      flags: [{ name: SHOT_FILE.name, lines: FLAGGED.flagged }],
      leftOut: [SHOT_FILE.evidenceId],
    }
  }
  if (id === 'attachments-editing') {
    return { text: SLACK_TEXT, draft: { text: SLACK_TEXT, baseEvidenceId: 'slack-1' } }
  }
  if (id === 'attachments-uncited') return { text: UNCITED_TEXT }
  if (id === 'attachments-add') return { text: ADD_TEXT }
  if (id === 'attachments-added') {
    return { text: withAttachmentCited(ADD_TEXT, attachmentCitation(HANDOFF_ATTACHMENTS[2]!)) }
  }
  return { text: SLACK_TEXT }
}

/**
 * Playground only. The shared Slack Message of an attachments case, edited in
 * the page: saving an edit or attaching files a new version, and Remove on an
 * attachment — confirmed — leaves it out of the sign-off: gone at once from the
 * list and the preview, its citations dropped from the message and the open
 * edit, each line still speaking of it flagged until the message is saved. The
 * hand-off's words and attachments follow, as the server's would.
 */
function useSlackMessageDemo(id: ReviewHandoffCase) {
  const start = attachmentStart(id)
  const [leftOut, setLeftOut] = useState<readonly string[]>(start.leftOut ?? [])
  const [removing, setRemoving] = useState<readonly string[]>(start.removing ?? [])
  const [flags, setFlags] = useState<readonly SignOffAttachmentFlag[]>(start.flags ?? [])
  const [doc, setDocState] = useState({ evidenceId: 'slack-1', text: start.text })
  const filed = useRef(doc)
  const setDoc = (next: (now: typeof doc) => typeof doc) => {
    filed.current = next(filed.current)
    setDocState(filed.current)
  }
  const [draft, setDraftState] = useState<SignOffOutputDraft | undefined>(start.draft)
  const [saving, setSaving] = useState(false)
  const latest = useRef(start.draft)
  const setDraft = (
    next: (now: SignOffOutputDraft | undefined) => SignOffOutputDraft | undefined,
  ) => {
    latest.current = next(latest.current)
    setDraftState(latest.current)
  }
  const actions: SignOffOutputActions = {
    startEdit: () =>
      setDraft(
        (now) => now ?? { text: filed.current.text, baseEvidenceId: filed.current.evidenceId },
      ),
    changeDraft: (_key, text) => setDraft((now) => (now ? { ...now, text } : now)),
    cancelEdit: () => setDraft(() => undefined),
    saveDraft: async () => {
      const edit = latest.current
      if (!edit) return false
      setSaving(true)
      await new Promise<void>((resolve) => setTimeout(resolve, 500))
      setDoc((now) => ({ evidenceId: `${now.evidenceId}+`, text: edit.text }))
      setDraft(() => undefined)
      setFlags([])
      setSaving(false)
      return true
    },
    keepEdit: async () => false,
    rewrite: async () => false,
  }
  const removeAttachment = async (evidenceId: string) => {
    const file = HANDOFF_ATTACHMENTS.find((f) => f.evidenceId === evidenceId)
    if (!file || removing.includes(evidenceId) || leftOut.includes(evidenceId)) return false
    const open = latest.current
    const left = without(open?.text ?? filed.current.text, file)
    if (open) setDraft((now) => (now ? { ...now, text: without(now.text, file).text } : now))
    if (left.flagged.length > 0)
      setFlags((now) => [...now, { name: file.name, lines: left.flagged }])
    setRemoving((now) => [...now, evidenceId])
    await new Promise<void>((resolve) => setTimeout(resolve, 700))
    setDoc((now) => {
      const dropped = without(now.text, file).text
      return dropped === now.text ? now : { evidenceId: `${now.evidenceId}+`, text: dropped }
    })
    setLeftOut((now) => [...now, evidenceId])
    setRemoving((now) => now.filter((id) => id !== evidenceId))
    return true
  }
  return {
    doc,
    draft,
    saving,
    actions,
    flags,
    leftOut,
    removing,
    removeAttachment,
    ...(start.confirming ? { confirming: start.confirming } : {}),
  }
}

/** An attachments case's sign-off: the shared Slack Message as its output, its hand-off following it. */
function withSlackMessage(
  data: GroupSignOffData,
  state: GroupSignOffState,
  slack: ReturnType<typeof useSlackMessageDemo>,
): { data: GroupSignOffData; state: GroupSignOffState } {
  const handoff = data.reviewHandoff
  const attached = attachedTo(slack.doc.text)
  return {
    data: {
      ...data,
      attachments: FILED.filter((file) => !slack.leftOut.includes(file.evidenceId)),
      canEditOutputs: true,
      outputs: [
        {
          label: SLACK,
          perRepo: false,
          sections: [{ projectId: SLACK_PROJECT, evidenceId: slack.doc.evidenceId }],
        },
      ],
      ...(handoff
        ? {
            reviewHandoff: {
              ...handoff,
              label: SLACK,
              text: postedText(slack.doc.text),
              attachments: attached,
            },
          }
        : {}),
    },
    state: {
      ...state,
      documents: {
        [slack.doc.evidenceId]: {
          evidenceId: slack.doc.evidenceId,
          projectId: SLACK_PROJECT,
          label: SLACK,
          text: slack.doc.text,
          editable: true,
        },
      },
      drafts: slack.draft ? { [SLACK_KEY]: slack.draft } : {},
      saving: slack.saving ? [SLACK_KEY] : [],
      attachmentFlags: slack.flags.length > 0 ? { [SLACK_KEY]: slack.flags } : {},
      removingAttachments: slack.removing,
    },
  }
}
