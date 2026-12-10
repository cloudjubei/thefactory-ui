import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import type { WorkScope } from 'thefactory-tools/types'

import {
  groupOwnRunListRequest,
  groupOwnRuns,
  groupToolsRunListRequest,
  processGroupCardView,
  processRunAttentionSections,
  useAppSettings,
  useOwnerTools,
  useProcessGroupRuns,
  useProcessRunChatNews,
  useProcessRuns,
  useProcessStopClock,
  type ProcessGroupRun,
  type ProcessRun,
  type ProcessNodeRunRef,
} from '../../headless'
import { nativeRadii, nativeSpace } from '../../tokens/native'
import SegmentedControl from '../primitives/SegmentedControl'
import { useNativeTheme } from '../hooks/useNativeTheme'
import ProcessLaunchRows from '../compound/process/ProcessLaunchRows'
import type { ChatContext } from '../../headless/api'
import { RunRow, RunSection } from './ProcessRunsView'

export type ProcessGroupRunsViewProps = {
  /** The group whose group runs to list. */
  groupId: string
  /** The group run currently open (for row highlight), from the route. */
  selectedGroupRunId?: string
  /** Select a group run — the host pushes its pipeline screen. */
  onSelectGroupRun: (groupRunId: string) => void
  /** Accepted for parity with the web peer; a project's pipeline is a pushed screen on mobile. */
  onOpenAgentRun?: (ref: ProcessNodeRunRef) => void
  /** Accepted for parity with the web peer; the drill is a pushed pipeline screen on mobile. */
  renderAgentRun?: (ref: ProcessNodeRunRef, onBack: () => void) => ReactNode
  /** Open a chat by its context: a request a run's stop waits on the person to accept. The pushed pipeline screen takes its own `onOpenChat`. */
  onOpenChat?: (context: ChatContext) => void
  /** Accepted for parity; mobile is always single-pane (push-nav). */
  narrow?: boolean
  /** Push a process's launch screen for the group; without it no Start a run is offered. */
  onStartRun?: (processId: string) => void
  /** Push the pipeline screen of a run the group owns or of one of its tools' runs, in the group. */
  onSelectRun?: (runId: string, scope: WorkScope) => void
}

type Mode = 'current' | 'history'

/**
 * Native peer of [web's `ProcessGroupRunsView`](../../web/screens/ProcessGroupRunsView.tsx).
 * A group's runs as a Current / History LIST: the runs the group owns itself
 * above its group runs across its projects, the group tools' runs below.
 * Mobile is push-nav, so a row navigates to its pipeline screen rather than
 * filling a detail pane.
 */
