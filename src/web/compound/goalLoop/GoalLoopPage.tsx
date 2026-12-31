import { useEffect, useRef, type ReactNode } from 'react'
import { GOAL_LOOP_COPY, type LaunchModelChipSlot, type UseGoalLoop } from '../../../headless'
import Alert from '../../primitives/Alert'
import Spinner from '../../primitives/Spinner'
import GoalAgentsPanelView from './GoalAgentsPanelView'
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
  /** The app's launch chooser: it picks for one agent of the loop's list alone. */
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  /** Opens the process of the round at work. */
  onOpenRun?: (runId: string) => void
  /** Opens the project's chat. */
  onAsk?: () => void
}

/** On a small screen the columns are gone and their cards stand among the page's own, where `order` moves them. */
function TwoColumns({ children, side }: { children: ReactNode; side: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_320px] items-start gap-3.5 @max-[981px]:grid-cols-[minmax(0,1fr)_270px] @max-[761px]:grid-cols-[minmax(0,1fr)] @max-[521px]:contents">
      {children}
      <div className="flex min-w-0 flex-col gap-3.5 @max-[521px]:contents">{side}</div>
    </div>
  )
}

/**
 * A project's Loop tab: what changed since the person last looked, the loop's
 * figures and its number over time, what needs the person and what works now,
 * every round, and the goal it is held to; its agents open from the header. A loop that waits or reached its target
 * leads with a banner; a round and a sign-off open over the page. Without a loop it
 * is the start of one.
 */
export default function GoalLoopPage({
  loop,
  renderModelChip,
  onOpenRun,
  onAsk,
}: GoalLoopPageProps) {
  const { dashboard, panel, agents } = loop
  const unread = !dashboard && loop.error !== null && loop.start.goals.length === 0
  const pageRef = useRef<HTMLDivElement>(null)
  const panelOpen = panel !== undefined || !!agents?.isOpen
  useEffect(() => {
    if (!panelOpen) return
    return () => {
      if (document.activeElement === document.body) pageRef.current?.focus({ preventScroll: true })
    }
  }, [panelOpen])

  if (!dashboard) {
    return (
      <div className="flex flex-col gap-3.5 px-4 py-14 text-[13px] leading-[1.45] text-(--text-primary)">
        {unread ? (
          <Alert>
            {loop.error}{' '}
            <button
              type="button"
              onClick={loop.readAgain}
              className="font-medium text-(--accent-primary) hover:underline"
            >
              {GOAL_LOOP_COPY.diffAgain}
            </button>
          </Alert>
        ) : loop.error ? (
          <Alert onDismiss={loop.dismissError}>{loop.error}</Alert>
        ) : null}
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
    <div
      ref={pageRef}
      tabIndex={-1}
      className="text-[13px] leading-[1.45] text-(--text-primary) outline-none"
    >
      <GoalLoopHeader
        header={dashboard.header}
        {...(agents ? { agents } : {})}
        {...(onAsk ? { onAsk } : {})}
        onRequestStop={loop.requestStop}
        onConfirmStop={() => void loop.confirmStop()}
        onCancelStop={loop.cancelStop}
        onStartAgain={() => void loop.startAgain()}
        onNewLoop={loop.chooseNew}
        error={loop.error}
        onDismissError={loop.dismissError}
      />
      <div className="mx-auto flex max-w-[1280px] flex-col gap-3.5 px-5 pt-4 pb-8 @max-[521px]:gap-3 @max-[521px]:px-3 @max-[521px]:pt-3 @max-[521px]:pb-7">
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
                work={dashboard.work}
                quiet={dashboard.quiet}
                className="@max-[521px]:-order-1"
                {...(onOpenRun ? { onOpenRun } : {})}
              />
            </>
          }
        >
          <GoalLoopCard
            title={dashboard.chart.title}
            meta={dashboard.chart.meta}
            {...(dashboard.chart.empty ? { className: 'flex flex-col self-stretch' } : {})}
          >
            {dashboard.chart.empty ? (
              <div className="mx-4 mb-4 grid min-h-[150px] flex-1 place-items-center rounded-lg border border-dashed border-(--border-default) text-center text-(--text-muted)">
                {dashboard.chart.empty}
              </div>
            ) : (
              <GoalLoopChartView chart={dashboard.chart.data} onOpenRound={loop.openRound} />
            )}
          </GoalLoopCard>
        </TwoColumns>
        <TwoColumns side={<GoalLoopGoal goal={dashboard.goal} />}>
          <GoalLoopRounds rounds={loop.rounds} onOpenRound={loop.openRound} />
        </TwoColumns>
      </div>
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
    </div>
  )
}
