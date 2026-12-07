import type { ReactNode } from 'react'
import { View } from 'react-native'
import type { DeploymentRestartView, LaunchModelChipSlot } from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import { Switch } from '../../primitives/Switch'

export type DeploymentRestartProps = {
  restart: DeploymentRestartView
  modelChip: LaunchModelChipSlot
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  onToggleSkip: (stepId: string) => void
  onStart: () => void
}

/** Native peer of web's `DeploymentRestart`: Start again of a stopped or failed run, in its place. */
export default function DeploymentRestart({
  restart,
  modelChip,
  renderModelChip,
  onToggleSkip,
  onStart,
}: DeploymentRestartProps) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{ gap: 8, borderTopWidth: 1, borderTopColor: theme.border.subtle, paddingTop: 10 }}
    >
      {restart.optionalSteps.map((step) => (
        <Switch
          key={step.id}
          checked={step.state !== 'skipped'}
          onCheckedChange={() => onToggleSkip(step.id)}
          label={step.title}
        />
      ))}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        {renderModelChip ? renderModelChip(modelChip) : null}
        <View style={{ flex: 1 }} />
        <Button size="sm" disabled={!restart.canStart} onPress={onStart}>
          {restart.label}
        </Button>
      </View>
    </View>
  )
}
