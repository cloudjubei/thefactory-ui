import type {
  GroupSignOffLayout,
  GroupSignOffSubmittedLayout,
  SignOffOutputLayout,
} from './groupSignOffTypes'

/** Where a leg's run keeps how its group run builds. */
export const GROUP_BUILD_MODE_INPUT_KEY = 'groupBuildMode'

/** The event every fill and edit of a group run's sign-off rides on. */
export const GROUP_SIGN_OFF_EVENT = 'process:group-run-update'

/** Waits before each retry of a failed sign-off read, in order. */
export const GROUP_SIGN_OFF_READ_RETRY_MS: readonly number[] = [2_000, 5_000, 15_000]

/** The wait between retries once {@link GROUP_SIGN_OFF_READ_RETRY_MS} is used up. */
export const GROUP_SIGN_OFF_READ_RETRY_EVERY_MS = 30_000

/** What a person may put in an output at most, as the route takes it. */
export const SIGN_OFF_OUTPUT_MAX_CHARS = 200_000

export const GROUP_SIGN_OFF_LAYOUTS: readonly GroupSignOffLayout[] = [
  'decision-first',
  'repo-folds',
  'side-by-side',
]
export const GROUP_SIGN_OFF_DEFAULT_LAYOUT: GroupSignOffLayout = 'decision-first'
export const GROUP_SIGN_OFF_LAYOUT_LABELS: Record<GroupSignOffLayout, string> = {
  'decision-first': 'Decision first',
  'repo-folds': 'Repo folds',
  'side-by-side': 'Side by side',
}

export const SIGN_OFF_OUTPUT_LAYOUTS: readonly SignOffOutputLayout[] = [
  'stacked',
  'repo-switch',
  'columns',
]
export const SIGN_OFF_OUTPUT_DEFAULT_LAYOUT: SignOffOutputLayout = 'stacked'
export const SIGN_OFF_OUTPUT_LAYOUT_LABELS: Record<SignOffOutputLayout, string> = {
  stacked: 'Stacked',
  'repo-switch': 'One repo at a time',
  columns: 'Columns',
}

export const GROUP_SIGN_OFF_SUBMITTED_LAYOUTS: readonly GroupSignOffSubmittedLayout[] = [
  'steps',
  'post-first',
  'columns',
]
export const GROUP_SIGN_OFF_SUBMITTED_DEFAULT_LAYOUT: GroupSignOffSubmittedLayout = 'steps'
export const GROUP_SIGN_OFF_SUBMITTED_LAYOUT_LABELS: Record<GroupSignOffSubmittedLayout, string> = {
  steps: 'In order',
  'post-first': 'Post first',
  columns: 'Columns',
}

const plural = (count: number, one: string, many = `${one}s`): string =>
  `${count} ${count === 1 ? one : many}`

const alreadyOpen = (count: number): string =>
  count === 0 ? '' : ` ${plural(count, 'pull request')} ${count === 1 ? 'is' : 'are'} already open.`

