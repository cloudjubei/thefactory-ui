import { Text, View } from 'react-native'

import { LIVE_BACKEND_COPY, type LaunchLiveBackendView } from '../../../headless'
import { nativeFontFamilies, nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Switch } from '../../primitives/Switch'

export type LaunchLiveBackendRowProps = {
  view: LaunchLiveBackendView
  title: string
  onToggle: () => void
  busy?: boolean
}

/** Native peer of the web `LaunchLiveBackendRow`. */
export default function LaunchLiveBackendRow({
  view,
  title,
  onToggle,
  busy = false,
}: LaunchLiveBackendRowProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      style={{ gap: 6, opacity: busy ? 0.5 : 1 }}
      pointerEvents={busy ? 'none' : 'auto'}
      testID="launch-live-backend"
    >
      <Text
        style={{
          fontSize: 10,
          fontWeight: '600',
          letterSpacing: 0.8,
          textTransform: 'uppercase',
          color: theme.text.muted,
        }}
      >
        {LIVE_BACKEND_COPY.title}
      </Text>
      <Switch
        checked={view.on}
        onCheckedChange={onToggle}
        label={LIVE_BACKEND_COPY.toggle}
        accessibilityLabel={`${LIVE_BACKEND_COPY.toggle}: ${title}`}
        testID="launch-live-backend-switch"
        disabled={busy}
      />
      {view.line ? (
        <Text style={{ fontSize: 11.5, color: theme.text.secondary }}>{view.line}</Text>
      ) : null}
      {view.specs.map((spec) => (
        <Text
          key={spec}
          style={{ fontSize: 11, fontFamily: nativeFontFamilies.mono, color: theme.text.secondary }}
        >
          {spec}
        </Text>
      ))}
      {view.cost ? (
        <Text
          style={{
            fontSize: 11.5,
            color: status.review.softFg,
            backgroundColor: status.review.softBg,
            borderRadius: nativeRadii[2],
            paddingHorizontal: 8,
            paddingVertical: 5,
          }}
        >
          {view.cost}
        </Text>
      ) : null}
    </View>
  )
}
