import { Text, View } from 'react-native'
import { MACHINE_TOOLS_SETTINGS as TEXT, type MachineToolRowView } from '../../../headless'
import { nativeFontFamilies, nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import ToneBadge from '../chips/ToneBadge'

export interface MachineToolsSettingsPanelProps {
  lead: string
  /** Undefined until they are read. */
  rows: MachineToolRowView[] | undefined
  loadError?: string
  actionError?: string
  onRetry: () => void
  onAction: (toolId: string) => void
}

/**
 * Native peer of [web's `MachineToolsSettingsPanel`](../../../web/compound/settings/MachineToolsSettingsPanel.tsx):
 * one row per tool the project's or group's checks and deployments need on
 * this Mac, with its state and the button that opens its update.
 */
export function MachineToolsSettingsPanel({
  lead,
  rows,
  loadError,
  actionError,
  onRetry,
  onAction,
}: MachineToolsSettingsPanelProps) {
  const { theme } = useNativeTheme()
  const secondary = { fontSize: 13, color: theme.text.secondary }
  return (
    <View testID="machine-tools-settings" style={{ gap: nativeSpace[3] }}>
      <View style={{ gap: nativeSpace[1] }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text.primary }}>
          {TEXT.title}
        </Text>
        <Text style={secondary}>{lead}</Text>
      </View>
      {actionError ? <Alert>{actionError}</Alert> : null}
      {loadError && !rows ? (
        <View style={{ gap: nativeSpace[2] }}>
          <Alert>{loadError}</Alert>
          <Button variant="secondary" onPress={onRetry}>
            {TEXT.retry}
          </Button>
        </View>
      ) : !rows ? (
        <Text style={secondary}>{TEXT.loading}</Text>
      ) : rows.length === 0 ? (
        <Text style={secondary}>{TEXT.empty}</Text>
      ) : (
        <View
          style={{
            borderWidth: 1,
            borderColor: theme.border.subtle,
            borderRadius: nativeRadii[3],
            overflow: 'hidden',
          }}
        >
          {rows.map((row, i) => (
            <View
              key={row.toolId}
              style={{
                padding: nativeSpace[3],
                gap: nativeSpace[2],
                ...(i > 0 ? { borderTopWidth: 1, borderTopColor: theme.border.subtle } : {}),
              }}
            >
              <View style={{ gap: 2 }}>
                <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text.primary }}>
                  {row.name}
                </Text>
                <Text style={{ fontSize: 12, color: theme.text.secondary }}>{row.why}</Text>
                {row.usedBy ? (
                  <Text style={{ fontSize: 12, color: theme.text.secondary }}>{row.usedBy}</Text>
                ) : null}
                {row.hint ? (
                  <Text style={{ fontSize: 12, color: theme.text.secondary }}>{row.hint}</Text>
                ) : null}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
                <Text
                  style={{
                    fontSize: 12,
                    fontFamily: nativeFontFamilies.mono,
                    color: theme.text.primary,
                  }}
                >
                  {row.version}
                </Text>
                <ToneBadge tone={row.chip.tone} label={row.chip.label} />
                <View style={{ flex: 1 }} />
                {row.actionLabel ? (
                  <Button size="sm" onPress={() => onAction(row.toolId)}>
                    {row.actionLabel}
                  </Button>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}