export const GROUP_REVIEW_HANDOFF_TEXT = {
  heading: 'Slack review handoff',
  effect:
    'Sending the Slack message starts tracking the open PRs. It does not approve or merge them.',
  preview: 'Preview Slack message',
  noDestination: 'Slack destination is not available.',
  send: 'Send Slack message & await review',
  sending: 'Sending Slack message…',
  retry: 'Retry Slack send',
  manual: 'Slack posting is off. Copy the update, post it in Slack yourself, then say so here.',
  copy: 'Copy Slack message',
  copied: 'Copied. Posting is still up to you.',
  copyFailed: 'Select and copy the preview text.',
  confirm: 'I posted it myself',
  confirmTitle: 'You posted it yourself',
  confirmDetail:
    'This records your post and starts tracking the open PRs. Overseer won’t send anything or merge any PRs.',
  confirmLabel: 'Record & await review',
  ownPostLink: 'Message link',
  ownPostLinkPlaceholder: 'https://…slack.com/archives/…',
  ownPostUnlinked: 'Optional. Without it, the ticket won’t move and replies won’t be watched.',
  ownPostLinked: 'The ticket moves to in review and replies are watched.',
  recordedLinked: 'You posted it yourself. Replies to it are watched.',
  recordedUnlinked:
    'Recorded without a message link: the ticket won’t move and replies won’t be watched.',
  failed: 'The review handoff did not go through.',
  notPosted: 'Slack did not receive the message. You can retry.',
  confirming: 'Recording your post…',
  unconfirmed: 'Delivery unconfirmed',
  uncertain:
    'We couldn’t confirm delivery. Check Slack before taking another action. Sending again is disabled.',
  retryRisk:
    'We couldn’t confirm delivery for this attempt. Check Slack first: retrying could post a duplicate message.',
  awaiting: 'Awaiting review',
  completed: 'Completed',
  tracking: 'Review handoff',
  reviewStatus: 'Review status',
  update: 'Review update',
  startingTracking: 'Delivery is recorded, but review tracking has not started.',
  resume: 'Resume review tracking',
  resuming: 'Resuming review tracking…',
  resumeDetail: 'The Slack delivery is already recorded. Resuming won’t send another message.',
  resumeFailed: 'Review tracking could not be resumed.',
  mergeCount: (merged: number, total: number) =>
    `${merged} of ${total} required pull requests verified merged.`,
  completeLine: 'All required pull requests were verified merged.',
} as const

export const GROUP_SIGN_OFF_TEXT = {
  badge: 'Sign off',
  submittedBadge: 'Submitted',
  submittingBadge: 'Opening',
  failedBadge: 'Needs a retry',
  building: 'Building',
  ended: 'Ended',
  decidingLine: 'Every repo is finished. One decision covers them all.',
  changesLine: (repos: string, many: boolean) =>
    `${repos} ${many ? 'have' : 'has'} changes waiting to start. Start or withdraw them, then decide.`,
  buildingLine: (finished: number, total: number) =>
    `${finished} of ${total} repos finished. The sign-off opens once they all are.`,
  endedLine: 'This work ended without a sign-off.',
  plan: (toOpen: number, opened: number) =>
    `${toOpen === 0 ? 'Approving opens no pull requests.' : `Approving opens ${plural(toOpen, 'pull request')}.`}${alreadyOpen(opened)}`,
  submittedLine: (opened: number, total: number) =>
    total === 0
      ? 'No repo needed a pull request.'
      : `${opened} of ${plural(total, 'pull request')} open.`,
  nothingLeft: 'Nothing is left for you.',
  leftLine: (repos: readonly string[]) =>
    repos.length === 0
      ? 'Something is still left for you on a repo.'
      : `Still left for you — ${repos.join('; ')}.`,
  leftNeedsYou: (count: number) => plural(count, 'Needs-you item'),
  leftFollowUps: (count: number) => plural(count, 'code-review follow-up'),
  leftChanges: (count: number) => `${plural(count, 'change')} waiting to start`,
  goingLive: 'Going live',
  repos: 'Repos',
  evidence: 'Evidence',
  noRun: 'This repo has no run to show.',
  openRun: 'Open its run',
  pullRequests: 'Pull requests',
  retry: 'Try again',
  retryLine: 'What opened stays open. This tries the rest.',
  post: 'Post',
  attach: 'What to attach',
  attachNone: 'Nothing to attach.',
  download: 'Download',
  opening: 'Fetching…',
  openLink: 'Open',
  downloadFailed: 'The file could not be fetched.',
  noSaver: 'This app cannot save files here.',
  recording: 'Recording',
  wholeTicket: 'Whole ticket',
  recordingNeeded: 'Loom link needed for Slack',
  recordingSaved: 'Loom link saved',
  recordingHint: 'Saved links fill the walkthrough in the shared Slack message.',
  addLoomForSlack: 'Add a Loom link to post to Slack',
  recordingReportOnly: 'Updates the report only',
  recordingScript: 'Walkthrough script',
  recordingLinkLabel: 'Primary Loom link',
  saveLink: 'Save link',
  uploadVideo: 'Upload video',
  addAnotherRecording: 'Add another recording',
  recordingExtraLabel: 'Label (optional)',
  recordingExtraLink: 'Loom link',
  addExtra: 'Add',
  editExtra: 'Edit',
  removeExtra: 'Remove',
  saveExtra: 'Save',
  cancelExtra: 'Cancel',
  reportAttachment: 'Report attachment',
  recordingLinkFailed: 'Could not save the Loom link.',
  recordingExtraFailed: 'Could not save the recording.',
  recordingExtraRemoveFailed: 'Could not remove the recording.',
  recordingExtraLabelLine: 'A label stays on one line.',
  recordingUploadFailed: 'Could not upload the recording.',
  recordingUploadNoSender: 'This app cannot upload the recording from the device.',
  whichRepo: 'Which repo needs changes?',
  whichRepoLabel: 'Repo to send back',
  unsaved: (labels: string) => `Save or cancel your edit to ${labels} first.`,
  readFailed: 'The sign-off could not be read.',
  decideFailed: 'The decision did not go through.',
  retryFailed: 'The pull requests could not be tried again.',
  revive: 'Revive',
  reviveFailed: 'Revive did not go through.',
  bringInFailed: 'Their commits could not be brought in.',
  loading: 'Reading the sign-off…',
  held: 'Decided once for all repos, at the group sign-off',
  heldBadge: 'Group sign-off',
  heldLine: 'Waits for the group sign-off',
  finished: 'Finished',
  openGroup: 'Open the group sign-off',
} as const

