import { groupSignOffWaitLine } from './processRunWait'
import type {
  ProcessParkChoice,
  SignOffOutputCitedFile,
  SignOffOutputTestDetail,
} from 'thefactory-tools/types'
import { signOffOutputWithoutFile } from 'thefactory-tools/utils'

import {
  GROUP_HANDOFF_MERGE_TEXT,
  GROUP_REVIEW_HANDOFF_TEXT as handoffText,
  GROUP_SIGN_OFF_ATTACHMENT_KINDS,
  GROUP_SIGN_OFF_CHOICE_TEXT,
  GROUP_SIGN_OFF_COMPLETE_TEXT,
  GROUP_SIGN_OFF_ENDED_STATUSES,
  GROUP_SIGN_OFF_PR_BADGE,
  GROUP_SIGN_OFF_PR_TEXT,
  GROUP_SIGN_OFF_TEXT,
  SIGN_OFF_OUTPUT_MAX_CHARS,
  SIGN_OFF_OUTPUT_TEXT,
} from './groupSignOffConstants'
import { ticketPostView } from './ticketPost'
import { ticketUpdateCardFile } from './ticketUpdateFile'
import { ticketUpdateInReviewPlanView } from './ticketUpdateInReviewPlan'
import { TICKET_UPDATE_COPY } from './ticketUpdateConstants'
import {
  SIGN_OFF_OUTPUT_TEST_DETAIL_LABELS,
  SIGN_OFF_OUTPUT_TEST_DETAILS,
} from './signOffOutputSettingsConstants'
import type {
  GroupReviewHandoff,
  GroupReviewHandoffView,
  GroupSignOffAttachment,
  GroupSignOffAttachmentRow,
  GroupSignOffComplete,
  GroupSignOffCompleteHold,
  GroupSignOffData,
  GroupSignOffPhase,
  GroupSignOffPullRequestState,
  GroupSignOffLayout,
  GroupSignOffMergeMyself,
  GroupSignOffRepo,
  GroupSignOffRepoRow,
  GroupSignOffRepoRowsPlace,
  GroupSignOffScreen,
  GroupSignOffState,
  SignOffOutputChipView,
  SignOffOutputDocument,
  SignOffOutputDraft,
  SignOffOutputDraftView,
  SignOffOutputSectionView,
  SignOffOutputsData,
  SignOffOutputsState,
  SignOffOutputsHeld,
  SignOffOutputTestsView,
  SignOffTextSegment,
} from './groupSignOffTypes'
import { ticketLink, ticketRefChipView } from './groupTickets'
import { groupSignOffRecording } from './groupRecording'
import { processParkAnswersView } from './processParkAnswers'
import type { ParkAnswerHolds, ParkAnswersView } from './processParkAnswersTypes'
import { fileNameSlug } from './reviewEvidenceView'
import { signOffApproveHolds, signOffBaseStandingRow } from './signOffBaseStanding'

type NameOf = (projectId: string) => string

const SUBMITTED_STATES: readonly GroupSignOffPullRequestState[] = [
  'opening',
  'opened',
  'failed',
  'by-hand',
  'merged',
]
const ASKED_OF_A_PERSON: readonly GroupSignOffPullRequestState[] = ['opened', 'by-hand', 'failed']
const PLACEHOLDER = /\{\{[^{}\n]*\}\}/g
const EXTENSION = /\.[a-z0-9]{1,5}$/i
const SECTION_KEY_GAP = '\u0000'

/** The key an edit and its errors are kept under: stable while the document's version changes. */
export const signOffSectionKey = (label: string, projectId: string): string =>
  `${label}${SECTION_KEY_GAP}${projectId}`

/** Where a group run's one sign-off stands. Pure. */
export function groupSignOffPhase(data: GroupSignOffData): GroupSignOffPhase {
  const handoff = data.reviewHandoff
  if (
    handoff?.review ||
    handoff?.delivery === 'posted' ||
    handoff?.delivery === 'manual-confirmed'
  ) {
    return 'review-handoff'
  }
  if (data.complete?.completing && !handoff?.offered) return 'completing'
  if (data.canDecide) return 'deciding'
  if (data.repos.some((r) => SUBMITTED_STATES.includes(r.pullRequest.state))) return 'submitted'
  const stopped = data.status === 'cancelled' || data.status === 'failed'
  if (stopped || data.repos.some((r) => r.status === 'rejected')) return 'ended'
  return data.canEditOutputs ? 'building' : 'submitted'
}

function pullRequestLink(repo: GroupSignOffRepo): GroupSignOffRepoRow['link'] {
  const { state, url, compareUrl } = repo.pullRequest
  const safe = ticketLink(state === 'by-hand' ? compareUrl : url)
  if (!safe) return undefined
  const label =
    state === 'by-hand' ? GROUP_SIGN_OFF_PR_TEXT.byHandLink : GROUP_SIGN_OFF_PR_TEXT.openPullRequest
  return { label, url: safe }
}

