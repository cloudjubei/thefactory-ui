import { PROCESS_RUN_TERMINAL_STATUSES } from 'thefactory-tools/constants'
import { evidenceHomeOf } from '../../../headless/utils/evidenceHome'
import { stripRunSlotWaitParenthetical } from '../../../headless/utils/runSlots'
import { runStoryRef } from '../../../headless/utils/runStoryRef'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { processRunEntryOf } from '../../../headless/utils/processRunEntry'
import { chatNotifyLevel } from '../../../headless/utils/chatNotify'
import { BackHandler, Pressable, ScrollView, Switch, Text, View } from 'react-native'

import type {
  ProcessGroupRun,
  ProcessParkAction,
  ProcessParkChoice,
  ProcessStepRecovery,
} from 'thefactory-tools/types'
import {
  accessRecordProjectNames,
  accessRecordSection,
  processRunAnswers,
  runThroughIssueReviewEntry,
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
  computeChatRowStatus,
  parkNoteCopy,
  liveCheckWatchView,
  isPlanGateStep,
  RunChatDraftProvider,
  RunNeedsYouProvider,
  runNeedsYouDiscussDraft,
  runNeedsYouTriageBrief,
  useChats,
  usePendingAsksByChat,
  useProcessRunAlreadyLanded,
  useProcessRunNamedLanding,
  processNamedLandingAsks,
  useProcessRunStopCause,
  useRunCauseGroup,
  runStopFinding,
  useRunFullAuto,
  type ProcessAlreadyMergedAction,
  type ChatsSeenMap,
  type RunNeedsYouActions,
  type RunNeedsYouFocus,
  type RunModelChipSlot,
  type RunModelChipView,
  useRunModelChip,
  fileNameSlug,
  useDurationTimer,
  formatProcessDuration,
  isIntegratingApproval,
  processSignOffWayless,
  isReflectedPark,
  PROCESS_PARK_ASK_AGENT_COPY,
  processParkAskableStepId,
  isResumeParkChoice,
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
  processRunStopHolderOf,
  PROCESS_LIVE_TONE,
  PROCESS_NESTED_RUN_OPEN,
  processRunPersonEnding,
  processRunRevivable,
  processRunSendBackGateId,
  PROCESS_REVIVE_COPY,
  PROCESS_STOP_CONFIRM_COPY,
  PROCESS_SEND_BACK_COPY,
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
  useAppSettings,
  useProcessGroupRun,
  useProcessRun,
  useRunTitle,
  useProcessRunChat,
  useProcessStopClock,
  useProjects,
  useStories,
  waitingNoteCopy,
  answerTakesFiles,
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
  useProcessCleanup,
  type ProcessRunStopHolder,
  type ProcessTurnLimit,
  type ProcessWaitingDetail,
  type ProcessWaitingItemChoice,
  type ProcessWaitingRequestView,
  type ProcessWaitingView,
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
  type ProcessVariantLane,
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
import type { ChatContext } from '../../../headless/api'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import type { ProcessRunBranch } from '../../../headless'
import Alert from '../../primitives/Alert'
import ActionMenu, { type ActionMenuItem } from '../ActionMenu'
import { ScrollRevealProvider } from '../ScrollRevealContext'
import RichText from '../files/RichText'
import { HandFinishOffer } from './HandFinishOffer'
import LiveCheckWatchHeader from './LiveCheckWatchHeader'
import PlanGateBlock from './PlanGateBlock'
import AlreadyMergedOffer from './AlreadyMergedOffer'
import CloseUnmergedConfirm from './CloseUnmergedConfirm'
import WorkBranchChangesNote from './WorkBranchChangesNote'
import RunCarriedOutChanges from './RunCarriedOutChanges'
import RunPendingChanges from './RunPendingChanges'
import ProcessTryBuildCard from './signoff/ProcessTryBuildCard'
import TestWithMeCard from './signoff/TestWithMeCard'
import { RunSignoffCarriedCard } from './signoff/SignoffCarriedCard'
import IntegrationResult from './IntegrationResult'
import { CirclingChip, CirclingNotice } from './CirclingNotice'
import ParkNoteComposer from './ParkNoteComposer'
import type { ChatAttachmentFile } from '../../../headless/api'
import type { NativeAnswerFiles } from './answerFilesNativeTypes'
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
import { useProcessRunManagerHolder } from '../../../headless/hooks/useProcessRunManagerHolder'
import { useRunManagerLimits } from '../../../headless/hooks/useRunManagerLimits'
import { useOptionalProjectsGroups } from '../../../headless/contexts/ProjectsGroupsContext'
import RunStepsCard from './RunStepsCard'
import RunNeedsYouCard, { ManagerLine } from './RunNeedsYouCard'
import RunCauseGroupLine from './RunCauseGroupLine'
import RunThroughIssueReviewEntry from './RunThroughIssueReviewEntry'
import RunClosurePanel from './RunClosurePanel'
import { RunNamedLandingPanel } from './NamedLandingForm'
import RunTurnLimitChip from './RunTurnLimitChip'
import RunPublishNow from './RunPublishNow'
import RunStepSpendChip from './RunStepSpendChip'
import RunModelControl from './RunModelControl'
import { RunManagerChip } from './RunManagerChip'
import { RunSlotsChip } from './RunSlotsChip'
import RunChatButton, { type RunChatButtonProps } from './RunChatButton'
import RunDiagnosticsView from './RunDiagnosticsView'
import StorySignoffReview from './StorySignoffReview'
import ProcessVariantLanes from './ProcessVariantLanes'
import ProcessVariantReport, { ProcessVariantPage } from './ProcessVariantReport'
import RunReportReview from './RunReportReview'
import SignOffOutputPanel from './signoff/SignOffOutputPanel'
import StepPreview from './pipeline/StepPreview'
import StepScreen, { type StepPanelTarget } from './pipeline/StepScreen'
import { RunModelChip, VerdictBadge, type SaveFileHandler } from '../chat/signoff'
import CostChip from '../chips/CostChip'
import { GOAL_LOOP_COPY, GOAL_ROUND_RESULTS } from '../../../headless/utils/goalLoopViewConstants'
import { useGoalRoundPause } from '../../../headless/hooks/useGoalLoopNavState'
import GoalLoopLink from '../goalLoop/GoalLoopLink'
import LoopChip from '../chips/LoopChip'
import ProjectChip from '../chips/ProjectChip'
import ToneBadge from '../chips/ToneBadge'
import ChatKindTile from '../chat/ChatKindTile'
import { ReviewRunClose } from '../groupStories/ReviewCloseControl'
import StatusMarker from './StatusMarker'
import StepsStrip from './StepsStrip'
import DurationChip from '../chips/DurationChip'
import DependencyRef from '../stories/DependencyRef'
import { Button } from '../../primitives/Button'
import { Modal } from '../../primitives/Modal'
import { IconChevronLeft, IconChevronRight, IconDotsVertical, IconGroup } from '../../icons'
import { getChatContextKey } from 'thefactory-tools/utils'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { useScrollRevealFor } from '../../hooks/useScrollRevealFor'
import WaitingDelegated from './WaitingDelegated'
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
import {
  isProcessRunWaitingOnWork,
  processRunWaitView,
  processWaitConfirmView,
} from '../../../headless/utils/processRunWait'
import {
  isReviewPushApproval,
  reviewBranchStopRows,
} from '../../../headless/utils/colleagueReviewBranchUpdates'
import { isRunChatStep, runConversationView } from '../../../headless/utils/processRunConversation'
import RunConversationCard from './RunConversationCard'
import RunReviewMergeProgress from './RunReviewMergeProgress'
import ReviewBranchRows from './ReviewBranchRows'
import {
  isOutsideWaitPending,
  processOutsideWaitView,
} from '../../../headless/utils/processOutsideWait'
import { PROCESS_OUTSIDE_WAIT_COPY } from '../../../headless/utils/processOutsideWaitConstants'
import PublicationChip from './PublicationChip'
import RunMergeProgress from './RunMergeProgress'
import RunPublishCard from './RunPublishCard'
import RunSignoffBase from './RunSignoffBase'
import RunSignoffEvidence from './RunSignoffEvidence'
import AgentPausePanel, { AgentPauseMarker } from './AgentPauseStep'
import {
  useAgentPauseDecision,
  type AgentPauseAction,
  type AgentPauseStepView,
} from '../../../headless'
import PlanningRunBuild from './PlanningRunBuild'

export type ProcessPipelineProps = {
  /** The top-level run. Drilling into a nested node stays inside this component. */
  runId: string
  /** Push another run's own screen: how a variant opens, and the run building a planning run's plan — under `projectId` when that run is a project's, else the screen's own owner. Without it the pipeline drills in place. */
  onOpenRun?: (runId: string, projectId: string | undefined) => void
  /** Open the agent-run chat a step owns as a full page — the step screen's ↗. */
  onOpenAgentRun?: (ref: ProcessNodeRunRef) => void
  /**
   * Render a step's agent-run chat on its pushed step screen; `onBack` returns
   * to the pipeline.
   */
  renderAgentRun?: (ref: ProcessNodeRunRef, onBack: () => void) => ReactNode
  /** Native host's file saver; enables the sign-off's downloads when provided. */
  onSaveFile?: SaveFileHandler
  /**
   * Open a chat by its context — where a waiting agent's ask went when the
   * person handed it to another agent. The host owns chat navigation.
   */
  onOpenChat?: (context: ChatContext) => void
  /** Open the app of a run's test beside the chat given, for a device it is not served on; without it Open app is not shown. */
  onOpenTestApp?: (context: ChatContext, runId: string) => void
  /** Open the group run a project's run is a leg of. */
  onOpenGroupRun?: (groupRunId: string) => void
  /** Open the project's goal loop from a run that is one of its rounds: its Loop chip goes there. */
  onOpenLoop?: () => void
  /** The app's clipboard, for an output's Copy; without it the text stays selectable. */
  onCopy?: (text: string) => unknown
  /**
   * Push the run's own chat — native's form of web's docked run chat. Its draft is
   * already set when a "Needs you" item is being discussed. A run that works
   * in its own chat — a step that is turns of it — opens it as that step's
   * conversation: its row pushes it, and while the step works or an ask
   * waits in it the run's screen says so in a row that pushes it, where the
   * ask is answered on its own card. Without this the row only says so.
   */
  onOpenRunChat?: (context: ChatContext) => void
  /** The host's map of when each chat was last seen — the run chat's unread dot. */
  chatsSeen?: ChatsSeenMap
  /**
   * Whether this pipeline's screen is the one on top. The system back button is
   * only claimed while it is — a chat pushed over the pipeline must get its own
   * first back press. Defaults to true for a host with no navigation stack.
   */
  isFocused?: boolean
  /**
   * Render the host's chooser chip for the run's model — the API or a CLI, its
   * model and login — from the slot the run hands it. Without it the run's
   * model is shown read-only.
   */
  renderModelChip?: (slot: RunModelChipSlot) => ReactNode
  /**
   * The app's file picker, for files a person hands a waiting agent with an
   * answer from this device. Without it only project files can be handed over.
   */
  pickAnswerFiles?: () => Promise<ChatAttachmentFile[]>
  /**
   * The "Needs you" item a link opened the run on — the host's `?needsYou=` —
   * shown on the report and lit at its sign-off.
   */
  focusNeedsYouItemId?: string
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
 * Native peer of
 * [web's `ProcessPipeline`](../../../web/compound/process/ProcessPipeline.tsx).
 * At a story's sign-off the decision leads; each step is one line with a
 * chevron to a preview of its output, and a preview opens the full view on a
 * pushed step screen — native's form of web's side panel.
 */
function ProcessPipelineAt({
  runId,
  onOpenAgentRun,
  renderAgentRun,
  onSaveFile,
  onCopy,
  onOpenChat,
  onOpenTestApp,
  onOpenGroupRun,
  onOpenLoop,
  onOpenRunChat,
  chatsSeen,
  isFocused = true,
  renderModelChip,
  pickAnswerFiles,
  focusNeedsYouItemId,
  onOpenRun,
  initialStack,
}: ProcessPipelineProps & { initialStack: string[] }) {
  const { theme, status } = useNativeTheme()
  const [stack, setStack] = useState<string[]>(initialStack)
  const [panel, setPanel] = useState<StepPanelTarget | null>(null)
  const [reportText, setReportText] = useState<string | undefined>()
  const [needsYouFocus, setNeedsYouFocus] = useState<RunNeedsYouFocus | undefined>()
  useEffect(() => {
    if (!focusNeedsYouItemId) return
    setNeedsYouFocus((prev) => ({ itemId: focusNeedsYouItemId, seq: (prev?.seq ?? 0) + 1 }))
  }, [focusNeedsYouItemId])
  const currentId = stack[stack.length - 1] ?? runId
  const own = useProcessRun(currentId)
  const { run: variantParent } = useProcessRun(own.run?.variant ? own.run.parentRunId : undefined)
  const variantRoot = own.run?.variant
    ? variantParent
    : own.run && isProcessVariantRun(own.run)
      ? own.run
      : undefined
  const variantEvidence = useProcessRunEvidence(variantRoot)
  const [variantView, setVariantView] = useState<ProcessVariantRunView | undefined>()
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
  const answerFiles = useMemo<NativeAnswerFiles>(
    () => ({
      upload: uploadAnswerFile,
      loadProjectFiles: loadAnswerProjectFiles,
      ...(pickAnswerFiles ? { pickDeviceFiles: pickAnswerFiles } : {}),
    }),
    [uploadAnswerFile, loadAnswerProjectFiles, pickAnswerFiles],
  )
  const nestedStopId =
    ownRun?.park && isReflectedPark(ownRun.park) ? ownRun.park.childRunId : undefined
  const nested = useProcessRun(nestedStopId)
  const run = ownRun && optimisticMirrorRun(ownRun, nested.answering ? nested.run : undefined)
  const nestedAnswerFiles = useMemo<NativeAnswerFiles>(
    () => ({
      upload: nested.uploadAnswerFile,
      loadProjectFiles: nested.loadAnswerProjectFiles,
      ...(pickAnswerFiles ? { pickDeviceFiles: pickAnswerFiles } : {}),
    }),
    [nested.uploadAnswerFile, nested.loadAnswerProjectFiles, pickAnswerFiles],
  )
  const cleanup = useProcessCleanup(stack.length === 0 ? runId : undefined)
  const scrollRef = useRef<ScrollView>(null)
  const needsYouY = useRef(0)
  const scrollReveal = useScrollRevealFor(scrollRef, { animated: true })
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
  const { getChat, setDraft, sendMessage } = useChats()
  const { run: drilledRoot } = useProcessRun(stack.length > 0 ? runId : undefined)
  const runChat = useProcessRunChat(stack.length > 0 ? drilledRoot : run)
  const runChatContext = runChat.context
  const runChatKey = runChatContext ? getChatContextKey(runChatContext) : undefined
  const pendingAsksByChat = usePendingAsksByChat()
  const runChatUnread =
    !!chatsSeen &&
    !!runChatContext &&
    !!runChatKey &&
    computeChatRowStatus({
      context: runChatContext,
      contextKey: runChatKey,
      chat: getChat(runChatContext),
      isSending: false,
      seen: chatsSeen,
      pendingAsks: pendingAsksByChat.get(runChatKey) ?? 0,
      level: chatNotifyLevel(
        getChat(runChatContext) ?? { context: runChatContext },
        settings.notifications.chatNotifyLevels,
      ),
    }).isUnread
  const canChat = runChatContext !== undefined && !!onOpenRunChat
  const atTop = stack.length === 0 && !run?.parentRunId
  const actionError = processActionError({ nested, own: runActionError, chat: runChat.error })
  const openTreeChat = runChat.open
  const openRunChat = useCallback(
    async (draft?: string) => {
      const opened = await openTreeChat()
      if (!opened) return
      if (draft) setDraft(opened.context, draft)
      onOpenRunChat?.(opened.context)
    },
    [openTreeChat, setDraft, onOpenRunChat],
  )
  const sendToRunChat = useCallback(
    async (text: string) => {
      const opened = await openTreeChat()
      if (!opened) return
      onOpenRunChat?.(opened.context)
      void sendMessage(opened.context, text).catch(() => {})
    },
    [openTreeChat, onOpenRunChat, sendMessage],
  )
  const askAgentAboutStep = useCallback(async () => {
    const opened = await askAgent()
    if (opened) onOpenRunChat?.(opened.context)
  }, [askAgent, onOpenRunChat])
  const runChatAsks = runChatKey ? (pendingAsksByChat.get(runChatKey) ?? 0) : 0
  const conversation = run && stack.length === 0 ? runConversationView(run, runChatAsks) : undefined
  const openConversation = useCallback(() => {
    if (runChatContext) onOpenRunChat?.(runChatContext)
  }, [runChatContext, onOpenRunChat])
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

  useEffect(() => {
    if (!isFocused || (!panel && stack.length === 0)) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (panel) setPanel(null)
      else setStack((s) => s.slice(0, -1))
      return true
    })
    return () => sub.remove()
  }, [isFocused, panel, stack.length])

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
      <View style={{ padding: nativeSpace[5] }}>
        <Alert variant="info">This process run and everything it produced were deleted.</Alert>
      </View>
    )
  }
  if (loadError) return <Alert variant="error">{loadError.message}</Alert>
  if (!isLoaded) {
    return (
      <View style={{ padding: nativeSpace[5] }}>
        <Text style={{ fontSize: 13, color: theme.text.secondary }}>Loading…</Text>
      </View>
    )
  }
  if (!run) return <Alert variant="error">This run no longer exists.</Alert>

  const openDraft = canChat ? (draft: string) => void openRunChat(draft) : undefined
  const chatButton: RunChatButtonProps | undefined = canChat
    ? { onOpen: () => void openRunChat(), unread: runChatUnread }
    : undefined
  if (panel) {
    return (
      <RunChatDraftScope open={openDraft}>
        <StepScreen
          target={panel}
          onBack={() => setPanel(null)}
          {...(renderAgentRun ? { renderAgentRun } : {})}
          {...(onOpenAgentRun ? { onOpenAgentRun } : {})}
          {...(onSaveFile ? { onSaveFile } : {})}
          {...(chatButton ? { chat: chatButton } : {})}
        />
      </RunChatDraftScope>
    )
  }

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
                  ...(pickAnswerFiles ? { pickFiles: pickAnswerFiles } : {}),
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
  const signoff = isStorySignoff(run)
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
  const chooseAtTop = () => scrollRef.current?.scrollTo({ y: needsYouY.current, animated: true })
  const flush = { marginHorizontal: 0, marginTop: 0 }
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
  const openVariant = (lane: ProcessVariantLane) => {
    if (!lane.runId) return
    if (onOpenRun) onOpenRun(lane.runId, undefined)
    else drillTo(lane.runId)
  }
  const stepsCard = (style?: typeof flush) => (
    <RunStepsCard
      line={runStepsLine(stripEntries)}
      total={stripEntries.length}
      defaultOpen={stack.length > 0 || run.status === 'running' || (!!variantLanes && !signoff)}
      {...(style ? { style } : {})}
    >
      {pipelineStates.map((state, index) => (
        <PipelineNode
          key={state.step.id}
          run={run}
          state={state}
          isLast={index === pipelineStates.length - 1}
          {...(joinLine &&
          index === 0 &&
          variantLanes &&
          variantLanes.ended < variantLanes.lanes.length
            ? { waitLine: joinLine }
            : {})}
          now={now}
          stopHolder={stopHolder}
          managerLine={managerLine}
          addedTag={amendments.addedSteps[state.step.id]}
          onDrill={drillTo}
          onOpenPanel={openPanel}
          {...(onOpenGroupRun ? { onOpenGroupRun } : {})}
          onChooseAtTop={chooseAtTop}
          {...(!ofLoop && agentPause.step?.stepId === state.step.id
            ? { agentPause: { view: agentPause.step, onDecide: agentPause.decide } }
            : {})}
        />
      ))}
    </RunStepsCard>
  )
  const baseView = signoff ? undefined : processBaseMovedView(own.answering?.stopped ?? run)
  const answers = processRunAnswers(run)
  const access = accessRecordSection(run.accessRecords, accessRecordProjectNames(projects))
  const runDetails = (style?: typeof flush) => (
    <RunDetails
      {...(managerView?.preRead ? { preRead: managerView.preRead } : {})}
      workAdded={amendments.notes}
      {...(stack.length === 0 ? { cleanup } : {})}
      {...(baseView ? { base: baseView } : {})}
      {...(answers ? { answers } : {})}
      {...(access ? { access } : {})}
      onChooseBase={(choice) => void resume(choice)}
      {...(own.answering ? { answering: own.answering.choice } : {})}
      {...(style ? { style } : {})}
    />
  )
  const signoffDetails = (style?: typeof flush, carried?: SignoffCarriedView) => (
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
        {...(onOpenChat ? { onOpenChat: ({ context }) => onOpenChat(context) } : {})}
        {...(onOpenTestApp ? { onOpenTestApp } : {})}
      />
      <RunSignoffCarriedCard
        runId={run.id}
        carried={carried}
        screens={run.changeScreensDecision?.need}
      />
      {runDetails(style)}
    </>
  )

  return (
    <StopDrafts
      stop={shownStop}
      place={{ id: stopRun.id, label: featureStep?.name }}
      owner={run.id}
    >
      <RunChatDraftScope open={openDraft}>
        <ScrollRevealProvider value={scrollReveal.value}>
          <ScrollView
            ref={scrollRef}
            onScrollBeginDrag={scrollReveal.onScrollBeginDrag}
            contentContainerStyle={{ paddingBottom: nativeSpace[5] }}
          >
            <RunHead
              pauseLine={pauseLine}
              {...(group ? { group } : {})}
              run={run}
              {...(runTitle ? { title: runTitle } : {})}
              stopHolder={stopHolder}
              {...(projectName ? { projectName } : {})}
              projectTools={projectTools}
              {...(onOpenLoop ? { onOpenLoop } : {})}
              depth={stack.length}
              now={now}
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
              {...(signoff && reportText && onSaveFile
                ? {
                    onDownloadReport: () =>
                      void onSaveFile({
                        name: `${fileNameSlug(run.title, 'report')}.md`,
                        dataUri: `data:text/markdown;charset=utf-8,${encodeURIComponent(reportText)}`,
                      }),
                  }
                : {})}
              {...(run.groupRunId && onOpenGroupRun
                ? { onOpenGroup: () => onOpenGroupRun(run.groupRunId!) }
                : {})}
              {...(chatButton ? { chat: chatButton } : {})}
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
                <View
                  accessibilityRole="alert"
                  style={{
                    marginHorizontal: nativeSpace[3],
                    marginTop: nativeSpace[3],
                    paddingHorizontal: nativeSpace[2],
                    paddingVertical: nativeSpace[2],
                    borderRadius: nativeRadii[2],
                    borderWidth: 1,
                    backgroundColor: status.stuck.softBg,
                    borderColor: status.stuck.softBorder,
                  }}
                >
                  <Text style={{ fontSize: 12, color: status.stuck.softFg }}>{actionError}</Text>
                </View>
              ) : null}
              {conversation?.due ? (
                <RunConversationCard
                  view={conversation}
                  {...(canChat ? { onOpen: openConversation } : {})}
                />
              ) : null}
              <WorkBranchChangesNote run={run} />
              <RunGroupStoryAttach run={run} onAttach={attachGroupStory} />
              {waitView ? (
                <View style={{ marginHorizontal: nativeSpace[3], marginTop: nativeSpace[3] }}>
                  <RunWaitCard
                    view={waitView}
                    confirmOf={(action) => processWaitConfirmView(action, run)}
                    onDecide={decideWait}
                  />
                </View>
              ) : null}
              <View
                onLayout={(e) => {
                  needsYouY.current = e.nativeEvent.layout.y
                }}
              >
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
                <UnsentStopWords
                  style={{ marginHorizontal: nativeSpace[3], marginTop: nativeSpace[3] }}
                />
                {stopCauseHeld ? (
                  <RunStopCauseCard view={stopCauseHeld} {...(onOpenChat ? { onOpenChat } : {})} />
                ) : showStopCard && stopRun.park ? (
                  <RunNeedsYouCard
                    where={
                      <>
                        {stopFeatureRef ? (
                          <DependencyRef
                            dependency={stopFeatureRef}
                            projectId={evidenceHomeOf(run)}
                            interactive
                          />
                        ) : null}
                        {stopVariant ? (
                          <ToneBadge tone={stopTone} label={stopVariant.label} />
                        ) : null}
                        {stopStepName ? <ToneBadge tone={stopTone} label={stopStepName} /> : null}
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
                      {...(canChat && atTop && !nested.run
                        ? { onAskAgent: askAgentAboutStep }
                        : {})}
                      {...(onOpenChat ? { onOpenChat } : {})}
                      onDrill={drillTo}
                      {...((renderAgentRun || onOpenAgentRun) && stopState
                        ? {
                            onOpenTranscript: (ref: ProcessNodeRunRef) => {
                              if (!renderAgentRun) return onOpenAgentRun?.(ref)
                              const entryId = stopState.entries.find(
                                (e) => e.runRef?.runId === ref.runId,
                              )?.id
                              openPanel({
                                runId: stopRun.id,
                                stepId: stopState.step.id,
                                ...(entryId ? { entryId } : {}),
                              })
                            },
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
              </View>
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
                <View
                  style={{
                    marginHorizontal: 12,
                    marginTop: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: status.done.softBorder,
                    backgroundColor: status.done.softBg,
                  }}
                >
                  <RunThroughIssueReviewEntry
                    entry={runThroughIssueReviewEntry(run, 0)}
                    {...(projectName ? { projectName } : {})}
                  />
                </View>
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
                      <Text style={{ fontSize: 17, fontWeight: '600', color: theme.text.primary }}>
                        {PROCESS_VARIANT_COPY.reportReady}
                      </Text>
                      <Button size="sm" onPress={() => setVariantView('report')}>
                        {PROCESS_VARIANT_COPY.readReport}
                      </Button>
                    </RunNeedsYouCard>
                  ) : null}
                  <ProcessVariantLanes
                    view={variantLanes}
                    onOpen={openVariant}
                    onOpenReport={() => setVariantView('report')}
                  />
                  {stepsCard()}
                  {runDetails()}
                </>
              ) : variantLanes && !signoff && variantReport ? (
                <View style={{ paddingHorizontal: nativeSpace[3], paddingTop: nativeSpace[3] }}>
                  <ProcessVariantReport
                    view={variantReport}
                    projectId={evidenceHomeOf(run)}
                    onOpenVariant={openVariant}
                    onOpenSteps={() => setVariantView('lanes')}
                    {...(isProcessReportAccepted(run)
                      ? {
                          top: (
                            <Text style={{ fontSize: 13, color: theme.text.primary }}>
                              {PROCESS_ACCEPT_REPORT_COPY.accepted}
                            </Text>
                          ),
                        }
                      : {})}
                    {...(onCopy ? { onCopy } : {})}
                    {...(onSaveFile ? { onSaveFile } : {})}
                  />
                  {runDetails(flush)}
                </View>
              ) : signoff && !run.storyId ? (
                <View style={{ paddingHorizontal: nativeSpace[3], paddingTop: nativeSpace[3] }}>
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
                    steps={stepsCard(flush)}
                    details={signoffDetails(flush, signoffCarriedView([run]))}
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
                    onOpenVariant={openVariant}
                    {...(variantLanes ? { onOpenSteps: () => setVariantView('lanes') } : {})}
                    onReportText={setReportText}
                    {...(onCopy ? { onCopy } : {})}
                    {...(onSaveFile ? { onSaveFile } : {})}
                  />
                </View>
              ) : signoff && run.storyId ? (
                <View style={{ paddingHorizontal: nativeSpace[3], paddingTop: nativeSpace[3] }}>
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
                      steps={stepsCard(flush)}
                      details={signoffDetails(flush)}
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
                      {...(onSaveFile ? { onSaveFile } : {})}
                      {...(pickAnswerFiles
                        ? { pickLoomVideo: pickAnswerFiles, pickFiles: pickAnswerFiles }
                        : {})}
                      extraChips={signOffOutputs.outputs.map((chip) => ({
                        key: chip.key,
                        row: chip.row,
                        content: (
                          <SignOffOutputPanel
                            view={chip.panel}
                            actions={signOffOutputs.outputActions}
                            {...(onCopy ? { onCopy } : {})}
                          />
                        ),
                      }))}
                    />
                  </NeedsYouScope>
                </View>
              ) : (
                <>
                  {variantSection ? (
                    <ProcessVariantPage
                      section={variantSection}
                      projectId={evidenceHomeOf(run)}
                      {...(onSaveFile ? { onSaveFile } : {})}
                    />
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
              >
                <View style={{ gap: nativeSpace[3] }}>
                  <Text style={{ fontSize: 13, color: theme.text.secondary }}>
                    {PROCESS_STOP_CONFIRM_COPY.body}
                  </Text>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'flex-end',
                      gap: nativeSpace[2],
                    }}
                  >
                    <Button size="sm" variant="ghost" onPress={() => setConfirmStop(false)}>
                      {PROCESS_STOP_CONFIRM_COPY.cancel}
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onPress={() => {
                        setConfirmStop(false)
                        void cancel()
                      }}
                    >
                      {PROCESS_STOP_CONFIRM_COPY.confirm}
                    </Button>
                  </View>
                </View>
              </Modal>
            ) : null}

            {confirmDelete ? (
              <Modal
                isOpen
                onClose={() => setConfirmDelete(false)}
                title="Delete this process run?"
              >
                <View style={{ gap: nativeSpace[3] }}>
                  <Text style={{ fontSize: 13, color: theme.text.secondary }}>
                    This removes the run and everything it produced — every step’s agent-run chat
                    and its record. This cannot be undone.
                  </Text>
                  {shadowWork ? null : branches.length > 0 ? (
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'flex-start',
                        gap: nativeSpace[2],
                        borderRadius: nativeRadii[2],
                        borderWidth: 1,
                        borderColor: theme.border.subtle,
                        backgroundColor: theme.surface.muted,
                        padding: nativeSpace[3],
                      }}
                    >
                      <Switch value={alsoBranches} onValueChange={setAlsoBranches} />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}
                        >
                          {`Also delete ${branches.length} git branch${branches.length === 1 ? '' : 'es'}`}
                        </Text>
                        {branches.map((b) => (
                          <Text
                            key={`${b.projectId}:${b.branch}`}
                            numberOfLines={1}
                            style={{ fontSize: 11, color: theme.text.muted }}
                          >
                            {b.branch}
                          </Text>
                        ))}
                      </View>
                    </View>
                  ) : (
                    <Text style={{ fontSize: 12, color: theme.text.muted }}>
                      No review branches were found for this run.
                    </Text>
                  )}
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'flex-end',
                      gap: nativeSpace[2],
                    }}
                  >
                    <Button
                      size="sm"
                      variant="ghost"
                      onPress={() => setConfirmDelete(false)}
                      disabled={deleting}
                    >
                      Cancel
                    </Button>
                    <Button size="sm" variant="danger" onPress={runDelete} disabled={deleting}>
                      {deleting ? 'Deleting…' : 'Delete run'}
                    </Button>
                  </View>
                </View>
              </Modal>
            ) : null}
          </ScrollView>
        </ScrollRevealProvider>
      </RunChatDraftScope>
    </StopDrafts>
  )
}

