import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import {
  groupLegLiveTestsRows,
  type GroupLaunchLiveTestsOff,
  type GroupLegLiveTestsOffer,
} from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import LaunchLiveBackendRow from './LaunchLiveBackendRow'

export type GroupLegLiveTestsProps = {
  leg: { projectId: string; liveRelatedOffers?: readonly GroupLegLiveTestsOffer[] }
  off: GroupLaunchLiveTestsOff
  onToggle: (featureId: string) => void
  busy?: boolean
}

/** Native peer of the web `GroupLegLiveTests`. */
export default function GroupLegLiveTests({
  leg,
  off,
  onToggle,
  busy = false,
}: GroupLegLiveTestsProps) {
  const { theme } = useNativeTheme()
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set())
  const rows = groupLegLiveTestsRows(leg, off)
  if (rows.length === 0) return null
  const toggleOpen = (featureId: string) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(featureId)) next.delete(featureId)
      else next.add(featureId)
      return next
    })
  return (
    <View style={{ gap: 6 }}>
      {rows.map((row) => {
        const isOpen = open.has(row.featureId)
        return (
          <View key={row.featureId} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text
                numberOfLines={2}
                style={{ flex: 1, fontSize: 12.5, color: theme.text.primary }}
              >
                {row.title}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen, disabled: busy }}
                accessibilityLabel={`${row.view.chip}: ${row.title}`}
                disabled={busy}
                onPress={() => toggleOpen(row.featureId)}
                testID="group-live-backend-chip"
                style={{
                  minHeight: 32,
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: row.view.on ? theme.accent.primary : theme.border.default,
                  backgroundColor: theme.surface.raised,
                  borderRadius: nativeRadii.round,
                  paddingHorizontal: 10,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    color: row.view.on ? theme.text.primary : theme.text.muted,
                  }}
                >
                  {row.view.chip}
                </Text>
              </Pressable>
            </View>
            {isOpen ? (
              <View
                style={{
                  borderWidth: 1,
                  borderColor: theme.border.subtle,
                  backgroundColor: theme.surface.raised,
                  borderRadius: nativeRadii[2],
                  padding: 8,
                }}
              >
                <LaunchLiveBackendRow
                  view={row.view}
                  title={row.title}
                  busy={busy}
                  onToggle={() => onToggle(row.featureId)}
                />
              </View>
            ) : null}
          </View>
        )
      })}
    </View>
  )
}