function pullRequestLine(repo: GroupSignOffRepo): string | undefined {
  const { state, leftOut } = repo.pullRequest
  if (state === 'left-out') return leftOut
  if (state === 'waiting') return GROUP_SIGN_OFF_PR_TEXT.waiting
  if (state === 'unread') return GROUP_SIGN_OFF_PR_TEXT.unread
  if (state === 'by-hand') return GROUP_SIGN_OFF_PR_TEXT.byHandLine
  if (state === 'merged') return GROUP_SIGN_OFF_PR_TEXT.mergedLine
  return undefined
}

/** A repo's base standing on its row: the approve warning only while Approve, not Complete, is the answer. */
function repoBase(
  repo: GroupSignOffRepo,
  resolving: boolean,
  warnsApprove: boolean,
  bringingInPushed = false,
): GroupSignOffRepoRow['base'] {
  const base = signOffBaseStandingRow(repo, repo.baseRef ?? '', resolving, bringingInPushed)
  if (!base || warnsApprove) return base
  const { approveWarning: _, ...rest } = base
  return rest
}

function repoRow(
  repo: GroupSignOffRepo,
  nameOf: NameOf,
  deciding: boolean,
  showTicketPost: boolean,
  state: GroupSignOffState,
  completes: boolean,
): GroupSignOffRepoRow {
  const { legId, projectId, title, runId, branch, baseRef, pullRequest } = repo
  const { state: prState, files, generated, error } = pullRequest
  const line = pullRequestLine(repo)
  const link = pullRequestLink(repo)
  const ticketPost = deciding && showTicketPost ? ticketPostView(repo.ticketPost) : undefined
  const waitLine = groupSignOffWaitLine(repo.wait, baseRef)
  const base = repoBase(
    repo,
    state.resolvingBase === legId,
    deciding && !completes,
    state.acting === 'bring-in-pushed' &&
      (state.bringingInLeg === undefined || state.bringingInLeg === legId),
  )
  return {
    legId,
    projectId,
    name: nameOf(projectId),
    storyTitle: title,
    ...(runId ? { runId } : {}),
    ...(branch && baseRef ? { branchLine: `${branch} → ${baseRef}` } : {}),
    badge: GROUP_SIGN_OFF_PR_BADGE[prState],
    ...(line ? { line } : {}),
    ...(pullRequest.title ? { prTitle: pullRequest.title } : {}),
    ...(files && prState === 'to-open'
      ? { filesLine: GROUP_SIGN_OFF_PR_TEXT.files(files.length, generated?.length ?? 0) }
      : {}),
    ...(link ? { link } : {}),
    ...(error ? { error } : {}),
    busy: prState === 'opening',
    ...(ticketPost ? { ticketPost } : {}),
    ...(waitLine ? { waitLine } : {}),
    ...(deciding && repo.leftForYou.changes > 0 ? { changesWaiting: true as const } : {}),
    ...(repo.unpublished ? { unpublishedLine: GROUP_SIGN_OFF_COMPLETE_TEXT.unpublishedRepo } : {}),
    ...(base ? { base } : {}),
  }
}

/** One attachment as a sign-off's list shows it, with its download working or failed. Pure. */
export function attachmentRow(
  attachment: GroupSignOffAttachment,
  state: Pick<GroupSignOffState, 'fetches'>,
  nameOf: NameOf,
): GroupSignOffAttachmentRow {
  const fetch = state.fetches[attachment.evidenceId]
  const url = ticketLink(attachment.url)
  return {
    key: attachment.evidenceId,
    name: attachment.name,
    projectName: nameOf(attachment.projectId),
    kindLabel: GROUP_SIGN_OFF_ATTACHMENT_KINDS[attachment.kind],
    ...(url ? { link: { label: GROUP_SIGN_OFF_TEXT.openLink, url } } : {}),
    attachment,
    busy: fetch?.busy === true,
    ...(fetch?.error ? { error: fetch.error } : {}),
  }
}

/** Every ticket Complete moves, in words, e.g. `4638 and 4639`; none when it moves none. */
const ticketWords = (ticketKeys: readonly string[] | undefined): string | undefined =>
  ticketKeys && ticketKeys.length > 0 ? listWords(ticketKeys) : undefined

/** What Complete does: the base brought into the repos that conflict with it first, then the merges and the tickets' moves. */
function completeDoes(
  { pullRequests, ticketKeys, moveTo }: GroupSignOffComplete,
  repos: readonly GroupSignOffRepo[],
  nameOf: NameOf,
): string {
  const conflicting = repos.filter((r) => r.baseStandingView?.state === 'conflicts')
  const bases = [...new Set(conflicting.map((r) => r.baseStanding?.baseRef ?? r.baseRef))]
  const bringsIn =
    conflicting.length > 0
      ? {
          baseRef: bases.length === 1 && bases[0] ? bases[0] : GROUP_SIGN_OFF_COMPLETE_TEXT.theBase,
          repos: listWords(conflicting.map((r) => nameOf(r.projectId))),
        }
      : undefined
  return GROUP_SIGN_OFF_COMPLETE_TEXT.does(pullRequests, ticketWords(ticketKeys), moveTo, bringsIn)
}