export const GROUP_SIGN_OFF_CHOICE_TEXT = {
  approve: 'Approve',
  approveDoes: (toOpen: number, opened: number) =>
    `${toOpen === 0 ? 'Signs off every repo. No pull request opens.' : `Opens ${plural(toOpen, 'pull request')}, fills the links into the outputs and shows what to attach.`}${alreadyOpen(opened)}`,
  requestChanges: 'Request changes',
  requestChangesDoes: 'Sends one repo back with a note. The repos that build on it follow.',
  reject: 'Reject',
  rejectDoes: 'Ends the work in every repo.',
  rejectConfirm: 'Reject the work in every repo? No pull request opens.',
  rejectConfirmLabel: 'Reject all of it',
} as const

export const GROUP_SIGN_OFF_COMPLETE_TEXT = {
  label: 'Complete',
  does: (
    pullRequests: number,
    ticketKey?: string,
    moveTo?: string,
    bringsIn?: { baseRef: string; repos: string },
  ) => {
    const merges = plural(pullRequests, 'pull request')
    const move = ticketKey && moveTo ? `, then moves ${ticketKey} to ${moveTo}` : ''
    return bringsIn
      ? `Brings ${bringsIn.baseRef} into ${bringsIn.repos} first, then merges ${merges}${move}`
      : `Merges ${merges}${move}`
  },
  theBase: 'the base',
  badge: 'Completing',
  starting: 'Completing…',
  resolving: (repos: string) => `Resolving conflicts in ${repos}, then merging…`,
  merging: (pullRequests: number, ticketKey?: string, moveTo?: string) =>
    ticketKey && moveTo
      ? `Merging ${plural(pullRequests, 'pull request')}, then moving ${ticketKey} to ${moveTo}…`
      : `Merging ${plural(pullRequests, 'pull request')}…`,
  failed: 'Complete did not go through.',
  hold: 'Hold',
  resume: 'Resume',
  heldBadge: 'Held',
  heldLine: 'Held. Nothing merges until you resume.',
  holdFailed: 'Hold did not go through.',
  resumeFailed: 'Resume did not go through.',
  unpublished: (repos: string) => `Unpublished work in ${repos}: Publish again first.`,
  unpublishedRepo: 'Has work not published yet.',
} as const

/** Merging a run that awaits review without the reviewers: Complete, offered on the review's card. */
export const GROUP_HANDOFF_MERGE_TEXT = {
  label: 'Merge it myself',
  does: (bases: string, pullRequests: number, ticketKey?: string, moveTo?: string) => {
    const merges =
      pullRequests === 1
        ? 'the pull request'
        : pullRequests === 2
          ? 'both pull requests'
          : `all ${pullRequests} pull requests`
    const move = ticketKey && moveTo ? `, then moves ${ticketKey} to ${moveTo}` : ''
    return `Brings in ${bases}, resolves conflicts, merges ${merges}${move}`
  },
  confirmTitle: 'Merge it yourself?',
  confirmDetail: (does: string) =>
    `${does}. The run stops waiting on the review and finishes once everything is merged.`,
  confirmLabel: 'Merge it myself',
} as const

