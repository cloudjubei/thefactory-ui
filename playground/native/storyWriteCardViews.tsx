import { View } from 'react-native'
import type { StoryStatus } from 'thefactory-ui/headless'
import { FeatureCard } from '../../src/native/compound/FeatureCard'
import { StoryCard } from '../../src/native/compound/StoryCard'
import {
  renderToolPreviewNative,
  type ToolPreviewHooks,
} from '../../src/native/compound/chat/toolPreviews/renderToolPreviewNative'
import {
  READ_RANGES_ARGS,
  READ_RANGES_RESULT,
  STORY_WRITE_CALLS,
  listedFeature,
  storyListOf,
  type StoryWriteCall,
} from '../scenes/storyWriteCardFixtures'
import type { NativeView } from './views'

function hooksFor(call: StoryWriteCall): ToolPreviewHooks {
  const listed = storyListOf(call)
  return {
    getStory: (id) => (listed?.id === id ? listed : undefined),
    getFeature: (storyId, featureId) => listedFeature(call, storyId, featureId),
    renderStoryCard: (story) => (
      <StoryCard
        story={{
          id: story.id,
          title: story.title ?? story.id,
          ...(story.description ? { description: story.description } : {}),
          status: (story.status ?? 'pending') as StoryStatus,
        }}
      />
    ),
    renderFeatureCard: (story, feature) => {
      const stored = listedFeature(call, story.id, feature.id)
      if (!stored) return null
      return (
        <FeatureCard
          feature={{
            id: stored.id,
            title: stored.title,
            ...(stored.description ? { description: stored.description } : {}),
            status: stored.status,
          }}
        />
      )
    },
  }
}

function StoryWritePreview({ call }: { call: StoryWriteCall }) {
  return (
    <View style={{ padding: 16, maxWidth: 390 }}>
      {renderToolPreviewNative({
        toolCall: { toolCallId: call.id, name: call.name, arguments: call.args },
        result: call.result,
        resultType: 'success',
        hooks: hooksFor(call),
      })}
    </View>
  )
}

function ReadRangesPreview() {
  return (
    <View style={{ padding: 16, maxWidth: 390 }}>
      {renderToolPreviewNative({
        toolCall: {
          toolCallId: 'read-ranges',
          name: 'readFileRanges',
          arguments: READ_RANGES_ARGS,
        },
        result: READ_RANGES_RESULT,
        resultType: 'success',
      })}
    </View>
  )
}

/**
 * A story write's card on mobile, the same calls as the web scene:
 * `?view=story-write-cards&state=<call id>`, and `?view=read-file-ranges-card`.
 */
export const STORY_WRITE_CARD_VIEWS: NativeView[] = [
  {
    id: 'story-write-cards',
    title: 'Story write cards',
    render: (address) => {
      const call =
        STORY_WRITE_CALLS.find(({ id }) => id === address.get('state')) ?? STORY_WRITE_CALLS[0]
      return <StoryWritePreview call={call} />
    },
  },
  {
    id: 'read-file-ranges-card',
    title: 'Read file ranges card',
    render: () => <ReadRangesPreview />,
  },
]
