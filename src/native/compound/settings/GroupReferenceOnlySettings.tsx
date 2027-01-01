import { Text, View } from 'react-native'

import {
  GROUP_REFERENCE_ONLY_COPY as COPY,
  useGroupReferenceOnly,
  type GroupReferenceOnlyRow,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import { Switch } from '../../primitives/Switch'

export type GroupReferenceOnlyPanelProps = {
  rows: readonly GroupReferenceOnlyRow[]
  error: string | null
  onToggle: (projectId: string, referenceOnly: boolean) => void
  onRetry: () => void
}

/** Native peer of web's `GroupReferenceOnlyPanel`: each project's name, its switch under it. */
export function GroupReferenceOnlyPanel({
  rows,
  error,
  onToggle,
  onRetry,
}: GroupReferenceOnlyPanelProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View accessibilityLabel={COPY.heading} style={{ gap: nativeSpace[3] }}>
      <View style={{ gap: 4 }}>
        <Text
          accessibilityRole="header"
          style={{ fontSize: 16, fontWeight: '600', color: theme.text.primary }}
        >
          {COPY.heading}
        </Text>
        <Text style={{ fontSize: 13, color: theme.text.secondary }}>{COPY.intro}</Text>
      </View>
      {rows.length > 0 ? (
        <View
          style={{
            borderWidth: 1,
            borderColor: theme.border.subtle,
            borderRadius: nativeRadii[3],
            backgroundColor: theme.surface.raised,
          }}
        >
          {rows.map((row, index) => (
            <View
              key={row.projectId}
              style={{
                gap: nativeSpace[2],
                paddingHorizontal: 14,
                paddingVertical: 12,
                ...(index > 0 ? { borderTopWidth: 1, borderTopColor: theme.border.subtle } : {}),
              }}
            >
              <Text style={{ fontSize: 15, fontWeight: '500', color: theme.text.primary }}>
                {row.title}
              </Text>
              <View style={{ minHeight: 44, justifyContent: 'center' }}>
                <Switch
                  checked={row.referenceOnly}
                  onCheckedChange={(on) => onToggle(row.projectId, on)}
                  label={COPY.label}
                  accessibilityLabel={COPY.switchLabel(row.title)}
                />
              </View>
            </View>
          ))}
        </View>
      ) : null}
      {error ? (
        <View
          accessibilityRole="alert"
          style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}
        >
          <Text style={{ fontSize: 13, color: status.stuck.softFg }}>{error}</Text>
          <Button size="sm" variant="link" onPress={onRetry}>
            {COPY.tryAgain}
          </Button>
        </View>
      ) : null}
    </View>
  )
}

/** {@link GroupReferenceOnlyPanel} on the group's own projects, saved on the group. */
export default function GroupReferenceOnlySettings({ groupId }: { groupId: string }) {
  const { rows, error, toggle, retry } = useGroupReferenceOnly(groupId)
  return <GroupReferenceOnlyPanel rows={rows} error={error} onToggle={toggle} onRetry={retry} />
}
