import { Pressable, Text, View } from 'react-native'

import { OWNER_TOOLS_COPY, storyFeatureCounts, type StoryStatus } from '../../../headless'
import type { Feature } from '../../../headless/api'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import ProjectChip from '../chips/ProjectChip'
import StatusControl from '../StatusControl'

/** A tools story as its row reads it. */
export type ToolsStoryListItem = {
  id: string
  title: string
  status: StoryStatus | string
  features?: readonly Pick<Feature, 'status'>[]
}

export type ToolsStoryListProps = {
  stories: readonly ToolsStoryListItem[]
  /** Name the tools on each row, with the wrench: where the rows sit among the owner's own. */
  label?: string
  onOpenStory?: (storyId: string) => void
  /** Said when there are none; nothing is drawn without it. */
  empty?: string
}

/** Native peer of web's `ToolsStoryList`: status, title, the tools chip and features done. */
export default function ToolsStoryList({
  stories,
  label,
  onOpenStory,
  empty,
}: ToolsStoryListProps) {
  const { theme } = useNativeTheme()
  if (stories.length === 0) {
    return empty ? (
      <Text
        style={{ paddingHorizontal: 12, paddingVertical: 4, fontSize: 12, color: theme.text.muted }}
      >
        {empty}
      </Text>
    ) : null
  }
  return (
    <View accessibilityLabel={label ?? OWNER_TOOLS_COPY.stories}>
      {stories.map((story) => {
        const counts = storyFeatureCounts(story.features)
        return (
          <Pressable
            key={story.id}
            accessibilityRole="button"
            disabled={!onOpenStory}
            onPress={() => onOpenStory?.(story.id)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: nativeSpace[2],
              paddingHorizontal: 12,
              paddingVertical: 8,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <StatusControl status={story.status} />
            <Text
              numberOfLines={1}
              style={{ flex: 1, fontSize: 13, fontWeight: '500', color: theme.text.primary }}
            >
              {story.title}
            </Text>
            {label ? <ProjectChip label={label} tools nonActionable /> : null}
            <Text style={{ fontSize: 11.5, color: theme.text.secondary }}>{counts.doneText}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}