export default function ProcessGroupRunsView({
  groupId,
  selectedGroupRunId,
  onSelectGroupRun,
  onStartRun,
  onSelectRun,
  onOpenChat,
}: ProcessGroupRunsViewProps) {
  const { theme } = useNativeTheme()
  const scope = useMemo((): WorkScope => ({ kind: 'group', groupId }), [groupId])
  const { isLoaded, current, history } = useProcessGroupRuns(groupId)

  const selectedIsHistory = useMemo(
    () => history.some((r) => r.id === selectedGroupRunId),
    [history, selectedGroupRunId],
  )
  const [mode, setMode] = useState<Mode>(selectedIsHistory ? 'history' : 'current')
  useEffect(() => {
    if (selectedIsHistory) setMode('history')
  }, [selectedIsHistory])
  const rows = mode === 'current' ? current : history
  const ownRequest = useMemo(() => groupOwnRunListRequest(groupId), [groupId])
  const own = useProcessRuns(ownRequest)
  const ownRows = useMemo(
    () => groupOwnRuns(mode === 'current' ? own.current : own.history),
    [mode, own.current, own.history],
  )

  return (
    <View style={{ flex: 1, backgroundColor: theme.surface.base }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: nativeSpace[2],
          paddingHorizontal: nativeSpace[3],
          paddingVertical: nativeSpace[2],
          borderBottomWidth: 1,
          borderBottomColor: theme.border.subtle,
        }}
      >
        <View style={{ flex: 1 }}>
          <SegmentedControl
            size="sm"
            ariaLabel="Show current or finished group runs"
            value={mode}
            onChange={(v) => setMode(v as Mode)}
            options={[
              { value: 'current', label: 'Current' },
              { value: 'history', label: 'History' },
            ]}
          />
        </View>
      </View>

      {onStartRun ? <ProcessLaunchRows scope={scope} onStartRun={onStartRun} /> : null}

      <ScrollView contentContainerStyle={{ padding: nativeSpace[2], gap: nativeSpace[1] }}>
        <GroupOwnRuns
          groupId={groupId}
          runs={ownRows}
          mode={mode}
          onSelectRun={onSelectRun}
          {...(onOpenChat ? { onOpenChat } : {})}
        />
        {!isLoaded ? (
          <Text style={{ padding: nativeSpace[1], fontSize: 12, color: theme.text.muted }}>
            Loading group runs…
          </Text>
        ) : rows.length === 0 ? (
          ownRows.length > 0 ? null : (
            <Text style={{ padding: nativeSpace[1], fontSize: 12, color: theme.text.muted }}>
              {mode === 'current'
                ? 'No work is running across this group. Ask its chat to start some.'
                : 'No finished group runs yet.'}
            </Text>
          )
        ) : (
          rows.map((group) => (
            <GroupRunRow
              key={group.id}
              group={group}
              selected={group.id === selectedGroupRunId}
              onPress={() => onSelectGroupRun(group.id)}
            />
          ))
        )}
        <GroupToolsRuns
          groupId={groupId}
          mode={mode}
          onSelectRun={onSelectRun}
          {...(onOpenChat ? { onOpenChat } : {})}
        />
      </ScrollView>
    </View>
  )
}

function GroupRunRow({
  group,
  selected,
  onPress,
}: {
  group: ProcessGroupRun
  selected: boolean
  onPress: () => void
}) {
  const { theme, status } = useNativeTheme()
  const view = processGroupCardView(group)
  const variant = status[view.badge.tone]
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        gap: nativeSpace[1],
        borderRadius: nativeRadii[2],
        borderWidth: 1,
        borderColor: selected ? theme.border.strong : 'transparent',
        backgroundColor: selected ? theme.surface.raised : 'transparent',
        paddingHorizontal: nativeSpace[2],
        paddingVertical: nativeSpace[2],
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: variant.bg }} />
        <Text
          numberOfLines={1}
          style={{ flex: 1, fontSize: 12.5, fontWeight: '500', color: theme.text.primary }}
        >
          {view.title}
        </Text>
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: nativeSpace[2],
          paddingLeft: 16,
        }}
      >
        <View
          style={{
            borderRadius: nativeRadii.round,
            backgroundColor: variant.softBg,
            paddingHorizontal: 6,
            paddingVertical: 1,
          }}
        >
          <Text style={{ fontSize: 9.5, color: variant.softFg }}>{view.badge.label}</Text>
        </View>
        <Text numberOfLines={1} style={{ flex: 1, fontSize: 11, color: theme.text.secondary }}>
          {view.sub}
        </Text>
      </View>
    </Pressable>
  )
}

const NO_NEWS = new Map()
const noHome = (): undefined => undefined

