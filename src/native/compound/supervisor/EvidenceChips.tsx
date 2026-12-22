import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { STOP_FINDING_COPY } from '../../../headless/utils/stopFindingConstants'
import type { StopFindingEvidenceView } from '../../../headless/utils/stopFindingTypes'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type EvidenceChipsProps = {
  evidence: StopFindingEvidenceView[]
}

/** Native peer of the web `EvidenceChips`: chips that open a callout on what they point at. */
export default function EvidenceChips({ evidence }: EvidenceChipsProps) {
  const { theme } = useNativeTheme()
  const [open, setOpen] = useState<string | undefined>(undefined)
  if (evidence.length === 0) return null
  const shown = evidence.find((link) => `${link.kind}:${link.ref}` === open)
  return (
    <View style={{ gap: 4 }}>
      <View
        accessibilityLabel={STOP_FINDING_COPY.evidence}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}
      >
        {evidence.map((link) => {
          const key = `${link.kind}:${link.ref}`
          const on = key === open
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityState={{ expanded: on }}
              accessibilityLabel={link.label}
              hitSlop={6}
              onPress={() => setOpen(on ? undefined : key)}
              style={{
                borderWidth: 1,
                borderColor: on ? theme.accent.primary : theme.border.subtle,
                borderRadius: 4,
                paddingHorizontal: 6,
                paddingVertical: 1,
                backgroundColor: theme.surface.base,
              }}
            >
              <Text
                style={{
                  fontSize: 11.5,
                  fontFamily: 'Menlo',
                  color: on ? theme.accent.primary : theme.text.secondary,
                }}
              >
                {link.label}
              </Text>
            </Pressable>
          )
        })}
      </View>
      {shown ? (
        <View
          accessibilityRole="text"
          style={{
            gap: 2,
            borderWidth: 1,
            borderColor: theme.border.default,
            borderRadius: 6,
            backgroundColor: theme.surface.overlay,
            paddingHorizontal: 10,
            paddingVertical: 6,
          }}
        >
          <Text
            style={{
              fontSize: 11.5,
              fontFamily: 'Menlo',
              fontWeight: '600',
              color: theme.text.primary,
            }}
          >
            {shown.head}
          </Text>
          {shown.lines.map((line, i) => (
            <Text key={i} style={{ fontSize: 12, color: theme.text.secondary }}>
              {line}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  )
}
