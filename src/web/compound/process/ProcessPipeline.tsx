import { PROCESS_RUN_TERMINAL_STATUSES } from 'thefactory-tools/constants'
import { evidenceHomeOf } from '../../../headless/utils/evidenceHome'
import { stripRunSlotWaitParenthetical } from '../../../headless/utils/runSlots'
import { Fragment, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { processRunEntryOf } from '../../../headless/utils/processRunEntry'
import type {
  ProcessGroupRun,
  ProcessParkAction,
  ProcessParkChoice,
  ProcessStepRecovery,
} from 'thefactory-tools/types'
import {
  accessRecordProjectNames,
  runThroughIssueReviewEntry,
  accessRecordSection,
  processRunAnswers,
  parkAddedNoteCopy,
  parkAnswerOpensNote,
  parkRecoveryDraft,
  PARK_RECOVERY_DRAFT_COPY,
  partialProofOfChoices,
  partialProofView,
  preExistingBreakOfChoices,
  preExistingBreakView,
  signoffCarriedView,
  type SignoffCarriedView,
  processParkCirclingView,
  processParkStuckView,
  processStepCirclingView,
  processStepStuckView,
  useProcessRunAlreadyLanded,
  useProcessRunNamedLanding,
  processNamedLandingAsks,
  useProcessRunStopCause,
  useRunCauseGroup,
  runStopFinding,
  useRunFullAuto,
  type ProcessAlreadyMergedAction,
  parkNoteCopy,
  liveCheckWatchView,
  isPlanGateStep,
  markSeen,
  RunChatDraftProvider,
  RunNeedsYouProvider,
  runNeedsYouDiscussDraft,
  runNeedsYouTriageBrief,
  useChats,
  usePendingAsksByChat,
  fileNameSlug,
  formatProcessDuration,
  isIntegratingApproval,
  processSignOffWayless,
  isReflectedPark,
  isResumeParkChoice,
  PROCESS_PARK_ASK_AGENT_COPY,
  processParkAskableStepId,
  requestProofChoices,
  parkNoteRequired,
  processAmendmentView,
  processNodeBadge,
  processNodeLook,
  processNodeState,
  processRetryAnswerPick,
  processRetryChoiceOf,
  processRetryTurnLimitShown,
  processRetrySpendPick,
  processRetrySpendReady,
  processRetrySpendView,
  processRetryTurnLimitView,
  processDroppedChangeGroups,
  processRunParkChoices,
  processRunIntegrationModes,
  processRunBadge,
  processRunChatContext,
  TEST_SESSION_COPY,
  type LaunchModelChipSlot,
  processRunModelChipView,
  processRunManagerLine,
  processBaseMovedView,
  processManagerRaisable,
  processManagerRaiseOffer,
  processRunManagerView,
  processRunPersonEnding,
  processRunStopHolderOf,
  processRunRevivable,
  processRunSendBackGateId,
  PROCESS_SEND_BACK_COPY,
  PROCESS_REVIVE_COPY,
  PROCESS_STOP_CONFIRM_COPY,
  processRunSpend,
  processRunWorkMs,
  processStepCostLabel,
  processStepCostTitle,
  processStepModelChip,
  processStepRowView,
  processStepWorkMs,
  processTimeDetailsView,
  processStepStates,
  processRunStripEntries,
  runStepsLine,
  STEPS_STRIP_LABELS,
  processWaitingDelegatedView,
  processWaitingView,
  signoffRunHold,
  SIGNOFF_GROUP_CHIP_LABEL,
  SIGNOFF_GROUP_CHIP_TITLE,
  PROCESS_LIVE_TONE,
  PROCESS_NESTED_RUN_OPEN,
  useAppSettings,
  useDurationTimer,
  useProcessGroupRun,
  useProcessCleanup,
  useProcessRun,
  useRunTitle,
  useRunModelChip,
  useProcessRunChat,
  useProcessStopClock,
  useProjects,
  useStories,
  waitingNoteCopy,
  answerTakesFiles,
  type AnswerFilesSource,
  type ProcessIntegrationDecision,
  type ProofChangeDraft,
  type FeatureSplitDraft,
  parkChoicesWithSplit,
  type ProofKind,
  type ProcessNodeRunRef,
  type ProcessResumeChoice,
  processRetryDefinitionsOf,
  type ProcessRetryDefinitionsOffer,
  type ProcessRetryOffer,
  type ProcessRetryPick,
  type ProcessRun,
  type ProcessRunManagerView,
  type ProcessManagerBudgetView,
  type ProcessManagerRaise,
  processManagerSavesIn,
  type ProcessManagerEscalationView,
  type ParkAnswerView,
  PARK_ANSWERS_COPY,
  parkOwnAnswerChoice,
  optimisticMirrorRun,
  parkPendingAnswerKey,
  processAnswerNoteReach,
  processAnswerPendingLine,
  processRunAnsweredDone,
  processParkAnswersView,
  processHandFinishView,
  type ProcessHandFinishDraft,
  parkAnswerRetryPickStart,
  type ProcessAnswerInFlight,
  type ProcessRunStopHolder,
  type ProcessTurnLimit,
  type ProcessWaitingDetail,
  type ProcessWaitingItemChoice,
  type ProcessWaitingRequestView,
  type ProcessWaitingView,
  type RunNeedsYouActions,
  type RunNeedsYouFocus,
  type RunModelChipSlot,
  type RunModelChipView,
  isProcessGroupOnBranch,
  isProcessReportAccepted,
  isProcessRunAtSignOff,
  isProcessVariantRun,
  isProcessVariantStep,
  PROCESS_ACCEPT_REPORT_COPY,
  PROCESS_VARIANT_COPY,
  processVariantJoinLine,
  processVariantLanes,
  processVariantReport,
  processVariantRunView,
  useProcessRunEvidence,
  type ProcessVariantRunView,
  useGroupSignOff,
  useRunSignOffOutputs,
  useRunSignOffEvidence,
  useProcessDelivery,
  processSignOffAnswerHolds,
  processWaitingTitleLine,
  PROCESS_PARKED_TICK_MS,
  processActionError,
  isStoryPlanningRun,
  useSignOffFiles,
  processStopRef,
  StopDrafts,
  useStopDraft,
  useStopDraftSent,
  type ProcessAnswerFrom,
} from '../../../headless'
import { projectRefView } from '../../../headless/utils/ownerTools'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { Modal } from '../../primitives/Modal'
import {
  IconChevronLeft,
  IconChevronRight,
  IconCopy,
  IconDelete,
  IconDownload,
  IconGroup,
} from '../../icons'
import OverflowMenu, { type OverflowMenuItem } from '../OverflowMenu'
import RichText from '../files/RichText'
import CostChip from '../chips/CostChip'
import LoopChip from '../chips/LoopChip'
import ProjectChip from '../chips/ProjectChip'
import ToneBadge from '../chips/ToneBadge'
import HeaderBar from '../HeaderBar'
import ChatKindTile from '../chat/ChatKindTile'
import { ReviewRunClose } from '../groupStories/ReviewCloseControl'
import { HandFinishOffer } from './HandFinishOffer'
import { useRunSlotsChrome } from './RunSlotsChip'
import StatusMarker from './StatusMarker'
import StepsStrip from './StepsStrip'
import DurationChip from '../chips/DurationChip'
import { downloadDataUri } from '../chat/signoff/download'
import RunModelChip from '../chat/signoff/RunModelChip'
import DependencyBullet from '../stories/DependencyBullet'
import RunCarriedOutChanges from './RunCarriedOutChanges'
import RunPendingChanges from './RunPendingChanges'
import ProcessTryBuildCard from './signoff/ProcessTryBuildCard'
import TestWithMeCard from './signoff/TestWithMeCard'
import { RunSignoffCarriedCard } from './signoff/SignoffCarriedCard'
import AlreadyMergedOffer from './AlreadyMergedOffer'
import CloseUnmergedConfirm from './CloseUnmergedConfirm'
import WorkBranchChangesNote from './WorkBranchChangesNote'
import IntegrationResult from './IntegrationResult'
import { CirclingChip, CirclingNotice } from './CirclingNotice'
import ParkNoteComposer from './ParkNoteComposer'
import FeatureSplitComposer from './FeatureSplitComposer'
import ProofChangeComposer from './ProofChangeComposer'
import RetryChoiceOptions from './RetryChoiceOptions'
import ParkAnswers from './ParkAnswers'
import PartialProofLists from './PartialProofLists'
import PreExistingBreakNotice from './PreExistingBreakNotice'
import RunDetails from './RunDetails'
import RunMissedAnswers from './RunMissedAnswers'
import UnsentStopWords from './UnsentStopWords'
import RunManagerBar from './RunManagerBar'
import RunFullAutoAnswers from './RunFullAutoAnswers'
import { processManagerBudgetView } from '../../../headless/utils/processManagerBudgetView'
import { GOAL_LOOP_COPY, GOAL_ROUND_RESULTS } from '../../../headless/utils/goalLoopViewConstants'
import { useGoalRoundPause } from '../../../headless/hooks/useGoalLoopNavState'
import { useProcessRunManagerHolder } from '../../../headless/hooks/useProcessRunManagerHolder'
import { useRunManagerLimits } from '../../../headless/hooks/useRunManagerLimits'
import { useOptionalProjectsGroups } from '../../../headless/contexts/ProjectsGroupsContext'
import RunStepsCard from './RunStepsCard'
import RunNeedsYouCard, { ManagerLine, RUN_NEEDS_YOU_CARD_ID } from './RunNeedsYouCard'
import RunCauseGroupLine from './RunCauseGroupLine'
import RunThroughIssueReviewEntry from './RunThroughIssueReviewEntry'
import RunClosurePanel from './RunClosurePanel'
import { RunNamedLandingPanel } from './NamedLandingForm'
import RunTurnLimitChip from './RunTurnLimitChip'
import RunPublishNow from './RunPublishNow'
import RunStepSpendChip from './RunStepSpendChip'
import RunModelControl from './RunModelControl'
import { RunManagerChip } from './RunManagerChip'
import RunDiagnosticsView from './RunDiagnosticsView'
import RunChatButton, { type RunChatButtonProps } from './RunChatButton'
import WaitingDelegated from './WaitingDelegated'
import RunChatDock from './RunChatDock'
import { useRunChatUnread } from './useRunChatUnread'
import { readChatsSeen, writeChatsSeen } from '../notifications/chatsSeen'
import StorySignoffReview from './StorySignoffReview'
import ProcessVariantLanes from './ProcessVariantLanes'
import ProcessVariantReport, { ProcessVariantPage } from './ProcessVariantReport'
import RunReportReview from './RunReportReview'
import { VerdictBadge } from '../chat/signoff'
import SignOffOutputPanel from './signoff/SignOffOutputPanel'
import StepPreview from './pipeline/StepPreview'
import StepSidePanel, { type StepPanelTarget } from './pipeline/StepSidePanel'
import NeedsYouLinkParam from './signoff/NeedsYouLinkParam'
import LiveCheckWatchHeader from './LiveCheckWatchHeader'
import PlanGateBlock from './PlanGateBlock'
import { type ProcessRunBranch } from '../../../headless'
import {
  isProcessPublishGate,
  processPublicationView,
  processRunPublishesNow,
} from '../../../headless'
import { isProcessActionsGate } from '../../../headless/utils/colleagueReviewDecision'
import type { ReviewGateAnswer } from '../../../headless/utils/colleagueReviewDecisionTypes'
import { RunPushApprovalCard, RunReviewDecisionCard } from '../chat/ColleagueReviewDecisionCard'
import RunOutsideWaitCard from './RunOutsideWaitCard'
import RunStopCauseCard from './RunStopCauseCard'
import RunGroupStoryAttach from './RunGroupStoryAttach'
import RunWaitCard from './RunWaitCard'
import { isReviewPushApproval } from '../../../headless/utils/colleagueReviewBranchUpdates'
import {
  isOutsideWaitPending,
  processOutsideWaitView,
} from '../../../headless/utils/processOutsideWait'
import { PROCESS_OUTSIDE_WAIT_COPY } from '../../../headless/utils/processOutsideWaitConstants'
import {
  isProcessRunWaitingOnWork,
  processRunWaitView,
  processWaitConfirmView,
} from '../../../headless/utils/processRunWait'
import RunMergeProgress from './RunMergeProgress'
import RunConversationCard from './RunConversationCard'
import RunReviewMergeProgress from './RunReviewMergeProgress'
import ReviewBranchRows from './ReviewBranchRows'
import {
  isRunChatStep,
  runConversationOpenKey,
  runConversationView,
} from '../../../headless/utils/processRunConversation'
import { reviewBranchStopRows } from '../../../headless/utils/colleagueReviewBranchUpdates'
import PublicationChip from './PublicationChip'
import RunPublishCard from './RunPublishCard'
import RunSignoffBase from './RunSignoffBase'
import RunSignoffEvidence from './RunSignoffEvidence'
import AgentPausePanel, { AgentPauseMarker } from './AgentPauseStep'
import {
  useAgentPauseDecision,
  type AgentPauseAction,
  type AgentPauseStepView,
} from '../../../headless'
import type { ChatContext } from '../../../headless/api'
import { runStoryRef } from '../../../headless/utils/runStoryRef'
import { getChatContextKey } from 'thefactory-tools/utils'
import PlanningRunBuild from './PlanningRunBuild'

export type ProcessPipelineProps = {
  /** The top-level run. Drilling into a nested node stays inside this component. */
  runId: string
  /**
   * Open the agent-run chat a leaf owns as a full page — the side panel's ↗.
   * The pipeline never renders a transcript itself; the host knows how.
   */
  onOpenAgentRun?: (ref: ProcessNodeRunRef) => void
  /**
   * Render a leaf's agent-run chat inside the side panel. `onBack` closes the
   * panel — hand it to anything in the content that offers the way back.
   */
  renderAgentRun?: (ref: ProcessNodeRunRef, onBack: () => void) => ReactNode
  /**
   * Open a chat by its context — where a waiting agent's ask went when the
   * person handed it to another agent. The host owns chat navigation.
   */
  onOpenChat?: (context: ChatContext) => void
  /** Open the app of a run's test beside the chat given, for a device it is not served on; without it Open app stays a link. */
  onOpenTestApp?: (context: ChatContext, runId: string) => void
  /** Open the group run a project's run is a leg of. */
  onOpenGroupRun?: (groupRunId: string) => void
  /** Open the project's goal loop from a run that is one of its rounds: its Loop chip goes there. */
  onOpenLoop?: () => void
  /** Open another run's page — the run building a planning run's approved plan. */
  onOpenRun?: (runId: string, projectId: string | undefined) => void
  /**
   * Render the run's own chat in the sidebar docked beside the run. `onClose`
   * closes it. Without it the chat opens through `onOpenChat`. A run that
   * works in its own chat — a step that is turns of it — shows it here as
   * that step's conversation: docked by itself while the step works or an
   * ask waits in it, so the ask is answered on its own card beside the run.
   * On a small screen, or without this, the run's page says so in a row that
   * opens the chat.
   */
  renderChat?: (context: ChatContext, onClose: () => void) => ReactNode
  /** Small screens: the run's chat slides up in a sheet instead of docking beside the run. */
  narrow?: boolean
  /**
   * Render the host's chooser chip for the run's model — the API or a CLI, its
   * model and login — from the slot the run hands it. Without it the run's
   * model is shown read-only.
   */
  renderModelChip?: (slot: RunModelChipSlot) => ReactNode
}

/** The run sits at its story's sign-off — the screen leads with the decision. */
const isStorySignoff = (run: ProcessRun): boolean => isProcessRunAtSignOff(run)

/**
 * A run's pipeline, opened where the run belongs: a feature's run inside its
 * story run, drilled into, so the breadcrumb leads back up however it was
 * reached ({@link processRunEntryOf}).
 */
export default function ProcessPipeline(props: ProcessPipelineProps) {
  const { run } = useProcessRun(props.runId)
  const entry = processRunEntryOf(run, props.runId)
  return (
    <ProcessPipelineAt
      key={[entry.rootId, ...entry.stack].join('/')}
      {...props}
      runId={entry.rootId}
      initialStack={entry.stack}
    />
  )
}

/**
 * The surface a process run is watched on — a pipeline, not a transcript.
 *
 * At a story's sign-off the decision leads, above the steps. Each step is one
 * line — its status, its name (a feature by its chip), what it came to, its time
 * and cost — and a chevron when it produced something: a preview of its output
 * opens the full view in a side panel. Skipped steps are grey and inert.
 * Drilling into a feature's own pipeline stays inside this component with a
 * breadcrumb. Every level — the run, a nested run, a step's panel — offers the
 * one chat of the whole run tree, docked beside the page.
 */
function ProcessPipelineAt({
  runId,
  onOpenAgentRun,
  renderAgentRun,
  onOpenChat,
  onOpenTestApp,
  onOpenGroupRun,
  onOpenLoop,
  onOpenRun,
  renderChat,
  narrow = false,
  renderModelChip,
  initialStack,
}: ProcessPipelineProps & { initialStack: string[] }) {
  const [stack, setStack] = useState<string[]>(initialStack)
  const [panel, setPanel] = useState<StepPanelTarget | null>(null)
  const [reportText, setReportText] = useState<string | undefined>()
  const [needsYouFocus, setNeedsYouFocus] = useState<RunNeedsYouFocus | undefined>()
  const focusNeedsYou = useCallback(
    (itemId: string) => setNeedsYouFocus((prev) => ({ itemId, seq: (prev?.seq ?? 0) + 1 })),
    [],
  )
  const { resolveDependency } = useStories()
  const currentId = stack[stack.length - 1] ?? runId
  const own = useProcessRun(currentId)
  const {
    isLoaded,
    loadError,
    actionError: runActionError,
    run: heldRun,
    resume,
    setTurnLimit,
    attachGroupStory,
    setModel,
    retryIntegration,
    resolveIntegrationConflict,
    sendBack,
    revive,
    cancel,
    listBranches,
    deleteRun,
    askAgent,
    resolveNeedsYou,
    chooseNeedsYouOffer,
    startChanges,
    withdrawChange,
    uploadAnswerFile,
    loadAnswerProjectFiles,
    waitPending,
    decideWait,
    decideAgentPause,
  } = own
  const proofFiles = useSignOffFiles()
  const agentPause = useAgentPauseDecision(heldRun, decideAgentPause)
  const ownRun = agentPause.shownRun
  const answerFiles = useMemo<AnswerFilesSource>(
    () => ({ upload: uploadAnswerFile, loadProjectFiles: loadAnswerProjectFiles }),
    [uploadAnswerFile, loadAnswerProjectFiles],
  )
  const nestedStopId =
    ownRun?.park && isReflectedPark(ownRun.park) ? ownRun.park.childRunId : undefined
  const nested = useProcessRun(nestedStopId)
  const run = ownRun && optimisticMirrorRun(ownRun, nested.answering ? nested.run : undefined)
  const { run: variantParent } = useProcessRun(run?.variant ? run.parentRunId : undefined)
  const variantRoot = run?.variant
    ? variantParent
    : run && isProcessVariantRun(run)
      ? run
      : undefined
  const variantEvidence = useProcessRunEvidence(variantRoot)
  const [variantView, setVariantView] = useState<ProcessVariantRunView | undefined>()
  const cleanup = useProcessCleanup(stack.length === 0 ? runId : undefined)
  const nestedAnswerFiles = useMemo<AnswerFilesSource>(
    () => ({ upload: nested.uploadAnswerFile, loadProjectFiles: nested.loadAnswerProjectFiles }),
    [nested.uploadAnswerFile, nested.loadAnswerProjectFiles],
  )
  const modelChip = useRunModelChip(run, setModel)
  const { settings } = useAppSettings()
  const showDiagnostics = settings.userPreferences.showRunDiagnostics === true
  const { group } = useProcessGroupRun(run?.groupRunId)
  const groupSignsOff = !!group && isProcessGroupOnBranch(group)
  const groupSignOff = useGroupSignOff(groupSignsOff ? group.id : undefined)
  const runOutputs = useRunSignOffOutputs(
    run && !groupSignsOff && isStorySignoff(run) ? run.id : undefined,
    run?.updatedAt,
  )
  const signOffOutputs = groupSignsOff ? groupSignOff : runOutputs
  const signOffDelivery = useProcessDelivery(
    run && isStorySignoff(run) ? { kind: 'run', runId: run.id } : undefined,
    run?.park?.parkedAt,
  )
  const signOffEvidence = useRunSignOffEvidence(
    run?.storyId && !groupSignsOff && isStorySignoff(run) ? run.id : undefined,
    run?.updatedAt,
  )
  const signOffHolds = {
    ...signOffEvidence.section?.holds,
    ...processSignOffAnswerHolds(signOffDelivery.data),
  }
  const integrationModes = run ? processRunIntegrationModes(run, group) : undefined
  const { allProjects: projects } = useProjects()
  const { setDraft, sendMessage } = useChats()
  const [chat, setChat] = useState<{ context: ChatContext; version: number } | null>(null)
  const [chatOpening, setChatOpening] = useState(false)
  const [chatWidth, setChatWidth] = useState<number | undefined>()
  const { run: drilledRoot } = useProcessRun(stack.length > 0 ? runId : undefined)
  const runChat = useProcessRunChat(stack.length > 0 ? drilledRoot : run)
  const runChatContext = runChat.context
  const runChatKey = runChatContext ? getChatContextKey(runChatContext) : undefined
  const pendingAsksByChat = usePendingAsksByChat()
  const runChatUnread = useRunChatUnread(runChatContext)
  const canChat = runChatContext !== undefined && (!!renderChat || !!onOpenChat)
  const atTop = stack.length === 0 && !run?.parentRunId
  const actionError = processActionError({ nested, own: runActionError, chat: runChat.error })
  const openTreeChat = runChat.open

  const showRunChat = useCallback(
    (context: ChatContext) => {
      if (renderChat) {
        setChat((prev) => ({ context, version: (prev?.version ?? 0) + 1 }))
      } else {
        onOpenChat?.(context)
      }
    },
    [renderChat, onOpenChat],
  )
  const openRunChat = useCallback(
    async (draft?: string) => {
      setChatOpening(true)
      const opened = await openTreeChat()
      setChatOpening(false)
      if (!opened) return
      if (draft) setDraft(opened.context, draft)
      showRunChat(opened.context)
    },
    [openTreeChat, setDraft, showRunChat],
  )
  const sendToRunChat = useCallback(
    async (text: string) => {
      setChatOpening(true)
      const opened = await openTreeChat()
      setChatOpening(false)
      if (!opened) return
      showRunChat(opened.context)
      void sendMessage(opened.context, text).catch(() => {})
    },
    [openTreeChat, showRunChat, sendMessage],
  )
  const askAgentAboutStep = useCallback(async () => {
    setChatOpening(true)
    const opened = await askAgent()
    setChatOpening(false)
    if (opened) showRunChat(opened.context)
  }, [askAgent, showRunChat])
  const closeChat = useCallback(() => {
    if (runChatKey) writeChatsSeen(markSeen(readChatsSeen(), runChatKey, new Date().toISOString()))
    setChat(null)
  }, [runChatKey])
  const runChatAsks = runChatKey ? (pendingAsksByChat.get(runChatKey) ?? 0) : 0
  const conversation = run && stack.length === 0 ? runConversationView(run, runChatAsks) : undefined
  const conversationKey =
    run && stack.length === 0 ? runConversationOpenKey(run, runChatAsks) : undefined
  const [conversationOpened, setConversationOpened] = useState<string | undefined>()
  const docksChat = !!renderChat && !narrow
  const chatShown = chat !== null
  useEffect(() => {
    if (!docksChat || !runChatContext || !conversationKey) return
    if (conversationKey === conversationOpened) return
    setConversationOpened(conversationKey)
    if (!chatShown) showRunChat(runChatContext)
  }, [docksChat, runChatContext, conversationKey, conversationOpened, chatShown, showRunChat])
  const openConversation = useCallback(() => {
    if (runChatContext) showRunChat(runChatContext)
  }, [runChatContext, showRunChat])
  const conversationRunId = conversation && canChat ? run?.id : undefined
  const conversationPlan = run?.plan
  const openPanel = useCallback(
    (target: StepPanelTarget) => {
      const inChat =
        conversationPlan !== undefined &&
        target.runId === conversationRunId &&
        isRunChatStep({ plan: conversationPlan }, target.stepId)
      if (inChat) openConversation()
      else setPanel(target)
    },
    [conversationRunId, conversationPlan, openConversation],
  )

  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmStop, setConfirmStop] = useState(false)
  const [branches, setBranches] = useState<ProcessRunBranch[]>([])
  const [alsoBranches, setAlsoBranches] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleted, setDeleted] = useState(false)

  const now = useDurationTimer(run?.totals?.ticking === true)
  const parkedNow = useDurationTimer(run?.status === 'parked', PROCESS_PARKED_TICK_MS)
  const stopNow = useProcessStopClock()
  const parkAlreadyLanded = useProcessRunAlreadyLanded(run, 'stop')
  const runTitle = useRunTitle(run)
  const pauseLine = useGoalRoundPause(run)
  const namedLanding = useProcessRunNamedLanding(run)
  const causeRoot = stack.length > 0 ? drilledRoot : run
  const causeHolder = (nested.run ? nested : own).answering?.stopped ?? nested.run ?? run
  const stopFinding = run ? runStopFinding(run, nested.run ?? run) : undefined
  const fullAuto = useRunFullAuto(run)
  const projectsGroups = useOptionalProjectsGroups()
  const managerRun = useProcessRunManagerHolder(stack.length === 0 ? run : undefined)
  const managerRaisable = managerRun !== undefined && processManagerRaisable(managerRun)
  const managerLimits = useRunManagerLimits(
    run ? { kind: 'run', runId: run.id } : undefined,
    run
      ? processManagerSavesIn(run, group?.groupId, {
          project: (id) => projects.find((p) => p.id === id)?.title,
          group: (id) => projectsGroups?.groups.find((g) => g.id === id)?.title,
        })
      : undefined,
    managerRaisable,
  )
  const stopCause = useProcessRunStopCause(
    causeRoot,
    causeHolder,
    (id) => projects.find((p) => p.id === id)?.title,
  )
  const causeGroup = useRunCauseGroup(
    run && causeHolder
      ? { id: causeHolder.id, scope: run.scope, status: causeHolder.status }
      : undefined,
    run?.id,
    causeHolder?.updatedAt,
  )

  const drillTo = useCallback((childId: string) => {
    setPanel(null)
    setStack((s) => [...s, childId])
  }, [])
  const popTo = useCallback((depth: number) => {
    setPanel(null)
    setStack((s) => s.slice(0, depth))
  }, [])
  const closePanel = useCallback(() => setPanel(null), [])

  const openDelete = useCallback(() => {
    setAlsoBranches(false)
    setBranches([])
    setConfirmDelete(true)
    void listBranches()
      .then(setBranches)
      .catch(() => setBranches([]))
  }, [listBranches])

  const shadowWork = run?.workBranch?.shadow === true
  const runDelete = useCallback(() => {
    setDeleting(true)
    void deleteRun({ deleteBranches: shadowWork || alsoBranches })
      .then(() => {
        setConfirmDelete(false)
        setDeleted(true)
      })
      .finally(() => setDeleting(false))
  }, [deleteRun, alsoBranches, shadowWork])

  if (deleted) {
    return (
      <div className="p-4">
        <Alert variant="info">This process run and everything it produced were deleted.</Alert>
      </div>
    )
  }
  if (loadError) return <Alert variant="error">{loadError.message}</Alert>
  if (!isLoaded) return <div className="p-4 text-sm text-(--text-secondary)">Loading…</div>
  if (!run) return <Alert variant="error">This run no longer exists.</Alert>

  const chatButton: RunChatButtonProps | undefined = canChat
    ? { onOpen: () => void openRunChat(), unread: !chat && runChatUnread }
    : undefined
  const needsYouActions: RunNeedsYouActions | undefined =
    canChat && atTop
      ? {
          resolutions: run.needsYouResolutions,
          projectId: run.projectId,
          onDiscuss: (card) => void openRunChat(runNeedsYouDiscussDraft(card.text)),
          onResolve: (card) =>
            void resolveNeedsYou(card.id, card.resolve.kind, card.resolve.summary),
          onTriage: (cards) => void sendToRunChat(runNeedsYouTriageBrief(cards, run.id)),
          offers: { runId: run.id, onChoose: chooseNeedsYouOffer },
          ...(needsYouFocus ? { focus: needsYouFocus } : {}),
          evidenceStore: evidenceHomeOf(run),
          ...(PROCESS_RUN_TERMINAL_STATUSES.includes(run.status)
            ? {}
            : {
                proof: {
                  add: (file, filed) => proofFiles.add({ kind: 'run', runId: run.id }, file, filed),
                  onSettle: (card, evidenceIds, summary) =>
                    resolveNeedsYou(card.id, 'resolved', summary, evidenceIds),
                },
              }),
        }
      : undefined
  const states = processStepStates(run)
  const projectName = projects.find((p) => p.id === run.projectId)?.title
  const projectTools = projectRefView(run.projectId ?? '', projects).tools
  const amendments = processAmendmentView(run)
  const managerView =
    stack.length === 0 ? processRunManagerView(run, Math.max(now, parkedNow)) : undefined
  const stopRoot = stack.length > 0 ? drilledRoot : run
  const stopHolder = processRunStopHolderOf(run, stopRoot, stopNow)
  const managerLine =
    stopHolder === 'manager' && stopRoot ? processRunManagerLine(stopRoot, stopNow) : undefined
  const signoff = isStorySignoff(run) && !isReflectedPark(run.park!)
  const mergeHold = signoff
    ? signoffRunHold(run, group, (id) => projects.find((p) => p.id === id)?.title ?? id)
    : undefined
  const choose = (
    choice: ProcessResumeChoice,
    note?: string,
    integration?: ProcessIntegrationDecision,
    requestedProof?: readonly ProofKind[],
    retry?: ProcessRetryPick,
    files?: readonly string[],
    recovery?: string,
    from?: ProcessAnswerFrom,
  ) => resume(choice, note, integration, requestedProof, retry, files, recovery, from)
  const alreadyMerged: ProcessAlreadyMergedAction | undefined = parkAlreadyLanded.offer
    ? {
        offer: parkAlreadyLanded.offer,
        busy: parkAlreadyLanded.busy,
        error: parkAlreadyLanded.actionError,
        onSettle: () => void parkAlreadyLanded.settle(),
      }
    : undefined

  const stopActions = nested.run ? nested : own
  const answering = stopActions.answering
  const stopRun = answering?.stopped ?? nested.run ?? run
  const handFinish = processHandFinishView(stopRun, nested.run ? ownRun : undefined)
  const finishByHand = (draft: ProcessHandFinishDraft, at?: number) =>
    (draft.whole ? own : stopActions).finishByHand(draft, at)
  const escalation = (
    answering && stack.length === 0
      ? processRunManagerView(own.answering?.stopped ?? ownRun ?? run, Math.max(now, parkedNow))
      : managerView
  )?.escalation
  const stopManager =
    escalation && (escalation.runId === stopRun.id || escalation.runId === run.id)
      ? escalation
      : undefined
  const stopPark = stopRun.park
  const stopState = stopPark
    ? processStepStates(stopRun).find((st) => st.step.id === stopPark.stepId)
    : undefined
  const stopStepName = stopState?.step.name
  const featureStep = nested.run
    ? states.find((st) => st.step.id === ownRun?.park?.stepId)?.step
    : undefined
  const stopFeatureRef =
    featureStep?.subject?.kind === 'feature' ? runStoryRef(run, featureStep.subject.id) : undefined
  const stopTone = stopPark?.reason === 'gate' ? 'review' : 'on_hold'
  const stopVariant =
    featureStep?.subject?.kind === 'variant'
      ? processVariantLanes(run, variantEvidence.groups, now).lanes.find(
          (lane) => lane.stepId === featureStep.id,
        )
      : undefined
  const waitView =
    stack.length === 0
      ? processRunWaitView(run, waitPending ? { pending: waitPending } : {})
      : undefined
  const stop = processStopRef(run)
  const shownStop =
    run.status === 'parked' || answering !== undefined ? processStopRef(stopRun)?.key : undefined
  const ofLoop = run.goalRound !== undefined
  const showStopCard =
    !ofLoop &&
    (run.status === 'parked' || answering !== undefined) &&
    !processRunAnsweredDone(run, answering) &&
    !signoff &&
    !isProcessRunWaitingOnWork(stopRun) &&
    !!stopPark &&
    (!nestedStopId || !!nested.run)
  const stopCauseHeld = stopCause.view?.state !== 'offer' ? stopCause.view : undefined
  const managerStatus = stopHolder === 'manager' ? managerView?.status : undefined
  const stripEntries = processRunStripEntries(run, stopHolder, pauseLine !== undefined)
  const variantLanes =
    variantRoot && !run.variant ? processVariantLanes(run, variantEvidence.groups, now) : undefined
  const variantReport = variantRoot
    ? processVariantReport(variantRoot, variantEvidence.groups, now)
    : undefined
  const variantSection = run.variant
    ? variantReport?.sections.find((one) => one.lane.runId === run.id)
    : undefined
  const shownView = variantLanes ? processVariantRunView(run, signoff, variantView) : undefined
  const namedAtSignOff =
    namedLanding && signoff && processNamedLandingAsks(run) && shownView !== 'lanes'
      ? namedLanding
      : undefined
  const joinLine = variantLanes ? processVariantJoinLine(variantLanes) : undefined
  const pipelineStates = variantLanes
    ? states.filter((state) => !isProcessVariantStep(state.step))
    : states
  const stepsCard = (className?: string) => (
    <RunStepsCard
      line={runStepsLine(stripEntries)}
      total={stripEntries.length}
      defaultOpen={stack.length > 0 || run.status === 'running' || (!!variantLanes && !signoff)}
      {...(className !== undefined ? { className } : {})}
    >
      <ol className="m-0 flex list-none flex-col p-0">
        {pipelineStates.map((state, at) => (
          <PipelineNode
            key={state.step.id}
            run={run}
            state={state}
            now={now}
            stopHolder={stopHolder}
            managerLine={managerLine}
            addedTag={amendments.addedSteps[state.step.id]}
            resolveDependency={resolveDependency}
            onDrill={drillTo}
            onOpenPanel={openPanel}
            {...(onOpenGroupRun ? { onOpenGroupRun } : {})}
            {...(!ofLoop && agentPause.step?.stepId === state.step.id
              ? { agentPause: { view: agentPause.step, onDecide: agentPause.decide } }
              : {})}
            {...(joinLine &&
            at === 0 &&
            variantLanes &&
            variantLanes.ended < variantLanes.lanes.length
              ? { waitLine: joinLine }
              : {})}
          />
        ))}
      </ol>
    </RunStepsCard>
  )
  const baseView = signoff ? undefined : processBaseMovedView(own.answering?.stopped ?? run)
  const answers = processRunAnswers(run)
  const access = accessRecordSection(run.accessRecords, accessRecordProjectNames(projects))
  const runDetails = (className?: string) => (
    <RunDetails
      {...(managerView?.preRead ? { preRead: managerView.preRead } : {})}
      workAdded={amendments.notes}
      {...(stack.length === 0 ? { cleanup } : {})}
      {...(baseView ? { base: baseView } : {})}
      {...(answers ? { answers } : {})}
      {...(access ? { access } : {})}
      onChooseBase={(choice) => choose(choice)}
      {...(own.answering ? { answering: own.answering.choice } : {})}
      {...(className !== undefined ? { className } : {})}
    />
  )
  const signoffDetails = (className?: string, carried?: SignoffCarriedView) => (
    <>
      <ProcessTryBuildCard runId={run.id} />
      <TestWithMeCard
        runId={run.id}
        {...(renderModelChip
          ? {
              renderModelChip: (slot: LaunchModelChipSlot) =>
                renderModelChip({
                  ...slot,
                  chatContext: processRunChatContext(run),
                  note: TEST_SESSION_COPY.chipNote,
                }),
            }
          : {})}
        onOpenChat={({ context }) => showRunChat(context)}
        {...(onOpenTestApp ? { onOpenTestApp } : {})}
      />
      <RunSignoffCarriedCard
        runId={run.id}
        carried={carried}
        screens={run.changeScreensDecision?.need}
      />
      {runDetails(className)}
    </>
  )

  return (
    <StopDrafts
      stop={shownStop}
      place={{ id: stopRun.id, label: featureStep?.name }}
      owner={run.id}
    >
      <RunChatDraftScope open={canChat ? (draft) => void openRunChat(draft) : undefined}>
        <RunChatDock
          open={!!renderChat && (!!chat || chatOpening)}
          narrow={narrow}
          onClose={closeChat}
          {...(chatWidth !== undefined ? { initialWidth: chatWidth } : {})}
          onWidthChange={setChatWidth}
          {...(chat && renderChat
            ? {
                chat: <Fragment key={chat.version}>{renderChat(chat.context, closeChat)}</Fragment>,
              }
            : {})}
        >
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <RunHead
              pauseLine={pauseLine}
              {...(group ? { group } : {})}
              now={now}
              run={run}
              {...(runTitle ? { title: runTitle } : {})}
              stopHolder={stopHolder}
              {...(projectName ? { projectName } : {})}
              projectTools={projectTools}
              {...(onOpenLoop ? { onOpenLoop } : {})}
              depth={stack.length}
              onCrumb={popTo}
              onCancel={() => setConfirmStop(true)}
              onDelete={openDelete}
              onSetTurnLimit={setTurnLimit}
              {...(modelChip
                ? {
                    model: {
                      view: modelChip.view,
                      ...(renderModelChip && modelChip.view.editable
                        ? {
                            chip: renderModelChip({
                              ...modelChip.slot,
                              chatContext: processRunChatContext(run),
                              note: modelChip.view.note,
                            }),
                          }
                        : {}),
                    },
                  }
                : {})}
              {...(managerView && managerRun
                ? {
                    manager: {
                      view:
                        managerRun === run
                          ? managerView
                          : processRunManagerView(managerRun, Math.max(now, parkedNow)),
                      budget: processManagerBudgetView(managerRun, managerLimits.raised),
                      ...processManagerRaiseOffer(managerLimits.raise, managerRaisable),
                    },
                  }
                : {})}
              reportText={signoff ? reportText : undefined}
              {...(chatButton ? { chat: chatButton } : {})}
              {...(run.groupRunId && onOpenGroupRun
                ? { onOpenGroup: () => onOpenGroupRun(run.groupRunId!) }
                : {})}
            />
            <>
              {isStoryPlanningRun(run) && run.projectId && run.storyId ? (
                <PlanningRunBuild
                  run={{
                    id: run.id,
                    ledger: run.ledger,
                    projectId: run.projectId,
                    storyId: run.storyId,
                  }}
                  {...(onOpenRun ? { onOpenRun } : {})}
                />
              ) : null}
              {actionError && !signoff ? (
                <div
                  role="alert"
                  className="mx-3 mt-3 rounded-md px-2.5 py-2 text-[12px]"
                  style={{
                    background: 'var(--status-stuck-soft-bg)',
                    border: '1px solid var(--status-stuck-soft-border)',
                    color: 'var(--status-stuck-soft-fg)',
                  }}
                >
                  {actionError}
                </div>
              ) : null}

              {conversation?.due && !(renderChat && chat) ? (
                <RunConversationCard
                  view={conversation}
                  {...(canChat ? { onOpen: openConversation } : {})}
                />
              ) : null}
              <WorkBranchChangesNote run={run} />
              <RunGroupStoryAttach run={run} onAttach={attachGroupStory} />
              {waitView ? (
                <RunWaitCard
                  view={waitView}
                  confirmOf={(action) => processWaitConfirmView(action, run)}
                  onDecide={decideWait}
                />
              ) : null}

              <RunMissedAnswers
                missed={causeGroup.missed}
                onClose={causeGroup.closeMissed}
                {...(onOpenRun
                  ? {
                      onOpenRun: ({ runId, scope }) =>
                        onOpenRun(runId, scope.kind === 'project' ? scope.projectId : undefined),
                    }
                  : {})}
              />
              <UnsentStopWords className="mx-3 mt-3" />
              {stopCauseHeld ? (
                <RunStopCauseCard
                  view={stopCauseHeld}
                  {...(renderChat || onOpenChat ? { onOpenChat: showRunChat } : {})}
                />
              ) : showStopCard && stopRun.park ? (
                <RunNeedsYouCard
                  where={
                    <>
                      {stopFeatureRef ? (
                        <DependencyBullet dependency={stopFeatureRef} interactive />
                      ) : null}
                      {stopVariant ? (
                        <ToneBadge tone={stopTone}>{stopVariant.label}</ToneBadge>
                      ) : null}
                      {stopStepName ? <ToneBadge tone={stopTone}>{stopStepName}</ToneBadge> : null}
                    </>
                  }
                  tone={stopTone}
                  {...(stopFinding ? { finding: stopFinding } : {})}
                  {...(answering
                    ? { label: PARK_ANSWERS_COPY.answerSent }
                    : isOutsideWaitPending(stopRun.park)
                      ? { label: PROCESS_OUTSIDE_WAIT_COPY.onHold }
                      : {})}
                  {...(canChat ? { onAskManager: () => void openRunChat() } : {})}
                >
                  {causeGroup.view ? (
                    <RunCauseGroupLine
                      view={causeGroup.view}
                      answerScope={causeGroup.answerScope}
                      onAnswerScope={causeGroup.setAnswerScope}
                    />
                  ) : null}
                  {stopCause.view?.state === 'offer' ? (
                    <RunStopCauseCard
                      view={stopCause.view}
                      embedded
                      busy={stopCause.busy}
                      error={stopCause.error}
                      onTake={stopCause.take}
                    />
                  ) : null}
                  <ParkBlock
                    run={stopRun}
                    root={run}
                    managerLine={undefined}
                    {...(stopManager ? { manager: stopManager } : {})}
                    embedded
                    {...(answering ? { answering } : {})}
                    answerFiles={nested.run ? nestedAnswerFiles : answerFiles}
                    {...(alreadyMerged && !nested.run ? { alreadyMerged } : {})}
                    onChoose={(
                      choice,
                      note,
                      integration,
                      requestedProof,
                      retry,
                      files,
                      recovery,
                      from,
                    ) => {
                      const sending = stopActions.resume(
                        choice,
                        note,
                        integration,
                        requestedProof,
                        retry,
                        files,
                        recovery,
                        from,
                      )
                      if (!recovery) causeGroup.answerOthers(choice, note)
                      return sending
                    }}
                    onAnswer={(choice, parkedAt) =>
                      stopActions.resume(
                        choice,
                        undefined,
                        undefined,
                        undefined,
                        undefined,
                        undefined,
                        undefined,
                        { parkedAt },
                      )
                    }
                    onAnswerGate={stopActions.answerGate}
                    onStopRun={() => setConfirmStop(true)}
                    onChangeProof={(draft, parkedAt) => stopActions.changeProof(draft, parkedAt)}
                    onSplitFollowUp={(draft, parkedAt) =>
                      stopActions.splitFollowUp(draft, parkedAt)
                    }
                    onAnswerRequest={(actionId, choice) =>
                      void stopActions.answerWaitingRequest(actionId, choice)
                    }
                    onDelegate={(note, parkedAt) =>
                      stopActions.delegate(note, parkedAt).then((d) => d !== undefined)
                    }
                    {...(canChat && atTop && !nested.run ? { onAskAgent: askAgentAboutStep } : {})}
                    {...(renderChat || onOpenChat ? { onOpenChat: showRunChat } : {})}
                    onDrill={drillTo}
                    {...(renderAgentRun && stopState
                      ? {
                          onOpenTranscript: (ref: ProcessNodeRunRef) =>
                            openPanel({
                              runId: stopRun.id,
                              stepId: stopState.step.id,
                              entryId: entryIdOf(stopState, ref),
                            }),
                        }
                      : {})}
                  />
                  {handFinish ? (
                    <HandFinishOffer
                      key={processStopRef(stopRun)?.key}
                      parkedAt={stopPark?.parkedAt}
                      view={handFinish}
                      busy={answering !== undefined || own.answering !== undefined}
                      onSend={finishByHand}
                    />
                  ) : null}
                </RunNeedsYouCard>
              ) : managerStatus ? (
                <RunManagerBar
                  status={managerStatus}
                  {...(managerView?.waits ? { waits: managerView.waits } : {})}
                  {...(stopRun.park
                    ? { headline: stripRunSlotWaitParenthetical(stopRun.park.message) }
                    : {})}
                  {...(canChat ? { onOpenChat: () => void openRunChat() } : {})}
                />
              ) : null}
              {fullAuto && stack.length === 0 ? <RunFullAutoAnswers fullAuto={fullAuto} /> : null}

              <ReviewRunClose run={run} />
              {signoff ? null : (
                <RunMergeProgress run={run} onResolve={resolveIntegrationConflict} />
              )}
              {stack.length === 0 ? <RunReviewMergeProgress run={run} /> : null}
              {signoff ? null : (
                <IntegrationResult
                  key={stop?.key}
                  run={run}
                  {...(integrationModes ? { modes: integrationModes } : {})}
                  onRetry={retryIntegration}
                  onResolve={resolveIntegrationConflict}
                  error={actionError}
                />
              )}

              {stack.length === 0 ? (
                <RunPendingChanges run={run} onStart={startChanges} onRemove={withdrawChange} />
              ) : null}
              {stack.length === 0 && signoff ? <RunCarriedOutChanges run={run} /> : null}
              {stack.length === 0 && !signoff && run.issueReview ? (
                <div className="mx-3 mt-3 rounded-xl border border-(--status-done-soft-border) bg-(--status-done-soft-bg) px-4 py-3 sm:px-5">
                  <RunThroughIssueReviewEntry
                    entry={runThroughIssueReviewEntry(run, 0)}
                    {...(projectName ? { projectName } : {})}
                  />
                </div>
              ) : null}

              {variantLanes && shownView === 'lanes' ? (
                <>
                  {signoff && variantReport ? (
                    <RunNeedsYouCard
                      tone="review"
                      where={
                        <VerdictBadge
                          verdict={variantReport.verdict}
                          {...(variantReport.tally ? { tally: variantReport.tally } : {})}
                        />
                      }
                    >
                      <div className="text-[17px] font-semibold leading-snug text-(--text-primary)">
                        {PROCESS_VARIANT_COPY.reportReady}
                      </div>
                      <div>
                        <Button size="sm" onClick={() => setVariantView('report')}>
                          {PROCESS_VARIANT_COPY.readReport}
                        </Button>
                      </div>
                    </RunNeedsYouCard>
                  ) : null}
                  <ProcessVariantLanes
                    view={variantLanes}
                    onOpen={(lane) => lane.runId && drillTo(lane.runId)}
                    onOpenReport={() => setVariantView('report')}
                  />
                  {stepsCard()}
                  {runDetails()}
                </>
              ) : variantLanes && !signoff && variantReport ? (
                <div className="mx-auto w-full max-w-[1120px] px-3 pb-4 pt-3 sm:px-6">
                  <ProcessVariantReport
                    view={variantReport}
                    projectId={evidenceHomeOf(run)}
                    {...(isProcessReportAccepted(run)
                      ? {
                          top: (
                            <div
                              role="note"
                              className="rounded-lg border border-(--status-done-soft-border) bg-(--status-done-soft-bg) px-3 py-2.5 text-[13px] text-(--text-primary)"
                            >
                              {PROCESS_ACCEPT_REPORT_COPY.accepted}
                            </div>
                          ),
                        }
                      : {})}
                    onOpenSteps={() => setVariantView('lanes')}
                  />
                  {runDetails('')}
                </div>
              ) : signoff && !run.storyId ? (
                <div className="mx-auto w-full max-w-[1120px] px-3 pb-4 pt-3 sm:px-6">
                  <RunReportReview
                    answerHolds={signOffHolds}
                    run={run}
                    {...(stopFinding ? { finding: stopFinding } : {})}
                    now={now}
                    choices={processRunParkChoices(run)}
                    {...(stopManager ? { manager: stopManager } : {})}
                    {...(canChat ? { onAskManager: () => void openRunChat() } : {})}
                    {...(run.workBranch && isIntegratingApproval(run, 'approve')
                      ? { workBranch: run.workBranch }
                      : {})}
                    {...(integrationModes ? { integrationModes } : {})}
                    {...(run.proofUnavailable ? { proofUnavailable: run.proofUnavailable } : {})}
                    integration={
                      <>
                        <SignoffPublication run={run} />
                        <RunSignoffBase
                          run={run}
                          delivery={signOffDelivery}
                          choices={processRunParkChoices(run)}
                          holds={signOffHolds}
                        />
                        <IntegrationResult
                          key={stop?.key}
                          run={run}
                          embedded
                          {...(integrationModes ? { modes: integrationModes } : {})}
                          onRetry={retryIntegration}
                          onResolve={resolveIntegrationConflict}
                        />
                      </>
                    }
                    steps={stepsCard('')}
                    details={signoffDetails('', signoffCarriedView([run]))}
                    {...(namedAtSignOff ? { namedLanding: namedAtSignOff } : {})}
                    {...(own.answering ? { answering: own.answering } : {})}
                    {...(stop ? { stop } : {})}
                    onChoose={(choice, note, integration, requestedProof, parkedAt) =>
                      choose(
                        choice,
                        note,
                        integration,
                        requestedProof,
                        undefined,
                        undefined,
                        undefined,
                        { parkedAt },
                      )
                    }
                    error={actionError}
                    {...(variantLanes ? { onOpenSteps: () => setVariantView('lanes') } : {})}
                    onReportText={setReportText}
                  />
                </div>
              ) : signoff && run.storyId ? (
                <div className="mx-auto w-full max-w-[1120px] px-3 pb-4 pt-3 sm:px-6">
                  <NeedsYouLinkParam onItem={focusNeedsYou} />
                  <NeedsYouScope value={needsYouActions}>
                    <StorySignoffReview
                      answerHolds={signOffHolds}
                      projectId={evidenceHomeOf(run)}
                      storyId={run.storyId}
                      storyRunId={run.id}
                      {...(stopFinding ? { finding: stopFinding } : {})}
                      {...(run.featureSplits ? { featureSplits: run.featureSplits } : {})}
                      choices={processRunParkChoices(run)}
                      {...(stopManager ? { manager: stopManager } : {})}
                      {...(canChat ? { onAskManager: () => void openRunChat() } : {})}
                      integration={
                        <>
                          <RunSignoffEvidence
                            evidence={signOffEvidence}
                            projectId={evidenceHomeOf(run)}
                            onCapture={(note) => void choose('request-changes', note)}
                          />
                          <SignoffPublication run={run} />
                          <RunSignoffBase
                            run={run}
                            delivery={signOffDelivery}
                            choices={processRunParkChoices(run)}
                            holds={signOffHolds}
                          />
                          <IntegrationResult
                            key={stop?.key}
                            run={run}
                            embedded
                            {...(integrationModes ? { modes: integrationModes } : {})}
                            onRetry={retryIntegration}
                            onResolve={resolveIntegrationConflict}
                          />
                        </>
                      }
                      steps={stepsCard('')}
                      details={signoffDetails('')}
                      droppedAccepted={processDroppedChangeGroups(run)}
                      {...(namedAtSignOff ? { namedLanding: namedAtSignOff } : {})}
                      {...(run.proofUnavailable ? { proofUnavailable: run.proofUnavailable } : {})}
                      {...(run.changeUiPaths ? { changeUiPaths: run.changeUiPaths } : {})}
                      {...(run.changeScreensDecision
                        ? { changeScreensDecision: run.changeScreensDecision }
                        : {})}
                      {...(run.workBranch && isIntegratingApproval(run, 'approve')
                        ? { workBranch: run.workBranch, wayless: processSignOffWayless(run) }
                        : {})}
                      {...(integrationModes ? { integrationModes } : {})}
                      {...(own.answering ? { answering: own.answering } : {})}
                      {...(stop ? { stop } : {})}
                      onChoose={(choice, note, integration, requestedProof, parkedAt) =>
                        choose(
                          choice,
                          note,
                          integration,
                          requestedProof,
                          undefined,
                          undefined,
                          undefined,
                          { parkedAt },
                        )
                      }
                      error={actionError}
                      {...(mergeHold
                        ? {
                            mergeHold: {
                              ...mergeHold,
                              ...(onOpenGroupRun
                                ? { onOpenGroup: () => onOpenGroupRun(run.groupRunId!) }
                                : {}),
                            },
                          }
                        : {})}
                      onReportText={setReportText}
                      onOpenStep={openPanel}
                      extraChips={signOffOutputs.outputs.map((chip) => ({
                        key: chip.key,
                        row: chip.row,
                        content: (
                          <SignOffOutputPanel
                            view={chip.panel}
                            actions={signOffOutputs.outputActions}
                          />
                        ),
                      }))}
                    />
                  </NeedsYouScope>
                </div>
              ) : (
                <>
                  {variantSection ? (
                    <ProcessVariantPage section={variantSection} projectId={evidenceHomeOf(run)} />
                  ) : null}
                  {stepsCard()}
                  {runDetails()}
                </>
              )}

              {stack.length === 0 && namedLanding && !namedAtSignOff ? (
                <RunNamedLandingPanel action={namedLanding} />
              ) : null}

              <RunDiagnosticsView runId={currentId} enabled={showDiagnostics} />

              <RunEnding
                run={run}
                onSendBack={sendBack}
                onRevive={revive}
                {...(onOpenLoop ? { onOpenLoop } : {})}
                pauseLine={pauseLine}
              />
              {stack.length === 0 ? <RunClosurePanel run={run} /> : null}
            </>

            {confirmStop ? (
              <Modal
                isOpen
                onClose={() => setConfirmStop(false)}
                title={PROCESS_STOP_CONFIRM_COPY.title}
                size="sm"
              >
                <div className="flex flex-col gap-3 text-[13px] text-(--text-secondary)">
                  <p className="m-0">{PROCESS_STOP_CONFIRM_COPY.body}</p>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setConfirmStop(false)}>
                      {PROCESS_STOP_CONFIRM_COPY.cancel}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        setConfirmStop(false)
                        void cancel()
                      }}
                    >
                      {PROCESS_STOP_CONFIRM_COPY.confirm}
                    </Button>
                  </div>
                </div>
              </Modal>
            ) : null}

            {confirmDelete ? (
              <Modal
                isOpen
                onClose={() => setConfirmDelete(false)}
                title="Delete this process run?"
                size="sm"
              >
                <div className="flex flex-col gap-3 text-[13px] text-(--text-secondary)">
                  <p className="m-0">
                    This removes the run and everything it produced — every step’s agent-run chat
                    and its record. This cannot be undone.
                  </p>
                  {shadowWork ? null : branches.length > 0 ? (
                    <label className="flex items-start gap-2 rounded-md border border-(--border-subtle) bg-(--surface-sunken) p-2.5">
                      <input
                        type="checkbox"
                        className="mt-0.5"
                        checked={alsoBranches}
                        onChange={(e) => setAlsoBranches(e.target.checked)}
                      />
                      <span className="min-w-0">
                        <span className="font-medium text-(--text-primary)">
                          Also delete {branches.length} git branch
                          {branches.length === 1 ? '' : 'es'}
                        </span>
                        <span className="mt-1 flex flex-col gap-0.5 font-mono text-[11px] text-(--text-muted)">
                          {branches.map((b) => (
                            <span key={`${b.projectId}:${b.branch}`} className="truncate">
                              {b.branch}
                            </span>
                          ))}
                        </span>
                      </span>
                    </label>
                  ) : (
                    <p className="m-0 text-[12px] text-(--text-muted)">
                      No review branches were found for this run.
                    </p>
                  )}
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmDelete(false)}
                      disabled={deleting}
                    >
                      Cancel
                    </Button>
                    <Button variant="danger" size="sm" onClick={runDelete} disabled={deleting}>
                      {deleting ? 'Deleting…' : 'Delete run'}
                    </Button>
                  </div>
                </div>
              </Modal>
            ) : null}
          </div>
          {panel ? (
            <StepSidePanel
              target={panel}
              onClose={closePanel}
              {...(renderAgentRun ? { renderAgentRun } : {})}
              {...(onOpenAgentRun ? { onOpenAgentRun } : {})}
              {...(chatButton ? { chat: chatButton } : {})}
            />
          ) : null}
        </RunChatDock>
      </RunChatDraftScope>
    </StopDrafts>
  )
}

