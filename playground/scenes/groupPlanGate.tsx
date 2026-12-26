import type { ReactNode } from 'react'
import {
  groupPlanApprovedOf,
  groupPlanDecisions,
  groupPlanLegRows,
  groupPlanPhase,
  parkNoteCopy,
  parkNoteRequired,
  type GroupPlanView,
  type PlanGateOpenField,
} from 'thefactory-ui/headless'
import GroupPlanGatePanel from '../../src/web/compound/process/GroupPlanGatePanel'
import ParkNoteComposer from '../../src/web/compound/process/ParkNoteComposer'
import PlanApprovedLine from '../../src/web/compound/process/PlanApprovedLine'
import type { Scene } from '../showcase/types'
import { Gate as PlanGateFrame } from './planGate'
import {
  GROUP_APPLY_FAILED,
  GROUP_APPROVED,
  GROUP_PART_APPROVED,
  GROUP_PLANNING,
  GROUP_PROJECT_NAMES,
  GROUP_READY,
  GROUP_REJECTED,
  GROUP_RELEASED,
  GROUP_REVISING,
  GROUP_STOPPED,
} from './groupPlanGateFixtures'
import { GroupPlanEndedDismissDemo } from './groupPlanEndedDismissDemo'
import {
  ZNR_861_NOTHING,
  ZNR_861_ONE_LEG,
  ZNR_861_PROJECT_NAMES,
  ZNR_861_TWO_LEGS,
} from './groupPlanGateChangesFixtures'

const noop = () => {}
const RELEASED = groupPlanApprovedOf(GROUP_RELEASED)!

function Gate({
  view,
  deciding,
  width,
  after,
  onGroupStory,
  names = GROUP_PROJECT_NAMES,
  initialOpen,
  onDismiss,
}: {
  view: GroupPlanView
  deciding?: string
  width?: number
  after?: ReactNode
  onGroupStory?: boolean
  names?: Record<string, string>
  initialOpen?: PlanGateOpenField
  onDismiss?: boolean
}) {
  const phase = groupPlanPhase(view)
  return (
    <PlanGateFrame width={width}>
      <GroupPlanGatePanel
        phase={phase}
        rows={groupPlanLegRows(view, names)}
        decisions={after ? [] : groupPlanDecisions(phase, deciding)}
        onDecide={noop}
        onAnswer={noop}
        onAction={noop}
        onOpenRun={noop}
        {...(onGroupStory ? { onOpenGroupRun: noop } : {})}
        {...(initialOpen ? { initialOpen } : {})}
        {...(onDismiss ? { onDismiss: noop } : {})}
      />
      {after}
    </PlanGateFrame>
  )
}

