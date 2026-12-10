import { useEffect, useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import {
  FilesProvider,
  runProposalAskView,
  runProposalView,
  supervisorFindingView,
  toolAskWithFinding,
  useProjects,
} from 'thefactory-ui/headless'
import ApprovalPanel from '../../src/native/compound/chat/ApprovalPanel'
import ToolAskCard from '../../src/native/compound/chat/ToolAskCard'
import RunNeedsYouCard from '../../src/native/compound/process/RunNeedsYouCard'
import GroupStoryRunDialog from '../../src/native/compound/groupStories/GroupStoryRunDialog'
import StoryReadinessBadge from '../../src/native/compound/stories/StoryReadinessBadge'
import { ModelChip } from '../../src/native/compound/ModelChip'
import QueueChip from '../../src/native/compound/supervisor/QueueChip'
import SupervisorButton from '../../src/native/compound/supervisor/SupervisorButton'
import SupervisorDrawer from '../../src/native/compound/supervisor/SupervisorDrawer'
import SupervisorSheet from '../../src/native/compound/supervisor/SupervisorSheet'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import { fakeDataGroupPreview } from '../scenes/fakeDataInProductFixtures'
import { OnFixtures } from '../scenes/onFixtures'
import {
  BOARD_ADDED_ENTRY,
  BOARD_ROW_ENTRIES,
  boardLaunchChipProps,
  IMAGES_FINDING,
  planFirstCase,
  planFirstGrant,
  planFirstLaunchRoutes,
  planFirstSentLine,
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
  type PlanFirstCase,
  type SupervisorButtonCase,
  type SupervisorChatAskCase,
  type SupervisorDrawerCase,
} from '../scenes/supervisorQueueFixtures'
import type { NativeView } from './views'

const noop = () => {}

function Phone({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <ScrollView style={{ backgroundColor: theme.surface.base }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12 }}>{children}</View>
    </ScrollView>
  )
}

function Button({ which }: { which: SupervisorButtonCase }) {
  const supervisor = useBoardButtonSupervisor(which)
  const queue = useBoardWorkQueue('mixed')
  const [open, setOpen] = useState(which === 'open')
  return (
    <Phone>
      <View style={{ alignItems: 'flex-start' }}>
        <SupervisorButton
          supervisor={supervisor}
          queue={queue}
          open={open}
          onToggle={() => setOpen((now) => !now)}
        />
      </View>
    </Phone>
  )
}

function Drawer({ which }: { which: SupervisorDrawerCase }) {
  const { supervisor, queue, ...rest } = useBoardDrawer(which)
  const [open, setOpen] = useState(true)
  return (
    <SupervisorSheet
      isOpen={open}
      onClose={() => setOpen(false)}
      supervisor={supervisor}
      queue={queue}
      {...rest}
      onOpenRun={noop}
      onOpenChat={noop}
      onAnswer={noop}
      onOpenWork={noop}
      renderFallbackChip={(slot) => <ModelChip {...boardLaunchChipProps(slot)} />}
    />
  )
}

