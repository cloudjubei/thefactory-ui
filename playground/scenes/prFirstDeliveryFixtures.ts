import type {
  DeliverySettings,
  ProcessCleanupList,
  ProcessParkChoice,
  ProcessRunPublication,
} from 'thefactory-tools/types'
import { PROCESS_CLEANUP_HOST_REASONS } from 'thefactory-tools/constants'
import {
  deliveryDraftOf,
  deliverySettingsView,
  processMergeRows,
  processPublicationView,
  processPublishBringInBase,
  processPublishEdits,
  processPublishView,
  processSignOffBaseRows,
  runSignOffAttachmentsView,
  type DeliveryFormDraft,
  type DeliveryMainGroup,
  type DeliveryOwner,
  type ProcessDeliveryData,
  type ProcessDeliveryRepo,
  type ProcessMergeProgress,
  type ProcessPublishEdit,
  type ProcessPublishWhenReady,
  type ProcessPublishNowState,
  type ProcessSignOffBaseRow,
  type SignOffBringInBase,
  type UseProcessCleanup,
} from 'thefactory-ui/headless'

export const DELIVERY_GROUP: DeliveryOwner = { kind: 'group', groupId: 'shop' }
export const DELIVERY_PROJECT: DeliveryOwner = { kind: 'project', projectId: 'shop-web' }

export const DELIVERY_FULL: DeliverySettings = {
  branchTemplate: 'feature/{ticket}-{short}',
  baseBranch: 'dev',
  prFirst: true,
  mergeMethod: 'squash',
}

export const DELIVERY_MAIN_GROUP: DeliveryMainGroup = {
  title: 'Shop',
  type: 'MAIN',
  delivery: DELIVERY_FULL,
}

/** One state of the delivery form: who owns it, what is saved and what is typed. */
export type DeliveryFormState = {
  owner: DeliveryOwner
  saved?: DeliverySettings
  draft?: DeliveryFormDraft
  scope?: boolean
  error?: string
}

export const DELIVERY_FORM_STATES: Record<string, DeliveryFormState> = {
  'group-default': { owner: DELIVERY_GROUP },
  'group-pr-first': { owner: DELIVERY_GROUP, saved: DELIVERY_FULL },
  typing: {
    owner: DELIVERY_GROUP,
    saved: DELIVERY_FULL,
    draft: { ...deliveryDraftOf(DELIVERY_FULL, 'group'), branchTemplate: 'fix/{ticket}' },
  },
  'bad-template': {
    owner: DELIVERY_GROUP,
    draft: { ...deliveryDraftOf(undefined, 'group'), branchTemplate: 'feature/{short}' },
  },
  'bad-base': {
    owner: DELIVERY_GROUP,
    draft: { ...deliveryDraftOf(undefined, 'group'), baseBranch: 'dev branch' },
  },
  'project-inherits': { owner: DELIVERY_PROJECT },
  'project-overrides': {
    owner: DELIVERY_PROJECT,
    saved: { branchTemplate: 'web/{ticket}', prFirst: false, mergeMethod: 'rebase' },
  },
  scope: { owner: DELIVERY_GROUP, scope: true },
  'title-template': {
    owner: DELIVERY_GROUP,
    saved: DELIVERY_FULL,
    draft: {
      ...deliveryDraftOf(DELIVERY_FULL, 'group'),
      prTitleTemplate: '{ticket} {ticketTitle}',
    },
  },
  'title-inherited': {
    owner: DELIVERY_PROJECT,
    saved: { prTitleTemplate: '[{ticket}] {ticketTitle}' },
  },
  'bad-title': {
    owner: DELIVERY_GROUP,
    draft: { ...deliveryDraftOf(undefined, 'group'), prTitleTemplate: '{ticket} {summary}' },
  },
  'save-failed': {
    owner: DELIVERY_GROUP,
    draft: { ...deliveryDraftOf(DELIVERY_FULL, 'group'), baseBranch: 'main' },
    saved: DELIVERY_FULL,
    error: 'The backend is temporarily unavailable. Try again in a moment.',
  },
}