function decisionChoices(
  toOpen: number,
  opened: number,
  completes: string | undefined,
  hideLead: boolean,
): ProcessParkChoice[] {
  const text = GROUP_SIGN_OFF_CHOICE_TEXT
  const lead = hideLead ? [] : [leadChoice(toOpen, opened, completes)]
  return [
    ...lead,
    { choice: 'request-changes', label: text.requestChanges, detail: text.requestChangesDoes },
    { choice: 'reject', label: text.reject, detail: text.rejectDoes },
  ]
}

function leadChoice(
  toOpen: number,
  opened: number,
  completes: string | undefined,
): ProcessParkChoice {
  const text = GROUP_SIGN_OFF_CHOICE_TEXT
  return completes !== undefined
    ? {
        choice: 'approve',
        label: GROUP_SIGN_OFF_COMPLETE_TEXT.label,
        detail: completes,
        primary: true,
      }
    : {
        choice: 'approve',
        label: text.approve,
        detail: text.approveDoes(toOpen, opened),
        primary: true,
      }
}

/** Why Complete cannot be sent: the repos with work not published, by name. */
function completeBlockedLine(
  data: GroupSignOffData,
  complete: GroupSignOffComplete | undefined,
  nameOf: NameOf,
): string | undefined {
  const legIds = complete?.unpublished ?? []
  if (legIds.length === 0) return undefined
  const names = legIds.map((legId) => {
    const repo = data.repos.find((r) => r.legId === legId)
    return nameOf(repo?.projectId ?? legId)
  })
  return GROUP_SIGN_OFF_COMPLETE_TEXT.unpublished(listWords(names))
}

/**
 * Complete on a run awaiting review, while the server offers it and none is
 * under way: what it does, from the bases of the repos the review requires,
 * the pull requests it merges and the ticket's move, and why it cannot be
 * sent while work is unpublished.
 */
function mergeMyselfOf(
  data: GroupSignOffData,
  phase: GroupSignOffPhase,
  nameOf: NameOf,
): GroupSignOffMergeMyself | undefined {
  const review = data.reviewHandoff?.review
  const complete = data.complete
  if (phase !== 'review-handoff' || review?.status !== 'awaiting-review') return undefined
  if (!complete || complete.completing) return undefined
  const required = data.repos.filter((r) => review.legs[r.legId]?.role === 'required')
  const bases = [...new Set(required.flatMap((r) => r.baseStanding?.baseRef ?? r.baseRef ?? []))]
  const detail = GROUP_HANDOFF_MERGE_TEXT.does(
    bases.length > 0 ? listWords(bases) : GROUP_SIGN_OFF_COMPLETE_TEXT.theBase,
    complete.pullRequests,
    ticketWords(complete.ticketKeys),
    complete.moveTo,
  )
  const blocked = completeBlockedLine(data, complete, nameOf)
  return { label: GROUP_HANDOFF_MERGE_TEXT.label, detail, ...(blocked ? { blocked } : {}) }
}

/** While completing: Hold, or Resume once held. */
function completeHoldOf(complete: GroupSignOffComplete | undefined): GroupSignOffCompleteHold {
  const text = GROUP_SIGN_OFF_COMPLETE_TEXT
  return complete?.held
    ? { action: 'resume', label: text.resume }
    : { action: 'hold', label: text.hold }
}

function submittedBadge(repos: readonly GroupSignOffRepo[]): GroupSignOffScreen['badge'] {
  const states = repos.map((r) => r.pullRequest.state)
  if (states.includes('failed')) {
    return { label: GROUP_SIGN_OFF_TEXT.failedBadge, tone: 'stuck' }
  }
  if (states.includes('opening')) {
    return { label: GROUP_SIGN_OFF_TEXT.submittingBadge, tone: 'working' }
  }
  return { label: GROUP_SIGN_OFF_TEXT.submittedBadge, tone: 'done' }
}

function submittedLine(repos: readonly GroupSignOffRepo[]): string {
  const states = repos.map((r) => r.pullRequest.state)
  const opened = states.filter((s) => s === 'opened').length
  const total = states.filter((s) => s === 'opening' || ASKED_OF_A_PERSON.includes(s)).length
  return GROUP_SIGN_OFF_TEXT.submittedLine(opened, total)
}

function completingLine(data: GroupSignOffData, state: GroupSignOffState, nameOf: NameOf): string {
  const text = GROUP_SIGN_OFF_COMPLETE_TEXT
  const complete = data.complete
  if (complete?.held) return text.heldLine
  if (state.acting === 'complete' || !complete) return text.starting
  const resolving = (complete.resolving ?? []).map((legId) => {
    const repo = data.repos.find((r) => r.legId === legId)
    return nameOf(repo?.projectId ?? legId)
  })
  if (resolving.length > 0) return text.resolving(listWords(resolving))
  return text.merging(complete.pullRequests, ticketWords(complete.ticketKeys), complete.moveTo)
}

