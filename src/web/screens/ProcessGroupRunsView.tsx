import { useCallback, useMemo, useState, type ReactNode } from 'react'
import type { WorkScope } from 'thefactory-tools/types'

import {
  groupOwnRunListRequest,
  groupOwnRuns,
  groupToolsRunListRequest,
  processRunAttentionSections,
  processGroupCardView,
  useOwnerTools,
  useProcessGroupRuns,
  useProcessRunChatNews,
  useProcessRuns,
  useProcessStopClock,
  useAppSettings,
  type ProcessGroupRun,
  type ProcessRun,
  type ProcessNodeRunRef,
  type RunModelChipSlot,
  type ProcessStatusTone,
} from '../../headless'
import type { ChatContext } from '../../headless/api'
import SegmentedControl from '../primitives/SegmentedControl'
import { IconChevronLeft, IconWorkflow } from '../icons'
import ProcessGroupPipeline from '../compound/process/ProcessGroupPipeline'
import ProcessPipeline from '../compound/process/ProcessPipeline'
import { useChatsSeen } from '../compound/notifications/chatsSeen'
import { ProcessRunList, RunSection } from './ProcessRunsView'
import ProcessLaunchButton, {
  type ProcessLaunchOffer,
} from '../compound/process/ProcessLaunchButton'

export type ProcessGroupRunsViewProps = {
  /** The group whose group runs to list. */
  groupId: string
  /** The group run whose pipeline fills the detail pane, from the route. */
  selectedGroupRunId?: string
  /** Select a group run — the host navigates to its route. */
  onSelectGroupRun: (groupRunId: string) => void
  /** A project's leaf hands off to its agent-run chat — threaded to its pipeline. */
  onOpenAgentRun?: (ref: ProcessNodeRunRef) => void
  /** Render a leaf's agent-run chat inside a project's pipeline. */
  renderAgentRun?: (ref: ProcessNodeRunRef, onBack: () => void) => ReactNode
  /** Open a chat by its context — threaded to a project's pipeline. */
  onOpenChat?: (context: ChatContext) => void
  /** Open the app of a run's test beside the chat given, for a device it is not served on; without it Open app stays a link. */
  onOpenTestApp?: (context: ChatContext, runId: string) => void
  /** Render a run's own chat in the sidebar docked beside the run. Threaded to the pipeline. */
  renderChat?: (context: ChatContext, onClose: () => void) => ReactNode
  /** Render the host's chooser chip for a run's model. Threaded to the pipeline. */
  renderModelChip?: (slot: RunModelChipSlot) => ReactNode
  /** One pane at a time (small screens). */
  narrow?: boolean
  /** Offer Start a run for the processes the group starts from a form, on the person's agent. */
  launch?: ProcessLaunchOffer
  /** Open a run the group started — the host navigates to its page. */
  onOpenRun?: (runId: string, scope: WorkScope) => void
  /** Open the group's Deployments, from the deploys a sign-off asked for. */
  onOpenDeployments?: () => void
}

type Mode = 'current' | 'history'

/**
 * A group's runs: the runs the group owns itself (a ticket's review, a run
 * started for the group as a whole) above its group runs across its projects,
 * the group tools' runs below, as a Current / History list beside the selected
 * run's pipeline. A run the group owns or its tools' run opens in place; a
 * project's own pipeline opens one level down, with the way back to its group run.
 */
