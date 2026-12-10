import { Text } from 'react-native'

import { RUN_SUPERVISOR_COPY } from '../../../headless/utils/runSupervisorConstants'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type LaunchSupervisorHintProps = { on: boolean }

/** Native peer of the web `LaunchSupervisorHint`. */
export default function LaunchSupervisorHint({ on }: LaunchSupervisorHintProps) {
  const { theme } = useNativeTheme()
  if (on) return null
  return (
    <Text style={{ fontSize: 11.5, color: theme.text.secondary }} testID="launch-supervisor-hint">
      {RUN_SUPERVISOR_COPY.hintOff}
    </Text>
  )
}