const listWords = (words: readonly string[]): string =>
  words.length <= 1
    ? (words[0] ?? '')
    : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`

/** The deciding line: every repo finished, or — while some hold changes not started, which approving waits for — those repos. */
function decidingLine(repos: readonly GroupSignOffRepo[], nameOf: NameOf): string {
  const waiting = repos.filter((r) => r.leftForYou.changes > 0).map((r) => nameOf(r.projectId))
  return waiting.length === 0
    ? GROUP_SIGN_OFF_TEXT.decidingLine
    : GROUP_SIGN_OFF_TEXT.changesLine(listWords(waiting), waiting.length > 1)
}

function headOf(
  phase: Exclude<GroupSignOffPhase, 'review-handoff'>,
  repos: readonly GroupSignOffRepo[],
  nameOf: NameOf,
): Pick<GroupSignOffScreen, 'badge' | 'line'> {
  switch (phase) {
    case 'completing':
      return {
        badge: { label: GROUP_SIGN_OFF_COMPLETE_TEXT.badge, tone: 'working' },
        line: GROUP_SIGN_OFF_COMPLETE_TEXT.starting,
      }
    case 'deciding':
      return {
        badge: { label: GROUP_SIGN_OFF_TEXT.badge, tone: 'review' },
        line: decidingLine(repos, nameOf),
      }
    case 'submitted':
      return { badge: submittedBadge(repos), line: submittedLine(repos) }
    case 'ended':
      return {
        badge: { label: GROUP_SIGN_OFF_TEXT.ended, tone: 'empty' },
        line: GROUP_SIGN_OFF_TEXT.endedLine,
      }
    case 'building':
      return {
        badge: { label: GROUP_SIGN_OFF_TEXT.building, tone: 'running' },
        line: GROUP_SIGN_OFF_TEXT.buildingLine(
          repos.filter((r) => r.status === 'at-sign-off').length,
          repos.length,
        ),
      }
  }
}

const outputSections = (data: SignOffOutputsData) =>
  data.outputs.flatMap((output) =>
    output.sections.map((section) => ({
      output,
      section,
      key: signOffSectionKey(output.label, section.projectId),
    })),
  )

/** Display the server's exact preview and readiness, never infer eligibility from repo rows. */
export function groupReviewHandoffView(
  data: Pick<GroupSignOffData, 'reviewHandoff' | 'canDecide'>,
  state?: Pick<
    GroupSignOffState,
    | 'acting'
    | 'handoffUnconfirmed'
    | 'handoffRepeatedRefusal'
    | 'readError'
    | 'recordingBusy'
    | 'saving'
    | 'rewriting'
    | 'rewriteErrors'
    | 'removingAttachments'
  >,
): GroupReviewHandoffView | undefined {
  const handoff = data.reviewHandoff
  if (!handoff) return undefined
  const tracking = Boolean(handoff.review)
  const recorded = handoff.delivery === 'posted' || handoff.delivery === 'manual-confirmed'
  if (!tracking && !recorded && (!handoff.offered || !data.canDecide)) return undefined
  const { channel, text, deliveryDetail, problems } = handoff
  const attached = (handoff.attachments ?? []).filter(
    (file) => !state?.removingAttachments?.includes(file.evidenceId),
  )
  const attachments =
    attached.length > 0
      ? {
          attachments: {
            label: TICKET_UPDATE_COPY.attached,
            files: attached.map(ticketUpdateCardFile),
          },
        }
      : {}
  const delivery =
    !tracking && !recorded && state?.handoffUnconfirmed ? 'uncertain' : handoff.delivery
  const acting = state?.acting
  const pending =
    acting === 'send' || acting === 'confirm-manual' || acting === 'resume-tracking'
      ? acting
      : undefined
  const url = ticketLink(channel?.permalink)
  const destination =
    channel && url
      ? {
          url,
          label: `${channel.name ? `#${channel.name.replace(/^#/, '')}` : 'Slack'}${channel.kind === 'thread' ? ' · ticket thread' : ' · channel'}`,
        }
      : undefined
  const writing = Boolean(state?.recordingBusy || state?.saving.length || state?.rewriting.length)
  const previewRefreshing = writing || Boolean(state?.readError)
  const previewUnread =
    Boolean(state?.readError) && Object.keys(state?.rewriteErrors ?? {}).length === 0
  const ownPostRecorded: GroupReviewHandoffView['ownPostRecorded'] = handoff.posted?.byHand
    ? 'linked'
    : handoff.delivery === 'manual-confirmed'
      ? 'unlinked'
      : undefined
  const ownPostShown = ownPostRecorded ? { ownPostRecorded } : {}
  if (recorded && !tracking) {
    return {
      delivery,
      problems,
      ...ownPostShown,
      ...(handoff.label ? { label: handoff.label } : {}),
      ...(text !== undefined ? { text } : {}),
      ...(destination ? { destination } : {}),
      ...attachments,
      ...(pending === 'resume-tracking' ? { pending } : {}),
      ...(handoff.offered && !problems.length && !pending && !writing && !state?.readError
        ? { action: 'resume-tracking' }
        : {}),
    }
  }
  const repeatedRefusal =
    !tracking && state?.handoffUnconfirmed ? state.handoffRepeatedRefusal : undefined
  const retryWithRisk =
    Boolean(repeatedRefusal) && handoff.delivery === 'failed' && deliveryDetail === repeatedRefusal
  const action =
    !tracking &&
    !pending &&
    !state?.readError &&
    !problems.length &&
    text &&
    (delivery === 'ready' || delivery === 'failed' || delivery === 'manual-only' || retryWithRisk)
      ? delivery === 'manual-only'
        ? 'confirm-manual'
        : 'send'
      : undefined
  const detail = state?.handoffUnconfirmed ? repeatedRefusal : deliveryDetail
  const inReviewPlan = tracking
    ? undefined
    : ticketUpdateInReviewPlanView(handoff.inReviewPlan, !!handoff.posted)
  return {
    delivery,
    problems,
    ...(handoff.label ? { label: handoff.label } : {}),
    ...(text !== undefined && (tracking || !previewUnread) ? { text } : {}),
    ...(destination ? { destination } : {}),
    ...attachments,
    ...(detail ? { detail } : {}),
    ...(inReviewPlan ? { inReviewPlan } : {}),
    ...(retryWithRisk && action === 'send' ? { retryWithRisk: true } : {}),
    ...(action ? { action, ownPost: true } : {}),
    ...ownPostShown,
    ...(tracking ? { tracking: true } : {}),
    ...(!tracking && previewRefreshing ? { previewRefreshing: true } : {}),
    ...(!tracking && pending ? { pending } : {}),
  }
}

type RecordedReview = NonNullable<GroupReviewHandoff['review']>
type HandoffHead = Pick<GroupSignOffScreen, 'badge' | 'line'>

function reviewHead(review: RecordedReview | undefined): HandoffHead {
  if (!review) {
    return {
      badge: { label: handoffText.tracking, tone: 'stuck' },
      line: handoffText.startingTracking,
    }
  }
  const required = Object.entries(review.legs).filter(([, leg]) => leg.role === 'required')
  const merged = required.filter(([id]) => {
    const seen = review.observations[id]
    return seen?.state === 'merged' && seen.verified
  }).length
  const complete = review.status === 'complete' && merged > 0 && merged === required.length
  const count = handoffText.mergeCount(merged, required.length)
  return complete
    ? {
        badge: { label: handoffText.completed, tone: 'done' },
        line: `${count} ${handoffText.completeLine}`,
      }
    : { badge: { label: handoffText.awaiting, tone: 'review' }, line: count }
}

const HANDOFF_PR_BADGES = {
  open: { label: 'Awaiting review', tone: 'review' },
  approved: { label: 'Approved · not merged', tone: 'review' },
  merged: { label: 'Merge not verified', tone: 'review' },
  closed: { label: 'Closed without merging', tone: 'stuck' },
  unknown: { label: 'PR status not confirmed', tone: 'queued' },
} as const satisfies Record<string, GroupSignOffRepoRow['badge']>

function handoffRepoRow(
  row: GroupSignOffRepoRow,
  review: RecordedReview | undefined,
): GroupSignOffRepoRow {
  const leg = review?.legs[row.legId]
  if (!leg) return row
  const seen = review?.observations[row.legId]
  const url = ticketLink(leg.pullRequest?.url)
  const coveredBy = leg.coveredBy
  const badge =
    leg.role === 'excluded'
      ? ({ label: 'Excluded', tone: 'empty' } as const)
      : leg.role === 'covered'
        ? ({ label: 'Covered by another PR', tone: 'empty' } as const)
        : seen?.state === 'merged' && seen.verified
          ? GROUP_SIGN_OFF_PR_BADGE.merged
          : HANDOFF_PR_BADGES[seen?.state ?? 'unknown']
  return {
    ...row,
    badge,
    busy: false,
    line:
      leg.reason ??
      (coveredBy ? 'Follows the required pull request that covers this repo.' : undefined),
    prTitle: leg.pullRequest ? `PR #${leg.pullRequest.number}` : undefined,
    filesLine: undefined,
    link: url ? { label: GROUP_SIGN_OFF_PR_TEXT.openPullRequest, url } : undefined,
    error: undefined,
  }
}

