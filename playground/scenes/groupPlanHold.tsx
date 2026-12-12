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
import GroupPlanGatePanel from '../../src/web/compound/process/GroupPlanGatePanel'
import GroupPlanRemovedLegs from '../../src/web/compound/process/GroupPlanRemovedLegs'
import PlanApprovedLine from '../../src/web/compound/process/PlanApprovedLine'
import type { Scene } from '../showcase/types'
import {
  HOLD_ALL_APPROVED,
  HOLD_ON_HOLD,
  HOLD_PROJECT_NAMES,
  HOLD_RAN_APPROVED,
  HOLD_REFUSED,
  HOLD_REMOVED,
  HOLD_WAITING,
} from './groupPlanHoldFixtures'
import { Gate as PlanGateFrame } from './planGate'

const noop = () => {}

function Gate({
  view,
  acting,
  confirm,
  error,
  width,
}: {
  view: GroupPlanView
  acting?: GroupPlanActing
  confirm?: { action: GroupPlanAction; legId?: string }
  error?: string
  width?: number
}) {
  const phase = groupPlanPhase(view)
  const runApproved = groupPlanRunApproved(view, acting)
  return (
    <PlanGateFrame width={width}>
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
    </PlanGateFrame>
  )
}

const RAN = groupPlanApprovedOf(HOLD_RAN_APPROVED)!

export const GROUP_PLAN_HOLD_SCENES: Scene[] = [
  {
    id: 'group-plan-hold',
    title: 'Group plan gate: one story rejected, the group on hold',
    component: 'GroupPlanGatePanel · GroupPlanActions · GroupPlanRemovedLegs',
    group: 'Process',
    description:
      'Rejecting one story’s plan no longer rejects the whole group: each story at its gate has its own Reject, asked first. A rejected story reads Rejected and the group goes on hold; approved stories read Approved. On hold, the rejected story offers Replan (a new plan for that story) and Remove (asked first, naming every story that needs it and leaves with it). The gate offers Run approved legs while some approved story can start: asked first, naming the stories that start and the ones that leave. Stories that left are listed under Removed with why; one removed with another names it. Every action shows at once, is held while it goes, and comes back with why when refused.',
    states: [
      {
        id: 'waiting',
        title: 'Every story waiting',
        description:
          'Four stories wait at their gates, each with its own Reject; Approve & start and Request changes answer for every story still at its gate. There is no group-wide Reject.',
        render: () => <Gate view={HOLD_WAITING} />,
      },
      {
        id: 'reject-confirm',
        title: 'Reject one story: asked first',
        description: 'Reject on one story asks first, naming it; the others keep their gates.',
        render: () => <Gate view={HOLD_WAITING} confirm={{ action: 'reject', legId: 'api' }} />,
      },
      {
        id: 'on-hold',
        title: 'Rejected: the group on hold',
        description:
          'The backend story reads Rejected, with Replan and Remove; the web and guide stories read Approved; the phone story still waits at its gate with its Reject, and the group answers still go to it. Run approved legs shows because the guide can start.',
        render: () => <Gate view={HOLD_ON_HOLD} />,
      },
      {
        id: 'approved',
        title: 'On hold, every other story approved',
        description:
          'No story is left at its gate, so the group answers are gone: Replan or Remove the rejected story, or Run approved legs.',
        render: () => <Gate view={HOLD_ALL_APPROVED} />,
      },
      {
        id: 'remove-confirm',
        title: 'Remove: asked first, naming who leaves with it',
        description:
          'Removing the backend story also removes the web and phone stories, which need it; the question names them before anything goes.',
        render: () => <Gate view={HOLD_ON_HOLD} confirm={{ action: 'remove', legId: 'api' }} />,
      },
      {
        id: 'run-approved-confirm',
        title: 'Run approved legs: asked first',
        description:
          'Names the stories that start (the guide) and the ones that leave the group (the backend story, not approved; the phone story, not approved; the web story, which needs the backend story).',
        render: () => <Gate view={HOLD_ON_HOLD} confirm={{ action: 'run-approved' }} />,
      },
      {
        id: 'replanning',
        title: 'Replan on its way',
        description:
          'Replan shows at once: the story waits on its new plan, the hold lifts, and every other action is held until the host answers.',
        render: () => (
          <Gate
            view={withGroupPlanLegReplanned(HOLD_ON_HOLD, 'api')}
            acting={{ action: 'replan', legId: 'api' }}
          />
        ),
      },
      {
        id: 'refused',
        title: 'An action refused',
        description:
          'A refused action puts the plan back as it was and says why, in the host’s words.',
        render: () => <Gate view={HOLD_ON_HOLD} error={HOLD_REFUSED} />,
      },
      {
        id: 'removed',
        title: 'Removed stories, with why',
        description:
          'The backend story was removed, and the web and phone stories with it: each reads Removed with “Keep the theme per account”, which it needs. The guide’s plan was rejected too, so the group stays on hold.',
        render: () => <Gate view={HOLD_REMOVED} />,
      },
      {
        id: 'ran-approved',
        title: 'Approved legs running',
        description:
          'After Run approved legs the gate gives way to the approved line; the stories that left stay listed below it: not approved, or removed with the story they need.',
        render: () => (
          <div className="flex max-w-[640px] flex-col gap-3">
            <PlanApprovedLine view={RAN} onOpenRun={noop} onDismiss={noop} />
            <GroupPlanRemovedLegs
              rows={groupPlanRemovedRows(HOLD_RAN_APPROVED, HOLD_PROJECT_NAMES)}
            />
          </div>
        ),
      },
      {
        id: 'phone',
        title: 'Phone width',
        description: 'On hold at a phone’s width.',
        render: () => <Gate view={HOLD_ON_HOLD} width={375} />,
      },
    ],
  },
]
