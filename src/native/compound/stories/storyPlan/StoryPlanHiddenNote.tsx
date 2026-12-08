import { Pressable, Text } from 'react-native'

import type { StoryPlanReview } from '../../../../headless'
import { useNativeTheme } from '../../../hooks/useNativeTheme'

export type StoryPlanHiddenNoteProps = {
  review: Pick<StoryPlanReview, 'hiddenLine' | 'setOnly'>
}

/** Native peer of the web `StoryPlanHiddenNote`. */
export default function StoryPlanHiddenNote({ review }: StoryPlanHiddenNoteProps) {
  const { theme } = useNativeTheme()
  if (!review.hiddenLine) return null
  return (
    <Pressable accessibilityRole="button" onPress={() => review.setOnly(false)}>
      <Text style={{ fontSize: 12.5, color: theme.text.muted }}>{review.hiddenLine}</Text>
    </Pressable>
  )
}