/** Anything inside the run — its sign-off, a step's panel — can open the run's chat with a draft. */
function RunChatDraftScope({
  open,
  children,
}: {
  open: ((draft: string) => void) | undefined
  children: ReactNode
}) {
  return open ? <RunChatDraftProvider value={open}>{children}</RunChatDraftProvider> : children
}

/** The sign-off's "Needs you" cards can be discussed and settled — when the run has a chat to discuss them in. */
function NeedsYouScope({
  value,
  children,
}: {
  value: RunNeedsYouActions | undefined
  children: ReactNode
}) {
  return value ? <RunNeedsYouProvider value={value}>{children}</RunNeedsYouProvider> : children
}

function entryIdOf(
  state: ReturnType<typeof processStepStates>[number],
  ref: ProcessNodeRunRef,
): string | undefined {
  return state.entries.find((e) => e.runRef?.runId === ref.runId)?.id
}

/**
 * The run header — the chat header's layout: the run tile, the run's title and
 * status, then its story, process and project with its time and spend; on the
 * right the manager, model and turn limit, the Group chip for a group's leg,
 * the run's chat, Stop while the run can still do work, and ⋯ for the rare
 * ones (copy the link, download the report, delete — which still asks first).
 * A nested run leads with the breadcrumb back up; its chat button opens the
 * whole run's chat, like the top run's. A goal loop's round is its loop's alone
 * to stop and to set: the Loop chip leads there. Under it, the steps strip.
 */
