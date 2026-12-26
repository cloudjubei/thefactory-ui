import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import { TEST_APP_PAGE_COPY as TEXT, type TestAppPageCover } from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import Spinner from '../../primitives/Spinner'

export type TestAppPageViewProps = {
  /** What stands in place of the page; the page shows without one. */
  cover?: TestAppPageCover
  onStartAgain: () => void
  /** The page itself: it stays mounted under a cover, so it opens at the size it will show at. */
  children: ReactNode
}

/** Native peer of web's `TestAppPageView`: the app of a run's test beside the run's chat, or what stands in its place. */
export default function TestAppPageView({ cover, onStartAgain, children }: TestAppPageViewProps) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ flex: 1, minHeight: 0 }}>
      <View
        style={{ flex: 1, minHeight: 0 }}
        accessibilityElementsHidden={!!cover}
        importantForAccessibility={cover ? 'no-hide-descendants' : 'auto'}
      >
        {children}
      </View>
      {cover ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: 'center',
            justifyContent: 'center',
            padding: nativeSpace[4],
            backgroundColor: theme.surface.muted,
          }}
        >
          {cover.kind === 'opening' ? (
            <View
              accessibilityRole="progressbar"
              style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}
            >
              <Spinner size={16} color={theme.text.muted} />
              <Text style={{ fontSize: 14, color: theme.text.secondary }}>{TEXT.opening}</Text>
            </View>
          ) : (
            <View
              accessibilityLiveRegion="polite"
              style={{
                maxWidth: 300,
                alignItems: 'center',
                gap: nativeSpace[2],
                padding: nativeSpace[4],
                borderRadius: 10,
                borderWidth: 1,
                borderColor: theme.border.subtle,
                backgroundColor: theme.surface.raised,
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text.primary }}>
                {TEXT.stoppedTitle}
              </Text>
              <Text style={{ fontSize: 12.5, textAlign: 'center', color: theme.text.secondary }}>
                {TEXT.stoppedBody}
              </Text>
              <Button size="sm" loading={cover.busy} onPress={onStartAgain}>
                {TEXT.startAgain}
              </Button>
            </View>
          )}
        </View>
      ) : null}
    </View>
  )
}
