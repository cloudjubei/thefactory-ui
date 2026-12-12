import { useEffect, useState, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import {
  FilesProvider,
  runProposalAskView,
  runProposalView,
  toolAskWithFinding,
  useProjects,
} from 'thefactory-ui/headless'
import { workQueueEntryKey } from 'thefactory-tools/utils'
import {
  BoardView,
  GroupStoryRunDialog,
  ModelChip,
  QueueChip,
  StoryReadinessBadge,
  SupervisorButton,
  SupervisorDrawer,
} from 'thefactory-ui/web'
import type { SupervisorDrawerTab } from 'thefactory-ui/headless'
import ApprovalPanel from '../../src/web/compound/chat/ApprovalPanel'
import ToolAskCard from '../../src/web/compound/chat/ToolAskCard'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import type { Scene } from '../showcase/types'
import { fakeDataGroupPreview } from './fakeDataInProductFixtures'
import { OnFixtures } from './onFixtures'
import {
  BOARD_ADDED_ENTRY,
  BOARD_ROW_ENTRIES,
  PLAN_FIRST_CASES,
  READINESS_CASES,
  SUPERVISOR_BUTTON_CASES,
  SUPERVISOR_CHAT_ASK_CASES,
  SUPERVISOR_DRAWER_CASES,
  planFirstCase,
  planFirstGrant,
  planFirstLaunchRoutes,
  planFirstSentLine,
  readinessBoardStories,
  readinessCase,
  readinessFixture,
  supervisorButtonCase,
  supervisorChatAskCase,
  supervisorChatAskGrant,
  supervisorDrawerCase,
  toneQueue,
  useBoardButtonSupervisor,
  useBoardDrawer,
  useBoardSupervisor,
  useBoardWorkQueue,
  boardLaunchChipProps,
  type PlanFirstCase,
  type ReadinessCase,
  type SupervisorButtonCase,
  type SupervisorChatAskCase,
  type SupervisorDrawerCase,
} from './supervisorQueueFixtures'

const noop = () => {}

function Column({ children }: { children: ReactNode }) {
  return <div className="w-[640px] max-w-full">{children}</div>
}

function Button({ which }: { which: SupervisorButtonCase }) {
  const supervisor = useBoardButtonSupervisor(which)
  const queue = useBoardWorkQueue('mixed')
  const [open, setOpen] = useState(which === 'open')
  return (
    <SupervisorButton
      supervisor={supervisor}
      queue={queue}
      open={open}
      onToggle={() => setOpen((now) => !now)}
    />
  )
}

function Docked({ children }: { children: ReactNode }) {
  return (
    <div className="h-[720px] w-[390px] max-w-full overflow-hidden border-l border-(--border-subtle)">
      {children}
    </div>
  )
}

function Drawer({ which }: { which: SupervisorDrawerCase }) {
  const { supervisor, queue, ...rest } = useBoardDrawer(which)
  return (
    <Docked>
      <SupervisorDrawer
        supervisor={supervisor}
        queue={queue}
        {...rest}
        onClose={noop}
        onOpenRun={noop}
        onAnswer={noop}
        onOpenWork={noop}
        renderModelChip={(slot) => <ModelChip {...boardLaunchChipProps(slot)} />}
      />
    </Docked>
  )
}

function ToneChips() {
  const queue = toneQueue()
  return (
    <div className="flex flex-col gap-2">
      {queue.view!.rows.map((row) => (
        <div
          key={row.key}
          className="flex items-center gap-3 text-[12.5px] text-(--text-secondary)"
        >
          <QueueChip queue={queue} entry={row.entry} startable onOpenQueue={noop} />
          <span>{row.stateLabel}</span>
        </div>
      ))}
    </div>
  )
}

/** Story rows with their queue chips beside the header pill and the docked drawer, all on one queue. */
function BoardRows({ added }: { added: boolean }) {
  const queue = useBoardWorkQueue('mixed', added ? { added: [BOARD_ADDED_ENTRY] } : {})
  const supervisor = useBoardSupervisor('on')
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<SupervisorDrawerTab>('asks')
  const [lit, setLit] = useState<string>()
  return (
    <div className="flex h-[640px] w-full max-w-[1040px] border border-(--border-subtle)">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-12 items-center justify-end border-b border-(--border-subtle) px-3">
          <SupervisorButton
            supervisor={supervisor}
            queue={queue}
            open={open}
            onToggle={() => {
              setOpen((now) => !now)
              setTab('asks')
              setLit(undefined)
            }}
          />
        </div>
        <ul className="m-0 list-none p-0">
          {BOARD_ROW_ENTRIES.map((row) => (
            <li
              key={workQueueEntryKey(row.entry)}
              className="flex items-center gap-2 border-b border-(--border-subtle) px-4 py-3 text-[14px] text-(--text-primary)"
            >
              <span>{row.title}</span>
              <QueueChip
                queue={queue}
                entry={row.entry}
                startable={row.startable}
                onOpenQueue={(key) => {
                  setOpen(true)
                  setTab('queue')
                  setLit(key)
                }}
              />
            </li>
          ))}
        </ul>
      </div>
      {open ? (
        <div className="w-[390px] shrink-0 border-l border-(--border-subtle)">
          <SupervisorDrawer
            supervisor={supervisor}
            queue={queue}
            scopeName="TheFactory tools"
            initialTab={tab}
            {...(lit ? { highlightKey: lit } : {})}
            onClose={() => setOpen(false)}
            onOpenRun={noop}
            onAnswer={noop}
          />
        </div>
      ) : null}
    </div>
  )
}

function Readiness({ which }: { which: ReadinessCase }) {
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null)
  useEffect(() => {
    if (which === 'pinned') anchor?.querySelector('button')?.click()
  }, [anchor, which])
  return (
    <Column>
      <div ref={setAnchor} className="flex flex-col items-start gap-2">
        <span className="text-[15px] font-semibold text-(--text-primary)">
          Readiness badge on stories
        </span>
        <StoryReadinessBadge view={readinessFixture(which)} onOpenFeature={noop} onFix={noop} />
        <span className="text-[13px] text-(--text-secondary)">
          The story header below the badge stays where it is.
        </span>
      </div>
    </Column>
  )
}

