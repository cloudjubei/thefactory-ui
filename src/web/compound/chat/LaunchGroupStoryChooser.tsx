import {
  LAUNCH_GROUP_STORY_COPY,
  LAUNCH_GROUP_STORY_PLANNER_VALUE,
  launchGroupStoryOptions,
  useGroupStories,
} from '../../../headless'
import { NativeSelect } from '../../primitives/NativeSelect'

export type LaunchGroupStoryChooserProps = {
  groupId: string
  /** The steps the run takes as one leg per part of the group story. */
  legSteps: readonly string[]
  picked: string | undefined
  busy?: boolean
  /** A group story, or `undefined` for the run's planning step to write one. */
  onPick: (groupStoryId: string | undefined) => void
}

/**
 * The group story a group's run takes its legs from, on its launch card: the
 * group's group stories with parts, or none for the run's planning step to
 * write — and which steps run once per part. Native
 * peer: `native/compound/chat/LaunchGroupStoryChooser`.
 */
export default function LaunchGroupStoryChooser({
  groupId,
  legSteps,
  picked,
  busy = false,
  onPick,
}: LaunchGroupStoryChooserProps) {
  const { stories } = useGroupStories(groupId)
  const options = launchGroupStoryOptions(stories)
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
        {LAUNCH_GROUP_STORY_COPY.label}
      </span>
      <NativeSelect
        size="sm"
        value={picked ?? LAUNCH_GROUP_STORY_PLANNER_VALUE}
        disabled={busy}
        onChange={(e) =>
          onPick(e.target.value === LAUNCH_GROUP_STORY_PLANNER_VALUE ? undefined : e.target.value)
        }
      >
        <option value={LAUNCH_GROUP_STORY_PLANNER_VALUE}>{LAUNCH_GROUP_STORY_COPY.planner}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label} · {option.detail}
          </option>
        ))}
      </NativeSelect>
      <span className="text-[11px] text-(--text-muted)">
        {LAUNCH_GROUP_STORY_COPY.hint(legSteps)}
      </span>
    </label>
  )
}
