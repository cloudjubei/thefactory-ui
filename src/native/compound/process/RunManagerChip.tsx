import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import {
  PROCESS_MANAGER_LIMITS_COPY,
  type ProcessManagerBudgetView,
  type ProcessManagerRaise,
  type ProcessRunManagerView,
} from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import BottomSheet from '../../primitives/BottomSheet'
import RunManagerLimits from './RunManagerLimits'

export type RunManagerChipProps = {
  view: ProcessRunManagerView
  budget: ProcessManagerBudgetView
  /** Raise limits from its details; read-only without it. */
  raise?: ProcessManagerRaise
  /** Why the last raise was refused, shown in its sheet whether or not Raise limits is still offered. */
  error?: string
}

/**
 * Native peer of web's `RunManagerChip`: the run's manager in its head, its
 * dot the stuck colour once it used a limit up. A press opens its limits in a
 * sheet, the way the cost chip opens its details; Raise limits sits there.
 */
export function RunManagerChip({ view, budget, raise, error }: RunManagerChipProps) {
  const { theme, status } = useNativeTheme()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={view.label}
        accessibilityHint={view.detail}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          height: 28,
          paddingHorizontal: 8,
          borderWidth: 1,
          borderColor: theme.border.subtle,
          borderRadius: nativeRadii[2],
        }}
      >
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: budget.exhausted ? status.stuck.bg : status.done.bg,
          }}
        />
        <Text style={{ fontSize: 11, color: theme.text.secondary }}>{view.label}</Text>
      </Pressable>
      <BottomSheet
        isOpen={open}
        onClose={() => setOpen(false)}
        title={PROCESS_MANAGER_LIMITS_COPY.callout}
      >
        <RunManagerLimits
          view={view}
          budget={budget}
          {...(raise ? { raise } : {})}
          {...(error ? { error } : {})}
        />
      </BottomSheet>
    </>
  )
}
