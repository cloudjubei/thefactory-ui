import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Button } from '../../../primitives/Button'
import { Input } from '../../../primitives/Input'
import {
  BACKGROUND_JOB_DEFAULT_CANCEL_REASON,
  BACKGROUND_JOB_DEFAULT_LINE_LAYOUT,
  BACKGROUND_JOB_TEXT,
} from '../../../../headless/utils/backgroundJobRowConstants'
import type {
  BackgroundJobLineLayout,
  BackgroundJobRowView,
} from '../../../../headless/utils/backgroundJobRowTypes'
import { nativePalette, nativeRadii, nativeSpace } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'

export type BackgroundJobLineProps = {
  view: BackgroundJobRowView
  /** Cancel the job with the person's reason. */
  onCancel: (reason: string) => void
  /** Show the job's state chip in the line: off where the row's own chip already says it. */
  showLabel?: boolean
  layout?: BackgroundJobLineLayout
}

/**
 * A tool row's background job: its try, progress and when the guard ends it,
 * with Cancel on the row. Cancel asks in place for a short reason the agent is
 * told; the line then reads "Cancelling…" at once. An ended job says who ended
 * it and why — the person, or the guard.
 */
export default function BackgroundJobLine({
  view,
  onCancel,
  showLabel = false,
  layout = BACKGROUND_JOB_DEFAULT_LINE_LAYOUT,
}: BackgroundJobLineProps) {
  const { theme, status } = useNativeTheme()
  const [asking, setAsking] = useState(false)
  const [reason, setReason] = useState(BACKGROUND_JOB_DEFAULT_CANCEL_REASON)
  const confirming = asking && view.canCancel
  const label = showLabel ? view.label : undefined
  const bar = layout === 'bar' && view.progress !== undefined
  const percent = Math.round((view.progress ?? 0) * 100)
  const small = { fontSize: 11, color: theme.text.secondary }
  const endedColor =
    view.ended?.tone === 'guard'
      ? status.blocked.softFg
      : view.ended?.tone === 'error'
        ? status.stuck.softFg
        : theme.text.secondary

  const cancelButton =
    view.canCancel && !confirming ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={BACKGROUND_JOB_TEXT.cancelLabel}
        onPress={() => setAsking(true)}
        hitSlop={8}
        style={{ marginLeft: 'auto' }}
      >
        <Text style={{ ...small, fontWeight: '500' }}>{BACKGROUND_JOB_TEXT.cancel}</Text>
      </Pressable>
    ) : null

  return (
    <Pressable
      onPress={() => {}}
      accessible={false}
      style={{
        marginTop: -nativeSpace[2],
        paddingHorizontal: nativeSpace[4],
        paddingBottom: nativeSpace[4],
        gap: nativeSpace[2],
      }}
    >
      {bar ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: percent }}
            style={{
              flex: 1,
              height: 6,
              borderRadius: nativeRadii.round,
              backgroundColor: 'rgba(115,115,115,0.15)',
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                width: `${percent}%`,
                height: '100%',
                borderRadius: nativeRadii.round,
                backgroundColor: nativePalette.blue[500],
              }}
            />
          </View>
          {cancelButton}
        </View>
      ) : null}
      {label || view.facts.length > 0 || view.note || (!bar && cancelButton) ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: nativeSpace[2],
          }}
        >
          {label ? (
            <View
              style={{
                backgroundColor: 'rgba(59,130,246,0.12)',
                borderRadius: nativeRadii.round,
                paddingHorizontal: 6,
                paddingVertical: 2,
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: '600', color: nativePalette.blue[600] }}>
                {label}
              </Text>
            </View>
          ) : null}
          {bar ? (
            <Text style={small}>{view.facts.join(' · ')}</Text>
          ) : (
            view.facts.map((fact) => (
              <View
                key={fact}
                style={{
                  backgroundColor: 'rgba(115,115,115,0.10)',
                  borderRadius: nativeRadii.round,
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                }}
              >
                <Text style={{ ...small, fontWeight: '500' }}>{fact}</Text>
              </View>
            ))
          )}
          {view.note ? <Text style={small}>{view.note}</Text> : null}
          {bar ? null : cancelButton}
        </View>
      ) : null}
      {view.ended ? (
        <Text numberOfLines={2} style={{ fontSize: 12, lineHeight: 16, color: endedColor }}>
          {view.ended.text}
        </Text>
      ) : null}
      {confirming ? (
        <View
          style={{
            gap: nativeSpace[2],
            padding: nativeSpace[3],
            borderWidth: 1,
            borderColor: theme.border.subtle,
            borderRadius: nativeRadii[3],
            backgroundColor: theme.surface.base,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text.primary }}>
            {BACKGROUND_JOB_TEXT.confirmAsk}
          </Text>
          <Input
            size="sm"
            accessibilityLabel={BACKGROUND_JOB_TEXT.reasonLabel}
            value={reason}
            onChangeText={setReason}
            autoFocus
          />
          <Text style={small}>{BACKGROUND_JOB_TEXT.reasonHint}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpace[3] }}>
            <Button variant="secondary" size="sm" onPress={() => setAsking(false)}>
              {BACKGROUND_JOB_TEXT.keep}
            </Button>
            <Button
              variant="danger"
              size="sm"
              onPress={() => {
                setAsking(false)
                onCancel(reason)
              }}
            >
              {BACKGROUND_JOB_TEXT.confirmCancel}
            </Button>
          </View>
        </View>
      ) : null}
    </Pressable>
  )
}
