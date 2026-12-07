import type { WorkScope } from 'thefactory-tools/types'
import { useMemo, useState, type ReactNode } from 'react'

import {
  OWNER_TOOLS_COPY,
  OWNER_TOOLS_RECENT_RUNS,
  groupToolsRunListRequest,
  processRunAttentionSections,
  splitProcessRunsByCurrent,
  toolsFileLanguage,
  useAppSettings,
  useOwnerTools,
  useProcessRuns,
  useProcessStopClock,
  useToolsFile,
  useToolsFiles,
  useToolsStories,
  type BadgeColor,
  type OwnerToolsSide,
  type ProcessRun,
  type ToolsOwner,
} from '../../headless'
import { IconBranch, IconWrench } from '../icons'
import { Input } from '../primitives/Input'
import SegmentedControl from '../primitives/SegmentedControl'
import Code from '../compound/Code'
import FilePaneHeader from '../compound/files/FilePaneHeader'
import FileTree from '../compound/files/FileTree'
import ToolsStoryList, { type ToolsStoryListItem } from '../compound/ownerTools/ToolsStoryList'
import { ProcessRunList, RunSection } from './ProcessRunsView'

export type OwnerToolsTabProps = {
  /** "Acme web Tools" / "Acme group tools". */
  label: string
  /** Once something was saved in the owner's tools. Without them the tab is the agent tools alone. */
  hasTools: boolean
  side: OwnerToolsSide
  onSideChange: (side: OwnerToolsSide) => void
  /** The owner's side: its tools to browse and read, and their work. */
  owner: ReactNode
  /** The agent tool runner, as the tab shows it today. */
  agentTools: ReactNode
}

/**
 * The Tools tab of a project or a group. Once the owner has tools, a switch
 * on top picks between them and the agent tools; before, it is the agent
 * tools alone, exactly as it was.
 */
export function OwnerToolsTab({
  label,
  hasTools,
  side,
  onSideChange,
  owner,
  agentTools,
}: OwnerToolsTabProps) {
  if (!hasTools) return <>{agentTools}</>
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 border-b border-(--border-subtle) px-4 py-2.5">
        <IconWrench className="size-4 shrink-0" />
        <SegmentedControl
          size="sm"
          ariaLabel={OWNER_TOOLS_COPY.switchLabel}
          value={side}
          onChange={(value) => onSideChange(value === 'agent' ? 'agent' : 'owner')}
          options={[
            { value: 'owner', label },
            { value: 'agent', label: OWNER_TOOLS_COPY.agentTools },
          ]}
        />
      </div>
      <div className="flex min-h-0 flex-1 flex-col">{side === 'owner' ? owner : agentTools}</div>
    </div>
  )
}

export type OwnerToolsPanelProps = {
  /** The owner's own tools files. */
  files: readonly { relativePath: string }[]
  filesLoaded: boolean
  selectedPath: string | undefined
  onSelectFile: (path: string) => void
  /** The file open, once read. */
  file: { path: string; content: string } | undefined
  fileError?: string
  stories: readonly ToolsStoryListItem[]
  runs: readonly ProcessRun[]
  /** The clock the runs' stops are read against. */
  now: number
  /** Where the tools push, once connected. */
  remoteUrl: string | undefined
  /** The colour a waiting run's count is drawn in, as the person set it. */
  badgeColor?: BadgeColor
  onOpenStory?: (storyId: string) => void
  onSelectRun?: (runId: string, scope: WorkScope) => void
  /** Open the owner's Settings at its tools section. */
  onOpenRemoteSettings?: () => void
}

const HEADING = 'px-2.5 text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)'

/** Where the tools are kept, in one line: local with a way to Settings, or the remote pushed to. */
function RemoteLine({
  remoteUrl,
  onOpenRemoteSettings,
}: Pick<OwnerToolsPanelProps, 'remoteUrl' | 'onOpenRemoteSettings'>) {
  if (remoteUrl) {
    return (
      <span className="flex min-w-0 items-center gap-1.5 text-[12px] text-(--text-secondary)">
        <IconBranch className="size-3.5 shrink-0" />
        <span className="min-w-0 truncate" title={remoteUrl}>
          {remoteUrl}
        </span>
        <span className="shrink-0 text-(--text-muted)">· {OWNER_TOOLS_COPY.pushed}</span>
      </span>
    )
  }
  return (
    <span className="flex items-center gap-2 text-[12px] text-(--text-secondary)">
      {OWNER_TOOLS_COPY.localOnly}
      {onOpenRemoteSettings ? (
        <button
          type="button"
          onClick={onOpenRemoteSettings}
          className="text-(--accent-primary) hover:underline"
        >
          {OWNER_TOOLS_COPY.remoteInSettings}
        </button>
      ) : null}
    </span>
  )
}

