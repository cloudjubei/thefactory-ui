import { useEffect, useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import {
  FilesProvider,
  runSupervisorOn,
  useProjects,
  withRunSupervisor,
} from 'thefactory-ui/headless'
import ApprovalPanel from '../../src/native/compound/chat/ApprovalPanel'
import { RunManagerChip } from '../../src/native/compound/process/RunManagerChip'
import { ProcessGroupRunHeader } from '../../src/native/compound/process/ProcessGroupPipeline'
import { RunSupervisorSwitch } from '../../src/native/compound/process/RunSupervisorSwitch'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import { OnFixtures } from '../scenes/onFixtures'
import {
  supervisorSwitchCase,
  supervisorSwitchGrant,
  supervisorSwitchGroupRun,
  supervisorSwitchManagerView,
  supervisorSwitchRun,
  supervisorSwitchSentLine,
  supervisorSwitchWhere,
  type SupervisorSwitchCase,
} from '../scenes/runSupervisorSwitchFixtures'
import { GROUP_RUN_HEADER_NOW } from '../scenes/groupRunHeaderFixtures'
import { planFirstLaunchRoutes } from '../scenes/supervisorQueueFixtures'
import type { NativeView } from './views'

const noop = () => {}

function InProject({ children }: { children: ReactNode }) {
  const { setActiveProjectId } = useProjects()
  useEffect(() => setActiveProjectId(FAKE_PROJECT_ID), [setActiveProjectId])
  return children
}

function LaunchCard({ which }: { which: SupervisorSwitchCase }) {
  const { theme } = useNativeTheme()
  const [sent, setSent] = useState<string>()
  return (
    <OnFixtures routes={planFirstLaunchRoutes('on')}>
      <FilesProvider>
        <InProject>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
            <View style={{ width: 390, maxWidth: '100%' }}>
              <ApprovalPanel
                grant={supervisorSwitchGrant(which, (metadata) =>
                  setSent(supervisorSwitchSentLine(metadata)),
                )}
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

function RunHead({ which, ended }: { which: SupervisorSwitchCase; ended: boolean }) {
  const { theme } = useNativeTheme()
  const [run, setRun] = useState(() => supervisorSwitchRun(which))
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        padding: 12,
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: 8,
      }}
    >
      <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
        {run.title}
      </Text>
      <RunManagerChip view={supervisorSwitchManagerView(run)} />
      <RunSupervisorSwitch
        on={runSupervisorOn(run)}
        {...(ended
          ? {}
          : { onSwitch: (enabled: boolean) => setRun((r) => withRunSupervisor(r, enabled, 2)) })}
      />
    </View>
  )
}

function GroupHead({ which }: { which: SupervisorSwitchCase }) {
  const [group, setGroup] = useState(() => supervisorSwitchGroupRun(which))
  return (
    <View style={{ width: 390, maxWidth: '100%' }}>
      <ProcessGroupRunHeader
        group={group}
        now={GROUP_RUN_HEADER_NOW}
        supervisor={{
          on: runSupervisorOn(group),
          onSwitch: (enabled: boolean) => setGroup((g) => withRunSupervisor(g, enabled, 2)),
        }}
        onStop={noop}
      />
    </View>
  )
}

export const RUN_SUPERVISOR_SWITCH_VIEWS: readonly NativeView[] = [
  {
    id: 'run-supervisor-switch',
    title:
      'Run Supervisor switch (?supervisor=on|off, ?where=launch|header|group|ended, ?theme=dark)',
    render: (address) => {
      const which = supervisorSwitchCase(address.get('supervisor'))
      const where = supervisorSwitchWhere(address.get('where'))
      if (where === 'group') return <GroupHead key={which} which={which} />
      return where === 'launch' ? (
        <LaunchCard key={which} which={which} />
      ) : (
        <RunHead key={`${which}-${where}`} which={which} ended={where === 'ended'} />
      )
    },
  },
]
