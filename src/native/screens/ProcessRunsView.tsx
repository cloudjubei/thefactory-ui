import type { WorkScope } from 'thefactory-tools/types'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import {
  formatBadgeCount,
  INK_FRESH_DOT_COLOR,
  PROCESS_RUN_FRESH_TITLE,
  PROCESS_RUN_WAITING_TITLE,
  isProcessRunHistoryOnly,
  processRunAttentionSections,
  ownerRunListRequest,
  processRunHome,
  processRunOpenScope,
  processRunListRow,
  processRunSpend,
  processRunWaitingCount,
  processRunWorkLabel,
  useAppSettings,
  useDurationTimer,
  PROCESS_RUN_LIST_COPY,
  useProcessRunChatNews,
  useProcessRuns,
  useProcessStopClock,
  useProjectsOptional,
  type BadgeColor,
  type ChatsSeenMap,
  type ProcessNodeRunRef,
  type ProcessRun,
  type ProcessRunHome,
  type ProcessRunAttentionSection,
  type ProcessRunChatNews,
  useProcessRunNeedLookup,
  GOAL_ROUND_RESULTS,
  useGoalRoundLine,
  useGoalRoundPause,
} from '../../headless'
import DotBadge from '../primitives/DotBadge'
import { nativeRadii, nativeSpace } from '../../tokens/native'
import SegmentedControl from '../primitives/SegmentedControl'
import Spinner from '../primitives/Spinner'
import { DurCostChips } from '../compound/chat/signoff'
import CostChip from '../compound/chips/CostChip'
import LoopChip from '../compound/chips/LoopChip'
import ProjectChip from '../compound/chips/ProjectChip'
import NotificationBadge from '../compound/NotificationBadge'
import { IconSettings } from '../icons'
import ProcessLaunchRows from '../compound/process/ProcessLaunchRows'
import { useNativeTheme } from '../hooks/useNativeTheme'
import type { ChatContext } from '../../headless/api'

export type ProcessRunsViewProps = {
  /** The project whose runs to list. */
  projectId: string
  /** The run currently open (for row highlight), from the route. */
  selectedRunId?: string
  /** Select a run — the host pushes its pipeline screen. The second argument is the run's project. */
  onSelectRun: (runId: string, scope: WorkScope) => void
  /** Open the process blueprints (Settings → Processes). The header cog. */
  onOpenSettings: () => void
  /** Accepted for parity with the web peer; the pipeline detail is a pushed screen on mobile. */
  onOpenAgentRun?: (ref: ProcessNodeRunRef) => void
  /** Accepted for parity with the web peer; the drill is a pushed pipeline screen on mobile. */
  renderAgentRun?: (ref: ProcessNodeRunRef, onBack: () => void) => ReactNode
  /** Open a chat by its context: a request a run's stop waits on the person to accept. The pushed pipeline screen takes its own `onOpenChat`. */
  onOpenChat?: (context: ChatContext) => void
  /** Accepted for parity; mobile is always single-pane (push-nav). */
  narrow?: boolean
  /** Push a process's launch screen; without it no Start a run is offered. */
  onStartRun?: (processId: string) => void
  /** The chats the person has read, by chat key — what a run's own chat holds for them is read against it. */
  chatsSeen?: ChatsSeenMap
}

type Mode = 'current' | 'history'

/**
 * Native peer of [web's `ProcessRunsView`](../../web/screens/ProcessRunsView.tsx).
 * The Processes tab's run LIST — the blueprints moved to Settings → Processes
 * (the header cog), with filters for which projects, which story, which status
 * and which ending. Current is grouped by what each run needs — Needs you,
 * Sign off, Running, Merging — and its tab counts the runs waiting on the
 * person. Mobile is push-nav, so a row navigates to the pipeline screen rather
 * than filling a detail pane.
 */
