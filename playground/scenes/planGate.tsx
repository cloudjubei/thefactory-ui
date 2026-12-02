import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { PROCESS_PLAN_GATE_CHOICES } from 'thefactory-tools/constants'
import {
  ApiProvider,
  AppSettingsProvider,
  AuthProvider,
  FilesProvider,
  ProjectsProvider,
  type SyncKVStorage,
  parkNoteCopy,
  parkNoteRequired,
  processParkAnswersView,
  storyPlanApprovedOf,
  storyPlanDecisions,
  storyPlanGateView,
} from 'thefactory-ui/headless'
import LaunchPlanFirstToggle from '../../src/web/compound/chat/LaunchPlanFirstToggle'
import ParkAnswers from '../../src/web/compound/process/ParkAnswers'
import ParkNoteComposer from '../../src/web/compound/process/ParkNoteComposer'
import PlanApprovedLine from '../../src/web/compound/process/PlanApprovedLine'
import { PlanApprovedDismissDemo } from './planApprovedDismissDemo'
import PlanGateDecisions from '../../src/web/compound/process/PlanGateDecisions'
import PlanGatePanel from '../../src/web/compound/process/PlanGatePanel'
import type { Scene } from '../showcase/types'
import { PLAN_APPROVED_RUNS, PLAN_DRAFTING, PLAN_READY, PLAN_REVISING } from './planGateFixtures'

const noop = () => {}
const MEMORY: SyncKVStorage = { get: () => null, set: noop }
const NO_TOKEN = { read: () => null, write: noop }
const READY = storyPlanGateView(PLAN_READY)
const DRAFTING = storyPlanGateView(PLAN_DRAFTING)
const REVISING = storyPlanGateView(PLAN_REVISING)
const ANSWERS = processParkAnswersView(PROCESS_PLAN_GATE_CHOICES)
const APPROVED_ON_STORY = storyPlanApprovedOf(PLAN_APPROVED_RUNS, PLAN_READY.view.storyId)!

export function Gate({ children, width }: { children: ReactNode; width?: number }) {
  return (
    <AuthProvider storage={NO_TOKEN}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="web">
        <AppSettingsProvider storage={MEMORY}>
          <ProjectsProvider>
            <FilesProvider>
              <MemoryRouter>
                <GateFrame width={width}>{children}</GateFrame>
              </MemoryRouter>
            </FilesProvider>
          </ProjectsProvider>
        </AppSettingsProvider>
      </ApiProvider>
    </AuthProvider>
  )
}

function GateFrame({ children, width }: { children: ReactNode; width?: number }) {
  return (
    <div
      className="flex flex-col gap-3 rounded-lg p-3"
      style={{
        maxWidth: width ?? 640,
        background: 'var(--status-review-soft-bg)',
        border: '1px solid var(--status-review-soft-border)',
      }}
    >
      {children}
    </div>
  )
}

const answers = <ParkAnswers view={ANSWERS} onSelect={noop} onSend={noop} />