/**
 * Where the board draws its repo rows: Submitted always lists them under Pull
 * requests; a review handoff lists them there unless the evidence folds them;
 * otherwise only the decision-first layout puts them inside the decision.
 * `undefined` leaves the repo facts and base standing to the evidence.
 */
export function groupSignOffRepoRowsPlace(
  screen: Pick<GroupSignOffScreen, 'phase' | 'reviewHandoff'>,
  layout: GroupSignOffLayout,
): GroupSignOffRepoRowsPlace | undefined {
  if (screen.phase === 'submitted') return 'pull-requests'
  if (screen.reviewHandoff) return layout === 'repo-folds' ? undefined : 'pull-requests'
  return layout === 'decision-first' ? 'decision' : undefined
}

/** The whole sign-off as its screens show it. `nameOf` gives a project's name. Pure. */
export function groupSignOffScreen(
  data: GroupSignOffData,
  state: GroupSignOffState,
  nameOf: NameOf,
): GroupSignOffScreen {
  const phase = groupSignOffPhase(data)
  const deciding = phase === 'deciding'
  const handoff = groupReviewHandoffView(data, state)
  const review = data.reviewHandoff?.review
  const offersComplete = deciding && !handoff && !!data.complete
  const answerHolds =
    deciding && !handoff && !data.complete
      ? signOffApproveHolds(data.repos.map((r) => ({ source: r, repoBaseRef: r.baseRef })))
      : {}
  const held = answerHolds.approve !== undefined
  const repos = data.repos.map((repo) =>
    handoffRepoRow(
      repoRow(repo, nameOf, deciding, !handoff, state, offersComplete || held),
      review,
    ),
  )
  const head = phase === 'review-handoff' ? reviewHead(review) : headOf(phase, data.repos, nameOf)
  if (handoff?.pending === 'send') {
    head.badge = { label: 'Sending', tone: 'working' }
  } else if (handoff?.pending === 'resume-tracking') {
    head.badge = { label: handoffText.resuming, tone: 'working' }
  } else if (handoff?.delivery === 'uncertain' && !handoff.tracking) {
    head.badge = { label: handoffText.unconfirmed, tone: 'stuck' }
  }
  const ticketPost = deciding && !handoff ? ticketPostView(data.ticketPost) : undefined
  const toOpen = data.repos.filter((r) => r.pullRequest.state === 'to-open').length
  const opened = data.repos.filter((r) => r.pullRequest.state === 'opened').length
  const unsaved = outputSections(data).flatMap(({ output, key }) =>
    state.drafts[key] ? [output.label] : [],
  )
  const complete = deciding && !handoff ? data.complete : undefined
  const completes = complete ? completeDoes(complete, data.repos, nameOf) : undefined
  const completeBlocked = completeBlockedLine(data, complete, nameOf)
  const completing = phase === 'completing'
  const mergeMyself = mergeMyselfOf(data, phase, nameOf)
  const recording = groupSignOffRecording(
    data,
    phase === 'review-handoff' ? 'submitted' : phase,
    nameOf,
  )
  return {
    phase,
    ...head,
    ...(completing && data.complete?.held
      ? { badge: { label: GROUP_SIGN_OFF_COMPLETE_TEXT.heldBadge, tone: 'review' as const } }
      : {}),
    ...(completing ? { line: completingLine(data, state, nameOf) } : {}),
    ...(completing ? { completeHold: completeHoldOf(data.complete) } : {}),
    ...(mergeMyself ? { mergeMyself } : {}),
    title: data.title,
    tickets: data.tickets.map((ref) => ticketRefChipView(ref)),
    repos,
    ...(ticketPost ? { ticketPost } : {}),
    ...(deciding && !handoff
      ? { plan: completes ?? GROUP_SIGN_OFF_TEXT.plan(toOpen, opened) }
      : {}),
    ...(handoff ? { reviewHandoff: handoff } : {}),
    ...(data.goingLive.words ? { goingLive: data.goingLive.words } : {}),
    choices:
      deciding && handoff?.delivery !== 'uncertain'
        ? decisionChoices(toOpen, opened, completes, Boolean(handoff || completeBlocked))
        : [],
    ...(held ? { answerHolds } : {}),
    ...(complete ? { completes: true as const } : {}),
    ...(completeBlocked ? { completeBlocked } : {}),
    sendBack: repos.filter(
      (row) => data.repos.find((r) => r.legId === row.legId)?.status === 'at-sign-off',
    ),
    canRetry: !handoff && data.canRetry,
    canBringInPushed: !handoff && data.canBringInPushed === true,
    attachments: data.attachments
      .filter((a) => !state.removingAttachments?.includes(a.evidenceId))
      .map((a) => attachmentRow(a, state, nameOf)),
    canRemoveAttachments: !GROUP_SIGN_OFF_ENDED_STATUSES.includes(data.status),
    ...(recording ? { recording } : {}),
    unsaved: [...new Set(unsaved)],
    leftForYou: leftForYouOf(data, nameOf),
  }
}

