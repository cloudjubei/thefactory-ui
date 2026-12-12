import { useMemo, useState, type ReactNode } from 'react'

import {
  groupStoryFormFor,
  groupStoryTicketChips,
  groupStoryTicketRefs,
  useGroupProjectStories,
  useGroupStories,
  useGroupStory,
  useGroupStoryRun,
  useGroupStoryListFilter,
  useGroupStoryRunPreview,
  useGroupTicketStatuses,
  useOwnerTools,
  useToolsStories,
  type GroupStoryMemberProject,
  type GroupStoryRunBody,
  type GroupStoryView,
  type LaunchModelChipSlot,
} from '../../../headless'
import Alert from '../../primitives/Alert'
import ToolsStoryList, { type ToolsStoryListItem } from '../ownerTools/ToolsStoryList'
import GroupStoriesList from './GroupStoriesList'
import { GroupStoryBackButton } from './GroupStoryBits'
import { GroupStoryFormDialog } from './GroupStoryForm'
import GroupStoryPage from './GroupStoryPage'
import GroupStoryRunDialog, { type GroupStoryRunStarted } from './GroupStoryRunDialog'

type RunTarget = { groupId: string; groupStoryId: string; title: string }

function RunDialogConnected({
  target,
  onClose,
  run,
  renderModelChip,
  onOpenRun,
}: {
  target: RunTarget | undefined
  onClose: () => void
  run: (groupStoryId: string, body: GroupStoryRunBody) => Promise<GroupStoryRunStarted>
  renderModelChip?: (picked: LaunchModelChipSlot) => ReactNode
  onOpenRun: (groupRunId: string) => void
}) {
  const preview = useGroupStoryRunPreview(
    target?.groupId,
    target?.groupStoryId,
    target !== undefined,
  )
  return (
    <GroupStoryRunDialog
      isOpen={target !== undefined}
      onClose={onClose}
      title={target?.title ?? ''}
      {...(target?.groupId ? { groupId: target.groupId } : {})}
      preview={preview.preview}
      previewLoading={preview.loading}
      {...(preview.error ? { previewError: preview.error } : {})}
      basePicks={preview.basePicks}
      onPickBase={preview.pickBase}
      {...(preview.featureProcessPick ? { featureProcessPick: preview.featureProcessPick } : {})}
      onPickFeatureProcess={preview.pickFeatureProcess}
      {...(renderModelChip ? { renderModelChip } : {})}
      onStart={(body) => run(target!.groupStoryId, body)}
      onOpenRun={onOpenRun}
    />
  )
}

function useMemberStories(members: readonly GroupStoryMemberProject[], open: boolean) {
  const ids = useMemo(() => (open ? members.map((m) => m.id) : []), [members, open])
  return useGroupProjectStories(ids)
}

export type GroupStoriesScreenProps = {
  groupId: string
  /** The group's projects, in its order — the projects a group story's parts come from. */
  members: readonly GroupStoryMemberProject[]
  onOpenStory: (groupStoryId: string) => void
  onOpenRun: (groupRunId: string) => void
  renderModelChip?: (picked: LaunchModelChipSlot) => ReactNode
  /** Beside New group story: the supervisor's button. */
  headerAction?: ReactNode
  /** After a row's title: its queue chip. */
  renderRowChip?: (story: GroupStoryView) => ReactNode
  /** Open a story of the group's tools, inside the group. */
  onOpenToolsStory?: (toolsProjectId: string, storyId: string) => void
}

/** The group tools' stories, under the group stories, each wearing the tools chip. */
export function GroupToolsStories({
  groupId,
  onOpenToolsStory,
}: {
  groupId: string
  onOpenToolsStory?: (toolsProjectId: string, storyId: string) => void
}) {
  const owner = useMemo(() => ({ groupId }), [groupId])
  const { toolsProject, label } = useOwnerTools(owner)
  const { stories } = useToolsStories(toolsProject?.id)
  if (!toolsProject || stories.length === 0) return null
  return (
    <GroupToolsStoriesSection
      label={label}
      stories={stories}
      {...(onOpenToolsStory
        ? { onOpenStory: (storyId: string) => onOpenToolsStory(toolsProject.id, storyId) }
        : {})}
    />
  )
}

/** The group tools' stories as the Stories tab draws them under the group stories. */
export function GroupToolsStoriesSection({
  label,
  stories,
  onOpenStory,
}: {
  label: string
  stories: readonly ToolsStoryListItem[]
  onOpenStory?: (storyId: string) => void
}) {
  return (
    <section aria-label={label} className="shrink-0 border-t border-(--border-subtle) px-2 py-2">
      <ToolsStoryList stories={stories} label={label} {...(onOpenStory ? { onOpenStory } : {})} />
    </section>
  )
}

