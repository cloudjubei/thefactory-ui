import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import type { ProcessManagerLimits } from 'thefactory-tools/types'
import {
  processManagerBudgetView,
  processRunManagerView,
  type ProcessManagerRaise,
} from 'thefactory-ui/headless'
import { RunManagerChip } from '../../src/native/compound/process/RunManagerChip'
import RunManagerLimits from '../../src/native/compound/process/RunManagerLimits'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  MANAGER_CHIP_ALSO_FOR,
  MANAGER_CHIP_NOW,
  MANAGER_CHIP_RAISED,
  MANAGER_CHIP_RUN,
  managerChipCase,
  type ManagerChipCase,
} from '../scenes/managerChipFixtures'
import type { NativeView } from './views'

/** The run head's Manager chip, its sheet's contents drawn open below; Apply raises the shown limits in the page. */
function ManagerChipCaseView({ which }: { which: ManagerChipCase }) {
  const { theme } = useNativeTheme()
  const [raised, setRaised] = useState<Partial<ProcessManagerLimits>>(
    which === 'raise-applied' ? MANAGER_CHIP_RAISED : {},
  )
  const view = processRunManagerView(MANAGER_CHIP_RUN, MANAGER_CHIP_NOW)
  const budget = processManagerBudgetView(MANAGER_CHIP_RUN, raised)
  const raise: ProcessManagerRaise = {
    apply: async (limits) => {
      setRaised((was) => ({ ...was, ...limits }))
      return true
    },
    applying: false,
    error: null,
    alsoFor: MANAGER_CHIP_ALSO_FOR,
  }
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.surface.base }}
      contentContainerStyle={{ padding: 12 }}
    >
      <View style={{ width: 366, maxWidth: '100%', gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text
            numberOfLines={1}
            style={{ flex: 1, fontSize: 13, fontWeight: '600', color: theme.text.primary }}
          >
            {MANAGER_CHIP_RUN.title}
          </Text>
          <RunManagerChip view={view} budget={budget} raise={raise} />
        </View>
        {which === 'chip-closed' ? null : (
          <View
            style={{
              padding: 12,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: theme.border.subtle,
              backgroundColor: theme.surface.raised,
            }}
          >
            <RunManagerLimits
              key={which}
              view={view}
              budget={budget}
              raise={raise}
              initialRaising={which === 'raise-form'}
              {...(which === 'raise-form' ? { initialDraft: MANAGER_CHIP_RAISED } : {})}
            />
          </View>
        )}
      </View>
    </ScrollView>
  )
}

/** The run head's Manager chip and its limits on a phone, on fake data. */
export const MANAGER_CHIP_VIEWS: readonly NativeView[] = [
  {
    id: 'run-manager-chip',
    title:
      'Run: Manager chip and its limits (?chip=chip-closed|callout-open|raise-form|raise-applied, ?theme=dark)',
    render: (address) => {
      const which = managerChipCase(address.get('chip'))
      return <ManagerChipCaseView key={which} which={which} />
    },
  },
]