export function RunHead({
  run,
  title = run.title,
  stopHolder,
  depth,
  now,
  projectName,
  projectTools = false,
  onCrumb,
  onCancel,
  onDelete,
  onOpenGroup,
  group,
  onSetTurnLimit,
  model,
  manager,
  reportText,
  chat,
  onOpenLoop,
  pauseLine,
}: {
  run: ProcessRun
  /** The run's title as the header says it; the run's own when left out. */
  title?: string
  /** Who has the stop the run waits at — its agent manager, or the person. */
  stopHolder: ProcessRunStopHolder | undefined
  depth: number
  now: number
  /** The run's project, named on the line under the title. */
  projectName?: string
  /** The run's project is an owner's tools: named by the tools chip, never as a project. */
  projectTools?: boolean
  onCrumb: (depth: number) => void
  onCancel: () => void
  onDelete?: () => void
  onOpenGroup?: () => void
  /** The group run the run is a leg of, when at hand: an independent leg signs off on its own run. */
  group?: Pick<ProcessGroupRun, 'legs'>
  /** Hold the run's step agents to a turn limit from their next step on. */
  onSetTurnLimit?: (limit: ProcessTurnLimit) => Promise<boolean>
  /** The run's model chip, and the host's chooser chip while it can change; read-only without it. */
  model?: { view: RunModelChipView; chip?: ReactNode }
  /** The run's agent manager: its model, how far it goes and its limits. */
  manager?: {
    view: ProcessRunManagerView
    budget: ProcessManagerBudgetView
    raise?: ProcessManagerRaise
    error?: string
  }
  reportText?: string
  /** The whole run tree's chat: open it, and whether it has news. */
  chat?: RunChatButtonProps
  /** Opens the goal loop the run is a round of. */
  onOpenLoop?: () => void
  /** That the loop's round the run is stands still, and when it goes on. */
  pauseLine?: string | undefined
}) {
  const slots = useRunSlotsChrome(run.id)
  const badge = pauseLine ? GOAL_ROUND_RESULTS.paused : processRunBadge(run, now, stopHolder, group)
  const spend = processRunSpend(run)
  const workMs = processRunWorkMs(run, now)
  const publication = processPublicationView(run.publication)
  const storyRef = runStoryRef(run)
  const modelView = model?.view ?? processRunModelChipView(run)
  const steps = useMemo(
    () => processRunStripEntries(run, stopHolder, pauseLine !== undefined),
    [run, stopHolder, pauseLine],
  )
  const ofLoop = run.goalRound !== undefined
  const stoppable =
    !ofLoop && (run.status === 'running' || run.status === 'pending' || run.status === 'parked')
  const menu: OverflowMenuItem[] = [
    ...(typeof navigator !== 'undefined' && navigator.clipboard
      ? [
          {
            key: 'copy-link',
            label: 'Copy run link',
            icon: <IconCopy className="size-4" />,
            onSelect: () => void navigator.clipboard.writeText(window.location.href),
          },
        ]
      : []),
    ...(reportText
      ? [
          {
            key: 'download-report',
            label: 'Download report',
            icon: <IconDownload className="size-4" />,
            onSelect: () =>
              downloadDataUri(
                `data:text/markdown;charset=utf-8,${encodeURIComponent(reportText)}`,
                `${fileNameSlug(run.title, 'report')}.md`,
              ),
          },
        ]
      : []),
    ...(depth === 0 && onDelete
      ? [
          {
            key: 'delete',
            label: 'Delete run…',
            icon: <IconDelete className="size-4" />,
            destructive: true,
            onSelect: onDelete,
          },
        ]
      : []),
  ]
  const where = [run.plan.name, projectTools ? undefined : projectName].filter(Boolean).join(' · ')
  return (
    <div className="sticky top-0 z-10 flex flex-col">
      <HeaderBar
        leading={
          <>
            {depth > 0 ? (
              <nav className="flex items-center gap-1 text-[12px]">
                <button
                  type="button"
                  className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-(--text-muted) hover:bg-(--surface-hover) hover:text-(--text-primary)"
                  onClick={() => onCrumb(0)}
                >
                  <IconChevronLeft className="size-3.5" />
                  Top
                </button>
                {Array.from({ length: depth - 1 }).map((_, i) => (
                  <span key={i} className="flex items-center gap-1">
                    <span className="text-(--border-strong)">/</span>
                    <button
                      type="button"
                      className="rounded px-1 py-0.5 text-(--text-muted) hover:bg-(--surface-hover) hover:text-(--text-primary)"
                      onClick={() => onCrumb(i + 1)}
                    >
                      …
                    </button>
                  </span>
                ))}
                <span className="text-(--border-strong)">/</span>
              </nav>
            ) : null}
            <ChatKindTile kind="run" />
          </>
        }
        title={title}
        pill={
          <>
            <ToneBadge tone={badge.tone}>{badge.label}</ToneBadge>
            {slots.chip}
          </>
        }
        meta={
          <>
            {storyRef ? <DependencyBullet dependency={storyRef} interactive /> : null}
            {projectTools && !storyRef && projectName ? (
              <ProjectChip label={projectName} tools nonActionable className="shrink-0" />
            ) : null}
            {run.goalRound ? <LoopChip {...(onOpenLoop ? { onOpen: onOpenLoop } : {})} /> : null}
            {publication ? <PublicationChip view={publication} /> : null}
            {where ? <span className="min-w-0 truncate">{where}</span> : null}
            {workMs !== undefined ? (
              <DurationChip
                label={formatProcessDuration(workMs)}
                details={processTimeDetailsView(run.totals?.time, workMs, run.totals?.manager)}
                title="Time spent working, across every attempt"
              />
            ) : null}
            {spend ? <CostChip label={spend.label} cost={run.totals} title={spend.title} /> : null}
          </>
        }
        trailing={
          <>
            {manager && depth === 0 && !ofLoop ? (
              <RunManagerChip
                view={manager.view}
                budget={manager.budget}
                {...(manager.raise ? { raise: manager.raise } : {})}
                {...(manager.error ? { error: manager.error } : {})}
              />
            ) : null}
            <RunModelControl
              view={modelView}
              {...(model?.chip && !ofLoop ? { chip: model.chip } : {})}
            />
            <RunTurnLimitChip
              run={run}
              {...(stoppable && onSetTurnLimit ? { onSet: onSetTurnLimit } : {})}
            />
            <RunStepSpendChip run={run} />
            {depth === 0 && !ofLoop && processRunPublishesNow(run) ? (
              <RunPublishNow
                runId={run.id}
                {...(run.park ? { parkedAt: run.park.parkedAt } : {})}
                align="end"
              />
            ) : null}
            {onOpenGroup && depth === 0 ? (
              <button
                type="button"
                onClick={onOpenGroup}
                aria-label={SIGNOFF_GROUP_CHIP_TITLE}
                title={SIGNOFF_GROUP_CHIP_TITLE}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-(--border-default) px-2.5 text-[12px] text-(--text-secondary) hover:bg-(--surface-hover)"
              >
                <IconGroup className="size-4" />
                {SIGNOFF_GROUP_CHIP_LABEL}
              </button>
            ) : null}
            {chat ? <RunChatButton {...chat} /> : null}
            {stoppable ? (
              <button
                type="button"
                onClick={onCancel}
                aria-label="Stop the run"
                title="Stop the run"
                className="inline-flex size-8 items-center justify-center rounded-md border border-(--border-default) bg-(--surface-raised) hover:bg-(--surface-hover)"
              >
                <span
                  aria-hidden
                  className="size-3 rounded-[2px]"
                  style={{ background: 'var(--status-stuck-bg)' }}
                />
              </button>
            ) : null}
            {menu.length > 0 ? <OverflowMenu items={menu} /> : null}
          </>
        }
      >
        {slots.panel}
      </HeaderBar>
      <StepsStrip model={{ label: STEPS_STRIP_LABELS.steps, entries: steps }} />
    </div>
  )
}

