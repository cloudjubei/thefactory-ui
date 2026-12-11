import { useEffect, useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import {
  FilesProvider,
  groupPlanDecisions,
  groupPlanLegRows,
  groupPlanOrderView,
  groupPlanPhase,
  groupPlanPublishingWith,
  groupPlanRunAsPlanned,
  type GroupPlanPublishingField,
  useProjects,
} from 'thefactory-ui/headless'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import StatusControl from '../../src/native/compound/StatusControl'
import FeatureMovedNow from '../../src/native/compound/stories/FeatureMovedNow'
import GroupStoryPage from '../../src/native/compound/groupStories/GroupStoryPage'
import GroupPlanGate from '../../src/native/compound/process/GroupPlanGate'
import GroupPlanGatePanel from '../../src/native/compound/process/GroupPlanGatePanel'
import ProcessGroupParkReview from '../../src/native/compound/process/ProcessGroupParkReview'
import { FAKE_GROUP_STORIES } from '../../src/fakeBackend/fixtures/account'
import {
  FAKE_LEG_PLANNED_GROUP_RUN,
  FAKE_LEG_PLANNED_PLAN,
  FAKE_NEW_PROJECT,
  FAKE_NEW_PROJECT_FAILED_GROUP_RUN,
  FAKE_NEW_PROJECT_GROUP_RUN,
  FAKE_NEW_PROJECT_PLAN,
  FAKE_PRODUCT_PROJECT,
  FAKE_PUBLISHING_GROUP_RUN,
  FAKE_PUBLISHING_PLAN,
} from '../../src/fakeBackend/fixtures/groupNewProject'
import { FAKE_PROJECTS } from '../../src/fakeBackend/fixtures/projects'
import { MOVED_STORY } from '../../src/fakeBackend/fixtures/stories'
import { OnFixtures, type FixtureRoutes } from '../scenes/onFixtures'
import type { NativeView } from './views'
import type { ProjectPublishing } from 'thefactory-tools/types'

const noop = () => {}
const asyncNoop = async () => {}
const NAMES = Object.fromEntries(FAKE_PROJECTS.map((p) => [p.id, p.title]))
const MOVED_GROUP_STORY = FAKE_GROUP_STORIES.find((s) => s.id === 'group-story-moved')!

const ROUTES: FixtureRoutes = {
  '/api/v1/process-group-runs/{groupRunId}': ({ groupRunId }) =>
    [
      FAKE_NEW_PROJECT_GROUP_RUN,
      FAKE_NEW_PROJECT_FAILED_GROUP_RUN,
      FAKE_LEG_PLANNED_GROUP_RUN,
      FAKE_PUBLISHING_GROUP_RUN,
    ].find((r) => r.id === groupRunId),
  '/api/v1/process-group-runs/{groupRunId}/plan': ({ groupRunId }) =>
    [FAKE_LEG_PLANNED_PLAN, FAKE_PUBLISHING_PLAN].find((p) => p.groupRunId === groupRunId) ??
    FAKE_NEW_PROJECT_PLAN,
}

function Phone({ children }: { children: ReactNode }) {
  return (
    <OnFixtures routes={ROUTES}>
      <FilesProvider>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
          <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>{children}</View>
        </ScrollView>
      </FilesProvider>
    </OnFixtures>
  )
}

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

/**
 * The gate of a plan that creates a library and a part of the product, each
 * with its defaults; a chip changes its choice on the board, as the gate does.
 */
function PublishingGate({ open }: { open?: GroupPlanPublishingField }) {
  const [chosen, setChosen] = useState<Record<string, ProjectPublishing>>({})
  const phase = groupPlanPhase(FAKE_PUBLISHING_PLAN)
  const shown = FAKE_PUBLISHING_PLAN.newProjects ?? []
  const order = groupPlanOrderView(
    groupPlanRunAsPlanned(FAKE_PUBLISHING_GROUP_RUN, FAKE_PUBLISHING_PLAN, chosen),
    NAMES,
    shown.map((p) => p.projectId),
  )
  const choose = (projectId: string, field: GroupPlanPublishingField, value: string) => {
    const planned = shown.find((p) => p.projectId === projectId)!
    setChosen((was) => ({
      ...was,
      [projectId]: groupPlanPublishingWith(was[projectId] ?? planned, field, value),
    }))
  }
  return (
    <GroupPlanGatePanel
      phase={phase}
      rows={groupPlanLegRows(FAKE_PUBLISHING_PLAN, NAMES)}
      {...(order ? { order } : {})}
      onChoose={choose}
      {...(open
        ? {
            initialPublishingOpen: { projectId: FAKE_PRODUCT_PROJECT.projectId, field: open },
            initialNewOpen: [FAKE_PRODUCT_PROJECT.projectId],
          }
        : {})}
      decisions={groupPlanDecisions(phase, undefined)}
      onDecide={noop}
      onAnswer={noop}
      onOpenRun={noop}
    />
  )
}

function Features() {
  const { theme } = useNativeTheme()
  const { setActiveProjectId } = useProjects()
  useEffect(() => setActiveProjectId('thefactory-ui'), [setActiveProjectId])
  return (
    <View style={{ gap: 10 }}>
      {MOVED_STORY.features.map((f, i) => (
        <View
          key={f.id}
          style={{
            gap: 6,
            padding: 10,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: theme.border.subtle,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontSize: 12, color: theme.text.muted }}>{i + 1}</Text>
            <StatusControl status={f.status} onChange={noop} />
            <Text style={{ flex: 1, fontSize: 13, fontWeight: '500', color: theme.text.primary }}>
              {f.title}
            </Text>
          </View>
          {f.movedTo ? (
            <FeatureMovedNow movedTo={f.movedTo} />
          ) : (
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>{f.description}</Text>
          )}
        </View>
      ))}
    </View>
  )
}

const PLAN_STATES: Record<string, () => ReactNode> = {
  order: () => <GroupPlanGate groupRunId={FAKE_NEW_PROJECT_GROUP_RUN.id} onOpenRun={noop} />,
  'order-open': () => <OpenedGate />,
  'planned-by-a-leg': () => (
    <GroupPlanGate groupRunId={FAKE_LEG_PLANNED_GROUP_RUN.id} onOpenRun={noop} />
  ),
  publishing: () => <GroupPlanGate groupRunId={FAKE_PUBLISHING_GROUP_RUN.id} onOpenRun={noop} />,
  'publishing-open': () => <PublishingGate open="license" />,
  'create-failed': () => (
    <ProcessGroupParkReview group={FAKE_NEW_PROJECT_FAILED_GROUP_RUN} onResume={async () => true} />
  ),
}

/**
 * A run that creates a new package, on a phone: the group plan's order strip
 * and new project (`?view=group-plan-new-project&state=order|order-open|planned-by-a-leg|publishing|publishing-open|create-failed`)
 * and a moved feature (`?view=feature-moved&state=feature-list|group-story-part`).
 */
export const NEW_PACKAGE_VIEWS: NativeView[] = [
  {
    id: 'group-plan-new-project',
    title: 'Group plan: a new project, and the order',
    render: (address) => {
      const state = PLAN_STATES[address.get('state') ?? ''] ?? PLAN_STATES.order!
      return <Phone>{state()}</Phone>
    },
  },
  {
    id: 'feature-moved',
    title: 'A moved feature',
    render: (address) => (
      <Phone>
        {address.get('state') === 'group-story-part' ? (
          <GroupStoryPage
            story={MOVED_GROUP_STORY}
            onRun={noop}
            onOpenRun={noop}
            onOpenLegRun={noop}
            onEdit={noop}
            onDelete={asyncNoop}
            onOpenPartStory={noop}
            onOpenChat={noop}
          />
        ) : (
          <Features />
        )}
      </Phone>
    ),
  },
]