/**
 * What the repos still leave for the person, in a line: "Nothing is left for
 * you" only when the group and every repo are clean, else each repo that
 * leaves something, and what.
 */
function leftForYouOf(data: GroupSignOffData, nameOf: NameOf): GroupSignOffScreen['leftForYou'] {
  const repos = data.repos.flatMap(({ projectId, leftForYou }) => {
    const parts = [
      ...(leftForYou.needsYou > 0 ? [GROUP_SIGN_OFF_TEXT.leftNeedsYou(leftForYou.needsYou)] : []),
      ...(leftForYou.followUps > 0
        ? [GROUP_SIGN_OFF_TEXT.leftFollowUps(leftForYou.followUps)]
        : []),
      ...(leftForYou.changes > 0 ? [GROUP_SIGN_OFF_TEXT.leftChanges(leftForYou.changes)] : []),
    ]
    return parts.length > 0 ? [`${nameOf(projectId)}: ${parts.join(', ')}`] : []
  })
  const clean = data.leftForYou.clean && repos.length === 0
  return {
    clean,
    line: clean ? GROUP_SIGN_OFF_TEXT.nothingLeft : GROUP_SIGN_OFF_TEXT.leftLine(repos),
  }
}

/** The decision's answers: the run sign-off's, with Reject asking about every repo, and Approve held as the screen holds it. Pure. */
export function groupSignOffAnswers(
  choices: readonly ProcessParkChoice[],
  selectedKey?: string,
  holds?: ParkAnswerHolds,
): ParkAnswersView {
  const view = processParkAnswersView(choices, undefined, selectedKey, holds)
  const { rejectConfirm, rejectConfirmLabel } = GROUP_SIGN_OFF_CHOICE_TEXT
  const confirmed = <T extends { choice: string }>(answer: T) =>
    answer.choice === 'reject'
      ? { ...answer, confirm: { text: rejectConfirm, label: rejectConfirmLabel } }
      : answer
  return {
    ...view,
    ...(view.lead ? { lead: confirmed(view.lead) } : {}),
    others: view.others.map(confirmed),
    minor: view.minor.map(confirmed),
  }
}