/** The form's view for one state. */
export function deliveryFormView(state: DeliveryFormState, draft: DeliveryFormDraft) {
  const project = state.owner.kind === 'project'
  return deliverySettingsView({
    owner: state.owner,
    title: project ? 'Shop web' : state.scope ? 'Checkout team' : 'Shop',
    ...(project
      ? { mainGroup: DELIVERY_MAIN_GROUP }
      : { groupType: state.scope ? 'SCOPE' : 'MAIN' }),
    saved: state.saved,
    draft,
  })
}

export const deliveryFormDraft = (state: DeliveryFormState): DeliveryFormDraft =>
  state.draft ?? deliveryDraftOf(state.saved, state.owner.kind)

const RUN_WEB = '9e36e753-36eb-4fcc-81b6-381974fae2b2'
const RUN_API = '4c1d2e3f-0a9b-4c8d-9e7f-6a5b4c3d2e1f'

export const PUBLICATION: ProcessRunPublication = {
  remoteBranch: 'feature/abc-123-add-dark-mode',
  localBranch: 'feature/abc-123-add-dark-mode',
  sha: '5f2c9e1a7b3d4c6e8f0a1b2c3d4e5f6a7b8c9d0e',
  onto: '1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b',
  pullRequest: {
    url: 'https://github.com/example/shop-web/pull/42',
    number: 42,
    provider: 'github',
  },
  status: 'open',
  at: Date.parse('2026-11-17T09:00:00.000Z'),
}

const API_PUBLICATION: ProcessRunPublication = {
  ...PUBLICATION,
  remoteBranch: 'feature/abc-123-dark-mode-tokens',
  localBranch: 'feature/abc-123-dark-mode-tokens',
  pullRequest: {
    url: 'https://github.com/example/shop-api/pull/17',
    number: 17,
    provider: 'github',
  },
}

const WEB: ProcessDeliveryRepo = {
  runId: RUN_WEB,
  projectId: 'shop-web',
  legId: 'shop-web',
  name: 'Shop web',
  ticket: 'ABC-123',
  branchTemplate: 'feature/{ticket}-{short}',
  short: 'add-dark-mode',
  prTitle: 'Add a dark mode to the storefront',
  baseBranch: 'dev',
  account: 'shop-bot (GitHub)',
  changed: true,
}

const API: ProcessDeliveryRepo = {
  ...WEB,
  runId: RUN_API,
  projectId: 'shop-api',
  legId: 'shop-api',
  name: 'Shop API',
  short: 'dark-mode-tokens',
  prTitle: 'Serve the dark mode colour tokens',
}

const DOCS: ProcessDeliveryRepo = {
  ...WEB,
  runId: RUN_API,
  projectId: 'shop-docs',
  legId: 'shop-docs',
  name: 'Shop docs',
  short: '',
  prTitle: '',
  changed: false,
}

/** One state of the publish card. */
export type PublishState = {
  data: ProcessDeliveryData
  edits?: Record<string, ProcessPublishEdit>
  publishing?: boolean
  error?: string
  /** The gate offers bringing the base in after a publish that conflicted: offered, or pressed. */
  bringInBase?: 'offered' | 'pressed'
}

const STACKED_WAIT =
  'This run was started on top of factory/shop-api-tokens, whose work has not been approved and brought in yet. Sign that run off and bring its work in first, then try again — this approval stands.'