export default function ProcessGroupRunsView({
  groupId,
  selectedGroupRunId,
  onSelectGroupRun,
  onOpenAgentRun,
  renderAgentRun,
  onOpenChat,
  onOpenTestApp,
  renderChat,
  renderModelChip,
  narrow = false,
  launch,
  onOpenRun,
  onOpenDeployments,
}: ProcessGroupRunsViewProps) {
  const { isLoaded, current, history } = useProcessGroupRuns(groupId)
  const ownRequest = useMemo(() => groupOwnRunListRequest(groupId), [groupId])
  const own = useProcessRuns(ownRequest)
  const [inPlaceRunId, setInPlaceRunId] = useState<string | undefined>(undefined)
  const selectedIsHistory = history.some((r) => r.id === selectedGroupRunId)
  const [pickedMode, setMode] = useState<Mode | undefined>(undefined)
  const mode: Mode = pickedMode ?? (selectedIsHistory ? 'history' : 'current')
  const rows = mode === 'current' ? current : history
  const ownRows = useMemo(
    () => groupOwnRuns(mode === 'current' ? own.current : own.history),
    [mode, own.current, own.history],
  )
  const [openLeg, setOpenLeg] = useState<{ groupRunId: string; runId: string } | undefined>(
    undefined,
  )
  const legRunId = openLeg?.groupRunId === selectedGroupRunId ? openLeg?.runId : undefined
  const scope = useMemo((): WorkScope => ({ kind: 'group', groupId }), [groupId])
  const onStarted = useCallback(
    (runId: string, runScope: WorkScope) => onOpenRun?.(runId, runScope),
    [onOpenRun],
  )

  const sidebar = (
    <div
      className="flex h-full min-h-0 flex-col border-r border-(--border-subtle) bg-(--surface-base)"
      style={{ width: narrow ? '100%' : 288 }}
    >
      <div className="flex items-center gap-2 border-b border-(--border-subtle) px-3 py-2.5">
        <SegmentedControl
          size="sm"
          ariaLabel="Show current or finished group runs"
          value={mode}
          onChange={(v) => setMode(v as Mode)}
          options={[
            { value: 'current', label: 'Current' },
            { value: 'history', label: 'History' },
          ]}
          className="flex-1"
        />
        {launch ? <ProcessLaunchButton scope={scope} {...launch} onStarted={onStarted} /> : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        <GroupOwnRuns
          runs={ownRows}
          mode={mode}
          selectedRunId={inPlaceRunId}
          onSelectRun={setInPlaceRunId}
          {...(onOpenChat ? { onOpenChat } : {})}
        />
        {!isLoaded ? (
          <p className="px-2 py-3 text-[12px] text-(--text-muted)">Loading group runs…</p>
        ) : rows.length === 0 ? (
          ownRows.length > 0 ? null : (
            <p className="px-2 py-3 text-[12px] text-(--text-muted)">
              {mode === 'current'
                ? 'No work is running across this group. Ask its chat to start some.'
                : 'No finished group runs yet.'}
            </p>
          )
        ) : (
          <ul className="flex flex-col gap-1">
            {rows.map((group) => (
              <li key={group.id}>
                <GroupRunRow
                  group={group}
                  selected={!inPlaceRunId && group.id === selectedGroupRunId}
                  onClick={() => {
                    setInPlaceRunId(undefined)
                    onSelectGroupRun(group.id)
                  }}
                />
              </li>
            ))}
          </ul>
        )}
        <GroupToolsRuns
          groupId={groupId}
          mode={mode}
          selectedRunId={inPlaceRunId}
          onSelectRun={setInPlaceRunId}
          {...(onOpenChat ? { onOpenChat } : {})}
        />
      </div>
    </div>
  )

  const inPlaceDetail = inPlaceRunId ? (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col">
      {narrow ? (
        <div className="flex items-center gap-2 border-b border-(--border-subtle) px-3 py-2">
          <button
            type="button"
            onClick={() => setInPlaceRunId(undefined)}
            className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-[12px] text-(--text-secondary) hover:bg-(--surface-hover) hover:text-(--text-primary)"
          >
            <IconChevronLeft className="h-3.5 w-3.5" />
            Group runs
          </button>
        </div>
      ) : null}
      <div className="min-h-0 flex-1">
        <ProcessPipeline
          key={inPlaceRunId}
          runId={inPlaceRunId}
          {...(onOpenAgentRun ? { onOpenAgentRun } : {})}
          {...(renderAgentRun ? { renderAgentRun } : {})}
          {...(onOpenChat ? { onOpenChat } : {})}
          {...(renderChat ? { renderChat } : {})}
          {...(renderModelChip ? { renderModelChip } : {})}
          onOpenRun={(runId) => setInPlaceRunId(runId)}
          narrow={narrow}
          {...(onOpenTestApp ? { onOpenTestApp } : {})}
        />
      </div>
    </div>
  ) : null

  const detail =
    inPlaceDetail ??
    (selectedGroupRunId ? (
      legRunId ? (
        <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-2 border-b border-(--border-subtle) px-3 py-2">
            <button
              type="button"
              onClick={() => setOpenLeg(undefined)}
              className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-[12px] text-(--text-secondary) hover:bg-(--surface-hover) hover:text-(--text-primary)"
            >
              <IconChevronLeft className="h-3.5 w-3.5" />
              Group run
            </button>
          </div>
          <div className="min-h-0 flex-1">
            <ProcessPipeline
              key={legRunId}
              runId={legRunId}
              onOpenGroupRun={() => setOpenLeg(undefined)}
              {...(onOpenAgentRun ? { onOpenAgentRun } : {})}
              {...(renderAgentRun ? { renderAgentRun } : {})}
              {...(onOpenChat ? { onOpenChat } : {})}
              {...(renderChat ? { renderChat } : {})}
              {...(renderModelChip ? { renderModelChip } : {})}
              onOpenRun={(runId) => setOpenLeg({ groupRunId: selectedGroupRunId, runId })}
              narrow={narrow}
              {...(onOpenTestApp ? { onOpenTestApp } : {})}
            />
          </div>
        </div>
      ) : (
        <div className="h-full min-h-0 min-w-0 flex-1">
          <ProcessGroupPipeline
            key={selectedGroupRunId}
            groupRunId={selectedGroupRunId}
            onOpenLegRun={(runId) => setOpenLeg({ groupRunId: selectedGroupRunId, runId })}
            {...(onOpenDeployments ? { onOpenDeployments } : {})}
            {...(onOpenChat ? { onOpenChat: (opened) => onOpenChat(opened.context) } : {})}
            {...(renderChat ? { renderChat } : {})}
            {...(renderModelChip ? { renderModelChip } : {})}
            {...(onOpenRun
              ? {
                  onOpenParentRun: (runId: string, groupId: string) =>
                    onOpenRun(runId, { kind: 'group', groupId }),
                }
              : {})}
            narrow={narrow}
            {...(onOpenTestApp ? { onOpenTestApp } : {})}
          />
        </div>
      )
    ) : (
      <div className="flex h-full min-h-0 flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
        <IconWorkflow className="h-8 w-8 text-(--text-muted)" />
        <p className="text-[13px] font-medium text-(--text-primary)">Pick a run to watch</p>
        <p className="max-w-[42ch] text-[12px] text-(--text-secondary)">
          A group run carries one piece of work across several of this group’s projects. Its chat
          starts one when you approve it.
        </p>
      </div>
    ))

  if (narrow)
    return selectedGroupRunId || inPlaceRunId ? (
      <div className="h-full min-h-0">{detail}</div>
    ) : (
      sidebar
    )
  return (
    <div className="flex h-full min-h-0 w-full">
      {sidebar}
      {detail}
    </div>
  )
}

function GroupRunRow({
  group,
  selected,
  onClick,
}: {
  group: ProcessGroupRun
  selected: boolean
  onClick: () => void
}) {
  const view = processGroupCardView(group)
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={selected}
      className={`flex w-full flex-col gap-1 rounded-md border px-2.5 py-2 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-(--accent-primary) ${
        selected
          ? 'border-(--border-strong) bg-(--surface-raised)'
          : 'border-transparent hover:bg-(--surface-raised)'
      }`}
    >
      <span className="flex items-center gap-2">
        <StatusDot tone={view.badge.tone} />
        <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-(--text-primary)">
          {view.title}
        </span>
      </span>
      <span className="flex flex-wrap items-center gap-2 pl-4">
        <span
          className="rounded-full px-1.5 py-px text-[9.5px]"
          style={{
            background: `var(--status-${view.badge.tone}-soft-bg)`,
            color: `var(--status-${view.badge.tone}-soft-fg)`,
          }}
        >
          {view.badge.label}
        </span>
        <span className="min-w-0 flex-1 truncate text-[11px] text-(--text-secondary)">
          {view.sub}
        </span>
      </span>
    </button>
  )
}

