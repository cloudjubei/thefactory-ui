import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import {
  RUN_PAGE_TABS,
  processManagerBudgetView,
  processRunManagerView,
  type RunPageTab,
} from 'thefactory-ui/headless'
import ManagerTab from '../../src/native/compound/process/ManagerTab'
import SegmentedControl from '../../src/native/primitives/SegmentedControl'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { MANAGER_TAB_NOW, managerTabCase, managerTabRun } from '../scenes/managerTabFixtures'
import type { ManagerTabCase } from '../scenes/managerTabFixtures'
import type { NativeView } from './views'

const noop = () => {}

function Tabbed({ which }: { which: ManagerTabCase }) {
  const [tab, setTab] = useState<RunPageTab>('manager')
  const run = managerTabRun(which)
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
            value={tab}
            onChange={(value) => setTab(value as RunPageTab)}
            testID="run-page-tabs"
          />
        </View>
        {tab === 'manager' ? (
          <ManagerTab
            view={processRunManagerView(run, MANAGER_TAB_NOW)}
            budget={processManagerBudgetView(run)}
            {...(run.park ? { headline: run.park.message } : {})}
            onOpenChat={noop}
          />
        ) : null}
      </View>
    </ScrollView>
  )
}

export const MANAGER_TAB_VIEWS: readonly NativeView[] = [
  {
    id: 'run-manager-tab',
    title: 'Run Manager tab (?manager=idle|acting|spent, ?theme=dark)',
    render: (address) => {
      const which = managerTabCase(address.get('manager'))
      return <Tabbed key={which} which={which} />
    },
  },
]
