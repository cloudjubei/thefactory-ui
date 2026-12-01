import { Pressable, Text, View } from 'react-native'
import {
  DEPLOYMENT_PAST_EMPTY,
  DEPLOYMENT_PAST_HEADING,
  type DeploymentPastRowView,
} from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import DurationChip from '../chips/DurationChip'
import ToneBadge from '../chips/ToneBadge'
import DeploymentStepIcon from './DeploymentStepIcon'

export type DeploymentPastListProps = {
  rows: DeploymentPastRowView[]
  onOpen: (id: string) => void
}

/** Native peer of web's `DeploymentPastList`: a row opens its deployment. */
export default function DeploymentPastList({ rows, onOpen }: DeploymentPastListProps) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 15, fontWeight: '600', color: theme.text.primary }}>
        {DEPLOYMENT_PAST_HEADING}
      </Text>
      <View
        style={{
          borderWidth: 1,
          borderColor: theme.border.subtle,
          borderRadius: nativeRadii[3],
          backgroundColor: theme.surface.raised,
          overflow: 'hidden',
        }}
      >
        {rows.length === 0 ? (
          <Text style={{ padding: 12, fontSize: 12, color: theme.text.muted }}>
            {DEPLOYMENT_PAST_EMPTY}
          </Text>
        ) : (
          rows.map((row, index) => (
            <Pressable
              key={row.id}
              accessibilityRole="button"
              onPress={() => onOpen(row.id)}
              style={{
                gap: 4,
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderTopWidth: index > 0 ? 1 : 0,
                borderTopColor: theme.border.subtle,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ flex: 1, fontSize: 12, color: theme.text.primary }}>{row.when}</Text>
                {row.duration ? <DurationChip label={row.duration} /> : null}
                <ToneBadge tone={row.tone} label={row.statusLabel} />
              </View>
              {row.perProject ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {row.perProject.map((p) => (
                    <View
                      key={p.projectId}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                    >
                      <DeploymentStepIcon state={p.state} />
                      <Text style={{ fontSize: 12, color: theme.text.muted }}>{p.title}</Text>
                    </View>
                  ))}
                </View>
              ) : row.summary ? (
                <Text numberOfLines={2} style={{ fontSize: 12, color: theme.text.muted }}>
                  {row.summary}
                </Text>
              ) : null}
            </Pressable>
          ))
        )}
      </View>
    </View>
  )
}