/** An output's text split so each `{{...}}` left unfilled can stand out. Pure. */
export function signOffOutputSegments(text: string): SignOffTextSegment[] {
  const segments: SignOffTextSegment[] = []
  let at = 0
  for (const match of text.matchAll(PLACEHOLDER)) {
    if (match.index > at) segments.push({ text: text.slice(at, match.index), unfilled: false })
    segments.push({ text: match[0], unfilled: true })
    at = match.index + match[0].length
  }
  if (at < text.length) segments.push({ text: text.slice(at), unfilled: false })
  return segments
}

/** Each placeholder an output's text still holds, once. Pure. */
export function signOffOutputUnfilled(text: string): string[] {
  return [...new Set(text.match(PLACEHOLDER) ?? [])]
}

/** What stops an output's text being saved. Pure. */
export function signOffOutputProblem(text: string): string | undefined {
  if (text.trim() === '') return SIGN_OFF_OUTPUT_TEXT.empty
  if (text.length > SIGN_OFF_OUTPUT_MAX_CHARS) {
    return SIGN_OFF_OUTPUT_TEXT.tooLong(SIGN_OFF_OUTPUT_MAX_CHARS)
  }
  return undefined
}

/** What an attachment is saved as: its own name, or its label as a file name with its type's extension. Pure. */
export function signOffAttachmentFileName(
  attachment: Pick<GroupSignOffAttachment, 'name' | 'mediaType'>,
): string {
  const { name, mediaType } = attachment
  if (EXTENSION.test(name)) return name
  const stem = fileNameSlug(name, 'attachment')
  const extension = mediaType?.split('/')[1]?.split('+')[0]
  return extension ? `${stem}.${extension}` : stem
}

function draftView(draft: SignOffOutputDraft, saving: boolean): SignOffOutputDraftView {
  const { text, notice, error } = draft
  const problem = signOffOutputProblem(text)
  return {
    text,
    saving,
    ...(notice
      ? {
          notice: {
            kind: notice,
            text:
              notice === 'closed'
                ? SIGN_OFF_OUTPUT_TEXT.closedNotice
                : SIGN_OFF_OUTPUT_TEXT.changedNotice,
          },
        }
      : {}),
    ...(error ? { error } : {}),
    ...(problem ? { problem } : {}),
  }
}

function sectionView(
  data: SignOffOutputsData,
  state: SignOffOutputsHeld,
  nameOf: NameOf,
  { label, perRepo, testDetail }: SignOffOutputsData['outputs'][number],
  section: SignOffOutputsData['outputs'][number]['sections'][number],
): SignOffOutputSectionView {
  const key = signOffSectionKey(label, section.projectId)
  const { evidenceId, projectId } = section
  const filed = evidenceId ? state.documents[evidenceId] : undefined
  const error = state.documentErrors[key]
  const draft = state.drafts[key]
  const text = filed?.text
  const flags = state.attachmentFlags?.[key]
  return {
    key,
    projectId,
    ...(perRepo ? { heading: nameOf(projectId) } : {}),
    written: evidenceId !== undefined,
    loading: evidenceId !== undefined && !filed && !error,
    ...(text !== undefined ? { text } : {}),
    segments: signOffOutputSegments(text ?? ''),
    unfilled: signOffOutputUnfilled(text ?? ''),
    editable: data.canEditOutputs && filed?.editable === true,
    ...(draft ? { draft: draftView(draft, state.saving.includes(key)) } : {}),
    ...(error ? { error } : {}),
    ...(filed && !draft && data.canEditOutputs && filed.editable
      ? { tests: testsView(state, key, section.testDetail ?? testDetail) }
      : {}),
    ...(flags?.length ? { flags } : {}),
  }
}

/**
 * The Tests switch on a section: the detail it is being rewritten at, else the
 * one its version was last rewritten at, else its output's. Pure.
 */
function testsView(
  state: SignOffOutputsHeld,
  key: string,
  testDetail: SignOffOutputTestDetail | undefined,
): SignOffOutputTestsView {
  const value = state.testDetails[key] ?? testDetail ?? 'plain'
  const rewriting = state.rewriting.includes(key)
  const error = state.rewriteErrors[key]
  return {
    label: SIGN_OFF_OUTPUT_TEXT.tests,
    value,
    options: SIGN_OFF_OUTPUT_TEST_DETAILS.map((detail) => ({
      value: detail,
      label: SIGN_OFF_OUTPUT_TEST_DETAIL_LABELS[detail],
    })),
    rewriting,
    ...(rewriting
      ? { note: SIGN_OFF_OUTPUT_TEXT.rewriting(SIGN_OFF_OUTPUT_TEST_DETAIL_LABELS[value]) }
      : {}),
    ...(error ? { error } : {}),
  }
}