export default function ProcessRunsView({
  projectId,
  selectedRunId,
  onSelectRun: onSelectRunProp,
  onOpenSettings,
  onOpenChat,
  onStartRun,
  chatsSeen,
}: ProcessRunsViewProps) {
  const { theme } = useNativeTheme()
  const projects = useProjectsOptional()?.allProjects
  const request = useMemo(() => ownerRunListRequest(projectId, projects), [projectId, projects])
  const { isLoaded, runs, current, history } = useProcessRuns(request)
  const homeOf = useCallback(
    (run: ProcessRun) => processRunHome(run, projectId, projects),
    [projectId, projects],
  )
  const scope = useMemo((): WorkScope => ({ kind: 'project', projectId }), [projectId])
  const onSelectRun = useCallback(
    (runId: string, runScope: WorkScope) => {
      const run = runs.find((one) => one.id === runId)
      onSelectRunProp(runId, run ? processRunOpenScope(run, scope, projects) : runScope)
    },
    [runs, scope, projects, onSelectRunProp],
  )
  const { settings } = useAppSettings()
  const badgeColor = settings.notifications.badgeColors.processes
  const stopNow = useProcessStopClock()
  const chatNews = useProcessRunChatNews(chatsSeen)
  const waiting = processRunWaitingCount(runs, stopNow, chatNews)
  const sections = useMemo(
    () => processRunAttentionSections(runs, stopNow, chatNews),
    [runs, stopNow, chatNews],
  )

  const selectedIsHistory = useMemo(
    () => isProcessRunHistoryOnly(selectedRunId, history, sections),
    [history, sections, selectedRunId],
  )
  const [mode, setMode] = useState<Mode>(selectedIsHistory ? 'history' : 'current')
  useEffect(() => {
    if (selectedIsHistory) setMode('history')
  }, [selectedIsHistory])
  const rows = mode === 'current' ? current : history
  // One clock for the list — ticks while any run has a step working, so its
  // row's time advances; every other row is fixed at its ledger total.
  const now = useDurationTimer(current.some((r) => r.totals?.ticking === true))
  const listEmpty = mode === 'current' ? sections.length === 0 : rows.length === 0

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
            value={mode}
            onChange={(v) => setMode(v as Mode)}
            options={[
              {
                value: 'current',
                label: 'Current',
                ...(waiting > 0
                  ? {
                      badge: (
                        <NotificationBadge
                          text={formatBadgeCount(waiting)}
                          color={badgeColor}
                          tooltipLabel={PROCESS_RUN_WAITING_TITLE(waiting)}
                          style={{ height: 16, minWidth: 16, paddingHorizontal: 4, borderWidth: 0 }}
                        />
                      ),
                    }
                  : {}),
              },
              { value: 'history', label: 'History' },
            ]}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Process blueprints"
          onPress={onOpenSettings}
          style={{
            width: 32,
            height: 32,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: nativeRadii[2],
            borderWidth: 1,
            borderColor: theme.border.default,
            backgroundColor: theme.surface.raised,
          }}
        >
          <IconSettings size={16} color={theme.text.secondary} />
        </Pressable>
      </View>

      {onStartRun ? <ProcessLaunchRows scope={scope} onStartRun={onStartRun} /> : null}

      {!isLoaded ? (
        <Text style={{ padding: nativeSpace[3], fontSize: 12, color: theme.text.muted }}>
          Loading runs…
        </Text>
      ) : listEmpty ? (
        <Text style={{ padding: nativeSpace[3], fontSize: 12, color: theme.text.muted }}>
          {mode === 'current'
            ? PROCESS_RUN_LIST_COPY.emptyCurrent
            : PROCESS_RUN_LIST_COPY.emptyHistory}
        </Text>
      ) : (
        <ScrollView contentContainerStyle={{ padding: nativeSpace[2], gap: nativeSpace[1] }}>
          {mode === 'current'
            ? sections.map((section) => (
                <RunSection
                  key={section.id}
                  section={section}
                  badgeColor={badgeColor}
                  now={now}
                  stopNow={stopNow}
                  chatNews={chatNews}
                  selectedRunId={selectedRunId}
                  onSelectRun={onSelectRun}
                  homeOf={homeOf}
                  {...(onOpenChat ? { onOpenChat } : {})}
                />
              ))
            : rows.map((run) => (
                <RunRow
                  key={run.id}
                  run={run}
                  now={now}
                  stopNow={stopNow}
                  chatNews={chatNews.get(run.id)}
                  selected={run.id === selectedRunId}
                  home={homeOf(run)}
                  onPress={() => onSelectRun(run.id, run.scope)}
                  {...(onOpenChat ? { onOpenChat } : {})}
                />
              ))}
        </ScrollView>
      )}
    </View>
  )
}

