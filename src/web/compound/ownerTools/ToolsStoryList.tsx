import { OWNER_TOOLS_COPY, storyFeatureCounts, type StoryStatus } from '../../../headless'
import type { Feature } from '../../../headless/api'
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

/** The owner's tools stories: each one's status, title and features done, and the tools chip. */
export default function ToolsStoryList({
  stories,
  label,
  onOpenStory,
  empty,
}: ToolsStoryListProps) {
  if (stories.length === 0) {
    return empty ? <p className="px-2.5 py-1 text-[12px] text-(--text-muted)">{empty}</p> : null
  }
  return (
    <ul className="flex flex-col gap-0.5" aria-label={label ?? OWNER_TOOLS_COPY.stories}>
      {stories.map((story) => {
        const counts = storyFeatureCounts(story.features)
        return (
          <li key={story.id}>
            <button
              type="button"
              onClick={() => onOpenStory?.(story.id)}
              disabled={!onOpenStory}
              className="flex w-full min-w-0 items-center gap-2 rounded-md px-2.5 py-1.5 text-left enabled:hover:bg-(--surface-raised)"
            >
              <StatusControl status={story.status} />
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-(--text-primary)">
                {story.title}
              </span>
              {label ? (
                <ProjectChip label={label} tools nonActionable className="shrink-0" />
              ) : null}
              <span className="chips-sub__label shrink-0" title={counts.title}>
                {counts.doneText}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