/** The badge under each card of the stories board, through the board's card footer. */
function ReadinessBoard() {
  return (
    <div className="h-[260px] w-full max-w-[640px]">
      <BoardView
        stories={readinessBoardStories()}
        storyDisplayIndex={() => undefined}
        onEdit={noop}
        onChangeStoryStatus={noop}
        renderCardFooter={(story) => (
          <StoryReadinessBadge
            view={readinessFixture(story.id === 'board-ready' ? 'ready' : 'problems')}
            onOpenFeature={noop}
            onFix={noop}
          />
        )}
      />
    </div>
  )
}

function InProject({ children }: { children: ReactNode }) {
  const { setActiveProjectId } = useProjects()
  useEffect(() => setActiveProjectId(FAKE_PROJECT_ID), [setActiveProjectId])
  return children
}

/** The real story launch card on fixture answers; what Start run sent of planning shows under it. */
function LaunchCard({ which }: { which: PlanFirstCase }) {
  const [sent, setSent] = useState<string>()
  return (
    <OnFixtures key={which} routes={planFirstLaunchRoutes(which)}>
      <FilesProvider>
        <MemoryRouter>
          <InProject>
            <div className="flex w-full max-w-[640px] flex-col gap-2">
              <ApprovalPanel
                grant={planFirstGrant(which, (metadata) => setSent(planFirstSentLine(metadata)))}
                projectId={FAKE_PROJECT_ID}
                onDecideLater={noop}
              />
              {sent !== undefined ? (
                <code className="px-3 text-[11px] text-(--text-muted)">{sent}</code>
              ) : null}
            </div>
          </InProject>
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

/** A supervisor's ask in its chat, as the run's own gate card shows it, led by what was found on the stop. */
function ChatAsk({ which }: { which: SupervisorChatAskCase }) {
  const grant = supervisorChatAskGrant(which)
  const proposal = runProposalView(grant.toolName, grant.args, undefined, grant.detail.detail)
  if (!proposal) return null
  return (
    <Column>
      <ToolAskCard
        view={toolAskWithFinding(runProposalAskView(proposal, grant.args), grant)}
        busy={false}
        onApprove={noop}
        onDeny={noop}
        onLater={noop}
      />
    </Column>
  )
}

/** The group story's Run dialog: one toggle for every part; Start says what it sent. */
function GroupRunDialog() {
  return (
    <GroupStoryRunDialog
      isOpen
      onClose={noop}
      title="Read receipts"
      preview={fakeDataGroupPreview('none-offered')}
      basePicks={{}}
      onPickBase={noop}
      onPickFeatureProcess={noop}
      onStart={async (body) => ({
        groupRunId: 'group-run-1',
        message: planFirstSentLine(body as Record<string, unknown>),
      })}
      onOpenRun={noop}
    />
  )
}

export const SUPERVISOR_QUEUE_SCENES: Scene[] = [
  {
    id: 'supervisor-button',
    title: 'Supervisor button',
    component: 'SupervisorButton · useSupervisor · useWorkQueue',
    group: 'Process',
    description:
      'The supervisor’s pill in a page header (project Stories, group Home and Stories, the Assistant): the shield, “Supervisor”, a green dot when on and grey when off, the run slots in use (“9/10”) or “Off”, and a purple bubble counting the asks waiting for the person. It is pressed while its drawer is open; a click opens or closes the drawer.',
    states: SUPERVISOR_BUTTON_CASES.map((item) => ({
      id: item.id,
      title: item.label,
      description: item.note,
      render: () => <Button key={item.id} which={item.id} />,
    })),
    controls: [
      {
        id: 'case',
        label: 'Button',
        kind: 'choice',
        options: SUPERVISOR_BUTTON_CASES.map(({ id, label }) => ({ id, label })),
        default: 'asks',
      },
    ],
    play: (values) => (
      <Button key={supervisorButtonCase(values.case)} which={supervisorButtonCase(values.case)} />
    ),
  },
  {
    id: 'supervisor-drawer',
    title: 'Supervisor drawer',
    component:
      'SupervisorDrawer · useSupervisor · useWorkQueue · useScopeManagerDefaults · LaunchManagerChip · ManagerOutcomeCardView · ModelChip (launch)',
    group: 'Process',
    description:
      'A scope’s supervisor, docked on the right like the project chat (a bottom sheet on the phone). The header: close, the shield tile, “Supervisor” over the scope’s name, the switch, one line of what the switch means now, and “n of 10 working” over a ten-slot meter — a run parked waiting on you, other work or a slot holds none. Under it, the scope’s manager defaults on the launch card’s manager chip: its model and the fallback model on the launch model chip, how far it goes and its limits. The supervisor has no model and no chat of its own. Three tabs: Asks (purple count) with each ask’s ready answers, what was found on the stop — the run’s manager’s finding (Did, Asks or Already built, with its evidence) or what the plan shows already built — and Open run; Queue (count) with “Starts in this order, when a slot is free and nothing blocks it.”, Add, and move up, down and remove; What it did on the manager’s Handled cards. A row’s Queue chip opens it on Queue with that row outlined. It belongs to the scope it was opened for: moving to another project, group or the Overseer closes it, and it stays closed on coming back.',
    states: SUPERVISOR_DRAWER_CASES.map((item) => ({
      id: item.id,
      title: item.label,
      description: item.note,
      render: () => <Drawer key={item.id} which={item.id} />,
    })),
    controls: [
      {
        id: 'case',
        label: 'Drawer',
        kind: 'choice',
        options: SUPERVISOR_DRAWER_CASES.map(({ id, label }) => ({ id, label })),
        default: 'asks',
      },
    ],
    play: (values) => (
      <Drawer key={supervisorDrawerCase(values.case)} which={supervisorDrawerCase(values.case)} />
    ),
  },
  {
    id: 'supervisor-ask-in-chat',
    title: 'Supervisor ask in its chat',
    component: 'ToolAskCard · runProposalAskView · toolAskWithFinding · StopFindingCard',
    group: 'Process',
    description:
      'The supervisor’s ask waits in its scope’s chat on the run’s own card. What was found on the stop leads it on every tool — the run’s manager’s finding (Did, Asks with its ready answer, or Already built with its evidence), else what the plan shows already built — its full text closed behind Why; the run’s gate card, what approving does and the buttons stay as they are under it.',
    states: SUPERVISOR_CHAT_ASK_CASES.map((item) => ({
      id: item.id,
      title: item.label,
      description: item.note,
      render: () => <ChatAsk key={item.id} which={item.id} />,
    })),
    controls: [
      {
        id: 'case',
        label: 'Ask',
        kind: 'choice',
        options: SUPERVISOR_CHAT_ASK_CASES.map(({ id, label }) => ({ id, label })),
        default: 'plan-already-built',
      },
    ],
    play: (values) => {
      const which = supervisorChatAskCase(values.case)
      return <ChatAsk key={which} which={which} />
    },
  },
  {
    id: 'queue-chip',
    title: 'Queue chip',
    component: 'QueueChip · queueChipView · useWorkQueue',
    group: 'Project',
    description:
      'A story or group story row’s place in its scope’s queue, beside the readiness badge. Queued: “Queue #n”, toned by where it stands; a click opens the supervisor drawer on Queue with that row outlined, never the row. Not queued and not done or running: “+ Queue”, a dashed pill that queues it at once (taken back with an error if refused) and then shows its place. Done or running and not queued: nothing.',
    wide: true,
    states: [
      {
        id: 'tones',
        title: 'Queue #n in each tone',
        description:
          'Next, waiting for a slot, waiting on blockers, not ready, running, done, queued.',
        render: () => <ToneChips />,
      },
      {
        id: 'rows',
        title: 'On rows, with + Queue',
        description:
          'Queued rows show their place; “Run-throughs” and “Video digest” could start: one is queued, the other offers + Queue; “Brand fonts” is done and shows nothing. The pill opens the drawer.',
        render: () => <BoardRows added={false} />,
      },
      {
        id: 'after-adding',
        title: 'After adding',
        description: '“Video digest” was queued from its + Queue: it shows Queue #7 at once.',
        render: () => <BoardRows added />,
      },
    ],
  },
  {
    id: 'story-readiness-badge',
    title: 'Story readiness badge',
    component: 'StoryReadinessBadge · storyReadinessView',
    group: 'Project',
    description:
      'A story’s readiness, from the same check the planner and the queue read: “Ready”, or “Not ready · n”, each explained on hover; none on a done or deferred story, and deferred features never count. Not ready floats what the story lacks over the page, never pushing it down: hover shows it, a click pins it until its close button, a click outside or Escape. A feature’s line opens that feature; Fix these starts the story’s chat on an agent briefed to fill it all in, the chat opening at once. On the stories board it sits under each card, through the board’s card footer.',
    states: [
      ...READINESS_CASES.map((item) => ({
        id: item.id,
        title: item.label,
        description: item.note,
        render: () => <Readiness which={item.id} />,
      })),
      {
        id: 'board',
        title: 'On board cards',
        description: 'The board’s card footer holds each story’s badge: one ready, one not.',
        render: () => <ReadinessBoard />,
      },
    ],
    controls: [
      {
        id: 'case',
        label: 'Story',
        kind: 'choice',
        options: READINESS_CASES.map(({ id, label }) => ({ id, label })),
        default: 'problems',
      },
    ],
    play: (values) => <Readiness which={readinessCase(values.case)} />,
  },
  {
    id: 'launch-plan-first',
    title: 'Launch: plan first',
    component:
      'ApprovalPanel (startFeatureWork) · GroupStoryRunDialog · GroupWorkLaunchPanel · LaunchPlanFirstToggle',
    group: 'Process',
    description:
      'Every launch card offers “Plan first”, on by default: a planner writes the story’s spec, plan and features before any is worked, and the run’s pipeline shows its Plan step first. Turned off, the preview is read again without the plan step and Start run sends planning: false. A story launch shows it when its process plans; the group story Run dialog and the chat’s group launch card show one toggle for every part.',
    states: [
      ...PLAN_FIRST_CASES.map((item) => ({
        id: item.id,
        title: item.label,
        description: item.note,
        render: () => <LaunchCard which={item.id} />,
      })),
      {
        id: 'group-dialog',
        title: 'Group story Run dialog',
        description: 'One toggle for every part, on; Start shows what it sent.',
        overlay: true,
        render: () => <GroupRunDialog />,
      },
    ],
    controls: [
      {
        id: 'case',
        label: 'Launch',
        kind: 'choice',
        options: PLAN_FIRST_CASES.map(({ id, label }) => ({ id, label })),
        default: 'on',
      },
    ],
    play: (values) => <LaunchCard which={planFirstCase(values.case)} />,
  },
]