function StatusDot({ tone }: { tone: ProcessStatusTone }) {
  return (
    <span
      aria-hidden
      className="h-2 w-2 shrink-0 rounded-full"
      style={{ background: `var(--status-${tone}-bg)` }}
    />
  )
}

/** The group tools' runs, under the group runs, each wearing the tools chip; opened in place. */
function GroupToolsRuns({
  groupId,
  mode,
  selectedRunId,
  onSelectRun,
  onOpenChat,
}: {
  groupId: string
  mode: Mode
  selectedRunId: string | undefined
  onSelectRun: (runId: string) => void
  /** Open a chat by its context — a request a run's stop waits on the person to accept. */
  onOpenChat?: (context: ChatContext) => void
}) {
  const owner = useMemo(() => ({ groupId }), [groupId])
  const { toolsProject, label } = useOwnerTools(owner)
  const request = useMemo(() => groupToolsRunListRequest(toolsProject?.id), [toolsProject?.id])
  const { current, history } = useProcessRuns(request)
  const now = useProcessStopClock()
  const badgeColor = useAppSettings().settings.notifications.badgeColors.processes
  const sections = useMemo(() => processRunAttentionSections(current, now), [current, now])
  const home = useCallback(() => ({ label, tools: true }), [label])
  const open = useCallback((runId: string) => onSelectRun(runId), [onSelectRun])
  if (!toolsProject) return null
  if (mode === 'history') {
    return history.length > 0 ? (
      <div className="mt-2 border-t border-(--border-subtle) pt-2">
        <ProcessRunList
          runs={history}
          now={now}
          stopNow={now}
          chatNews={NO_NEWS}
          selectedRunId={selectedRunId}
          onSelectRun={open}
          homeOf={home}
          {...(onOpenChat ? { onOpenChat } : {})}
        />
      </div>
    ) : null
  }
  return sections.length > 0 ? (
    <div className="mt-2 flex flex-col gap-2 border-t border-(--border-subtle) pt-2">
      {sections.map((section) => (
        <RunSection
          key={section.id}
          section={section}
          badgeColor={badgeColor}
          now={now}
          stopNow={now}
          chatNews={NO_NEWS}
          selectedRunId={selectedRunId}
          onSelectRun={open}
          homeOf={home}
          {...(onOpenChat ? { onOpenChat } : {})}
        />
      ))}
    </div>
  ) : null
}

