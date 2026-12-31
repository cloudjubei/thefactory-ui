import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { GOAL_LOOP_COPY, type LaunchModelChipSlot, type UseGoalLoop } from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert, { useAlertTextStyle } from '../../primitives/Alert'
import Spinner from '../../primitives/Spinner'
import GoalAgentsPanelView from './GoalAgentsPanelView'
import GoalLoopBanner from './GoalLoopBanner'
import GoalLoopCard from './GoalLoopCard'
import GoalLoopChartView from './GoalLoopChartView'
import GoalLoopFigures from './GoalLoopFigures'
import GoalLoopGoal from './GoalLoopGoal'
import GoalLoopHeader from './GoalLoopHeader'
import GoalLoopLink from './GoalLoopLink'
import GoalLoopNeedsYou from './GoalLoopNeedsYou'
import GoalLoopRounds from './GoalLoopRounds'
import GoalLoopSince from './GoalLoopSince'
import GoalLoopStartCard from './GoalLoopStartCard'
import GoalLoopText from './GoalLoopText'
import GoalLoopWorkingNow from './GoalLoopWorkingNow'
import GoalRoundPanelView from './GoalRoundPanelView'
import GoalSignOffPanelView from './GoalSignOffPanelView'

export interface GoalLoopPageProps {
  loop: UseGoalLoop
  /** The app's launch chooser: it picks for one agent of the loop's list alone. */
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  /** Opens the process of the round at work. */
  onOpenRun?: (runId: string) => void
  /** Opens the project's chat. */
  onAsk?: () => void
}

function Unread({ error, onReadAgain }: { error: string; onReadAgain: () => void }) {
  return (
    <Alert>
      <View style={{ gap: nativeSpace[3] }}>
        <GoalLoopText style={useAlertTextStyle()}>{error}</GoalLoopText>
        <GoalLoopLink label={GOAL_LOOP_COPY.diffAgain} onPress={onReadAgain} />
      </View>
    </Alert>
  )
}

/** What stands in place of a chart with no number to draw yet. */
function NoChart({ children }: { children: string }) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        height: 150,
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: nativeSpace[8],
        marginBottom: nativeSpace[8],
        borderRadius: nativeRadii[3],
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: theme.border.default,
        paddingHorizontal: nativeSpace[4],
      }}
    >
      <GoalLoopText tone="muted" style={{ textAlign: 'center' }}>
        {children}
      </GoalLoopText>
    </View>
  )
}

/**
 * Native peer of web's `GoalLoopPage`, in one column and its narrow order: what
 * needs the person, what works now, what changed since they last looked, the
 * loop's figures, its number over time, every round, and the goal it is held to. A
 * loop that waits for the person or reached its target leads with a banner; its
 * agents, a round and a sign-off open over the page. Without a loop it is the start of one.
 */
export default function GoalLoopPage({
  loop,
  renderModelChip,
  onOpenRun,
  onAsk,
}: GoalLoopPageProps) {
  const { theme } = useNativeTheme()
  const { dashboard, panel, agents, error } = loop
  const surface = { flex: 1, backgroundColor: theme.surface.base }

  if (!dashboard) {
    const unread = error !== null && loop.start.goals.length === 0
    return (
      <ScrollView
        style={surface}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ gap: 14, paddingHorizontal: nativeSpace[8], paddingVertical: 56 }}
      >
        {unread ? (
          <Unread error={error} onReadAgain={loop.readAgain} />
        ) : error ? (
          <Alert onDismiss={loop.dismissError}>{error}</Alert>
        ) : null}
        {!loop.loaded ? (
          <Spinner size={20} />
        ) : unread ? null : (
          <GoalLoopStartCard start={loop.start} {...(renderModelChip ? { renderModelChip } : {})} />
        )}
      </ScrollView>
    )
  }
  return (
    <View style={surface}>
      <GoalLoopHeader
        header={dashboard.header}
        {...(agents ? { agents } : {})}
        {...(onAsk ? { onAsk } : {})}
        onRequestStop={loop.requestStop}
        onConfirmStop={() => void loop.confirmStop()}
        onCancelStop={loop.cancelStop}
        onStartAgain={() => void loop.startAgain()}
        onNewLoop={loop.chooseNew}
        error={error}
        onDismissError={loop.dismissError}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: nativeSpace[6], padding: nativeSpace[6], paddingBottom: 28 }}
      >
        {dashboard.banner ? (
          <GoalLoopBanner
            banner={dashboard.banner}
            onGoOn={() => void loop.goOn()}
            onRaiseBudget={(byUsd) => void loop.raiseBudget(byUsd)}
            onNewLoop={loop.chooseNew}
          />
        ) : null}
        {dashboard.needs ? (
          <GoalLoopNeedsYou needs={dashboard.needs} onReview={loop.openSignOff} />
        ) : null}
        <GoalLoopWorkingNow
          work={dashboard.work}
          quiet={dashboard.quiet}
          {...(onOpenRun ? { onOpenRun } : {})}
        />
        {dashboard.since ? (
          <GoalLoopSince since={dashboard.since} onOpenRound={loop.openRound} />
        ) : null}
        <GoalLoopFigures tiles={dashboard.tiles} />
        <GoalLoopCard title={dashboard.chart.title} meta={dashboard.chart.meta}>
          {dashboard.chart.empty ? (
            <NoChart>{dashboard.chart.empty}</NoChart>
          ) : (
            <GoalLoopChartView chart={dashboard.chart.data} onOpenRound={loop.openRound} />
          )}
        </GoalLoopCard>
        <GoalLoopRounds rounds={loop.rounds} onOpenRound={loop.openRound} />
        <GoalLoopGoal goal={dashboard.goal} />
      </ScrollView>
      {agents?.isOpen ? (
        <GoalAgentsPanelView agents={agents} {...(renderModelChip ? { renderModelChip } : {})} />
      ) : null}
      {panel?.kind === 'round' ? (
        <GoalRoundPanelView
          round={panel}
          openRound={loop.openRound}
          closePanel={loop.closePanel}
          diffOf={loop.diffOf}
          readDiff={loop.readDiff}
        />
      ) : panel ? (
        <GoalSignOffPanelView
          key={panel.commit}
          signOff={panel}
          closePanel={loop.closePanel}
          diffOf={loop.diffOf}
          readDiff={loop.readDiff}
          canApprove={loop.canApprove}
          tooLarge={loop.tooLarge}
          approve={loop.approve}
          reject={loop.reject}
        />
      ) : null}
    </View>
  )
}
