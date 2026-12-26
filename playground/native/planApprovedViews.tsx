import { useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import {
  PlanDismissals,
  groupPlanApprovedOf,
  groupPlanDecisions,
  groupPlanDismissal,
  groupPlanDismissible,
  groupPlanLegRows,
  groupPlanPhase,
  storyPlanApprovedOf,
  type GroupPlanView,
  type PlanApprovedView,
  type PlanGateOpenField,
} from 'thefactory-ui/headless'
import GroupPlanGatePanel from '../../src/native/compound/process/GroupPlanGatePanel'
import PlanApprovedLine from '../../src/native/compound/process/PlanApprovedLine'
import {
  GROUP_PROJECT_NAMES,
  GROUP_PART_APPROVED,
  GROUP_READY,
  GROUP_REJECTED,
  GROUP_RELEASED,
  GROUP_STOPPED,
} from '../scenes/groupPlanGateFixtures'
import {
  ZNR_861_NOTHING,
  ZNR_861_ONE_LEG,
  ZNR_861_PROJECT_NAMES,
  ZNR_861_TWO_LEGS,
} from '../scenes/groupPlanGateChangesFixtures'
import { PLAN_APPROVED_RUNS, PLAN_READY } from '../scenes/planGateFixtures'
import GroupStoryPage from '../../src/native/compound/groupStories/GroupStoryPage'
import {
  endedPlanRoutes,
  endedPlanStory,
  NEW_RUN_STORY,
  type EndedPlanHost,
} from '../scenes/groupPlanEndedRoutes'
import { OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => {}
const STORY = storyPlanApprovedOf(PLAN_APPROVED_RUNS, PLAN_READY.view.storyId)!
const GROUP = groupPlanApprovedOf(GROUP_RELEASED)!

function Phone({ children }: { children: ReactNode }) {
  return (
    <View style={{ width: 390, maxWidth: '100%', height: 844 }}>
      <ScrollView contentContainerStyle={{ padding: 12, gap: 12 }}>{children}</ScrollView>
    </View>
  )
}

/** The group's gate over its stories, as the group story or the group run shows it. */
function StoriesGate({
  view,
  onOpenGroupRun,
  onAction,
}: {
  view: GroupPlanView
  onOpenGroupRun?: () => void
  onAction?: () => void
}) {
  const phase = groupPlanPhase(view)
  return (
    <GroupPlanGatePanel
      phase={phase}
      rows={groupPlanLegRows(view, GROUP_PROJECT_NAMES)}
      decisions={groupPlanDecisions(phase, undefined)}
      onDecide={noop}
      onAnswer={noop}
      onOpenRun={noop}
      {...(onOpenGroupRun ? { onOpenGroupRun } : {})}
      {...(onAction ? { onAction } : {})}
    />
  )
}

/**
 * Dismiss wired as the app wires it, against a host that keeps the dismissal
 * or refuses it (`fails`): the line goes at once, and comes back on a refusal.
 */
function Dismissing({ view, fails }: { view: PlanApprovedView; fails: boolean }) {
  const [round, setRound] = useState(0)
  const dismissals = useMemo(
    () =>
      new PlanDismissals(
        () =>
          new Promise<void>((resolve, reject) =>
            setTimeout(() => (fails ? reject(new Error('refused')) : resolve()), 900),
          ),
      ),
    [fails, round],
  )
  const isDismissed = () => dismissals.isDismissed(view.key)
  const dismissed = useSyncExternalStore(dismissals.subscribe, isDismissed, isDismissed)
  if (dismissed) {
    return (
      <Pressable onPress={() => setRound((n) => n + 1)}>
        <Text style={{ fontSize: 12, color: '#888' }}>Dismissed · Show again</Text>
      </Pressable>
    )
  }
  return (
    <PlanApprovedLine
      view={view}
      onOpenRun={noop}
      onDismiss={() => void dismissals.dismiss(view)}
    />
  )
}

function Approved({ state }: { state: string }) {
  if (state === 'dismiss') return <Dismissing view={STORY} fails={false} />
  if (state === 'dismiss-refused') return <Dismissing view={STORY} fails />
  if (state === 'group-run') return <PlanApprovedLine view={GROUP} onDismiss={noop} />
  if (state === 'group-story') {
    return <PlanApprovedLine view={GROUP} onOpenRun={noop} onDismiss={noop} />
  }
  return <PlanApprovedLine view={STORY} onOpenRun={noop} onDismiss={noop} />
}

/**
 * A group's plan that ended without going ahead, its x wired as the app wires
 * it against a host that keeps the dismissal or refuses it (`fails`).
 */
function EndedPlan({ view, fails }: { view: GroupPlanView; fails?: boolean }) {
  const [round, setRound] = useState(0)
  const dismissal = groupPlanDismissal(view.groupRunId)
  const dismissals = useMemo(
    () =>
      new PlanDismissals(
        () =>
          new Promise<void>((resolve, reject) =>
            setTimeout(() => (fails ? reject(new Error('refused')) : resolve()), 900),
          ),
      ),
    [fails, round],
  )
  const isDismissed = () => dismissals.isDismissed(dismissal.key)
  const dismissed = useSyncExternalStore(dismissals.subscribe, isDismissed, isDismissed)
  if (dismissed) {
    return (
      <Pressable onPress={() => setRound((n) => n + 1)}>
        <Text style={{ fontSize: 12, color: '#888' }}>Closed · Show again</Text>
      </Pressable>
    )
  }
  const phase = groupPlanPhase(view)
  return (
    <GroupPlanGatePanel
      phase={phase}
      rows={groupPlanLegRows(view, GROUP_PROJECT_NAMES)}
      decisions={groupPlanDecisions(phase, undefined)}
      onDecide={noop}
      onOpenRun={noop}
      onOpenGroupRun={noop}
      {...(groupPlanDismissible(view)
        ? { onDismiss: () => void dismissals.dismiss(dismissal) }
        : {})}
    />
  )
}

function Ended({ state }: { state: string }) {
  if (state === 'stopped') return <EndedPlan view={GROUP_STOPPED} />
  if (state === 'dismiss-refused') return <EndedPlan view={GROUP_REJECTED} fails />
  return <EndedPlan view={GROUP_REJECTED} />
}

const HOSTS: Record<string, EndedPlanHost> = {
  ended: 'keeps',
  refused: 'refuses',
  dismissed: 'kept',
  'new-run': 'kept',
}

/** The group story page on the fake backend, its latest run's plan ended: the x, kept or refused. */
function EndedPlanPage({ state }: { state: string }) {
  const host = HOSTS[state] ?? 'keeps'
  const routes = useMemo(() => endedPlanRoutes(host), [host])
  const story = useMemo(
    () => (state === 'new-run' ? NEW_RUN_STORY : endedPlanStory(host)),
    [host, state],
  )
  return (
    <OnFixtures routes={routes}>
      <GroupStoryPage
        story={story}
        onRun={noop}
        onOpenRun={noop}
        onOpenLegRun={noop}
        onEdit={noop}
        onDelete={async () => {}}
        onOpenPartStory={noop}
      />
    </OnFixtures>
  )
}

const CHANGES: Record<string, { view: GroupPlanView; open?: PlanGateOpenField }> = {
  changes: { view: ZNR_861_ONE_LEG },
  'changes-open': { view: ZNR_861_ONE_LEG, open: { featureId: 'f-tier-lineups', field: 'plan' } },
  'changes-two-legs': { view: ZNR_861_TWO_LEGS },
  'changes-nothing': { view: ZNR_861_NOTHING },
}

function DraftedGate({ state }: { state: string }) {
  const { view, open } = CHANGES[state] ?? CHANGES.changes!
  const phase = groupPlanPhase(view)
  return (
    <GroupPlanGatePanel
      phase={phase}
      rows={groupPlanLegRows(view, ZNR_861_PROJECT_NAMES)}
      decisions={groupPlanDecisions(phase, undefined)}
      onDecide={noop}
      onAnswer={noop}
      onOpenRun={noop}
      {...(open ? { initialOpen: open } : {})}
    />
  )
}

/**
 * The plan gate's follow-ups on a phone, for the cases the web showcase shows:
 * the approved line — `?state=story|group-story|group-run`, and Dismiss kept
 * on the run or refused, `dismiss|dismiss-refused` — and the group gate
 * on the group story, each story opening its own planning run (`plan-gate-links`)
 * — and what the group's plan drafts, field by field (`group-plan-gate-changes`,
 * `?state=changes|changes-open|changes-two-legs|changes-nothing`) — and a
 * group's plan that ended without going ahead, closed for good with its x
 * (`group-plan-ended`, `?state=rejected|stopped|dismiss-refused`), and on
 * the group story page on the fake backend (`group-plan-ended-page`,
 * `?state=ended|refused|dismissed|new-run`).
 */
export const PLAN_APPROVED_VIEWS: NativeView[] = [
  {
    id: 'plan-approved',
    title: 'Plan approved — the line while the implementation runs',
    render: (address) => (
      <Phone>
        <Approved state={address.get('state') ?? 'story'} />
      </Phone>
    ),
  },
  {
    id: 'plan-gate-links',
    title: 'Group plan gate on the group story — each story opens its planning run',
    render: () => (
      <Phone>
        <StoriesGate view={GROUP_READY} onOpenGroupRun={noop} />
      </Phone>
    ),
  },
  {
    id: 'group-plan-part-approved',
    title: 'Group plan gate — one story approved, the other waiting',
    render: () => (
      <View style={{ width: 390, maxWidth: '100%', padding: 12 }}>
        <StoriesGate view={GROUP_PART_APPROVED} onAction={noop} />
      </View>
    ),
  },
  {
    id: 'group-plan-gate-changes',
    title: 'Group plan gate — what the plan drafts, field by field',
    render: (address) => (
      <Phone>
        <DraftedGate state={address.get('state') ?? 'changes'} />
      </Phone>
    ),
  },
  {
    id: 'group-plan-ended',
    title: 'Group plan ended without going ahead — closed for good with its x',
    render: (address) => (
      <Phone>
        <Ended state={address.get('state') ?? 'rejected'} />
      </Phone>
    ),
  },
  {
    id: 'group-plan-ended-page',
    title: 'Group story — a plan that ended, closed for good on the fake backend',
    render: (address) => (
      <Phone>
        <EndedPlanPage state={address.get('state') ?? 'ended'} />
      </Phone>
    ),
  },
]