export const GROUP_PLAN_GATE_SCENES: Scene[] = [
  {
    id: 'group-plan-gate',
    title: 'Group plan gate: every story planned first',
    component: 'GroupPlanGatePanel · PlanGatePanel · PlanGateDecisions',
    group: 'Process',
    description:
      'Start on a group story plans every story of the group that is not ready, in every project, before anything is built; one gate answers for them all, or for the ones still waiting once some are approved. Each story shows with its project and the same panel a single story’s gate shows, each feature the plan adds or changes read field by field (the changes states). Approve & start applies every plan and then starts the group’s implementation; Request changes sends the note to every planner and the gate comes back; Reject is each story’s own and puts the group on hold (see group-plan-hold). Stories already ready are skipped, and when every story is ready the group starts its implementation at once; Plan first overrides. If a story’s plan cannot be applied nothing starts: that story’s run asks Try again or Start without the plan. The same gate shows on the group run and on the group story.',
    states: [
      {
        id: 'planning',
        title: 'Planning',
        description:
          'One story already waits at the gate; the other is still planned. No answers yet.',
        render: () => <Gate view={GROUP_PLANNING} />,
      },
      {
        id: 'ready',
        title: 'Ready: two projects',
        description:
          'Both stories, each in its own project, with their changes and questions — one set of answers for the group.',
        render: () => <Gate view={GROUP_READY} />,
      },
      {
        id: 'part-approved',
        title: 'One story approved, the other waiting',
        description:
          'One story’s plan is approved already and says so. The group still offers Approve & start and Request changes: they go only to the story still waiting.',
        render: () => <Gate view={GROUP_PART_APPROVED} />,
      },
      {
        id: 'approving',
        title: 'Approve on its way',
        description: 'Approve shows at once; every answer is held while it goes.',
        render: () => <Gate view={GROUP_READY} deciding="approve" />,
      },
      {
        id: 'request-changes',
        title: 'Request changes: the note',
        description:
          'The note goes to every story’s planner; the gate comes back after their next pass.',
        render: () => (
          <Gate
            view={GROUP_READY}
            after={
              <ParkNoteComposer
                copy={parkNoteCopy('request-changes')}
                required={parkNoteRequired('request-changes')}
                onSend={noop}
                onCancel={noop}
              />
            }
          />
        ),
      },
      {
        id: 'revising',
        title: 'Revising after the note',
        description: 'Every planner works the note in; it shows above each plan.',
        render: () => <Gate view={GROUP_REVISING} />,
      },
      {
        id: 'approved',
        title: 'Approved',
        description: 'Every plan is applied; the group’s implementation starts.',
        render: () => <Gate view={GROUP_APPROVED} />,
      },
      {
        id: 'on-group-story',
        title: 'On the group story: links',
        description:
          'On the group story page each story’s row opens THAT story’s planning run, in its project, where its own gate waits; Open the group run, beside the title, opens the group run. On the group run itself the title has no group-run link.',
        render: () => <Gate view={GROUP_READY} onGroupStory />,
      },
      {
        id: 'group-approved',
        title: 'Approved: on the group story',
        description:
          'Once approved and released, the gate gives way to one compact line while the group’s implementation runs: who approved it and when, Open the run (the group run) and Dismiss. Read from the group run keeping its planning runs and their gate decision — no timer — and gone once the group run ends or the person dismisses it. A dismissal is kept on the group run, so it stays gone after a reload, on every device, on both the group story and the group run.',
        render: () => (
          <div className="flex max-w-[640px] flex-col gap-3">
            <PlanApprovedLine view={RELEASED} onOpenRun={noop} onDismiss={noop} />
          </div>
        ),
      },
      {
        id: 'group-approved-run-view',
        title: 'Approved: on the group run',
        description:
          'The same line on the group run, without Open the run: the page already is that run, and each story’s run opens from its row below.',
        render: () => (
          <div className="flex max-w-[640px] flex-col gap-3">
            <PlanApprovedLine view={RELEASED} onDismiss={noop} />
          </div>
        ),
      },
      {
        id: 'apply-failed',
        title: 'A plan could not be applied',
        description:
          'Nothing has started. The story whose plan failed says why and opens its run, which asks Try again or Start without the plan.',
        render: () => <Gate view={GROUP_APPLY_FAILED} />,
      },
      {
        id: 'rejected',
        title: 'Rejected: closed with the x',
        description:
          'Once the group’s plan was rejected its group run ended, and nothing of the plan went ahead. The plan stays on the group story — each story still opens its planning run, to check what was planned — with an x beside Open the group run that closes it for good. The x shows only once the group run ended without its plan (rejected, or the run stopped or cancelled while the plan was decided); a plan still being decided has none. A new run of the same group story shows its own plan.',
        render: () => <Gate view={GROUP_REJECTED} onGroupStory onDismiss />,
      },
      {
        id: 'stopped',
        title: 'Run stopped while the plan was decided',
        description:
          'The group run was stopped or cancelled while every story waited at its gate: Planning stopped, no answers, and the same x.',
        render: () => <Gate view={GROUP_STOPPED} onGroupStory onDismiss />,
      },
      {
        id: 'rejected-dismiss',
        title: 'Rejected: the x, kept',
        description:
          'Press the x: the plan goes at once, on every screen showing it, and the group story’s plan box with it. It is kept on the group run, so it stays closed after a reload and on every device, on the group story and the group run alike.',
        render: () => (
          <div className="max-w-[640px]">
            <GroupPlanEndedDismissDemo
              view={GROUP_REJECTED}
              names={GROUP_PROJECT_NAMES}
              fails={false}
            />
          </div>
        ),
      },
      {
        id: 'rejected-dismiss-refused',
        title: 'Rejected: the x, refused',
        description:
          'When the host cannot keep the dismissal the plan comes back, as it was, and the x can be pressed again.',
        render: () => (
          <div className="max-w-[640px]">
            <GroupPlanEndedDismissDemo view={GROUP_REJECTED} names={GROUP_PROJECT_NAMES} fails />
          </div>
        ),
      },
      {
        id: 'changes',
        title: 'What the plan drafts: ZNR-861',
        description:
          'Under each feature the plan adds or changes, one line per drafted field: its label, what changed in a few words and the start of what it says now. Acceptance only reformatted into bullets says Formatting only; the plan says how many words it gained; context files and the proof plan count what was added and removed (+2 −1, +1 · Notes). It replaces the names of the changed fields; the questions and Approve, Request changes and Reject stay below.',
        render: () => <Gate view={ZNR_861_ONE_LEG} names={ZNR_861_PROJECT_NAMES} />,
      },
      {
        id: 'changes-open',
        title: 'What the plan drafts: the plan opened',
        description:
          'A tap on a field opens it in place: Was, struck through, and Now. Long text shows its first three lines until Show more. Context files open to + added, − removed and the files kept; the proof plan to its kinds as pills and its notes — never JSON.',
        render: () => (
          <Gate
            view={ZNR_861_ONE_LEG}
            names={ZNR_861_PROJECT_NAMES}
            initialOpen={{ featureId: 'f-tier-lineups', field: 'plan' }}
          />
        ),
      },
      {
        id: 'changes-two-legs',
        title: 'What the plan drafts: a changed and a new feature',
        description:
          'Two projects: compass-be’s feature changed, compass-admin’s new. A new feature has no Was and no + or − marks: every line is simply what it is. Each story’s questions stay under its features.',
        render: () => <Gate view={ZNR_861_TWO_LEGS} names={ZNR_861_PROJECT_NAMES} />,
      },
      {
        id: 'changes-nothing',
        title: 'What the plan drafts: nothing',
        description:
          'A story whose plan adds, changes or drops no feature and leaves its spec alone says The plan changes nothing.',
        render: () => <Gate view={ZNR_861_NOTHING} names={ZNR_861_PROJECT_NAMES} />,
      },
      {
        id: 'phone',
        title: 'Phone width',
        description: 'The group gate at a phone’s width.',
        render: () => <Gate view={GROUP_READY} width={375} />,
      },
    ],
  },
]
