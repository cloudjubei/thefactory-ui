import { View } from 'react-native'
import type { DeploymentStepState } from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconCheckmarkCircle, IconPause, IconStopCircle, IconXCircle } from '../../icons'
import Spinner from '../../primitives/Spinner'

const SIZE = 16

/** Native peer of web's `DeploymentStepIcon`: a step's state as one glyph. */
export default function DeploymentStepIcon({ state }: { state: DeploymentStepState }) {
  const { theme, status } = useNativeTheme()
  const ring = (color: string, dashed: boolean) => (
    <View
      style={{
        width: SIZE,
        height: SIZE,
        borderRadius: SIZE / 2,
        borderWidth: 1.6,
        borderColor: color,
        borderStyle: dashed ? 'dashed' : 'solid',
      }}
    />
  )
  switch (state) {
    case 'done':
      return <IconCheckmarkCircle size={SIZE} color={status.done.softFg} />
    case 'running':
    case 'checks':
      return <Spinner size={SIZE} />
    case 'failed':
      return <IconXCircle size={SIZE} color={status.stuck.softFg} />
    case 'needs':
      return <IconPause size={SIZE} color={status.on_hold.softFg} />
    case 'stopped':
      return <IconStopCircle size={SIZE} color={theme.text.muted} />
    case 'skipped':
    case 'carried':
      return ring(theme.text.muted, true)
    case 'queued':
      return ring(theme.border.default, false)
  }
}
