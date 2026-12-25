import type { ReactNode } from 'react'
import type { LaunchModelChipSlot, UseGoalLoop } from '../../../headless'
import Alert from '../../primitives/Alert'
import Spinner from '../../primitives/Spinner'
import GoalLoopBanner from './GoalLoopBanner'
import GoalLoopCard from './GoalLoopCard'
import GoalLoopChartView from './GoalLoopChartView'
import GoalLoopFigures from './GoalLoopFigures'
import GoalLoopGoal from './GoalLoopGoal'
import GoalLoopHeader from './GoalLoopHeader'
import GoalLoopNeedsYou from './GoalLoopNeedsYou'
import GoalLoopRounds from './GoalLoopRounds'
import GoalLoopSince from './GoalLoopSince'
import GoalLoopStartCard from './GoalLoopStartCard'
import GoalLoopWorkingNow from './GoalLoopWorkingNow'
import GoalRoundPanelView from './GoalRoundPanelView'
import GoalSignOffPanelView from './GoalSignOffPanelView'

export type GoalLoopPageProps = {
  loop: UseGoalLoop
  /** The app's launch chooser: the agent a new loop works on. */
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  /** Opens the process of the round at work. */
  onOpenRun?: (runId: string) => void
  /** Opens the project's chat. */
  onAsk?: () => void
}

function TwoColumns({ children, side }: { children: ReactNode; side: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_320px] items-start gap-3.5 @max-[980px]:grid-cols-[minmax(0,1fr)_270px] @max-[760px]:grid-cols-[minmax(0,1fr)]">
      {children}
      <div className="flex min-w-0 flex-col gap-3.5 @max-[520px]:contents">{side}</div>
    </div>
  )
}

/**
 * A project's Loop tab: what changed since the person last looked, the loop's
 * figures and its number over time, what needs the person and what works now,
 * every round, and the goal it is held to. A loop that waits or reached its target
 * leads with a banner; a round and a sign-off open over the page. Without a loop it
 * is the start of one.
 */
export default function GoalLoopPage({
  loop,
  renderModelChip,
  onOpenRun,
  onAsk,
}: GoalLoopPageProps) {
  const { dashboard, panel } = loop
  const unread = !dashboard && loop.error !== null && loop.start.goals.length === 0
  const error = loop.error ? (
    <Alert variant="error" {...(unread ? {} : { onDismiss: loop.dismissError })}>
      {loop.error}
    </Alert>
  ) : null

  if (!dashboard) {
    return (
      <div className="flex flex-col gap-3.5 px-4 py-14 text-[13px] leading-[1.45] text-(--text-primary)">
        {error}
        {!loop.loaded ? (
          <span className="flex justify-center text-(--text-muted)">
            <Spinner size={20} />
          </span>
        ) : unread ? null : (
          <GoalLoopStartCard start={loop.start} {...(renderModelChip ? { renderModelChip } : {})} />
        )}
      </div>
    )
  }
  return (
    <div className="text-[13px] leading-[1.45] text-(--text-primary)">
      <GoalLoopHeader
        header={dashboard.header}
        {...(onAsk ? { onAsk } : {})}
        onRequestStop={loop.requestStop}
        onConfirmStop={() => void loop.confirmStop()}
        onCancelStop={loop.cancelStop}
        onStartAgain={() => void loop.startAgain()}
      />
      <div className="mx-auto flex max-w-[1280px] flex-col gap-3.5 px-5 pt-4 pb-8 @max-[520px]:gap-3 @max-[520px]:px-3 @max-[520px]:pt-3 @max-[520px]:pb-7">
        {error}
        {dashboard.banner ? (
          <GoalLoopBanner
            banner={dashboard.banner}
            onGoOn={() => void loop.goOn()}
            onRaiseBudget={(byUsd) => void loop.raiseBudget(byUsd)}
            onNewLoop={loop.chooseNew}
          />
        ) : null}
        {dashboard.since ? (
          <GoalLoopSince since={dashboard.since} onOpenRound={loop.openRound} />
        ) : null}
        <GoalLoopFigures tiles={dashboard.tiles} />
        <TwoColumns
          side={
            <>
              {dashboard.needs ? (
                <GoalLoopNeedsYou needs={dashboard.needs} onReview={loop.openSignOff} />
              ) : null}
              <GoalLoopWorkingNow
                live={dashboard.live}
                quiet={dashboard.quiet}
                {...(onOpenRun ? { onOpenRun } : {})}
              />
            </>
          }
        >
          <GoalLoopCard title={dashboard.chart.title} meta={dashboard.chart.meta}>
            <GoalLoopChartView chart={dashboard.chart.data} onOpenRound={loop.openRound} />
          </GoalLoopCard>
        </TwoColumns>
        <TwoColumns side={<GoalLoopGoal goal={dashboard.goal} />}>
          <GoalLoopRounds rounds={loop.rounds} onOpenRound={loop.openRound} />
        </TwoColumns>
      </div>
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
          approve={loop.approve}
          reject={loop.reject}
        />
      ) : null}
    </div>
  )
}
