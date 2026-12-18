import { Pressable, Text, View } from 'react-native'
import { REPORT_ISSUE_TEXT } from '../../../headless/utils/reportIssueConstants'
import type { RecordingPillView } from '../../../headless/utils/reportIssueTypes'
import { gold, red } from '../../../tokens/colors'

export interface RecordingPillProps {
  view: RecordingPillView
  onStop: () => void
}

/**
 * While a page records: the dark timer chip with a red dot, the time run "of 10:00" over a thin
 * progress line (amber and counting down near the cap), and a white Stop. Native peer of web's
 * `RecordingPill`.
 */
export default function RecordingPill({ view, onStop }: RecordingPillProps) {
  const capColor = view.warn ? gold[400] : 'rgba(255,255,255,0.75)'
  return (
    <View
      accessibilityRole="summary"
      accessibilityLabel={REPORT_ISSUE_TEXT.recordingLabel}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        borderRadius: 999,
        backgroundColor: '#111827',
        paddingVertical: 6,
        paddingLeft: 14,
        paddingRight: 6,
      }}
    >
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: red[500] }} />
      <Text
        style={{ fontSize: 14, fontWeight: '600', color: '#ffffff', fontVariant: ['tabular-nums'] }}
      >
        {view.elapsed}
      </Text>
      <View style={{ width: 80, gap: 3 }}>
        <Text numberOfLines={1} style={{ fontSize: 11, color: capColor }}>
          {view.cap}
        </Text>
        <View style={{ height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)' }}>
          <View
            style={{
              height: 3,
              borderRadius: 2,
              width: `${Math.round(view.progress * 100)}%`,
              backgroundColor: capColor,
            }}
          />
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={REPORT_ISSUE_TEXT.stopLabel}
        onPress={onStop}
        style={{
          height: 32,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 12,
          borderRadius: 999,
          backgroundColor: '#ffffff',
        }}
      >
        <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: red[600] }} />
        <Text style={{ fontSize: 13, fontWeight: '600', color: red[700] }}>
          {REPORT_ISSUE_TEXT.stop}
        </Text>
      </Pressable>
    </View>
  )
}
