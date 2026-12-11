import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import {
  ApiProvider,
  AppSettingsProvider,
  AuthProvider,
  FilesProvider,
  PROCESS_MANAGER_TAB_COPY,
  ProjectsProvider,
  RUN_PAGE_TABS,
  processManagerBudgetView,
  processRunManagerView,
  type SupervisorDrawerTab,
  type SyncKVStorage,
} from 'thefactory-ui/headless'
import { FullAutoCard, ManagerTab, SegmentedControl, SupervisorDrawer } from 'thefactory-ui/web'
import { WaitingCard } from '../../src/web/compound/process/ProcessPipeline'
import type { Scene } from '../showcase/types'
import {
  ASK_CASES,
  FULL_AUTO_CASES,
  FULL_AUTO_NOW,
  RUN_CHAT_FULL_AUTO_CASES,
  askCase,
  askNoteFor,
  askWaitingView,
  fullAutoCase,
  fullAutoRun,
  runChatFullAutoCase,
  useFullAutoRun,
  useFullAutoSupervisor,
  useRunChatFullAutoCase,
  type AskCase,
  type FullAutoCase,
  type RunChatFullAutoCase,
} from './fullAutoFixtures'
import { useBoardWorkQueue } from './supervisorQueueFixtures'

const noop = () => {}
const handedOn = async () => true
const MEMORY: SyncKVStorage = { get: () => null, set: noop, keys: () => [] }
const NO_TOKEN = { read: () => null, write: noop }

/** The Manager tab of a run launched on full auto, with what full auto did in the case. */
function ManagerTabCase({ which }: { which: FullAutoCase }) {
  const run = fullAutoRun()
  const fullAuto = useFullAutoRun(which)
  return (
    <div className="flex w-full max-w-[720px] flex-col rounded-lg border border-(--border-subtle) bg-(--surface-base) py-1">
      <div className="mx-3 mt-2">
        <SegmentedControl
          size="sm"
          ariaLabel={PROCESS_MANAGER_TAB_COPY.tabs}
          options={RUN_PAGE_TABS.map(({ value, label }) => ({ value, label }))}
          value="manager"
          onChange={noop}
          className="w-fit"
        />
      </div>
      <ManagerTab
        view={processRunManagerView(run, FULL_AUTO_NOW)}
        budget={processManagerBudgetView(run)}
        fullAuto={fullAuto}
        onOpenChat={noop}
      />
    </div>
  )
}

/** The supervisor drawer of a project with full-auto runs, open on a tab. */
function Drawer({ tab }: { tab: SupervisorDrawerTab }) {
  const supervisor = useFullAutoSupervisor()
  const queue = useBoardWorkQueue('empty')
  return (
    <div className="h-[760px] w-[390px] max-w-full overflow-hidden border-l border-(--border-subtle)">
      <SupervisorDrawer
        supervisor={supervisor}
        queue={queue}
        scopeName="TheFactory tools"
        initialTab={tab}
        onClose={noop}
        onOpenRun={noop}
        onAnswer={noop}
      />
    </div>
  )
}

const CHAT_TIME = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

/** A run's own chat with full auto's card in it, as the case leaves it. */
function RunChatCase({ which }: { which: RunChatFullAutoCase }) {
  const { view, undo } = useRunChatFullAutoCase(which)
  return (
    <div className="flex w-full max-w-[720px] flex-col gap-3 rounded-lg border border-(--border-subtle) bg-(--surface-base) p-4">
      <FullAutoCard card={view} at={CHAT_TIME.format(new Date(view.at))} onUndo={undo} />
    </div>
  )
}

/** A run's waiting card offering Decline or Defer, its composer open for the case's words. */
function Ask({ which }: { which: AskCase }): ReactNode {
  const noteFor = askNoteFor(which)
  return (
    <AuthProvider storage={NO_TOKEN}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="web">
        <AppSettingsProvider storage={MEMORY}>
          <ProjectsProvider>
            <FilesProvider>
              <MemoryRouter>
                <div className="max-w-[720px] bg-(--surface-base) p-4">
                  <WaitingCard
                    key={which}
                    view={askWaitingView(which)}
                    managerLine={undefined}
                    {...(noteFor ? { noteForStart: noteFor } : {})}
                    onChoose={noop}
                    onChangeProof={noop}
                    onAnswerRequest={noop}
                    onDelegate={handedOn}
                  />
                </div>
              </MemoryRouter>
            </FilesProvider>
          </ProjectsProvider>
        </AppSettingsProvider>
      </ApiProvider>
    </AuthProvider>
  )
}

