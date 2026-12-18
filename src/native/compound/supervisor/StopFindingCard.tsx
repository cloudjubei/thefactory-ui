import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import { STOP_FINDING_COPY, STOP_FINDING_TONE } from '../../../headless/utils/stopFindingConstants'
import type { StopFindingView } from '../../../headless/utils/stopFindingTypes'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type StopFindingCardProps = {
  finding: StopFindingView
  /** Show the ready answer and the others; off where the answers sit right below. */
  withAnswers?: boolean
}

/** Native peer of the web `StopFindingCard`: what it is, its line, the ready answer (unless `withAnswers` is false), the evidence, and Why a press away. */
export default function StopFindingCard({ finding, withAnswers = true }: StopFindingCardProps) {
  const { theme, status } = useNativeTheme()
  const [open, setOpen] = useState(false)
  const tone = status[STOP_FINDING_TONE[finding.kind] as keyof typeof status]
  return (
    <View
      style={{
        gap: 6,
        borderWidth: 1,
        borderRadius: 8,
        borderColor: tone.softBorder,
        backgroundColor: tone.softBg,
        paddingHorizontal: 10,
        paddingVertical: 8,
      }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 6 }}>
        <Text style={{ fontSize: 13, fontWeight: '600', color: tone.softFg }}>{finding.lead}</Text>
        <Text style={{ fontSize: 13, color: theme.text.primary }}>{finding.line}</Text>
        {finding.detail ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            accessibilityLabel={open ? STOP_FINDING_COPY.hideWhy : STOP_FINDING_COPY.showWhy}
            hitSlop={8}
            onPress={() => setOpen((v) => !v)}
          >
            <Text style={{ fontSize: 12, color: theme.accent.primary }}>
              {open ? STOP_FINDING_COPY.hideWhy : STOP_FINDING_COPY.showWhy}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {withAnswers && finding.readyAnswer ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <Text style={{ fontSize: 12, color: theme.text.muted }}>{STOP_FINDING_COPY.ready}</Text>
          <Text
            style={{
              fontSize: 12,
              fontWeight: '500',
              color: theme.text.primary,
              borderWidth: 1,
              borderColor: theme.border.default,
              borderRadius: 6,
              paddingHorizontal: 6,
              paddingVertical: 2,
            }}
          >
            {finding.readyAnswer}
          </Text>
          {finding.options.length > 0 ? (
            <Text style={{ fontSize: 12, color: theme.text.muted }}>
              {STOP_FINDING_COPY.others}
            </Text>
          ) : null}
          {finding.options.map((option) => (
            <Text key={option} style={{ fontSize: 12, color: theme.text.secondary }}>
              {option}
            </Text>
          ))}
        </View>
      ) : null}
      {finding.evidence.length > 0 ? (
        <View
          accessibilityLabel={STOP_FINDING_COPY.evidence}
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}
        >
          {finding.evidence.map((link) => (
            <Text
              key={`${link.kind}:${link.ref}`}
              style={{
                fontSize: 11.5,
                fontFamily: 'Menlo',
                color: theme.text.secondary,
                borderWidth: 1,
                borderColor: theme.border.subtle,
                borderRadius: 4,
                paddingHorizontal: 6,
                paddingVertical: 1,
              }}
            >
              {link.label}
            </Text>
          ))}
        </View>
      ) : null}
      {open && finding.detail ? (
        <ScrollView style={{ maxHeight: 240 }} nestedScrollEnabled>
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>{finding.detail}</Text>
        </ScrollView>
      ) : null}
    </View>
  )
}