/**
 * One step: its status, its name (a feature by its chip alone), what it came
 * to in a line, its time and cost, and a chevron when it produced something to
 * preview. A skipped or not-needed step is grey with no chips and no chevron.
 * A step the run carried on past although it was never proven wears the gold
 * "Accepted unchecked" pill, and its line says who accepted it.
 * The step a run is parked on (other than its sign-off) carries its decision
 * inline; a feature the run is on opens its stages by itself.
 */
export function PipelineNode({
  run,
  state,
  now,
  stopHolder,
  managerLine,
  addedTag,
  resolveDependency,
  onDrill,
  onOpenPanel,
  onOpenGroupRun,
  waitLine,
  agentPause,
}: {
  run: ProcessRun
  state: ReturnType<typeof processStepStates>[number]
  now: number
  /** Who has the stop the run waits at — its agent manager, or the person. */
  stopHolder: ProcessRunStopHolder | undefined
  /** What the manager is doing on the stop, while it has it. */
  managerLine: string | undefined
  addedTag: string | undefined
  /** Whether a feature's reference resolves to a story the app has loaded. */
  resolveDependency: ReturnType<typeof useStories>['resolveDependency']
  onDrill: (childRunId: string) => void
  onOpenPanel: (target: StepPanelTarget) => void
  /** Open the group run a group's step runs its legs as. */
  onOpenGroupRun?: (groupRunId: string) => void
  /** What a step says while it waits for the run's variants. */
  waitLine?: string
  /** The step's paused agent: why, and the person's Resume, Retry step and Stop run. */
  agentPause?: { view: AgentPauseStepView; onDecide: (action: AgentPauseAction) => void }
}) {
  const paused = agentPause?.view.kind === 'paused' ? agentPause.view : undefined
  const parkStepId = run.park?.stepId
  const parked = parkStepId === state.step.id
  const nodeState = processNodeState(state, parkStepId)
  const row = processStepRowView(state, parkStepId, run, stopHolder, now)
  const look = processNodeLook(
    row.managerOnIt ? 'working' : row.waitingOnWork ? 'queued' : nodeState,
    state.step.kind === 'gate',
    0,
  )
  const isFeature = state.step.kind === 'process'
  const [open, setOpen] = useState(isFeature && (state.current || parked))
  const iteration = processNodeBadge(state, run)
  const workMs = processStepWorkMs(run, state, now)
  const duration = workMs !== undefined && workMs > 0 ? formatProcessDuration(workMs) : undefined
  const cost = processStepCostLabel(run, state.step.id)
  const stepModel = processStepModelChip(state.latest, run)
  const featureRef =
    isFeature && state.step.subject?.kind === 'feature'
      ? runStoryRef(run, state.step.subject.id)
      : undefined
  const resolves = featureRef ? !('code' in resolveDependency(featureRef)) : false
  const signoffGate = parked && isStorySignoff(run) && !isReflectedPark(run.park!)
  const circling =
    processStepStuckView(state.latest) ?? processStepCirclingView(run, state.step.id, state.latest)

  return (
    <li
      className={`@container border-b border-(--border-subtle) last:border-b-0 ${row.waitingOnYou && signoffGate ? 'bg-(--accent-primary)/5' : ''}`}
      style={
        paused
          ? {
              background:
                'color-mix(in srgb, var(--status-on_hold-soft-bg) 45%, var(--surface-raised))',
            }
          : undefined
      }
    >
      <div
        className={`grid grid-cols-[22px_minmax(0,auto)_minmax(0,1fr)_auto_28px] items-center gap-x-3 gap-y-0.5 px-4 py-2.5 sm:px-5 ${row.inert ? 'text-(--text-muted)' : ''}`}
      >
        {paused ? (
          <AgentPauseMarker />
        ) : (
          <StatusMarker shape={look.shape} tone={look.tone} spin={look.spin}>
            {look.glyph}
          </StatusMarker>
        )}
        <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
          {featureRef && resolves ? (
            <DependencyBullet dependency={featureRef} interactive />
          ) : (
            <span
              className={`max-w-full min-w-0 truncate text-[13.5px] ${row.inert ? '' : 'font-semibold text-(--text-primary)'}`}
            >
              {state.step.name}
            </span>
          )}
          {addedTag ? (
            <span className="inline-flex shrink-0 items-center rounded-full border border-dashed border-(--border-strong) px-2 py-px text-[10.5px] text-(--text-secondary)">
              {addedTag}
            </span>
          ) : null}
          {circling && !row.inert ? <CirclingChip view={circling} /> : null}
          {row.acceptedUnchecked ? (
            <ToneBadge tone={look.tone} title={row.acceptedUnchecked.line}>
              {row.acceptedUnchecked.label}
            </ToneBadge>
          ) : null}
          {iteration && !row.inert ? (
            <span
              className="inline-flex shrink-0 items-center rounded-full px-2 py-px text-[10.5px] font-semibold tabular-nums"
              style={{
                background: `var(--status-${look.tone}-soft-bg)`,
                color: `var(--status-${look.tone}-soft-fg)`,
                border: `1px solid var(--status-${look.tone}-soft-border)`,
              }}
            >
              {iteration}
            </span>
          ) : null}
        </span>
        <span
          className={`min-w-0 truncate text-[12.5px] ${row.result || paused ? '@max-md:col-span-3 @max-md:col-start-2 @max-md:row-start-2 @max-md:line-clamp-2 @max-md:whitespace-normal' : ''} ${row.waitingOnYou || paused ? 'font-semibold text-(--accent-primary)' : row.inert ? '' : 'text-(--text-secondary)'}`}
          title={paused ? paused.headline : state.latest?.summary}
        >
          {paused ? paused.line : (row.result ?? waitLine ?? '')}
        </span>
        <span className="flex items-center gap-1.5 @max-md:col-start-4 @max-md:row-start-1">
          {!row.inert && stepModel ? <RunModelChip model={stepModel} /> : null}
          {!row.inert && duration ? (
            <DurationChip
              label={duration}
              details={processTimeDetailsView(run.totals?.steps[state.step.id]?.time, workMs ?? 0)}
              title={processStepCostTitle(state.step.name, state.entries.length)}
            />
          ) : null}
          {!row.inert && cost ? (
            <CostChip
              label={cost}
              cost={run.totals?.steps[state.step.id]}
              title={processStepCostTitle(state.step.name, state.entries.length)}
            />
          ) : null}
        </span>
        {row.expandable ? (
          <button
            type="button"
            aria-label={open ? `Hide ${state.step.name}` : `Preview ${state.step.name}`}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex size-7 items-center justify-center rounded-md text-(--text-secondary) hover:bg-(--surface-hover) @max-md:col-start-5 @max-md:row-start-1"
          >
            <IconChevronRight
              className={`size-3.5 transition-transform ${open ? 'rotate-90' : ''}`}
            />
          </button>
        ) : (
          <span className="@max-md:col-start-5 @max-md:row-start-1" />
        )}
      </div>

      {open && row.expandable ? (
        <div className="px-4 pb-3.5 sm:pl-[58px] sm:pr-5">
          <StepPreview
            run={run}
            state={state}
            stopHolder={stopHolder}
            kind={row.preview}
            onOpen={onOpenPanel}
            onDrill={onDrill}
            {...(onOpenGroupRun ? { onOpenGroupRun } : {})}
          />
        </div>
      ) : null}

      {agentPause ? (
        <div className="px-4 pb-3 sm:pl-[58px] sm:pr-5">
          <AgentPausePanel view={agentPause.view} onDecide={agentPause.onDecide} />
        </div>
      ) : null}

      {parked && !signoffGate ? (
        <div className="px-4 pb-3 sm:pl-[58px] sm:pr-5">
          <div
            className="flex flex-wrap items-center gap-2 rounded-lg px-3 py-2 text-[12.5px]"
            style={{
              background: `var(--status-${managerLine ? PROCESS_LIVE_TONE : 'on_hold'}-soft-bg)`,
              border: `1px solid var(--status-${managerLine ? PROCESS_LIVE_TONE : 'on_hold'}-soft-border)`,
              color: `var(--status-${managerLine ? PROCESS_LIVE_TONE : 'on_hold'}-soft-fg)`,
            }}
          >
            <span className="min-w-0 flex-[1_1_220px]">
              {managerLine ?? PARK_ANSWERS_COPY.stoppedHere}
            </span>
            {managerLine ? null : (
              <button
                type="button"
                className="font-medium text-(--accent-primary) hover:underline"
                onClick={() =>
                  document
                    .getElementById(RUN_NEEDS_YOU_CARD_ID)
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              >
                {PARK_ANSWERS_COPY.chooseAtTop}
              </button>
            )}
          </div>
        </div>
      ) : null}
    </li>
  )
}

export type ParkBlockProps = {
  run: ProcessRun
  /** The manager's card when it handed this stop over: its word on it and the answers it prepared. */
  manager?: ProcessManagerEscalationView
  /** Inside the "Needs you" card, which draws the frame. */
  embedded?: boolean
  /**
   * The answer to this stop that is sent and not answered yet: the headline
   * says what it is doing, its control shows it, and nothing else can be sent.
   */
  answering?: Pick<ProcessAnswerInFlight, 'choice' | 'recovery' | 'pressed'>
  /** Where files handed to a waiting agent with an answer come from; without it an answer carries words only. */
  answerFiles?: AnswerFilesSource
  /** The top-level run that keeps the agent manager's record — `run` itself when omitted. */
  root?: ProcessRun | undefined
  /** What the agent manager is doing on the stop, while it has it — said in place of what waits on the person. */
  managerLine: string | undefined
  /** Finishing the run as already merged, when its base already holds the work. */
  alreadyMerged?: ProcessAlreadyMergedAction
  onChoose: (
    choice: ProcessResumeChoice,
    note?: string,
    integration?: ProcessIntegrationDecision,
    requestedProof?: readonly ProofKind[],
    retry?: ProcessRetryPick,
    files?: readonly string[],
    recovery?: string,
    from?: ProcessAnswerFrom,
  ) => Promise<boolean> | void
  onChangeProof: (draft: ProofChangeDraft, parkedAt?: number) => Promise<boolean> | void
  /** Move picked acceptance points into a follow-up; without it the stop does not offer it. */
  onSplitFollowUp?: (draft: FeatureSplitDraft, parkedAt?: number) => Promise<boolean> | void
  onAnswerRequest: (actionId: string, choice: ProcessWaitingItemChoice) => void
  /** Hand a waiting agent's ask to another agent, with the brief it starts from. */
  /** Hand the ask to another agent: whether it went. */
  onDelegate: (note?: string, parkedAt?: number) => Promise<boolean>
  onAskAgent?: () => Promise<void>
  onOpenChat?: (context: ChatContext) => void
  /** Open the agent run that is waiting, to read its transcript. */
  onOpenTranscript?: (ref: ProcessNodeRunRef) => void
  onDrill: (childRunId: string) => void
  /** Answer the stop with one choice, resolving `false` when refused — the publish card's Publish and Stop. */
  onAnswer?: (choice: ProcessResumeChoice, parkedAt?: number) => Promise<boolean>
  /** Answer a colleague review run's actions gate from its decision card; only a person decides there. */
  onAnswerGate?: (answer: ReviewGateAnswer, parkedAt?: number) => Promise<boolean>
  /** Open the run's own Stop confirm — what a run waiting on someone outside it offers. */
  onStopRun?: () => void
}

/**
 * A run's stop and its answers. What is open on it — a note, a form, a
 * question, what was picked for a new try — belongs to that stop alone: at
 * another one the card starts over ({@link StopDrafts} keeps the words).
 */
export function ParkBlock(props: ParkBlockProps) {
  return <ParkBlockAt key={processStopRef(props.run)?.key} {...props} />
}

/**
 * The decision a parked node carries — named choices, inline on the node, never
 * a spinner and a hope. A reflected park is a statement, not a question: its
 * decision belongs to the nested run, so it offers the way there instead. An
 * agent waiting on the person gets its own card: what it needs, in its words.
 */
function ParkBlockAt({
  run,
  root,
  managerLine,
  manager,
  embedded = false,
  answering,
  alreadyMerged,
  answerFiles,
  onChoose: sendChoice,
  onChangeProof: sendProof,
  onSplitFollowUp: sendSplit,
  onAnswerRequest,
  onDelegate: sendDelegate,
  onAskAgent,
  onOpenChat,
  onOpenTranscript,
  onDrill,
  onAnswer: sendAnswer,
  onAnswerGate: sendGateAnswer,
  onStopRun,
}: ParkBlockProps) {
  const [noteFor, setNoteFor] = useState<ProcessParkAction | undefined>()
  const [drafting, setDrafting] = useState<ProcessStepRecovery | undefined>()
  const [changingProof, setChangingProof] = useState(false)
  const [splitting, setSplitting] = useState(false)
  const [asking, setAsking] = useState(false)
  const retryChoice = processRetryChoiceOf(run.park ? processRunParkChoices(run) : [])
  const [retryPicks, setRetryPicks] = useState<Readonly<Record<string, ProcessRetryPick>>>({})
  const [noteOn, setNoteOn] = useState<ParkAnswerView | undefined>()
  const [confirmingClose, setConfirmingClose] = useState(false)
  const [openedAt] = useState(run.park?.parkedAt)
  const markSent = useStopDraftSent()
  useStopDraft({ open: Object.keys(retryPicks).length > 0 || confirmingClose })
  const onChoose: ParkBlockProps['onChoose'] = (
    choice,
    note,
    integration,
    requestedProof,
    retry,
    files,
    recovery,
    from,
  ) => {
    markSent(
      sendChoice(choice, note, integration, requestedProof, retry, files, recovery, {
        ...from,
        ...(openedAt !== undefined ? { parkedAt: openedAt } : {}),
      }),
    )
  }
  const onChangeProof = (draft: ProofChangeDraft) => {
    markSent(sendProof(draft, openedAt))
  }
  const onSplitFollowUp = sendSplit
    ? (draft: FeatureSplitDraft) => {
        markSent(sendSplit(draft, openedAt))
      }
    : undefined
  const sentUntilSettled = (sending: Promise<boolean>) => {
    markSent(sending)
    return sending
  }
  const onDelegate = (note?: string) => sentUntilSettled(sendDelegate(note, openedAt))
  const onAnswer = sendAnswer
    ? (choice: ProcessResumeChoice) => sentUntilSettled(sendAnswer(choice, openedAt))
    : undefined
  const onAnswerGate = sendGateAnswer
    ? (answer: ReviewGateAnswer) => sentUntilSettled(sendGateAnswer(answer, openedAt))
    : undefined
  const retryPickOf = (retry: ProcessParkChoice, answer: ParkAnswerView | undefined) =>
    retryPicks[answer?.key ?? retry.choice] ?? parkAnswerRetryPickStart(retry, answer)
  const pickRetry = (answer: ParkAnswerView | undefined, pick: ProcessRetryPick) =>
    setRetryPicks((picks) => ({ ...picks, [answer?.key ?? 'retry']: pick }))
  const park = run.park
  if (!park) return null
  const choose: typeof onChoose = (choice, ...rest) =>
    choice === 'close-unmerged' ? setConfirmingClose(true) : onChoose(choice, ...rest)
  const closeConfirm = confirmingClose ? (
    <CloseUnmergedConfirm
      onCancel={() => setConfirmingClose(false)}
      onConfirm={() => {
        setConfirmingClose(false)
        onChoose('close-unmerged')
      }}
    />
  ) : null
  if (onAnswer && !managerLine && isProcessPublishGate(run)) {
    return (
      <RunPublishCard
        runId={run.id}
        parkedAt={park.parkedAt}
        embedded={embedded}
        choices={processRunParkChoices(run)}
        onAnswer={onAnswer}
      />
    )
  }
  if (onAnswerGate && !managerLine && isReviewPushApproval(run)) {
    return <RunPushApprovalCard run={run} embedded={embedded} onAnswer={onAnswerGate} />
  }
  if (onAnswerGate && !managerLine && run.ticketReview && isProcessActionsGate(run)) {
    return <RunReviewDecisionCard run={run} embedded={embedded} onAnswer={onAnswerGate} />
  }
  const outside = managerLine ? undefined : processOutsideWaitView(run)
  if (outside) {
    return (
      <RunOutsideWaitCard
        view={outside}
        embedded={embedded}
        {...(onStopRun ? { onCancel: onStopRun } : {})}
        {...(onAnswer ? { onCarryOn: () => onAnswer('resolved') } : {})}
      />
    )
  }
  const waiting = processWaitingView(run)
  if (waiting) {
    const definitions = retryChoice ? processRetryDefinitionsOf(retryChoice) : undefined
    return (
      <>
        <WaitingCard
          view={waiting}
          managerLine={managerLine}
          {...(manager ? { manager } : {})}
          embedded={embedded}
          {...(answering
            ? { pendingLine: processAnswerPendingLine(answering, run), answering }
            : {})}
          {...(answerFiles ? { answerFiles } : {})}
          {...(retryChoice && (retryChoice.retry || definitions)
            ? {
                retry: {
                  ...(retryChoice.retry ? { offer: retryChoice.retry } : {}),
                  ...(definitions ? { definitions } : {}),
                  pickOf: (answer) => retryPickOf(retryChoice, answer),
                  onPick: pickRetry,
                },
              }
            : {})}
          onChoose={choose}
          onChangeProof={onChangeProof}
          {...(onSplitFollowUp ? { onSplitFollowUp } : {})}
          onAnswerRequest={onAnswerRequest}
          onDelegate={onDelegate}
          noteReach={processAnswerNoteReach(run)}
          {...(onOpenChat ? { onOpenChat } : {})}
          {...(onOpenTranscript ? { onOpenTranscript } : {})}
        />
        {closeConfirm}
      </>
    )
  }
  const reflected = isReflectedPark(park)
  const choices = parkChoicesWithSplit(processRunParkChoices(run), !!onSplitFollowUp)
  const proofChange = choices.find((c) => c.choice === 'change-proof')?.proofChange
  const featureSplit = choices.find((c) => c.choice === 'split-follow-up')?.featureSplit
  const circling = processParkStuckView(run) ?? processParkCirclingView(run, root ?? run)
  const partial = partialProofOfChoices(choices)
  const partialView = partial ? partialProofView(partial) : undefined
  const broken = preExistingBreakOfChoices(choices)
  const brokenView = broken ? preExistingBreakView(broken) : undefined
  const watch = liveCheckWatchView(run, choices)
  const branchStopRows = managerLine ? [] : reviewBranchStopRows(run)
  const tone = managerLine ? PROCESS_LIVE_TONE : park.reason === 'gate' ? 'review' : 'on_hold'
  const offered = choices.filter(isResumeParkChoice)
  const answers = processParkAnswersView(offered, manager, {}, processAnswerNoteReach(run))
  const pendingLine = answering ? processAnswerPendingLine(answering, run) : undefined
  const pendingKey = parkPendingAnswerKey(answers, answering)
  const ownChoice = parkOwnAnswerChoice(offered)
  const noteOffer = offered.find((c) => c.choice === noteFor)
  const noteAdded = noteOn?.addsNote ? noteOn : undefined
  const definitions = retryChoice ? processRetryDefinitionsOf(retryChoice) : undefined
  const noteRetry =
    noteFor === 'retry' && retryChoice
      ? processRetryAnswerPick(noteOn?.offer ?? retryChoice, retryPickOf(retryChoice, noteOn))
      : undefined
  const send = (answer: ParkAnswerView, note: string | undefined) => {
    if (answer.choice === 'change-proof') return setChangingProof(true)
    if (answer.choice === 'split-follow-up') return setSplitting(true)
    if (answer.choice === 'close-unmerged') return setConfirmingClose(true)
    if (parkAnswerOpensNote(answer.offer, note)) {
      setNoteOn(answer)
      return setNoteFor(answer.choice)
    }
    if (answer.choice === 'retry' && retryChoice) {
      const sent = processRetryAnswerPick(answer.offer, retryPickOf(retryChoice, answer))
      if (!processRetrySpendReady(answer.offer, sent)) return
      return onChoose('retry', note, undefined, undefined, sent, undefined, undefined, {
        pressed: answer.key,
      })
    }
    if (answer.offer.recovery && parkRecoveryDraft(answer.offer) !== undefined && !note) {
      setNoteOn(answer)
      return setDrafting(answer.offer.recovery)
    }
    if (answer.choice === 'recover' && answer.offer.recovery) {
      return onChoose(
        'retry',
        note,
        undefined,
        undefined,
        undefined,
        undefined,
        answer.offer.recovery.id,
        { pressed: answer.key },
      )
    }
    onChoose(
      answer.choice as ProcessResumeChoice,
      note,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      { pressed: answer.key },
    )
  }

  const retryOptions = (answer: ParkAnswerView | undefined) => {
    if (!retryChoice) return null
    const pick = retryPickOf(retryChoice, answer)
    const offer = answer?.offer ?? retryChoice
    const { turnLimit } = offer
    const { spendCap } = retryChoice
    return (
      <RetryChoiceOptions
        {...(definitions ? { definitions } : {})}
        {...(retryChoice.retry ? { retry: retryChoice.retry } : {})}
        {...(turnLimit
          ? {
              turnLimitView: processRetryTurnLimitView(
                run,
                processRetryTurnLimitShown(offer, pick) ?? turnLimit.suggested,
              ),
            }
          : {})}
        {...(spendCap
          ? {
              spendView: processRetrySpendView(run, spendCap, pick.spendText ?? ''),
              onSpendChange: (text: string) =>
                pickRetry(answer, processRetrySpendPick(pick, run, spendCap, text)),
            }
          : {})}
        pick={pick}
        onPick={(next) => pickRetry(answer, next)}
      />
    )
  }

  return (
    <div
      className={embedded ? 'flex flex-col gap-2.5' : 'mt-2 flex flex-col gap-2 rounded-lg p-3'}
      style={
        embedded
          ? undefined
          : {
              background: `var(--status-${tone}-soft-bg)`,
              border: `1px solid var(--status-${tone}-soft-border)`,
            }
      }
    >
      {watch && !managerLine && !pendingLine ? (
        <LiveCheckWatchHeader view={watch} embedded={embedded} />
      ) : (
        <div
          className={
            embedded
              ? 'text-[17px] font-semibold leading-snug text-(--text-primary)'
              : 'text-[13px] font-semibold'
          }
          style={embedded ? undefined : { color: `var(--status-${tone}-soft-fg)` }}
        >
          <RichText
            text={
              pendingLine ??
              managerLine ??
              brokenView?.headline ??
              stripRunSlotWaitParenthetical(park.message)
            }
          />
        </div>
      )}
      {branchStopRows.length > 0 ? <ReviewBranchRows rows={branchStopRows} outputOpen /> : null}
      {circling ? <CirclingNotice view={circling} /> : null}
      {brokenView ? <PreExistingBreakNotice view={brokenView} heading={false} /> : null}
      {partialView ? <PartialProofLists view={partialView} /> : null}
      {reflected && park.childRunId ? (
        <button
          type="button"
          className="self-start text-[11px] underline text-(--text-secondary)"
          onClick={() => onDrill(park.childRunId as string)}
        >
          {managerLine ? PROCESS_NESTED_RUN_OPEN.quiet : PROCESS_NESTED_RUN_OPEN.decide}
        </button>
      ) : null}
      {!reflected && isPlanGateStep(run.plan.steps.find((s) => s.id === park.stepId)) ? (
        <PlanGateBlock run={run} />
      ) : null}
      {manager && !reflected ? <ManagerLine view={manager} /> : null}
      {noteFor ? (
        <div className="flex flex-col gap-2.5">
          {noteFor === 'retry' ? retryOptions(noteOn) : null}
          <ParkNoteComposer
            copy={
              noteAdded
                ? parkAddedNoteCopy(noteAdded)
                : parkNoteCopy(noteFor, noteOffer, watch !== undefined)
            }
            required={!noteAdded && parkNoteRequired(noteFor, noteOffer)}
            {...(noteFor === 'retry' && noteOffer?.detailWithNote ? { detail: noteOffer } : {})}
            {...(noteFor === 'request-changes'
              ? { proofChoices: requestProofChoices(run.proofUnavailable) }
              : {})}
            onSend={(note, requestedProof) =>
              noteAdded
                ? send(noteAdded, note)
                : onChoose(
                    noteFor as ProcessResumeChoice,
                    note,
                    undefined,
                    noteRetry ? undefined : requestedProof,
                    noteRetry,
                    undefined,
                    undefined,
                    { pressed: noteOn?.key },
                  )
            }
            held={!!noteRetry && !processRetrySpendReady(noteOn?.offer ?? retryChoice!, noteRetry)}
            onCancel={() => setNoteFor(undefined)}
            busy={answering !== undefined}
          />
        </div>
      ) : drafting ? (
        <ParkNoteComposer
          copy={PARK_RECOVERY_DRAFT_COPY}
          required
          initialDraft={parkRecoveryDraft({ recovery: drafting }) ?? ''}
          onSend={(note) =>
            onChoose('retry', note, undefined, undefined, undefined, undefined, drafting.id, {
              pressed: noteOn?.key,
            })
          }
          onCancel={() => setDrafting(undefined)}
          busy={answering !== undefined}
        />
      ) : changingProof && proofChange ? (
        <ProofChangeComposer
          offer={proofChange}
          onSend={(draft) => {
            setChangingProof(false)
            onChangeProof(draft)
          }}
          onCancel={() => setChangingProof(false)}
        />
      ) : splitting && featureSplit && onSplitFollowUp ? (
        <FeatureSplitComposer
          offer={featureSplit}
          onSend={(draft) => {
            setSplitting(false)
            onSplitFollowUp(draft)
          }}
          onCancel={() => setSplitting(false)}
        />
      ) : (
        <div className="flex flex-col gap-2">
          {reflected ? null : (
            <ParkAnswers
              key={park.parkedAt}
              view={answers}
              busy={answering !== undefined}
              {...(pendingKey ? { pendingKey } : {})}
              onSend={send}
              onAddNote={(answer) => {
                setNoteOn(answer)
                setNoteFor(answer.choice)
              }}
              {...(ownChoice
                ? {
                    onOwnAnswer: () => {
                      setNoteOn(undefined)
                      setNoteFor(ownChoice)
                    },
                  }
                : {})}
              extra={(answer) => (answer.choice === 'retry' ? retryOptions(answer) : null)}
            />
          )}
          <div className="flex flex-wrap gap-3">
            {onAskAgent && processParkAskableStepId(run) ? (
              <div className="flex flex-col gap-0.5">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={asking || answering !== undefined}
                  onClick={() => {
                    setAsking(true)
                    void onAskAgent().finally(() => setAsking(false))
                  }}
                >
                  {PROCESS_PARK_ASK_AGENT_COPY.label}
                </Button>
                <span className="max-w-48 text-[10px] text-(--text-secondary)">
                  {PROCESS_PARK_ASK_AGENT_COPY.detail}
                </span>
              </div>
            ) : null}
          </div>
          {alreadyMerged && !reflected ? (
            <AlreadyMergedOffer projectId={evidenceHomeOf(run)} {...alreadyMerged} />
          ) : null}
        </div>
      )}
      {closeConfirm}
    </div>
  )
}

/**
 * How a finished run ended: a person's decision in their words — with the way to
 * send a request for changes back for them — or the error a run that broke left.
 * The run of a loop's round that stands still says so instead, and leads to its loop.
 */
function RunEnding({
  run,
  onSendBack,
  onRevive,
  onOpenLoop,
  pauseLine,
}: {
  run: ProcessRun
  onSendBack: () => Promise<void>
  onRevive: () => Promise<void>
  onOpenLoop?: () => void
  pauseLine: string | undefined
}) {
  const ending = processRunPersonEnding(run)
  const line = ending?.line ?? run.error
  if (pauseLine) {
    return (
      <div className="flex flex-col items-start gap-1 px-4 pb-3 text-[13px]">
        <span>{pauseLine}</span>
        {onOpenLoop ? (
          <button
            type="button"
            onClick={onOpenLoop}
            className="font-medium text-(--accent-primary) hover:underline"
          >
            {GOAL_LOOP_COPY.open}
          </button>
        ) : null}
      </div>
    )
  }
  if (!line) return null
  return (
    <div className="flex flex-col items-start gap-2 px-4 pb-3">
      <div className="text-[11px] text-(--text-secondary)">{line}</div>
      {processRunSendBackGateId(run) ? (
        <RunEndingAction copy={PROCESS_SEND_BACK_COPY} onAct={onSendBack} />
      ) : null}
      {!run.goalRound && processRunRevivable(run) ? (
        <RunEndingAction copy={PROCESS_REVIVE_COPY} onAct={onRevive} />
      ) : null}
    </div>
  )
}

/** One thing a person can still do on a run that ended: its button, and one line on what it does. */
function RunEndingAction({
  copy,
  onAct,
}: {
  copy: { label: string; detail: string }
  onAct: () => Promise<void>
}) {
  const [acting, setActing] = useState(false)
  return (
    <div className="flex flex-col gap-0.5">
      <Button
        size="sm"
        variant="primary"
        disabled={acting}
        onClick={() => {
          setActing(true)
          void onAct().finally(() => setActing(false))
        }}
      >
        {copy.label}
      </Button>
      <span className="max-w-72 text-[10px] text-(--text-secondary)">{copy.detail}</span>
    </div>
  )
}

/** What exactly a request asked for, one line each. */
function WaitingDetails({ details }: { details: ProcessWaitingDetail[] }) {
  return (
    <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-[11.5px]">
      {details.map((d) => (
        <div key={d.label} className="contents">
          <dt className="text-(--text-muted)">{d.label}</dt>
          <dd className="m-0 truncate font-mono text-(--text-primary)" title={d.value}>
            {d.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * One of several requests a waiting agent left open: what it asks, in its
 * words, and its own answers — or what it was decided as.
 */
function WaitingRequestRow({
  request,
  onAnswer,
}: {
  request: ProcessWaitingRequestView
  onAnswer: (choice: ProcessWaitingItemChoice) => void
}) {
  return (
    <li className="flex flex-col gap-1.5 rounded-md border border-(--border-subtle) bg-(--surface-base) px-2.5 py-2">
      <div className="text-[12.5px] font-medium text-(--text-primary)">{request.title}</div>
      {request.words ? (
        <div className="whitespace-pre-wrap text-[12px] leading-relaxed text-(--text-secondary)">
          {request.words}
        </div>
      ) : null}
      {request.details.length > 0 ? <WaitingDetails details={request.details} /> : null}
      {request.decided ? (
        <div className="text-[11.5px] font-medium text-(--text-secondary)">{request.decided}</div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {request.choices.map((choice) => (
            <Button
              key={choice.choice}
              size="sm"
              variant={choice.choice === 'allow' ? 'primary' : 'secondary'}
              onClick={() => onAnswer(choice.choice)}
            >
              {choice.label}
            </Button>
          ))}
        </div>
      )}
    </li>
  )
}

/**
 * An agent waiting on the person: what it needs, in its own words, exactly what
 * it asked for, its transcript one click away, and the answers it takes — each
 * with one line on what it does. Several requests are each decided on their
 * own rows; the card's answers take every one still open.
 */
export function WaitingCard({
  view,
  managerLine,
  manager,
  embedded = false,
  answering,
  pendingLine,
  answerFiles,
  retry,
  onChoose,
  onChangeProof,
  onSplitFollowUp,
  onAnswerRequest,
  onDelegate,
  onOpenChat,
  onOpenTranscript,
  noteReach,
  noteForStart,
}: {
  view: ProcessWaitingView
  /** What the agent manager is doing on the ask, while it has it — said in place of the ask's heading. */
  managerLine: string | undefined
  /** The manager's card when it handed the ask over: its word on it and the answers it prepared. */
  manager?: ProcessManagerEscalationView
  /** Inside the "Needs you" card, which draws the frame. */
  embedded?: boolean
  /** The answer to the ask that is sent and not answered yet: its control shows it, and nothing else can be sent. */
  answering?: Pick<ProcessAnswerInFlight, 'choice' | 'recovery' | 'pressed'>
  /** What that answer is doing, said in place of the ask's heading. */
  pendingLine?: string
  /** Where files handed over with an answer come from. */
  answerFiles?: AnswerFilesSource
  /** How "Try again" starts, and which definitions it runs, where the stop offers either. */
  retry?: {
    offer?: ProcessRetryOffer
    definitions?: ProcessRetryDefinitionsOffer
    /** The pick an answer goes with; the stop's own start when none is named. */
    pickOf: (answer: ParkAnswerView | undefined) => ProcessRetryPick
    onPick: (answer: ParkAnswerView | undefined, pick: ProcessRetryPick) => void
  }
  onChoose: (
    choice: ProcessResumeChoice,
    note?: string,
    integration?: ProcessIntegrationDecision,
    requestedProof?: readonly ProofKind[],
    retry?: ProcessRetryPick,
    files?: readonly string[],
    recovery?: string,
    from?: ProcessAnswerFrom,
  ) => void
  /** Change what proves the work, where the agent's block is proof the run cannot give. */
  onChangeProof: (draft: ProofChangeDraft) => void
  /** Move picked acceptance points into a follow-up; without it the ask does not offer it. */
  onSplitFollowUp?: (draft: FeatureSplitDraft) => void
  onAnswerRequest: (actionId: string, choice: ProcessWaitingItemChoice) => void
  /** Hand the ask to another agent: whether it went. */
  onDelegate: (note?: string) => Promise<boolean>
  onOpenChat?: (context: ChatContext) => void
  onOpenTranscript?: (ref: ProcessNodeRunRef) => void
  /**
   * The note starts open on this choice. The card otherwise starts on its
   * answers; a settled scene uses this so the composer is open on first paint.
   */
  noteForStart?: ProcessResumeChoice
  /** Where the host takes a note added to each answer; without it no answer offers one. */
  noteReach?: ReturnType<typeof processAnswerNoteReach>
}) {
  const [noteFor, setNoteFor] = useState<ProcessParkAction | undefined>(noteForStart)
  const [noteOn, setNoteOn] = useState<ParkAnswerView | undefined>()
  const [changingProof, setChangingProof] = useState(false)
  const [splitting, setSplitting] = useState(false)
  const choices = parkChoicesWithSplit(view.choices, !!onSplitFollowUp)
  const proofChange = choices.find((c) => c.choice === 'change-proof')?.proofChange
  const featureSplit = choices.find((c) => c.choice === 'split-follow-up')?.featureSplit
  const noteAdded = noteOn?.addsNote ? noteOn : undefined
  const [handingOn, setHandingOn] = useState(false)
  const [delegating, setDelegating] = useState(false)
  const transcript = view.transcript
  const delegated =
    view.delegated ?? (handingOn ? processWaitingDelegatedView(undefined) : undefined)
  const tone = managerLine ? PROCESS_LIVE_TONE : 'on_hold'
  const titleLine = processWaitingTitleLine(view.title, managerLine ?? view.heading)
  const answers = processParkAnswersView(choices, manager, {}, noteReach)
  const pendingKey = parkPendingAnswerKey(answers, answering)
  const shownPending = pendingKey ?? (delegating ? noteOn?.key : undefined)
  const ownChoice = parkOwnAnswerChoice(choices)
  const retryOptions = (answer: ParkAnswerView | undefined) =>
    retry && (retry.definitions || retry.offer) ? (
      <RetryChoiceOptions
        {...(retry.offer ? { retry: retry.offer } : {})}
        {...(retry.definitions ? { definitions: retry.definitions } : {})}
        pick={retry.pickOf(answer)}
        onPick={(pick) => retry.onPick(answer, pick)}
      />
    ) : null
  const send = (answer: ParkAnswerView, note: string | undefined) => {
    if (answer.choice === 'delegate') {
      if (delegating) return
      setNoteOn(answer)
      setNoteFor(undefined)
      setDelegating(true)
      setHandingOn(true)
      void onDelegate(note)
        .then((went) => {
          if (!went) setHandingOn(false)
        })
        .finally(() => setDelegating(false))
      return
    }
    if (answer.choice === 'change-proof') return setChangingProof(true)
    if (answer.choice === 'split-follow-up') return setSplitting(true)
    if (parkAnswerOpensNote(answer.offer, note)) {
      setNoteOn(answer)
      return setNoteFor(answer.choice)
    }
    if (answer.choice === 'retry' && retry) {
      return onChoose(
        'retry',
        note,
        undefined,
        undefined,
        processRetryAnswerPick(answer.offer, retry.pickOf(answer)),
        undefined,
        undefined,
        { pressed: answer.key },
      )
    }
    if (answer.choice === 'recover' && answer.offer.recovery) {
      return onChoose(
        'retry',
        note,
        undefined,
        undefined,
        undefined,
        undefined,
        answer.offer.recovery.id,
        { pressed: answer.key },
      )
    }
    onChoose(
      answer.choice as ProcessResumeChoice,
      note,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      { pressed: answer.key },
    )
  }

  return (
    <div
      className={embedded ? 'flex flex-col gap-2.5' : 'mt-2 flex flex-col gap-2.5 rounded-lg p-3'}
      style={
        embedded
          ? undefined
          : {
              background: `var(--status-${tone}-soft-bg)`,
              border: `1px solid var(--status-${tone}-soft-border)`,
            }
      }
    >
      <div className="flex flex-col gap-0.5">
        <div
          className={
            embedded
              ? 'text-[17px] font-semibold leading-snug text-(--text-primary)'
              : 'text-[13.5px] font-semibold'
          }
          style={embedded ? undefined : { color: `var(--status-${tone}-soft-fg)` }}
        >
          {pendingLine ?? managerLine ?? view.heading}
        </div>
        {titleLine ? <div className="text-[12px] text-(--text-secondary)">{titleLine}</div> : null}
      </div>
      {delegated ? (
        <WaitingDelegated view={delegated} {...(onOpenChat ? { onOpenChat } : {})} />
      ) : null}
      {view.preExistingBreak ? (
        <PreExistingBreakNotice view={view.preExistingBreak} heading={false} />
      ) : (
        <blockquote className="m-0 whitespace-pre-wrap rounded-md border-l-2 border-(--border-strong) bg-(--surface-base) px-2.5 py-1.5 text-[12.5px] leading-relaxed text-(--text-primary)">
          {view.words}
        </blockquote>
      )}
      {view.commands && view.commands.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-1 rounded-md border border-(--border-subtle) bg-(--surface-base) p-2.5 font-mono text-[12px] text-(--text-primary)">
          {view.commands.map((command) => (
            <li key={command} className="whitespace-pre-wrap break-all">
              {command}
            </li>
          ))}
        </ul>
      ) : null}
      {view.details.length > 0 ? <WaitingDetails details={view.details} /> : null}
      {view.requests ? (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {view.requests.map((request) => (
            <WaitingRequestRow
              key={request.actionId}
              request={request}
              onAnswer={(choice) => onAnswerRequest(request.actionId, choice)}
            />
          ))}
        </ul>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {transcript && onOpenTranscript ? (
          <button
            type="button"
            className="text-[11px] underline text-(--text-secondary)"
            onClick={() => onOpenTranscript(transcript)}
          >
            {view.transcriptLabel}
          </button>
        ) : null}
      </div>
      {manager ? <ManagerLine view={manager} /> : null}
      {noteFor ? (
        <div className="flex flex-col gap-2.5">
          {noteFor === 'retry' ? retryOptions(noteOn) : null}
          <ParkNoteComposer
            copy={noteAdded ? parkAddedNoteCopy(noteAdded) : waitingNoteCopy(view.kind, noteFor)}
            required={!noteAdded && parkNoteRequired(noteFor)}
            {...(answerFiles && answerTakesFiles(noteFor) ? { answerFiles } : {})}
            onSend={(note, _proof, files) =>
              noteAdded
                ? send(noteAdded, note)
                : onChoose(
                    noteFor as ProcessResumeChoice,
                    note,
                    undefined,
                    undefined,
                    noteFor === 'retry' ? retry?.pickOf(noteOn) : undefined,
                    files,
                    undefined,
                    { pressed: noteOn?.key },
                  )
            }
            onCancel={() => setNoteFor(undefined)}
            busy={answering !== undefined}
          />
        </div>
      ) : changingProof && proofChange ? (
        <ProofChangeComposer
          offer={proofChange}
          onSend={(draft) => {
            setChangingProof(false)
            onChangeProof(draft)
          }}
          onCancel={() => setChangingProof(false)}
        />
      ) : splitting && featureSplit && onSplitFollowUp ? (
        <FeatureSplitComposer
          offer={featureSplit}
          onSend={(draft) => {
            setSplitting(false)
            onSplitFollowUp(draft)
          }}
          onCancel={() => setSplitting(false)}
        />
      ) : (
        <ParkAnswers
          view={answers}
          busy={answering !== undefined || delegating}
          {...(shownPending ? { pendingKey: shownPending } : {})}
          onSend={send}
          onAddNote={(answer) => {
            setNoteOn(answer)
            setNoteFor(answer.choice)
          }}
          {...(ownChoice
            ? {
                onOwnAnswer: () => {
                  setNoteOn(undefined)
                  setNoteFor(ownChoice)
                },
              }
            : {})}
          extra={(answer) => (answer.choice === 'retry' ? retryOptions(answer) : null)}
        />
      )}
    </div>
  )
}

/** A sign-off's published work, above how it is merged: In review and its pull request. */
function SignoffPublication({ run }: { run: ProcessRun }) {
  const view = processPublicationView(run.publication)
  if (!view) return null
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-raised) px-3 py-2">
      <PublicationChip view={view} withBranch />
    </div>
  )
}