/** Anything inside the run — its sign-off, a step's screen — can open the run's chat with a draft. */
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

/** A square icon action in the run head. */
function HeadAction({
  label,
  onPress,
  children,
}: {
  label: string
  onPress: () => void
  children: ReactNode
}) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        minWidth: 32,
        height: 32,
        paddingHorizontal: 8,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        borderRadius: nativeRadii[2],
        borderWidth: 1,
        borderColor: theme.border.default,
        backgroundColor: pressed ? theme.surface.muted : theme.surface.raised,
      })}
    >
      {children}
    </Pressable>
  )
}

/**
 * The run head — the chat header's layout: the run tile, the run's title and
 * status, then its story, process and project with its time and spend; then
 * the manager, model and turn limit, the Group chip for a group's leg, the
 * run's chat, Stop while the run can still do work, and ⋯ for the rare ones. A
 * nested run leads with the breadcrumb back up; its chat button pushes the
 * whole run's chat, like the top run's. A goal loop's round is its loop's alone
 * to stop and to set: the Loop chip leads there. Under it, the steps strip.
 */
function RunHead({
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
  onDownloadReport,
  onSetTurnLimit,
  model,
  manager,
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
  onDownloadReport?: () => void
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
  /** The whole run tree's chat: open it, and whether it has news. */
  chat?: RunChatButtonProps
  /** Opens the goal loop the run is a round of. */
  onOpenLoop?: () => void
  /** That the loop's round the run is stands still, and when it goes on. */
  pauseLine?: string | undefined
}) {
  const { theme, status } = useNativeTheme()
  const [menuOpen, setMenuOpen] = useState(false)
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
  const actions: ActionMenuItem[] = [
    ...(onDownloadReport
      ? [
          {
            key: 'download-report',
            label: 'Download report',
            onPress: () => {
              setMenuOpen(false)
              onDownloadReport()
            },
          },
        ]
      : []),
    ...(depth === 0 && onDelete
      ? [
          {
            key: 'delete',
            label: 'Delete run…',
            destructive: true,
            onPress: () => {
              setMenuOpen(false)
              onDelete()
            },
          },
        ]
      : []),
  ]
  const where = [run.plan.name, projectTools ? undefined : projectName].filter(Boolean).join(' · ')
  return (
    <View style={{ backgroundColor: theme.surface.raised }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: nativeSpace[2],
          paddingHorizontal: nativeSpace[3],
          paddingVertical: nativeSpace[2],
          borderBottomWidth: 1,
          borderBottomColor: theme.border.subtle,
        }}
      >
        {depth > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Pressable
              onPress={() => onCrumb(0)}
              accessibilityRole="button"
              style={{ flexDirection: 'row', alignItems: 'center' }}
            >
              <IconChevronLeft size={14} color={theme.text.muted} />
              <Text style={{ fontSize: 12, color: theme.text.muted }}>Top</Text>
            </Pressable>
            {Array.from({ length: depth - 1 }).map((_, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Text style={{ fontSize: 12, color: theme.border.strong }}>/</Text>
                <Pressable onPress={() => onCrumb(i + 1)} accessibilityRole="button">
                  <Text style={{ fontSize: 12, color: theme.text.muted }}>…</Text>
                </Pressable>
              </View>
            ))}
            <Text style={{ fontSize: 12, color: theme.border.strong }}>/</Text>
          </View>
        ) : null}
        <ChatKindTile kind="run" />
        <View style={{ flex: 1, minWidth: 180, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
            <Text
              numberOfLines={1}
              style={{ flexShrink: 1, fontSize: 15, fontWeight: '600', color: theme.text.primary }}
            >
              {title}
            </Text>
            <ToneBadge tone={badge.tone} label={badge.label} />
            <RunSlotsChip runId={run.id} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            {storyRef ? (
              <DependencyRef dependency={storyRef} projectId={evidenceHomeOf(run)} interactive />
            ) : null}
            {projectTools && !storyRef && projectName ? (
              <ProjectChip label={projectName} tools nonActionable />
            ) : null}
            {run.goalRound ? <LoopChip {...(onOpenLoop ? { onOpen: onOpenLoop } : {})} /> : null}
            {publication ? <PublicationChip view={publication} /> : null}
            {where ? (
              <Text
                numberOfLines={1}
                style={{ flexShrink: 1, fontSize: 12, color: theme.text.secondary }}
              >
                {where}
              </Text>
            ) : null}
            {workMs !== undefined ? (
              <DurationChip
                label={formatProcessDuration(workMs)}
                details={processTimeDetailsView(run.totals?.time, workMs, run.totals?.manager)}
                title="Time spent working, across every attempt"
              />
            ) : null}
            {spend ? <CostChip label={spend.label} cost={run.totals} title={spend.title} /> : null}
          </View>
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 6,
            maxWidth: '100%',
          }}
        >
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
            <HeadAction label={SIGNOFF_GROUP_CHIP_TITLE} onPress={onOpenGroup}>
              <IconGroup size={16} color={theme.text.secondary} />
              <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                {SIGNOFF_GROUP_CHIP_LABEL}
              </Text>
            </HeadAction>
          ) : null}
          {chat ? <RunChatButton {...chat} /> : null}
          {stoppable ? (
            <HeadAction label="Stop the run" onPress={onCancel}>
              <View
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 2,
                  backgroundColor: status.stuck.bg,
                }}
              />
            </HeadAction>
          ) : null}
          {actions.length > 0 ? (
            <HeadAction label="More actions" onPress={() => setMenuOpen(true)}>
              <View style={{ transform: [{ rotate: '90deg' }] }}>
                <IconDotsVertical size={16} color={theme.text.secondary} />
              </View>
            </HeadAction>
          ) : null}
        </View>
        <ActionMenu isOpen={menuOpen} onClose={() => setMenuOpen(false)} actions={actions} />
      </View>
      <StepsStrip model={{ label: STEPS_STRIP_LABELS.steps, entries: steps }} />
    </View>
  )
}

