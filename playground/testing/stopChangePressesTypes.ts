import type { ComponentType } from 'react'
import type { ProcessRun } from 'thefactory-tools/types'
import type {
  GroupPlanAction,
  GroupPlanActionView,
  GroupPlanLegRow,
  GroupPlanPhase,
  StoryPlanDecision,
  ReviewDecisionAction,
} from 'thefactory-ui/headless'

export type StopCardProps = {
  run: ProcessRun
  managerLine: undefined
  onChoose: (...sent: unknown[]) => void
  onChangeProof: () => void
  onSplitFollowUp: () => void
  onAnswerRequest: () => void
  onDelegate: () => Promise<boolean>
  onDrill: () => void
}

/** What a platform draws at a stop: its card, the word that it changed, and a plan's answers. */
export type StopChangeParts = {
  ParkBlock: ComponentType<StopCardProps>
  UnsentStopWords: ComponentType
  ColleagueReviewDecisionCard: ComponentType<{
    draft: string
    actions: ReviewDecisionAction[]
    prs: []
    onChoose: () => void
  }>
  PlanGateDecisions: ComponentType<{
    decisions: StoryPlanDecision[]
    onDecide: (choice: StoryPlanDecision['choice'], note?: string) => void
  }>
  GroupPlanGate: ComponentType<{ groupRunId: string }>
  GroupPlanGatePanel: ComponentType<{
    stop: string
    phase: GroupPlanPhase
    rows: GroupPlanLegRow[]
    decisions: StoryPlanDecision[]
    onDecide: (choice: StoryPlanDecision['choice'], note?: string) => void
    onAnswer: () => void
    onOpenRun: () => void
    onAction: (action: GroupPlanAction, legId?: string) => void
  }>
  GroupPlanActions: ComponentType<{
    actions: GroupPlanActionView[]
    onAction: (action: GroupPlanAction) => void
  }>
}