function Chips({ added }: { added: boolean }) {
  const { theme } = useNativeTheme()
  const queue = useBoardWorkQueue('mixed', added ? { added: [BOARD_ADDED_ENTRY] } : {})
  const supervisor = useBoardSupervisor('on')
  const tones = toneQueue()
  const [lit, setLit] = useState<string>()
  return (
    <Phone>
      <View style={{ gap: 8 }}>
        {tones.view!.rows.map((row) => (
          <View key={row.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <QueueChip queue={tones} entry={row.entry} startable onOpenQueue={noop} />
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>{row.stateLabel}</Text>
          </View>
        ))}
        {BOARD_ROW_ENTRIES.map((row) => (
          <View key={row.title} style={{ gap: 6, paddingVertical: 8 }}>
            <Text style={{ fontSize: 14, color: theme.text.primary }}>{row.title}</Text>
            <QueueChip
              queue={queue}
              entry={row.entry}
              startable={row.startable}
              onOpenQueue={setLit}
            />
          </View>
        ))}
      </View>
      {lit ? (
        <View style={{ height: 640 }}>
          <SupervisorDrawer
            supervisor={supervisor}
            queue={queue}
            scopeName="TheFactory tools"
            initialTab="queue"
            highlightKey={lit}
            onClose={() => setLit(undefined)}
          />
        </View>
      ) : null}
    </Phone>
  )
}

function InProject({ children }: { children: ReactNode }) {
  const { setActiveProjectId } = useProjects()
  useEffect(() => setActiveProjectId(FAKE_PROJECT_ID), [setActiveProjectId])
  return children
}

function LaunchCard({ which }: { which: PlanFirstCase }) {
  const { theme } = useNativeTheme()
  const [sent, setSent] = useState<string>()
  return (
    <OnFixtures routes={planFirstLaunchRoutes(which)}>
      <FilesProvider>
        <InProject>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
            <View style={{ width: 390, maxWidth: '100%' }}>
              <ApprovalPanel
                grant={planFirstGrant(which, (metadata) => setSent(planFirstSentLine(metadata)))}
                projectId={FAKE_PROJECT_ID}
                onDecideLater={noop}
              />
              {sent !== undefined ? (
                <Text
                  testID="sent"
                  style={{ fontSize: 11, paddingHorizontal: 12, color: theme.text.muted }}
                >
                  {sent}
                </Text>
              ) : null}
            </View>
          </ScrollView>
        </InProject>
      </FilesProvider>
    </OnFixtures>
  )
}

/** A supervisor's ask in its chat, on the run's own gate card, led by what was found on the stop. */
function ChatAsk({ which }: { which: SupervisorChatAskCase }) {
  const grant = supervisorChatAskGrant(which)
  const proposal = runProposalView(grant.toolName, grant.args, undefined, grant.detail.detail)
  if (!proposal) return null
  return (
    <Phone>
      <ToolAskCard
        view={toolAskWithFinding(runProposalAskView(proposal, grant.args), grant)}
        busy={false}
        onApprove={noop}
        onDeny={noop}
        onLater={noop}
      />
    </Phone>
  )
}

/** A plan gate's "Needs you" on the run's page, led by what its plan shows already built. */
function NeedsYou() {
  const { theme } = useNativeTheme()
  return (
    <Phone>
      <RunNeedsYouCard
        tone="review"
        where={<Text style={{ fontSize: 12, color: theme.text.secondary }}>Plan gate</Text>}
        finding={supervisorFindingView(IMAGES_FINDING)}
      >
        <Text style={{ fontSize: 15, color: theme.text.primary }}>The plan waits for you.</Text>
      </RunNeedsYouCard>
    </Phone>
  )
}

export const SUPERVISOR_QUEUE_VIEWS: readonly NativeView[] = [
  {
    id: 'supervisor-button',
    title: 'Supervisor button (?state=on|off|asks|open, ?theme=dark)',
    render: (address) => {
      const which = supervisorButtonCase(address.get('state'))
      return <Button key={which} which={which} />
    },
  },
  {
    id: 'supervisor-drawer',
    title:
      'Supervisor sheet (?state=asks|queue|actions|no-asks|empty-queue|off|overseer-none|overseer-set|highlighted, ?theme=dark)',
    render: (address) => {
      const which = supervisorDrawerCase(address.get('state'))
      return <Drawer key={which} which={which} />
    },
  },
  {
    id: 'supervisor-ask-in-chat',
    title: 'Supervisor ask in its chat (?state=plan-already-built|agent-found, ?theme=dark)',
    render: (address) => {
      const which = supervisorChatAskCase(address.get('state'))
      return <ChatAsk key={which} which={which} />
    },
  },
  {
    id: 'run-needs-you-finding',
    title: 'Run “Needs you” led by what was found (?theme=dark)',
    render: () => <NeedsYou />,
  },
  {
    id: 'queue-chip',
    title: 'Queue chip (?state=rows|after-adding, ?theme=dark)',
    render: (address) => {
      const added = address.get('state') === 'after-adding'
      return <Chips key={String(added)} added={added} />
    },
  },
  {
    id: 'story-readiness-badge',
    title:
      'Story readiness badge (?state=ready|problems|pinned|deferred-feature|deferred-story, ?theme=dark)',
    render: (address) => (
      <Phone>
        <StoryReadinessBadge
          view={readinessFixture(readinessCase(address.get('state')))}
          onOpenFeature={noop}
          onFix={noop}
        />
      </Phone>
    ),
  },
  {
    id: 'launch-plan-first',
    title: 'Launch: plan first (?state=on|off|not-offered|group-dialog, ?theme=dark)',
    render: (address) =>
      address.get('state') === 'group-dialog' ? (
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
      ) : (
        <LaunchCard which={planFirstCase(address.get('state'))} />
      ),
  },
]