/**
 * One step: status, name (a feature by its chip alone), one result line, time
 * and cost, and a chevron when it produced something — tapping it shows a
 * preview whose tap pushes the step screen. Skipped steps are grey and inert.
 */
function PipelineNode({
  run,
  state,
  isLast,
  now,
  stopHolder,
  managerLine,
  addedTag,
  onDrill,
  onOpenPanel,
  onOpenGroupRun,
  onChooseAtTop,
  waitLine,
  agentPause,
}: {
  run: ProcessRun
  state: ReturnType<typeof processStepStates>[number]
  isLast: boolean
  now: number
  /** Who has the stop the run waits at — its agent manager, or the person. */
  stopHolder: ProcessRunStopHolder | undefined
  /** What the manager is doing on the stop, while it has it. */
  managerLine: string | undefined
  addedTag: string | undefined
  onDrill: (childRunId: string) => void
  onOpenPanel: (target: StepPanelTarget) => void
  /** Open the group run a group's step runs its legs as. */
  onOpenGroupRun?: (groupRunId: string) => void
  /** Bring the "Needs you" card at the top of the run into view. */
  onChooseAtTop: () => void
  /** What a step says while it waits for the run's variants. */
  waitLine?: string
  /** The step's paused agent: why, and the person's Resume, Retry step and Stop run. */
  agentPause?: { view: AgentPauseStepView; onDecide: (action: AgentPauseAction) => void }
}) {
  const { theme, status } = useNativeTheme()
  const { resolveDependency } = useStories()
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
  const chip = status[look.tone]
  const workMs = processStepWorkMs(run, state, now)
  const duration = workMs !== undefined && workMs > 0 ? formatProcessDuration(workMs) : undefined
  const cost = processStepCostLabel(run, state.step.id)
  const stepModel = processStepModelChip(state.latest, run)
  const featureRef =
    isFeature && state.step.subject?.kind === 'feature'
      ? runStoryRef(run, state.step.subject.id)
      : undefined
  const resolves = featureRef ? !('code' in resolveDependency(featureRef)) : false
  const signoffGate = parked && isStorySignoff(run)
  const circling =
    processStepStuckView(state.latest) ?? processStepCirclingView(run, state.step.id, state.latest)
  const parkedTone = status[managerLine ? PROCESS_LIVE_TONE : 'on_hold']

  return (
    <View
      style={{
        borderBottomWidth: isLast ? 0 : 1,
        borderBottomColor: theme.border.subtle,
        backgroundColor: paused
          ? status.on_hold.softBg
          : row.waitingOnYou && signoffGate
            ? status.review.softBg
            : 'transparent',
      }}
    >
      <Pressable
        disabled={!row.expandable}
        onPress={() => setOpen((v) => !v)}
        accessibilityRole={row.expandable ? 'button' : undefined}
        accessibilityState={row.expandable ? { expanded: open } : undefined}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 12,
          paddingVertical: 10,
        }}
      >
        {paused ? (
          <AgentPauseMarker />
        ) : (
          <StatusMarker
            shape={look.shape}
            tone={look.tone}
            spin={look.spin}
            renderGlyph={
              look.glyph
                ? (color) => (
                    <Text style={{ fontSize: 10, fontWeight: '700', color }}>{look.glyph}</Text>
                  )
                : undefined
            }
          />
        )}
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            {featureRef && resolves ? (
              <DependencyRef dependency={featureRef} projectId={evidenceHomeOf(run)} />
            ) : (
              <Text
                style={{
                  fontSize: 13.5,
                  fontWeight: row.inert ? '400' : '600',
                  color: row.inert ? theme.text.muted : theme.text.primary,
                }}
              >
                {state.step.name}
              </Text>
            )}
            {addedTag ? (
              <View
                style={{
                  borderColor: theme.border.strong,
                  borderStyle: 'dashed',
                  borderWidth: 1,
                  borderRadius: 999,
                  paddingHorizontal: 6,
                  paddingVertical: 1,
                }}
              >
                <Text style={{ fontSize: 10.5, color: theme.text.secondary }}>{addedTag}</Text>
              </View>
            ) : null}
            {circling && !row.inert ? <CirclingChip view={circling} /> : null}
            {row.acceptedUnchecked ? (
              <ToneBadge tone={look.tone} label={row.acceptedUnchecked.label} />
            ) : null}
            {iteration && !row.inert ? (
              <View
                style={{
                  backgroundColor: chip.softBg,
                  borderColor: chip.softBorder,
                  borderWidth: 1,
                  borderRadius: 999,
                  paddingHorizontal: 6,
                  paddingVertical: 1,
                }}
              >
                <Text style={{ fontSize: 10.5, fontWeight: '600', color: chip.softFg }}>
                  {iteration}
                </Text>
              </View>
            ) : null}
          </View>
          {paused ? (
            <Text
              numberOfLines={2}
              style={{ fontSize: 12.5, fontWeight: '600', color: theme.accent.primary }}
            >
              {paused.line}
            </Text>
          ) : row.result || waitLine ? (
            <Text
              numberOfLines={2}
              style={{
                fontSize: 12.5,
                fontWeight: row.waitingOnYou ? '600' : '400',
                color: row.waitingOnYou
                  ? theme.accent.primary
                  : row.inert
                    ? theme.text.muted
                    : theme.text.secondary,
              }}
            >
              {row.result ?? waitLine}
            </Text>
          ) : null}
          {!row.inert && (duration || cost || stepModel) ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {stepModel ? <RunModelChip model={stepModel} /> : null}
              {duration ? (
                <DurationChip
                  label={duration}
                  details={processTimeDetailsView(
                    run.totals?.steps[state.step.id]?.time,
                    workMs ?? 0,
                  )}
                  title={processStepCostTitle(state.step.name, state.entries.length)}
                />
              ) : null}
              {cost ? (
                <CostChip
                  label={cost}
                  cost={run.totals?.steps[state.step.id]}
                  title={processStepCostTitle(state.step.name, state.entries.length)}
                />
              ) : null}
            </View>
          ) : null}
        </View>
        {row.expandable ? (
          <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
            <IconChevronRight size={14} color={theme.text.secondary} />
          </View>
        ) : (
          <View style={{ width: 14 }} />
        )}
      </Pressable>

      {open && row.expandable ? (
        <View style={{ paddingHorizontal: 12, paddingBottom: 12, paddingLeft: 44 }}>
          <StepPreview
            run={run}
            state={state}
            stopHolder={stopHolder}
            kind={row.preview}
            onOpen={onOpenPanel}
            onDrill={onDrill}
            {...(onOpenGroupRun ? { onOpenGroupRun } : {})}
          />
        </View>
      ) : null}

      {agentPause ? (
        <View style={{ paddingHorizontal: 12, paddingBottom: 12 }}>
          <AgentPausePanel view={agentPause.view} onDecide={agentPause.onDecide} />
        </View>
      ) : null}

      {parked && !signoffGate ? (
        <View style={{ paddingHorizontal: 12, paddingBottom: 12 }}>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: nativeSpace[2],
              borderRadius: nativeRadii[3],
              borderWidth: 1,
              borderColor: parkedTone.softBorder,
              backgroundColor: parkedTone.softBg,
              paddingHorizontal: nativeSpace[3],
              paddingVertical: nativeSpace[2],
            }}
          >
            <Text style={{ flex: 1, minWidth: 200, fontSize: 12.5, color: parkedTone.softFg }}>
              {managerLine ?? PARK_ANSWERS_COPY.stoppedHere}
            </Text>
            {managerLine ? null : (
              <Pressable accessibilityRole="button" onPress={onChooseAtTop} hitSlop={6}>
                <Text style={{ fontSize: 12.5, fontWeight: '500', color: theme.accent.primary }}>
                  {PARK_ANSWERS_COPY.chooseAtTop}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      ) : null}
    </View>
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
  /** The top-level run that keeps the agent manager's record — `run` itself when omitted. */
  root?: ProcessRun | undefined
  /** What the agent manager is doing on the stop, while it has it — said in place of what waits on the person. */
  managerLine: string | undefined
  /** Finishing the run as already merged, when its base already holds the work. */
  alreadyMerged?: ProcessAlreadyMergedAction
  /** Where files handed to a waiting agent with an answer come from. */
  answerFiles?: NativeAnswerFiles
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
 * The decision a parked node carries — named choices, never a spinner and a
 * hope. A reflected park is a statement, not a question: its decision belongs
 * to the nested run, so it offers the way there instead. An agent waiting on
 * the person gets its own card: what it needs, in its words.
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
  const { theme, status } = useNativeTheme()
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
  const variant = managerLine
    ? status[PROCESS_LIVE_TONE]
    : park.reason === 'gate'
      ? status.review
      : status.on_hold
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
    <View
      style={
        embedded
          ? { gap: 10 }
          : {
              marginTop: nativeSpace[2],
              borderRadius: nativeRadii[3],
              padding: nativeSpace[3],
              backgroundColor: variant.softBg,
              borderWidth: 1,
              borderColor: variant.softBorder,
              gap: nativeSpace[2],
            }
      }
    >
      {watch && !managerLine && !pendingLine ? (
        <LiveCheckWatchHeader view={watch} embedded={embedded} />
      ) : (
        <RichText
          text={
            pendingLine ??
            managerLine ??
            brokenView?.headline ??
            stripRunSlotWaitParenthetical(park.message)
          }
          textColor={embedded ? theme.text.primary : variant.softFg}
          fontSize={embedded ? 16 : 13}
          fontWeight="600"
        />
      )}
      {branchStopRows.length > 0 ? <ReviewBranchRows rows={branchStopRows} outputOpen /> : null}
      {circling ? <CirclingNotice view={circling} /> : null}
      {brokenView ? <PreExistingBreakNotice view={brokenView} heading={false} /> : null}
      {partialView ? <PartialProofLists view={partialView} /> : null}
      {reflected && park.childRunId ? (
        <Pressable onPress={() => onDrill(park.childRunId as string)} accessibilityRole="button">
          <Text style={{ fontSize: 11, color: theme.text.secondary }}>
            {managerLine ? PROCESS_NESTED_RUN_OPEN.quiet : PROCESS_NESTED_RUN_OPEN.decide}
          </Text>
        </Pressable>
      ) : null}
      {!reflected && isPlanGateStep(run.plan.steps.find((s) => s.id === park.stepId)) ? (
        <PlanGateBlock run={run} />
      ) : null}
      {manager && !reflected ? <ManagerLine view={manager} /> : null}
      {noteFor ? (
        <View style={{ gap: 10 }}>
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
        </View>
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
        <>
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
          {onAskAgent && processParkAskableStepId(run) ? (
            <View style={{ gap: 2 }}>
              <Button
                size="sm"
                variant="secondary"
                disabled={asking || answering !== undefined}
                onPress={() => {
                  setAsking(true)
                  void onAskAgent().finally(() => setAsking(false))
                }}
              >
                {PROCESS_PARK_ASK_AGENT_COPY.label}
              </Button>
              <Text style={{ fontSize: 11, color: theme.text.secondary }}>
                {PROCESS_PARK_ASK_AGENT_COPY.detail}
              </Text>
            </View>
          ) : null}
          {alreadyMerged && !reflected ? (
            <AlreadyMergedOffer projectId={evidenceHomeOf(run)} {...alreadyMerged} />
          ) : null}
        </>
      )}
      {closeConfirm}
    </View>
  )
}

