import type { ComponentProps } from 'react'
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
import GroupPlanGatePanel from '../../src/web/compound/process/GroupPlanGatePanel'
import GroupPlanKeptOutLegs from '../../src/web/compound/process/GroupPlanKeptOutLegs'
import GroupPlanRemovedLegs from '../../src/web/compound/process/GroupPlanRemovedLegs'
import PlanApprovedLine from '../../src/web/compound/process/PlanApprovedLine'
import type { Scene } from '../showcase/types'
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
  const order = view.keptOutLegs ? keptOutOrder(view) : undefined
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
        keptOut={groupPlanKeptOutRows(view, HOLD_PROJECT_NAMES, acting)}
        onOpenFollowedRun={noop}
        {...(order ? { order } : {})}
        removed={groupPlanRemovedRows(view, HOLD_PROJECT_NAMES, acting)}
        {...(confirm ? { initialConfirm: confirm } : {})}
        {...(error ? { error } : {})}
      />
    </PlanGateFrame>
  )
}

const RAN = groupPlanApprovedOf(HOLD_RAN_APPROVED)!
const KEPT_RELEASED = groupPlanApprovedOf(KEPT_OUT_RELEASED)!

/** What each choice of the hold scene's playground draws. */
const HOLD_PLAY: Readonly<Record<string, ComponentProps<typeof Gate>>> = {
  'on-hold': { view: HOLD_ON_HOLD },
  waiting: { view: HOLD_WAITING },
  reject: { view: HOLD_WAITING, confirm: { action: 'reject', legId: 'api' } },
  remove: { view: HOLD_ON_HOLD, confirm: { action: 'remove', legId: 'api' } },
  'run-approved': { view: HOLD_ON_HOLD, confirm: { action: 'run-approved' } },
  ends: { view: HOLD_ENDS_REJECTED, confirm: { action: 'remove', legId: 'web' } },
  removed: { view: HOLD_REMOVED },
  'bring-back': { view: HOLD_BRING_BACK },
}

