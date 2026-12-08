import type { WorkScope } from 'thefactory-tools/types'
import { useMemo, useState, type ReactNode } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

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
import { nativeSpace } from '../../tokens/native'
import { useNativeTheme } from '../hooks/useNativeTheme'
import { IconBranch, IconWrench } from '../icons'
import SegmentedControl from '../primitives/SegmentedControl'
import Code from '../compound/Code'
import { FilePaneHeader } from '../compound/files/FilePaneHeader'
import FileTree from '../compound/files/FileTree'
import ToolsStoryList, { type ToolsStoryListItem } from '../compound/ownerTools/ToolsStoryList'
import { RunRow, RunSection } from './ProcessRunsView'

export type OwnerToolsTabProps = {
  /** "Acme web Tools" / "Acme group tools". */
  label: string
  /** Once something was saved in the owner's tools. Without them the tab is the agent tools alone. */
  hasTools: boolean
  side: OwnerToolsSide
  onSideChange: (side: OwnerToolsSide) => void
  /** The owner's side: its tools to browse, and their work. */
  owner: ReactNode
  /** The agent tool runner, as the tab shows it today. */
  agentTools: ReactNode
}

/** Native peer of web's `OwnerToolsTab`: the switch, once the owner has tools. */
export function OwnerToolsTab({
  label,
  hasTools,
  side,
  onSideChange,
  owner,
  agentTools,
}: OwnerToolsTabProps) {
  const { theme } = useNativeTheme()
  if (!hasTools) return <>{agentTools}</>
  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: nativeSpace[2],
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderBottomWidth: 1,
          borderBottomColor: theme.border.subtle,
        }}
      >
        <IconWrench size={16} />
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
      </View>
      <View style={{ flex: 1 }}>{side === 'owner' ? owner : agentTools}</View>
    </View>
  )
}

function Heading({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <Text
      style={{
        fontSize: 10,
        fontWeight: '600',
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        color: theme.text.muted,
        paddingHorizontal: 12,
        paddingTop: 12,
        paddingBottom: 4,
      }}
    >
      {children}
    </Text>
  )
}

export type OwnerToolsPanelProps = {
  files: readonly { relativePath: string }[]
  filesLoaded: boolean
  /** Push the file's own screen to read it. */
  onOpenFile: (path: string) => void
  stories: readonly ToolsStoryListItem[]
  runs: readonly ProcessRun[]
  now: number
  remoteUrl: string | undefined
  /** The colour a waiting run's count is drawn in, as the person set it. */
  badgeColor?: BadgeColor
  onOpenStory?: (storyId: string) => void
  onSelectRun?: (runId: string, scope: WorkScope) => void
  /** Open the owner's Settings at its tools section. */
  onOpenRemoteSettings?: () => void
}

/**
 * The owner's side of the Tools tab on a phone: where the tools are kept,
 * their files (a file opens on its own screen), their recent stories and runs.
 */
