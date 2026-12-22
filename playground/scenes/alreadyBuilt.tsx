import { MemoryRouter } from 'react-router-dom'
import {
  ApiProvider,
  AppSettingsProvider,
  AuthProvider,
  FilesProvider,
  ProjectsProvider,
  type SyncKVStorage,
} from 'thefactory-ui/headless'
import ToneBadge from '../../src/web/compound/chips/ToneBadge'
import { ParkBlock } from '../../src/web/compound/process/ProcessPipeline'
import RunNeedsYouCard from '../../src/web/compound/process/RunNeedsYouCard'
import type { Scene } from '../showcase/types'
import {
  ALREADY_BUILT_CALLOUT_CHIP,
  ALREADY_BUILT_FEATURE,
  FEATURE_START_MANAGER,
  FEATURE_START_RUN,
  featureStartFinding,
} from './alreadyBuiltFixtures'
import { Click } from './clickOnce'
import { StoryPlanPageDemo } from './storyPlanReview'

const noop = () => {}
const handedOn = async () => true
const NO_TOKEN = { read: () => null, write: noop }
const MEMORY: SyncKVStorage = { get: () => null, set: noop, keys: () => [] }

function FeatureStart({ callout }: { callout?: boolean }) {
  return (
    <AuthProvider storage={NO_TOKEN}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="web">
        <AppSettingsProvider storage={MEMORY}>
          <ProjectsProvider>
            <FilesProvider>
              <MemoryRouter>
                <Click label={callout ? ALREADY_BUILT_CALLOUT_CHIP.start : undefined}>
                  <div className="flex max-w-[860px] flex-col pb-4">
                    <RunNeedsYouCard
                      tone="on_hold"
                      finding={featureStartFinding()}
                      where={
                        <>
                          <ToneBadge tone="on_hold">{ALREADY_BUILT_FEATURE}</ToneBadge>
                          <ToneBadge tone="on_hold">Before it starts</ToneBadge>
                        </>
                      }
                      onAskManager={noop}
                    >
                      <ParkBlock
                        run={FEATURE_START_RUN}
                        managerLine={undefined}
                        manager={FEATURE_START_MANAGER}
                        embedded
                        onChoose={noop}
                        onChangeProof={noop}
                        onAnswerRequest={noop}
                        onDelegate={handedOn}
                        onOpenChat={noop}
                        onDrill={noop}
                      />
                    </RunNeedsYouCard>
                  </div>
                </Click>
              </MemoryRouter>
            </FilesProvider>
          </ProjectsProvider>
        </AppSettingsProvider>
      </ApiProvider>
    </AuthProvider>
  )
}

function PlanGate({ kept, callout }: { kept?: boolean; callout?: boolean }) {
  return (
    <Click label={callout ? ALREADY_BUILT_CALLOUT_CHIP.plan : undefined}>
      <StoryPlanPageDemo start={{ built: kept ? 'check-kept' : 'check' }} />
    </Click>
  )
}

export const ALREADY_BUILT_SCENES: Scene[] = [
  {
    id: 'already-built-check',
    title: 'Already built: plan gate and feature start',
    component:
      'StoryPlanStrip · StoryPlanFeatureMark · EvidenceChips · StopFindingCard · RunNeedsYouCard · ParkBlock',
    group: 'Project',
    kind: 'screen',
    wide: true,
    description:
      'Before a plan is shown and before each feature starts, the run’s manager checks the base branch — commit words and code search, no agent — for work already done. At the plan gate the strip gets one line per feature found built: its title, where it is, its evidence as chips that open on what they point at (a commit’s subject and date, a file’s line, a test), and a Drop it / Keep it switch, Drop it picked, saved at once. The features list marks it Already built, with Dropped and its title struck through while it is set to drop. Under the lines the strip says what the check looked at. Approve plan drops each feature set to drop, with its evidence in a note on it. Before a feature starts, the same finding stops the run on its usual Needs-you card: the manager’s pick “Drop #37.1 and go on”, “Build it anyway” the other answer, the chips the same.',
    states: [
      {
        id: 'plan-gate',
        title: 'Plan gate: two features found built',
        description:
          'Two lines under the counts, each with its chips and Drop it picked; both features marked Already built and Dropped, struck through. The strip ends with “Checked against dev @ 9c1e2a4 by commit words and code search”.',
        render: () => <PlanGate />,
      },
      {
        id: 'callout-open',
        title: 'An evidence chip opened',
        description:
          'Pressing “dev @ 4f2a1c0” opens a callout under the chips with what it points at: the commit’s subject and its date. Pressing it again, or another chip, closes it.',
        render: () => <PlanGate callout />,
      },
      {
        id: 'keep-picked',
        title: 'Keep it picked on one',
        description:
          'Keep it picked on “Report each check’s duration”: it keeps Already built but loses Dropped and its strike, and is built as planned once the plan is approved.',
        render: () => <PlanGate kept />,
      },
      {
        id: 'feature-start',
        title: 'Before a feature starts',
        description:
          'The run stops before #37.1 starts, on its usual Needs-you card: “Already built” leads, with what to drop and its evidence chips; the manager’s pick is “Drop #37.1 and go on”, “Build it anyway” the other answer, Stop here quiet under Also.',
        render: () => <FeatureStart />,
      },
      {
        id: 'feature-start-callout',
        title: 'Before a feature starts, a chip opened',
        description:
          'Pressing the file chip opens the line the code search found in src/storage/LargeFileStore.ts.',
        render: () => <FeatureStart callout />,
      },
    ],
  },
]
