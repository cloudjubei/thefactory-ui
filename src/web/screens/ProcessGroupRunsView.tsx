import { useCallback, useMemo, useState, type ReactNode } from 'react'
import type { WorkScope } from 'thefactory-tools/types'

import {
  groupToolsRunListRequest,
  processRunAttentionSections,
  processGroupCardView,
  useOwnerTools,
  useProcessGroupRuns,
  useProcessRuns,
  useProcessStopClock,
  useAppSettings,
  type ProcessGroupRun,
  type ProcessNodeRunRef,
  type RunModelChipSlot,
  type ProcessStatusTone,
} from '../../headless'
import type { ChatContext } from '../../headless/api'
import SegmentedControl from '../primitives/SegmentedControl'
import { IconChevronLeft, IconWorkflow } from '../icons'
import ProcessGroupPipeline from '../compound/process/ProcessGroupPipeline'
import ProcessPipeline from '../compound/process/ProcessPipeline'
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
}

type Mode = 'current' | 'history'

/**
 * A group's runs across its projects: a Current / History list beside the
 * selected group run's pipeline. A project's own pipeline opens in place, one
 * level down, with the way back to its group run.
 */
export default function ProcessGroupRunsView({
  groupId,
  selectedGroupRunId,
  onSelectGroupRun,
  onOpenAgentRun,
  renderAgentRun,
  onOpenChat,
  renderChat,
  renderModelChip,
  narrow = false,
  launch,
  onOpenRun,
}: ProcessGroupRunsViewProps) {
  const { isLoaded, current, history } = useProcessGroupRuns(groupId)
  const [toolsRunId, setToolsRunId] = useState<string | undefined>(undefined)
  const selectedIsHistory = history.some((r) => r.id === selectedGroupRunId)
  const [pickedMode, setMode] = useState<Mode | undefined>(undefined)
  const mode: Mode = pickedMode ?? (selectedIsHistory ? 'history' : 'current')
  const rows = mode === 'current' ? current : history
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
        {!isLoaded ? (
          <p className="px-2 py-3 text-[12px] text-(--text-muted)">Loading group runs…</p>
        ) : rows.length === 0 ? (
          <p className="px-2 py-3 text-[12px] text-(--text-muted)">
            {mode === 'current'
              ? 'No work is running across this group. Ask its chat to start some.'
              : 'No finished group runs yet.'}
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {rows.map((group) => (
              <li key={group.id}>
                <GroupRunRow
                  group={group}
                  selected={!toolsRunId && group.id === selectedGroupRunId}
                  onClick={() => {
                    setToolsRunId(undefined)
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
          selectedRunId={toolsRunId}
          onSelectRun={setToolsRunId}
          {...(onOpenChat ? { onOpenChat } : {})}
        />
      </div>
    </div>
  )

  const toolsDetail = toolsRunId ? (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col">
      {narrow ? (
        <div className="flex items-center gap-2 border-b border-(--border-subtle) px-3 py-2">
          <button
            type="button"
            onClick={() => setToolsRunId(undefined)}
            className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-[12px] text-(--text-secondary) hover:bg-(--surface-hover) hover:text-(--text-primary)"
          >
            <IconChevronLeft className="h-3.5 w-3.5" />
            Group runs
          </button>
        </div>
      ) : null}
      <div className="min-h-0 flex-1">
        <ProcessPipeline
          key={toolsRunId}
          runId={toolsRunId}
          {...(onOpenAgentRun ? { onOpenAgentRun } : {})}
          {...(renderAgentRun ? { renderAgentRun } : {})}
          {...(onOpenChat ? { onOpenChat } : {})}
          {...(renderChat ? { renderChat } : {})}
          {...(renderModelChip ? { renderModelChip } : {})}
          onOpenRun={(runId) => setToolsRunId(runId)}
          narrow={narrow}
        />
      </div>
    </div>
  ) : null

  const detail =
    toolsDetail ??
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
            />
          </div>
        </div>
      ) : (
        <div className="h-full min-h-0 min-w-0 flex-1">
          <ProcessGroupPipeline
            key={selectedGroupRunId}
            groupRunId={selectedGroupRunId}
            onOpenLegRun={(runId) => setOpenLeg({ groupRunId: selectedGroupRunId, runId })}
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
          />
        </div>
      )
    ) : (
      <div className="flex h-full min-h-0 flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
        <IconWorkflow className="h-8 w-8 text-(--text-muted)" />
        <p className="text-[13px] font-medium text-(--text-primary)">Pick a group run to watch</p>
        <p className="max-w-[42ch] text-[12px] text-(--text-secondary)">
          A group run carries one piece of work across several of this group’s projects. Its chat
          starts one when you approve it.
        </p>
      </div>
    ))

  if (narrow)
    return selectedGroupRunId || toolsRunId ? (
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

const NO_NEWS = new Map()