export function RunSection({
  section,
  badgeColor,
  now,
  stopNow,
  chatNews,
  selectedRunId,
  onSelectRun,
  homeOf,
  onOpenChat,
}: {
  section: ProcessRunAttentionSection
  badgeColor: BadgeColor
  now: number
  /** The clock who has a stopped run's stop is read against. */
  stopNow: number
  /** What each run's own chat holds for the person, by run id. */
  chatNews: ReadonlyMap<string, ProcessRunChatNews>
  selectedRunId: string | undefined
  onSelectRun: (runId: string, scope: WorkScope) => void
  /** The home project a run names on its row: one listed here from another project. */
  homeOf: (run: ProcessRun) => ProcessRunHome | undefined
  /** Open a chat by its context — a request a run's stop waits on the person to accept. */
  onOpenChat?: (context: ChatContext) => void
}) {
  const { status } = useNativeTheme()
  const fg = status[section.tone].softFg
  const count = section.runs.length
  return (
    <View accessibilityLabel={section.label} style={{ gap: 2, marginBottom: nativeSpace[1] }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: nativeSpace[2],
          paddingHorizontal: nativeSpace[2],
          paddingTop: nativeSpace[1],
        }}
      >
        <Text style={{ flex: 1, fontSize: 11.5, fontWeight: '600', color: fg }}>
          {section.label}
        </Text>
        {section.counted ? (
          <NotificationBadge
            text={formatBadgeCount(count)}
            color={badgeColor}
            tooltipLabel={PROCESS_RUN_WAITING_TITLE(count)}
            style={{ height: 16, minWidth: 16, paddingHorizontal: 4, borderWidth: 0 }}
          />
        ) : (
          <Text style={{ fontSize: 11.5, fontWeight: '600', color: fg }}>{count}</Text>
        )}
      </View>
      {section.runs.map((run) => (
        <RunRow
          key={run.id}
          run={run}
          now={now}
          stopNow={stopNow}
          chatNews={chatNews.get(run.id)}
          selected={run.id === selectedRunId}
          home={homeOf(run)}
          onPress={() => onSelectRun(run.id, run.scope)}
          {...(onOpenChat ? { onOpenChat } : {})}
        />
      ))}
    </View>
  )
}

type RunRowProps = {
  run: ProcessRun
  /** The list's live clock — a running row's elapsed ticks against it. */
  now: number
  stopNow: number
  chatNews: ProcessRunChatNews | undefined
  selected: boolean
  /** Its home project, when it is listed here from another project. */
  home: ProcessRunHome | undefined
  onPress: () => void
  /** Open a chat by its context: the line of a stop waiting on a request to be accepted opens it. */
  onOpenChat?: (context: ChatContext) => void
}

/** A run's row in a list: a round's says what its loop does, every other run speaks for itself. */
export function RunRow(props: RunRowProps) {
  return props.run.goalRound ? <GoalRoundRow {...props} /> : <Row {...props} />
}

function GoalRoundRow(props: RunRowProps) {
  const loopLine = useGoalRoundLine(props.run)
  const pauseLine = useGoalRoundPause(props.run)
  return (
    <Row {...props} {...(loopLine ? { loopLine } : {})} {...(pauseLine ? { pauseLine } : {})} />
  )
}

function Row({
  run,
  now,
  stopNow,
  chatNews,
  selected,
  home,
  onPress,
  onOpenChat,
  loopLine,
  pauseLine,
}: RunRowProps & {
  /** What the loop of a round at work says it does, in place of the run's own line. */
  loopLine?: string
  /** That the round stands still and when it goes on, in place of how its run ended. */
  pauseLine?: string
}) {
  const { theme, status } = useNativeTheme()
  const lookup = useProcessRunNeedLookup(run)
  const shown = processRunListRow(run, stopNow, chatNews, lookup)
  const row = pauseLine
    ? { ...shown, line: pauseLine, tone: GOAL_ROUND_RESULTS.paused.tone }
    : loopLine && shown.section === 'running'
      ? { ...shown, line: loopLine }
      : shown
  const accept = row.accept
  const variant = status[row.tone]
  const spend = processRunSpend(run)
  const work = processRunWorkLabel(run, now)
  const label = `${row.title} · ${row.line}`
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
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
          {row.title}
        </Text>
        {row.live ? <Spinner size={12} color={variant.bg} /> : null}
        {row.fresh ? (
          <View accessible accessibilityLabel={PROCESS_RUN_FRESH_TITLE}>
            <DotBadge size={8} color={INK_FRESH_DOT_COLOR} ringWidth={0} />
          </View>
        ) : null}
        <DurCostChips facts={{ durationLabel: work }} />
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: nativeSpace[2],
          paddingLeft: 16,
        }}
      >
        {accept && onOpenChat ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={row.line}
            onPress={() => onOpenChat(accept.opens)}
            style={{ flex: 1 }}
          >
            <Text
              numberOfLines={1}
              style={{
                fontSize: 11.5,
                fontWeight: '600',
                color: variant.softFg,
                textDecorationLine: 'underline',
              }}
            >
              {row.line}
            </Text>
          </Pressable>
        ) : (
          <Text
            numberOfLines={1}
            style={{
              flex: 1,
              fontSize: 11.5,
              fontWeight: row.asks ? '600' : '400',
              color: row.asks ? variant.softFg : theme.text.secondary,
            }}
          >
            {row.line}
          </Text>
        )}
        {home ? <ProjectChip label={home.label} tools={home.tools} nonActionable /> : null}
        {row.loop ? <LoopChip /> : null}
        {spend ? <CostChip label={spend.label} cost={run.totals} title={spend.title} /> : null}
      </View>
    </Pressable>
  )
}
