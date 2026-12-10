import { useEffect, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import {
  FilesProvider,
  groupPlanDecisions,
  groupPlanLegRows,
  groupPlanOrderView,
  groupPlanPhase,
  useProjects,
} from 'thefactory-ui/headless'
import { FeatureMovedNow, GroupStoryPage, StatusControl } from 'thefactory-ui/web'
import GroupPlanGate from '../../src/web/compound/process/GroupPlanGate'
import GroupPlanGatePanel from '../../src/web/compound/process/GroupPlanGatePanel'
import ProcessGroupParkReview from '../../src/web/compound/process/ProcessGroupParkReview'
import { FAKE_GROUP_STORIES } from '../../src/fakeBackend/fixtures/account'
import {
  FAKE_LEG_PLANNED_GROUP_RUN,
  FAKE_LEG_PLANNED_PLAN,
  FAKE_NEW_PROJECT,
  FAKE_NEW_PROJECT_FAILED_GROUP_RUN,
  FAKE_NEW_PROJECT_GROUP_RUN,
  FAKE_NEW_PROJECT_PLAN,
} from '../../src/fakeBackend/fixtures/groupNewProject'
import { FAKE_PROJECTS } from '../../src/fakeBackend/fixtures/projects'
import { MOVED_STORY } from '../../src/fakeBackend/fixtures/stories'
import type { Scene } from '../showcase/types'
import { OnFixtures, type FixtureRoutes } from './onFixtures'

const noop = () => {}
const asyncNoop = async () => {}

const GROUP_RUN_ROUTES: FixtureRoutes = {
  '/api/v1/process-group-runs/{groupRunId}': ({ groupRunId }) =>
    [
      FAKE_NEW_PROJECT_GROUP_RUN,
      FAKE_NEW_PROJECT_FAILED_GROUP_RUN,
      FAKE_LEG_PLANNED_GROUP_RUN,
    ].find((r) => r.id === groupRunId),
  '/api/v1/process-group-runs/{groupRunId}/plan': ({ groupRunId }) =>
    groupRunId === FAKE_LEG_PLANNED_PLAN.groupRunId ? FAKE_LEG_PLANNED_PLAN : FAKE_NEW_PROJECT_PLAN,
}

function Frame({ children, width = 760 }: { children: ReactNode; width?: number }) {
  return (
    <OnFixtures routes={GROUP_RUN_ROUTES}>
      <FilesProvider>
        <MemoryRouter>
          <div className="flex flex-col gap-3 p-4" style={{ maxWidth: width }}>
            {children}
          </div>
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

const NAMES = Object.fromEntries(FAKE_PROJECTS.map((p) => [p.id, p.title]))

/** The same gate with the new project opened, as a tap opens it. */
function OpenedGate() {
  const phase = groupPlanPhase(FAKE_NEW_PROJECT_PLAN)
  const order = groupPlanOrderView(FAKE_NEW_PROJECT_GROUP_RUN, NAMES)
  return (
    <GroupPlanGatePanel
      phase={phase}
      rows={groupPlanLegRows(FAKE_NEW_PROJECT_PLAN, NAMES)}
      {...(order ? { order } : {})}
      initialNewOpen={[FAKE_NEW_PROJECT.projectId]}
      decisions={groupPlanDecisions(phase, undefined)}
      onDecide={noop}
      onAnswer={noop}
      onOpenRun={noop}
    />
  )
}

const MOVED_GROUP_STORY = FAKE_GROUP_STORIES.find((s) => s.id === 'group-story-moved')!

/** A story's features as the apps' story page lists them, in its own project, the moved one as it shows now. */
function FeatureList() {
  const { setActiveProjectId } = useProjects()
  useEffect(() => setActiveProjectId('thefactory-ui'), [setActiveProjectId])
  return (
    <div
      className="story-details flex min-w-0 flex-col rounded-lg"
      style={{ background: 'var(--surface-base)' }}
    >
      <section className="panel flex flex-col">
        <div className="section-header flex items-center gap-2">
          <h2 className="section-title">Features</h2>
        </div>
        <ul className="features-list" aria-label="Features">
          {MOVED_STORY.features.map((f, i) => (
            <li key={f.id} className="feature-item">
              <div className="feature-row">
                <div className="col col-id">
                  <span className="id-chip">{i + 1}</span>
                  <StatusControl status={f.status} onChange={noop} />
                </div>
                <div className="col col-title">
                  <span className="title-text">{f.title}</span>
                </div>
                <div className="col col-description">
                  {f.movedTo ? <FeatureMovedNow movedTo={f.movedTo} /> : f.description}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

export const NEW_PACKAGE_SCENES: Scene[] = [
  {
    id: 'group-plan-new-project',
    title: 'Group plan: a new project, and the order',
    component: 'GroupPlanGate · GroupPlanOrder · ProcessGroupParkReview',
    group: 'Process',
    description:
      'A group plan that creates a new project. Above the stories, the order the projects run in is a strip of project chips joined by →, step by step, the new project marked New. The new project has no story to plan yet, so it folds to one line under the strip — its folder, the project whose setup it copies and GitHub — that opens to its full setup (project, title, folder, setup from, remote) and its place in the order. Approving creates it; if creating it fails the group run stops and asks Try again or Stop, as any group stop does. Read from the fake backend’s group run and plan.',
    states: [
      {
        id: 'order',
        title: 'The order strip, the new project folded',
        description: 'Three projects run one after another; the new one first.',
        render: () => (
          <Frame>
            <GroupPlanGate groupRunId={FAKE_NEW_PROJECT_GROUP_RUN.id} onOpenRun={noop} />
          </Frame>
        ),
      },
      {
        id: 'order-open',
        title: 'The new project opened',
        description: 'A tap on the folded line opens its setup and its place in the order.',
        render: () => (
          <Frame>
            <OpenedGate />
          </Frame>
        ),
      },
      {
        id: 'planned-by-a-leg',
        title: 'Planned by a story’s planner',
        description:
          'Launched with no new project, one story’s planner planned the package at the gate (setGroupStoryNewProject). The gate shows it as a launch-planned one: marked New, folded under the strip, first in the order, the stories that need it after it — approving creates it and starts its leg first.',
        render: () => (
          <Frame>
            <GroupPlanGate groupRunId={FAKE_LEG_PLANNED_GROUP_RUN.id} onOpenRun={noop} />
          </Frame>
        ),
      },
      {
        id: 'create-failed',
        title: 'Creating it failed',
        description:
          'Once approved, the host creates the folder, the first commit, the GitHub repository and the project. When a step fails the group run stops naming it: Try again finishes what is left; Stop ends the run.',
        render: () => (
          <Frame>
            <ProcessGroupParkReview
              group={FAKE_NEW_PROJECT_FAILED_GROUP_RUN}
              onResume={async () => true}
            />
          </Frame>
        ),
      },
    ],
  },
  {
    id: 'feature-moved',
    title: 'A moved feature',
    component: 'StatusControl · FeatureMovedNow · GroupStoryPage',
    group: 'Project',
    description:
      'A feature moved to another project’s story shows Moved in the accent tone — a status no one picks by hand: its badge opens no picker. Its description gives way to Now and the chip of the feature it became, which opens it. On a group story each part counts a moved feature in its total, and lists one line per moved feature under its count. Filters and the status order list Moved after Blocked; the group stories board, whose stories are never moved, has no Moved column.',
    states: [
      {
        id: 'feature-list',
        title: 'In the story’s features',
        render: () => (
          <Frame width={980}>
            <FeatureList />
          </Frame>
        ),
      },
      {
        id: 'group-story-part',
        title: 'On the group story’s part',
        render: () => (
          <Frame width={1100}>
            <GroupStoryPage
              story={MOVED_GROUP_STORY}
              onRun={noop}
              onOpenRun={noop}
              onOpenLegRun={noop}
              onEdit={noop}
              onDelete={asyncNoop}
              onOpenPartStory={noop}
              onBack={noop}
            />
          </Frame>
        ),
      },
    ],
  },
]
