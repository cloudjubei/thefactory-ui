import type { GroupStops } from './stopKeyTypes'
import type {
  GroupSignOffDeploymentView,
  GroupSignOffDeploys,
  GroupSignOffDeployTick,
} from './groupSignOffDeployTypes'
import type { TicketUpdateCardFile, TicketUpdateInReviewView } from './ticketUpdateTypes'
import type { GetProcessGroupSignOffResponse, TicketRecording } from '../api/generated/types.gen'
import type { TicketPost, TicketPostView } from './ticketPostTypes'
import type {
  ExternalRef,
  ProcessDecisionClient,
  ProcessGroupGoingLive,
  ProcessGroupLegStatus,
  ProcessParkChoice,
  SignOffOutputTestDetail,
  ProcessRunStatus,
  ProofKind,
  ReviewEvidenceRef,
  SignOffOutputView,
} from 'thefactory-tools/types'
import type { CheckMethodRow } from './checkMethodTypes'
import type { TicketChipView } from './groupTicketTypes'
import type { ProcessStatusTone } from './processView'
import type { ParkAnswerHolds } from './processParkAnswersTypes'
import type { GroupSignOffRepoWait } from './processRunWaitTypes'
import type { SignOffBaseStandingRow, SignOffBaseStandingSource } from './signOffBaseStandingTypes'

/** Where a repo stands with its pull request, as the group sign-off route says it. */
export type GroupSignOffPullRequestState =
  | 'waiting'
  | 'unread'
  | 'to-open'
  | 'left-out'
  | 'opening'
  | 'opened'
  | 'failed'
  | 'by-hand'
  | 'merged'

export interface GroupSignOffPullRequest {
  state: GroupSignOffPullRequestState
  title?: string
  leftOut?: string
  files?: string[]
  generated?: string[]
  url?: string
  compareUrl?: string
  error?: string
  /** Its push was refused because someone else pushed to its branch. */
  moved?: true
}

/** Each repo's pull request as it was last read, by leg id. */
export type GroupPullRequestsRead = Readonly<
  Record<string, { runId: string | undefined; pullRequest: Partial<GroupSignOffPullRequest> }>
>

export interface GroupSignOffRepo extends SignOffBaseStandingSource {
  legId: string
  projectId: string
  title: string
  status: ProcessGroupLegStatus
  runId?: string
  /** When its run stopped at the sign-off it is held at; none while it is not. */
  parkedAt?: number
  branch?: string
  baseRef?: string
  evidence: ReviewEvidenceRef[]
  pullRequest: GroupSignOffPullRequest
  /** What approving would post to this repo's story's tickets. */
  ticketPost?: TicketPost
  /** What its run still leaves for the person. */
  leftForYou: GroupSignOffLeftForYou
  /** Its run waits for other work before its proof. */
  wait?: GroupSignOffRepoWait
  /** Its work branch holds commits its pull request does not. */
  unpublished?: true
}

/** What a repo's run still leaves for the person at the sign-off. */
export interface GroupSignOffLeftForYou {
  /** Its final report's "Needs you" items nobody has settled. */
  needsYou: number
  /** Its story's code-review follow-ups still pending. */
  followUps: number
  /** Changes approved on its run that have not started: approving waits until they start or are withdrawn. */
  changes: number
}

export interface GroupSignOffAttachment {
  evidenceId: string
  projectId: string
  kind: 'screenshot' | 'recording' | 'file' | 'link'
  name: string
  mediaType?: string
  /** Relative to `/api/v1`; absent for a link. */
  downloadPath?: string
  url?: string
}

/**
 * Complete at the sign-off: every pull request merged by its host, the repos
 * in conflict with their base resolved first, then its tickets moved. Offered
 * only while every repo still to merge has its pull request open.
 */
export interface GroupSignOffComplete {
  pullRequests: number
  /** Every ticket the group story takes, each of which it moves, in the order linked. */
  ticketKeys?: string[]
  /** The status the group names for merged tickets. */
  moveTo?: string
  /** A Complete was asked and is being carried out. */
  completing?: true
  /** While completing: the repos being resolved before the merge, by leg id. */
  resolving?: string[]
  /** A person held the final steps: nothing is approved or merged until they resume. */
  held?: true
  /** The repos whose work is not all published, by leg id: Complete waits until each is published again. */
  unpublished?: string[]
}

export type GroupReviewHandoff = NonNullable<GetProcessGroupSignOffResponse['reviewHandoff']>
export type GroupReviewHandoffAction = 'send' | 'confirm-manual' | 'resume-tracking'