/**
 * Full auto, on fake data.
 *
 * Web, no login:
 * - /?scene=full-auto-manager-tab&state=plan-gate|sign-off|declined|deferred|escalated|undone
 * - /?scene=full-auto-drawer&state=answers|asks
 * - /?scene=full-auto-run-chat&state=told|reparked|ran|merged
 * - /?scene=defer-decline-asks&state=decline|decline-note|defer|defer-note
 *
 * Native: ?view=full-auto-manager-tab&full=…, ?view=full-auto-drawer&tab=…, ?view=full-auto-run-chat&chat=…, ?view=defer-decline-asks&ask=…
 */
export const FULL_AUTO_SCENES: Scene[] = [
  {
    id: 'full-auto-manager-tab',
    title: 'Run: full-auto answers on the Manager tab',
    component: 'ManagerTab · FullAutoCard',
    group: 'Process',
    description:
      'A run launched with its manager on Full auto lists, under the limits, what full auto did on its stops: one card per answer, saying what it chose (past tense, with how the work came in), why, its six trigger checks as one row of tags T1–T6 (a fired one named, a judged one dashed), what it read behind “Read”, what it filed, and Undo. A stop it handed over names the trigger that fired instead and has no Undo. Undo shows at once: the card is struck through and says it won’t give that answer here again; what already ran stays.',
    states: FULL_AUTO_CASES.map((item) => ({
      id: item.id,
      title: item.label,
      description: item.note,
      render: () => <ManagerTabCase key={item.id} which={item.id} />,
    })),
    controls: [
      {
        id: 'full',
        label: 'Full auto',
        kind: 'choice',
        options: FULL_AUTO_CASES.map(({ id, label }) => ({ id, label })),
        default: 'plan-gate',
      },
    ],
    presets: [{ id: 'escalated', name: 'Handed over on T2', values: { full: 'escalated' } }],
    play: (values) => <ManagerTabCase key={values.full} which={fullAutoCase(values.full)} />,
  },
  {
    id: 'full-auto-drawer',
    title: 'Supervisor drawer: full-auto answers',
    component: 'SupervisorDrawer · FullAutoCard · SupervisorAskCard',
    group: 'Process',
    description:
      'The project’s supervisor drawer on a project with full-auto runs. “What it did” lists full auto’s answers first, under “Full-auto answers”, each with its checks and Undo, newest first. On Asks, a stop full auto handed over carries the trigger beside its title (“T2 Contract”).',
    states: [
      {
        id: 'answers',
        title: 'What it did',
        description:
          'Six answers — one on a group run’s own stop, a leg run again — and one hand-over, newest first; Undo on each answer.',
        render: () => <Drawer tab="actions" />,
      },
      {
        id: 'asks',
        title: 'Asks: handed over on T2',
        description: 'The ask names the trigger it was handed over on.',
        render: () => <Drawer tab="asks" />,
      },
    ],
  },
  {
    id: 'full-auto-run-chat',
    title: 'Run chat: full-auto answers',
    component: 'ManagerCards · FullAutoCard',
    group: 'Process',
    description:
      'Each answer full auto gives is also a card in the run’s own chat, the same card as on the Manager tab, kept live: Undo here or anywhere shows at once. Once undone it says what the undo reached: the stop waits for you again when nothing ran past it; otherwise the steps that already ran, or the merge, stay and are named.',
    states: RUN_CHAT_FULL_AUTO_CASES.map((item) => ({
      id: item.id,
      title: item.label,
      description: item.note,
      render: () => <RunChatCase key={item.id} which={item.id} />,
    })),
    controls: [
      {
        id: 'chat',
        label: 'Run chat',
        kind: 'choice',
        options: RUN_CHAT_FULL_AUTO_CASES.map(({ id, label }) => ({ id, label })),
        default: 'told',
      },
    ],
    play: (values) => <RunChatCase key={values.chat} which={runChatFullAutoCase(values.chat)} />,
  },
  {
    id: 'defer-decline-asks',
    title: 'Asks: Decline and Defer',
    component: 'WaitingCard (ProcessPipeline)',
    group: 'Process',
    description:
      'A permission ask offers Decline: the agent is refused and carries on without it. A blocker on a feature run offers Defer: the feature stays open for later and the run carries on. Both need the person’s words, asked under the choice’s own name.',
    states: ASK_CASES.map((item) => ({
      id: item.id,
      title: item.label,
      description: item.note,
      render: () => <Ask which={item.id} />,
    })),
    controls: [
      {
        id: 'ask',
        label: 'Ask',
        kind: 'choice',
        options: ASK_CASES.map(({ id, label }) => ({ id, label })),
        default: 'decline',
      },
    ],
    play: (values) => <Ask which={askCase(values.ask)} />,
  },
]