/** A group's Stories tab: its group stories, a new one, and Run from a row. */
export function GroupStoriesScreen({
  groupId,
  members,
  onOpenStory,
  onOpenRun,
  renderModelChip,
  headerAction,
  renderRowChip,
  onOpenToolsStory,
}: GroupStoriesScreenProps) {
  const { stories, isLoaded, loadError, createStory, refresh } = useGroupStories(groupId)
  const ticketStatuses = useGroupTicketStatuses(groupId)
  const [creating, setCreating] = useState(false)
  const [runTarget, setRunTarget] = useState<RunTarget>()
  const storiesByProject = useMemberStories(members, creating)
  const runner = useGroupStoryRun(groupId, runTarget?.groupStoryId, refresh)
  const initialForm = useMemo(() => groupStoryFormFor(members), [members])
  const [filter, changeFilter] = useGroupStoryListFilter(groupId)

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto">
      {loadError ? <Alert variant="error">{loadError.message}</Alert> : null}
      <GroupStoriesList
        stories={stories}
        filter={filter}
        onFilterChange={changeFilter}
        loading={!isLoaded}
        ticketStatuses={ticketStatuses}
        {...(headerAction ? { headerAction } : {})}
        {...(renderRowChip ? { renderRowChip } : {})}
        onOpenStory={onOpenStory}
        onOpenRun={onOpenRun}
        onNew={() => setCreating(true)}
        onRun={(id) => {
          const story = stories.find((s) => s.id === id)
          if (story) setRunTarget({ groupId, groupStoryId: id, title: story.title })
        }}
      />
      <GroupToolsStories groupId={groupId} {...(onOpenToolsStory ? { onOpenToolsStory } : {})} />
      <GroupStoryFormDialog
        isOpen={creating}
        onClose={() => setCreating(false)}
        mode="new"
        initialForm={initialForm}
        storiesByProject={storiesByProject}
        onSave={async (body) => {
          const created = await createStory(body)
          onOpenStory(created.id)
        }}
      />
      <RunDialogConnected
        target={runTarget}
        onClose={() => setRunTarget(undefined)}
        run={(_id, body) => runner.run(body)}
        {...(renderModelChip ? { renderModelChip } : {})}
        onOpenRun={onOpenRun}
      />
    </div>
  )
}

export type GroupStoryScreenProps = {
  groupId: string
  groupStoryId: string
  members: readonly GroupStoryMemberProject[]
  onOpenPartStory: (projectId: string, storyId: string) => void
  onOpenRun: (groupRunId: string) => void
  /** Open one story's run in its project: a part's planning run, from the group's plan gate. */
  onOpenLegRun: (runId: string, projectId: string) => void
  /** After it was deleted — back to the group's Stories. */
  onDeleted: () => void
  /** Back to the group's Stories from the header; no back button when unset. */
  onBack?: () => void
  renderModelChip?: (picked: LaunchModelChipSlot) => ReactNode
  /** Open the group story's chat from the header; no Chat button when unset. */
  onOpenChat?: () => void
}

/** One group story's page, with its Edit and Run dialogs. */
export function GroupStoryScreen({
  groupId,
  groupStoryId,
  members,
  onOpenPartStory,
  onOpenRun,
  onOpenLegRun,
  onDeleted,
  onBack,
  renderModelChip,
  onOpenChat,
}: GroupStoryScreenProps) {
  const { story, isLoaded, loadError, updateStory, deleteStory, run } = useGroupStory(
    groupId,
    groupStoryId,
  )
  const [editing, setEditing] = useState(false)
  const [running, setRunning] = useState(false)
  const storiesByProject = useMemberStories(members, editing)
  const initialForm = useMemo(() => groupStoryFormFor(members, story), [members, story])
  const statuses = useGroupTicketStatuses(
    story && groupStoryTicketRefs(story).length > 0 ? groupId : undefined,
  )
  const tickets = story ? groupStoryTicketChips(story, statuses) : []

  if (loadError || !isLoaded || !story) {
    return (
      <div className="flex flex-col gap-2 p-4">
        {onBack ? (
          <div>
            <GroupStoryBackButton onBack={onBack} />
          </div>
        ) : null}
        {loadError ? (
          <Alert variant="error">{loadError.message}</Alert>
        ) : !isLoaded ? (
          <div className="text-sm text-(--text-secondary)">Loading…</div>
        ) : (
          <Alert variant="error">This group story no longer exists.</Alert>
        )}
      </div>
    )
  }

  return (
    <>
      <GroupStoryPage
        story={story}
        onRun={() => setRunning(true)}
        onOpenRun={onOpenRun}
        onOpenLegRun={onOpenLegRun}
        onEdit={() => setEditing(true)}
        onDelete={async () => {
          await deleteStory(story.id)
          onDeleted()
        }}
        onOpenPartStory={onOpenPartStory}
        {...(onBack ? { onBack } : {})}
        {...(tickets.length > 0 ? { tickets } : {})}
        {...(onOpenChat ? { onOpenChat } : {})}
      />
      <GroupStoryFormDialog
        isOpen={editing}
        onClose={() => setEditing(false)}
        mode="edit"
        initialForm={initialForm}
        storiesByProject={storiesByProject}
        onSave={async (body) => {
          await updateStory(story.id, body)
        }}
      />
      <RunDialogConnected
        target={running ? { groupId, groupStoryId, title: story.title } : undefined}
        onClose={() => setRunning(false)}
        run={(_id, body) => run(body)}
        {...(renderModelChip ? { renderModelChip } : {})}
        onOpenRun={onOpenRun}
      />
    </>
  )
}
