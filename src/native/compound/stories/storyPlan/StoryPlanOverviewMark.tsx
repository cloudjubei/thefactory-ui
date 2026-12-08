import { Pressable, Text } from 'react-native'

import { STORY_PLAN_OVERVIEW_TARGET, type StoryPlanReview } from '../../../../headless'
import { nativeRadii } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { storyPlanFlashStyle } from './storyPlanRow'

export type StoryPlanOverviewMarkProps = {
  review: Pick<StoryPlanReview, 'view' | 'overviewOpen' | 'toggleOverview' | 'flash'>
}

/** Native peer of the web `StoryPlanOverviewMark`. */
export default function StoryPlanOverviewMark({ review }: StoryPlanOverviewMarkProps) {
  const { theme, status } = useNativeTheme()
  const overview = review.view?.overview
  if (!overview) return null
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={overview.markLabel}
      accessibilityState={{ expanded: review.overviewOpen }}
      onPress={review.toggleOverview}
      style={{
        borderRadius: nativeRadii[2],
        borderWidth: 1,
        borderColor: status.review.softBorder,
        backgroundColor: status.review.softBg,
        paddingHorizontal: 8,
        paddingVertical: 1,
        ...storyPlanFlashStyle(review.flash, STORY_PLAN_OVERVIEW_TARGET, theme),
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: '600', color: status.review.softFg }}>
        {overview.markLabel}
      </Text>
    </Pressable>
  )
}
