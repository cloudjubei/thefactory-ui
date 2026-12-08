import { Pressable, Text, View } from 'react-native'

import type { UseSupervisor } from '../../../headless/hooks/useSupervisor'
import type { UseWorkQueue } from '../../../headless/hooks/useWorkQueue'
import { supervisorButtonView } from '../../../headless/utils/supervisorDrawer'
import { SUPERVISOR_DRAWER_COPY } from '../../../headless/utils/supervisorDrawerConstants'
import { palette } from '../../../tokens/colors'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconShieldCheck } from '../../icons'

export type SupervisorButtonProps = {
  supervisor: Pick<UseSupervisor, 'view'>
  /** The scope's queue hook, for the run slots it reads. */
  queue: Pick<UseWorkQueue, 'view'>
  /** Its sheet is open. */
  open: boolean
  onToggle: () => void
}

/** Native peer of the web `SupervisorButton`. */
export default function SupervisorButton({
  supervisor,
  queue,
  open,
  onToggle,
}: SupervisorButtonProps) {
  const { theme, status } = useNativeTheme()
  const view = supervisorButtonView(supervisor.view, queue.view)
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={view.label}
      accessibilityState={{ expanded: open, selected: open }}
      onPress={onToggle}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        height: 36,
        paddingLeft: 10,
        paddingRight: 12,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: open ? theme.accent.primary : theme.border.default,
        backgroundColor: open ? theme.accent.softBg : theme.surface.raised,
      }}
    >
      <IconShieldCheck size={16} color={palette.teal[600]} />
      <Text style={{ fontSize: 13, color: theme.text.primary }}>
        {SUPERVISOR_DRAWER_COPY.title}
      </Text>
      <View
        testID={view.on ? 'supervisor-dot-on' : 'supervisor-dot-off'}
        style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: view.on ? status.done.bg : theme.text.muted,
        }}
      />
      {view.slots ? (
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{view.slots}</Text>
      ) : null}
      {view.asks > 0 ? (
        <View
          style={{
            minWidth: 18,
            height: 18,
            paddingHorizontal: 5,
            borderRadius: 999,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: status.on_hold.bg,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: '700', color: status.on_hold.fg }}>
            {view.asks}
          </Text>
        </View>
      ) : null}
    </Pressable>
  )
}
