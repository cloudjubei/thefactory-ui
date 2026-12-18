import { useEffect, useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import {
  FilesProvider,
  processManagerBudgetView,
  processRunManagerView,
  useProjects,
} from 'thefactory-ui/headless'
import ApprovalPanel from '../../src/native/compound/chat/ApprovalPanel'
import LaunchManagerChip from '../../src/native/compound/chat/LaunchManagerChip'
import { ModelChip } from '../../src/native/compound/ModelChip'
import { RunManagerChip } from '../../src/native/compound/process/RunManagerChip'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import { OnFixtures } from '../scenes/onFixtures'
import {
  launchManagerCase,
  launchManagerGrant,
  launchManagerRoutes,
  launchManagerRun,
  launchManagerSentLine,
  launchManagerWhere,
  useLaunchManagerPlay,
  type LaunchManagerCase,
} from '../scenes/launchManagerFixtures'
import { boardLaunchChipProps } from '../scenes/supervisorQueueFixtures'
import type { NativeView } from './views'

const noop = () => {}

function InProject({ children }: { children: ReactNode }) {
  const { setActiveProjectId } = useProjects()
  useEffect(() => setActiveProjectId(FAKE_PROJECT_ID), [setActiveProjectId])
  return children
}

function Chip({ which }: { which: LaunchManagerCase }) {
  const { theme } = useNativeTheme()
  const play = useLaunchManagerPlay(which)
  return (
    <View
      style={{
        width: 390,
        maxWidth: '100%',
        gap: 8,
        padding: 12,
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: 8,
      }}
    >
      <LaunchManagerChip
        view={play.view}
        modelSlot={play.modelSlot}
        renderModelChip={(slot) => <ModelChip {...boardLaunchChipProps(slot)} />}
        defaultOpen
        onLimit={play.onLimit}
        onAutonomy={play.onAutonomy}
      />
      <Text testID="sent" style={{ fontSize: 11, color: theme.text.muted }}>
        {play.sent}
      </Text>
    </View>
  )
}

function LaunchCard({ which }: { which: LaunchManagerCase }) {
  const { theme } = useNativeTheme()
  const [sent, setSent] = useState<string>()
  return (
    <OnFixtures routes={launchManagerRoutes()}>
      <FilesProvider>
        <InProject>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
            <View style={{ width: 390, maxWidth: '100%' }}>
              <ApprovalPanel
                grant={launchManagerGrant(which, (metadata) =>
                  setSent(launchManagerSentLine(metadata)),
                )}
                projectId={FAKE_PROJECT_ID}
                renderModelChip={(slot) => <ModelChip {...boardLaunchChipProps(slot)} />}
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

function RunHead({ which }: { which: LaunchManagerCase }) {
  const { theme } = useNativeTheme()
  const run = launchManagerRun(which)
  const view = processRunManagerView(run, 1)
  return (
    <View
      style={{
        width: 390,
        maxWidth: '100%',
        gap: 4,
        padding: 12,
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: 8,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
          {run.title}
        </Text>
        <RunManagerChip view={view} budget={processManagerBudgetView(run)} />
      </View>
      <Text style={{ fontSize: 11, color: theme.text.muted }}>{view.detail}</Text>
    </View>
  )
}

export const LAUNCH_MANAGER_VIEWS: readonly NativeView[] = [
  {
    id: 'launch-manager-chip',
    title:
      'Launch Manager chip (?manager=defaults|edited|recommend|full-auto|invalid, ?where=chip|launch|head, ?theme=dark)',
    render: (address) => {
      const which = launchManagerCase(address.get('manager')).id
      const where = launchManagerWhere(address.get('where'))
      if (where === 'launch') return <LaunchCard key={which} which={which} />
      if (where === 'head') return <RunHead key={which} which={which} />
      return <Chip key={which} which={which} />
    },
  },
]
