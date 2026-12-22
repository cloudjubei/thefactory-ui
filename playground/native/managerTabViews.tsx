import { ScrollView, View } from 'react-native'
import { processRunManagerView, stripRunSlotWaitParenthetical } from 'thefactory-ui/headless'
import RunManagerBar from '../../src/native/compound/process/RunManagerBar'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { MANAGER_TAB_NOW, managerTabCase, managerTabRun } from '../scenes/managerTabFixtures'
import type { ManagerTabCase } from '../scenes/managerTabFixtures'
import type { NativeView } from './views'

const noop = () => {}

/** Native peer of the web manager stop line. The Run | Manager switch is gone. */
function StopLine({ which }: { which: ManagerTabCase }) {
  const run = managerTabRun(which)
  const view = processRunManagerView(run, MANAGER_TAB_NOW)
  const headline = run.park ? stripRunSlotWaitParenthetical(run.park.message) : undefined
  const { theme } = useNativeTheme()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.surface.base }}
      contentContainerStyle={{ paddingBottom: 24 }}
    >
      <View style={{ width: 390, maxWidth: '100%' }}>
        {view.status ? (
          <RunManagerBar
            status={view.status}
            {...(headline ? { headline } : {})}
            onOpenChat={noop}
          />
        ) : null}
      </View>
    </ScrollView>
  )
}

export const MANAGER_TAB_VIEWS: readonly NativeView[] = [
  {
    id: 'run-manager-stop-line',
    title: 'Run manager stop line (?manager=idle|acting|spent|queued, ?theme=dark)',
    render: (address) => {
      const which = managerTabCase(address.get('manager'))
      return <StopLine key={which} which={which} />
    },
  },
]