/** What exactly a request asked for, one line each. */
function WaitingDetails({ details }: { details: ProcessWaitingDetail[] }) {
  const { theme } = useNativeTheme()
  return (
    <>
      {details.map((d) => (
        <View key={d.label} style={{ flexDirection: 'row', gap: nativeSpace[2] }}>
          <Text style={{ fontSize: 12, color: theme.text.muted }}>{d.label}</Text>
          <Text
            numberOfLines={1}
            style={{ flex: 1, fontSize: 12, fontFamily: 'Menlo', color: theme.text.primary }}
          >
            {d.value}
          </Text>
        </View>
      ))}
    </>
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
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        gap: nativeSpace[1],
        borderRadius: nativeRadii[2],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.base,
        padding: nativeSpace[2],
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
        {request.title}
      </Text>
      {request.words ? (
        <Text style={{ fontSize: 12, lineHeight: 17, color: theme.text.secondary }}>
          {request.words}
        </Text>
      ) : null}
      <WaitingDetails details={request.details} />
      {request.decided ? (
        <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text.secondary }}>
          {request.decided}
        </Text>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[2] }}>
          {request.choices.map((choice) => (
            <Button
              key={choice.choice}
              size="sm"
              variant={choice.choice === 'allow' ? 'primary' : 'secondary'}
              onPress={() => onAnswer(choice.choice)}
            >
              {choice.label}
            </Button>
          ))}
        </View>
      )}
    </View>
  )
}

