import {
  DependencyBulletBase,
  FeatureCard,
  StoryCard,
  renderToolPreview,
  type ToolPreviewHooks,
} from 'thefactory-ui/web'
import type { StoryStatus } from 'thefactory-ui/headless'
import type { Scene } from '../showcase/types'
import {
  READ_RANGES_ARGS,
  READ_RANGES_RESULT,
  STORY_WRITE_CALLS,
  listedFeature,
  storyBulletOf,
  storyListOf,
  type StoryWriteCall,
} from './storyWriteCardFixtures'
import { GREP_FILES_CALLS, type GrepFilesCall } from './grepFilesCardFixtures'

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
    renderStoryBullet: (storyId) => <DependencyBulletBase resolved={storyBulletOf(storyId)} />,
    renderFeatureCard: (story, feature) => {
      const stored = call.noHostCard ? undefined : listedFeature(call, story.id, feature.id)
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
    <div className="w-[560px] max-w-full p-4">
      {renderToolPreview({
        toolCall: { toolCallId: call.id, name: call.name, arguments: call.args },
        result: call.result,
        resultType: call.resultType ?? 'success',
        hooks: hooksFor(call),
      })}
    </div>
  )
}

function ReadRangesPreview() {
  return (
    <div className="w-[560px] max-w-full p-4">
      {renderToolPreview({
        toolCall: {
          toolCallId: 'read-ranges',
          name: 'readFileRanges',
          arguments: READ_RANGES_ARGS,
        },
        result: READ_RANGES_RESULT,
        resultType: 'success',
      })}
    </div>
  )
}

function GrepFilesPreview({ call }: { call: GrepFilesCall }) {
  return (
    <div className="w-[560px] max-w-full p-4">
      {renderToolPreview({
        toolCall: { toolCallId: call.id, name: 'grepFiles', arguments: call.args },
        result: call.result,
        resultType: 'success',
      })}
    </div>
  )
}

export const STORY_WRITE_CARD_SCENES: Scene[] = [
  {
    id: 'story-write-cards',
    title: 'Story write cards',
    component:
      'renderToolPreview (addStory, addFeature, updateStory, updateFeature, reorderFeature)',
    group: 'Chat',
    description:
      "A story write's card in the chat, from the short answer writes give now and from the whole story older chats stored.",
    states: STORY_WRITE_CALLS.map((call) => ({
      id: call.id,
      title: call.title,
      description: call.description,
      render: () => <StoryWritePreview call={call} />,
    })),
  },
  {
    id: 'read-file-ranges-card',
    title: 'Read file ranges card',
    component: 'renderToolPreview (readFileRanges)',
    group: 'Chat',
    description:
      'Each read names its lines; an open start reads from line 1, an open end to the end.',
    states: [
      {
        id: 'open-ended',
        title: 'Closed and open-ended reads',
        render: () => <ReadRangesPreview />,
      },
    ],
  },
  {
    id: 'grep-files-card',
    title: 'Grep files card',
    component: 'renderToolPreview (grepFiles)',
    group: 'Chat',
    description:
      'Each query names its pattern and path and counts its matches; the matching lines show under the file they are in.',
    states: GREP_FILES_CALLS.map((call) => ({
      id: call.id,
      title: call.title,
      description: call.description,
      render: () => <GrepFilesPreview call={call} />,
    })),
  },
]
