import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { STORY_READINESS_COPY } from '../../../headless/utils/storyReadinessViewConstants'
import type { StoryReadinessView } from '../../../headless/utils/storyReadinessViewTypes'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import BottomSheet from '../../primitives/BottomSheet'
import { Button } from '../../primitives/Button'

export type StoryReadinessBadgeProps = {
  view: StoryReadinessView
  onOpenFeature?: (featureId: string) => void
  /** Start a chat whose agent fills in what the story lacks; "Fix these" shows only when given. */
  onFix?: () => void
}

/**
 * Native peer of the web `StoryReadinessBadge`: none on a story done or
 * deferred; a tap or long-press opens a sheet over the screen, never moving
 * it, its top line saying what the badge means, then — when not ready — what
 * the story lacks and "Fix these". It stays until closed.
 */
export default function StoryReadinessBadge({
  view,
  onOpenFeature,
  onFix,
}: StoryReadinessBadgeProps) {
  const { theme, status } = useNativeTheme()
  const [open, setOpen] = useState(false)
  if (!view.shown) return null
  const tone = status[view.tone]
  const close = () => setOpen(false)
  return (
    <>
      <Pressable
        accessibilityLabel={view.label}
        accessibilityHint={view.hint}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        onLongPress={() => setOpen(true)}
      >
        <View
          style={{
            alignSelf: 'flex-start',
            borderWidth: 1,
            borderRadius: 999,
            paddingHorizontal: 8,
            backgroundColor: tone.softBg,
            borderColor: tone.softBorder,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: '600', lineHeight: 18, color: tone.softFg }}>
            {view.label}
          </Text>
        </View>
      </Pressable>
      <BottomSheet
        isOpen={open}
        onClose={close}
        title={view.label}
        {...(onFix && !view.ready
          ? {
              footer: (
                <Button
                  variant="primary"
                  onPress={() => {
                    close()
                    onFix()
                  }}
                >
                  {STORY_READINESS_COPY.fix}
                </Button>
              ),
            }
          : {})}
      >
        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 13, color: theme.text.secondary }}>{view.hint}</Text>
          {view.ready ? null : (
            <>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '600',
                  letterSpacing: 0.6,
                  textTransform: 'uppercase',
                  color: theme.text.secondary,
                }}
              >
                {STORY_READINESS_COPY.heading}
              </Text>
              {view.problems.map((problem) => {
                const featureId = problem.featureId
                const line = (
                  <Text style={{ fontSize: 14, color: theme.text.primary }}>{problem.message}</Text>
                )
                return featureId && onOpenFeature ? (
                  <Pressable
                    key={problem.key}
                    accessibilityLabel={problem.message}
                    accessibilityRole="button"
                    onPress={() => {
                      close()
                      onOpenFeature(featureId)
                    }}
                  >
                    {line}
                  </Pressable>
                ) : (
                  <View key={problem.key}>{line}</View>
                )
              })}
            </>
          )}
        </View>
      </BottomSheet>
    </>
  )
}