export type GroupReviewHandoffView = {
  /** The shared output it posts, e.g. "Slack Message": its document is what an edit changes. */
  label?: string
  text?: string
  destination?: GroupSignOffLink
  problems: readonly string[]
  detail?: string
  delivery: GroupReviewHandoff['delivery']
  action?: GroupReviewHandoffAction
  pending?: GroupReviewHandoffAction
  /** The unsent preview is not current: a write or refresh is pending, or its read failed. */
  previewRefreshing?: true
  tracking?: true
  /** Retry is a deliberate override, not confirmation that the last attempt failed. */
  retryWithRisk?: true
  /** The person can say they posted it in Slack themselves, with its message link or without. */
  ownPost?: true
  /** It was posted by the person themselves: with its link, so its ticket moves and replies are watched, or without one. */
  ownPostRecorded?: 'linked' | 'unlinked'
  /** The files it goes out with, each to open from its chip. */
  attachments?: { label: string; files: readonly TicketUpdateCardFile[] }
  /** Before it is sent, for work with a ticket: where sending moves it, or why it will not. */
  inReviewPlan?: TicketUpdateInReviewView
}

/** What `GET /process-group-runs/:id/sign-off` answers. */
export interface GroupSignOffData {
  groupRunId: string
  title: string
  status: ProcessRunStatus
  canDecide: boolean
  canRetry: boolean
  /** A failed pull request's push was refused because someone else pushed: their commits can be brought in. */
  canBringInPushed?: boolean
  canEditOutputs: boolean
  tickets: ExternalRef[]
  repos: GroupSignOffRepo[]
  /** What approving would post to the group story's own tickets. */
  ticketPost?: TicketPost
  outputs: SignOffOutputView[]
  goingLive: ProcessGroupGoingLive
  /**
   * A person records the work at sign-off: the group's own `signOffRecording`
   * capability. False: `recording` is empty and nothing asks for a Loom link.
   */
  recordingRequired: boolean
  /** The ticket's one recording: merged script, primary link, extras, report videos. */
  recording: TicketRecording
  attachments: GroupSignOffAttachment[]
  /** What every repo still leaves for the person, added up; clean only when none leaves anything. */
  leftForYou: GroupSignOffLeftForYou & { clean: boolean }
  complete?: GroupSignOffComplete
  reviewHandoff?: GroupReviewHandoff
  /** The run's own legs it can deploy once the work merged; absent when none can. */
  deploys?: GroupSignOffDeploys
  /** It was cancelled and can be taken back up. */
  canRevive: boolean
}

/** The one decision, as a person takes it. */
export interface GroupSignOffDecision {
  choice: 'approve' | 'request-changes' | 'reject'
  legId?: string
  note?: string
  requestedProof?: readonly ProofKind[]
  /** With Approve: the legs deployed through their project's saved deployment once the work merged. */
  deployLegIds?: readonly string[]
  /** The sign-offs the person saw, held repo by held repo. */
  stops: GroupStops
}

export type GroupSignOffDecisionBody = GroupSignOffDecision & {
  decidedVia: ProcessDecisionClient
}

/** One output's document. */
export interface SignOffOutputDocument {
  evidenceId: string
  projectId: string
  label: string
  text: string
  editable: boolean
}

/** Why an edit could not go on as it was. `changed`: the document moved on under it. `closed`: the sign-off was decided. */
export type SignOffOutputDraftNotice = 'changed' | 'closed'

/** An edit not saved yet. It outlives every read of the sign-off. */
export interface SignOffOutputDraft {
  text: string
  /** The version it was started from, which saving names. */
  baseEvidenceId: string
  notice?: SignOffOutputDraftNotice
  error?: string
}

/** What a sign-off says of its outputs: a group run's, or what `GET /process-runs/:id/sign-off/outputs` answers for a single run's own. */
export type SignOffOutputsData = Pick<GroupSignOffData, 'outputs' | 'canEditOutputs'>

/** A sign-off's outputs as a store keeps them while a person reads, edits and rewrites them. */
export interface SignOffOutputsState<D extends SignOffOutputsData = SignOffOutputsData> {
  /** Undefined until read. */
  data: D | undefined
  readError: string | null
  /** Each document read, by the version it is. */
  documents: Readonly<Record<string, SignOffOutputDocument>>
  /** Why a section's document could not be read, by section key. */
  documentErrors: Readonly<Record<string, string>>
  /** Edits not saved, by section key. */
  drafts: Readonly<Record<string, SignOffOutputDraft>>
  /** The section keys being saved. */
  saving: readonly string[]
  /** The test detail each section is being rewritten at, by section key; gone once the rewrite settles. */
  testDetails: Readonly<Record<string, SignOffOutputTestDetail>>
  /** The section keys being rewritten. */
  rewriting: readonly string[]
  /** Why a section's last rewrite failed, by section key. */
  rewriteErrors: Readonly<Record<string, string>>
}

/** What a sign-off holds of its outputs that their chips are drawn from. */
export type SignOffOutputsHeld = Omit<SignOffOutputsState, 'data' | 'readError'>

