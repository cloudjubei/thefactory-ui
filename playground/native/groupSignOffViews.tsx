import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import {
  fillManagedRecordingBlock,
  groupRecordingLoomText,
  groupSignOffScreen,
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
import type { GroupRecordingControls } from '../../src/native/compound/process/signoff/GroupRecordingPanel'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import type { NativeView } from './views'

/**
 * Phone states of the ticket recording, at `?view=group-sign-off&state=`.
 * Once settled:
 * - recording-off: the group does not record its work: no recording area, no Loom pill.
 * - recording-required: the group records its work: the area and “Loom link needed for Slack”.
 * - recording-missing: script open, “Add a Loom link to post to Slack”, draft still has {{loom}}.
 * - recording-saved: script collapsed, link and Upload video still visible.
 * - recording-upload: “renewal-date.mp4 · Report attachment”, no primary, {{loom}} unresolved.
 * - recording-switch: recording stays above the repo switch.
 * - recording-draft: edited draft, then Save link rewrites only the managed block.
 * - recording-report: submitted, “Updates the report only”, Slack text stays put.
 * - recording-report-readonly: saved link and video, no fields.
 */
const PRIMARY = 'https://www.loom.com/share/8c1d2f'

const DRAFT_AROUND_LOOM = `Note before the walkthrough.
{{loom}}
See also https://pasted.example/keep`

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

const held = (over: Partial<GroupSignOffState> = {}): GroupSignOffState => ({
  data: undefined,
  readError: null,
  acting: undefined,
  actionError: null,
  documents: { slack: doc('Walkthrough: {{loom}}') },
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

const idle: GroupRecordingControls = {
  saving: false,
  uploading: false,
  onSaveLink: async () => false,
  onUpload: async () => false,
  pickVideo,
}

function Frame({
  view,
  state = held(),
  controls,
  draft,
}: {
  view: GroupSignOffData
  state?: GroupSignOffState
  controls?: GroupRecordingControls
  draft?: string
}) {
  const { theme } = useNativeTheme()
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>
        <GroupSignOff
          screen={groupSignOffScreen(view, state, nameOf)}
          outputs={signOffOutputChips(view, state, nameOf)}
          outputActions={actions}
          onDecide={async () => false}
          onRetry={async () => false}
          onOpenRun={() => undefined}
          renderEvidence={(repoRow) => (
            <Text style={{ fontSize: 13, color: theme.text.secondary }}>{repoRow.storyTitle}</Text>
          )}
          {...(controls ? { recording: controls } : {})}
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

function Board({ stateId }: { stateId: string }) {
  if (stateId === 'recording-draft') return <DraftThenSave />
  if (stateId === 'recording-report') return <ReportEdit />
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
