import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import {
  groupPlanAnyAtGate,
  groupPlanApprovedOf,
  groupPlanDecisions,
  groupPlanLegRows,
  groupPlanPhase,
  groupPlanRemovedRows,
  groupPlanRunApproved,
  withGroupPlanLegReplanned,
  type GroupPlanAction,
  type GroupPlanActing,
  type GroupPlanView,
} from 'thefactory-ui/headless'
import GroupPlanGatePanel from '../../src/native/compound/process/GroupPlanGatePanel'
import GroupPlanRemovedLegs from '../../src/native/compound/process/GroupPlanRemovedLegs'
import PlanApprovedLine from '../../src/native/compound/process/PlanApprovedLine'
import {
  HOLD_ALL_APPROVED,
  HOLD_ON_HOLD,
  HOLD_PROJECT_NAMES,
  HOLD_RAN_APPROVED,
  HOLD_REFUSED,
  HOLD_REMOVED,
  HOLD_WAITING,
} from '../scenes/groupPlanHoldFixtures'
import type { NativeView } from './views'

const noop = () => {}

function Phone({ children }: { children: ReactNode }) {
  return (
    <View style={{ width: 390, maxWidth: '100%', height: 844 }}>
      <ScrollView contentContainerStyle={{ padding: 12, gap: 12 }}>{children}</ScrollView>
    </View>
  )
}

function Gate({
  view,
  acting,
  confirm,
  error,
}: {
  view: GroupPlanView
  acting?: GroupPlanActing
  confirm?: { action: GroupPlanAction; legId?: string }
  error?: string
}) {
  const phase = groupPlanPhase(view)
  const runApproved = groupPlanRunApproved(view, acting)
  return (
    <GroupPlanGatePanel
      phase={phase}
      rows={groupPlanLegRows(view, HOLD_PROJECT_NAMES, acting)}
      decisions={groupPlanDecisions(phase, acting?.action, groupPlanAnyAtGate(view))}
      onDecide={noop}
      onAnswer={noop}
      onOpenRun={noop}
      onAction={noop}
      {...(runApproved ? { runApproved } : {})}
      removed={groupPlanRemovedRows(view, HOLD_PROJECT_NAMES)}
      {...(confirm ? { initialConfirm: confirm } : {})}
      {...(error ? { error } : {})}
    />
  )
}

const RAN = groupPlanApprovedOf(HOLD_RAN_APPROVED)!

function Hold({ state }: { state: string }) {
  switch (state) {
    case 'waiting':
      return <Gate view={HOLD_WAITING} />
    case 'reject-confirm':
      return <Gate view={HOLD_WAITING} confirm={{ action: 'reject', legId: 'api' }} />
    case 'approved':
      return <Gate view={HOLD_ALL_APPROVED} />
    case 'remove-confirm':
      return <Gate view={HOLD_ON_HOLD} confirm={{ action: 'remove', legId: 'api' }} />
    case 'run-approved-confirm':
      return <Gate view={HOLD_ON_HOLD} confirm={{ action: 'run-approved' }} />
    case 'replanning':
      return (
        <Gate
          view={withGroupPlanLegReplanned(HOLD_ON_HOLD, 'api')}
          acting={{ action: 'replan', legId: 'api' }}
        />
      )
    case 'refused':
      return <Gate view={HOLD_ON_HOLD} error={HOLD_REFUSED} />
    case 'removed':
      return <Gate view={HOLD_REMOVED} />
    case 'ran-approved':
      return (
        <View style={{ gap: 12 }}>
          <PlanApprovedLine view={RAN} onOpenRun={noop} onDismiss={noop} />
          <GroupPlanRemovedLegs
            rows={groupPlanRemovedRows(HOLD_RAN_APPROVED, HOLD_PROJECT_NAMES)}
          />
        </View>
      )
    default:
      return <Gate view={HOLD_ON_HOLD} />
  }
}

/**
 * The group plan gate with one story rejected and the group on hold, on a
 * phone — the web showcase's `group-plan-hold` states:
 * `?state=waiting|reject-confirm|on-hold|approved|remove-confirm|run-approved-confirm|replanning|refused|removed|ran-approved`.
 */
export const GROUP_PLAN_HOLD_VIEWS: NativeView[] = [
  {
    id: 'group-plan-hold',
    title: 'Group plan gate — one story rejected, the group on hold',
    render: (address) => (
      <Phone>
        <Hold state={address.get('state') ?? 'on-hold'} />
      </Phone>
    ),
  },
]