/** Native peer of web's group own runs: above the group runs, grouped by what each needs while current. */
function GroupOwnRuns({
  groupId,
  runs,
  mode,
  onSelectRun,
  onOpenChat,
}: {
  groupId: string
  runs: readonly ProcessRun[]
  mode: Mode
  onSelectRun: ((runId: string, scope: WorkScope) => void) | undefined
  /** Open a chat by its context — a request a run's stop waits on the person to accept. */
  onOpenChat?: (context: ChatContext) => void
}) {
  const { theme } = useNativeTheme()
  const scope = useMemo((): WorkScope => ({ kind: 'group', groupId }), [groupId])
  const now = useProcessStopClock()
  const chatNews = useProcessRunChatNews(undefined)
  const badgeColor = useAppSettings().settings.notifications.badgeColors.processes
  const sections = useMemo(
    () => (mode === 'current' ? processRunAttentionSections(runs, now, chatNews) : []),
    [mode, runs, now, chatNews],
  )
  const open = useCallback((runId: string) => onSelectRun?.(runId, scope), [onSelectRun, scope])
  if (runs.length === 0) return null
  return (
    <View
      style={{
        marginBottom: nativeSpace[2],
        paddingBottom: nativeSpace[2],
        borderBottomWidth: 1,
        borderBottomColor: theme.border.subtle,
      }}
    >
      {mode === 'history'
        ? runs.map((run) => (
            <RunRow
              key={run.id}
              run={run}
              now={now}
              stopNow={now}
              chatNews={chatNews.get(run.id)}
              selected={false}
              home={undefined}
              onPress={() => open(run.id)}
              {...(onOpenChat ? { onOpenChat } : {})}
            />
          ))
        : sections.map((section) => (
            <RunSection
              key={section.id}
              section={section}
              badgeColor={badgeColor}
              now={now}
              stopNow={now}
              chatNews={chatNews}
              selectedRunId={undefined}
              onSelectRun={open}
              homeOf={noHome}
              {...(onOpenChat ? { onOpenChat } : {})}
            />
          ))}
    </View>
  )
}

/** Native peer of web's group tools runs: under the group runs, each wearing the tools chip. */
function GroupToolsRuns({
  groupId,
  mode,
  onSelectRun,
  onOpenChat,
}: {
  groupId: string
  mode: Mode
  /** Open a chat by its context — a request a run's stop waits on the person to accept. */
  onOpenChat?: (context: ChatContext) => void
  onSelectRun: ((runId: string, scope: WorkScope) => void) | undefined
}) {
  const { theme } = useNativeTheme()
  const owner = useMemo(() => ({ groupId }), [groupId])
  const scope = useMemo((): WorkScope => ({ kind: 'group', groupId }), [groupId])
  const { toolsProject, label } = useOwnerTools(owner)
  const request = useMemo(() => groupToolsRunListRequest(toolsProject?.id), [toolsProject?.id])
  const { current, history } = useProcessRuns(request)
  const now = useProcessStopClock()
  const badgeColor = useAppSettings().settings.notifications.badgeColors.processes
  const sections = useMemo(() => processRunAttentionSections(current, now), [current, now])
  const home = useCallback(() => ({ label, tools: true }), [label])
  const open = useCallback((runId: string) => onSelectRun?.(runId, scope), [onSelectRun, scope])
  if (!toolsProject) return null
  const shown = mode === 'history' ? history.length > 0 : sections.length > 0
  if (!shown) return null
  return (
    <View
      style={{
        marginTop: nativeSpace[2],
        paddingTop: nativeSpace[2],
        borderTopWidth: 1,
        borderTopColor: theme.border.subtle,
      }}
    >
      {mode === 'history'
        ? history.map((run) => (
            <RunRow
              key={run.id}
              run={run}
              now={now}
              stopNow={now}
              chatNews={undefined}
              selected={false}
              home={home()}
              onPress={() => open(run.id)}
              {...(onOpenChat ? { onOpenChat } : {})}
            />
          ))
        : sections.map((section) => (
            <RunSection
              key={section.id}
              section={section}
              badgeColor={badgeColor}
              now={now}
              stopNow={now}
              chatNews={NO_NEWS}
              selectedRunId={undefined}
              onSelectRun={open}
              homeOf={home}
              {...(onOpenChat ? { onOpenChat } : {})}
            />
          ))}
    </View>
  )
}