export const PUBLISH_STATES: Record<string, PublishState> = {
  ready: { data: { repos: [WEB] } },
  group: { data: { repos: [API, WEB, DOCS] } },
  editing: {
    data: { repos: [WEB] },
    edits: { 'shop-web': { short: 'Night theme toggle', prTitle: 'Add a night theme toggle' } },
  },
  'no-branch': {
    data: { repos: [WEB] },
    edits: { 'shop-web': { short: '!!', prTitle: '' } },
  },
  'no-account': { data: { repos: [{ ...WEB, account: undefined }] } },
  'two-accounts': { data: { repos: [API, { ...WEB, account: 'shop-web-bot (GitHub)' }] } },
  publishing: { data: { repos: [WEB] }, publishing: true },
  failed: {
    data: { repos: [WEB] },
    error: 'Someone else pushed to feature/abc-123-add-dark-mode. Nothing was published.',
  },
  notices: {
    data: {
      repos: [
        {
          ...API,
          short: 'tokens',
          notices: [
            'The short name “tokens” is one word; a branch’s short name says what the work is in 2–4 words.',
            'PR Text: The “How to test” section is missing.',
          ],
        },
        { ...WEB, notices: ['PR Text: The “Screenshots” section is missing.'] },
        DOCS,
      ],
    },
  },
  'waits-offered': {
    data: { repos: [{ ...WEB, error: STACKED_WAIT, whenReady: 'offered' }] },
  },
  conflict: {
    data: { repos: [WEB] },
    error: 'The work conflicts with dev in src/theme.ts. Nothing was published.',
    bringInBase: 'offered',
  },
  'conflict-bringing-in': {
    data: { repos: [WEB] },
    error: 'The work conflicts with dev in src/theme.ts. Nothing was published.',
    bringInBase: 'pressed',
  },
  'waits-chosen': {
    data: { repos: [{ ...WEB, error: STACKED_WAIT, whenReady: 'chosen' }] },
  },
}

/** A publish card's state with the person's choice to publish once ready, by run. */
export function withWhenReady(
  state: PublishState,
  chosen: Readonly<Record<string, ProcessPublishWhenReady>>,
): PublishState {
  return {
    ...state,
    data: {
      repos: state.data.repos.map((repo) =>
        chosen[repo.runId] ? { ...repo, whenReady: chosen[repo.runId]! } : repo,
      ),
    },
  }
}

/** What the publish gate offers after a publish that conflicted with its base, as tools words it. */
const UPDATE_BASE_CHOICE: ProcessParkChoice = {
  choice: 'update-base',
  label: 'Bring dev in and re-check',
  detail:
    'The work conflicts with its base. Merge the base into the work, run the checks again, then publish to the same pull request.',
}

/** "Bring in <base>" on a publish card's state, when its gate offers it. */
export function publishBringInBase(state: PublishState): SignOffBringInBase | undefined {
  if (!state.bringInBase) return undefined
  return processPublishBringInBase(
    publishCardView(state),
    [UPDATE_BASE_CHOICE],
    state.bringInBase === 'pressed',
  )
}

const CONFLICTS_WITH_DEV = {
  baseStanding: {
    state: 'conflicts' as const,
    baseRef: 'dev',
    files: ['src/theme.ts', 'src/tokens/colors.ts'],
    readAt: 1,
  },
  baseStandingView: {
    state: 'conflicts' as const,
    badge: 'Conflicts with dev',
    text: 'Bringing dev in conflicts in src/theme.ts, src/tokens/colors.ts.',
    approveWarning: 'Approving will stop on the conflicts with dev. Resolve them first.',
    resolve: {
      label: 'Resolve conflicts',
      detail:
        'An agent brings the base in on the branch under review and resolves the conflicts, the checks run again, and the work comes back to this sign-off. Nothing is merged.',
    },
  },
}

const UP_TO_DATE_WITH_DEV = {
  baseStanding: { state: 'clean' as const, baseRef: 'dev', readAt: 2 },
  baseStandingView: {
    state: 'clean' as const,
    badge: 'Up to date',
    text: 'Has everything on dev and merges cleanly.',
  },
}

const PUSHED_SINCE_PUBLISH = {
  baseStanding: { ...UP_TO_DATE_WITH_DEV.baseStanding, pushed: { commits: 1, sha: '1a4a545' } },
  baseStandingView: {
    ...UP_TO_DATE_WITH_DEV.baseStandingView,
    pushed: {
      text: '1 commit pushed since publish',
      bringIn: {
        label: 'Bring them in',
        detail:
          'Their commits are merged into the work, the checks run again, and the pull request is updated. Nothing is merged into the base.',
      },
    },
  },
}