/**
 * The runs the group owns itself, above its group runs: grouped by what each
 * needs while current, newest first in History; opened in place.
 */
function GroupOwnRuns({
  runs,
  mode,
  selectedRunId,
  onSelectRun,
  onOpenChat,
}: {
  runs: readonly ProcessRun[]
  mode: Mode
  selectedRunId: string | undefined
  onSelectRun: (runId: string) => void
  /** Open a chat by its context — a request a run's stop waits on the person to accept. */
  onOpenChat?: (context: ChatContext) => void
}) {
  const now = useProcessStopClock()
  const chatNews = useProcessRunChatNews(useChatsSeen())
  const badgeColor = useAppSettings().settings.notifications.badgeColors.processes
  const sections = useMemo(
    () => (mode === 'current' ? processRunAttentionSections(runs, now, chatNews) : []),
    [mode, runs, now, chatNews],
  )
  const open = useCallback((runId: string) => onSelectRun(runId), [onSelectRun])
  if (runs.length === 0) return null
  if (mode === 'history') {
    return (
      <div className="mb-2 border-b border-(--border-subtle) pb-2">
        <ProcessRunList
          runs={runs}
          now={now}
          stopNow={now}
          chatNews={chatNews}
          selectedRunId={selectedRunId}
          onSelectRun={open}
          {...(onOpenChat ? { onOpenChat } : {})}
        />
      </div>
    )
  }
  return (
    <div className="mb-2 flex flex-col gap-2 border-b border-(--border-subtle) pb-2">
      {sections.map((section) => (
        <RunSection
          key={section.id}
          section={section}
          badgeColor={badgeColor}
          now={now}
          stopNow={now}
          chatNews={chatNews}
          selectedRunId={selectedRunId}
          onSelectRun={open}
          {...(onOpenChat ? { onOpenChat } : {})}
        />
      ))}
    </div>
  )
}

const NO_NEWS = new Map()
