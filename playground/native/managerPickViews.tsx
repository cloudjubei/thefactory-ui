import { useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { ApiProvider, AuthProvider } from 'thefactory-ui/headless'
import ParkAnswers from '../../src/native/compound/process/ParkAnswers'
import RunNeedsYouCard, { ManagerLine } from '../../src/native/compound/process/RunNeedsYouCard'
import SupervisorAskCard from '../../src/native/compound/supervisor/SupervisorAskCard'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  MANAGER_PICK_CASES,
  MANAGER_PICK_RUN,
  MANAGER_PICK_SUPERVISOR_ASKS,
  managerPickAnswers,
  managerPickCase,
  type ManagerPickCase,
} from '../scenes/managerPickFixtures'
import type { NativeView } from './views'

const noop = () => {}
const NO_TOKEN = { read: () => null, write: noop }

function Phone({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <AuthProvider storage={NO_TOKEN}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="mobile">
        <ScrollView style={{ backgroundColor: theme.surface.base }}>
          <View style={{ width: 390, maxWidth: '100%', paddingVertical: 12, gap: 12 }}>
            {children}
          </View>
        </ScrollView>
      </ApiProvider>
    </AuthProvider>
  )
}

/** Native peer of the web scene's stop card: the manager's line, then the answers with their tags. */
function StopCard({ which }: { which: ManagerPickCase }) {
  const { theme } = useNativeTheme()
  const [selected, setSelected] = useState<string>()
  return (
    <Phone>
      <RunNeedsYouCard
        tone="on_hold"
        where={<Text style={{ fontSize: 12, color: theme.text.secondary }}>Implement</Text>}
        onAskManager={noop}
      >
        <Text style={{ fontSize: 15, fontWeight: '600', color: theme.text.primary }}>
          {MANAGER_PICK_RUN.park?.message}
        </Text>
        <ManagerLine view={which.manager} />
        <ParkAnswers
          view={managerPickAnswers(which, selected)}
          onSelect={setSelected}
          onSend={noop}
        />
      </RunNeedsYouCard>
    </Phone>
  )
}

function SupervisorAsks() {
  return (
    <Phone>
      <View style={{ paddingHorizontal: 12, gap: 12 }}>
        {MANAGER_PICK_SUPERVISOR_ASKS.map((ask) => (
          <SupervisorAskCard key={ask.key} ask={ask} onAnswer={noop} />
        ))}
      </View>
    </Phone>
  )
}

export const MANAGER_PICK_VIEWS: readonly NativeView[] = [
  {
    id: 'manager-pick',
    title: `The manager’s pick and asking it once (?state=${[...MANAGER_PICK_CASES.map((c) => c.id), 'supervisor-ask'].join('|')}, ?theme=dark)`,
    render: (address) => {
      const state = address.get('state')
      if (state === 'supervisor-ask') return <SupervisorAsks />
      const which = managerPickCase(state)
      return <StopCard key={which.id} which={which} />
    },
  },
]