/** One group run's sign-off, as `GroupSignOffStore` keeps it. */
export interface GroupSignOffState extends SignOffOutputsState<GroupSignOffData> {
  /** The decision, completion action, retry or handoff being sent. */
  acting:
    | GroupSignOffDecision['choice']
    | 'complete'
    | 'hold'
    | 'resume'
    | 'retry'
    | 'bring-in-pushed'
    | 'resolve-base'
    | GroupReviewHandoffAction
    | undefined
  /** Each repo's pull request as last read: one read that fails moves no decision. */
  pullRequestsRead?: GroupPullRequestsRead
  /** The leg whose base is being brought in, from the press until the host answers. */
  resolvingBase?: string
  actionError: string | null
  /** The request failed without establishing what the backend recorded. Never resend from stale readiness. */
  handoffUnconfirmed?: true
  /** A 400 repeated the previously recorded refusal; it may still be that old record. */
  handoffRepeatedRefusal?: string
  /** With `acting` on `bring-in-pushed`: the one repo's leg asked, every pushed one when unset. */
  bringingInLeg?: string
  /** A recording link, extra, or upload being sent. It does not take the decision's busy. */
  recordingBusy: 'link' | 'file' | 'extra' | undefined
  /** Why the last recording save failed. The typed link stays. */
  recordingError: string | null
}

/** A sign-off decision on its way: its answer's key, and what the card says meanwhile. */
export interface GroupSignOffPending {
  key?: string
  line: string
}

/** Where a group run's one sign-off stands. */
export type GroupSignOffPhase =
  | 'building'
  | 'deciding'
  | 'completing'
  | 'submitted'
  | 'review-handoff'
  | 'ended'

/** The hold or the resume a Complete under way offers. */
export interface GroupSignOffCompleteHold {
  action: 'hold' | 'resume'
  label: string
}

/** Complete offered on a run awaiting review: the person merges it themselves. */
export interface GroupSignOffMergeMyself {
  label: string
  /** What it does, in a line. */
  detail: string
  /** Why it cannot be sent now, naming the repos with work not published. */
  blocked?: string
}

/** A link safe to open, with its words. */
export interface GroupSignOffLink {
  label: string
  url: string
}

/** One repo's row. */
export interface GroupSignOffRepoRow {
  legId: string
  projectId: string
  name: string
  storyTitle: string
  runId?: string
  /** `work-branch → main`. */
  branchLine?: string
  badge: { label: string; tone: ProcessStatusTone }
  /** What it gets and why, in a line. */
  line?: string
  /** A pull request's title: agent-written, so text only. */
  prTitle?: string
  filesLine?: string
  link?: GroupSignOffLink
  error?: string
  busy: boolean
  /** What approving would post, while that is still to decide. */
  ticketPost?: TicketPostView
  /** What its run waits for before its proof, or how that wait settled. */
  waitLine?: string
  /** While deciding: its run holds changes not started, which the sign-off offers to start or withdraw. */
  changesWaiting?: true
  /** Its work branch holds commits its pull request does not, in a line. */
  unpublishedLine?: string
  /** Where its branch stands against its base, and bringing the base in while it conflicts. */
  base?: SignOffBaseStandingRow
}

/** One repo's steps in the ticket's merged walkthrough script. */
export interface GroupSignOffRecordingScriptItem {
  id: string
  title: string
  steps: string[]
  open: string
  mustShow: string[]
}

/** One repo's part of the ticket script. */
export interface GroupSignOffRecordingScript {
  projectId: string
  name: string
  items: GroupSignOffRecordingScriptItem[]
}

/** An extra link on the recording. Editable once the primary link is saved. */
export interface GroupSignOffRecordingExtra {
  id: string
  url: string
  label?: string
}

/** A video filed on the report, never a Slack attachment. */
export interface GroupSignOffRecordingVideo {
  id: string
  name: string
}

/** The ticket recording as the group sign-off area shows it. */
export interface GroupSignOffRecordingView {
  script: GroupSignOffRecordingScript[]
  primary?: string
  extras: GroupSignOffRecordingExtra[]
  videos: GroupSignOffRecordingVideo[]
  /** Deciding, and the primary link is missing: Slack cannot be posted yet. */
  needsLoomForSlack: boolean
  /** After sign-off: an edit updates the report only. */
  reportOnly: boolean
  /** The viewer may change the link and upload a video. */
  editable: boolean
}

