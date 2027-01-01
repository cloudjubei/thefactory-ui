import { Text, View } from 'react-native'
import type { MachineToolFlowView } from '../../../headless'
import { nativeFontFamilies, nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import ToneBadge from '../chips/ToneBadge'

export interface MachineToolUpdateFlowProps {
  view: MachineToolFlowView
  onPrimary: () => void
  onSecondary: () => void
}

/**
 * Native peer of [web's `MachineToolUpdateFlow`](../../../web/compound/settings/MachineToolUpdateFlow.tsx):
 * one tool update step by step, shown in a sheet from the Tools tab.
 */
export function MachineToolUpdateFlow({
  view,
  onPrimary,
  onSecondary,
}: MachineToolUpdateFlowProps) {
  const { theme, status } = useNativeTheme()
  const body = { fontSize: 14, color: theme.text.primary }
  return (
    <View testID={`machine-tool-flow-${view.step}`} style={{ gap: nativeSpace[3] }}>
      {view.chip || view.status ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: nativeSpace[2],
          }}
        >
          {view.chip ? <ToneBadge tone={view.chip.tone} label={view.chip.label} /> : null}
          {view.status ? <Text style={body}>{view.status}</Text> : null}
        </View>
      ) : null}
      {view.command ? (
        <View
          style={{
            backgroundColor: theme.surface.muted,
            borderRadius: nativeRadii[2],
            padding: nativeSpace[3],
          }}
        >
          <Text
            style={{ fontSize: 12, fontFamily: nativeFontFamilies.mono, color: theme.text.primary }}
          >
            {view.command}
          </Text>
        </View>
      ) : null}
      {view.disk ? (
        <Text testID="machine-tool-flow-disk" style={{ fontSize: 14, color: theme.text.secondary }}>
          {view.disk}
        </Text>
      ) : null}
      {view.diskShort ? (
        <Text accessibilityRole="alert" style={{ fontSize: 14, color: status.stuck.softFg }}>
          {view.diskShort}
        </Text>
      ) : null}
      {view.percent !== undefined ? (
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: view.percent }}
          style={{
            height: 8,
            borderRadius: 999,
            backgroundColor: theme.surface.muted,
            overflow: 'hidden',
          }}
        >
          <View
            style={{ height: 8, width: `${view.percent}%`, backgroundColor: theme.accent.primary }}
          />
        </View>
      ) : null}
      {view.lastLine ? (
        <Text
          numberOfLines={1}
          style={{ fontSize: 12, fontFamily: nativeFontFamilies.mono, color: theme.text.secondary }}
        >
          {view.lastLine}
        </Text>
      ) : null}
      {view.lines.map((line) => (
        <Text key={line} style={body}>
          {`• ${line}`}
        </Text>
      ))}
      {view.checks.map((check) => (
        <View
          key={check.label}
          style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}
        >
          <ToneBadge tone={check.passed ? 'done' : 'stuck'} label={check.passed ? '✓' : '✗'} />
          <Text style={body}>{check.label}</Text>
        </View>
      ))}
      <View style={{ gap: nativeSpace[2] }}>
        {view.primaryLabel ? (
          <Button onPress={onPrimary} disabled={!!view.primaryDisabled}>
            {view.primaryLabel}
          </Button>
        ) : null}
        <Button variant="secondary" onPress={onSecondary}>
          {view.secondaryLabel}
        </Button>
      </View>
    </View>
  )
}