export const GROUP_SIGN_OFF_PR_BADGE = {
  waiting: { label: 'Not finished', tone: 'queued' },
  unread: { label: 'Could not read', tone: 'stuck' },
  'to-open': { label: 'Gets a pull request', tone: 'review' },
  'left-out': { label: 'No pull request', tone: 'empty' },
  opening: { label: 'Opening', tone: 'working' },
  opened: { label: 'Opened', tone: 'done' },
  failed: { label: 'Failed', tone: 'stuck' },
  'by-hand': { label: 'Open by hand', tone: 'review' },
  merged: { label: 'Merged', tone: 'done' },
} as const

export const GROUP_SIGN_OFF_PR_TEXT = {
  waiting: 'Still working.',
  unread: 'Its change could not be read, so approving stops here.',
  openPullRequest: 'Open the pull request',
  byHandLine: 'This host cannot open one for us. Open it from here.',
  byHandLink: 'Open it on the host',
  mergedLine: 'Its work went in without a pull request.',
  files: (files: number, generated: number) =>
    generated > 0
      ? `${plural(files, 'file')}, ${generated} generated left out`
      : plural(files, 'file'),
} as const

export const GROUP_SIGN_OFF_ATTACHMENT_KINDS = {
  screenshot: 'Screenshot',
  recording: 'Recording',
  file: 'File',
  link: 'Link',
} as const

/**
 * How long a rewrite of one output may take before the person is told it
 * failed and the switch goes back. A model writes it, so the usual call limit
 * is far too short; without a limit a stalled call would hold the switch forever.
 */
export const SIGN_OFF_OUTPUT_REWRITE_TIMEOUT_MS = 3 * 60_000

export const SIGN_OFF_OUTPUT_TEXT = {
  edit: 'Edit',
  save: 'Save',
  cancel: 'Cancel',
  copy: 'Copy',
  discard: 'Discard my edit',
  keep: 'Save mine over it',
  useNew: 'Use the new text',
  newText: 'The new text',
  notWritten: 'Not written yet.',
  loading: 'Reading…',
  readFailed: 'This could not be read.',
  saveFailed: 'The edit could not be saved.',
  changedNotice: 'This changed while you were editing. Your text is kept here, not saved yet.',
  closedNotice: 'The sign-off is decided, so this edit was not saved. Your text is kept here.',
  empty: 'Write something first.',
  tooLong: (max: number) => `Keep it under ${max.toLocaleString('en-GB')} characters.`,
  toFill: (count: number) => `${count} to fill`,
  toWrite: (count: number) => `${count} to write`,
  linksMissing: (count: number) =>
    count === 1 ? '1 PR link missing' : `${count} PR links missing`,
  missingLinks: 'No link yet to the pull request of:',
  stillToFill: 'Still to fill:',
  nothing: 'No outputs for this work.',
  tests: 'Tests',
  rewriting: (detail: string) => `Rewriting with ${detail.toLowerCase()} tests…`,
  rewriteFailed: 'It could not be rewritten.',
  rewriteTimedOut: 'The rewrite took too long, so nothing changed. Try again.',
} as const

/** Removing an attachment from a sign-off — its citations too: asked first, its record kept. */
export const GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT = {
  remove: 'Remove',
  label: (name: string) => `Remove ${name}`,
  confirm: (name: string) =>
    `Remove ${name}? The pull requests and the Slack post leave it out, and the messages stop citing it. It stays filed.`,
  keep: 'Keep',
  failed: 'The attachment could not be removed.',
} as const

/** The statuses of a group run whose sign-off can no longer change. */
export const GROUP_SIGN_OFF_ENDED_STATUSES: readonly string[] = ['succeeded', 'failed', 'cancelled']