const RUN_ATTACHMENTS = {
  attachments: [
    {
      evidenceId: 'shot-1',
      projectId: 'web',
      kind: 'screenshot' as const,
      name: 'Settings screen, dark',
      mediaType: 'image/png',
      downloadPath: '/projects/web/review-evidence/shot-1/content?download=true',
    },
    {
      evidenceId: 'shot-2',
      projectId: 'web',
      kind: 'screenshot' as const,
      name: 'Settings screen, light',
      mediaType: 'image/png',
      downloadPath: '/projects/web/review-evidence/shot-2/content?download=true',
    },
    {
      evidenceId: 'walk-1',
      projectId: 'web',
      kind: 'recording' as const,
      name: 'Settings walkthrough',
      mediaType: 'video/mp4',
      downloadPath: '/projects/web/review-evidence/walk-1/content?download=true',
    },
    {
      evidenceId: 'notes-1',
      projectId: 'web',
      kind: 'file' as const,
      name: 'Release notes.pdf',
      mediaType: 'application/pdf',
      downloadPath: '/projects/web/review-evidence/notes-1/content?download=true',
    },
    {
      evidenceId: 'loom-1',
      projectId: 'web',
      kind: 'link' as const,
      name: 'Loom walkthrough',
      url: 'https://www.loom.com/share/settings',
    },
  ],
  canRemove: true,
}
const runAttachments = (
  removing: string[] = [],
  fetches: Record<string, { busy: boolean; error?: string }> = {},
) =>
  runSignOffAttachmentsView(
    { data: RUN_ATTACHMENTS, readError: null, actionError: null, removing, fetches },
    (id) => (id === 'web' ? 'Web' : id),
  )

/** A run's sign-off attachments of every kind: each with Download (a link with Open) and Remove, one being removed, one downloading. */
export const RUN_SIGN_OFF_ATTACHMENT_STATES = {
  'run-attachments': runAttachments(),
  'run-attachment-removing': runAttachments(['shot-1']),
  'run-attachment-downloading': runAttachments([], { 'walk-1': { busy: true } }),
}

/** A run's base standing at its sign-off: conflicting, being brought in, brought in, and with commits pushed since publish. */
export const RUN_SIGN_OFF_BASE_STATES: Record<
  | 'sign-off-conflict'
  | 'sign-off-bringing-in'
  | 'sign-off-brought-in'
  | 'sign-off-pushed'
  | 'sign-off-pushed-bringing-in',
  ProcessSignOffBaseRow[]
> = {
  'sign-off-pushed': processSignOffBaseRows({ repos: [{ ...WEB, ...PUSHED_SINCE_PUBLISH }] }, []),
  'sign-off-pushed-bringing-in': processSignOffBaseRows(
    { repos: [{ ...WEB, ...PUSHED_SINCE_PUBLISH }] },
    [],
    [WEB.runId],
  ),
  'sign-off-conflict': processSignOffBaseRows({ repos: [{ ...WEB, ...CONFLICTS_WITH_DEV }] }, []),
  'sign-off-bringing-in': processSignOffBaseRows({ repos: [{ ...WEB, ...CONFLICTS_WITH_DEV }] }, [
    WEB.runId,
  ]),
  'sign-off-brought-in': processSignOffBaseRows(
    { repos: [{ ...WEB, ...UP_TO_DATE_WITH_DEV }] },
    [],
  ),
}

export function publishCardView(state: PublishState) {
  return processPublishView(state.data, state.edits ?? processPublishEdits(state.data), {
    publishing: state.publishing ?? false,
    ...(state.error ? { error: state.error } : {}),
  })
}

