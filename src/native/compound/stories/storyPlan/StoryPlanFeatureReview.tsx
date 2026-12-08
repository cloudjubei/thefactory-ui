import { Pressable, Text, View } from 'react-native'

import { STORY_PLAN_REVIEW_COPY, type StoryPlanReview } from '../../../../headless'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import StoryPlanFieldBoxes from './StoryPlanFieldBoxes'
import StoryPlanQuestion from './StoryPlanQuestion'
import { storyPlanReviewFeature } from './storyPlanRow'

export type StoryPlanFeatureReviewProps = {
  review: Pick<
    StoryPlanReview,
    'view' | 'isOpen' | 'toggleOpen' | 'answer' | 'isOwnOpen' | 'setOwnOpen' | 'flash'
  >
  featureId: string
}

/** Native peer of the web `StoryPlanFeatureReview`: its presses stay here, never opening the row. */
export default function StoryPlanFeatureReview({ review, featureId }: StoryPlanFeatureReviewProps) {
  const { theme, status } = useNativeTheme()
  const feature = storyPlanReviewFeature(review, featureId)
  if (!feature || (!feature.changeLine && feature.questions.length === 0)) return null
  const open = review.isOpen(feature.id)
  return (
    <View
      onStartShouldSetResponder={() => true}
      style={{ gap: 8, paddingHorizontal: 12, paddingBottom: 10 }}
    >
      {feature.changeLine ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 12.5, color: status.on_hold.softFg }}>{feature.changeLine}</Text>
          {feature.changes ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              onPress={() => review.toggleOpen(feature.id)}
            >
              <Text style={{ fontSize: 12.5, color: theme.accent.primary }}>
                {open ? STORY_PLAN_REVIEW_COPY.hideChanges : STORY_PLAN_REVIEW_COPY.showChanges}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {open && feature.changes ? <StoryPlanFieldBoxes fields={feature.changes.fields} /> : null}
      {feature.questions.map((q) => (
        <StoryPlanQuestion key={q.id} question={q} review={review} />
      ))}
    </View>
  )
}
