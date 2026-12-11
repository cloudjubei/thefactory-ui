import { ScrollView, View } from 'react-native'
import {
  ApiProvider,
  AppSettingsProvider,
  AuthProvider,
  FilesProvider,
  ProjectsProvider,
  RUN_PAGE_TABS,
  processManagerBudgetView,
  processRunManagerView,
  type SupervisorDrawerTab,
  type SyncKVStorage,
} from 'thefactory-ui/headless'
import ManagerTab from '../../src/native/compound/process/ManagerTab'
import FullAutoCard from '../../src/native/compound/supervisor/FullAutoCard'
import { WaitingCard } from '../../src/native/compound/process/ProcessPipeline'
import SupervisorDrawer from '../../src/native/compound/supervisor/SupervisorDrawer'
import SegmentedControl from '../../src/native/primitives/SegmentedControl'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  FULL_AUTO_NOW,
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
} from '../scenes/fullAutoFixtures'
import { useBoardWorkQueue } from '../scenes/supervisorQueueFixtures'
import type { NativeView } from './views'

const noop = () => {}
const handedOn = async () => true
const MEMORY: SyncKVStorage = { get: () => null, set: noop, keys: () => [] }
const NO_TOKEN = { read: () => null, write: noop }

function ManagerTabCase({ which }: { which: FullAutoCase }) {
  const run = fullAutoRun()
  const fullAuto = useFullAutoRun(which)
  const { theme } = useNativeTheme()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.surface.base }}
      contentContainerStyle={{ paddingBottom: 24 }}
    >
      <View style={{ width: 390, maxWidth: '100%' }}>
        <View style={{ marginHorizontal: 12, marginTop: 12 }}>
          <SegmentedControl
            options={RUN_PAGE_TABS.map(({ value, label }) => ({ value, label }))}
            value="manager"
            onChange={noop}
            testID="run-page-tabs"
          />
        </View>
        <ManagerTab
          view={processRunManagerView(run, FULL_AUTO_NOW)}
          budget={processManagerBudgetView(run)}
          fullAuto={fullAuto}
          onOpenChat={noop}
        />
      </View>
    </ScrollView>
  )
}

const CHAT_TIME = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

function RunChatCase({ which }: { which: RunChatFullAutoCase }) {
  const { view, undo } = useRunChatFullAutoCase(which)
  const { theme } = useNativeTheme()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.surface.base }}
      contentContainerStyle={{ padding: 12 }}
    >
      <View style={{ width: 366, maxWidth: '100%' }}>
        <FullAutoCard card={view} at={CHAT_TIME.format(new Date(view.at))} onUndo={undo} />
      </View>
    </ScrollView>
  )
}

function Drawer({ tab }: { tab: SupervisorDrawerTab }) {
  const supervisor = useFullAutoSupervisor()
  const queue = useBoardWorkQueue('empty')
  return (
    <View style={{ width: 390, maxWidth: '100%', height: 760 }}>
      <SupervisorDrawer
        supervisor={supervisor}
        queue={queue}
        scopeName="TheFactory tools"
        initialTab={tab}
        onClose={noop}
        onOpenRun={noop}
        onAnswer={noop}
      />
    </View>
  )
}

function Ask({ which }: { which: AskCase }) {
  const noteFor = askNoteFor(which)
  return (
    <AuthProvider storage={NO_TOKEN}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="mobile">
        <AppSettingsProvider storage={MEMORY}>
          <ProjectsProvider>
            <FilesProvider>
              <View style={{ width: 390, maxWidth: '100%' }}>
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
              </View>
            </FilesProvider>
          </ProjectsProvider>
        </AppSettingsProvider>
      </ApiProvider>
    </AuthProvider>
  )
}

/** Full auto on a phone, on fake data: the Manager tab's cards, the run chat's, the drawer's, and Decline and Defer on asks. */
export const FULL_AUTO_VIEWS: readonly NativeView[] = [
  {
    id: 'full-auto-manager-tab',
    title:
      'Full-auto answers on the Manager tab (?full=plan-gate|sign-off|declined|deferred|escalated|undone, ?theme=dark)',
    render: (address) => {
      const which = fullAutoCase(address.get('full'))
      return <ManagerTabCase key={which} which={which} />
    },
  },
  {
    id: 'full-auto-drawer',
    title: 'Supervisor drawer: full-auto answers (?tab=actions|asks)',
    render: (address) => {
      const tab: SupervisorDrawerTab = address.get('tab') === 'asks' ? 'asks' : 'actions'
      return <Drawer key={tab} tab={tab} />
    },
  },
  {
    id: 'full-auto-run-chat',
    title: 'Run chat: full-auto answers (?chat=told|reparked|ran|merged, ?theme=dark)',
    render: (address) => {
      const which = runChatFullAutoCase(address.get('chat'))
      return <RunChatCase key={which} which={which} />
    },
  },
  {
    id: 'defer-decline-asks',
    title: 'Asks: Decline and Defer (?ask=decline|decline-note|defer|defer-note)',
    render: (address) => {
      const which = askCase(address.get('ask'))
      return <Ask key={which} which={which} />
    },
  },
]
