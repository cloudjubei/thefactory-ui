import { Text, View } from 'react-native'

import {
  LAUNCH_GROUP_STORY_COPY,
  LAUNCH_GROUP_STORY_PLANNER_VALUE,
  launchGroupStoryOptions,
  useGroupStories,
} from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'

export type LaunchGroupStoryChooserProps = {
  groupId: string
  /** The steps the run takes as one leg per part of the group story. */
  legSteps: readonly string[]
  picked: string | undefined
  busy?: boolean
  /** A group story, or `undefined` for the run's planning step to write one. */
  onPick: (groupStoryId: string | undefined) => void
}

/** Native peer of web's `LaunchGroupStoryChooser`: the group story a group's run takes its legs from. */
export default function LaunchGroupStoryChooser({
  groupId,
  legSteps,
  picked,
  busy = false,
  onPick,
}: LaunchGroupStoryChooserProps) {
  const { theme } = useNativeTheme()
  const { stories } = useGroupStories(groupId)
  const options = launchGroupStoryOptions(stories)
  return (
    <View style={{ gap: 4 }}>
      <Text
        style={{
          fontSize: 10,
          fontWeight: '600',
          letterSpacing: 0.8,
          textTransform: 'uppercase',
          color: theme.text.muted,
        }}
      >
        {LAUNCH_GROUP_STORY_COPY.label}
      </Text>
      <Select
        value={picked ?? LAUNCH_GROUP_STORY_PLANNER_VALUE}
        onValueChange={(next) => {
          if (!busy) onPick(next === LAUNCH_GROUP_STORY_PLANNER_VALUE ? undefined : next)
        }}
      >
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={LAUNCH_GROUP_STORY_PLANNER_VALUE}>
            {LAUNCH_GROUP_STORY_COPY.planner}
          </SelectItem>
          {options.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {`${option.label} · ${option.detail}`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Text style={{ fontSize: 11, color: theme.text.muted }}>
        {LAUNCH_GROUP_STORY_COPY.hint(legSteps)}
      </Text>
    </View>
  )
}
