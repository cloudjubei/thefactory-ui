import { Text, View } from 'react-native'

import { STORY_PLAN_GATE_COPY, type StoryPlanReview } from '../../../../headless'
import { nativeRadii } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import StoryPlanQuestion from './StoryPlanQuestion'

export type StoryPlanOverviewReviewProps = {
  review: Pick<
    StoryPlanReview,
    'view' | 'overviewOpen' | 'answer' | 'isOwnOpen' | 'setOwnOpen' | 'flash'
  >
}

/** Native peer of the web `StoryPlanOverviewReview`. */
export default function StoryPlanOverviewReview({ review }: StoryPlanOverviewReviewProps) {
  const { theme, status } = useNativeTheme()
  const view = review.view
  if (!view) return null
  const spec = review.overviewOpen ? (view.overview?.spec ?? []) : []
  if (spec.length === 0 && view.storyQuestions.length === 0) return null
  return (
    <View style={{ gap: 12, marginTop: 8 }}>
      {spec.length > 0 ? (
        <View
          style={{
            gap: 8,
            paddingHorizontal: 10,
            paddingVertical: 8,
            borderRadius: nativeRadii[2],
            borderWidth: 1,
            borderColor: status.review.softBorder,
            backgroundColor: status.review.softBg,
          }}
        >
          {spec.map((row) => (
            <View key={row.field} style={{ gap: 2 }}>
              <Text style={{ fontSize: 12.5, fontWeight: '600', color: theme.text.primary }}>
                {row.label}
              </Text>
              {row.before !== STORY_PLAN_GATE_COPY.empty ? (
                <Text
                  style={{
                    fontSize: 12.5,
                    color: theme.text.muted,
                    textDecorationLine: 'line-through',
                  }}
                >
                  {row.before}
                </Text>
              ) : null}
              <Text style={{ fontSize: 12.5, color: theme.text.primary }}>{row.after}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {view.storyQuestions.map((q) => (
        <StoryPlanQuestion key={q.id} question={q} review={review} />
      ))}
    </View>
  )
}
