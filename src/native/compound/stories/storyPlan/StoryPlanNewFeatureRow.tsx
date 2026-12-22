import { Text, View } from 'react-native'

import {
  STORY_PLAN_REVIEW_COPY,
  storyPlanFeatureTarget,
  type StoryPlanReview,
  type StoryPlanReviewNewFeature,
} from '../../../../headless'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import ToneBadge from '../../chips/ToneBadge'
import StoryPlanFeatureMark from './StoryPlanFeatureMark'
import StoryPlanFeatureReview from './StoryPlanFeatureReview'
import { storyPlanFlashStyle, storyPlanTitleStyle } from './storyPlanRow'

export type StoryPlanNewFeatureRowProps = {
  review: StoryPlanReview
  feature: StoryPlanReviewNewFeature
  /** Where the row laid out among the new features, each time it does: for a jump to scroll to it. */
  onTopAt?: (y: number) => void
}

/** Native peer of the web `StoryPlanNewFeatureRow`. */
export default function StoryPlanNewFeatureRow({
  review,
  feature,
  onTopAt,
}: StoryPlanNewFeatureRowProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      nativeID={storyPlanFeatureTarget(feature.id)}
      onLayout={onTopAt ? (e) => onTopAt(e.nativeEvent.layout.y) : undefined}
      style={{
        borderBottomWidth: 1,
        borderBottomColor: theme.border.subtle,
        backgroundColor: status.review.softBg,
        ...storyPlanFlashStyle(review.flash, storyPlanFeatureTarget(feature.id), theme),
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 12,
          paddingVertical: 10,
        }}
      >
        <View style={{ alignItems: 'center', gap: 6 }}>
          <View
            style={{
              minWidth: 24,
              height: 24,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: theme.border.default,
              backgroundColor: theme.surface.raised,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: 6,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.secondary }}>
              {feature.index}
            </Text>
          </View>
          <ToneBadge tone="review" label={STORY_PLAN_REVIEW_COPY.newStatus} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <Text
              numberOfLines={1}
              style={{
                flexShrink: 1,
                fontSize: 14,
                fontWeight: '500',
                color: theme.text.primary,
                ...storyPlanTitleStyle(review, feature.id, theme),
              }}
            >
              {feature.title}
            </Text>
            <StoryPlanFeatureMark review={review} featureId={feature.id} />
          </View>
          {feature.description ? (
            <Text numberOfLines={2} style={{ fontSize: 12, color: theme.text.muted }}>
              {feature.description}
            </Text>
          ) : null}
        </View>
      </View>
      <StoryPlanFeatureReview review={review} featureId={feature.id} />
    </View>
  )
}
