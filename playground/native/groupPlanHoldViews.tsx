import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import {
  groupPlanAnyAtGate,
  groupPlanApprovedOf,
  groupPlanDecisions,
  groupPlanKeptOutRows,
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
import GroupPlanKeptOutLegs from '../../src/native/compound/process/GroupPlanKeptOutLegs'
import GroupPlanRemovedLegs from '../../src/native/compound/process/GroupPlanRemovedLegs'
import PlanApprovedLine from '../../src/native/compound/process/PlanApprovedLine'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  HOLD_ALL_APPROVED,
  HOLD_BRING_BACK,
  HOLD_BRINGING_BACK,
  HOLD_ENDS_REJECTED,
  HOLD_KEPT_BY_REJECTED,
  HOLD_LAST,
  HOLD_ONE_LEFT,
  HOLD_ON_HOLD,
  HOLD_PROJECT_NAMES,
  HOLD_RAN_APPROVED,
  HOLD_REFUSED,
  HOLD_REMOVED,
  HOLD_WAITING,
  KEPT_OUT,
  KEPT_OUT_RELEASED,
  KEPT_OUT_REMOVED,
  KEPT_OUT_RUN_OVER,
  keptOutOrder,
} from '../scenes/groupPlanHoldFixtures'
import type { NativeView } from './views'

const noop = () => {}

function Phone({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{ width: 390, maxWidth: '100%', height: 844, backgroundColor: theme.surface.base }}
    >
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
  const order = view.keptOutLegs ? keptOutOrder(view) : undefined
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
      keptOut={groupPlanKeptOutRows(view, HOLD_PROJECT_NAMES, acting)}
      onOpenFollowedRun={noop}
      {...(order ? { order } : {})}
      removed={groupPlanRemovedRows(view, HOLD_PROJECT_NAMES, acting)}
      {...(confirm ? { initialConfirm: confirm } : {})}
      {...(error ? { error } : {})}
    />
  )
}

const RAN = groupPlanApprovedOf(HOLD_RAN_APPROVED)!
const KEPT_RELEASED = groupPlanApprovedOf(KEPT_OUT_RELEASED)!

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
    case 'remove-at-gate':
      return <Gate view={HOLD_ONE_LEFT} />
    case 'remove-at-gate-confirm':
      return <Gate view={HOLD_ONE_LEFT} confirm={{ action: 'remove', legId: 'guide' }} />
    case 'remove-last-confirm':
      return <Gate view={HOLD_LAST} confirm={{ action: 'remove', legId: 'guide' }} />
    case 'remove-ends-confirm':
      return <Gate view={HOLD_ENDS_REJECTED} confirm={{ action: 'remove', legId: 'web' }} />
    case 'reject-ends-confirm':
      return <Gate view={HOLD_ENDS_REJECTED} confirm={{ action: 'reject', legId: 'web' }} />
    case 'reject-kept-confirm':
      return <Gate view={HOLD_KEPT_BY_REJECTED} confirm={{ action: 'reject', legId: 'web' }} />
    case 'removed-bring-back':
      return <Gate view={HOLD_BRING_BACK} />
    case 'bringing-back':
      return <Gate view={HOLD_BRINGING_BACK} acting={{ action: 'restore', legId: 'api' }} />
    default:
      return <Gate view={HOLD_ON_HOLD} />
  }
}

function KeptOut({ state }: { state: string }) {
  switch (state) {
    case 'remove-confirm':
      return <Gate view={KEPT_OUT} confirm={{ action: 'remove', legId: 'web' }} />
    case 'removed':
      return <Gate view={KEPT_OUT_REMOVED} />
    case 'run-over':
      return <Gate view={KEPT_OUT_RUN_OVER} />
    case 'run-over-remove-confirm':
      return <Gate view={KEPT_OUT_RUN_OVER} confirm={{ action: 'remove', legId: 'web' }} />
    case 'released':
      return (
        <View style={{ gap: 12 }}>
          <PlanApprovedLine view={KEPT_RELEASED} onOpenRun={noop} onDismiss={noop} />
          <GroupPlanKeptOutLegs
            rows={groupPlanKeptOutRows(KEPT_OUT_RELEASED, HOLD_PROJECT_NAMES)}
            onOpenRun={noop}
          />
        </View>
      )
    default:
      return <Gate view={KEPT_OUT} />
  }
}

/**
 * The group plan gate with one story rejected and the group on hold, on a
 * phone — the web showcase's `group-plan-hold` states:
 * `?state=waiting|reject-confirm|on-hold|approved|remove-confirm|run-approved-confirm|replanning|refused|removed|ran-approved|remove-at-gate|remove-at-gate-confirm|remove-last-confirm|remove-ends-confirm|reject-ends-confirm|reject-kept-confirm|removed-bring-back|bringing-back`,
 * and `group-plan-kept-out`: `?state=held|remove-confirm|removed|run-over|run-over-remove-confirm|released`.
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
  {
    id: 'group-plan-kept-out',
    title: 'Group plan gate — stories not planned again',
    render: (address) => (
      <Phone>
        <KeptOut state={address.get('state') ?? 'held'} />
      </Phone>
    ),
  },
]