/** The sign-off as its screens show it. */
export interface GroupSignOffScreen {
  /** Which decision it stands at ({@link groupSignOffStopKey}): what is open on it ends with it. */
  stop: string
  /** Each held repo's sign-off as shown: sent with the decision. */
  stops: GroupStops
  phase: GroupSignOffPhase
  badge: { label: string; tone: ProcessStatusTone }
  title: string
  /** Where it stands, in a line. */
  line: string
  tickets: TicketChipView[]
  repos: GroupSignOffRepoRow[]
  /** What approving would post to the group story's own tickets, while that is still to decide. */
  ticketPost?: TicketPostView
  /** What the decision does: which repos get a pull request. */
  plan?: string
  /** The tick by Approve that deploys the latest build once merged; absent when no repo has a saved deployment. */
  deployTick?: GroupSignOffDeployTick
  /** The deploys an approval asked for, under the pull requests. */
  deployment?: GroupSignOffDeploymentView
  goingLive?: string
  /** The decision's answers; empty but at `deciding`. */
  choices: ProcessParkChoice[]
  /** Answers held for now, with why: Approve while a repo conflicts with its base and Complete is not offered. */
  answerHolds?: ParkAnswerHolds
  /** The lead answer is Complete: sending it completes the work instead of approving it. */
  completes?: true
  reviewHandoff?: GroupReviewHandoffView
  /** Complete cannot be sent: why, naming the repos with work not published. */
  completeBlocked?: string
  /** While completing: hold the final steps, or resume them once held. */
  completeHold?: GroupSignOffCompleteHold
  /** While the run awaits review: Complete, to merge it without the reviewers. */
  mergeMyself?: GroupSignOffMergeMyself
  /** The repos changes can be requested of. */
  sendBack: GroupSignOffRepoRow[]
  canRetry: boolean
  canBringInPushed: boolean
  /** What was filed for this work and is not being left out: what the review handoff's Add offers. */
  filed: GroupSignOffAttachment[]
  /** The ticket's recording, above the shared Slack draft and every repo; absent when the group does not record its work. */
  recording?: GroupSignOffRecordingView
  /** The outputs with an edit not saved: a decision waits for them. */
  unsaved: string[]
  /** What the repos still leave for the person, in a line: nothing only when every repo is clean. */
  leftForYou: { clean: boolean; line: string }
}

/** A stretch of an output's text. An unfilled placeholder stands out. */
export interface SignOffTextSegment {
  text: string
  unfilled: boolean
}

/** An edit as its section shows it. */
export interface SignOffOutputDraftView {
  text: string
  saving: boolean
  notice?: { kind: SignOffOutputDraftNotice; text: string }
  error?: string
  problem?: string
}

/** One repo's document of an output, or the only one. */
export interface SignOffOutputSectionView {
  key: string
  projectId: string
  /** The repo's name; absent for an output with one document for all. */
  heading?: string
  written: boolean
  loading: boolean
  text?: string
  segments: SignOffTextSegment[]
  /** Each placeholder not filled yet, once. */
  unfilled: string[]
  editable: boolean
  draft?: SignOffOutputDraftView
  error?: string
  /** The switch that writes it again at another test detail; absent while it cannot be. */
  tests?: SignOffOutputTestsView
}

/** The Tests switch on a section. */
export interface SignOffOutputTestsView {
  label: string
  /** The detail it is at, or is being rewritten at. */
  value: SignOffOutputTestDetail
  options: { value: SignOffOutputTestDetail; label: string }[]
  rewriting: boolean
  /** What is happening while it is rewritten. */
  note?: string
  error?: string
}

/** One output behind its chip. */
export interface SignOffOutputPanelView {
  label: string
  perRepo: boolean
  sections: SignOffOutputSectionView[]
  /** The repos, by name, whose open pull request's link a shared post lacks. */
  missingPullRequests: string[]
}

/** An output as a chip beside Report, Tests and Build. */
export interface SignOffOutputChipView {
  key: string
  row: Pick<CheckMethodRow, 'id' | 'label' | 'state' | 'available'>
  panel: SignOffOutputPanelView
}

/** What an output's panel does. */
export interface SignOffOutputActions {
  startEdit: (key: string) => void
  changeDraft: (key: string, text: string) => void
  cancelEdit: (key: string) => void
  saveDraft: (key: string) => Promise<boolean>
  /** Put the person's edit over the version that moved on under it. */
  keepEdit: (key: string) => Promise<boolean>
  /** Write the section again with its tests at this detail. */
  rewrite: (key: string, testDetail: SignOffOutputTestDetail) => Promise<boolean>
}

/** How the group sign-off lays out its repos' evidence. */
export type GroupSignOffLayout = 'decision-first' | 'repo-folds' | 'side-by-side'

/** Where a board draws its repo rows, which carry each repo's PR facts and base standing: inside the decision, in the Pull requests card, or nowhere so the evidence carries them. */
export type GroupSignOffRepoRowsPlace = 'decision' | 'pull-requests'

/** How an output's panel lays out its sections. */
export type SignOffOutputLayout = 'stacked' | 'repo-switch' | 'columns'

/** How the page after submitting orders what is left to do. */
export type GroupSignOffSubmittedLayout = 'steps' | 'post-first' | 'columns'
