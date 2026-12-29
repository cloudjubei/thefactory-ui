import { Text, View } from 'react-native'

import {
  CODE_REVIEW_LEFT_OPEN_TEXT,
  type CodeReviewLeftOpen as LeftOpenView,
} from '../../../../headless'
import { nativeRadii } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { IconFile } from '../../../icons'
import Markdown from '../../Markdown'
import SignoffSection from './SignoffSection'

export type CodeReviewLeftOpenProps = {
  /** What the review left open; nothing is drawn when it left nothing. */
  left: LeftOpenView | undefined
}

/** Native peer of web's `CodeReviewLeftOpen`: the files never read and the tests left unexplained. */
export default function CodeReviewLeftOpen({ left }: CodeReviewLeftOpenProps) {
  const { theme, status } = useNativeTheme()
  if (!left) return null
  return (
    <SignoffSection
      title={CODE_REVIEW_LEFT_OPEN_TEXT.title}
      summary={left.summary}
      defaultOpen
      attention
    >
      <View
        style={{
          gap: 12,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: nativeRadii[3],
          borderWidth: 1,
          borderColor: theme.border.subtle,
        }}
      >
        {left.groups.map((group) => (
          <View key={group.title} style={{ gap: 8 }}>
            <Text
              style={{
                fontSize: 11.5,
                fontWeight: '600',
                letterSpacing: 0.4,
                color: status.working.softFg,
              }}
            >
              {group.title.toUpperCase()}
            </Text>
            {group.rows.map((row) => (
              <View key={row.key} style={{ gap: 4 }}>
                {row.file ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      alignSelf: 'flex-start',
                      maxWidth: '100%',
                      gap: 5,
                      minHeight: 24,
                      paddingHorizontal: 7,
                      paddingVertical: 2,
                      borderRadius: nativeRadii[1],
                      borderWidth: 1,
                      borderColor: theme.border.subtle,
                      backgroundColor: theme.surface.muted,
                    }}
                  >
                    <IconFile size={12} color={theme.text.secondary} />
                    <Text
                      style={{
                        flexShrink: 1,
                        fontSize: 12,
                        fontFamily: 'Menlo',
                        color: theme.text.primary,
                      }}
                    >
                      {row.file}
                    </Text>
                  </View>
                ) : null}
                <Markdown
                  text={row.text}
                  inline
                  textStyle={{ fontSize: 12.5, color: theme.text.secondary }}
                />
              </View>
            ))}
          </View>
        ))}
      </View>
    </SignoffSection>
  )
}
