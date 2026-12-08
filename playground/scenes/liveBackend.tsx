import { useEffect, useState, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { GroupStoryRunDialog } from 'thefactory-ui/web'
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
import ApprovalPanel from '../../src/web/compound/chat/ApprovalPanel'
import LaunchFeatureList from '../../src/web/compound/chat/LaunchFeatureList'
import LaunchLiveBackendRow from '../../src/web/compound/chat/LaunchLiveBackendRow'
import { FAKE_PROCESS_RUN_STATISTICS } from '../../src/fakeBackend/fixtures/processRuns'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import type { Scene, SceneState } from '../showcase/types'
import {
  LIVE_BACKEND_CASES,
  LIVE_BACKEND_STORY_ID,
  liveBackendGroupPreview,
  liveBackendLaunchProposal,
  liveBackendOffer,
  type LiveBackendCase,
} from './liveBackendFixtures'
import { OnFixtures, type FixtureRoutes } from './onFixtures'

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

function InProject({ children }: { children: ReactNode }) {
  const { setActiveProjectId } = useProjects()
  useEffect(() => setActiveProjectId(FAKE_PROJECT_ID), [setActiveProjectId])
  return children
}

/** One feature's "Live backend" box, switchable. */
function Box({ c }: { c: LiveBackendCase }) {
  const related = liveBackendOffer(c)
  const [on, setOn] = useState(c !== 'off')
  if (!related) return null
  return (
    <div className="flex w-full max-w-[560px] flex-col gap-2 rounded-md border border-(--border-subtle) bg-(--surface-raised) p-3">
      <LaunchLiveBackendRow
        view={launchLiveBackendView(related, on)}
        title="Retry provider calls that fail with an overload"
        onToggle={() => setOn((v) => !v)}
      />
    </div>
  )
}

/** The card's feature list on the fixture preview, as the card draws it; what it would send shows under it. */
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
        <MemoryRouter>
          <div className="flex w-full max-w-[640px] flex-col gap-2 bg-(--surface-raised) p-3">
            <LaunchFeatureList
              storyId={LIVE_BACKEND_STORY_ID}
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
            <code className="text-[11px] text-(--text-muted) [overflow-wrap:anywhere]">
              Sends: {JSON.stringify(proofPlanMetadata(proposal, edits, false)?.proofPlans ?? null)}
            </code>
          </div>
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

/** The real launch card on a fixture preview; Start run shows the plans it sent. */
function LaunchCard({ c }: { c: LiveBackendCase }) {
  const [sent, setSent] = useState<string>()
  return (
    <OnFixtures routes={routes(c)}>
      <FilesProvider>
        <MemoryRouter>
          <InProject>
            <div className="flex w-full max-w-[640px] flex-col gap-2">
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
              {sent !== undefined ? (
                <code className="px-3 text-[11px] text-(--text-muted) [overflow-wrap:anywhere]">
                  Sent proofPlans: {sent}
                </code>
              ) : null}
            </div>
          </InProject>
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

/** The group story's Run dialog: the backend part offers live tests; Start says what it sent of them. */
function GroupRunDialog({ featureProcess }: { featureProcess?: string }) {
  const [featureProcessPick, setFeatureProcessPick] = useState<string | undefined>(featureProcess)
  return (
    <OnFixtures routes={routes('several')}>
      <MemoryRouter>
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
      </MemoryRouter>
    </OnFixtures>
  )
}

const states: SceneState[] = [
  ...LIVE_BACKEND_CASES.map((c) => ({
    id: c.id,
    title: `Card: ${c.title}`,
    description: `${c.description} Edit or the chip opens the proof editor with the box.`,
    render: () => <Features c={c.id} />,
  })),
  ...LIVE_BACKEND_CASES.filter((c) => c.id !== 'none').map((c) => ({
    id: `box-${c.id}`,
    title: `Box: ${c.title}`,
    description: `The box in the proof editor. ${c.description}`,
    render: () => <Box c={c.id} />,
  })),
  {
    id: 'group',
    title: 'Group launch: the backend part offers live tests',
    description:
      'The group Run dialog: a chip per offered feature (4 tests, and 1 new test past the cap) opens the same box. Every one starts on; Start says which features it sent, by project.',
    overlay: true,
    render: () => <GroupRunDialog />,
  },
  {
    id: 'group-feature-process',
    title: 'Group launch: one agent writes and proves each feature',
    description:
      'The group Run dialog with the feature process picked as on a single launch. The preview is read again with it, so the live tests offered match the steps that will run; Start sends it with the live tests.',
    overlay: true,
    render: () => <GroupRunDialog featureProcess="feature-self-verified" />,
  },
  {
    id: 'whole-card',
    title: 'The whole launch card',
    description: 'Four live tests in the agent’s launch card; scroll to the features.',
    render: () => <LaunchCard c="several" />,
  },
]

export const LIVE_BACKEND_SCENES: Scene[] = [
  {
    id: 'launch-live-backend',
    title: 'Launch: live backend tests',
    component: 'LaunchLiveBackendRow · LaunchFeatureList · ApprovalPanel (startFeatureWork)',
    group: 'Process',
    description:
      'When the project’s own live tests reach the files a feature names, the preview suggests the live backend proof. Collapsed, a “Live backend: 4 tests” chip sits on the feature; Edit opens the proof editor with the Live backend box: the switch, the test paths and the cost note. Past the cap the run writes one focused live test instead. Switched off, nothing live runs and the live tests line leaves the plan. The run still asks once before it runs them.',
    states,
  },
]
