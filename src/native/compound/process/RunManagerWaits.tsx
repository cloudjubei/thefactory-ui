import { Text, View } from 'react-native'

import {
  knowledgeTextParts,
  PROCESS_MANAGER_WAITS_COPY,
  type ProcessManagerWaitRowView,
} from '../../../headless'
import { nativeFontFamilies, nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type RunManagerWaitsProps = {
  waits: readonly ProcessManagerWaitRowView[]
}

/**
 * Native peer of
 * [web's `RunManagerWaits`](../../../web/compound/process/RunManagerWaits.tsx).
 * The waits the run's manager keeps on it: what each waits for, its newest
 * reading, its commands as code — muted, with "still waiting", while it cannot be read —, how long
 * it has waited, why, and how the run goes on once it ends. A wait has no
 * time limit.
 */
export default function RunManagerWaits({ waits }: RunManagerWaitsProps) {
  const { theme, status } = useNativeTheme()
  if (waits.length === 0) return null
  const muted = { fontSize: 12, color: theme.text.muted }
  return (
    <View accessibilityLabel={PROCESS_MANAGER_WAITS_COPY.title} style={{ gap: 6, minWidth: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <Text
          style={{
            fontSize: 11,
            fontWeight: '600',
            letterSpacing: 0.5,
            textTransform: 'uppercase',
            color: theme.text.muted,
          }}
        >
          {PROCESS_MANAGER_WAITS_COPY.title}
        </Text>
        <Text style={{ fontSize: 11, color: theme.text.muted }}>
          {PROCESS_MANAGER_WAITS_COPY.noLimit}
        </Text>
      </View>
      {waits.map((wait) => (
        <View
          key={wait.key}
          style={{
            gap: 2,
            borderRadius: nativeRadii[3],
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.raised,
            paddingHorizontal: nativeSpace[3],
            paddingVertical: nativeSpace[2],
          }}
        >
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: wait.unread ? theme.text.muted : status.on_hold.softFg,
              }}
            />
            <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
              {wait.label}
            </Text>
            {wait.reading ? (
              <Text
                style={{
                  fontSize: 12.5,
                  fontStyle: wait.unread ? 'italic' : 'normal',
                  color: wait.unread ? theme.text.muted : theme.text.secondary,
                }}
              >
                {knowledgeTextParts(wait.reading).map((part, i) =>
                  part.code ? (
                    <Text
                      key={i}
                      style={{
                        fontFamily: nativeFontFamilies.mono,
                        fontSize: 11.5,
                        backgroundColor: theme.surface.muted,
                      }}
                    >
                      {part.text}
                    </Text>
                  ) : (
                    <Text key={i}>{part.text}</Text>
                  ),
                )}
              </Text>
            ) : null}
          </View>
          <Text style={muted}>
            {[wait.since, wait.then, ...(wait.chosen ? [wait.chosen] : [])].join(' · ')}
          </Text>
          {wait.why ? (
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>
              <Text style={muted}>{PROCESS_MANAGER_WAITS_COPY.why}: </Text>
              {wait.why}
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  )
}
