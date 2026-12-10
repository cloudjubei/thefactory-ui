import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import { SUPERVISOR_PANEL_COPY } from '../../../headless/utils/supervisorPanelConstants'
import type { SupervisorFindingView } from '../../../headless/utils/supervisorPanelTypes'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type SupervisorFindingLineProps = {
  finding: SupervisorFindingView
}

/** Native peer of the web `SupervisorFindingLine`: the line, flagged when already built, its full text a press away. */
export default function SupervisorFindingLine({ finding }: SupervisorFindingLineProps) {
  const { theme, status } = useNativeTheme()
  const [open, setOpen] = useState(false)
  const tone = finding.alreadyBuilt ? status.on_hold : status.review
  return (
    <View
      style={{
        gap: 4,
        borderWidth: 1,
        borderRadius: 8,
        borderColor: tone.softBorder,
        backgroundColor: tone.softBg,
        paddingHorizontal: 10,
        paddingVertical: 8,
      }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 6 }}>
        <Text style={{ fontSize: 13, fontWeight: '600', color: tone.softFg }}>{finding.label}</Text>
        <Text style={{ fontSize: 13, color: theme.text.primary }}>{finding.summary}</Text>
        {finding.why ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            accessibilityLabel={
              open ? SUPERVISOR_PANEL_COPY.hideWhy : SUPERVISOR_PANEL_COPY.showWhy
            }
            hitSlop={8}
            onPress={() => setOpen((v) => !v)}
          >
            <Text style={{ fontSize: 12, color: theme.accent.primary }}>
              {open ? SUPERVISOR_PANEL_COPY.hideWhy : SUPERVISOR_PANEL_COPY.showWhy}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {open && finding.why ? (
        <ScrollView style={{ maxHeight: 240 }} nestedScrollEnabled>
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>{finding.why}</Text>
        </ScrollView>
      ) : null}
    </View>
  )
}