/**
 * An agent waiting on the person: what it needs, in its own words, exactly what
 * it asked for, its transcript one tap away, and the answers it takes — each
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
  answerFiles?: NativeAnswerFiles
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
  const { theme, status } = useNativeTheme()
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
  const variant = managerLine ? status[PROCESS_LIVE_TONE] : status.on_hold
  const titleLine = processWaitingTitleLine(view.title, managerLine ?? view.heading)
  const transcript = view.transcript
  const delegated =
    view.delegated ?? (handingOn ? processWaitingDelegatedView(undefined) : undefined)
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
    <View
      style={
        embedded
          ? { gap: 10 }
          : {
              marginTop: nativeSpace[2],
              borderRadius: nativeRadii[3],
              padding: nativeSpace[3],
              backgroundColor: variant.softBg,
              borderWidth: 1,
              borderColor: variant.softBorder,
              gap: nativeSpace[2],
            }
      }
    >
      <View style={{ gap: 2 }}>
        <Text
          style={
            embedded
              ? { fontSize: 16, fontWeight: '600', color: theme.text.primary }
              : { fontSize: 14, fontWeight: '600', color: variant.softFg }
          }
        >
          {pendingLine ?? managerLine ?? view.heading}
        </Text>
        {titleLine ? (
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>{titleLine}</Text>
        ) : null}
      </View>
      {delegated ? (
        <WaitingDelegated view={delegated} {...(onOpenChat ? { onOpenChat } : {})} />
      ) : null}
      {view.preExistingBreak ? (
        <PreExistingBreakNotice view={view.preExistingBreak} heading={false} />
      ) : (
        <View
          style={{
            borderLeftWidth: 2,
            borderLeftColor: theme.border.strong,
            backgroundColor: theme.surface.base,
            borderRadius: nativeRadii[2],
            paddingHorizontal: nativeSpace[2],
            paddingVertical: nativeSpace[1],
          }}
        >
          <Text style={{ fontSize: 13, lineHeight: 19, color: theme.text.primary }}>
            {view.words}
          </Text>
        </View>
      )}
      {view.commands && view.commands.length > 0 ? (
        <View
          style={{
            gap: nativeSpace[1],
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.base,
            borderRadius: nativeRadii[2],
            padding: nativeSpace[2],
          }}
        >
          {view.commands.map((command) => (
            <Text
              key={command}
              selectable
              style={{ fontSize: 12, fontFamily: 'monospace', color: theme.text.primary }}
            >
              {command}
            </Text>
          ))}
        </View>
      ) : null}
      <WaitingDetails details={view.details} />
      {view.requests?.map((request) => (
        <WaitingRequestRow
          key={request.actionId}
          request={request}
          onAnswer={(choice) => onAnswerRequest(request.actionId, choice)}
        />
      ))}
      {transcript && onOpenTranscript ? (
        <Pressable onPress={() => onOpenTranscript(transcript)} accessibilityRole="button">
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.transcriptLabel}</Text>
        </Pressable>
      ) : null}
      {manager ? <ManagerLine view={manager} /> : null}
      {noteFor ? (
        <View style={{ gap: 10 }}>
          {noteFor === 'retry' ? retryOptions(noteOn) : null}
          <ParkNoteComposer
            copy={noteAdded ? parkAddedNoteCopy(noteAdded) : waitingNoteCopy(view.kind, noteFor)}
            required={!noteAdded && parkNoteRequired(noteFor)}
            {...(answerFiles && answerTakesFiles(noteFor)
              ? {
                  answerFiles,
                  ...(answerFiles.pickDeviceFiles
                    ? { pickAnswerFiles: answerFiles.pickDeviceFiles }
                    : {}),
                }
              : {})}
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
        </View>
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
    </View>
  )
}

/**
 * Native peer of web's `RunEnding`: a person's decision in their words — with
 * the way to send a request for changes back for them — or the error, or that
 * the loop's round it is stands still, with the way to its loop.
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
  const { theme } = useNativeTheme()
  const ending = processRunPersonEnding(run)
  const line = ending?.line ?? run.error
  if (pauseLine) {
    return (
      <View
        style={{ paddingHorizontal: nativeSpace[4], gap: nativeSpace[1], alignItems: 'flex-start' }}
      >
        <Text style={{ fontSize: 13, color: theme.text.primary }}>{pauseLine}</Text>
        {onOpenLoop ? <GoalLoopLink label={GOAL_LOOP_COPY.open} onPress={onOpenLoop} /> : null}
      </View>
    )
  }
  if (!line) return null
  return (
    <View
      style={{ paddingHorizontal: nativeSpace[4], gap: nativeSpace[2], alignItems: 'flex-start' }}
    >
      <Text style={{ fontSize: 11, color: theme.text.secondary }}>{line}</Text>
      {processRunSendBackGateId(run) ? (
        <RunEndingAction copy={PROCESS_SEND_BACK_COPY} onAct={onSendBack} />
      ) : null}
      {!run.goalRound && processRunRevivable(run) ? (
        <RunEndingAction copy={PROCESS_REVIVE_COPY} onAct={onRevive} />
      ) : null}
    </View>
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
  const { theme } = useNativeTheme()
  const [acting, setActing] = useState(false)
  return (
    <View style={{ gap: nativeSpace[1], alignItems: 'flex-start' }}>
      <Button
        size="sm"
        variant="primary"
        disabled={acting}
        onPress={() => {
          setActing(true)
          void onAct().finally(() => setActing(false))
        }}
      >
        {copy.label}
      </Button>
      <Text style={{ fontSize: 10, color: theme.text.secondary }}>{copy.detail}</Text>
    </View>
  )
}

/** A sign-off's published work, above how it is merged: In review and its pull request. */
function SignoffPublication({ run }: { run: ProcessRun }) {
  const { theme } = useNativeTheme()
  const view = processPublicationView(run.publication)
  if (!view) return null
  return (
    <View
      style={{
        paddingHorizontal: nativeSpace[3],
        paddingVertical: nativeSpace[2],
        borderRadius: nativeRadii[3],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
      }}
    >
      <PublicationChip view={view} withBranch />
    </View>
  )
}
