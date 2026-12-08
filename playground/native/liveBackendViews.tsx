import { useEffect, useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import {
  FilesProvider,
  launchFeatureRows,
  launchLiveBackendView,
  launchProofPlanRows,
  processProposalView,
  proofPlanMetadata,
  setLaunchProofNotes,
  storyLaunchGrant,
  toggleLaunchProofKind,
  useProjects,
  type LaunchProofPlanEdits,
} from 'thefactory-ui/headless'
import ApprovalPanel from '../../src/native/compound/chat/ApprovalPanel'
import LaunchFeatureList from '../../src/native/compound/chat/LaunchFeatureList'
import LaunchLiveBackendRow from '../../src/native/compound/chat/LaunchLiveBackendRow'
import GroupStoryRunDialog from '../../src/native/compound/groupStories/GroupStoryRunDialog'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { FAKE_PROCESS_RUN_STATISTICS } from '../../src/fakeBackend/fixtures/processRuns'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import {
  LIVE_BACKEND_CASES,
  LIVE_BACKEND_STORY_ID,
  liveBackendGroupPreview,
  liveBackendLaunchProposal,
  liveBackendOffer,
  type LiveBackendCase,
} from '../scenes/liveBackendFixtures'
import { OnFixtures, type FixtureRoutes } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => {}

function startEdits(c: LiveBackendCase): LaunchProofPlanEdits {
  return c === 'off'
    ? toggleLaunchProofKind(liveBackendLaunchProposal(c), {}, 'f2', 'live-backend')
    : {}
}

function routes(c: LiveBackendCase): FixtureRoutes {
  return {
    'POST /api/v1/processes/preview': () => liveBackendLaunchProposal(c),
    '/api/v1/process-runs/statistics': () => FAKE_PROCESS_RUN_STATISTICS,
    '/api/v1/projects/{projectId}/notes': () => [],
    '/api/v1/projects/{projectId}/stories/order': () => [LIVE_BACKEND_STORY_ID],
  }
}

function caseOf(state: string | null): LiveBackendCase {
  return LIVE_BACKEND_CASES.find((c) => c.id === state)?.id ?? 'several'
}

function Sent({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <Text testID="sent" style={{ fontSize: 11, paddingHorizontal: 12, color: theme.text.muted }}>
      {children}
    </Text>
  )
}

function InProject({ children }: { children: ReactNode }) {
  const { setActiveProjectId } = useProjects()
  useEffect(() => setActiveProjectId(FAKE_PROJECT_ID), [setActiveProjectId])
  return children
}

function Box({ c }: { c: LiveBackendCase }) {
  const related = liveBackendOffer(c)
  const [on, setOn] = useState(c !== 'off')
  if (!related) return null
  return (
    <View style={{ gap: 8, padding: 16, width: 390, maxWidth: '100%' }}>
      <LaunchLiveBackendRow
        view={launchLiveBackendView(related, on)}
        title="Retry provider calls that fail with an overload"
        onToggle={() => setOn((v) => !v)}
      />
    </View>
  )
}

function Features({ c }: { c: LiveBackendCase }) {
  const proposal = liveBackendLaunchProposal(c)
  const [edits, setEdits] = useState<LaunchProofPlanEdits>(() => startEdits(c))
  const rows = launchFeatureRows(
    processProposalView(proposal),
    launchProofPlanRows(proposal, edits),
  )
  return (
    <OnFixtures routes={routes(c)}>
      <FilesProvider>
        <View style={{ gap: 8, padding: 16, width: 390, maxWidth: '100%' }}>
          <LaunchFeatureList
            storyId={LIVE_BACKEND_STORY_ID}
            resolveBullet={(dependency) => ({ kind: 'missing', display: dependency })}
            rows={rows}
            tail={[]}
            save={false}
            projectId={FAKE_PROJECT_ID}
            onToggleKind={(featureId, kind) =>
              setEdits((prev) => toggleLaunchProofKind(proposal, prev, featureId, kind))
            }
            onNotesChange={(featureId, notes) =>
              setEdits((prev) => setLaunchProofNotes(proposal, prev, featureId, notes))
            }
            onSaveChange={noop}
          />
          <Sent>
            Sends: {JSON.stringify(proofPlanMetadata(proposal, edits, false)?.proofPlans ?? null)}
          </Sent>
        </View>
      </FilesProvider>
    </OnFixtures>
  )
}

function LaunchCard({ c }: { c: LiveBackendCase }) {
  const [sent, setSent] = useState<string>()
  return (
    <OnFixtures routes={routes(c)}>
      <FilesProvider>
        <InProject>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
            <View style={{ width: 390, maxWidth: '100%' }}>
              <ApprovalPanel
                grant={storyLaunchGrant({
                  storyId: LIVE_BACKEND_STORY_ID,
                  chatRunner: 'api',
                  onLaunch: async (metadata) =>
                    setSent(JSON.stringify(metadata.proofPlans ?? null)),
                  onCancel: noop,
                })}
                projectId={FAKE_PROJECT_ID}
                onDecideLater={noop}
              />
              {sent !== undefined ? <Sent>Sent proofPlans: {sent}</Sent> : null}
            </View>
          </ScrollView>
        </InProject>
      </FilesProvider>
    </OnFixtures>
  )
}

function GroupRunDialog({ featureProcess }: { featureProcess?: string }) {
  const [featureProcessPick, setFeatureProcessPick] = useState<string | undefined>(featureProcess)
  return (
    <OnFixtures routes={routes('several')}>
      <GroupStoryRunDialog
        isOpen
        onClose={noop}
        title="Retry on overload"
        preview={liveBackendGroupPreview()}
        basePicks={{}}
        onPickBase={noop}
        {...(featureProcessPick ? { featureProcessPick } : {})}
        onPickFeatureProcess={setFeatureProcessPick}
        onStart={async (body) => ({
          groupRunId: 'group-run-1',
          message: `Sent liveTests: ${JSON.stringify(body.liveTests ?? null)}, featureProcessId: ${body.featureProcessId ?? 'none'}`,
        })}
        onOpenRun={noop}
      />
    </OnFixtures>
  )
}

/**
 * Live backend tests at launch on a phone, the same states as the web scene: the feature list
 * (`?state=one`, `several`, `over-cap`, `off` or `none`), the box alone (`box-one`, `box-several`,
 * `box-over-cap`, `box-off`), the whole launch card (`whole-card`), the group Run dialog (`group`)
 * and the group Run dialog with one agent writing and proving each feature (`group-feature-process`).
 */
export const LIVE_BACKEND_VIEWS: NativeView[] = [
  {
    id: 'launch-live-backend',
    title: 'Launch: live backend tests',
    render: (address) => {
      const state = address.get('state') ?? 'several'
      if (state === 'whole-card') return <LaunchCard c="several" />
      if (state === 'group') return <GroupRunDialog />
      if (state === 'group-feature-process') {
        return <GroupRunDialog featureProcess="feature-self-verified" />
      }
      if (state.startsWith('box-')) {
        const c = caseOf(state.slice('box-'.length))
        return <Box key={state} c={c} />
      }
      const c = caseOf(state)
      return <Features key={c} c={c} />
    },
  },
]