export const PUBLICATION_STATES = {
  open: processPublicationView(PUBLICATION)!,
  merged: processPublicationView({ ...PUBLICATION, status: 'merged' })!,
  closed: processPublicationView({ ...PUBLICATION, status: 'closed' })!,
  'no-pull-request': processPublicationView({
    remoteBranch: PUBLICATION.remoteBranch,
    localBranch: PUBLICATION.localBranch,
    sha: PUBLICATION.sha,
    onto: PUBLICATION.onto,
    status: 'open',
    at: PUBLICATION.at,
  })!,
}

const merging = (
  repo: ProcessDeliveryRepo,
  publication: ProcessRunPublication,
  merge: Omit<ProcessMergeProgress, 'at'>,
): ProcessDeliveryRepo => ({ ...repo, publication, merge: { ...merge, at: PUBLICATION.at } })

const CHECKS = 'https://github.com/example/shop-web/pull/42/checks'

export const MERGE_STATES = {
  'bringing-in-base': processMergeRows({
    repos: [merging(WEB, PUBLICATION, { phase: 'bringing-in-base', method: 'squash' })],
  }),
  'waiting-for-checks': processMergeRows({
    repos: [merging(WEB, PUBLICATION, { phase: 'waiting-for-checks', checksUrl: CHECKS })],
  }),
  merged: processMergeRows({
    repos: [merging(WEB, { ...PUBLICATION, status: 'merged' }, { phase: 'merged' })],
  }),
  'already-merged': processMergeRows({
    repos: [merging(WEB, { ...PUBLICATION, status: 'merged' }, { phase: 'already-merged' })],
  }),
  conflict: processMergeRows({ repos: [merging(WEB, PUBLICATION, { phase: 'conflict' })] }),
  'checks-failed': processMergeRows({
    repos: [
      merging(WEB, PUBLICATION, {
        phase: 'checks-failed',
        checksUrl: CHECKS,
        failedChecks: ['build', 'e2e'],
      }),
    ],
  }),
  legs: processMergeRows({
    repos: [
      merging(API, { ...API_PUBLICATION, status: 'merged' }, { phase: 'merged' }),
      merging(WEB, PUBLICATION, { phase: 'waiting-for-checks', checksUrl: CHECKS }),
    ],
  }),
}

export type MergeStateId = keyof typeof MERGE_STATES

const cleanupOf = (list: ProcessCleanupList): UseProcessCleanup => ({
  list,
  loadError: null,
  actionError: null,
  busy: false,
  setItemSelected: async () => {},
  setOff: async () => {},
})

/** A cleanup list with two context docs the run found untracked: unticked, with their reason. */
export const CONTEXT_DOC_CLEANUP = cleanupOf({
  runId: RUN_WEB,
  off: false,
  hasStep: true,
  items: [
    {
      id: 'path::docs/dark-mode-plan.md',
      kind: 'path',
      ref: 'docs/dark-mode-plan.md',
      label: 'docs/dark-mode-plan.md',
      reason: PROCESS_CLEANUP_HOST_REASONS.contextDoc,
      registeredBy: 'host',
      defaultSelected: false,
      selected: false,
    },
    {
      id: 'path::notes/colour-audit.md',
      kind: 'path',
      ref: 'notes/colour-audit.md',
      label: 'notes/colour-audit.md',
      reason: PROCESS_CLEANUP_HOST_REASONS.contextDoc,
      registeredBy: 'host',
      defaultSelected: false,
      selected: true,
    },
    {
      id: 'path::.factory/evidence/run-1',
      kind: 'path',
      ref: '.factory/evidence/run-1',
      label: 'Screen captures of this run',
      reason: PROCESS_CLEANUP_HOST_REASONS.evidence,
      registeredBy: 'host',
      defaultSelected: true,
      selected: true,
    },
  ],
})

/** Publish now, as each press stands. */
export const PUBLISH_NOW_STATES: Record<string, ProcessPublishNowState> = {
  idle: { phase: 'idle' },
  publishing: { phase: 'publishing' },
  sent: { phase: 'sent' },
  refused: { phase: 'refused', error: STACKED_WAIT },
}