/** Each output as its chip and what opens behind it. Pure. */
export function signOffOutputChips(
  data: SignOffOutputsData,
  state: SignOffOutputsHeld,
  nameOf: NameOf,
): SignOffOutputChipView[] {
  return data.outputs.map((output) => {
    const { label, perRepo } = output
    const sections = output.sections.map((s) => sectionView(data, state, nameOf, output, s))
    const toWrite = sections.filter((s) => !s.written).length
    const toFill = sections.reduce((sum, s) => sum + s.unfilled.length, 0)
    const missingPullRequests = (output.missingPullRequests ?? []).map(nameOf)
    const left =
      toWrite > 0
        ? SIGN_OFF_OUTPUT_TEXT.toWrite(toWrite)
        : toFill > 0
          ? SIGN_OFF_OUTPUT_TEXT.toFill(toFill)
          : missingPullRequests.length > 0
            ? SIGN_OFF_OUTPUT_TEXT.linksMissing(missingPullRequests.length)
            : undefined
    return {
      key: `output-${label}`,
      row: {
        id: 'report',
        label: left ? `${label} · ${left}` : label,
        state: left ? 'unchecked' : 'passed',
        ...(left ? { available: { commands: [] } } : {}),
      },
      panel: { label, perRepo, sections, missingPullRequests },
    }
  })
}

/**
 * What the outputs hold once a file is left out of the sign-off: each open
 * edit without it, and each line that keeps words after losing it — in the
 * open edit, else the document as filed — flagged under its section after
 * those flagged before. A section that does not speak of it stays as it was. Pure.
 */
export function signOffOutputsWithFileLeftOut(
  data: SignOffOutputsData,
  held: Pick<SignOffOutputsState, 'documents' | 'drafts' | 'attachmentFlags'>,
  file: SignOffOutputCitedFile,
): Pick<SignOffOutputsState, 'drafts' | 'attachmentFlags'> {
  const drafts = { ...held.drafts }
  const attachmentFlags = { ...held.attachmentFlags }
  for (const { key, section } of outputSections(data)) {
    const draft = drafts[key]
    const text = draft?.text ?? (section.evidenceId && held.documents[section.evidenceId]?.text)
    if (!text) continue
    const left = signOffOutputWithoutFile(text, file)
    if (draft && left.text !== draft.text) drafts[key] = { ...draft, text: left.text }
    if (left.flagged.length > 0) {
      attachmentFlags[key] = [
        ...(attachmentFlags[key] ?? []),
        { name: file.names[0] ?? file.evidenceId, lines: left.flagged },
      ]
    }
  }
  return { drafts, attachmentFlags }
}

/**
 * The outputs as they were before a file was left out, for a removal the host
 * refused: each edit it changed back as it was, unless the person changed it
 * since, and only the flags it added gone. Pure.
 */
export function signOffOutputsLeftOutUndone(
  now: Pick<SignOffOutputsState, 'drafts' | 'attachmentFlags'>,
  left: Pick<SignOffOutputsState, 'drafts' | 'attachmentFlags'>,
  before: Pick<SignOffOutputsState, 'drafts' | 'attachmentFlags'>,
): Pick<SignOffOutputsState, 'drafts' | 'attachmentFlags'> {
  const drafts = { ...now.drafts }
  for (const [key, draft] of Object.entries(before.drafts)) {
    if (drafts[key] === left.drafts[key] && left.drafts[key] !== draft) {
      drafts[key] = draft
    }
  }
  const added = new Set(
    Object.entries(left.attachmentFlags ?? {}).flatMap(([key, flags]) =>
      flags.filter((flag) => !before.attachmentFlags?.[key]?.includes(flag)),
    ),
  )
  const attachmentFlags = Object.fromEntries(
    Object.entries(now.attachmentFlags ?? {}).flatMap(([key, flags]) => {
      const kept = flags.filter((flag) => !added.has(flag))
      return kept.length > 0 ? [[key, kept]] : []
    }),
  )
  return { drafts, attachmentFlags }
}

/**
 * Every edit against a fresh read of the sign-off. Text is never dropped unless
 * it says what the version it started from said: an edit whose document moved on
 * or whose sign-off was decided stays, with what the person must be told. Pure.
 */
export function settleSignOffDrafts(
  drafts: Readonly<Record<string, SignOffOutputDraft>>,
  data: SignOffOutputsData,
  documents: Readonly<Record<string, SignOffOutputDocument>>,
): Record<string, SignOffOutputDraft> {
  const current = new Map(outputSections(data).map(({ key, section }) => [key, section.evidenceId]))
  const settled: Record<string, SignOffOutputDraft> = {}
  for (const [key, draft] of Object.entries(drafts)) {
    const moved = current.get(key) !== draft.baseEvidenceId
    if (!moved && data.canEditOutputs) {
      const { notice: _gone, ...standing } = draft
      settled[key] = standing
      continue
    }
    if (draft.text === documents[draft.baseEvidenceId]?.text) continue
    settled[key] = { ...draft, notice: data.canEditOutputs ? 'changed' : 'closed' }
  }
  return settled
}