export function OwnerToolsPanel({
  files,
  filesLoaded,
  onOpenFile,
  stories,
  runs,
  now,
  remoteUrl,
  badgeColor = 'red',
  onOpenStory,
  onSelectRun,
  onOpenRemoteSettings,
}: OwnerToolsPanelProps) {
  const { theme } = useNativeTheme()
  const { current, history } = useMemo(() => splitProcessRunsByCurrent([...runs]), [runs])
  const sections = useMemo(() => processRunAttentionSections(current, now), [current, now])
  const recent = history.slice(0, OWNER_TOOLS_RECENT_RUNS)
  const openRun = onSelectRun ?? (() => undefined)
  const noHome = () => undefined
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: nativeSpace[4] }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: nativeSpace[2],
          paddingHorizontal: 12,
          paddingVertical: 8,
        }}
      >
        {remoteUrl ? (
          <>
            <IconBranch size={14} color={theme.text.secondary} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontSize: 12, color: theme.text.secondary }}>
                {remoteUrl}
              </Text>
              <Text style={{ fontSize: 11, color: theme.text.muted }}>
                {OWNER_TOOLS_COPY.pushed}
              </Text>
            </View>
          </>
        ) : (
          <>
            <Text style={{ flex: 1, fontSize: 12, color: theme.text.secondary }}>
              {OWNER_TOOLS_COPY.localOnly}
            </Text>
            {onOpenRemoteSettings ? (
              <Pressable accessibilityRole="link" onPress={onOpenRemoteSettings} hitSlop={8}>
                <Text style={{ fontSize: 12, color: theme.accent.primary }}>
                  {OWNER_TOOLS_COPY.remoteInSettings}
                </Text>
              </Pressable>
            ) : null}
          </>
        )}
      </View>
      <View style={{ height: 1, backgroundColor: theme.border.subtle }} />
      <Heading>
        {filesLoaded ? OWNER_TOOLS_COPY.fileCount(files.length) : OWNER_TOOLS_COPY.loading}
      </Heading>
      <View style={{ paddingHorizontal: 4 }}>
        {filesLoaded && files.length === 0 ? (
          <Text style={{ paddingHorizontal: 8, fontSize: 12, color: theme.text.muted }}>
            {OWNER_TOOLS_COPY.noFiles}
          </Text>
        ) : (
          <FileTree files={[...files]} defaultExpandedDepth={2} onSelectFile={onOpenFile} />
        )}
      </View>
      <View style={{ height: 1, backgroundColor: theme.border.subtle, marginTop: 8 }} />
      <Heading>{OWNER_TOOLS_COPY.stories}</Heading>
      <ToolsStoryList
        stories={stories}
        empty={OWNER_TOOLS_COPY.noStories}
        {...(onOpenStory ? { onOpenStory } : {})}
      />
      <Heading>{OWNER_TOOLS_COPY.runs}</Heading>
      <View style={{ paddingHorizontal: 4 }}>
        {sections.length === 0 && recent.length === 0 ? (
          <Text style={{ paddingHorizontal: 8, fontSize: 12, color: theme.text.muted }}>
            {OWNER_TOOLS_COPY.noRuns}
          </Text>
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
            homeOf={noHome}
          />
        ))}
        {recent.length > 0 ? (
          <View accessibilityLabel={OWNER_TOOLS_COPY.recent} style={{ gap: 2 }}>
            <Text
              style={{
                paddingHorizontal: nativeSpace[2],
                paddingTop: nativeSpace[1],
                fontSize: 11.5,
                fontWeight: '600',
                color: theme.text.secondary,
              }}
            >
              {OWNER_TOOLS_COPY.recent}
            </Text>
            {recent.map((run) => (
              <RunRow
                key={run.id}
                run={run}
                now={now}
                stopNow={now}
                chatNews={undefined}
                selected={false}
                home={undefined}
                onPress={() => openRun(run.id, run.scope)}
              />
            ))}
          </View>
        ) : null}
      </View>
    </ScrollView>
  )
}

const NO_NEWS = new Map()

export type OwnerToolsFileScreenProps = {
  /** The file, once read. */
  file: { path: string; content: string } | undefined
  error?: string
}

/** One tools file to read, on its own pushed screen. */
export function OwnerToolsFileScreen({ file, error }: OwnerToolsFileScreenProps) {
  const { theme } = useNativeTheme()
  if (!file) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ fontSize: 12.5, color: theme.text.muted }}>
          {error ?? OWNER_TOOLS_COPY.loading}
        </Text>
      </View>
    )
  }
  return (
    <View style={{ flex: 1 }}>
      <FilePaneHeader path={file.path} size={file.content.length} />
      <ScrollView contentContainerStyle={{ padding: nativeSpace[3] }}>
        <Code code={file.content} language={toolsFileLanguage(file.path)} />
      </ScrollView>
    </View>
  )
}

export type OwnerToolsFileScreenConnectedProps = {
  owner: ToolsOwner
  path: string
}

/** The pushed screen of one tools file, read from the backend. */
export function OwnerToolsFileScreenConnected({ owner, path }: OwnerToolsFileScreenConnectedProps) {
  const { file, error } = useToolsFile(owner, path)
  return <OwnerToolsFileScreen file={file} {...(error ? { error } : {})} />
}

export type OwnerToolsTabConnectedProps = {
  /** The project or group whose Tools tab this is. */
  owner: ToolsOwner
  /** The agent tool runner, as the tab shows it today. */
  agentTools: ReactNode
  /** Push a tools file's own screen (`OwnerToolsFileScreenConnected`). */
  onOpenFile: (path: string) => void
  /** Open one of the tools' stories, inside the owner. */
  onOpenStory?: (toolsProjectId: string, storyId: string) => void
  /** Open one of the tools' runs, inside the owner. */
  onSelectRun?: (runId: string, scope: WorkScope) => void
  /** Open the owner's Settings at its tools section. */
  onOpenRemoteSettings?: () => void
}

/** The Tools tab of a project or a group on a phone, read from the backend. */
export default function OwnerToolsTabConnected({
  owner,
  agentTools,
  onOpenFile,
  onOpenStory,
  onSelectRun,
  onOpenRemoteSettings,
}: OwnerToolsTabConnectedProps) {
  const { toolsProject, label, remoteUrl } = useOwnerTools(owner)
  const [side, setSide] = useState<OwnerToolsSide>('owner')
  const shown = toolsProject && side === 'owner' ? owner : undefined
  const { roots, isLoaded } = useToolsFiles(shown)
  const own = roots.find((root) => root.toolsProjectId === toolsProject?.id)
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
          onOpenFile={onOpenFile}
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