/**
 * The owner's side of the Tools tab: where the tools are kept, their files
 * with one open to read, and their recent stories and runs beside.
 */
export function OwnerToolsPanel({
  files,
  filesLoaded,
  selectedPath,
  onSelectFile,
  file,
  fileError,
  stories,
  runs,
  now,
  remoteUrl,
  badgeColor = 'red',
  onOpenStory,
  onSelectRun,
  onOpenRemoteSettings,
}: OwnerToolsPanelProps) {
  const [filter, setFilter] = useState('')
  const [count, setCount] = useState(files.length)
  const [showWork, setShowWork] = useState(false)
  const { current, history } = useMemo(() => splitProcessRunsByCurrent([...runs]), [runs])
  const sections = useMemo(() => processRunAttentionSections(current, now), [current, now])
  const recent = history.slice(0, OWNER_TOOLS_RECENT_RUNS)
  const openRun = onSelectRun ?? (() => undefined)
  return (
    <div className="@container flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-end gap-3 border-b border-(--border-subtle) px-4 py-2">
        <button
          type="button"
          aria-pressed={showWork}
          onClick={() => setShowWork((now) => !now)}
          className="mr-auto text-[12px] text-(--accent-primary) hover:underline @5xl:hidden"
        >
          {showWork ? OWNER_TOOLS_COPY.showFile : OWNER_TOOLS_COPY.showWork}
        </button>
        <RemoteLine
          remoteUrl={remoteUrl}
          {...(onOpenRemoteSettings ? { onOpenRemoteSettings } : {})}
        />
      </div>
      <div className="flex min-h-0 flex-1">
        <aside className="flex w-44 shrink-0 flex-col overflow-hidden border-r border-(--border-subtle) bg-(--surface-base) @5xl:w-56">
          <div className="flex items-center gap-2 px-2 py-2">
            <Input
              placeholder={OWNER_TOOLS_COPY.filterFiles}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              size="sm"
              className="flex-1"
            />
          </div>
          <div className="flex items-center justify-between gap-2 border-b border-(--border-subtle) px-3 py-2">
            <span className="text-xs text-(--text-muted)">
              {filesLoaded ? OWNER_TOOLS_COPY.fileCount(count) : OWNER_TOOLS_COPY.loading}
            </span>
          </div>
          <div className="flex-1 overflow-auto px-1 py-1">
            {filesLoaded && files.length === 0 ? (
              <p className="px-2 py-1.5 text-[12px] text-(--text-muted)">
                {OWNER_TOOLS_COPY.noFiles}
              </p>
            ) : (
              <FileTree
                files={[...files]}
                selectedPath={selectedPath ?? null}
                query={filter}
                defaultExpandedDepth={2}
                onSelectFile={onSelectFile}
                onVisibleCountChange={setCount}
              />
            )}
          </div>
        </aside>
        <section
          className={`min-w-0 flex-1 flex-col overflow-hidden ${showWork ? 'hidden @5xl:flex' : 'flex'}`}
        >
          {file ? (
            <>
              <FilePaneHeader path={file.path} size={file.content.length} />
              <div className="min-h-0 flex-1 overflow-auto p-3">
                <Code code={file.content} language={toolsFileLanguage(file.path)} />
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-6 text-[12.5px] text-(--text-muted)">
              {fileError ?? OWNER_TOOLS_COPY.pickFile}
            </div>
          )}
        </section>
        <aside
          className={`flex-col gap-3 overflow-auto border-l border-(--border-subtle) py-3 @5xl:flex @5xl:w-64 @5xl:flex-none @6xl:w-72 ${
            showWork ? 'flex min-w-0 flex-1' : 'hidden'
          }`}
        >
          <div className="flex flex-col gap-1">
            <span className={HEADING}>{OWNER_TOOLS_COPY.stories}</span>
            <ToolsStoryList
              stories={stories}
              empty={OWNER_TOOLS_COPY.noStories}
              {...(onOpenStory ? { onOpenStory } : {})}
            />
          </div>
          <div className="flex flex-col gap-1 px-1">
            <span className={`${HEADING} px-1.5`}>{OWNER_TOOLS_COPY.runs}</span>
            {sections.length === 0 && recent.length === 0 ? (
              <p className="px-2.5 py-1 text-[12px] text-(--text-muted)">
                {OWNER_TOOLS_COPY.noRuns}
              </p>
            ) : null}
            {sections.map((section) => (
              <RunSection
                key={section.id}
                section={section}
                badgeColor={badgeColor}
                now={now}
                stopNow={now}
                chatNews={NO_NEWS}
                selectedRunId={undefined}
                onSelectRun={openRun}
              />
            ))}
            {recent.length > 0 ? (
              <section aria-label={OWNER_TOOLS_COPY.recent} className="flex flex-col gap-0.5">
                <span className="px-2.5 pt-1 pb-0.5 text-[11.5px] font-semibold text-(--text-secondary)">
                  {OWNER_TOOLS_COPY.recent}
                </span>
                <ProcessRunList
                  runs={recent}
                  now={now}
                  stopNow={now}
                  chatNews={NO_NEWS}
                  selectedRunId={undefined}
                  onSelectRun={openRun}
                />
              </section>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  )
}

const NO_NEWS = new Map()

export type OwnerToolsTabConnectedProps = {
  /** The project or group whose Tools tab this is. */
  owner: ToolsOwner
  /** The agent tool runner, as the tab shows it today. */
  agentTools: ReactNode
  /** Open one of the tools' stories, inside the owner. */
  onOpenStory?: (toolsProjectId: string, storyId: string) => void
  /** Open one of the tools' runs, inside the owner. */
  onSelectRun?: (runId: string, scope: WorkScope) => void
  /** Open the owner's Settings at its tools section. */
  onOpenRemoteSettings?: () => void
}

/**
 * The Tools tab of a project or a group, read from the backend: the owner's
 * tools once they exist, beside the agent tools the host renders.
 */
export default function OwnerToolsTabConnected({
  owner,
  agentTools,
  onOpenStory,
  onSelectRun,
  onOpenRemoteSettings,
}: OwnerToolsTabConnectedProps) {
  const { toolsProject, label, remoteUrl } = useOwnerTools(owner)
  const [side, setSide] = useState<OwnerToolsSide>('owner')
  const [selectedPath, setSelectedPath] = useState<string | undefined>(undefined)
  const shown = toolsProject && side === 'owner' ? owner : undefined
  const { roots, isLoaded } = useToolsFiles(shown)
  const own = roots.find((root) => root.toolsProjectId === toolsProject?.id)
  const { file, error } = useToolsFile(shown, selectedPath)
  const { stories } = useToolsStories(shown ? toolsProject?.id : undefined)
  const request = useMemo(
    () => groupToolsRunListRequest(shown ? toolsProject?.id : undefined),
    [shown, toolsProject?.id],
  )
  const { runs } = useProcessRuns(request)
  const now = useProcessStopClock()
  const badgeColor = useAppSettings().settings.notifications.badgeColors.processes
  const ownScope = useMemo(
    (): WorkScope =>
      'projectId' in owner
        ? { kind: 'project', projectId: owner.projectId }
        : { kind: 'group', groupId: owner.groupId },
    [owner],
  )
  return (
    <OwnerToolsTab
      label={label}
      hasTools={toolsProject !== undefined}
      side={side}
      onSideChange={setSide}
      agentTools={agentTools}
      owner={
        <OwnerToolsPanel
          files={own?.files ?? []}
          filesLoaded={isLoaded}
          selectedPath={selectedPath}
          onSelectFile={setSelectedPath}
          file={file}
          {...(error ? { fileError: error } : {})}
          stories={stories}
          runs={runs}
          now={now}
          remoteUrl={remoteUrl}
          badgeColor={badgeColor}
          {...(onOpenStory && toolsProject
            ? { onOpenStory: (storyId: string) => onOpenStory(toolsProject.id, storyId) }
            : {})}
          {...(onSelectRun ? { onSelectRun: (runId: string) => onSelectRun(runId, ownScope) } : {})}
          {...(onOpenRemoteSettings ? { onOpenRemoteSettings } : {})}
        />
      }
    />
  )
}
