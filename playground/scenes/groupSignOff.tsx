import { useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import {
  ApiProvider,
  AppSettingsProvider,
  AuthProvider,
  FilesProvider,
  GROUP_SIGN_OFF_DEFAULT_LAYOUT,
  GROUP_SIGN_OFF_LAYOUT_LABELS,
  GROUP_SIGN_OFF_LAYOUTS,
  GROUP_SIGN_OFF_SUBMITTED_DEFAULT_LAYOUT,
  GROUP_SIGN_OFF_SUBMITTED_LAYOUT_LABELS,
  GROUP_SIGN_OFF_SUBMITTED_LAYOUTS,
  GROUP_SIGN_OFF_TEXT,
  fillManagedRecordingBlock,
  groupRecordingLoomText,
  groupSignOffScreen,
  ProjectsProvider,
  SIGN_OFF_OUTPUT_DEFAULT_LAYOUT,
  SIGN_OFF_OUTPUT_LAYOUT_LABELS,
  SIGN_OFF_OUTPUT_LAYOUTS,
  signOffOutputChips,
  signOffSectionKey,
  type GroupSignOffData,
  type GroupSignOffLayout,
  type GroupSignOffRepo,
  type GroupSignOffRepoRow,
  type GroupSignOffState,
  type GroupSignOffSubmittedLayout,
  type SignOffOutputActions,
  type SignOffOutputChipView,
  type SignOffOutputDocument,
  type SignOffOutputDraft,
  type SignOffOutputLayout,
  type SyncKVStorage,
} from 'thefactory-ui/headless'
import {
  Button,
  CheckChip,
  GroupSignOff,
  SegmentedControl,
  type GroupRecordingControls,
  SignOffOutputPanel,
} from 'thefactory-ui/web'
import type { StorySignoffExtraChip } from '../../src/web/compound/process/StorySignoffReview'
import type { Scene, SceneState } from '../showcase/types'
import {
  REVIEW_HANDOFF_CASES,
  reviewHandoffFixture,
  useReviewHandoffDemo,
  type ReviewHandoffCase,
  HANDOFF_UPLOAD,
} from './groupReviewHandoffFixtures'
import {
  RUN_SIGN_OFF_OUTPUT_ACTIONS,
  runSignOffOutputPanel,
  type RunSignOffOutputState,
} from './runSignOffOutputsFixtures'
import { EVIDENCE_ROUTES } from './evidenceLinksFixtures'
import { GroupSignOffDemoShowcase } from './groupSignOffDemo'
import { OnFixtures } from './onFixtures'
import { TicketFeedbackDemo } from './ticketFeedback'
import { TicketUpdateDemo } from './ticketUpdate'

const noop = () => {}
const refused = async () => false
const page = (node: ReactNode) => (
  <MemoryRouter>
    <div className="w-[1020px] max-w-full p-4">{node}</div>
  </MemoryRouter>
)

const MEMORY: SyncKVStorage = { get: () => null, set: noop, keys: () => [] }
const NO_TOKEN = { read: () => null, write: noop }

/** Signed out with no backend: the note box reads no files, so it draws only what it is given. */
const withFiles = (node: ReactNode) => (
  <AuthProvider storage={NO_TOKEN}>
    <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="web">
      <AppSettingsProvider storage={MEMORY}>
        <ProjectsProvider>
          <FilesProvider>{page(node)}</FilesProvider>
        </ProjectsProvider>
      </AppSettingsProvider>
    </ApiProvider>
  </AuthProvider>
)

const BE_PR = `Title: ENG-214 Show the renewal date on the plan page

## What changed
- \`GET /plans/:id\` returns \`renewsOn\`.
- Plans with no renewal date return \`null\`.

## Ticket
{{ticket}}

## Proof
Tests pass. See the walkthrough: {{loom}}`

const WEB_PR = `Title: ENG-214 Renewal date on the plan page

## What changed
- The plan page shows "Renews on 14 March".
- It says nothing when a plan has no date.

## Needs first
{{pr:acme-be}}

## Ticket
{{ticket}}`

const SLACK = `:rocket: *ENG-214 Renewal date on the plan page* is ready for review

Ticket: {{ticket}}
Backend: {{pr:acme-be}}
Web: {{pr:acme-web}}
Walkthrough: {{loom}}

Merge the backend first, then the web.`

const SLACK_FILLED = `:rocket: *ENG-214 Renewal date on the plan page* is ready for review

Ticket: https://acme.atlassian.net/browse/ENG-214
Backend: https://github.com/acme/acme-be/pull/481
Web: https://github.com/acme/acme-web/pull/1207
Walkthrough: https://www.loom.com/share/8c1d2f

Merge the backend first, then the web.`

const repo = (
  projectId: string,
  title: string,
  over: Partial<GroupSignOffRepo> = {},
): GroupSignOffRepo => ({
  legId: projectId,
  projectId,
  title,
  status: 'at-sign-off',
  runId: `run-${projectId}`,
  branch: `factory/eng-214-${projectId}`,
  baseRef: 'main',
  evidence: [],
  pullRequest: {
    state: 'to-open',
    title: `ENG-214 ${title}`,
    files: ['a.ts', 'b.ts', 'c.ts', 'd.ts'],
    generated: [],
  },
  leftForYou: { needsYou: 0, followUps: 0, changes: 0 },
  ...over,
})

const BE = repo('acme-be', 'Return the renewal date')
const WEB = repo('acme-web', 'Renewal date on the plan page', {
  pullRequest: {
    state: 'to-open',
    title: 'ENG-214 Renewal date on the plan page',
    files: ['plan.tsx', 'plan.css'],
    generated: ['api.gen.ts'],
  },
})
const SDK = repo('acme-sdk', 'Regenerate the client', {
  pullRequest: {
    state: 'left-out',
    leftOut: 'Only generated files changed, so it needs no pull request.',
    files: [],
    generated: ['client.gen.ts'],
  },
})

const OUTPUTS: GroupSignOffData['outputs'] = [
  {
    label: 'PR Text',
    perRepo: true,
    sections: [
      { projectId: 'acme-be', evidenceId: 'pr-be' },
      { projectId: 'acme-web', evidenceId: 'pr-web' },
    ],
  },
  {
    label: 'Slack Message',
    perRepo: false,
    sections: [{ projectId: 'acme-be', evidenceId: 'slack' }],
  },
]

const doc = (
  evidenceId: string,
  label: string,
  projectId: string,
  text: string,
): SignOffOutputDocument => ({ evidenceId, projectId, label, text, editable: true })

const DOCUMENTS = {
  'pr-be': doc('pr-be', 'PR Text', 'acme-be', BE_PR),
  'pr-web': doc('pr-web', 'PR Text', 'acme-web', WEB_PR),
  slack: doc('slack', 'Slack Message', 'acme-be', SLACK),
}

/** The same outputs for a group that does not record its work: no walkthrough line, no {{loom}}. */
const DOCUMENTS_NOT_RECORDED = {
  'pr-be': doc('pr-be', 'PR Text', 'acme-be', BE_PR.replace(' See the walkthrough: {{loom}}', '')),
  'pr-web': DOCUMENTS['pr-web'],
  slack: doc('slack', 'Slack Message', 'acme-be', SLACK.replace('Walkthrough: {{loom}}\n', '')),
}

/**
 * What each recording screen shows once it has settled:
 * - missing: script open, “Add a Loom link to post to Slack”, Slack still has {{loom}}.
 * - saved: script collapsed, primary link, upload and “Add another recording” still visible, pill “Loom link saved”.
 * - upload: a video named as a report attachment, no primary, {{loom}} still unresolved. No “Add another recording”.
 * - switch: the recording stays above the evidence while the repo control changes.
 * - draft: an edited Slack draft, then Save link rewrites only the managed block.
 * - extras: primary saved, script collapsed. A labeled extra (Mobile) then an unlabeled link.
 *   “Add another recording” stays under them. The Slack draft lists the primary, then
 *   “Mobile <url>”, then the bare url, and keeps the note above and the pasted link below.
 *   Add, edit and remove follow that saved order and leave the note and pasted link.
 * - report: submitted, “Updates the report only”, fields open, Slack text stays put.
 * - report-extras: the same two extras on the submitted sign-off, “Updates the report only”,
 *   badge “Submitted”. Add, edit and remove change the list only. The Slack text, including
 *   “Signed off.”, and the submitted state stay as they were.
 * - report-readonly: the same area, link and video, no fields.
 */
const RECORDING_SCRIPT: GroupSignOffData['recording']['script'] = [
  {
    projectId: 'acme-web',
    items: [
      {
        id: 'renewal',
        projectId: 'acme-web',
        evidenceId: 'loom-1',
        title: 'The renewal date on a live plan',
        open: 'The staging app, signed in as a paying customer',
        steps: ['Open the plan page', 'Point at the renewal date', 'Open a plan with no date'],
        mustShow: ['"Renews on" with a date', 'No line on the plan with no date'],
      },
    ],
  },
]

const PRIMARY_LINK = 'https://www.loom.com/share/8c1d2f'

const RECORDING_EMPTY: GroupSignOffData['recording'] = {
  script: RECORDING_SCRIPT,
  extras: [],
  videos: [],
}

const RECORDING_SAVED: GroupSignOffData['recording'] = {
  ...RECORDING_EMPTY,
  primary: PRIMARY_LINK,
}

const RECORDING_UPLOAD: GroupSignOffData['recording'] = {
  ...RECORDING_EMPTY,
  videos: [{ id: 'vid-1', name: 'renewal-date.mp4', evidenceId: 'vid-1' }],
}

const DRAFT_AROUND_LOOM = `Note before the walkthrough.
{{loom}}
See also https://pasted.example/keep`

const EXTRA_MOBILE = {
  id: 'mobile',
  url: 'https://www.loom.com/share/mobile',
  label: 'Mobile',
}
const EXTRA_BARE = { id: 'bare', url: 'https://www.loom.com/share/bare' }
const EXTRAS_START = [EXTRA_MOBILE, EXTRA_BARE]
const EXTRAS_DRAFT = fillManagedRecordingBlock(
  DRAFT_AROUND_LOOM,
  groupRecordingLoomText({ primary: PRIMARY_LINK, extras: EXTRAS_START }),
)
const EXTRAS_REPORT_SLACK = `${EXTRAS_DRAFT}\nSigned off.`

const SLACK_KEY = signOffSectionKey('Slack Message', 'acme-be')

const POST_COMMENT = `Signed off: Return the renewal date.

- Return the renewal date`
const POSTING_BE: GroupSignOffRepo = {
  ...BE,
  ticketPost: {
    connectionBound: true,
    tickets: [{ provider: 'jira', externalId: 'ENG-214', posts: true }],
    comment: POST_COMMENT,
    transition: 'Done',
  },
}
const POSTING_WEB: GroupSignOffRepo = {
  ...WEB,
  ticketPost: {
    connectionBound: true,
    tickets: [{ provider: 'jira', externalId: 'ENG-215', posts: true }],
    comment: POST_COMMENT,
  },
}
const HELD_BE: GroupSignOffRepo = {
  ...BE,
  ticketPost: {
    connectionBound: true,
    tickets: [
      {
        provider: 'jira',
        externalId: 'ENG-214',
        posts: false,
        why: 'Connector write-back is off, so nothing is posted',
      },
    ],
  },
}

const data = (over: Partial<GroupSignOffData> = {}): GroupSignOffData => ({
  groupRunId: 'group-run',
  title: 'Renewal date on the plan page',
  status: 'parked',
  canDecide: true,
  canRetry: false,
  canEditOutputs: true,
  tickets: [
    {
      provider: 'jira',
      externalId: 'ENG-214',
      url: 'https://acme.atlassian.net/browse/ENG-214',
      title: 'Renewal date on the plan page',
    },
  ],
  repos: [BE, WEB],
  outputs: OUTPUTS,
  goingLive: {
    steps: [],
    words: 'Merge acme-be first, then acme-web.',
  },
  recordingRequired: false,
  recording: { script: [], extras: [], videos: [] },
  attachments: [],
  leftForYou: { needsYou: 0, followUps: 0, changes: 0, clean: true },
  canRevive: false,
  ...over,
})

const state = (over: Partial<GroupSignOffState> = {}): GroupSignOffState => ({
  data: undefined,
  readError: null,
  acting: undefined,
  actionError: null,
  documents: DOCUMENTS,
  documentErrors: {},
  drafts: {},
  saving: [],
  fetches: {},
  testDetails: {},
  rewriting: [],
  rewriteErrors: {},
  recordingBusy: undefined,
  recordingError: null,
  ...over,
})

const nameOf = (id: string) => id

const MISSING_LINK = data({
  outputs: [OUTPUTS[0]!, { ...OUTPUTS[1]!, missingPullRequests: ['acme-web'] }],
})

const MISSING_LINK_HELD = state({
  documents: {
    ...DOCUMENTS,
    slack: doc(
      'slack',
      'Slack Message',
      'acme-be',
      SLACK_FILLED.replace(
        'Web: https://github.com/acme/acme-web/pull/1207',
        'Web: (link to come)',
      ),
    ),
  },
})

const actions: SignOffOutputActions = {
  startEdit: noop,
  changeDraft: noop,
  cancelEdit: noop,
  saveDraft: refused,
  keepEdit: refused,
  rewrite: refused,
}

const chipsOf = (view: GroupSignOffData, held: GroupSignOffState): SignOffOutputChipView[] =>
  signOffOutputChips(view, held, nameOf)

/** A repo's own chips as its sign-off draws them, the output chips set beside them. */
function RepoEvidence({
  repo: shown,
  chips,
  opens,
}: {
  repo: GroupSignOffRepoRow
  chips: readonly StorySignoffExtraChip[]
  opens: string | undefined
}) {
  const [picked, setPicked] = useState(opens)
  const check = (id: 'report' | 'tests' | 'lint' | 'build', label: string) => ({
    id,
    label,
    state: 'passed' as const,
  })
  const own = [
    check('report', 'Report'),
    check('tests', 'Tests'),
    check('lint', 'Lint'),
    check('build', 'Build'),
  ]
  const open = chips.find((c) => c.key === picked)
  return (
    <section className="overflow-hidden rounded-xl border border-(--border-subtle) bg-(--surface-raised)">
      <div
        role="tablist"
        className="flex flex-wrap items-center gap-2 border-b border-(--border-subtle) px-5 py-3.5"
      >
        {own.map((row) => (
          <CheckChip
            key={row.id}
            row={row}
            role="tab"
            selected={!open && (picked ?? 'report') === row.id}
            onClick={() => setPicked(row.id)}
          />
        ))}
        {chips.map((chip) => (
          <CheckChip
            key={chip.key}
            row={chip.row}
            role="tab"
            selected={chip === open}
            onClick={() => setPicked(chip.key)}
          />
        ))}
      </div>
      <div className="flex flex-col px-5 pb-5 pt-2">
        {open ? (
          open.content
        ) : (
          <p className="pt-3 text-[12.5px] text-(--text-secondary)">
            {shown.storyTitle}: the report, tests and checks of {shown.name}, as on its run.
          </p>
        )}
      </div>
    </section>
  )
}

const evidenceOpening =
  (opens?: string) =>
  (shown: GroupSignOffRepoRow, chips: readonly StorySignoffExtraChip[]): ReactNode => (
    <RepoEvidence key={shown.legId} repo={shown} chips={chips} opens={opens} />
  )

type Board = {
  view?: GroupSignOffData
  held?: GroupSignOffState
  layout?: GroupSignOffLayout
  outputLayout?: SignOffOutputLayout
  submittedLayout?: GroupSignOffSubmittedLayout
  opens?: string
  recording?: GroupRecordingControls
  acting?: string
  actionError?: string
  requesting?: boolean
  ticketPost?: { startOpen: boolean }
  ticketUpdate?: ReactNode
  onDeliverHandoff?: ComponentProps<typeof GroupSignOff>['onDeliverHandoff']
  demo?: ReactNode
  outputActions?: SignOffOutputActions
  handoffAdd?: ComponentProps<typeof GroupSignOff>['handoffAdd']
  onComplete?: () => Promise<boolean>
  onRemoveAttachment?: (evidenceId: string) => Promise<boolean>
  removeConfirming?: string
}

function signOffBoard({
  view = data(),
  held = state(),
  layout,
  outputLayout,
  submittedLayout,
  opens,
  recording,
  acting,
  actionError,
  requesting,
  ticketPost,
  ticketUpdate,
  onDeliverHandoff,
  demo,
  outputActions = actions,
  handoffAdd,
  onComplete = refused,
  onRemoveAttachment,
  removeConfirming,
}: Board) {
  return (
    <GroupSignOff
      screen={groupSignOffScreen(view, held, nameOf)}
      outputs={chipsOf(view, held)}
      outputActions={outputActions}
      {...(handoffAdd ? { handoffAdd } : {})}
      onDecide={refused}
      onDeliverHandoff={onDeliverHandoff}
      onComplete={onComplete}
      onHoldComplete={refused}
      onResumeComplete={refused}
      onRetry={refused}
      onBringInPushed={refused}
      onResolveBase={refused}
      onDownload={noop}
      {...(onRemoveAttachment ? { onRemoveAttachment } : {})}
      {...(removeConfirming ? { removeConfirming } : {})}
      onOpenRun={noop}
      renderEvidence={evidenceOpening(opens)}
      {...(layout ? { layout } : {})}
      {...(outputLayout ? { outputLayout } : {})}
      {...(submittedLayout ? { submittedLayout } : {})}
      {...(recording ? { recording } : {})}
      {...(acting ? { acting } : {})}
      {...(actionError ? { actionError } : {})}
      {...(requesting ? { requesting } : {})}
      {...(ticketPost ? { ticketPost } : {})}
      {...(ticketUpdate ? { ticketUpdate } : {})}
      {...(demo ? { demo } : {})}
    />
  )
}

/** What the attachments cases of the review handoff show: one Remove per file, on the attachment list. */
const HANDOFF_ATTACHMENT_NOTES: Partial<Record<ReviewHandoffCase, string>> = {
  attachments:
    'The preview’s files are tiles with Full screen only; each file’s one Remove is on the attachment list below. Remove asks first, then leaves the file out of the sign-off and drops its citations from the message, at once; its record stays filed.',
  'attachments-remove-confirm':
    'Remove on the attachment list asks first, naming the file: the pull requests and the Slack post leave it out and the messages stop citing it. Keep changes nothing.',
  'attachments-removing':
    'Confirmed: the walkthrough is gone at once from the list and from the preview’s files, before the host answers.',
  'attachments-removed':
    'The walkthrough was removed: out of the list and the preview’s files, and its line dropped from the message.',
  'attachments-flagged':
    'The screenshot was removed, but its sentence keeps words: that line is flagged under the files with Edit message, until the message is saved.',
  'attachments-flagged-editing':
    'Edit open on a message whose removed file’s line keeps words: the flag sits on top of the editor.',
}

function ReviewHandoffBoard({ id }: { id: ReviewHandoffCase }) {
  const demo = useReviewHandoffDemo(id)
  return (
    <OnFixtures routes={EVIDENCE_ROUTES}>
      {signOffBoard({
        view: demo.data,
        held: demo.state,
        onDeliverHandoff: demo.deliver,
        onComplete: demo.complete,
        outputActions: demo.outputActions,
        ...(demo.removeAttachment ? { onRemoveAttachment: demo.removeAttachment } : {}),
        ...(demo.removeConfirming ? { removeConfirming: demo.removeConfirming } : {}),
        handoffAdd: { upload: HANDOFF_UPLOAD, ...(demo.addOpen ? { open: true } : {}) },
      })}
    </OnFixtures>
  )
}

const output = (label: string, view = data(), held = state()): SignOffOutputChipView['panel'] => {
  const chip = chipsOf(view, held).find((c) => c.panel.label === label)
  if (!chip) throw new Error(`no output ${label}`)
  return chip.panel
}

const PR_BE_KEY = signOffSectionKey('PR Text', 'acme-be')

const editing = (draft: Partial<SignOffOutputDraft> = {}, over: Partial<GroupSignOffState> = {}) =>
  state({
    drafts: {
      [PR_BE_KEY]: {
        text: BE_PR.replace('Tests pass.', 'Tests pass on staging too.'),
        baseEvidenceId: 'pr-be',
        ...draft,
      },
    },
    ...over,
  })

function Panel({
  view = data(),
  held = state(),
  label = 'PR Text',
  layout,
}: {
  view?: GroupSignOffData
  held?: GroupSignOffState
  label?: string
  layout?: SignOffOutputLayout
}) {
  return (
    <SignOffOutputPanel
      view={output(label, view, held)}
      actions={actions}
      {...(layout ? { layout } : {})}
    />
  )
}

/** A single run's Slack Message at its own sign-off. */
function RunPanel({ state }: { state: RunSignOffOutputState }) {
  return (
    <SignOffOutputPanel view={runSignOffOutputPanel(state)} actions={RUN_SIGN_OFF_OUTPUT_ACTIONS} />
  )
}

function Choose<T extends string>({
  options,
  labels,
  initial,
  label,
  board,
}: {
  options: readonly T[]
  labels: Record<T, string>
  initial: T
  label: string
  board: (layout: T) => ReactNode
}) {
  const [layout, setLayout] = useState(initial)
  return (
    <div className="flex flex-col gap-3">
      <SegmentedControl
        size="sm"
        ariaLabel={label}
        value={layout}
        onChange={(v) => setLayout(v as T)}
        options={options.map((id) => ({ value: id, label: labels[id] }))}
        className="w-fit"
      />
      {board(layout)}
    </div>
  )
}

const OPENED = (url: string, title: string): Pick<GroupSignOffRepo, 'status' | 'pullRequest'> => ({
  status: 'integrated',
  pullRequest: { state: 'opened', title, url },
})

const BE_OPENED = {
  ...BE,
  ...OPENED('https://github.com/acme/acme-be/pull/481', 'ENG-214 Return the renewal date'),
}
const WEB_OPENED = {
  ...WEB,
  ...OPENED('https://github.com/acme/acme-web/pull/1207', 'ENG-214 Renewal date on the plan page'),
}
const SDK_LEFT = {
  ...SDK,
  status: 'skipped' as const,
  pullRequest: { state: 'left-out' as const, leftOut: SDK.pullRequest.leftOut! },
}

const ATTACHMENTS: GroupSignOffData['attachments'] = [
  {
    evidenceId: 'shot-1',
    projectId: 'acme-web',
    kind: 'screenshot',
    name: 'Plan page, with the renewal date',
    mediaType: 'image/png',
    downloadPath: '/projects/acme-web/review-evidence/shot-1/content?download=true',
  },
  {
    evidenceId: 'video-1',
    projectId: 'acme-web',
    kind: 'recording',
    name: 'Walkthrough of the plan page',
    mediaType: 'video/mp4',
    downloadPath: '/projects/acme-web/review-evidence/video-1/content?download=true',
  },
  {
    evidenceId: 'log-1',
    projectId: 'acme-be',
    kind: 'file',
    name: 'contract-tests.txt',
    mediaType: 'text/plain',
    downloadPath: '/projects/acme-be/review-evidence/log-1/content?download=true',
  },
  {
    evidenceId: 'loom-1-result',
    projectId: 'acme-web',
    kind: 'link',
    name: 'The renewal date on a live plan',
    url: 'https://www.loom.com/share/8c1d2f',
  },
]

const COMPLETE_OFFER = { pullRequests: 2, ticketKeys: ['ENG-214'], moveTo: 'In QA' }
const TWO_TICKETS = { pullRequests: 2, ticketKeys: ['4638', '4639'], moveTo: 'Ready For QA' }
const COMPLETE_READY = data({
  repos: [
    { ...BE_OPENED, status: 'at-sign-off' },
    { ...WEB_OPENED, status: 'at-sign-off' },
  ],
  complete: COMPLETE_OFFER,
})
const completing = (over: Partial<NonNullable<GroupSignOffData['complete']>> = {}) =>
  data({
    status: 'running',
    canDecide: false,
    repos: COMPLETE_READY.repos,
    complete: { ...COMPLETE_OFFER, completing: true, ...over },
  })

const submitted = (over: Partial<GroupSignOffData> = {}) =>
  data({
    status: 'succeeded',
    canDecide: false,
    canEditOutputs: false,
    repos: [BE_OPENED, WEB_OPENED, SDK_LEFT],
    attachments: ATTACHMENTS,
    ...over,
  })

const FILLED = state({
  documents: {
    ...DOCUMENTS,
    slack: doc('slack', 'Slack Message', 'acme-be', SLACK_FILLED),
  },
})

const PARTLY_FAILED = submitted({
  status: 'parked',
  canRetry: true,
  repos: [
    BE_OPENED,
    {
      ...WEB,
      status: 'integration-failed',
      pullRequest: {
        state: 'failed',
        title: 'ENG-214 Renewal date on the plan page',
        error: 'GitHub refused the push: the token has no write access to acme-web.',
      },
    },
  ],
})

const BE_CONFLICTS: GroupSignOffRepo = {
  ...BE_OPENED,
  status: 'at-sign-off',
  baseStanding: {
    state: 'conflicts',
    baseRef: 'main',
    files: ['src/billing/renewal.ts', 'src/billing/plan.test.ts'],
    readAt: 1,
  },
  baseStandingView: {
    state: 'conflicts',
    badge: 'Conflicts with main',
    text: 'Bringing main in conflicts in src/billing/renewal.ts, src/billing/plan.test.ts.',
    approveWarning: 'Approving will stop on the conflicts with main. Resolve them first.',
    resolve: {
      label: 'Resolve conflicts',
      detail:
        'An agent brings the base in on the branch under review and resolves the conflicts, the checks run again, and the work comes back to this sign-off. Nothing is merged.',
    },
  },
}
const BE_UP_TO_DATE: GroupSignOffRepo = {
  ...BE_OPENED,
  status: 'at-sign-off',
  baseStanding: { state: 'clean', baseRef: 'main', readAt: 2 },
  baseStandingView: {
    state: 'clean',
    badge: 'Up to date',
    text: 'Has everything on main and merges cleanly.',
  },
}
const BE_PUSHED: GroupSignOffRepo = {
  ...BE_UP_TO_DATE,
  baseStanding: { ...BE_UP_TO_DATE.baseStanding!, pushed: { commits: 2, sha: '1a4a545' } },
  baseStandingView: {
    ...BE_UP_TO_DATE.baseStandingView!,
    pushed: {
      text: '2 commits pushed since publish',
      bringIn: {
        label: 'Bring them in',
        detail:
          'Their commits are merged into the work, the checks run again, and the pull request is updated. Nothing is merged into the base.',
      },
    },
  },
}
const PUSHED_SINCE_PUBLISH = data({
  ...COMPLETE_READY,
  canBringInPushed: true,
  repos: [BE_PUSHED, COMPLETE_READY.repos[1]!],
})
const ATTACHMENTS_OPEN = submitted({ status: 'parked' })
/** The Slack review handoff's preview, with the sign-off's own attachments below it. */
const handoffWithAttachments = (): GroupSignOffData => {
  const fixture = reviewHandoffFixture('ready')
  const { attachments: _files, ...preview } = fixture.reviewHandoff!
  return { ...fixture, reviewHandoff: preview, attachments: ATTACHMENTS }
}
const ATTACHMENTS_DECIDING = data({ ...COMPLETE_READY, attachments: ATTACHMENTS })
const WEB_PUSHED: GroupSignOffRepo = {
  ...BE_PUSHED,
  ...COMPLETE_READY.repos[1]!,
  baseStanding: BE_PUSHED.baseStanding!,
  baseStandingView: {
    ...BE_PUSHED.baseStandingView!,
    pushed: { ...BE_PUSHED.baseStandingView!.pushed!, text: '1 commit pushed since publish' },
  },
}
const PUSHED_TWO_REPOS = data({
  ...COMPLETE_READY,
  canBringInPushed: true,
  repos: [BE_PUSHED, WEB_PUSHED],
})
const BASE_CONFLICT = data({
  ...COMPLETE_READY,
  repos: [BE_CONFLICTS, COMPLETE_READY.repos[1]!],
})
const BASE_CONFLICT_APPROVE = data({
  repos: [BE_CONFLICTS, WEB],
})
const BASE_CONFLICT_PR_FAILED = submitted({
  status: 'parked',
  canRetry: true,
  repos: [
    {
      ...BE_CONFLICTS,
      status: 'integration-failed',
      pullRequest: {
        state: 'failed',
        title: 'ENG-214 Return the renewal date',
        error: 'GitHub could not open the pull request: it conflicts with main.',
      },
    },
    WEB_OPENED,
  ],
})

const idleExtras = {
  extraBusy: false,
  onAddExtra: async () => false,
  onEditExtra: async () => false,
  onRemoveExtra: async () => false,
}

const idleRecording: GroupRecordingControls = {
  saving: false,
  uploading: false,
  ...idleExtras,
  onSaveLink: async () => false,
  onUpload: async () => false,
}

function DraftThenSave() {
  const [primary, setPrimary] = useState<string | undefined>(undefined)
  const [draft, setDraft] = useState(DRAFT_AROUND_LOOM)
  const [videoName, setVideoName] = useState<string | undefined>(undefined)
  const recording = {
    ...RECORDING_EMPTY,
    ...(videoName ? { videos: [{ id: 'vid-1', name: videoName, evidenceId: 'vid-1' }] } : {}),
    ...(primary ? { primary } : {}),
  }
  return signOffBoard({
    view: data({ recordingRequired: true, recording }),
    held: state({ drafts: { [SLACK_KEY]: { text: draft, baseEvidenceId: 'slack' } } }),
    opens: 'output-Slack Message',
    ticketUpdate: (
      <pre className="m-0 whitespace-pre-wrap text-[12.5px] text-(--text-primary)">{draft}</pre>
    ),
    recording: {
      saving: false,
      uploading: false,
      ...idleExtras,
      onSaveLink: async (url) => {
        const next = url.trim()
        const filled = { ...recording, primary: next }
        setPrimary(next)
        setDraft((text) => fillManagedRecordingBlock(text, groupRecordingLoomText(filled)))
        return true
      },
      onUpload: async (file) => {
        setVideoName(file.name)
        return true
      },
    },
  })
}

function ReportOnlyEdit() {
  const [primary, setPrimary] = useState('https://www.loom.com/share/8c1d2f')
  const [videoName, setVideoName] = useState('renewal-date.mp4')
  return signOffBoard({
    view: submitted({
      canEditOutputs: true,
      recordingRequired: true,
      recording: {
        ...RECORDING_SAVED,
        primary,
        videos: [{ id: 'vid-1', name: videoName, evidenceId: 'vid-1' }],
      },
    }),
    held: FILLED,
    recording: {
      saving: false,
      uploading: false,
      ...idleExtras,
      onSaveLink: async (url) => {
        setPrimary(url.trim())
        return true
      },
      onUpload: async (file) => {
        setVideoName(file.name)
        return true
      },
    },
  })
}

type RecordingExtra = GroupSignOffData['recording']['extras'][number]

function ExtrasBoard({ reportOnly }: { reportOnly: boolean }) {
  const [extras, setExtras] = useState<RecordingExtra[]>(EXTRAS_START)
  const [primary, setPrimary] = useState(PRIMARY_LINK)
  const [draft, setDraft] = useState(EXTRAS_DRAFT)
  const nextId = useRef(3)
  const slack = reportOnly ? EXTRAS_REPORT_SLACK : draft
  const rewrite = (nextPrimary: string, next: RecordingExtra[]) => {
    if (reportOnly) return
    setDraft((text) =>
      fillManagedRecordingBlock(
        text,
        groupRecordingLoomText({ primary: nextPrimary, extras: next }),
      ),
    )
  }
  const recording: GroupSignOffData['recording'] = {
    ...RECORDING_EMPTY,
    primary,
    extras,
  }
  return signOffBoard({
    view: reportOnly ? submitted({ canEditOutputs: true, recording }) : data({ recording }),
    held: reportOnly
      ? state({
          documents: {
            ...DOCUMENTS,
            slack: doc('slack', 'Slack Message', 'acme-be', EXTRAS_REPORT_SLACK),
          },
        })
      : state({
          documents: {
            ...DOCUMENTS,
            slack: doc('slack', 'Slack Message', 'acme-be', DRAFT_AROUND_LOOM),
          },
          drafts: { [SLACK_KEY]: { text: draft, baseEvidenceId: 'slack' } },
        }),
    opens: 'output-Slack Message',
    ticketUpdate: (
      <pre className="m-0 whitespace-pre-wrap text-[12.5px] text-(--text-primary)">{slack}</pre>
    ),
    recording: {
      saving: false,
      uploading: false,
      extraBusy: false,
      onSaveLink: async (url) => {
        const next = url.trim()
        if (!next) return false
        setPrimary(next)
        rewrite(next, extras)
        return true
      },
      onUpload: async () => false,
      onAddExtra: async (url, label) => {
        const id = `extra-${nextId.current}`
        nextId.current += 1
        const item: RecordingExtra = {
          id,
          url: url.trim(),
          ...(label?.trim() ? { label: label.trim() } : {}),
        }
        const next = [...extras, item]
        setExtras(next)
        rewrite(primary, next)
        return true
      },
      onEditExtra: async (id, url, label) => {
        const next = extras.map((extra) =>
          extra.id === id
            ? {
                id,
                url: url.trim(),
                ...(label?.trim() ? { label: label.trim() } : {}),
              }
            : extra,
        )
        setExtras(next)
        rewrite(primary, next)
        return true
      },
      onRemoveExtra: async (id) => {
        const next = extras.filter((extra) => extra.id !== id)
        setExtras(next)
        rewrite(primary, next)
        return true
      },
    },
  })
}

const outputLayoutStates: SceneState[] = SIGN_OFF_OUTPUT_LAYOUTS.map((layout) => ({
  id: `layout-${layout}`,
  title: SIGN_OFF_OUTPUT_LAYOUT_LABELS[layout],
  render: () => page(signOffBoard({ opens: 'output-PR Text', outputLayout: layout })),
}))

const signOffLayoutStates: SceneState[] = GROUP_SIGN_OFF_LAYOUTS.map((layout) => ({
  id: `layout-${layout}`,
  title: GROUP_SIGN_OFF_LAYOUT_LABELS[layout],
  render: () => page(signOffBoard({ view: data({ repos: [BE, WEB, SDK] }), layout })),
}))

const submittedLayoutStates: SceneState[] = GROUP_SIGN_OFF_SUBMITTED_LAYOUTS.map((layout) => ({
  id: `layout-${layout}`,
  title: GROUP_SIGN_OFF_SUBMITTED_LAYOUT_LABELS[layout],
  render: () => page(signOffBoard({ view: submitted(), held: FILLED, submittedLayout: layout })),
}))

export const GROUP_SIGN_OFF_SCENES: Scene[] = [
  {
    id: 'sign-off-outputs',
    title: 'PR Text and Slack Message chips at sign-off',
    component: 'SignOffOutputPanel',
    group: 'Process',
    wide: true,
    description:
      'A sign-off’s outputs, a group’s or a single run’s own, as chips beside Report, Tests, Lint and Build: read, edit, copy and switch the Tests detail. PR Text has a section per repo. Unfilled placeholders stand out, and an edit is never lost to a read of the sign-off. Three layouts to pick from; stacked ships.',
    states: [
      {
        id: 'choose-layout',
        title: 'Pick a layout',
        description: 'The sections of PR Text, with the switch above them.',
        render: () =>
          page(
            <Choose
              options={SIGN_OFF_OUTPUT_LAYOUTS}
              labels={SIGN_OFF_OUTPUT_LAYOUT_LABELS}
              initial={SIGN_OFF_OUTPUT_DEFAULT_LAYOUT}
              label="Layout"
              board={(layout) => <Panel key={layout} layout={layout} />}
            />,
          ),
      },
      ...outputLayoutStates,
      {
        id: 'slack-message',
        title: 'Slack Message, placeholders still to fill',
        description: 'They fill when the pull requests open; until then they stand out.',
        render: () => page(signOffBoard({ opens: 'output-Slack Message' })),
      },
      {
        id: 'missing-link',
        title: 'A shared post missing a pull request’s link',
        description:
          'acme-web’s pull request is open but the Slack Message does not link it: the chip says so and the panel names the repo.',
        render: () =>
          page(<Panel label="Slack Message" view={MISSING_LINK} held={MISSING_LINK_HELD} />),
      },
      {
        id: 'all-filled',
        title: 'Every placeholder filled',
        description: 'The chip passes and nothing stands out.',
        render: () => page(<Panel label="Slack Message" held={FILLED} />),
      },
      {
        id: 'editing',
        title: 'An edit',
        render: () => page(<Panel held={editing()} />),
      },
      {
        id: 'edit-empty',
        title: 'An edit with nothing in it',
        description: 'Said before anything is sent.',
        render: () => page(<Panel held={editing({ text: '' })} />),
      },
      {
        id: 'edit-saving',
        title: 'An edit saving',
        render: () => page(<Panel held={editing({}, { saving: [PR_BE_KEY] })} />),
      },
      {
        id: 'edit-failed',
        title: 'An edit that did not save',
        description: 'The reason, and the text kept.',
        render: () =>
          page(<Panel held={editing({ error: 'The backend is temporarily unavailable.' })} />),
      },
      {
        id: 'edit-document-moved',
        title: 'The document moved on under an edit',
        description:
          'A fill or another client changed it. The person’s text stays, the new text shows below it, and they choose.',
        render: () =>
          page(
            <Panel
              view={data({
                outputs: [
                  {
                    label: 'PR Text',
                    perRepo: true,
                    sections: [{ projectId: 'acme-be', evidenceId: 'pr-be-2' }],
                  },
                ],
              })}
              held={editing(
                { notice: 'changed' },
                {
                  documents: {
                    ...DOCUMENTS,
                    'pr-be-2': doc(
                      'pr-be-2',
                      'PR Text',
                      'acme-be',
                      BE_PR.replace('{{ticket}}', 'https://acme.atlassian.net/browse/ENG-214'),
                    ),
                  },
                },
              )}
            />,
          ),
      },
      {
        id: 'edit-decided',
        title: 'The sign-off was decided under an edit',
        description: 'It can no longer be saved. The text stays, to copy.',
        render: () =>
          page(
            <Panel view={data({ canEditOutputs: false })} held={editing({ notice: 'closed' })} />,
          ),
      },
      {
        id: 'not-written',
        title: 'A section not written yet',
        description: 'One repo’s text is still to come: the chip says so and has no pass mark.',
        render: () =>
          page(
            signOffBoard({
              opens: 'output-PR Text',
              view: data({
                outputs: [
                  {
                    label: 'PR Text',
                    perRepo: true,
                    sections: [
                      { projectId: 'acme-be', evidenceId: 'pr-be' },
                      { projectId: 'acme-web' },
                    ],
                  },
                ],
              }),
            }),
          ),
      },
      {
        id: 'read-failed',
        title: 'A section that could not be read',
        render: () =>
          page(
            <Panel
              held={state({
                documents: { 'pr-web': DOCUMENTS['pr-web'] },
                documentErrors: { [PR_BE_KEY]: 'The backend is temporarily unavailable.' },
              })}
            />,
          ),
      },
      {
        id: 'tests-detailed',
        title: 'Tests switched to Detailed',
        description:
          'Each written section has a Tests switch, at its output’s setting. Picking the other detail moves the switch at once and writes that one document again; the text dims until the new version comes.',
        render: () =>
          page(
            <Panel
              held={state({ testDetails: { [PR_BE_KEY]: 'detailed' }, rewriting: [PR_BE_KEY] })}
            />,
          ),
      },
      {
        id: 'tests-rewrite-failed',
        title: 'A rewrite that failed',
        description: 'The switch goes back to the detail its version was written at, and says why.',
        render: () =>
          page(
            <Panel
              held={state({
                rewriteErrors: {
                  [PR_BE_KEY]:
                    'No agent model is set up, so it cannot be rewritten. Add one in Settings.',
                },
              })}
            />,
          ),
      },
      {
        id: 'run-tests',
        title: 'A single run’s sign-off: the Tests switch',
        description:
          'A run on its own shows its written outputs beside its proof, each with the same Tests switch as a group’s, at its output’s setting.',
        render: () => page(<RunPanel state="plain" />),
      },
      {
        id: 'run-tests-rewriting',
        title: 'A single run’s rewrite under way',
        description:
          'The switch moves at once to the detail picked and the text dims until the new version comes.',
        render: () => page(<RunPanel state="rewriting" />),
      },
      {
        id: 'run-tests-kept',
        title: 'A single run’s pick after a reload',
        description:
          'The switch shows the detail the version was last rewritten at, not its output’s setting.',
        render: () => page(<RunPanel state="kept" />),
      },
      {
        id: 'run-tests-timed-out',
        title: 'A single run’s rewrite that took too long',
        description:
          'After three minutes the call ends: the switch goes back to the detail before, and says so.',
        render: () => page(<RunPanel state="timed-out" />),
      },
      {
        id: 'read-only',
        title: 'After the decision',
        description: 'Read and copy; no Edit and no Tests switch.',
        render: () =>
          page(
            <Panel view={data({ canEditOutputs: false })} held={state()} label="Slack Message" />,
          ),
      },
    ],
    controls: [
      {
        id: 'layout',
        label: 'Layout',
        kind: 'choice',
        options: SIGN_OFF_OUTPUT_LAYOUTS.map((id) => ({
          id,
          label: SIGN_OFF_OUTPUT_LAYOUT_LABELS[id],
        })),
        default: SIGN_OFF_OUTPUT_DEFAULT_LAYOUT,
      },
    ],
    presets: SIGN_OFF_OUTPUT_LAYOUTS.map((id) => ({
      id,
      name: SIGN_OFF_OUTPUT_LAYOUT_LABELS[id],
      values: { layout: id },
    })),
    play: (values) => page(<Panel layout={(values.layout ?? 'stacked') as SignOffOutputLayout} />),
  },
  {
    id: 'group-sign-off',
    title: 'One sign-off for the ticket',
    component: 'GroupSignOff',
    group: 'Process',
    wide: true,
    description:
      'The sign-off of a run built on branches: the decision, then the ticket’s Recording, then the shared Slack draft, then every repo’s evidence. A missing Loom link is not a hold. Three layouts to pick from; one repo at a time ships.',
    states: [
      ...REVIEW_HANDOFF_CASES.map((id) => ({
        id: `handoff-${id}`,
        title: `Review handoff · ${id}`,
        ...(id === 'attachments-remove-confirm' ? { overlay: true } : {}),
        description:
          HANDOFF_ATTACHMENT_NOTES[id] ??
          (id === 'ticket-moves'
            ? 'Playground server snapshot. Above Send, one quiet line says where sending moves the ticket. No Slack messages are sent.'
            : id === 'ticket-not-moved'
              ? 'Playground server snapshot. Above Send, a warning line says sending won’t move the ticket, why, and where to set it. Send stays available. No Slack messages are sent.'
              : id === 'merge-myself'
                ? 'Playground server snapshot of a run awaiting review that Complete is offered on. Merge it myself asks first, then shows the Complete under way. Nothing is merged.'
                : id.startsWith('posted-myself') || id === 'recording-own'
                  ? 'Playground server snapshot of “I posted it myself”: with a message link the post is kept as the person’s (ticket moves, replies watched); without one, the note says neither happens. No Slack messages are sent.'
                  : 'Playground server snapshot. Send simulates a refusal, Retry and I posted it myself start review tracking. No Slack messages are sent.'),
        render: () => page(<ReviewHandoffBoard key={id} id={id} />),
      })),
      {
        id: 'choose-layout',
        title: 'Pick a layout',
        description: 'The three layouts on one board, with the switch above them.',
        render: () =>
          page(
            <Choose
              options={GROUP_SIGN_OFF_LAYOUTS}
              labels={GROUP_SIGN_OFF_LAYOUT_LABELS}
              initial={GROUP_SIGN_OFF_DEFAULT_LAYOUT}
              label="Layout"
              board={(layout) => signOffBoard({ view: data({ repos: [BE, WEB, SDK] }), layout })}
            />,
          ),
      },
      ...signOffLayoutStates,
      {
        id: 'no-outputs',
        title: 'A group with no outputs',
        description: 'Report, Tests, Lint and Build alone.',
        render: () => page(signOffBoard({ view: data({ outputs: [] }) })),
      },
      {
        id: 'left-for-you',
        title: 'A repo still leaves something for you',
        description:
          'The decision counts each repo’s open Needs-you items and pending code-review follow-ups. “Nothing is left for you” shows only when every repo is clean; one repo with an open item names it.',
        render: () =>
          page(
            signOffBoard({
              view: data({
                repos: [BE, { ...WEB, leftForYou: { needsYou: 1, followUps: 1, changes: 0 } }],
                leftForYou: { needsYou: 1, followUps: 1, changes: 0, clean: false },
              }),
            }),
          ),
      },
      {
        id: 'changes-waiting',
        title: 'A repo holds changes not started',
        description:
          'A leg with approved changes that have not started keeps the group from approving: the headline names it instead of saying every repo is finished, the left-for-you line counts them, and the group page shows that leg’s changes with Start and ✕ above the decision.',
        render: () =>
          page(
            signOffBoard({
              view: data({
                repos: [BE, { ...WEB, leftForYou: { needsYou: 0, followUps: 0, changes: 2 } }],
                leftForYou: { needsYou: 0, followUps: 0, changes: 2, clean: false },
              }),
            }),
          ),
      },
      {
        id: 'nothing-to-open',
        title: 'No repo needs a pull request',
        render: () =>
          page(signOffBoard({ view: data({ repos: [SDK], goingLive: { steps: [], words: '' } }) })),
      },
      {
        id: 'unread-repo',
        title: 'A repo whose change could not be read',
        description: 'It is never left out on a guess: approving stops on it.',
        render: () =>
          page(
            signOffBoard({
              view: data({
                repos: [
                  BE,
                  {
                    ...WEB,
                    pullRequest: {
                      state: 'unread',
                      error: 'acme-web has no checkout here, so its change cannot be read.',
                    },
                  },
                ],
              }),
            }),
          ),
      },
      {
        id: 'recording-off',
        title: 'Group does not record its work',
        description:
          'The group leaves Recording at sign-off off: no recording area, no “Loom link needed for Slack” pill. The Slack message is still the group’s own output.',
        render: () =>
          page(
            signOffBoard({
              view: data({ recordingRequired: false }),
              held: state({ documents: DOCUMENTS_NOT_RECORDED }),
              opens: 'output-Slack Message',
            }),
          ),
      },
      {
        id: 'recording-required',
        title: 'Group records its work',
        description:
          'The group turns Recording at sign-off on: the recording area sits above the evidence with the “Loom link needed for Slack” pill until a link is saved.',
        render: () =>
          page(
            signOffBoard({
              view: data({ recordingRequired: true, recording: RECORDING_EMPTY }),
              recording: idleRecording,
            }),
          ),
      },
      {
        id: 'recording-missing',
        title: 'Recording, no Loom link yet',
        description:
          'The script starts open. The area says “Add a Loom link to post to Slack”. The Slack draft still has {{loom}}. Approve, request changes and reject stay available.',
        render: () =>
          page(
            signOffBoard({
              view: data({ recordingRequired: true, recording: RECORDING_EMPTY }),
              recording: idleRecording,
            }),
          ),
      },
      {
        id: 'recording-saved',
        title: 'Recording, Loom link saved',
        description:
          'The script has collapsed. The link field, Upload video and Add another recording stay visible. The pill says Loom link saved.',
        render: () =>
          page(
            signOffBoard({
              view: data({ recordingRequired: true, recording: RECORDING_SAVED }),
              recording: idleRecording,
            }),
          ),
      },
      {
        id: 'recording-upload',
        title: 'Recording, video is a report attachment',
        description:
          'A video is listed as a report attachment. There is still no primary link, so {{loom}} stays unresolved and the Slack sentence stays.',
        render: () =>
          page(
            signOffBoard({
              view: data({ recordingRequired: true, recording: RECORDING_UPLOAD }),
              held: state({
                documents: {
                  ...DOCUMENTS,
                  slack: doc('slack', 'Slack Message', 'acme-be', SLACK),
                },
              }),
              recording: idleRecording,
              opens: 'output-Slack Message',
            }),
          ),
      },
      {
        id: 'recording-switch',
        title: 'Recording stays while the repo changes',
        description:
          'The recording sits above the evidence. Switching repos changes only the evidence underneath it.',
        render: () =>
          page(
            signOffBoard({
              view: data({
                repos: [BE, WEB, SDK],
                recordingRequired: true,
                recording: RECORDING_SAVED,
              }),
              recording: idleRecording,
            }),
          ),
      },
      {
        id: 'recording-draft',
        title: 'An edited Slack draft, then save the link',
        description:
          'The draft has a note, {{loom}}, and a link pasted underneath. Save link rewrites only the managed block and keeps both. Upload adds a report attachment and does not fill {{loom}}.',
        render: () => page(<DraftThenSave />),
      },
      {
        id: 'recording-extras',
        title: 'Extra recordings, before sign-off',
        description:
          'A labeled extra (Mobile) and an unlabeled link sit under the primary, in that order, and Add another recording stays. The Slack draft lists the primary first, then those extras, and keeps the note above and the pasted link below. Add another, edit one or remove one: the draft follows the saved order and nothing is posted.',
        render: () => page(<ExtrasBoard reportOnly={false} />),
      },
      {
        id: 'request-changes',
        title: 'Request changes',
        description: 'Names the repo, as only one goes back.',
        render: () => withFiles(signOffBoard({ requesting: true })),
      },
      {
        id: 'unsaved-edit',
        title: 'An edit not saved',
        description: 'The decision waits for it, as a pull request opens from what is saved.',
        render: () => page(signOffBoard({ held: editing(), opens: 'output-PR Text' })),
      },
      {
        id: 'what-it-posts',
        title: 'What approving will post',
        description:
          'Each repo says it under its pull request, before the decision: the tickets, and the move by its raw id.',
        render: () => page(signOffBoard({ view: data({ repos: [POSTING_BE, POSTING_WEB, SDK] }) })),
      },
      {
        id: 'what-it-posts-open',
        title: 'The comment opened',
        render: () =>
          page(
            signOffBoard({
              view: data({ repos: [POSTING_BE, POSTING_WEB, SDK] }),
              ticketPost: { startOpen: true },
            }),
          ),
      },
      {
        id: 'group-ticket-post',
        title: 'The group story’s own ticket',
        description:
          'A ticket on the group story, not on one repo: it says so above the repos, in the decision.',
        render: () =>
          page(
            signOffBoard({
              view: data({
                repos: [BE, WEB, SDK],
                ticketPost: {
                  connectionBound: true,
                  tickets: [{ provider: 'jira', externalId: 'ENG-200', posts: true }],
                  comment: POST_COMMENT,
                  transition: 'Done',
                },
              }),
            }),
          ),
      },
      {
        id: 'group-ticket-post-off',
        title: 'The group story’s ticket, write-back off',
        description: 'What stands today: nothing goes to the ticket, and it says why.',
        render: () =>
          page(
            signOffBoard({
              view: data({
                repos: [BE, WEB, SDK],
                ticketPost: {
                  connectionBound: true,
                  tickets: [
                    {
                      provider: 'jira',
                      externalId: 'ENG-200',
                      posts: false,
                      why: 'Connector write-back is off, so nothing is posted',
                    },
                  ],
                },
              }),
            }),
          ),
      },
      {
        id: 'posts-nothing',
        title: 'Write-back off',
        description: 'No comment to read, and why, on the repo it is off for.',
        render: () => page(signOffBoard({ view: data({ repos: [HELD_BE, WEB, SDK] }) })),
      },
      {
        id: 'ticket-update',
        title: 'The ticket update, ready to post',
        description:
          'Every repo is at its sign-off with its pull request open: the post, its channel and Post the ticket update sit on the decision.',
        render: () => page(signOffBoard({ ticketUpdate: <TicketUpdateDemo id="ready" /> })),
      },
      {
        id: 'ticket-feedback',
        title: 'Feedback under the posted ticket update',
        description:
          'Once the update is posted, Slack replies and pull request comments show right under it, each with Ask for changes.',
        render: () =>
          page(
            signOffBoard({
              ticketUpdate: (
                <div className="flex min-w-0 flex-col gap-2">
                  <TicketUpdateDemo id="posted" />
                  <TicketFeedbackDemo id="mixed" />
                </div>
              ),
            }),
          ),
      },
      {
        id: 'ticket-update-missing-link',
        title: 'The ticket update held back by a missing link',
        description:
          'The output chip flags the repo whose link is missing, and the ticket update lists it in its way.',
        render: () =>
          page(
            signOffBoard({
              view: MISSING_LINK,
              held: MISSING_LINK_HELD,
              opens: 'output-Slack Message',
              ticketUpdate: <TicketUpdateDemo id="blocked" />,
            }),
          ),
      },
      {
        id: 'deciding',
        title: 'The decision on its way',
        render: () => page(signOffBoard({ acting: 'approve' })),
      },
      {
        id: 'refused',
        title: 'A decision refused',
        description: 'The backend’s reason, where it was taken.',
        render: () =>
          page(
            signOffBoard({
              actionError: 'This group run is not ready for its sign-off — waiting on acme-web.',
            }),
          ),
      },
      {
        id: 'complete-ready',
        title: 'Complete, with every pull request open',
        description:
          'Every repo’s pull request is open, so the decision leads with Complete: it resolves any conflicts, merges every pull request through GitHub, then moves the ticket to the group’s merged status. Request changes and Reject stay.',
        render: () => page(signOffBoard({ view: COMPLETE_READY })),
      },
      {
        id: 'complete-two-tickets',
        title: 'Complete, two tickets taken together',
        description:
          'The group story takes two tickets, one per repo: Complete names both, “then moves 4638 and 4639 to Ready For QA”.',
        render: () =>
          page(signOffBoard({ view: data({ ...COMPLETE_READY, complete: TWO_TICKETS }) })),
      },
      {
        id: 'completing-two-tickets',
        title: 'Completing: merging, two tickets',
        description:
          'While merging, the line names both tickets it moves once every pull request is merged.',
        render: () => page(signOffBoard({ view: completing(TWO_TICKETS) })),
      },
      {
        id: 'completing-resolving',
        title: 'Completing: resolving conflicts first',
        description:
          'A repo’s branch conflicts with its base: an agent resolves it on its branch and its checks run, then every pull request is merged.',
        render: () =>
          page(
            signOffBoard({
              view: completing({ resolving: ['acme-be'] }),
            }),
          ),
      },
      {
        id: 'completing-merging',
        title: 'Completing: merging',
        description:
          'Every repo is back at its sign-off, so the pull requests are being merged; the ticket moves once they all are.',
        render: () => page(signOffBoard({ view: completing() })),
      },
      {
        id: 'complete-unpublished',
        title: 'Complete waits for work not published',
        description:
          'A repo’s branch has commits its pull request does not: Complete stays off, the line names the repo, and the repo says it has work not published yet. Publishing again opens Complete.',
        render: () =>
          page(
            signOffBoard({
              view: data({
                ...COMPLETE_READY,
                repos: [
                  { ...COMPLETE_READY.repos[0]!, unpublished: true },
                  COMPLETE_READY.repos[1]!,
                ],
                complete: { ...COMPLETE_OFFER, unpublished: ['acme-be'] },
              }),
            }),
          ),
      },
      {
        id: 'base-conflict',
        title: 'A repo conflicts with its base',
        description:
          'Backend’s branch conflicts with main: its row says so, names the files, and offers Bring in main. Complete says it brings main into Backend first, then merges.',
        render: () => page(signOffBoard({ view: BASE_CONFLICT })),
      },
      {
        id: 'base-conflict-side-by-side',
        title: 'A repo conflicts with its base, side by side',
        description:
          'In the side-by-side layout the picked repo’s base standing sits under the repo tabs: the badge, the files and Bring in main, kept out of the tab itself.',
        render: () => page(signOffBoard({ view: BASE_CONFLICT_APPROVE, layout: 'side-by-side' })),
      },
      {
        id: 'base-conflict-approve',
        title: 'A repo conflicts with its base, before any pull request',
        description:
          'Without Complete, Approve is held: shown disabled under Or with why, and Request changes goes in front. The row keeps Bring in main, and the held reason stands in for its approve warning.',
        render: () => page(signOffBoard({ view: BASE_CONFLICT_APPROVE })),
      },
      {
        id: 'base-bringing-in',
        title: 'Bringing the base in',
        description:
          'Shown working at once on the press: the badge and the button say Bringing in main…, before the host answers.',
        render: () =>
          page(
            signOffBoard({
              view: BASE_CONFLICT,
              held: state({ acting: 'resolve-base', resolvingBase: 'acme-be' }),
            }),
          ),
      },
      {
        id: 'base-brought-in',
        title: 'After the bring-in',
        description:
          'Back at the sign-off with main brought in: the same pull request reads Up to date and Complete says only the merges.',
        render: () =>
          page(
            signOffBoard({
              view: data({ ...COMPLETE_READY, repos: [BE_UP_TO_DATE, COMPLETE_READY.repos[1]!] }),
            }),
          ),
      },
      {
        id: 'pushed-since-publish',
        title: 'Commits pushed to a pull request since publish',
        description:
          'Someone pushed 2 commits to Backend’s published pull request: its row says so and offers Bring them in, which merges them into the work, runs the checks again and updates the pull request.',
        render: () => page(signOffBoard({ view: PUSHED_SINCE_PUBLISH })),
      },
      {
        id: 'pushed-bringing-in',
        title: 'Bringing the pushed commits in',
        description: 'Shown working at once on the press, before the host answers.',
        render: () =>
          page(
            signOffBoard({
              view: PUSHED_SINCE_PUBLISH,
              held: state({ acting: 'bring-in-pushed' }),
            }),
          ),
      },
      {
        id: 'pushed-bringing-in-one',
        title: 'Bringing one repo’s pushed commits in',
        description:
          'Two repos were pushed to; Bring them in on acme-web’s row brings in only that repo: its row shows it working at once, the other stays as it was.',
        render: () =>
          page(
            signOffBoard({
              view: PUSHED_TWO_REPOS,
              held: state({ acting: 'bring-in-pushed', bringingInLeg: 'acme-web' }),
            }),
          ),
      },
      {
        id: 'attachment-remove-deciding',
        title: 'Attachments before the decision, each with Remove',
        description:
          'Before approving, what the pull requests and the Slack post will attach is listed below the ticket update, each with its one Remove: asked first, gone at once from the list and the post’s files, its citations dropped, the record kept.',
        render: () =>
          page(signOffBoard({ view: ATTACHMENTS_DECIDING, onRemoveAttachment: refused })),
      },
      {
        id: 'attachment-removing-deciding',
        title: 'An attachment removed before the decision',
        description: 'Gone from the list at once on the confirm, before the host answers.',
        render: () =>
          page(
            signOffBoard({
              view: ATTACHMENTS_DECIDING,
              held: state({ removingAttachments: ['shot-1'] }),
              onRemoveAttachment: refused,
            }),
          ),
      },
      {
        id: 'attachment-remove-handoff',
        title: 'Attachments during the Slack review handoff, each with Remove',
        description:
          'While the Slack update is previewed, the sign-off’s attachments sit below it, each with the file’s one Remove: leaving one out drops it from the preview’s files, the pull requests and the message’s citations, its record kept.',
        render: () =>
          page(
            signOffBoard({
              view: handoffWithAttachments(),
              onRemoveAttachment: refused,
            }),
          ),
      },
      {
        id: 'attachment-remove',
        title: 'Attachments, each with Remove',
        description:
          'While the group is going, each attachment has its one Remove. It asks first; the record stays filed, the pull requests and the Slack post leave it out, and the messages stop citing it.',
        render: () => page(signOffBoard({ view: ATTACHMENTS_OPEN, onRemoveAttachment: refused })),
      },
      {
        id: 'attachment-remove-confirm',
        title: 'Remove an attachment: asked first',
        overlay: true,
        description: 'Remove opens a confirm naming the file; Keep closes it, changing nothing.',
        render: () =>
          page(
            signOffBoard({
              view: ATTACHMENTS_OPEN,
              onRemoveAttachment: refused,
              removeConfirming: 'shot-1',
            }),
          ),
      },
      {
        id: 'attachment-removing',
        title: 'An attachment removed',
        description: 'Gone from the list at once on the confirm, before the host answers.',
        render: () =>
          page(
            signOffBoard({
              view: ATTACHMENTS_OPEN,
              held: state({ removingAttachments: ['shot-1'] }),
              onRemoveAttachment: refused,
            }),
          ),
      },
      {
        id: 'base-conflict-pr-failed',
        title: 'A pull request that failed on a conflict',
        description:
          'Opening Backend’s pull request failed because it conflicts with main: the error, the files, and Bring in main sit on its row beside Try again.',
        render: () => page(signOffBoard({ view: BASE_CONFLICT_PR_FAILED })),
      },
      {
        id: 'base-conflict-pr-failed-folds',
        title: 'A pull request that failed on a conflict, with repo folds',
        description:
          'Once submitted the Pull requests card carries Backend’s base standing and Bring in main, so the repo folds below leave it out: one button, in one place.',
        render: () => page(signOffBoard({ view: BASE_CONFLICT_PR_FAILED, layout: 'repo-folds' })),
      },
      {
        id: 'completing-hold',
        title: 'Completing: Hold the final steps',
        description:
          'While Complete merges, Hold stops it at the next wait: no further pull request is merged and each repo goes back to its sign-off. A merge already done stays.',
        render: () => page(signOffBoard({ view: completing() })),
      },
      {
        id: 'completing-held',
        title: 'Completing: held',
        description:
          'Held at once when pressed. Nothing merges until Resume, which carries on from where it was.',
        render: () => page(signOffBoard({ view: completing({ held: true }) })),
      },
      {
        id: 'building',
        title: 'Repos still working',
        description: 'A line above the repos; the sign-off opens once they all finish.',
        render: () =>
          page(
            signOffBoard({
              view: data({
                status: 'running',
                canDecide: false,
                repos: [BE, { ...WEB, status: 'running', pullRequest: { state: 'waiting' } }],
              }),
            }),
          ),
      },
      {
        id: 'building-waiting',
        title: 'A repo waits for other work',
        description:
          'One repo’s run waits for ENG-780 to reach dev before its proof: it says so, and that it carries on by itself — never that it needs you.',
        render: () =>
          page(
            signOffBoard({
              view: data({
                status: 'running',
                canDecide: false,
                repos: [
                  BE,
                  {
                    ...WEB,
                    status: 'waiting',
                    baseRef: 'dev',
                    pullRequest: { state: 'waiting' },
                    wait: { waitsFor: ['ENG-780'], waitingOn: ['ENG-780'] },
                  },
                ],
              }),
            }),
          ),
      },
      {
        id: 'ended',
        title: 'Rejected',
        render: () =>
          page(
            signOffBoard({
              view: data({
                status: 'succeeded',
                canDecide: false,
                canEditOutputs: false,
                repos: [{ ...BE, status: 'rejected', pullRequest: { state: 'waiting' } }],
              }),
            }),
          ),
      },
      {
        id: 'leg-page',
        title: 'A repo’s own run page',
        description:
          'No Approve: it points to the group sign-off. Request changes and Reject still work there.',
        render: () =>
          page(
            <div
              role="note"
              className="flex flex-wrap items-center gap-2 rounded-lg border border-(--status-review-soft-border) bg-(--status-review-soft-bg) px-3 py-2.5 text-[13px] text-(--text-primary)"
            >
              <span className="font-medium">{GROUP_SIGN_OFF_TEXT.held}</span>
              <Button size="sm" variant="secondary" className="ml-auto gap-1.5">
                {GROUP_SIGN_OFF_TEXT.openGroup}
              </Button>
            </div>,
          ),
      },
    ],
    controls: [
      {
        id: 'layout',
        label: 'Layout',
        kind: 'choice',
        options: GROUP_SIGN_OFF_LAYOUTS.map((id) => ({
          id,
          label: GROUP_SIGN_OFF_LAYOUT_LABELS[id],
        })),
        default: GROUP_SIGN_OFF_DEFAULT_LAYOUT,
      },
    ],
    presets: GROUP_SIGN_OFF_LAYOUTS.map((id) => ({
      id,
      name: GROUP_SIGN_OFF_LAYOUT_LABELS[id],
      values: { layout: id },
    })),
    play: (values) =>
      page(
        signOffBoard({
          view: data({ repos: [BE, WEB, SDK] }),
          layout: (values.layout ?? GROUP_SIGN_OFF_DEFAULT_LAYOUT) as GroupSignOffLayout,
        }),
      ),
  },
  {
    id: 'group-sign-off-submitted',
    title: 'After submitting',
    component: 'GroupSignOff',
    group: 'Process',
    wide: true,
    description:
      'What the one sign-off came to: the ticket Recording first, labeled so an edit updates the report only, then the Slack message and the pull requests. Slack stays as it was. Three layouts to pick from; in order ships.',
    states: [
      {
        id: 'choose-layout',
        title: 'Pick a layout',
        description: 'The three layouts on one board, with the switch above them.',
        render: () =>
          page(
            <Choose
              options={GROUP_SIGN_OFF_SUBMITTED_LAYOUTS}
              labels={GROUP_SIGN_OFF_SUBMITTED_LAYOUT_LABELS}
              initial={GROUP_SIGN_OFF_SUBMITTED_DEFAULT_LAYOUT}
              label="Layout"
              board={(layout) =>
                signOffBoard({ view: submitted(), held: FILLED, submittedLayout: layout })
              }
            />,
          ),
      },
      ...submittedLayoutStates,
      {
        id: 'opening',
        title: 'Still opening',
        description: 'Approval runs repo by repo: this page follows it.',
        render: () =>
          page(
            signOffBoard({
              view: submitted({
                status: 'running',
                repos: [BE_OPENED, { ...WEB, pullRequest: { state: 'opening' } }],
              }),
            }),
          ),
      },
      {
        id: 'partly-failed',
        title: 'One pull request failed',
        description: 'What opened stays open; Try again goes for the rest.',
        render: () => page(signOffBoard({ view: PARTLY_FAILED })),
      },
      {
        id: 'retrying',
        title: 'Trying again',
        render: () => page(signOffBoard({ view: PARTLY_FAILED, acting: 'retry' })),
      },
      {
        id: 'by-hand',
        title: 'A host with no API',
        description: 'Its compare link is the way to open it.',
        render: () =>
          page(
            signOffBoard({
              view: submitted({
                repos: [
                  BE_OPENED,
                  {
                    ...WEB,
                    pullRequest: {
                      state: 'by-hand',
                      compareUrl:
                        'https://git.acme.example/acme-web/compare/main...factory/eng-214-web',
                    },
                  },
                ],
              }),
            }),
          ),
      },
      {
        id: 'recording-report',
        title: 'Submitted recording updates the report only',
        description:
          'The area says “Updates the report only”. Saving the link or uploading a video changes the recording. The Slack message and the signed-off state stay as they are.',
        render: () => page(<ReportOnlyEdit />),
      },
      {
        id: 'recording-report-extras',
        title: 'Submitted extras update the report only',
        description:
          'The area says “Updates the report only” and the sign-off says Submitted. The same labeled and unlabeled extras are listed, and Add another recording stays. Add, edit and remove change that list only. The Slack text, including “Signed off.”, stays as it was.',
        render: () => page(<ExtrasBoard reportOnly />),
      },
      {
        id: 'recording-report-readonly',
        title: 'Submitted recording, read only',
        description:
          'A viewer who cannot edit sees the saved link and the report attachment, with the report-only label, and no fields.',
        render: () =>
          page(
            signOffBoard({
              view: submitted({
                recordingRequired: true,
                recording: {
                  ...RECORDING_SAVED,
                  videos: [{ id: 'vid-1', name: 'renewal-date.mp4', evidenceId: 'vid-1' }],
                },
              }),
              held: FILLED,
            }),
          ),
      },
      {
        id: 'demo-below-recording',
        title: 'The demo below the recording',
        description:
          'A demo branch per repo for the recording, ready, right below the ticket recording.',
        render: () =>
          page(
            signOffBoard({
              view: submitted({ recordingRequired: true, recording: RECORDING_EMPTY }),
              held: FILLED,
              demo: <GroupSignOffDemoShowcase id="ready" />,
            }),
          ),
      },
      {
        id: 'demo-recording-off',
        title: 'No demo without a recording',
        description:
          'The group does not record at sign-off: no recording area and no demo card, even with a demo ready.',
        render: () =>
          page(
            signOffBoard({
              view: submitted({ recordingRequired: false }),
              held: FILLED,
              demo: <GroupSignOffDemoShowcase id="ready" />,
            }),
          ),
      },
      {
        id: 'download-failed',
        title: 'A file that could not be fetched',
        render: () =>
          page(
            signOffBoard({
              view: submitted(),
              held: state({
                ...FILLED,
                fetches: {
                  'video-1': { busy: false, error: 'Not found on the backend.' },
                  'shot-1': { busy: true },
                },
              }),
            }),
          ),
      },
      {
        id: 'nothing-to-attach',
        title: 'Nothing to attach',
        render: () => page(signOffBoard({ view: submitted({ attachments: [] }), held: FILLED })),
      },
    ],
    controls: [
      {
        id: 'layout',
        label: 'Layout',
        kind: 'choice',
        options: GROUP_SIGN_OFF_SUBMITTED_LAYOUTS.map((id) => ({
          id,
          label: GROUP_SIGN_OFF_SUBMITTED_LAYOUT_LABELS[id],
        })),
        default: GROUP_SIGN_OFF_SUBMITTED_DEFAULT_LAYOUT,
      },
    ],
    presets: GROUP_SIGN_OFF_SUBMITTED_LAYOUTS.map((id) => ({
      id,
      name: GROUP_SIGN_OFF_SUBMITTED_LAYOUT_LABELS[id],
      values: { layout: id },
    })),
    play: (values) =>
      page(
        signOffBoard({
          view: submitted(),
          held: FILLED,
          submittedLayout: (values.layout ??
            GROUP_SIGN_OFF_SUBMITTED_DEFAULT_LAYOUT) as GroupSignOffSubmittedLayout,
        }),
      ),
  },
]
