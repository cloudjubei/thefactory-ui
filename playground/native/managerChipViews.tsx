import { useState } from 'react'
import { PROCESS_RUN_TERMINAL_STATUSES } from 'thefactory-tools/constants'
import { ScrollView, Text, View } from 'react-native'
import type { ProcessManagerLimits } from 'thefactory-tools/types'
import {
  processGroupRunManagerView,
  processManagerBudgetView,
  processManagerRaisable,
  processRunManagerRaisable,
  processRunManagerView,
  type ProcessManagerRaise,
} from 'thefactory-ui/headless'
import { ProcessGroupRunHeader } from '../../src/native/compound/process/ProcessGroupPipeline'
import ProcessGroupRunChatButton from '../../src/native/compound/process/ProcessGroupRunChatButton'
import { RunManagerChip } from '../../src/native/compound/process/RunManagerChip'
import RunManagerLimits from '../../src/native/compound/process/RunManagerLimits'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  MANAGER_CHIP_ALSO_FOR,
  MANAGER_CHIP_ENDED_CASES,
  MANAGER_CHIP_GROUP,
  MANAGER_CHIP_GROUP_ALSO_FOR,
  MANAGER_CHIP_GROUP_CASES,
  MANAGER_CHIP_GROUP_ENDED,
  MANAGER_CHIP_GROUP_RAISED,
  MANAGER_CHIP_NOW,
  MANAGER_CHIP_RAISED,
  MANAGER_CHIP_RUN,
  MANAGER_CHIP_RUN_ENDED,
  managerChipCase,
  type ManagerChipCase,
} from '../scenes/managerChipFixtures'
import { OnFixtures } from '../scenes/onFixtures'

const noop = () => undefined

/** A group run's own Manager chip in the group run's real phone header, its sheet's contents drawn open below. */
function GroupManagerChipCaseView({ which }: { which: ManagerChipCase }) {
  const { theme } = useNativeTheme()
  const [raised, setRaised] = useState<Partial<ProcessManagerLimits>>({})
  const group = which === 'group-run-ended' ? MANAGER_CHIP_GROUP_ENDED : MANAGER_CHIP_GROUP
  const view = processGroupRunManagerView(group)
  const budget = processManagerBudgetView(group, raised)
  const raise: ProcessManagerRaise = {
    apply: async (limits) => {
      setRaised((was) => ({ ...was, ...limits }))
      return true
    },
    applying: false,
    error: null,
    alsoFor: MANAGER_CHIP_GROUP_ALSO_FOR,
  }
  const open =
    which === 'group-run-callout' ||
    which === 'group-run-raise-form' ||
    MANAGER_CHIP_ENDED_CASES.includes(which)
  const manager = { view, budget, ...(processManagerRaisable(group) ? { raise } : {}) }
  const ended = PROCESS_RUN_TERMINAL_STATUSES.includes(group.status)
  return (
    <OnFixtures>
      <ScrollView
        style={{ flex: 1, backgroundColor: theme.surface.base }}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <View style={{ width: 390, maxWidth: '100%', gap: 12 }}>
          <ProcessGroupRunHeader
            group={group}
            now={MANAGER_CHIP_NOW}
            manager={manager}
            chat={<ProcessGroupRunChatButton onOpen={noop} />}
            {...(ended ? { onDelete: noop } : { onStop: noop })}
          />
          {open ? (
            <View
              style={{
                marginHorizontal: 12,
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
                {...(manager.raise ? { raise: manager.raise } : {})}
                initialRaising={which === 'group-run-raise-form'}
                {...(which === 'group-run-raise-form'
                  ? { initialDraft: MANAGER_CHIP_GROUP_RAISED }
                  : {})}
              />
            </View>
          ) : null}
        </View>
      </ScrollView>
    </OnFixtures>
  )
}
import type { NativeView } from './views'

/** The run head's Manager chip, its sheet's contents drawn open below; Apply raises the shown limits in the page. */
function ManagerChipCaseView({ which }: { which: ManagerChipCase }) {
  if (MANAGER_CHIP_GROUP_CASES.includes(which)) return <GroupManagerChipCaseView which={which} />
  return <RunManagerChipCaseView which={which} />
}

function RunManagerChipCaseView({ which }: { which: ManagerChipCase }) {
  const { theme } = useNativeTheme()
  const [raised, setRaised] = useState<Partial<ProcessManagerLimits>>(
    which === 'raise-applied' ? MANAGER_CHIP_RAISED : {},
  )
  const run = which === 'run-ended' ? MANAGER_CHIP_RUN_ENDED : MANAGER_CHIP_RUN
  const view = processRunManagerView(run, MANAGER_CHIP_NOW)
  const budget = processManagerBudgetView(run, raised)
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
            {run.title}
          </Text>
          <RunManagerChip
            view={view}
            budget={budget}
            {...(processRunManagerRaisable(run) ? { raise } : {})}
          />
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
              {...(processRunManagerRaisable(run) ? { raise } : {})}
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
      'Run: Manager chip and its limits (?chip=chip-closed|callout-open|raise-form|raise-applied|run-ended|group-run-header|group-run-callout|group-run-raise-form|group-run-phone|group-run-ended, ?theme=dark)',
    render: (address) => {
      const which = managerChipCase(address.get('chip'))
      return <ManagerChipCaseView key={which} which={which} />
    },
  },
]