export const GROUP_PLAN_HOLD_SCENES: Scene[] = [
  {
    id: 'group-plan-hold',
    title: 'Group plan gate: one story rejected, the group on hold',
    component: 'GroupPlanGatePanel · GroupPlanActions · GroupPlanRemovedLegs',
    group: 'Process',
    description:
      'While the plan is decided every story has Remove, asked first: what happens to its plan, who leaves with it, and what is left — the stories that then start, the plans the group still waits on, or that the group ends: with no story left, or with only rejected ones. A removed story has Bring back, which returns it and the ones that left with it at once. Each story at its gate also has its own Reject, asked first. A rejected story reads Rejected and the group goes on hold; approved stories read Approved. On hold, the rejected story offers Replan (a new plan for that story) and Remove (asked first, naming every story that needs it and leaves with it). The gate offers Run approved legs while some approved story can start: asked first, naming the stories that start and the ones that leave. Stories that left are listed under Removed with why; one removed with another names it. Every action shows at once, is held while it goes, and comes back with why when refused.',
    states: [
      {
        id: 'waiting',
        title: 'Every story waiting',
        description:
          'Four stories wait at their gates, each with its own Reject and Remove; Approve & start and Request changes answer for every story still at its gate. There is no group-wide Reject.',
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
          'The backend story reads Rejected, with Replan and Remove; the web and guide stories read Approved, with Remove; the phone story still waits at its gate with Reject and Remove, and the group answers still go to it. Run approved legs shows because the guide can start.',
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
          'The backend story was removed, and the web and phone stories with it: each reads Removed with “Keep the theme per account”, which it needs. The guide’s plan was rejected too, so the group stays on hold; the approved sign-in story can still start.',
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
        id: 'remove-at-gate',
        title: 'Remove without rejecting',
        description:
          'One story approved, one still at its gate, none rejected: the waiting one has Reject and Remove, the approved one Remove.',
        render: () => <Gate view={HOLD_ONE_LEFT} />,
      },
      {
        id: 'remove-at-gate-confirm',
        title: 'Remove at the gate: asked first',
        description:
          'Says its planning stops and its plan is not applied, and names the approved story that then starts.',
        render: () => <Gate view={HOLD_ONE_LEFT} confirm={{ action: 'remove', legId: 'guide' }} />,
      },
      {
        id: 'remove-last-confirm',
        title: 'Remove the last story: the group ends',
        description: 'With no story left the question says the group ends.',
        render: () => <Gate view={HOLD_LAST} confirm={{ action: 'remove', legId: 'guide' }} />,
      },
      {
        id: 'remove-ends-confirm',
        title: 'Remove, with only a rejected story left: the group ends',
        description:
          'The guide’s plan is rejected and the web story still waits. Without the web story only a rejected one is left, so the question says the group ends.',
        render: () => (
          <Gate view={HOLD_ENDS_REJECTED} confirm={{ action: 'remove', legId: 'web' }} />
        ),
      },
      {
        id: 'reject-ends-confirm',
        title: 'Reject the last plan: the group ends',
        description:
          'Rejecting the web story’s plan too leaves every plan rejected: the question says the group ends, not that it goes on hold.',
        render: () => (
          <Gate view={HOLD_ENDS_REJECTED} confirm={{ action: 'reject', legId: 'web' }} />
        ),
      },
      {
        id: 'reject-kept-confirm',
        title: 'Reject the last plan: a story that keeps the group',
        description:
          'The host marks the rejected guide as keeping the group on hold until it is planned again, so rejecting the web story’s plan does not end it.',
        render: () => (
          <Gate view={HOLD_KEPT_BY_REJECTED} confirm={{ action: 'reject', legId: 'web' }} />
        ),
      },
      {
        id: 'removed-bring-back',
        title: 'Removed, with Bring back',
        description:
          'The removed backend story has Bring back; the web and phone stories left with it and come back with it, so they have none.',
        render: () => <Gate view={HOLD_BRING_BACK} />,
      },
      {
        id: 'bringing-back',
        title: 'Bring back on its way',
        description:
          'All three stories are there again at once: the ones whose planning had stopped wait on a new plan, the approved one stays approved. Every action is held until the host answers.',
        render: () => (
          <Gate view={HOLD_BRINGING_BACK} acting={{ action: 'restore', legId: 'api' }} />
        ),
      },
      {
        id: 'phone',
        title: 'Phone width',
        description: 'On hold at a phone’s width.',
        render: () => <Gate view={HOLD_ON_HOLD} width={375} />,
      },
    ],
    controls: [
      {
        id: 'shows',
        label: 'Shows',
        kind: 'choice',
        options: [
          { id: 'on-hold', label: 'On hold' },
          { id: 'waiting', label: 'Every story waiting' },
          { id: 'reject', label: 'Reject asked' },
          { id: 'remove', label: 'Remove asked' },
          { id: 'run-approved', label: 'Run approved asked' },
          { id: 'ends', label: 'Remove ends the group' },
          { id: 'removed', label: 'Removed' },
          { id: 'bring-back', label: 'Bring back' },
        ],
        default: 'on-hold',
      },
    ],
    play: ({ shows }) => <Gate key={String(shows)} {...HOLD_PLAY[String(shows)]!} />,
  },
  {
    id: 'group-plan-kept-out',
    title: 'Group plan gate: stories not planned again',
    component: 'GroupPlanGatePanel · GroupPlanKeptOutLegs',
    group: 'Process',
    description:
      'A story that already has a plan, or a run open, is not planned again by its group: it has a row in a section of its own under the stories being planned, with why and — for an open run — Open its run. Remove is asked first in the row: what happens to its run or plan, who leaves with it, and the plans the group still waits on. Once approved the section stays under the approved line, without buttons.',
    states: [
      {
        id: 'held',
        title: 'Two stories not planned again',
        description:
          'The backend plan waits for an answer; the web story follows its open run and the guide is already planned.',
        render: () => <Gate view={KEPT_OUT} width={1068} />,
      },
      {
        id: 'remove-confirm',
        title: 'Remove one: asked first',
        description:
          'Its run stays open; the guide, which needs it, leaves too; the group still waits on the backend plan.',
        render: () => (
          <Gate view={KEPT_OUT} width={1068} confirm={{ action: 'remove', legId: 'web' }} />
        ),
      },
      {
        id: 'removed',
        title: 'Removed, with Bring back',
        description:
          'The guide was removed on its own: it is listed under Removed with Bring back.',
        render: () => <Gate view={KEPT_OUT_REMOVED} width={1068} />,
      },
      {
        id: 'run-over',
        title: 'The run it follows is over',
        description:
          'Its run ended with the story not merged, so the group can plan it: Replan beside Remove.',
        render: () => <Gate view={KEPT_OUT_RUN_OVER} width={1068} />,
      },
      {
        id: 'run-over-remove-confirm',
        title: 'Remove once its run is over: asked first',
        description: 'The question says its run is over and its story stays as it is.',
        render: () => (
          <Gate
            view={KEPT_OUT_RUN_OVER}
            width={1068}
            confirm={{ action: 'remove', legId: 'web' }}
          />
        ),
      },
      {
        id: 'released',
        title: 'Approved: the section stays',
        description: 'Under the approved line the stories stay listed, without buttons.',
        render: () => (
          <div className="flex max-w-[1068px] flex-col gap-3">
            <PlanApprovedLine view={KEPT_RELEASED} onOpenRun={noop} onDismiss={noop} />
            <GroupPlanKeptOutLegs
              rows={groupPlanKeptOutRows(KEPT_OUT_RELEASED, HOLD_PROJECT_NAMES)}
              onOpenRun={noop}
            />
          </div>
        ),
      },
      {
        id: 'phone',
        title: 'Phone width',
        description: 'The same rows at a phone’s width.',
        render: () => <Gate view={KEPT_OUT} width={375} />,
      },
    ],
    controls: [
      {
        id: 'shows',
        label: 'Shows',
        kind: 'choice',
        options: [
          { id: 'held', label: 'Not planned again' },
          { id: 'remove', label: 'Remove asked' },
          { id: 'removed', label: 'Removed' },
          { id: 'run-over', label: 'Run over' },
        ],
        default: 'held',
      },
    ],
    play: ({ shows }) =>
      shows === 'removed' ? (
        <Gate view={KEPT_OUT_REMOVED} />
      ) : shows === 'run-over' ? (
        <Gate view={KEPT_OUT_RUN_OVER} />
      ) : (
        <Gate
          key={shows}
          view={KEPT_OUT}
          {...(shows === 'remove' ? { confirm: { action: 'remove', legId: 'web' } } : {})}
        />
      ),
  },
]
