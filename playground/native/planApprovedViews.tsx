import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import {
  groupPlanApprovedOf,
  groupPlanDecisions,
  groupPlanLegRows,
  groupPlanPhase,
  storyPlanApprovedOf,
} from 'thefactory-ui/headless'
import GroupPlanGatePanel from '../../src/native/compound/process/GroupPlanGatePanel'
import PlanApprovedLine from '../../src/native/compound/process/PlanApprovedLine'
import { GROUP_PROJECT_NAMES, GROUP_READY, GROUP_RELEASED } from '../scenes/groupPlanGateFixtures'
import { PLAN_APPROVED_RUNS, PLAN_READY } from '../scenes/planGateFixtures'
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

function Approved({ state }: { state: string }) {
  if (state === 'group-run') return <PlanApprovedLine view={GROUP} onDismiss={noop} />
  if (state === 'group-story') {
    return <PlanApprovedLine view={GROUP} onOpenRun={noop} onDismiss={noop} />
  }
  return <PlanApprovedLine view={STORY} onOpenRun={noop} onDismiss={noop} />
}

/**
 * The plan gate's follow-ups on a phone, for the cases the web showcase shows:
 * the approved line — `?state=story|group-story|group-run` — and the group gate
 * on the group story, each story opening its own planning run (`plan-gate-links`).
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
        <GroupPlanGatePanel
          phase={groupPlanPhase(GROUP_READY)}
          rows={groupPlanLegRows(GROUP_READY, GROUP_PROJECT_NAMES)}
          decisions={groupPlanDecisions(groupPlanPhase(GROUP_READY), undefined)}
          onDecide={noop}
          onAnswer={noop}
          onOpenRun={noop}
          onOpenGroupRun={noop}
        />
      </Phone>
    ),
  },
]
