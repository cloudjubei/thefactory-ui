import { ScrollView, Text, View } from 'react-native'
import type { Feature } from 'thefactory-tools/types'
import { FilesProvider, type StoryPlanReview } from 'thefactory-ui/headless'
import StoryPlanFeatureMark from '../../src/native/compound/stories/storyPlan/StoryPlanFeatureMark'
import StoryPlanFeatureReview from '../../src/native/compound/stories/storyPlan/StoryPlanFeatureReview'
import StoryPlanHiddenNote from '../../src/native/compound/stories/storyPlan/StoryPlanHiddenNote'
import StoryPlanNewFeatureRow from '../../src/native/compound/stories/storyPlan/StoryPlanNewFeatureRow'
import StoryPlanOverviewMark from '../../src/native/compound/stories/storyPlan/StoryPlanOverviewMark'
import StoryPlanOverviewReview from '../../src/native/compound/stories/storyPlan/StoryPlanOverviewReview'
import StoryPlanStrip from '../../src/native/compound/stories/storyPlan/StoryPlanStrip'
import {
  storyPlanRowStyle,
  storyPlanTitleStyle,
} from '../../src/native/compound/stories/storyPlan/storyPlanRow'
import ToneBadge from '../../src/native/compound/chips/ToneBadge'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { OnFixtures } from '../scenes/onFixtures'
import { useDemoStoryPlanReview, type PlanReviewStart } from '../scenes/storyPlanReviewDemo'
import { planReviewFeatures } from '../scenes/storyPlanReviewFixtures'
import type { NativeView } from './views'

const noop = () => {}

/** Each state the web showcase's `story-plan-review` scene has, by its id. */
const STARTS: Record<string, PlanReviewStart> = {
  'waiting-big': { big: true },
  'waiting-small': {},
  'already-built': { built: true },
  'all-features': { big: true, only: false },
  'changed-open': { open: ['tests'] },
  'overview-open': { overviewOpen: true },
  'questions-answered': { answers: 'answered' },
  'own-words': { answers: 'own', ownOpen: ['q-watcher'] },
  'note-open': { noteOpen: true },
  approved: { stage: 'approved' },
  rejected: { stage: 'rejected' },
  'changes-sent': { stage: 'revising' },
  planning: { stage: 'planning' },
}

function Row({
  review,
  feature,
  index,
}: {
  review: StoryPlanReview
  feature: Feature
  index: number
}) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        borderBottomWidth: 1,
        borderBottomColor: theme.border.subtle,
        ...storyPlanRowStyle(review, feature.id, theme),
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 12,
          height: 64,
        }}
      >
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{index}</Text>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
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
            <Text numberOfLines={1} style={{ fontSize: 12, color: theme.text.muted }}>
              {feature.description}
            </Text>
          ) : null}
        </View>
      </View>
      <StoryPlanFeatureReview review={review} featureId={feature.id} />
    </View>
  )
}

/** The mobile story screen as the app lays it out, its plan reviewed in place, over fixed sample data. */
export function StoryScreen({ start }: { start: PlanReviewStart }) {
  const { theme } = useNativeTheme()
  const review = useDemoStoryPlanReview(start)
  const features = planReviewFeatures(!!start.big)
  return (
    <View
      style={{ width: 390, maxWidth: '100%', height: 844, backgroundColor: theme.surface.base }}
    >
      <ScrollView>
        <View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 6 }}>
          <Text style={{ fontSize: 20, fontWeight: '600', color: theme.text.primary }}>
            Ongoing improvements
          </Text>
          {review.waiting ? null : (
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <ToneBadge tone="running" label="Running" />
              <ToneBadge tone="done" label="Ready" />
            </View>
          )}
        </View>
        <StoryPlanStrip review={review} onOpenRun={noop} />
        <View
          style={{
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: theme.border.subtle,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
              Overview
            </Text>
            <StoryPlanOverviewMark review={review} />
          </View>
          <StoryPlanOverviewReview review={review} />
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: 8,
          }}
        >
          <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
            Features
          </Text>
          <StoryPlanHiddenNote review={review} />
        </View>
        {features.map((f, i) =>
          review.shows(f.id, f.status !== 'done') ? (
            <Row key={f.id} review={review} feature={f} index={i + 1} />
          ) : null,
        )}
        {review.view?.newFeatures.map((f) => (
          <StoryPlanNewFeatureRow key={f.id} review={review} feature={f} />
        ))}
      </ScrollView>
    </View>
  )
}

/**
 * The story screen reviewing a story's plan on a phone, in every state the web
 * showcase's `story-plan-review` scene has: `?state=waiting-big|waiting-small|…`.
 */
export const STORY_PLAN_REVIEW_VIEWS: NativeView[] = [
  {
    id: 'story-plan-review',
    title: 'Story screen — reviewing a story’s plan',
    render: (address) => (
      <OnFixtures>
        <FilesProvider>
          <StoryScreen start={STARTS[address.get('state') ?? 'waiting-small'] ?? {}} />
        </FilesProvider>
      </OnFixtures>
    ),
  },
]
