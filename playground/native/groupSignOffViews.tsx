import { useRef, useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import {
  FilesProvider,
  fillManagedRecordingBlock,
  groupRecordingLoomText,
  groupSignOffScreen,
  PARK_NOTE_COPY,
  signOffOutputChips,
  signOffSectionKey,
  type GroupSignOffData,
  type GroupSignOffRepo,
  type GroupSignOffState,
  type SignOffOutputActions,
  type SignOffOutputDocument,
} from 'thefactory-ui/headless'
import type { ChatAttachmentFile } from '../../src/headless/api'
import GroupSignOff from '../../src/native/compound/process/signoff/GroupSignOff'
import GroupTicketMoveSection from '../../src/native/compound/process/signoff/GroupTicketMoveSection'
import type { GroupRecordingControls } from '../../src/native/compound/process/signoff/GroupRecordingPanel'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { Click, ClickEach } from '../scenes/clickOnce'
import { groupTicketMoveRoutes, type GroupTicketMoveCase } from '../scenes/groupTicketMoveFixtures'
import { OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

/**
 * Phone states of the ticket recording, at `?view=group-sign-off&state=`.
 * Once settled:
 * - recording-off: the group does not record its work: no recording area, no Loom pill.
 * - recording-required: the group records its work: the area and “Loom link needed for Slack”.
 * - recording-missing: script open, “Add a Loom link to post to Slack”, draft still has {{loom}}.
 * - recording-saved: script collapsed, link, Upload video and “Add another recording” still visible.
 * - recording-upload: “renewal-date.mp4 · Report attachment”, no primary, {{loom}} unresolved. No “Add another recording”.
 * - recording-switch: recording stays above the repo switch.
 * - recording-draft: edited draft, then Save link rewrites only the managed block.
 * - recording-extras: primary saved. Labeled extra Mobile, then an unlabeled link. “Add another recording”
 *   stays. The Slack text lists the primary, then “Mobile <url>”, then the bare url, and keeps the
 *   note above and the pasted link below. Add, edit and remove follow that saved order.
 * - recording-report: submitted, “Updates the report only”, Slack text stays put.
 * - ticket-moved, ticket-not-moved, ticket-moving, ticket-retry-failed: a finished run's Ticket
 *   section under the pull requests, Moved or Not moved with the tracker's reason and a
 *   full-width Retry; Moving… at once on Retry, the red line when it is refused.
 * - recording-report-extras: the same two extras, “Updates the report only”, Submitted. Add, edit
 *   and remove change the list only. The Slack text, including “Signed off.”, stays.
 * - recording-report-readonly: saved link and video, no fields.
 */
const PRIMARY = 'https://www.loom.com/share/8c1d2f'

const DRAFT_AROUND_LOOM = `Note before the walkthrough.
{{loom}}
See also https://pasted.example/keep`

const EXTRA_MOBILE = {
  id: 'mobile',
  url: 'https://www.loom.com/share/mobile',
  label: 'Mobile',
}
const EXTRA_BARE = { id: 'bare', url: 'https://www.loom.com/share/bare' }
const EXTRAS_START: GroupSignOffData['recording']['extras'] = [EXTRA_MOBILE, EXTRA_BARE]
const EXTRAS_DRAFT = fillManagedRecordingBlock(
  DRAFT_AROUND_LOOM,
  groupRecordingLoomText({ primary: PRIMARY, extras: EXTRAS_START }),
)
const EXTRAS_REPORT_SLACK = `${EXTRAS_DRAFT}\nSigned off.`

const SCRIPT: GroupSignOffData['recording']['script'] = [
  {
    projectId: 'acme-web',
    items: [
      {
        id: 'renewal',
        projectId: 'acme-web',
        evidenceId: 'loom-1',
        title: 'The renewal date on a live plan',
        open: 'The staging app, signed in as a paying customer',
        steps: ['Open the plan page', 'Point at the renewal date'],
        mustShow: ['"Renews on" with a date'],
      },
    ],
  },
]

const repo = (projectId: string, title: string): GroupSignOffRepo => ({
  legId: projectId,
  projectId,
  title,
  status: 'at-sign-off',
  runId: `run-${projectId}`,
  branch: `factory/${projectId}`,
  baseRef: 'main',
  evidence: [],
  pullRequest: { state: 'to-open', title, files: ['a.ts'], generated: [] },
  leftForYou: { needsYou: 0, followUps: 0, changes: 0 },
})

const doc = (text: string): SignOffOutputDocument => ({
  evidenceId: 'slack',
  projectId: 'acme-be',
  label: 'Slack Message',
  text,
  editable: true,
})

const base = (over: Partial<GroupSignOffData> = {}): GroupSignOffData => ({
  groupRunId: 'group-run',
  title: 'Renewal date on the plan page',
  status: 'parked',
  canDecide: true,
  canRetry: false,
  canEditOutputs: true,
  canRevive: false,
  tickets: [],
  repos: [repo('acme-be', 'Backend'), repo('acme-web', 'Web')],
  outputs: [
    {
      label: 'Slack Message',
      perRepo: false,
      sections: [{ projectId: 'acme-be', evidenceId: 'slack' }],
    },
  ],
  goingLive: { steps: [], words: '' },
  recordingRequired: true,
  recording: { script: SCRIPT, extras: [], videos: [] },
  attachments: [],
  leftForYou: { needsYou: 0, followUps: 0, changes: 0, clean: true },
  ...over,
})

const opened = (projectId: string, title: string): GroupSignOffRepo => ({
  ...repo(projectId, title),
  pullRequest: {
    state: 'opened',
    title,
    url: `https://github.com/acme/${projectId}/pull/12`,
  },
})

const CONFLICTS: Pick<GroupSignOffRepo, 'baseStanding' | 'baseStandingView'> = {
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

const UP_TO_DATE: Pick<GroupSignOffRepo, 'baseStanding' | 'baseStandingView'> = {
  baseStanding: { state: 'clean', baseRef: 'main', readAt: 2 },
  baseStandingView: {
    state: 'clean',
    badge: 'Up to date',
    text: 'Has everything on main and merges cleanly.',
  },
}

const PUSHED: Pick<GroupSignOffRepo, 'baseStanding' | 'baseStandingView'> = {
  baseStanding: { ...UP_TO_DATE.baseStanding!, pushed: { commits: 2, sha: '1a4a545' } },
  baseStandingView: {
    ...UP_TO_DATE.baseStandingView!,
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

const COMPLETE = { pullRequests: 2, ticketKeys: ['ENG-214'], moveTo: 'In QA' }
const TWO_TICKETS = { pullRequests: 2, ticketKeys: ['4638', '4639'], moveTo: 'Ready For QA' }

/** Two repos pushed to since publish, at a Complete. */
const pushedTwo = (): GroupSignOffData =>
  base({
    repos: [
      { ...opened('acme-be', 'Backend'), ...PUSHED },
      { ...opened('acme-web', 'Web'), ...PUSHED },
    ],
    complete: COMPLETE,
  })

/** A repo in conflict with its base, before and after Bring in main, at a Complete. */
const baseStanding = (standing: typeof CONFLICTS): GroupSignOffData =>
  base({
    repos: [{ ...opened('acme-be', 'Backend'), ...standing }, opened('acme-web', 'Web')],
    complete: COMPLETE,
  })

const held = (over: Partial<GroupSignOffState> = {}): GroupSignOffState => ({
  data: undefined,
  readError: null,
  acting: undefined,
  actionError: null,
  documents: { slack: doc('Walkthrough: {{loom}}') },
  documentErrors: {},
  drafts: {},
  saving: [],
  testDetails: {},
  rewriting: [],
  rewriteErrors: {},
  recordingBusy: undefined,
  recordingError: null,
  ...over,
})

const actions: SignOffOutputActions = {
  startEdit: () => undefined,
  changeDraft: () => undefined,
  cancelEdit: () => undefined,
  saveDraft: async () => false,
  keepEdit: async () => false,
  rewrite: async () => false,
}

const nameOf = (id: string) => (id === 'acme-be' ? 'Backend' : id === 'acme-web' ? 'Web' : 'SDK')

const pickVideo = async (): Promise<ChatAttachmentFile[]> => [
  { name: 'renewal-date.mp4', size: 1200, uri: 'file:///renewal-date.mp4' },
]

const idleExtras = {
  extraBusy: false,
  onAddExtra: async () => false,
  onEditExtra: async () => false,
  onRemoveExtra: async () => false,
}

const idle: GroupRecordingControls = {
  saving: false,
  uploading: false,
  ...idleExtras,
  onSaveLink: async () => false,
  onUpload: async () => false,
  pickVideo,
}

function Frame({
  view,
  state = held(),
  controls,
  draft,
  onDecide,
  ticketMove,
}: {
  view: GroupSignOffData
  state?: GroupSignOffState
  controls?: GroupRecordingControls
  draft?: string
  onDecide?: (choice: 'approve' | 'reject' | 'request-changes') => void
  ticketMove?: ReactNode
}) {
  const { theme } = useNativeTheme()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.surface.base }}
      contentContainerStyle={{ paddingBottom: 24 }}
    >
      <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>
        <GroupSignOff
          screen={groupSignOffScreen(view, state, nameOf)}
          outputs={signOffOutputChips(view, state, nameOf)}
          outputActions={actions}
          onDecide={async ({ choice }) => {
            onDecide?.(choice)
            return false
          }}
          onRetry={async () => false}
          onBringInPushed={async () => false}
          onResolveBase={async () => false}
          onOpenRun={() => undefined}
          renderEvidence={(repoRow) => (
            <Text style={{ fontSize: 13, color: theme.text.secondary }}>{repoRow.storyTitle}</Text>
          )}
          {...(state.acting ? { acting: state.acting } : {})}
          {...(controls ? { recording: controls } : {})}
          {...(ticketMove ? { ticketMove } : {})}
          {...(draft
            ? {
                ticketUpdate: (
                  <Text style={{ fontSize: 13, color: theme.text.primary }}>{draft}</Text>
                ),
              }
            : {})}
        />
      </View>
    </ScrollView>
  )
}

function DraftThenSave() {
  const [primary, setPrimary] = useState<string | undefined>(undefined)
  const [draft, setDraft] = useState(DRAFT_AROUND_LOOM)
  const [videoName, setVideoName] = useState<string | undefined>(undefined)
  const recording: GroupSignOffData['recording'] = {
    script: SCRIPT,
    extras: [],
    videos: videoName ? [{ id: 'vid-1', name: videoName, evidenceId: 'vid-1' }] : [],
    ...(primary ? { primary } : {}),
  }
  const key = signOffSectionKey('Slack Message', 'acme-be')
  return (
    <Frame
      view={base({ recording })}
      state={held({ drafts: { [key]: { text: draft, baseEvidenceId: 'slack' } } })}
      draft={draft}
      controls={{
        saving: false,
        uploading: false,
        ...idleExtras,
        pickVideo,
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
      }}
    />
  )
}

function ReportEdit() {
  const [primary, setPrimary] = useState(PRIMARY)
  const [videoName, setVideoName] = useState('renewal-date.mp4')
  const slack = 'Walkthrough: https://www.loom.com/share/8c1d2f\nSigned off.'
  return (
    <Frame
      view={base({
        canDecide: false,
        canEditOutputs: true,
        status: 'succeeded',
        repos: [
          {
            ...repo('acme-be', 'Backend'),
            pullRequest: {
              state: 'opened',
              title: 'Backend',
              url: 'https://github.com/acme/be/pull/1',
            },
          },
        ],
        recording: {
          script: SCRIPT,
          extras: [],
          primary,
          videos: [{ id: 'vid-1', name: videoName, evidenceId: 'vid-1' }],
        },
      })}
      state={held({ documents: { slack: doc(slack) } })}
      draft={slack}
      controls={{
        saving: false,
        uploading: false,
        ...idleExtras,
        pickVideo,
        onSaveLink: async (url) => {
          setPrimary(url.trim())
          return true
        },
        onUpload: async (file) => {
          setVideoName(file.name)
          return true
        },
      }}
    />
  )
}

function ExtrasPhone({ reportOnly }: { reportOnly: boolean }) {
  const [extras, setExtras] = useState(EXTRAS_START)
  const [primary, setPrimary] = useState(PRIMARY)
  const [draft, setDraft] = useState(EXTRAS_DRAFT)
  const nextId = useRef(3)
  const slack = reportOnly ? EXTRAS_REPORT_SLACK : draft
  const rewrite = (nextPrimary: string, next: typeof extras) => {
    if (reportOnly) return
    setDraft((text) =>
      fillManagedRecordingBlock(
        text,
        groupRecordingLoomText({ primary: nextPrimary, extras: next }),
      ),
    )
  }
  const key = signOffSectionKey('Slack Message', 'acme-be')
  return (
    <Frame
      view={base({
        ...(reportOnly
          ? {
              canDecide: false,
              canEditOutputs: true,
              status: 'succeeded' as const,
              repos: [
                {
                  ...repo('acme-be', 'Backend'),
                  pullRequest: {
                    state: 'opened' as const,
                    title: 'Backend',
                    url: 'https://github.com/acme/be/pull/1',
                  },
                },
              ],
            }
          : {}),
        recording: { script: SCRIPT, extras, videos: [], primary },
      })}
      state={
        reportOnly
          ? held({ documents: { slack: doc(EXTRAS_REPORT_SLACK) } })
          : held({
              documents: { slack: doc(DRAFT_AROUND_LOOM) },
              drafts: { [key]: { text: draft, baseEvidenceId: 'slack' } },
            })
      }
      draft={slack}
      controls={{
        saving: false,
        uploading: false,
        extraBusy: false,
        pickVideo,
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
          const item = {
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
              ? { id, url: url.trim(), ...(label?.trim() ? { label: label.trim() } : {}) }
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
      }}
    />
  )
}

/** Request changes pressed, then sent: the note stays while it is on its way. */
function RequestSent() {
  const [acting, setActing] = useState<GroupSignOffState['acting']>()
  return (
    <OnFixtures>
      <FilesProvider>
        <ClickEach labels={['Request changes', PARK_NOTE_COPY.submitLabel]}>
          <Frame view={base()} state={held({ acting })} onDecide={(choice) => setActing(choice)} />
        </ClickEach>
      </FilesProvider>
    </OnFixtures>
  )
}

const TICKET_MOVE_STATES: Record<string, { which: GroupTicketMoveCase; press?: string }> = {
  'ticket-moved': { which: 'moved' },
  'ticket-not-moved': { which: 'not-moved' },
  'ticket-moving': { which: 'moving', press: 'Retry' },
  'ticket-retry-failed': { which: 'retry-failed', press: 'Retry' },
}

/** A finished group run, its Ticket section under the pull requests, Retry pressed when the state says. */
function TicketMoveBoard({ which, press }: { which: GroupTicketMoveCase; press?: string }) {
  const [routes] = useState(() => groupTicketMoveRoutes(which))
  return (
    <OnFixtures routes={routes}>
      <Click label={press}>
        <Frame
          view={base({
            status: 'succeeded',
            canDecide: false,
            canEditOutputs: false,
            repos: [opened('acme-be', 'Backend'), opened('acme-web', 'Web')],
          })}
          ticketMove={<GroupTicketMoveSection groupRunId="group-run-1" revision={0} />}
        />
      </Click>
    </OnFixtures>
  )
}

function Board({ stateId }: { stateId: string }) {
  const ticketMove = TICKET_MOVE_STATES[stateId]
  if (ticketMove) return <TicketMoveBoard {...ticketMove} />
  if (stateId === 'complete-two-tickets') {
    return (
      <Frame
        view={base({
          repos: [opened('acme-be', 'Backend'), opened('acme-web', 'Web')],
          complete: TWO_TICKETS,
        })}
      />
    )
  }
  if (stateId === 'request-changes-sent') return <RequestSent />
  if (stateId === 'deciding') {
    return <Frame view={base()} state={held({ acting: 'approve' })} />
  }
  if (stateId === 'base-conflict') return <Frame view={baseStanding(CONFLICTS)} />
  if (stateId === 'base-bringing-in') {
    return (
      <Frame
        view={baseStanding(CONFLICTS)}
        state={held({ acting: 'resolve-base', resolvingBase: 'acme-be' })}
      />
    )
  }
  if (stateId === 'base-brought-in') return <Frame view={baseStanding(UP_TO_DATE)} />
  if (stateId === 'pushed-since-publish') return <Frame view={baseStanding(PUSHED)} />
  if (stateId === 'pushed-bringing-in') {
    return <Frame view={baseStanding(PUSHED)} state={held({ acting: 'bring-in-pushed' })} />
  }
  if (stateId === 'pushed-bringing-in-one') {
    return (
      <Frame
        view={pushedTwo()}
        state={held({ acting: 'bring-in-pushed', bringingInLeg: 'acme-web' })}
      />
    )
  }
  if (stateId === 'recording-draft') return <DraftThenSave />
  if (stateId === 'recording-report') return <ReportEdit />
  if (stateId === 'recording-extras') return <ExtrasPhone reportOnly={false} />
  if (stateId === 'recording-report-extras') return <ExtrasPhone reportOnly />
  if (stateId === 'recording-saved') {
    return (
      <Frame
        view={base({ recording: { script: SCRIPT, extras: [], videos: [], primary: PRIMARY } })}
        controls={idle}
      />
    )
  }
  if (stateId === 'recording-upload') {
    return (
      <Frame
        view={base({
          recording: {
            script: SCRIPT,
            extras: [],
            videos: [{ id: 'vid-1', name: 'renewal-date.mp4', evidenceId: 'vid-1' }],
          },
        })}
        controls={idle}
        draft={'Walkthrough: {{loom}}'}
      />
    )
  }
  if (stateId === 'recording-switch') {
    return (
      <Frame
        view={base({
          repos: [repo('acme-be', 'Backend'), repo('acme-web', 'Web'), repo('acme-sdk', 'SDK')],
          recording: { script: SCRIPT, extras: [], videos: [], primary: PRIMARY },
        })}
        controls={idle}
      />
    )
  }
  if (stateId === 'recording-off') {
    return (
      <Frame
        view={base({ recordingRequired: false, recording: { script: [], extras: [], videos: [] } })}
        draft={'Ready for review. Merge the backend first.'}
      />
    )
  }
  if (stateId === 'recording-report-readonly') {
    return (
      <Frame
        view={base({
          canDecide: false,
          canEditOutputs: false,
          status: 'succeeded',
          repos: [
            {
              ...repo('acme-be', 'Backend'),
              pullRequest: { state: 'merged', title: 'Backend' },
            },
          ],
          recording: {
            script: SCRIPT,
            extras: [],
            primary: PRIMARY,
            videos: [{ id: 'vid-1', name: 'renewal-date.mp4', evidenceId: 'vid-1' }],
          },
        })}
        draft={'Walkthrough: https://www.loom.com/share/8c1d2f\nSigned off.'}
      />
    )
  }
  if (stateId === 'recording-required') {
    return (
      <Frame
        view={base({ recordingRequired: true })}
        controls={idle}
        draft={'Walkthrough: {{loom}}'}
      />
    )
  }
  return <Frame view={base()} controls={idle} draft={'Walkthrough: {{loom}}'} />
}

export const GROUP_SIGN_OFF_VIEWS: NativeView[] = [
  {
    id: 'group-sign-off',
    title: 'Ticket recording on the group sign-off',
    render: (address) => <Board stateId={address.get('state') ?? 'recording-missing'} />,
  },
]