export const PLAN_GATE_SCENES: Scene[] = [
  {
    id: 'plan-gate',
    title: 'Plan gate: planning as its own stage',
    component: 'PlanGatePanel · ParkAnswers · ParkNoteComposer · LaunchPlanFirstToggle',
    group: 'Process',
    description:
      'Start on a story that is not ready runs planning first: a planner only DRAFTS, and nothing changes on the story until the person approves the plan at its gate. The gate shows the story as it would be after the plan — spec changes before and after, each feature marked New, Changed (with what changed), Dropped or Unchanged — and the planner’s questions, each with ready answers: the recommended one is picked until the person picks another, so nobody is asked to write. The features switch on the panel between a list of changes and before / after side by side. Approve & start applies the plan and starts the implementation; Request changes sends a note to the planner and the gate comes back; Reject discards the plan. A story already ready starts at its features, with Plan first off.',
    states: [
      {
        id: 'planning',
        title: 'Planning running',
        description:
          'The planner is drafting: what it has drafted so far, and what the story still lacks.',
        render: () => (
          <Gate>
            <PlanGatePanel view={DRAFTING} phase="planning" />
          </Gate>
        ),
      },
      {
        id: 'ready',
        title: 'Plan ready: list of changes',
        description:
          'New, changed (with what changed), dropped and unchanged features, the spec changes, and two questions with ready answers — the second already answered.',
        render: () => (
          <Gate>
            <PlanGatePanel view={READY} phase="ready" onAnswer={noop} />
            {answers}
          </Gate>
        ),
      },
      {
        id: 'ready-side-by-side',
        title: 'Plan ready: before / after',
        description: 'The same plan with the features laid out before and after, side by side.',
        render: () => (
          <Gate>
            <PlanGatePanel
              view={READY}
              phase="ready"
              onAnswer={noop}
              initialLayout="side-by-side"
            />
            {answers}
          </Gate>
        ),
      },
      {
        id: 'story-page',
        title: 'On the story: decide here too',
        description:
          'The same panel on the story page, with the gate’s three answers. They answer the run’s own gate; the line above Approve says how many open questions will take their recommended answer.',
        render: () => (
          <Gate>
            <PlanGatePanel view={READY} phase="ready" onAnswer={noop} />
            <PlanGateDecisions decisions={storyPlanDecisions('ready', undefined)} onDecide={noop} />
          </Gate>
        ),
      },
      {
        id: 'story-page-approving',
        title: 'On the story: Approve on its way',
        description:
          'Approve shows at once; every answer is held while it goes, so a second press sends nothing.',
        render: () => (
          <Gate>
            <PlanGatePanel view={READY} phase="ready" />
            <PlanGateDecisions decisions={storyPlanDecisions('ready', 'approve')} onDecide={noop} />
          </Gate>
        ),
      },
      {
        id: 'answer-saving',
        title: 'An answer on its way',
        description: 'The picked answer shows at once; its chip waits while it saves.',
        render: () => (
          <Gate>
            <PlanGatePanel
              view={READY}
              phase="ready"
              onAnswer={noop}
              answering={{ 'q-system': 'Start dark' }}
            />
          </Gate>
        ),
      },
      {
        id: 'request-changes',
        title: 'Request changes: the note',
        description:
          'Request changes opens the note the planner gets; the gate comes back after its next pass.',
        render: () => (
          <Gate>
            <PlanGatePanel view={READY} phase="ready" onAnswer={noop} />
            <ParkNoteComposer
              copy={parkNoteCopy('request-changes')}
              required={parkNoteRequired('request-changes')}
              onSend={noop}
              onCancel={noop}
            />
          </Gate>
        ),
      },
      {
        id: 'revising',
        title: 'Revising after the note',
        description: 'The planner works the note in; the note shows above the plan as it was.',
        render: () => (
          <Gate>
            <PlanGatePanel view={REVISING} phase="revising" />
          </Gate>
        ),
      },
      {
        id: 'approved',
        title: 'Approved: implementation starting',
        description: 'The plan is applied to the story in one write and its implementation starts.',
        render: () => (
          <Gate>
            <PlanGatePanel view={undefined} phase="approved" />
          </Gate>
        ),
      },
      {
        id: 'story-page-approved',
        title: 'On the story: approved, implementation running',
        description:
          'Once approved, the gate gives way to one compact line that stays while the implementation runs: who approved it and when, Open the run (the implementation run) and Dismiss. It is read from the implementation run naming its planning run and that run’s gate decision — no timer — and goes away when the implementation ends or the person dismisses it; Dismiss hides it at once on every screen and is kept on the implementation run, so it stays dismissed after a reload and on every device.',
        render: () => (
          <div className="flex max-w-[640px] flex-col gap-3">
            <PlanApprovedLine view={APPROVED_ON_STORY} onOpenRun={noop} onDismiss={noop} />
          </div>
        ),
      },
      {
        id: 'story-page-approved-dismiss',
        title: 'On the story: Dismiss',
        description:
          'Press Dismiss: the line goes at once, before the host answers, and the dismissal is kept on the implementation run, so a reload or another device never shows it again. A second press sends nothing more. The same holds on the group story and the group run, kept on the group run.',
        render: () => (
          <div className="flex max-w-[640px] flex-col gap-3">
            <PlanApprovedDismissDemo view={APPROVED_ON_STORY} fails={false} onOpenRun={noop} />
          </div>
        ),
      },
      {
        id: 'story-page-approved-dismiss-refused',
        title: 'On the story: Dismiss refused',
        description:
          'When the host cannot keep the dismissal, the line goes at once and comes back once the refusal arrives, so it never looks dismissed when it is not; pressing Dismiss again tries again.',
        render: () => (
          <div className="flex max-w-[640px] flex-col gap-3">
            <PlanApprovedDismissDemo view={APPROVED_ON_STORY} fails onOpenRun={noop} />
          </div>
        ),
      },
      {
        id: 'story-page-approved-phone',
        title: 'On the story: approved, phone width',
        description:
          'The approved line wraps at a phone’s width; Open the run and Dismiss stay on it.',
        render: () => (
          <div className="flex max-w-[375px] flex-col gap-3">
            <PlanApprovedLine view={APPROVED_ON_STORY} onOpenRun={noop} onDismiss={noop} />
          </div>
        ),
      },
      {
        id: 'rejected',
        title: 'Rejected',
        description: 'The plan is discarded: the story stays as it was and nothing starts.',
        render: () => (
          <Gate>
            <PlanGatePanel view={undefined} phase="rejected" />
          </Gate>
        ),
      },
      {
        id: 'ready-story-skips',
        title: 'Ready story: starts at its features',
        description:
          'A story that already passes the readiness check starts straight into its implementation: Plan first starts off, and turning it on plans it first anyway.',
        render: () => (
          <div className="flex max-w-[420px] flex-col gap-4">
            <LaunchPlanFirstToggle value={false} defaultOn={false} onChange={noop} />
            <LaunchPlanFirstToggle value onChange={noop} />
          </div>
        ),
      },
      {
        id: 'phone',
        title: 'Phone width',
        description: 'The plan gate at a phone’s width: the before / after columns stack.',
        render: () => (
          <Gate width={375}>
            <PlanGatePanel view={READY} phase="ready" onAnswer={noop} />
            {answers}
          </Gate>
        ),
      },
    ],
  },
]
