// Public surface for @uikit/headless.
// React only — no DOM, no `window`, no RN.
export { useTypewriter } from './hooks/useTypewriter'
export {
  useSpeechToText,
  SpeechToTextEngineContext,
  type SpeechToTextEngine,
  type SpeechToTextStatus,
  type UseSpeechToText,
} from './hooks/useSpeechToText'
export {
  useNativeDictationTrigger,
  NativeDictationTriggerContext,
  type NativeDictationTrigger,
  type NativeDictationResult,
  type NativeDictationFailureReason,
} from './hooks/useNativeDictationTrigger'
export { useDebouncedSetExit } from './hooks/useDebouncedSetExit'
export { useDurationTimer } from './hooks/useDurationTimer'
export { useProcessGroupLegWaitingOnYou } from './hooks/useProcessGroupLegWaitingOnYou'
export {
  useWebSearchBrowserSetting,
  type WebSearchBrowserSetting,
} from './hooks/useWebSearchBrowserSetting'
export { useDockerDisk, type DockerDiskControls } from './hooks/useDockerDisk'
export {
  dockerDiskAfterClear,
  dockerDiskFacts,
  dockerDiskResizing,
  formatDiskGb,
  resizeLabel,
} from './utils/dockerDisk'
export { DOCKER_DISK_TEXT } from './utils/dockerDiskConstants'
export type { DockerDisk, DockerDiskFacts } from './utils/dockerDiskTypes'
export {
  useMachineCheckLimits,
  type MachineCheckLimitsControls,
} from './hooks/useMachineCheckLimits'
export { MachineCheckLimitsStore } from './hooks/machineCheckLimitsStore'
export {
  machineCheckLimitsAfterReset,
  machineCheckLimitsAfterSave,
  machineCheckLimitSourceText,
  machineCheckLimitsView,
  machineCheckLimitText,
  machineCheckLimitValueText,
  parseMachineCheckLimit,
} from './utils/machineCheckLimits'
export * from './utils/machineCheckLimitsConstants'
export type * from './utils/machineCheckLimitsTypes'
export {
  useDependencySelector,
  type FeatureLike,
  type StoryLike,
  type DependencySelectorOptions,
  type DependencyItem,
  type UseDependencySelector,
} from './hooks/useDependencySelector'
export {
  useFeatureForm,
  type FeatureFormInitialValues,
  type FeatureFormValues,
  type UseFeatureForm,
  type UseFeatureFormOptions,
} from './hooks/useFeatureForm'
export {
  useStoryForm,
  type StoryFormInitialValues,
  type StoryFormValues,
  type UseStoryForm,
  type UseStoryFormOptions,
} from './hooks/useStoryForm'
export {
  useBadgeCountsCore,
  chatBadgeTally,
  ZERO_BADGE_COUNTS,
  type BadgeChannelToggles,
  type BadgeCounts,
  type BadgeChatInput,
  type BadgeGitInput,
  type BadgeActivityInput,
  type ChatBadgeCountMode,
  type GitBadgeSubToggles,
  type UseBadgeCountsCoreInput,
} from './hooks/useBadgeCountsCore'
export {
  useProjectActivities,
  useSeedActivities,
  type ProjectActivitiesState,
} from './hooks/useProjectActivities'
export { useAppUnreadCounts } from './hooks/useAppUnreadCounts'
export {
  useCrossProjectRequests,
  type CrossProjectRequestsState,
  type FeatureRequestDeliveryForm,
  type FeatureRequestHandoverForm,
} from './hooks/useCrossProjectRequests'
export {
  useFeatureRequestDecision,
  type FeatureRequestDecisionState,
} from './hooks/useFeatureRequestDecision'
export {
  useIncomingFeatureRequest,
  type IncomingFeatureRequestState,
} from './hooks/useIncomingFeatureRequest'
export {
  canSettleFeatureRequest,
  canStartFeatureRequestAgain,
  canStartFeatureRequestWork,
  featureRequestAcceptHint,
  featureRequestBriefOfToolArgs,
  featureRequestChatContext,
  featureRequestCountsLine,
  featureRequestCycleWarning,
  featureRequestWaitCycleWarning,
  featureRequestPhase,
  featureRequestRejectedLine,
  featureRequestRejectPrompt,
  featureRequestSections,
  featureRequestSettledLine,
  featureRequestSettleFormReady,
  featureRequestSettleHint,
  featureRequestStartAgainChoice,
  featureRequestStatusView,
  featureRequestStoryLabel,
  featureRequestSummary,
  featureRequestTakenOverLinks,
  featureRequestViaLabel,
  featureRequestWaitingLine,
  hiddenFeatureRequestIntro,
} from './utils/featureRequestView'
export {
  FEATURE_REQUEST_ACCEPTANCE_LINES,
  FEATURE_REQUEST_COMPOSER_HINT,
  FEATURE_REQUEST_DECIDE_HEADING,
  FEATURE_REQUEST_OPEN_FULL_LABEL,
  FEATURE_REQUEST_SECTION_TITLES,
  FEATURE_REQUEST_SETTLE_WORDS,
  FEATURE_REQUEST_START_AGAIN_WORDS,
  FEATURE_REQUEST_STATUS_VIEW,
} from './utils/featureRequestViewConstants'
export type {
  FeatureRequestItemView,
  FeatureRequestLinkView,
  FeatureRequestPhase,
  FeatureRequestSettledView,
  FeatureRequestSettleMode,
  FeatureRequestStartAgainChoice,
  FeatureRequestSectionId,
  FeatureRequestSectionView,
  FeatureRequestStatusView,
} from './utils/featureRequestViewTypes'
export { crossProjectNotification, type CrossProjectNotification } from './utils/crossProjectNotify'
export {
  isProjectsGroupSignal,
  useProjectsGroupConstellation,
  type UseProjectsGroupConstellation,
} from './hooks/useProjectsGroupConstellation'
export { groupOwnRunListRequest, groupOwnRuns } from './utils/groupOwnRuns'
export {
  asToolsFileRef,
  chatRouteScope,
  groupProjectsKeepingTools,
  groupToolsRunListRequest,
  isSameOwner,
  isToolsProject,
  ownerRunListRequest,
  ownerToolsLabel,
  ownerToolsScope,
  ownerToolsTabPath,
  projectGitPath,
  projectRefView,
  processRunHome,
  processInputsPickToolsFiles,
  processRunOpenScope,
  processScriptInputChoices,
  processScriptSource,
  storedGroupProjectIndex,
  toolsFileLanguage,
  toolsFileRefOf,
  toolsOwnerOfProject,
  toolsOwnerOfScope,
  toolsOwnerPath,
  toolsRemoteSettingsPath,
  toolsStoryPath,
  toolsProjectOf,
  toolsRemoteInitial,
  toolsRemoteNext,
  toolsRemoteUrlOf,
  toolsRootOfRef,
  toolsTreeRoots,
  visibleGroups,
  visibleProjectIds,
  visibleProjects,
  withProcessScriptInput,
  withProcessScriptTools,
} from './utils/ownerTools'
export {
  OWNER_TOOLS_COPY,
  OWNER_TOOLS_RECENT_RUNS,
  OWNER_TOOLS_TAB,
  TOOLS_REMOTE_SECTION_ID,
  PROCESS_SCRIPT_INPUT_KINDS,
  TOOLS_FILE_LANGUAGES,
  TOOLS_FILE_PICK_COPY,
  TOOLS_REMOTE_COPY,
} from './utils/ownerToolsConstants'
export type {
  OwnerToolsSide,
  ProcessRunHome,
  ProcessScriptSource,
  ToolsFileRef,
  ToolsGroupLike,
  ToolsOwner,
  ToolsOwnerFiles,
  ToolsProjectLike,
  ToolsRemoteEvent,
  ToolsRemoteView,
  ToolsScope,
  ToolsTreeRoot,
} from './utils/ownerToolsTypes'
export { groupConstellationLinks, groupConstellationMap } from './utils/groupConstellationView'
export {
  GROUP_CONSTELLATION_COPY,
  GROUP_CONSTELLATION_DEFAULT_LAYOUT,
  GROUP_CONSTELLATION_FALLBACK_WIDTH,
  GROUP_CONSTELLATION_LAYOUT_LABELS,
  GROUP_CONSTELLATION_LAYOUTS,
  GROUP_CONSTELLATION_NODE,
} from './utils/groupConstellationViewConstants'
export type {
  GroupConstellationEdge,
  GroupConstellationLayout,
  GroupConstellationLink,
  GroupConstellationLinks,
  GroupConstellationMap,
  GroupConstellationNode,
  ProjectsGroupConstellation,
} from './utils/groupConstellationViewTypes'
export {
  useCrossProjectSettings,
  type CrossProjectResumeState,
  type CrossProjectSettingsState,
} from './hooks/useCrossProjectSettings'
export {
  isAcceptanceMode,
  readAcceptanceLayer,
  readResumeLayer,
  resolveAcceptance,
  resolveResumeMode,
} from './utils/crossProjectSettings'
export {
  CROSS_PROJECT_ACCEPTANCE_OPTIONS,
  CROSS_PROJECT_RESUME_COPY,
  CROSS_PROJECT_RESUME_OPTIONS,
  CROSS_PROJECT_USE_DEFAULT,
} from './utils/crossProjectSettingsConstants'
export {
  readProjectOverviewModelSetting,
  useProjectOverviewModelSetting,
  writeProjectOverviewModelSetting,
  type ProjectOverviewModelSettingState,
} from './hooks/useProjectOverviewModelSetting'
export { useChatMessagingSetting } from './hooks/useChatMessagingSetting'
export { useProjectOverviewModelChip } from './hooks/useProjectOverviewModelChip'
export {
  projectOverviewApiChoice,
  projectOverviewCliChoice,
  projectOverviewCliModelChoice,
  projectOverviewEffortChoice,
  projectOverviewModelView,
  projectOverviewSwitch,
} from './utils/projectOverviewModel'
export { PROJECT_OVERVIEW_MODEL_TEXT } from './utils/projectOverviewModelConstants'
export type {
  ProjectOverviewModelChipWiring,
  ProjectOverviewModelConfig,
  ProjectOverviewModelView,
} from './utils/projectOverviewModelTypes'
export { useChatToolCatalog } from './hooks/useChatToolCatalog'
export {
  applyChatToolApprovalMode,
  applyChatToolToggle,
  buildChatToolApprovalToggle,
  buildChatToolToggles,
  chatOffersFinishTurnOnErrors,
  filterChatToolToggles,
  groupChatToolToggles,
  resetChatToolToggles,
} from './utils/chatToolToggles'
export type {
  ChatToolApprovalToggle,
  ChatToolCatalogEntry,
  ChatToolRunner,
  ChatToolSettings,
  ChatToolToggle,
  ChatToolToggleGroup,
} from './utils/chatToolTogglesTypes'
export { applyChatTurnLimit, buildChatTurnLimit } from './utils/chatTurnLimit'
export {
  CHAT_TURN_LIMIT_HINT,
  CHAT_TURN_LIMIT_MAX,
  CHAT_TURN_LIMIT_MIN,
  CHAT_TURN_LIMIT_START,
} from './utils/chatTurnLimitConstants'
export type { ChatTurnLimit, ChatTurnLimitSettings } from './utils/chatTurnLimitTypes'
export {
  useResolvedTheme,
  type ResolvedTheme,
  type SystemThemeSource,
  type Theme,
  type UseResolvedThemeOptions,
} from './hooks/useResolvedTheme'
export { CodeBlockThemeProvider, useCodeBlockTheme } from './hooks/useCodeBlockTheme'
export { CODE_BLOCK_PALETTES, CODE_BLOCK_SURFACES } from './utils/codeBlockConstants'
export {
  useChatLastRead,
  type ChatLastReadStore,
  type UseChatLastReadApi,
  type UseChatLastReadOptions,
} from './hooks/useChatLastRead'
export {
  useAppLastOpened,
  type AppLastOpenedStore,
  type UseAppLastOpenedApi,
} from './hooks/useAppLastOpened'
export {
  useTooltipState,
  type UseTooltipState,
  type UseTooltipStateOptions,
} from './hooks/useTooltipState'
export { useStorageBackedState, type SyncKVStorage } from './hooks/useStorageBackedState'
export { useProjectSettings, type ProjectSettingsApi } from './hooks/useProjectSettings'
export { useDirtyGuard, type UseDirtyGuard } from './hooks/useDirtyGuard'
export { useStoryChangeError, type UseStoryChangeError } from './hooks/useStoryChangeError'
export {
  attemptStoryChange,
  featureWriteError,
  storyChangeErrorText,
} from './utils/storyWriteErrors'
export { useAppDirtyGuard, type UseAppDirtyGuard } from './hooks/useAppDirtyGuard'
export {
  LeaveGuardProvider,
  useLeaveBlocker,
  useLeaveGuardState,
  useLeaveGuardStore,
  useRequestLeave,
} from './contexts/LeaveGuardContext'
export { LeaveGuardStore } from './utils/leaveGuardStore'
export { LEAVE_CONFIRM_LABEL, LEAVE_CONFIRM_TITLE } from './utils/leaveGuardConstants'
export type { LeaveGuardListener, LeaveGuardState, PendingLeave } from './utils/leaveGuardTypes'
export {
  useToastQueue,
  type ToastAction,
  type ToastItem,
  type ToastMessage,
  type ToastVariant,
  type UseToastQueue,
} from './hooks/useToastQueue'

// Chat-thinking helpers
export {
  computeThinkingKeys,
  computeChatKeyToProjectId,
  aggregateThinkingByProject,
  type ThinkingChatLike,
  type ThinkingChatsByProjectId,
} from './utils/chatThinking'

// Chat-unread helpers
export {
  assistantTimestamp,
  computeUnreadKeys,
  computeUnreadCounts,
  unreadCountForChat,
  type ChatLike,
  type UnreadChatMessageLike,
  type ChatsByProjectId,
  type UnreadCounts,
} from './utils/chatUnread'

// Chat-row status — single computation shared by web's `ChatsNavigationSidebar`
// and mobile's `ChatRow`. Each host wraps it in a thin hook that supplies
// `chat` + `isSending` (from `useChats`) and `seen` (from `useChatsSeen`).
export {
  chatUnreadMessages,
  chatNotifyCountsOf,
  computeChatRowStatus,
  chatRowBadge,
  isChatUnread,
  markSeen,
  type ChatRowStatus,
  type ChatsSeenMap,
} from './utils/chatRowStatus'
export { useOpenChat } from './hooks/useOpenChat'
export { useFixCommitChecks } from './hooks/useFixCommitChecks'
export { commitChecksFixBrief } from './utils/commitChecksFix'
export { COMMIT_CHECKS_FIX_TOPIC_TITLE } from './utils/commitChecksFixConstants'
export {
  chatMessageCount,
  chatMessageTimes,
  chatNeedsYouTimesOf,
  chatLastActivityAt,
  chatLastNeedsYouAt,
  byLastActivity,
  isChatLoaded,
  type ChatListEntry,
  type ChatMessagesShape,
  type ChatNewsShape,
} from './utils/chatListEntry'
export { chatAsksNewsSince, chatNewsSince } from './utils/chatNews'
export type { ChatNewsCheck, ChatNewsEntry, ChatNewsMarks } from './utils/chatNewsTypes'
export {
  chatKindNotifyLevel,
  chatNotifyKind,
  chatNotifyLevel,
  chatNotifyLevelOptions,
  chatNotifyNews,
  withChatNotifyLevel,
} from './utils/chatNotify'
export * from './utils/chatNotifyConstants'
export type {
  AgentMessagesDisplay,
  ChatNotifyCounts,
  ChatNotifyKind,
  ChatNotifyLevel,
  ChatNotifyLevelOption,
  ChatNotifyLevels,
  ChatNotifyNews,
} from './utils/chatNotifyTypes'
export { useChatNotifyLevel, type UseChatNotifyLevel } from './hooks/useChatNotifyLevel'
export { useChatNewsNotifier, type ChatNewsNotification } from './hooks/useChatNewsNotifier'
export {
  chatBadgeInputOf,
  chatChannelOf,
  processRunChatNewsByRun,
  processRunChatNewsOf,
} from './utils/chatChannel'
export type {
  ChatChannel,
  ProcessRunChatNews,
  ProcessRunChatNewsChat,
  ProcessRunChatNewsRead,
} from './utils/chatChannelTypes'
export {
  processRunStopKey,
  processRunStopNotification,
  processRunStopsSince,
} from './utils/processRunStopNews'
export type {
  ProcessRunStopCheck,
  ProcessRunStopMarks,
  ProcessRunStopNews,
  ProcessRunStopNotification,
  ProcessRunStopRead,
} from './utils/processRunStopNewsTypes'
export { useProcessRunChatNews } from './hooks/useProcessRunChatNews'
export { useProcessRunChat, type UseProcessRunChat } from './hooks/useProcessRunChat'
export { resolveProcessRunChatRoot } from './utils/processRunChatRoot'
export type { ProcessRunTreeLink, ProcessRunTreeReader } from './utils/processRunChatRootTypes'
export { useProcessStopClock } from './hooks/useProcessStopClock'
export { processRunManagerLine } from './utils/processRunStop'
export {
  PROCESS_NESTED_RUN_OPEN,
  PROCESS_RUN_MANAGER_LINE,
  PROCESS_STOP_CLOCK_MS,
} from './utils/processRunStopConstants'
export {
  agentExchangeLayout,
  agentExchangeLine,
  agentExchangeRowEnd,
  agentExchangeStartOf,
} from './utils/agentExchanges'
export * from './utils/agentExchangesConstants'
export type {
  AgentExchange,
  AgentExchangeLayout,
  AgentExchangeLineView,
} from './utils/agentExchangesTypes'
export {
  foldedRowWindowStart,
  isFoldableToolStep,
  toolStepFoldKey,
  toolStepLayout,
  toolStepRowEnd,
  toolStepStartOf,
} from './utils/toolStepGroups'
export { TOOL_STEP_FOLD_MIN, TOOL_STEPS_LABEL } from './utils/toolStepGroupsConstants'
export type { ToolStepGroup, ToolStepLayout } from './utils/toolStepGroupsTypes'
export { managerBriefView, managerEscalationView, managerOutcomeView } from './utils/managerCards'
export * from './utils/managerCardsConstants'
export type {
  ManagerBriefView,
  ManagerCardStanding,
  ManagerEscalationView,
  ManagerInterventionStanding,
  ManagerOutcomeView,
  ManagerPreReadStanding,
} from './utils/managerCardsTypes'
export {
  managerEscalationStanding,
  managerInterventionStanding,
  managerPreReadStanding,
} from './utils/managerCardStanding'
export { useManagerCardStanding } from './hooks/useManagerCardStanding'
export {
  isOpenChangesCardOnlyMessage,
  openChangesNoticeView,
  openChangesWaitWords,
} from './utils/openChangesNotice'
export { OPEN_CHANGES_NOTICE_COPY } from './utils/openChangesNoticeConstants'
export { DISCARD_NOTES_COPY } from './utils/discardNotesConstants'
export { withDiscardNotes } from './utils/discardNotes'
export type { DiffLineNote, FileDiscardNotes, LooseDiscardNote } from './utils/discardNotesTypes'
export type {
  OpenChangesNoticeBusy,
  OpenChangesNoticeInput,
  OpenChangesNoticeView,
} from './utils/openChangesNoticeTypes'
export { reviewOnBaseOfferView } from './utils/reviewOnBase'
export { REVIEW_ON_BASE_COPY, REVIEW_ON_BASE_ERROR } from './utils/reviewOnBaseConstants'
export type { ReviewOnBaseInput, ReviewOnBaseOfferView } from './utils/reviewOnBaseTypes'
export {
  useReviewOnBase,
  type ReviewOnBaseTarget,
  type UseReviewOnBase,
} from './hooks/useReviewOnBase'
export { chatChangesHeader } from './utils/chatChangesHeader'
export { CHAT_CHANGES_HEADER_COPY } from './utils/chatChangesHeaderConstants'
export type { ChatChangesHeaderInput, ChatChangesHeaderView } from './utils/chatChangesHeaderTypes'
export {
  useChatOpenChanges,
  type ChatOpenChangesTarget,
  type UseChatOpenChanges,
} from './hooks/useChatOpenChanges'
export {
  chatChangesBarView,
  chatChangesMarkerView,
  chatChangesVerdictTag,
  chatReviewHeader,
  chatReviewLayout,
  chatReviewPanelWidth,
  chatReviewTarget,
} from './utils/chatChangesDock'
export {
  CHAT_CHANGES_DOCK_COPY,
  CHAT_REVIEW_CHAT_MIN_WIDTH,
  CHAT_REVIEW_PANEL_DEFAULT_WIDTH,
  CHAT_REVIEW_PANEL_MIN_WIDTH,
  CHAT_REVIEW_SIDE_MIN_WIDTH,
} from './utils/chatChangesDockConstants'
export type {
  ChatChangesBarInput,
  ChatChangesBarView,
  ChatChangesMarkerAction,
  ChatChangesMarkerInput,
  ChatChangesMarkerView,
  ChatChangesTag,
  ChatChangesVerdictInput,
  ChatReviewHeaderInput,
  ChatReviewActions,
  ChatReviewHeaderView,
  ChatReviewLayout,
} from './utils/chatChangesDockTypes'
export {
  useChatChangesMarker,
  useChatReviewHeader,
  type ChatChangesMarkerPlace,
} from './hooks/useChatChangesDock'
export { useRunSignoffVerdict } from './hooks/useRunSignoffVerdict'
export { useRunPassedProof } from './hooks/useRunPassedProof'
export {
  processParkClosure,
  processParkStanding,
  processRunWaitsAt,
} from './utils/processParkStanding'
export * from './utils/processParkStandingConstants'
export type {
  ParkClosure,
  ParkStanding,
  ParkStandingRun,
  ParkToken,
} from './utils/processParkStandingTypes'
export { useProcessParkStanding } from './hooks/useProcessParkStanding'
export {
  projectCheckEnvError,
  projectCheckEnvFromRows,
  projectCheckEnvOf,
  projectCheckEnvRowErrors,
  projectCheckEnvRows,
} from './utils/projectCheckEnv'
export * from './utils/projectCheckEnvConstants'
export type * from './utils/projectCheckEnvTypes'
export {
  projectCheckCommandsError,
  projectCheckCommandsErrors,
  projectCheckCommandsFrom,
  projectCheckCommandsOf,
} from './utils/projectCheckCommands'
export * from './utils/projectCheckCommandsConstants'
export type * from './utils/projectCheckCommandsTypes'
export {
  blankProjectGenerator,
  projectGeneratorErrors,
  projectGeneratorLines,
  projectGeneratorsError,
  projectGeneratorsOf,
  projectGeneratorsUseEnvFilesOf,
  withProjectGenerators,
  withProjectGeneratorsUseEnvFiles,
} from './utils/projectGenerators'
export * from './utils/projectGeneratorsConstants'
export {
  projectGeneratorSourceProjects,
  withoutProjectGeneratorAt,
  withProjectGeneratorAt,
  withProjectGeneratorInputFrom,
} from './utils/projectGeneratorsEdit'
export type * from './utils/projectGeneratorsTypes'
export { projectMetadataCarried } from './utils/projectFormMetadata'
export * from './utils/projectFormMetadataConstants'
export {
  readServeBuildLimitInherited,
  readServeBuildTimeoutMs,
  serveBuildLimitField,
  serveBuildLimitMinutesText,
  serveBuildTimeoutMsToSave,
} from './utils/serveBuildLimit'
export type { ServeBuildLimitField, ServeBuildLimitInherited } from './utils/serveBuildLimit'
export * from './utils/serveBuildLimitConstants'
export {
  useProjectServeSettings,
  type UseProjectServeSettings,
} from './hooks/useProjectServeSettings'
export {
  evaluationDefaultsFieldView,
  evaluationDefaultsModelLabel,
  evaluationDefaultsSummary,
  evaluationDefaultsWithChoice,
  evaluationDefaultsWithConcurrency,
  evaluationDefaultsWithFocus,
  evaluationDefaultsWithModel,
  evaluationModelKind,
  readEvaluationDefaults,
  withEvaluationDefaults,
} from './utils/evaluationDefaults'
export * from './utils/evaluationDefaultsConstants'
export type {
  EvaluationChoiceKey,
  EvaluationChoiceOption,
  EvaluationChoiceView,
  EvaluationDefaultsFieldView,
  EvaluationFocusKey,
  EvaluationFocusOption,
  EvaluationFocusView,
  EvaluationModelKind,
} from './utils/evaluationDefaultsTypes'
export * from './utils/knowledgeEvaluationConstants'
export type {
  KnowledgeEvaluationBuildMode,
  KnowledgeEvaluationCli,
  KnowledgeEvaluationDefaults,
  KnowledgeEvaluationPromptMode,
  KnowledgeEvaluationSettings,
  KnowledgeEvaluationStage,
} from './utils/knowledgeEvaluationTypes'
export {
  readKnowledgeEvaluationSettings,
  useKnowledgeEvaluationSettings,
} from './hooks/useKnowledgeEvaluationSettings'
export type { UseKnowledgeEvaluationSettings } from './hooks/useKnowledgeEvaluationSettings'
export * from './utils/knowledgeOverviewConstants'
export { knowledgeTextParts, knowledgeView } from './utils/knowledgeOverviewView'
export type {
  KnowledgeClaimRow,
  KnowledgeEmptyReason,
  KnowledgeLook,
  KnowledgeMapStatus,
  KnowledgeModelMark,
  KnowledgeNote,
  KnowledgePlannedRow,
  KnowledgeSectionId,
  KnowledgeSectionView,
  KnowledgeSource,
  KnowledgeTextPart,
  KnowledgeView,
  KnowledgeViewFormat,
  KnowledgeViewInput,
  KnowledgeWorkRow,
  KnowledgeWorkStory,
  ProjectKnowledgeOverview,
  ProjectOverviewData,
} from './utils/knowledgeOverviewTypes'
export { readProjectKnowledgeOverview, useProjectKnowledge } from './hooks/useProjectKnowledge'
export type { UseProjectKnowledge } from './hooks/useProjectKnowledge'
export { evaluationLaunchAskView } from './utils/evaluationLaunchAskView'
export * from './utils/evaluationLaunchAskViewConstants'
export type {
  EvaluationLaunchAskBodyView,
  EvaluationLaunchBuildLine,
  EvaluationLaunchCapabilityRow,
  EvaluationLaunchPreviewView,
  EvaluationLaunchSettingRow,
} from './utils/evaluationLaunchAskViewTypes'

// Badge aggregation
export {
  EMPTY_BADGE_STATE,
  aggregateGroupBadgeState,
  formatBadgeCount,
  hasAnyBadge,
  processTallyByProject,
} from './utils/badgeAggregation'
export type { BadgeState, ProcessTally } from './utils/badgeAggregationTypes'

// Nav-row indicator — the one precedence web `NavRow` and native `NavDrawer` render.
export {
  groupTabIndicator,
  inkBadgeTitle,
  navRowIndicator,
  navRowTitle,
  scopeRowIndicator,
  shellTabIndicator,
} from './utils/navIndicator'
export type { NavRowIndicator, NavRowSignals } from './utils/navIndicatorTypes'
export {
  chatAgentLogin,
  cliLoginOf,
  expiredSignInNames,
  expiredSignInsByScope,
  processRunAgentLogin,
  scopeSignInNames,
  settingsNavIndicator,
  signInCardsByChat,
  signInExpiredTitle,
  signInName,
  signInsExpiredTitle,
  storedSignInsExpired,
} from './utils/signInExpiry'
export type {
  ActiveCliLogin,
  AgentLogin,
  CliLogin,
  ExpiredSignIns,
  ScopeSignIns,
  SignInChat,
  SignInChatRunner,
  SignInLogins,
  SignInRun,
} from './utils/signInExpiryTypes'
export {
  useExpiredSignIns,
  useStoredSignInsExpired,
  type ExpiredSignInChat,
} from './hooks/useExpiredSignIns'
export { useSignInCardsByChat } from './hooks/useSignInCardsByChat'

// Ink badge — the one layout the web and native badges draw.
export {
  inkBadgeLayout,
  inkBadgeLook,
  inkBadgeParts,
  inkBadgeShares,
  inkChannelColors,
} from './utils/inkBadge'
export {
  BADGE_CHANGE_COLOURS_LABEL,
  BADGE_CHANNEL_COLOURS_LABEL,
  BADGE_CHANNEL_SWATCHES,
  BADGE_DEFAULT_LABEL,
  BADGE_MODE_LEGEND,
  BADGE_MODE_OPTIONS,
  BADGE_MOTION_LEGEND,
  BADGE_MOTION_OPTIONS,
  BADGE_PREVIEW_LABEL,
  BADGE_PREVIEW_ROWS,
  BADGE_RESET_LABEL,
  BADGE_SAMPLE_IDLE,
  BADGE_SAMPLE_RUNNING,
  BADGE_SETTINGS_INTRO,
  BADGE_SETTINGS_TITLE,
  BADGE_STYLE_LEGEND,
  BADGE_STYLE_OPTIONS,
  INK_BADGE_COLORS,
  INK_BADGE_METRICS,
  INK_FADE_SECONDS,
  INK_FRESH_DOT_COLOR,
  INK_MIXED_TEXT_COLOR,
  INK_MIXED_TEXT_SHADOW,
} from './utils/inkBadgeConstants'
export type {
  InkBadgeState,
  InkBadgeLayout,
  InkBadgeLook,
  InkBlob,
  InkChannel,
  InkColor,
  InkCore,
  InkDrop,
  InkFill,
  InkMotion,
  InkPart,
  InkShare,
  InkStop,
} from './utils/inkBadgeTypes'

// Tests format helpers — shared between web + native test viewers.
export {
  COVERAGE_IMPROVE_THRESHOLD,
  TEST_CONFIG_PATTERN,
  coverageBucket,
  formatUncoveredLines,
  getDirname,
  getFilename,
  isTestConfigPath,
  msToShort,
  normalizeRel,
  type CoverageBucket,
} from './utils/testsFormat'

// Git commit-graph topology — shared by web + native renderers.
export {
  LANE_COLORS,
  computeCommitGraph,
  type GitLogCommitLike,
  type GitLogRefLike,
  type GraphNode,
} from './utils/gitCommitGraph'
export { gitBranchTipSha } from './utils/gitBranchTip'

// Git conflict-marker parse / serialise / resolve — shared by web + native
// merge-conflict resolvers (lifted from mobile's standalone module).
export {
  hasConflictMarkers,
  parseConflictSegments,
  resolveConflict,
  serializeSegments,
  type BothOrder,
  type Segment,
  type SegmentConflict,
  type SegmentText,
} from './utils/conflictMarkers'

// Time / duration helpers
export {
  formatDate,
  formatDateShort,
  formatDateTime,
  formatDurationMs,
  formatFriendlyTimestamp,
  formatHmsCompact,
  formatTime,
  timeAgo,
} from './utils/time'

// Misc UI formatters
export { formatJson } from './utils/json'
export { maskSecret } from './utils/mask'

// Per-project tri-state override resolver (notification categories, badges)
export { resolveTriState } from './utils/triState'

// Where one event's notification goes (OS, in-app, dropped) under the Notifications settings
export { routeNotification } from './utils/notificationRoute'
export type {
  NotificationPermissionState,
  NotificationRoute,
  NotificationRouteInput,
} from './utils/notificationRouteTypes'

// Backend connection settings: Test connection and Reset all, the same on every client
export {
  backendTestCandidate,
  backendTestLine,
  normalizeBackendUrl,
} from './utils/backendConnection'
export {
  BACKEND_RESET_BODY,
  BACKEND_RESET_LABEL,
  BACKEND_RESET_TITLE,
  BACKEND_TEST_FAILED,
  BACKEND_TEST_LABEL,
  BACKEND_TESTING_LABEL,
} from './utils/backendConnectionConstants'
export type { BackendTestLine, BackendTestState } from './utils/backendConnectionTypes'
export {
  useBackendConnectionTest,
  type UseBackendConnectionTest,
} from './hooks/useBackendConnectionTest'

// `data:` URIs taken apart, for clients that write the bytes to a file
export { parseDataUri } from './utils/dataUri'
export type { ParsedDataUri } from './utils/dataUriTypes'

// Keyboard-shortcut combo parsing + matching + pretty-printing.
// `Mod` resolves to ⌘ or Ctrl based on the consumer's `ShortcutsModifier`.
export {
  comboMatches,
  comboOfKeyEvent,
  prettyCombo,
  shortcutMayFire,
  type ComboKeyEvent,
  type ShortcutTarget,
} from './utils/comboMatcher'
export {
  SHORTCUT_CAPTURE_ATTRIBUTE,
  SHORTCUT_KEYS,
  SHORTCUT_LABELS,
} from './utils/shortcutsConstants'

// Tool-call preview helpers — shared between web + native tool-preview
// renderers so a single source of truth governs extraction logic and the
// "what does this tool operate on" headline.
export {
  asArray,
  asRecord,
  buildUnifiedDiffIfPresent,
  extract,
  canonicalToolPreviewName,
  getToolHeaderPath,
  isCompletelyNewFile,
  isFilePathTool,
  looksLikeDiffPatchText,
  reorderedFeatureId,
  searchResultLines,
  storyAfterPatch,
  toLines,
  tryString,
} from './utils/toolPreview'

// Diff annotation — shared between web `StructuredUnifiedDiff` and native
// `UnifiedDiff` so both renderers stay 1:1 on `ignoreWhitespace` / `intra`.
export {
  annotateHunks,
  diffIntra,
  generateSelectedPatch,
  hunkLineRange,
  parseUnifiedDiffAnnotated,
  selectionKeysForLineRange,
  type DiffLineMarkupSegment,
  type IntraMode,
  type ParsedDiffHunk,
  type ParsedDiffLine,
} from './utils/diffAnnotate'

// Working-tree "Local Changes" pane selection bookkeeping — shared by web +
// desktop so fully staging/unstaging a file advances to the next file 1:1.
export {
  localChangesKey,
  localChangesRangeKeys,
  nextLocalChangesSelection,
  type ChangesArea,
  type ChangesAreaKey,
} from './utils/localChangesSelection'
export {
  useLocalChangesSelection,
  type LocalChangesPrimary,
  type UseLocalChangesSelection,
} from './hooks/useLocalChangesSelection'

// Timeline / Gantt math — buckets, column math, story+feature event reducer.
export {
  buildColumns,
  buildYearGroups,
  bucketKey,
  bucketLabel,
  bucketStart,
  bucketStep,
  bucketYearLabel,
  columnIndex,
  computeWindow,
  groupEventsByStory,
  groupLabelsByBucket,
  storyEvents,
  storyEventsAcrossProjects,
  type Bucket,
  type StoryFeatureEvent,
  type TimelineColumn,
  type TimelineEvent,
  type TimelineStoryRow,
  type TimelineYearGroup,
} from './utils/timeline'

// Agent-run derivations
export {
  computeAgentRunUsage,
  computeCostUSD,
  computeRunDurations,
  type AgentRunLike,
  type AgentRunMessageLike,
  type AgentRunUsage,
  type LLMPriceLike,
} from './utils/agentRun'

// A cost, the one way every surface shows it: the chip says the charge in
// dollars; one details view (web popover, native sheet) says the rest.
export {
  addCost,
  cliRunCost,
  cliRunMessageUsage,
  cliRunSpendRecord,
  costChipLabel,
  costDetailsView,
  formatCostUSD,
  messageUsageCost,
  messageUsageSourceLabel,
  pickCost,
  probeCostLabel,
} from './utils/costDetails'
export type {
  CliRunCostSource,
  CliRunSpendRecord,
  CostDetailsLine,
  CostDetailsRow,
  CostDetailsView,
  CostSource,
  CostSpend,
  MessageUsageCost,
} from './utils/costDetailsTypes'

// Where a time chip's time went — agent thinking, tools & commands, setup, and
// waiting beside it — worded once for the web popover and the native sheet.
export { processTimeDetailsView } from './utils/processTimeDetails'
export {
  PROCESS_TIME_MANAGER_LABEL,
  PROCESS_TIME_PART_HINTS,
  PROCESS_TIME_PART_LABELS,
  PROCESS_TIME_QUEUED_LABEL,
  PROCESS_TIME_TOOLS_SHOWN,
  PROCESS_TIME_WAITING_LABEL,
} from './utils/processTimeDetailsConstants'
export type {
  ProcessTimeDetailsLine,
  ProcessTimeDetailsRow,
  ProcessTimeDetailsTool,
  ProcessTimeDetailsView,
  ProcessTimePart,
} from './utils/processTimeDetailsTypes'

// The model price list, worded once for every client's pricing panel: each
// price's source, and every rate it is billed at, cache writes included.
export { formatRatePerMTokens, priceListEntryView } from './utils/priceList'
export { PRICE_RATE_LABELS } from './utils/priceListConstants'
export type { PriceListEntryView, PriceRate, PriceRateKey } from './utils/priceListTypes'

// CLI-run review evidence bundle — verification chip / check rows / verdict /
// land-failure / merge-outcome derivations shared by the web + native
// `CliRunArtifactPanel`.
export {
  alreadyOnBaseView,
  asRunVerification,
  checkTone,
  isReviewReasonValid,
  landFailureSummary,
  mergeNotice,
  reviewActionMode,
  reviewChangeCounts,
  runReviewFacts,
  verdictSummary,
  mergeAfterApprovalOf,
  verificationCheckRows,
  ranReviewChecks,
  reviewCheckGroups,
  reviewCheckMeta,
  testLayerLines,
  formatChangeRequestMessage,
} from './utils/runReview'
export {
  COMPOSER_LAUNCH_TOOL_NAMES,
  START_FEATURE_WORK_TOOL_NAME,
  USER_INPUT_ACTION_KINDS,
  USER_INPUT_TOOL_NAMES,
} from './utils/pendingToolGrantsConstants'
export {
  LAUNCH_NOTE_MAX_CHARS,
  formatGrantDetail,
  grantDetailView,
  launchRefusalMessage,
  isStartFeatureWorkGrant,
  isToolAskDecidedOnRow,
  pendingApprovalGrants,
  startFeatureWorkGrantSummary,
} from './utils/approvalGrant'
export type { GrantDetailView } from './utils/approvalGrantTypes'
export type { StartFeatureWorkGrantSummary, StartFeatureWorkRunner } from './utils/approvalGrant'
export {
  MERGE_SHAPE_CHOICES,
  approveActionDescriptors,
  approveActionRequest,
  earnedApproveActions,
  mergeWhenGreenNotice,
} from './utils/approveActions'
export type {
  ApproveActionBody,
  ApproveMergeShape,
  EarnedApproveActions,
} from './utils/approveActions'
export {
  checkActionOffer,
  checkCallout,
  checkChipFace,
  checkRanInSentence,
  checkMethodFor,
  checkMethodRows,
  checkRowLayout,
  isAbsentCheck,
  ranCheckMethods,
  reviewTabOrder,
  evidenceMethodFor,
  reviewTabs,
  signoffVerdict,
  tabForMethod,
} from './utils/checkMethods'
export type { CheckRowLayout } from './utils/checkMethods'
export { checkRunButton, checkRunWorkingLabel, runningCheckMethod } from './utils/checkRunButton'
export { verifyReviewBody } from './utils/verifyReviewRequest'
export type { VerifyReviewBody } from './utils/verifyReviewRequest'
export {
  developerChecksNote,
  latestProcessChecks,
  processCheckRows,
  processChecksFormattedLine,
  processCheckWaitingView,
  withProcessChecks,
} from './utils/processChecksView'
export {
  processQueueWaitHolder,
  processQueueWaitLine,
  processQueueWaitPlace,
  processQueueWaitView,
} from './utils/processQueueWait'
export * from './utils/processQueueWaitConstants'
export type { ProcessQueueWaitView } from './utils/processQueueWaitTypes'
export {
  DEVELOPER_CHECK_ROLES,
  DEVELOPER_RAN_NO_CHECKS,
  DEVELOPER_VERIFIED_LABEL,
  CHECK_RAN_IN_LABELS,
  PROCESS_CHECK_ADVISORY_LABEL,
  PROCESS_CHECK_MARKS,
  PROCESS_CHECK_SCOPE_DETAILS,
  PROCESS_CHECK_SCOPE_FULL_BECAUSE,
  PROCESS_CHECK_SCOPE_LABELS,
  PROCESS_CHECKS_FORMATTED_LINE,
} from './utils/processChecksViewConstants'
export type {
  DeveloperChecksNote,
  ProcessCheckRow,
  ProcessCheckScopeChip,
  ProcessCheckWaitingView,
  ProcessChecksResult,
} from './utils/processChecksViewTypes'
export { agentRoleLabel } from './utils/agentRole'
export { AGENT_ROLE_LABELS } from './utils/agentRoleConstants'
export { isReviewInProgress } from './utils/reviewProgress'
export type { ReviewInProgressInput } from './utils/reviewProgress'
export { handoffRequest } from './utils/handoffRequests'
export type { HandoffFact, HandoffPurpose, HandoffRequest } from './utils/handoffRequests'
export type {
  CheckActionHost,
  CheckActionOffer,
  CheckCallout,
  CheckChipFace,
  CheckMethodAction,
  CheckMethodFill,
  CheckMethodId,
  CheckMethodRow,
  CheckMethodState,
  CheckRunButton,
  CheckUnfinishedTests,
  ReviewTab,
  ReviewTabId,
  ReviewTabsInput,
  SignoffVerdict,
  SignoffVerdictInput,
  SignoffVerdictKey,
} from './utils/checkMethodTypes'
export {
  CHECK_AVAILABLE_LABEL,
  CHECK_AVAILABLE_SENTENCE,
  CHECK_UNSERVABLE_LEAD,
  CHECK_CHIP_MARKS,
  CHECK_METHOD_LABELS,
  CHECK_METHOD_ORDER,
  CHECK_RUN_LABEL,
  CHECK_RUN_WORKING,
  PROJECT_CHECK_METHOD,
  AGENT_UNREACHABLE,
  CHECK_STATE_LABELS,
  MORE_APPROVE_OPTIONS_LABEL,
  REJECT_EXPLAINER,
  REQUEST_CHANGES_EXPLAINER,
  APPROVE_MENU_HEADS,
  STORY_UNFINISHED_TITLE,
  CHECK_STATE_TONES,
  COLLAPSE_ABSENT_PAST,
  REVIEW_TAB_LABELS,
  REVIEW_TAB_ORDER,
} from './utils/checkMethodConstants'
export {
  IMAGE_ZOOM_MAX,
  IMAGE_ZOOM_MIN,
  IMAGE_ZOOM_STEP,
  clampZoom,
  zoomByWheel,
  zoomIn,
  zoomLabel,
  zoomOut,
} from './utils/imageZoom'
export {
  canPairViewerZoomIn,
  canPairViewerZoomOut,
  effectivePercent,
  fitScale,
  framePane,
  isPannable,
  pairFitScale,
  pairViewerZoomByWheel,
  pairViewerZoomFloor,
  pairViewerZoomIn,
  pairViewerZoomLabel,
  pairViewerZoomOut,
  resolveViewerScale,
  scaledSize,
} from './utils/pairViewerFit'
export { PAIR_VIEWER_MAX_FIT_UPSCALE, PAIR_VIEWER_MIN_SCALE } from './utils/pairViewerFitConstants'
export type {
  PairViewerFitInput,
  PairViewerPairFitInput,
  PairViewerPaneLayout,
  PairViewerSize,
} from './utils/pairViewerFitTypes'
export { censusFeatures, incompleteStoryReason, storyOpenFeatures } from 'thefactory-tools/utils'
export { storyFeatureCounts } from './utils/storyFeatureCounts'
export type { StoryFeatureCounts } from './utils/storyFeatureCountsTypes'
export { featureKindChipLabel, featureKindOf, featureKindPatch } from './utils/featureKind'
export {
  FEATURE_KIND_DESIGN_CHIP,
  FEATURE_KIND_HINTS,
  FEATURE_KIND_OPTIONS,
} from './utils/featureKindConstants'
export type { FeatureKind, FeatureKindOption } from './utils/featureKindTypes'
export { openFeatureQuestions } from './utils/featureQuestions'
export { openQuestionsCardView } from './utils/openQuestionsCard'
export type { OpenQuestionsCardView } from './utils/openQuestionsCardTypes'
export { OPEN_QUESTIONS_COPY } from './utils/openQuestionsCardConstants'
export { chatStopCardView, chatStopDetailsLabel, chatStopRestart } from './utils/chatStopNotice'
export type {
  ChatStopCardView,
  ChatStopCause,
  ChatStopNotice,
  ChatStopRestart,
  ChatStopRestartInput,
} from './utils/chatStopNoticeTypes'
export {
  CHAT_STOP_CAUSE_PILL,
  CHAT_STOP_COPY,
  CHAT_STOP_REPEAT_FROM,
  CHAT_STOP_TURNS_TONE,
  CHAT_STOP_UNKNOWN_TONE,
} from './utils/chatStopNoticeConstants'
export {
  useFeatureQuestionAnswers,
  type UseFeatureQuestionAnswers,
} from './hooks/useFeatureQuestionAnswers'
export { chatClosure } from './utils/chatClosure'
export { chatCloseAction } from './utils/chatCloseAction'
export {
  evidenceViewerImages,
  groupEvidence,
  isViewableImage,
  summarizeEvidence,
  toEvidenceTile,
  capturedOnLabel,
  comparisonPairFacts,
  screenPairMeta,
  screenPairOpenLabel,
  screenPairs,
  screenPairFileStem,
  fileNameSlug,
  evidenceFiledWithin,
  latestReport,
  reviewerVerdict,
  codeReviewVerdict,
  isCodeReview,
  isVerifierFiling,
  newestOnly,
  orderReports,
  reportAuthor,
  reportProvenance,
  runReports,
} from './utils/reviewEvidenceView'
export {
  REPORT_PROVENANCE,
  REVIEWER_VERDICT_LABEL,
  SCREEN_PAIR_MOTION_LABEL,
  STEP_REPORT_AUTHORS,
} from './utils/reviewEvidenceViewConstants'
export type { DecisionExplainer } from './utils/checkMethodConstants'
export type {
  EvidenceGroup,
  EvidenceTile,
  EvidenceViewerImage,
  ReportAuthor,
  ReviewerVerdictReading,
  ScreenPair,
  ScreenPairClass,
  EvidenceWindow,
} from './utils/reviewEvidenceViewTypes'
export {
  entryReportedModel,
  modelDisplayName,
  processRunHeaderModel,
  processRunModelChip,
  processStepModelChip,
  runModelKey,
  runModelLabel,
  runModelOf,
  uniqueRunModels,
  type RunModel,
} from './utils/runModel'
export {
  activeLlmConfig,
  chatChipApiSide,
  chatChipCliSelection,
  modelChipLabel,
  modelChipProviderLabel,
} from './utils/modelChip'
export type {
  ModelChipConfigLike,
  ModelChipLabel,
  ModelChipLabelInput,
  ModelChipOff,
  ChatChipCliInput,
  ChatChipCliOverrides,
  ChatChipCliSelection,
  ChatChipApiInput,
  ChatChipApiSide,
  ModelChipApiConfig,
} from './utils/modelChipTypes'
export {
  asEffortLevel,
  cliModelEffortRows,
  effortDefaultLabel,
  effortLevelLabel,
  modelEffortChoice,
  modelEffortLevels,
} from './utils/modelEffort'
export {
  CLI_MODEL_DEFAULT_EFFORT_HINT,
  CLI_MODEL_DEFAULT_EFFORT_LABEL,
  EFFORT_DEFAULT_LABEL,
  EFFORT_LEVEL_LABELS,
  EFFORT_LEVELS,
  EFFORT_NONE_LABEL,
  EFFORT_NONE_VALUE,
  EFFORT_SWITCH_LABEL,
  LLM_CONFIG_DEFAULT_EFFORT_HINT,
  LLM_CONFIG_DEFAULT_EFFORT_LABEL,
} from './utils/modelEffortConstants'
export type {
  ApiEffortTarget,
  CliEffortTarget,
  CliModelEffortRow,
  ModelEffortChoice,
  ModelEffortSwitch,
  ModelEffortTarget,
} from './utils/modelEffortTypes'
export { useModelEffort } from './hooks/useModelEffort'
export {
  aggregateTestCounts,
  checkTestCounts,
  finishedTestFileCount,
  parseTestCounts,
  testCountLabel,
  testTotalsHeadline,
  type TestCountSource,
  type TestCounts,
  type TestTotalsHeadline,
  type TestTotalsLayer,
  type TestTotalsOutcome,
} from './utils/testCounts'
export { TEST_COUNT_NONE_RAN, TEST_TOTALS_TITLES } from './utils/testCountsConstants'
export { parseTestFailures, type TestFailure } from './utils/testFailures'
export { checkTestResults } from './utils/testResults'
export {
  FINISHED_FILES_WORD,
  TEST_SUITE_MODULE_SEPARATOR,
  UNFINISHED_FILE_WORD,
} from './utils/testResultsConstants'
export type {
  CheckTestResults,
  UnfinishedTestFileView,
  UnfinishedTestsView,
} from './utils/testResultsTypes'
export {
  terminalOutputView,
  terminalPlainText,
  terminalScrolledToEnd,
} from './utils/terminalOutput'
export {
  TERMINAL_BACKGROUND,
  TERMINAL_BORDER,
  TERMINAL_DIM_OPACITY,
  TERMINAL_FOLLOW_LABEL,
  TERMINAL_FOLLOW_SLACK,
  TERMINAL_FOREGROUND,
  TERMINAL_MAX_HEIGHT,
  TERMINAL_OUTPUT_LABEL,
  TERMINAL_PALETTE,
  TERMINAL_RAW_OUTPUT_LABEL,
} from './utils/terminalOutputConstants'
export type {
  TerminalColor,
  TerminalOutputView,
  TerminalScrollPosition,
  TerminalSpan,
} from './utils/terminalOutputTypes'
export { branchCommitsRefs, commitsSinceBase, type BranchCommit } from './utils/branchCommits'
export type { BranchCommitsReview } from './utils/branchCommitsTypes'
export { useBranchCommits } from './hooks/useBranchCommits'
export {
  isInDeleteRange,
  lastMessageDeleteFromIndex,
  type DeletableMessage,
} from './utils/chatTurnDelete'
export { useEvidenceDiff } from './hooks/useEvidenceDiff'
export type { UseEvidenceDiff } from './hooks/useEvidenceDiff'
export { useReviewEvidenceImage } from './hooks/useReviewEvidenceImage'
export { useReviewEvidenceMediaUrl } from './hooks/useReviewEvidenceMediaUrl'
export type { UseReviewEvidenceMediaUrl } from './hooks/useReviewEvidenceMediaUrl'
export {
  useToolApprovalPreviews,
  type ToolApprovalPreviewFetcher,
} from './hooks/useToolApprovalPreviews'
export { toolApprovalPreviewError, toolCallsAwaitingPreview } from './utils/toolApprovalPreviews'
export type {
  ToolApprovalPreviewFailure,
  ToolApprovalPreviewRequest,
} from './utils/toolApprovalPreviewsTypes'
export type { UseReviewEvidenceImage } from './hooks/useReviewEvidenceImage'
export { useCommitDetails } from './hooks/useCommitDetails'
export { commitChangesLabel, commitDetailsState, commitGitViewPath } from './utils/commitDetails'
export { COMMIT_DETAILS_TEXT } from './utils/commitDetailsConstants'
export type { CommitChanges, CommitDetails, CommitDetailsState } from './utils/commitDetailsTypes'
export { useProcessRunEvidence, useReviewEvidence } from './hooks/useReviewEvidence'
export { useStepFiling } from './hooks/useStepFiling'
export type { UseProcessRunEvidence, UseReviewEvidence } from './hooks/useReviewEvidence'
export { useStorySignoff } from './hooks/useStorySignoff'
export { useProjectChecks } from './hooks/useProjectChecks'
export type { UseProjectChecks } from './hooks/useProjectChecks'
export { checkFlakyChip, projectFlakeRows } from './utils/projectFlakes'
export {
  PROJECT_FLAKES_HEADING,
  PROJECT_FLAKES_NONE,
  checkFlakyChipDetail,
  checkFlakyChipLabel,
  projectFlakeFixFiled,
  projectFlakeSeen,
} from './utils/projectFlakesConstants'
export type { CheckFlakyChip, ProjectFlakeRow } from './utils/projectFlakesTypes'
export type { UseStorySignoff } from './hooks/useStorySignoff'
export { useVerifyAttemptEvidence } from './hooks/useVerifyAttemptEvidence'
export type { UseVerifyAttemptEvidence } from './hooks/useVerifyAttemptEvidence'
// What a verify attempt proved — the gate's own judgement, shared by the story
// sign-off and the per-attempt mini sign-off on both clients.
export {
  acceptedVerifyAttempt,
  captureBuildCaption,
  codeReviewVerdictNote,
  evidenceLoadState,
  featureVerifySectionProps,
  featureVerifyView,
  mergeEvidenceTiles,
  missingEvidenceIds,
  overlayPairsFor,
  pixelChangeLabel,
  proofChangeMarker,
  proofScreensPane,
  proofThumbnailFrame,
  reviewerVerdictNote,
  shortSha,
  verifyAttemptEvidence,
  verifyAttemptFacts,
  verifyAttempts,
  verifyAttemptStanding,
  verifyAttemptStatus,
  verifyGateLine,
  verifyProofHeader,
  verifyProofView,
  verifySectionProps,
} from './utils/verifyProof'
export type {
  CaptureBuildCaption,
  DryBuildPart,
  DryProofRow,
  EvidenceLoadState,
  FeatureVerifySectionProps,
  FeatureVerifyView,
  ProofNotCountedFold,
  ProofPairView,
  ProofScreensPane,
  ProofScreenView,
  ProofThumbnail,
  ProofThumbnailFrame,
  ProofThumbnailSide,
  ProofUnpairedView,
  ProofVideoPairView,
  StatedProofMode,
  VerifyAttempt,
  VerifyAttemptEvidence,
  VerifyAttemptRun,
  VerifyAttemptStanding,
  VerifyAttemptView,
  VerifyProofDryLine,
  VerifyProofHeader,
  VerifyProofMode,
  VerifyProofSummary,
  VerifyProofTone,
  VerifyProofView,
  VerifyReviewerVerdict,
  VerifySectionProps,
  VerifyVerdictNote,
} from './utils/verifyProofTypes'
export type { ProcessProofPair, ProcessVerifyProof } from 'thefactory-tools/types'
export {
  aggregateStoryVerdict,
  buildStorySignoff,
  signoffEvidence,
  signoffFixSectionProps,
  signoffLoadStatus,
  signoffLoadingLabel,
  signoffSectionProps,
  signoffSections,
  signoffVerifyViews,
} from './utils/storySignoff'
export { CAPTURE_SAME_CODE_LABEL, VIDEO_PAIRS_COPY } from './utils/verifyProofConstants'
export {
  EMPTY_SIGNOFF_SECTION,
  FIX_FIXED_TITLE,
  SIGNOFF_LOAD_FAILED,
  SIGNOFF_LOADING,
} from './utils/storySignoffConstants'
export type {
  BuildStorySignoffInput,
  FeatureSignoff,
  FixSentBy,
  FixSignoff,
  SectionCodeReview,
  SectionSignoff,
  OverallSignoff,
  SignoffAgent,
  SignoffHeadline,
  SignoffLoadStatus,
  SignoffSection,
  SignoffSectionProps,
  SignoffSources,
  SignoffSourceState,
  SignoffTally,
  StoryDigest,
  StoryFeatureRef,
  StorySignoff,
  StorySignoffProcessRun,
  StorySignoffRun,
  StoryStepKey,
  StoryStepLine,
  StoryStepTone,
} from './utils/storySignoffTypes'
export {
  codeReviewFindingGroups,
  codeReviewFindingPlace,
  codeReviewFindingTitle,
  codeReviewFindingsSummary,
  codeReviewPreview,
  codeReviewSectionsOf,
  codeReviewVerdictBadge,
  codeReviewVerdictOf,
  codeReviewView,
  codeReviewWhere,
} from './utils/signoffCodeReview'
export { codeReviewLeftOpen } from './utils/signoffCodeReviewLeftOpen'
export {
  CODE_REVIEW_GROUP_BY_LABEL,
  CODE_REVIEW_GROUP_BY_OPTIONS,
  CODE_REVIEW_HOW_SHOWN_LABEL,
  CODE_REVIEW_LEFT_OPEN_TEXT,
  CODE_REVIEW_SECTION_TITLES,
  CODE_REVIEW_UNPROVEN_CHIPS,
  CODE_REVIEW_WORTH_A_LOOK_LABEL,
} from './utils/signoffCodeReviewConstants'
export type {
  CodeReviewCriterionRow,
  CodeReviewFindingGroup,
  CodeReviewFindingPlace,
  CodeReviewFindingRow,
  CodeReviewFindingsGroupBy,
  CodeReviewLeftOpen,
  CodeReviewLeftOpenRow,
  CodeReviewPreview,
  CodeReviewRecordedVerdict,
  CodeReviewTile,
  CodeReviewTone,
  CodeReviewUnproven,
  CodeReviewVerdictBadge,
  CodeReviewView,
  CodeReviewWhere,
} from './utils/signoffCodeReviewTypes'
export { signoffCostView, signoffTimeView, signoffWorkOf } from './utils/signoffWork'
export { SIGNOFF_TIME_PARTS, SIGNOFF_TIME_PART_LABELS } from './utils/signoffWorkConstants'
export type {
  SignoffCostRow,
  SignoffCostTokens,
  SignoffCostView,
  SignoffTimePart,
  SignoffTimeRow,
  SignoffTimeSegment,
  SignoffTimeView,
  SignoffWork,
  SignoffWorkRole,
  SignoffWorkScope,
  SignoffWorkStep,
} from './utils/signoffWorkTypes'
export {
  signoffAskedDelivered,
  signoffFeatureScope,
  signoffFollowUpFile,
  signoffFollowUpsView,
  signoffSpecCriteria,
} from './utils/signoffSpec'
export {
  SIGNOFF_FOLLOW_UP_TITLE,
  SIGNOFF_FOLLOW_UPS_LINE,
  SIGNOFF_FOLLOW_UPS_SETTLED,
  SIGNOFF_SPEC_CRITERIA_CAPTION,
  SIGNOFF_SPEC_MOVED,
  SIGNOFF_SPEC_CRITERIA_CHIP,
  SIGNOFF_SPEC_DESCRIPTION_LINES,
  SIGNOFF_SPEC_DESCRIPTION_TOGGLE,
} from './utils/signoffSpecConstants'
export type {
  SignoffFeatureScope,
  SignoffFollowUpRow,
  SignoffFollowUpsView,
  SignoffSpecCriteriaGroup,
} from './utils/signoffSpecTypes'
export { acceptanceOutsideByCriterion, acceptanceOutsideRows } from './utils/acceptanceOutsideView'
export { useAcceptanceOutsideRows } from './hooks/useAcceptanceOutsideRows'
export {
  ACCEPTANCE_OUTSIDE_BELONGS_TO,
  ACCEPTANCE_OUTSIDE_HINT,
} from './utils/acceptanceOutsideViewConstants'
export type {
  AcceptanceOutsideByCriterion,
  AcceptanceOutsideRow,
} from './utils/acceptanceOutsideViewTypes'
export { signoffDecisionItems } from './utils/signoffDecision'
export {
  SIGNOFF_DECISION_PAIR_LABEL,
  SIGNOFF_DECISION_STEP_LABEL,
} from './utils/signoffDecisionConstants'
export type {
  SignoffDecisionAction,
  SignoffDecisionFix,
  SignoffDecisionInput,
  SignoffDecisionItem,
  SignoffDecisionTone,
  SignoffStepTarget,
} from './utils/signoffDecisionTypes'
export {
  accessRecordProjectNames,
  accessRecordSection,
  accessRecordsUnder,
  formatAccessRecordAt,
} from './utils/accessRecordView'
export { ACCESS_RECORD_COPY } from './utils/accessRecordViewConstants'
export type {
  AccessRecordRowView,
  AccessRecordRun,
  AccessRecordSectionView,
} from './utils/accessRecordViewTypes'
export {
  reportBodyView,
  reportPreviewTiles,
  reportSectionsOf,
  reportTiles,
  signoffProofRows,
  signoffReportView,
} from './utils/signoffReport'
export type {
  NeedsYouSectionView,
  ReportPreviewTile,
  ReportProofRow,
  ReportSectionView,
  ReportTile,
  ReportTileDetail,
  SignoffProofInput,
  SignoffProofStepLine,
  SignoffReportInput,
  SignoffReportView,
} from './utils/signoffReportTypes'
export {
  acceptanceCriteriaLine,
  acceptanceDeliveredLine,
  judgeAcceptance,
  matchAcceptanceLines,
  sumAcceptanceJudgements,
} from './utils/acceptanceJudgement'
export type {
  AcceptanceDeliveredLine,
  AcceptanceJudgement,
  AcceptanceLineJudgement,
  JudgedCriterion,
} from './utils/acceptanceJudgementTypes'
export {
  acceptanceCriteriaLines,
  evidenceChipForTab,
  evidenceChipToggle,
  isEvidenceChipSelected,
  openEvidenceChip,
  signoffAttentionItems,
  signoffEvidenceChips,
  signoffProofRecordings,
  signoffRunThrough,
  signoffTryIt,
  signoffRecordingsProofLine,
  signoffRowsWithRecordings,
  signoffFeatureRow,
  signoffFeaturesDelivered,
  signoffFixSentByLine,
  signoffGroupHold,
  signoffMergeHold,
  signoffRunHold,
  signoffProofChips,
  signoffRequestOutcome,
  signoffStoryRowOrder,
} from './utils/signoffPage'
export {
  SIGNOFF_APPROVE_LABEL,
  SIGNOFF_CANCEL_LABEL,
  SIGNOFF_DECISION_LABEL,
  SIGNOFF_EVIDENCE_PICK_HINT,
  SIGNOFF_GROUP_CHIP_LABEL,
  SIGNOFF_GROUP_CHIP_TITLE,
  SIGNOFF_REJECT_CONFIRM,
  SIGNOFF_REJECT_CONFIRM_LABEL,
  SIGNOFF_SECTION_TITLES,
} from './utils/signoffPageConstants'
export type {
  SignoffAttentionInput,
  SignoffAttentionItem,
  SignoffEvidenceChip,
  SignoffEvidenceTarget,
  SignoffFeatureRowView,
  SignoffMergeHold,
  SignoffMergeHoldLeg,
  SignoffProofChip,
  SignoffRequestOutcome,
  SignoffStoryRow,
} from './utils/signoffPageTypes'
export {
  processStageChips,
  processStepRowView,
  stepFilingOf,
  stepFilingsOf,
} from './utils/processStepRow'
export { processRunAnswers } from './utils/processRunAnswers'
export type { ProcessRunAnswerRow, ProcessRunAnswersView } from './utils/processRunAnswersTypes'
export { processSignoffDiscussDraft, processSignoffRecord } from './utils/processSignoffRecord'
export {
  PROCESS_SIGNOFF_DECISION_VIEW,
  PROCESS_SIGNOFF_RECORD_TEXT,
} from './utils/processSignoffRecordConstants'
export type {
  ProcessSignoffDecisionView,
  ProcessSignoffRecordView,
} from './utils/processSignoffRecordTypes'
export type {
  ProcessStageChip,
  ProcessStepPreviewKind,
  ProcessStepRowView,
} from './utils/processStepRowTypes'
export { clipLine, firstSentence, plainMarkdownLine } from './utils/textLine'
export {
  markdownSectionKeys,
  markdownSections,
  markdownSummaryLine,
} from './utils/markdownSections'
export { MARKDOWN_SECTION_SUMMARY_MAX } from './utils/markdownSectionsConstants'
export type { MarkdownSection, MarkdownSections } from './utils/markdownSectionsTypes'
export type { ChatCloseAction } from './utils/chatCloseAction'
export type { ChatClosure } from './utils/chatClosure'
export type { OpenFeatureQuestion } from './utils/featureQuestions'
export type { StoryFeatureCensus } from 'thefactory-tools/types'
export type { ProofKind, ProofKindUnavailable, ProofPlan } from 'thefactory-tools/types'
export {
  ALREADY_ON_BASE_MESSAGE,
  ALREADY_ON_BASE_TITLE,
  CHECK_STATUS_TONES,
  LAND_FAILURE_LEAD,
  LAND_FAILURE_REASON_LABELS,
  LAND_FAILURE_TITLE,
  NO_SOURCE_CHANGES_TITLE,
  ON_UNCOMMITTED_WORK_MESSAGE,
  ON_UNCOMMITTED_WORK_TITLE,
  MERGE_BLOCKED_FALLBACK,
  MERGE_FAILED_FALLBACK,
  NOT_VERIFIED_DETAIL,
  VERDICT_AUTHOR_LABELS,
  VERDICT_LABELS,
  VERDICT_TONES,
} from './utils/runReviewConstants'
export type {
  AlreadyOnBaseView,
  ReviewActionInput,
  ReviewActionMode,
  ReviewChangeCounts,
  ApproveActionDescriptor,
  ReviewCheckRow,
  ReviewCheckGroups,
  TestLayerLines,
  ReviewLandFailureSummary,
  ReviewMergeNotice,
  ReviewTone,
  ReviewVerdictSummary,
  RunReviewFacts,
} from './utils/runReviewTypes'

// Story / feature status
export {
  SETTABLE_STATUS_ORDER,
  STATUS_LABELS,
  STATUS_ORDER,
  STORY_STATUS_ORDER,
  isStoryStatus,
  statusKey,
  statusLabel,
  statusSettableFrom,
  type StatusPickerValue,
  type StatusSemanticKey,
  type StoryStatus,
} from './utils/status'
export { groupStoryPartMovedFeatures } from './utils/featureMoved'
export { FEATURE_MOVED_NOW } from './utils/featureMovedConstants'
export {
  featureProcessOverlay,
  isFeatureInLiveRun,
  isReviewable,
  processStatusOverlay,
} from './utils/processStatusOverlay'
export type { ProcessStatusOverlay } from './utils/processStatusOverlay'
export { PROCESS_STATUS_OVERLAY_TITLES } from './utils/processStatusOverlayConstants'

// Story / feature list options (sorts + status filter) and the shared
// filter / sort operations both clients' list screens run on.
export {
  FEATURE_SORT_OPTIONS,
  STATUS_OPTIONS,
  STORY_SORT_OPTIONS,
  filterFeatures,
  filterStories,
  sortFeatures,
  sortStories,
  storyHasRejectedFeatures,
  type FeatureFilterOptions,
  type FeatureListSorting,
  type FeatureSortOptions,
  type StoryFilterOptions,
  type StoryListSorting,
  type StorySortOptions,
} from './utils/storiesOptions'

// Shell navigation model — shared structure for the web `Sidebar` / responsive
// drawer and the native `NavDrawer`.
export {
  ASSISTANT_NAV_DEF,
  GROUP_TAB_DEFS,
  SHELL_TAB_DEFS,
  groupShowsTab,
  groupTabForGroup,
  groupTabToProjectTab,
  isGroupTabKey,
  isShellTabKey,
  projectHasShellTab,
  projectShowsShellTab,
  projectTabBase,
  projectTabToGroupTab,
  shellTabForProject,
  splitGroupsAndProjects,
  type GroupTabDef,
  type GroupTabFlags,
  type GroupTabKey,
  type NavGroupLike,
  type NavIconKey,
  type NavProjectLike,
  type ShellTabDef,
  type ShellTabKey,
  type ShellTabProjectFlags,
  type SplitGroupsAndProjects,
} from './utils/shellNav'

// Persisted client settings (theme, shortcuts, notifications, ...)
// `Theme` and `ChatBadgeCountMode` are owned by their respective hook
// modules and re-exported above — not duplicated here.
export {
  AVAILABLE_THEMES,
  BADGE_COLOR_CATEGORIES,
  BADGE_COLORS,
  BADGE_MODES,
  BADGE_MOTIONS,
  BADGE_STYLES,
  CODE_BLOCK_THEMES,
  DEFAULT_APP_SETTINGS,
  DEFAULT_NOTIFICATION_PREFS,
  DEFAULT_PROJECT_SETTINGS,
  DEFAULT_SHORTCUTS,
  isBadgeColorCategory,
  type AppSettings,
  type BadgeColor,
  type BadgeColorCategory,
  type BadgeMode,
  type BadgeMotion,
  type BadgeStyle,
  type CodeBlockTheme,
  type NotificationCategory,
  type NotificationPrefs,
  type ProjectSettings,
  type ShortcutsConfig,
  type ShortcutsModifier,
  type StoriesListSorting,
  type StoriesListStatusFilter,
  type StoriesViewMode,
  type UserPreferences,
} from './types/settings'
export { mergeSettings } from './utils/settings'

// Flat-path → directory-aware tree builder used by the FileTree compound on
// web + native. Cross-client lift from
// thefactory-overseer-web/src/core/files/fileTree.ts.
export {
  buildFileTree,
  filterFileTree,
  type DirNode,
  type FileNode,
  type TreeNode,
  type FileTreePathEntry,
} from './utils/fileTree'

// Path / file-type helpers
export {
  extFromTypeOrName,
  formatBytes,
  formatFileDate,
  isTextLikeExt,
  splitPath,
} from './utils/path'

// Rich-text tokeniser (@file + #dep mentions)

// Chat system-prompt `{{placeholder}}` interpolation
export {
  interpolatePrompt,
  interpolateChatSystemPrompt,
  buildChatPromptVariables,
  groupStoryPromptOf,
} from 'thefactory-tools/utils'
export type { PromptGroupStory, PromptVariables } from 'thefactory-tools/types'

// Pure git/diff helpers single-sourced in `thefactory-tools/utils`, re-exported
// here so apps consume them through `thefactory-ui` rather than importing
// `thefactory-tools` directly (see ARCHITECTURE.md). The `chatKey` derivation
// remains the sole sanctioned direct-from-`thefactory-tools` app import.
export {
  parseUnifiedDiff,
  countPatchAddDel,
  generateHunkPatch,
  getFilePatch,
  getPRUrl,
  mergeUnstagedWithUntracked,
} from 'thefactory-tools/utils'

// Raw project-file bytes endpoint (image / PDF / binary viewers)
export { chatAttachmentRawUrl, chatFileRawUrl, rawFileUrl } from './utils/rawFileUrl'
export { persistAppDataCapabilities } from './utils/dataCapabilities'
export {
  appDeepLinkFromParams,
  appDeepLinkParamsPatch,
  appDeepLinkQuery,
  navCurrentReply,
  parseAppDeepLink,
  serializeAppDeepLink,
  shouldPushDeepLink,
  type AppDeepLink,
} from './utils/appDeepLink'
export type { NavCurrentReply } from './utils/appDeepLinkTypes'
export {
  processRunLink,
  processRunPath,
  processRunStartPath,
  resolveResourceNav,
  type ResourceNav,
} from './utils/resourceNav'
export { evidenceHomeOf } from './utils/evidenceHome'
export { runStoryRef, storyRefIn } from './utils/runStoryRef'
export { linkedFeatureStep } from './utils/featureLink'
export { FEATURE_LINK_PARAM } from './utils/featureLinkConstants'
export { PROCESS_LINK_PARAM } from './utils/processLinkConstants'
export { referencePreview, runReferencePreview } from './utils/referencePreview'
export type {
  ReferencePreview,
  ReferencePreviewAction,
  RunReferencePreview,
} from './utils/referencePreviewTypes'
export { RUN_PREVIEW_OPEN_CHAT } from './utils/referencePreviewConstants'
export {
  filePreviewCaption,
  filePreviewFailure,
  filePreviewInfoOf,
  filePreviewInfoRows,
  filePreviewInitialPane,
  filePreviewMediaType,
  filePreviewName,
  filePreviewPanes,
  filePreviewSize,
  filePreviewSource,
  filePreviewTarget,
  ownFileDescription,
} from './utils/filePreview'
export type {
  FilePreviewCalls,
  FilePreviewContent,
  FilePreviewInfo,
  FilePreviewInfoRow,
  FilePreviewPane,
  FilePreviewSource,
  FilePreviewState,
  FilePreviewTarget,
} from './utils/filePreviewTypes'
export {
  FILE_PREVIEW_COPY,
  FILE_PREVIEW_INFO_LABELS,
  FILE_PREVIEW_LABEL,
  FILE_PREVIEW_PANE_LABELS,
  FILE_PREVIEW_PANES,
} from './utils/filePreviewConstants'
export {
  PROJECT_FILE_CALLS,
  readProjectFileBytes,
  readProjectFileInfo,
  readProjectFileText,
} from './api/projectFileApi'
export { FilePreviewLoader } from './hooks/filePreviewLoader'
export { useFilePreview, type FilePreviewHandle } from './hooks/useFilePreview'
export type { LinkedFeatureStep } from './utils/featureLinkTypes'
export { dependencyResourceLink } from './utils/dependencyLink'
export type { DependencyLinkTarget } from './utils/dependencyLinkTypes'
export { contextInfoStory } from './utils/contextInfo'
export {
  chatCompactLine,
  chatContextCheckpointOfEvent,
  chatContextFillChip,
  chatContextReadoutOfEvent,
  contextBoundaryIndex,
  rowHoldsMessage,
  shownContextCutoff,
} from './utils/chatContextFill'
export * from './utils/chatContextFillConstants'
export type {
  ChatCompactLineView,
  ChatCompactView,
  ChatContextFillChipView,
  ChatContextFillLevel,
  ChatContextFillView,
} from './utils/chatContextFillTypes'
export {
  applyChatHistoryShare,
  applyChatNotesTurns,
  buildChatContextSettings,
} from './utils/chatContextSettings'
export * from './utils/chatContextSettingsConstants'
export type {
  ChatContextSettingsStored,
  ChatContextSettingsView,
} from './utils/chatContextSettingsTypes'
export { useChatContextFill } from './hooks/useChatContextFill'
export {
  claudePlanUsage,
  codexPlanUsage,
  planWindowChip,
  planWindowName,
  planWindowNextReset,
  planWindowResetLabel,
  planWindowStatus,
} from './utils/planWindowUsage'
export * from './utils/planWindowUsageConstants'
export type {
  ClaudeRateLimitInfo,
  CliPlanUsage,
  CodexRateLimits,
  CodexRateLimitWindow,
  PlanWindowChipView,
  PlanWindowChipWindow,
  PlanWindowLimitStatus,
  PlanWindowStatus,
  PlanWindowUsage,
} from './utils/planWindowUsageTypes'
export { usePlanWindowClock } from './hooks/usePlanWindowClock'
export {
  canSendStuckHint,
  processParkStuckView,
  processStepStuckView,
  stuckCardView,
  stuckEvidenceLines,
} from './utils/stuckCard'
export * from './utils/stuckCardConstants'
export type { StuckCardAnswer, StuckCardAnswerKind, StuckCardView } from './utils/stuckCardTypes'
export { useStuckCard } from './hooks/useStuckCard'
export {
  launchCapFields,
  launchCapsMetadata,
  launchCapsOfArgs,
  launchCapsOfDefaults,
  launchCapsSummary,
  launchCapsValid,
  launchWorstCaseLine,
  processDefaultCapFields,
  processDefaultCapsError,
  readProcessDefaultCaps,
  withProcessDefaultCaps,
} from './utils/processLaunchCaps'
export * from './utils/processLaunchCapsConstants'
export type {
  LaunchCapFieldsInput,
  LaunchCapFieldView,
  LaunchLimitFieldView,
  LaunchCapKey,
  LaunchCaps,
  LaunchCapsTyped,
  LaunchWorstCaseInput,
} from './utils/processLaunchCapsTypes'
export {
  fakeDataInProductLine,
  groupLaunchFakeDataChoices,
  groupLaunchFakeDataMetadata,
  isFakeDataInProduct,
  launchFakeDataChoice,
  launchFakeDataMetadata,
  launchFakeDataOffered,
  readProcessFakeDataInProduct,
  withProcessFakeDataInProduct,
} from './utils/fakeDataInProduct'
export * from './utils/fakeDataInProductConstants'
export type { FakeDataInProduct, FakeDataInProductOption } from './utils/fakeDataInProductTypes'
export { processStatisticsLine, processStatisticsRows } from './utils/processRunStatistics'
export * from './utils/processRunStatisticsConstants'
export type { ProcessStatisticsRow } from './utils/processRunStatisticsTypes'
export { useProcessRunStatistics } from './hooks/useProcessRunStatistics'
export { chatHeaderView, chatKindOf, chatMessagesCost } from './utils/chatHeader'
export {
  CHAT_AGENT_RUN_KIND_LABEL,
  CHAT_HEADER_ASSISTANT_CONTEXT,
  CHAT_HEADER_CHAT_COST_TITLE,
  CHAT_HEADER_RUN_TIME_TITLE,
  CHAT_KIND_VIEW,
} from './utils/chatHeaderConstants'
export type {
  ChatHeaderInput,
  ChatHeaderPill,
  ChatHeaderView,
  ChatKind,
  ChatKindRamp,
  ChatKindView,
} from './utils/chatHeaderTypes'
export { useChatHeaderView } from './hooks/useChatHeaderView'
export { chatSettingsMenuItems } from './utils/chatSettingsMenu'
export {
  ASSISTANT_SETTINGS_MENU_COPY,
  CHAT_SETTINGS_MENU_COPY,
  SHOW_DEVELOPER_TOOLS_COPY,
} from './utils/chatSettingsMenuConstants'
export type {
  ChatSettingsMenuInput,
  ChatSettingsMenuItem,
  ChatSettingsMenuKey,
  ChatSettingsMenuSection,
} from './utils/chatSettingsMenuTypes'
export {
  featureStripEntries,
  processRunStripEntries,
  stepsStripFolds,
  stepsStripMeasureKey,
  stepsStripShrink,
  stepsStripView,
  storyStatusTone,
  storyStripEntries,
  runStepsLine,
} from './utils/stepsStrip'
export {
  RUN_STEPS_CARD_COPY,
  STEPS_STRIP_COPY,
  STEPS_STRIP_FULL_MAX,
  STEPS_STRIP_WHOLE_LABEL_MAX,
  STEPS_STRIP_LABELS,
} from './utils/stepsStripConstants'
export type {
  StepsStripEntry,
  StepsStripFitInput,
  StepsStripItem,
  StepsStripModel,
  StepsStripOptions,
  StepsStripPhase,
  StepsStripView,
} from './utils/stepsStripTypes'
export type { ContextInfoStoryRef } from './utils/contextInfoTypes'
export { fileLineParam, fileLocationPath, textLineRange } from './utils/fileLocation'
export { FILE_LINE_PARAM } from './utils/fileLocationConstants'
export type { TextLineRange } from './utils/fileLocationTypes'
export { memberOptions } from './utils/memberTab'
export { ALL_MEMBERS, MEMBER_SWITCH_ALL_LABEL } from './utils/memberTabConstants'
export type { MemberOption } from './utils/memberTabTypes'
export {
  fileHitLines,
  filterSearchHits,
  groupSearchHits,
  isSearchableQuery,
  projectSearchMembers,
  projectSearchGroups,
  projectSearchRows,
  projectSearchStatus,
  projectSearchSummary,
  searchExcerpt,
  searchMatchSegments,
  searchRecordChip,
  searchRecordLink,
  stepSearchCursor,
} from './utils/projectSearch'
export {
  PROJECT_SEARCH_DEBOUNCE_MS,
  PROJECT_SEARCH_EXCERPT_MAX_CHARS,
  PROJECT_SEARCH_GROUP_LABELS,
  PROJECT_SEARCH_MIN_QUERY_CHARS,
  PROJECT_SEARCH_QUERY_PARAM,
  PROJECT_SEARCH_TEXT,
} from './utils/projectSearchConstants'
export type {
  ProjectSearchFileRow,
  ProjectSearchGroup,
  ProjectSearchGroupKey,
  ProjectSearchHit,
  ProjectSearchMember,
  ProjectSearchMemberRead,
  ProjectSearchRecordRow,
  ProjectSearchRow,
  ProjectSearchStatus,
  ProjectSearchTarget,
  SearchRecordChip,
  SearchTextSegment,
} from './utils/projectSearchTypes'
export { useProjectSearch, type UseProjectSearch } from './hooks/useProjectSearch'
export { toolResultResourceLinks, type ToolResultLink } from './utils/toolResultLinks'
export type { ResourceLink } from 'thefactory-tools/types'

// Tools screen — JSON-Schema accessors, value coercion, category grouping
export {
  coerceValue,
  getProperties,
  getRequired,
  groupByCategory,
  type ToolLike,
} from './utils/toolSchema'

// `@file` mention + `#dep` reference parsers (shared between web's
// `FileMentionsTextarea` and the native peer via `useFileMentions`).
export {
  applyMention,
  isFolderMention,
  mentionFolders,
  parseMention,
  rankMentionMatches,
  type MentionParse,
} from './utils/mention'
export {
  applyReference,
  parseReference,
  type ReferenceParse,
  type ReferenceSuggestion,
} from './utils/reference'

// `useFileMentions` — caret-tracking + accept-suggestion state machine
// consumed by web's `FileMentionsTextarea` and the native peer.
export {
  useFileMentions,
  type UseFileMentions,
  type UseFileMentionsOptions,
} from './hooks/useFileMentions'
export {
  invalidateReferenceGroup,
  invalidateReferenceProject,
  useReferences,
  type References,
  type ReferenceScope,
} from './hooks/useReferences'

// File-extension → renderer-kind classifier (markdown / html / image / pdf / text / binary).

// Chat-view domain types (shared between web and native chat compounds)
export type {
  ChatContextLike,
  ChatLiveStateLike,
  ChatMessageLike,
  ChatMessageRecordingLike,
  MessageUsageLike,
  PendingQuestionGrant,
  UserAsk,
  PendingToolGrant,
  PendingToolGrantData,
  PendingToolGrantDecision,
  AlwaysAllowScope,
  AlwaysAllowChoiceView,
  GrantCovers,
  ToolCallLike,
  ToolResultLike,
  ToolResultTypeLike,
} from './utils/chatTypes'

// Shared chat-title formatter — used by web / mobile / desktop chat-session
// headers so the title reads identically across all clients.
export { formatChatTitle, type ChatTitleInputs } from './utils/chatTitle'

// The Assistant (`GENERAL` chats — scoped to neither a project nor a group):
// its page lists its conversations, newest first, those archived from the list
// in an archived view; its nav item shows what waits on the person in them.
export { globalChatConversations, isGlobalChat, newGlobalChatContext } from 'thefactory-tools/utils'
export {
  assistantConversationRows,
  assistantExpiredSignIns,
  assistantNavIndicator,
} from './utils/assistant'
export {
  ASSISTANT_COPY,
  assistantArchivedNotice,
  assistantBackNotice,
  assistantNewRepliesTitle,
} from './utils/assistantConstants'
export type {
  AssistantChat,
  AssistantRow,
  AssistantRowStatus,
  AssistantRowsInput,
} from './utils/assistantTypes'
export {
  useAssistantConversations,
  type AssistantConversations,
} from './hooks/useAssistantConversations'

// Backend API client (WsClient + SDK-independent error/helper utilities +
// auth / api context providers with adapter hooks for storage / SDK
// configuration). SDK-specific parts (generated hey-api client, test-run /
// coverage / grep helpers) lift here once codegen relocates from each
// consumer repo.
export {
  WsClient,
  type WsClientOptions,
  type WsConnectionState,
  type WsEventHandler,
} from './api/WsClient'
export { extractErrorMessage } from './api/errorMessage'
export { describeBackendStartup } from './api/backendStartup'
export type {
  BackendKnowledgeMapsStartup,
  BackendStartup,
  BackendStartupLine,
  BackendStartupPass,
} from './api/backendStartupTypes'
export {
  extractServerError,
  getResponseDataMessage,
  gitHookRejection,
  unwrapGitEnvelope,
  appNoteRefusal,
  type ServerError,
} from './api/helpers'
export {
  AuthProvider,
  useAuth,
  useAuthToken,
  type AuthContextValue,
  type AuthProviderProps,
  type TokenStorage,
} from './api/AuthContext'
export {
  ApiProvider,
  useApi,
  type ApiContextValue,
  type ApiProviderProps,
  type ConfigureBackendClientOptions,
} from './api/ApiContext'

// Chats context factory + pre-bound `ChatsProvider` / `useChats` pair —
// single source of truth for chat orchestration shared by web + mobile +
// desktop. The pre-bound version uses the headless `useLLMConfigs` /
// `useActiveProject` so a single shared instance is identical across all
// clients; the factory is still exported for tests / future divergence.
export {
  ChatsProvider,
  useChats,
  createChatsContext,
  type ChatLiveState,
  type ChatSettingsPatch,
  type ChatSendOptions,
  type ChatsContextValue,
  type ChatsProviderProps,
  type CreateChatsContextDeps,
} from './contexts/createChatsContext'
export {
  useChatComposer,
  type ChatComposerSendMeta,
  type ChatPendingQueue,
  type UseChatComposer,
  type UseChatComposerOptions,
} from './hooks/useChatComposer'
export {
  usePendingAutoDispatch,
  type UsePendingAutoDispatchInput,
} from './hooks/usePendingAutoDispatch'
export {
  canAutoDispatch,
  chatDraftStorageKey,
  editPendingMessage,
  enqueueMessage,
  isComposerBlocked,
  isEmptyChatDraft,
  mergeOutgoing,
  parseChatDraft,
  pendingSendNowMode,
  pendingStackView,
  pendingTurnStep,
  removePendingMessage,
  restoreUnsent,
  serializeChatDraft,
  seedChatDraft,
  setDraftAppNotes,
  setDraftRecordings,
  takeOutgoing,
  takePending,
  type ChatDraftTake,
  type TakenChatDraft,
} from './utils/chatDraft'
export { draftRecordingsOf, mergeDraftRecordings } from './utils/chatDraftRecordings'
export type { AssistantSeed, OpenAssistantWith } from './utils/assistantTypes'
export { useOpenAssistantWith } from './hooks/useOpenAssistantWith'

// The recorder behind "Report an issue": a clip of the screen the host hands
// over, with the page's changes (rrweb), console, network, errors and
// diagnostics, each timed from the clip start and redacted; sent into a chat
// as a clip plus its bundle.
export { Recorder } from './api/Recorder'
export { ClipRecorder } from './api/ClipRecorder'
export { RecordingTaps, recordingTaps } from './api/RecordingTaps'
export {
  ConsoleRecorderSource,
  DiagnosticsRecorderSource,
  DomRecorderSource,
  ErrorsRecorderSource,
  NetworkRecorderSource,
  type NetworkRecorderSourceOptions,
} from './api/recorderSources'
export { RecordingUploadError, postChatRecording, uploadRecording } from './api/recordingUpload'
export { useRecorder, type UseRecorder } from './hooks/useRecorder'
export {
  CHAT_RECORDINGS_PATH,
  RECORDER_BODY_MAX,
  RECORDER_CLIP_MIME_TYPES,
  RECORDER_CLIP_NAME,
  RECORDER_CLIP_TIMESLICE_MS,
  RECORDER_CONSOLE_LEVELS,
  RECORDER_CUT_MARK,
  RECORDER_DIAGNOSTICS_INTERVAL_MS,
  RECORDER_DISPLAY_MEDIA_OPTIONS,
  RECORDER_LOCAL_PROTOCOL,
  RECORDER_LOCAL_ROOT,
  RECORDER_SCREEN_UNAVAILABLE,
  RECORDER_TEXT_MAX,
  RECORDING_UPLOAD_FAILED,
} from './utils/recorderConstants'
export {
  bodyTextOf,
  chatRecordingsUrlOf,
  clipMimeTypeOf,
  consoleTextOf,
  cutText,
  headersOf,
  localAddressOf,
  reasonOf,
  recordingManifestOf,
  recordingTimeOf,
  uncapturedInputSelector,
  withoutLocalAddress,
  wsSocketUrlOf,
} from './utils/recorderUtils'
export type * from './utils/recorderTypes'

// Report an issue on Overseer itself: report mode's steps (pointing, recording,
// review, opening), the pill's reading, the review's rows, and the hand-over to
// a new Assistant chat; App pages shown add their streams while a clip runs.
export {
  ProjectAppRecordRelay,
  projectAppRecordRelay,
  type ProjectAppRecordFrame,
} from './api/ProjectAppRecordRelay'
export {
  useReportIssue,
  type UseReportIssue,
  type UseReportIssueOptions,
} from './hooks/useReportIssue'
export {
  markedToast,
  overseerElementSelector,
  recordingPillOf,
  recordingRefWithProject,
  regionInPicture,
  reportClock,
  reportIssueMarkRows,
  reportIssueOpenLabel,
  reportIssueReducer,
  reportIssueSeed,
  reportIssueStreamRows,
  reportIssueWhere,
  screenAccessBlocked,
  stoppedAtCap,
  withOverseerProject,
} from './utils/reportIssue'
export {
  REPORT_ISSUE_CAP_SLACK_MS,
  REPORT_ISSUE_CHROME_ATTRIBUTE,
  REPORT_ISSUE_IDLE,
  REPORT_ISSUE_OUTER_HTML_MAX,
  REPORT_ISSUE_STREAMS,
  REPORT_ISSUE_TEXT,
  REPORT_ISSUE_TICK_MS,
  REPORT_ISSUE_TOAST_MS,
  REPORT_ISSUE_WARN_LEFT_MS,
} from './utils/reportIssueConstants'
export type * from './utils/reportIssueTypes'
export {
  evidenceProjectOf,
  evidenceProjectOptions,
  filesBesideRecordings,
  recordingClips,
  recordingDraftLine,
  recordingLengthOf,
  recordingAppNotesOf,
  recordingRefsOf,
  recordingSentLine,
  recordingTickRows,
  recordingTitle,
  replaceRecording,
  sentNoteWhere,
  sentRecordingTitle,
  withEvidenceProject,
  withRecordingTick,
  withoutRecording,
} from './utils/chatRecordingView'
export {
  CHAT_RECORDING_NO_PROJECT_VALUE,
  CHAT_RECORDING_TEXT,
} from './utils/chatRecordingViewConstants'
export type * from './utils/chatRecordingViewTypes'
export { ChatDraftStore } from './utils/chatDraftStore'
export { chatDraftWithMarksAsNotes } from './utils/chatDraftMigration'
export {
  ChatAttachmentUploadStore,
  chatUploadFailureText,
  chatUploadLine,
  fixedChatUploads,
  isChatUploading,
  nextUploadRate,
  uploadSecondsLeft,
  uploadTimeLeftText,
} from './utils/chatAttachmentUploads'
export { CHAT_UPLOAD_TEXT } from './utils/chatAttachmentUploadConstants'
export type * from './utils/chatAttachmentUploadTypes'
export { useChatUploads } from './hooks/useChatUploads'
export type { ChatAttachmentFile, SendFileFromUri, UploadChatFile } from './api'
export { videoAttachmentView, videoCostLabel, videoStageLine } from './utils/videoAttachment'
export { VIDEO_ATTACHMENT_TEXT } from './utils/videoAttachmentConstants'
export type * from './utils/videoAttachmentTypes'
export { useVideoDigest, type UseVideoDigest } from './hooks/useVideoDigest'
export {
  isVideoSourceSpent,
  nativeVideoFailureKind,
  videoFailureKind,
  videoPlayerSize,
  videoPlayerWidthCss,
} from './utils/videoPlayback'
export { VIDEO_PLAYBACK_TEXT } from './utils/videoPlaybackConstants'
export type * from './utils/videoPlaybackTypes'
export { takeVideoTurn } from './utils/videoPlaybackTurn'
export { useChatVideoMedia, type UseChatVideoMedia } from './hooks/useChatVideoMedia'
export { useVideoPlayback, type UseVideoPlayback } from './hooks/useVideoPlayback'
export {
  videoTimelineCloseUps,
  videoTimelineMarksOf,
  videoTimelineOnServer,
  videoTimelineRefreshInMs,
  videoTimelineRowAt,
  videoTimelineStillUrl,
  videoTimelineView,
} from './utils/videoTimeline'
export { VIDEO_TIMELINE_PLACE, VIDEO_TIMELINE_TEXT } from './utils/videoTimelineConstants'
export type * from './utils/videoTimelineTypes'
export { useVideoTimeline } from './hooks/useVideoTimeline'
export { videoSetupView, NO_VIDEO_SETUP_JOBS } from './utils/videoSetup'
export { VIDEO_SETUP_TEXT } from './utils/videoSetupConstants'
export type * from './utils/videoSetupTypes'
export { useVideoSetup, type UseVideoSetup } from './hooks/useVideoSetup'
export { PROJECT_DEVICE_AUTOMATION_TEXT } from './utils/projectDeviceAutomationConstants'
export {
  useProjectDeviceAutomation,
  type UseProjectDeviceAutomation,
} from './hooks/useProjectDeviceAutomation'
export {
  PROJECT_CHECK_HOST_CONSENT_ALLOW,
  PROJECT_CHECK_HOST_CONSENT_ASK,
  PROJECT_CHECK_HOST_CONSENT_HEADING,
  PROJECT_CHECK_HOST_CONSENT_KIND,
  PROJECT_CHECK_HOST_CONSENT_LEAD,
  PROJECT_CHECK_HOST_CONSENT_NEED,
  PROJECT_CHECK_HOST_CONSENT_SETTINGS,
  PROJECT_CHECK_HOST_CONSENT_TITLE,
} from './utils/projectCheckHostConsentConstants'
export type { HostCheckConsentView } from './utils/projectCheckHostConsentTypes'
export {
  hostCheckConsentAskView,
  hostCheckConsentFromRequest,
  hostCheckConsentOf,
  hostCheckConsentWords,
  isHostCheckConsentKind,
  withHostCheckConsentAllowLabel,
} from './utils/projectCheckHostConsent'
export {
  useProjectCheckHostConsent,
  type UseProjectCheckHostConsent,
} from './hooks/useProjectCheckHostConsent'
export {
  isMachineToolUpdateGoing,
  machineToolFlowView,
  machineToolRowView,
  machineToolsLead,
  pendingMachineToolUpdate,
  withMachineToolUpdate,
} from './utils/machineToolsSettings'
export {
  MACHINE_TOOL_FLOW,
  MACHINE_TOOL_STATE_LABEL,
  MACHINE_TOOL_STATE_TONE,
  MACHINE_TOOL_UPDATE_CHIP,
  MACHINE_TOOLS_SETTINGS,
} from './utils/machineToolsSettingsConstants'
export type {
  MachineToolChip,
  MachineToolFlowCheck,
  MachineToolFlowStep,
  MachineToolFlowView,
  MachineToolRowView,
  MachineToolsSettingsOwner,
} from './utils/machineToolsSettingsTypes'
export {
  openMachineToolStoreAgain,
  readMachineTools,
  startMachineToolUpdate,
} from './api/machineToolsApi'
export { useMachineTools, type UseMachineTools } from './hooks/useMachineTools'
export {
  useMachineToolUpdateDialog,
  type UseMachineToolUpdateDialog,
} from './hooks/useMachineToolUpdateDialog'
export type { MachineToolRow, MachineToolsListing, MachineToolUpdate } from 'thefactory-tools/types'
export {
  attachmentUploadError,
  chatDropAction,
  chatDropOverlay,
  currentChatDropTarget,
  isFileDrag,
  isImageAttachment,
} from './utils/chatDrop'
export * from './utils/chatDropConstants'
export type * from './utils/chatDropTypes'
export * from './utils/chatDraftConstants'
export type * from './utils/chatDraftTypes'

// App settings (theme, shortcuts, notification prefs) backed by an
// app-provided `SyncKVStorage`. The provider takes an optional `defaults`
// prop so apps can supply platform-aware first-launch values (e.g. the
// mac-aware `Mod` key) without re-implementing the rest of the provider.
export {
  AppSettingsProvider,
  useAppSettings,
  useOptionalAppSettings,
  type AppSettingsContextValue,
  type AppSettingsProviderProps,
} from './contexts/AppSettingsContext'

// LLM cost aggregation per chat — TTL-cached + de-duped fetcher shared by
// all clients' usage / cost views.
export { CostsProvider, useCosts, type CostsContextValue } from './contexts/CostsContext'
export { useUsageBreakdown, type UseUsageBreakdownInput } from './hooks/useUsageBreakdown'
export type {
  UsageBreakdown,
  UsageModalCostAggregate,
  UsageModalCostBreakdown,
  UsageModalMessage,
  UsageModalModelPrice,
  UsageModalUsage,
  UsageTableRow,
} from './utils/usageBreakdownTypes'
export { loadUsageView, useUsageView, type UseUsageView } from './hooks/useUsageView'
export { useUsageSettings, type UseUsageSettings } from './hooks/useUsageSettings'
export {
  usageBreakdownOptions,
  usageDay,
  usageEffectiveBreakdown,
  usageEffectiveScope,
  usageMoney,
  usagePageView,
  usageRangeLabel,
  usageScopeOptions,
  usageScopeParam,
} from './utils/usagePage'
export * from './utils/usagePageConstants'
export type {
  UsageBreakdownBy,
  UsagePageView,
  UsagePlanChip,
  UsageProjectTitles,
  UsageRangeOption,
  UsageScopeChoice,
  UsageScopeTargets,
  UsageSwitchOption,
  UsageTableRowView,
  UsageTableView,
  UsageTile,
  UsageUnpricedReasonLine,
  UsageUnpricedView,
} from './utils/usagePageTypes'
export {
  cliPlanFromPreset,
  cliPlanPresetOptions,
  cliPlanSinceOf,
  cliPlanUsedThisMonth,
  cliPlanView,
  cliPlanWithField,
  cliPlanWithIncluded,
  cliPlanWithPaidBy,
  cliPlanWithSince,
} from './utils/cliPlan'
export {
  cliPlanDayFromText,
  cliPlanDayText,
  cliPlanOrdinal,
  cliPlanRenewalBefore,
  cliPlanRenewalOnOrAfter,
  cliPlanRenewalOnOrBefore,
} from './utils/cliPlanDates'
export * from './utils/cliPlanConstants'
export type {
  CliPlanField,
  CliPlanFieldContext,
  CliPlanPresetOption,
  CliPlanProviderUsageState,
  CliPlanSinceOffer,
  CliPlanView,
  CliPlanViewInput,
} from './utils/cliPlanTypes'
export {
  useCliPlanFields,
  type CliPlanFieldState,
  type UseCliPlanFields,
} from './hooks/useCliPlanFields'
export { useUncoveredSignIns, type UncoveredSignIn } from './hooks/useUncoveredSignIns'
export { useProviderBilling, type UseProviderBilling } from './hooks/useProviderBilling'
export { useProviderBillingLine } from './hooks/useProviderBillingLine'
export {
  providerBillingLine,
  providerBillingRows,
  type ProviderBillingLocal,
} from './utils/providerBilling'
export * from './utils/providerBillingConstants'
export type {
  ProviderBillingKeyState,
  ProviderBillingLineView,
  ProviderBillingLocalState,
  ProviderBillingProvider,
  ProviderBillingRow,
  ProviderBillingRowState,
  ProviderBillingRowView,
  UsageView,
} from './utils/providerBillingTypes'

// LLM provider configs (create / update / delete + per-purpose active +
// recents) backed by an app-provided `SyncKVStorage` for the active /
// recents persistence.
export {
  LLMConfigsProvider,
  useLLMConfigs,
  type ActivityCliModel,
  type LLMConfigsContextValue,
  type LLMConfigsProviderProps,
} from './contexts/LLMConfigsContext'

// CLI agent configs (auth-cache CRUD + active CLI/credential + per-CLI enabled
// set + model/live probes), the CLI analogue of LLMConfigs.
export {
  CliConfigsProvider,
  useCliConfigs,
  type CliConfigsContextValue,
  type CliConfigsProviderProps,
  type CliLiveProbeResult,
  type CliLiveModelsResult,
  type CliProbeResult,
} from './contexts/CliConfigsContext'

// Per-chat CLI-runner binding (attach / detach) + the tool-grant queue — every
// broker ask of the chat, an API turn's and a CLI run's alike — the approval UI renders.
export { useChatCliRunner, type UseChatCliRunner } from './hooks/useChatCliRunner'
export { useActivityChipCli, type ActivityChipCliWiring } from './hooks/useActivityChipCli'
export { useChatChipCli, type ChatChipCliWiring } from './hooks/useChatChipCli'
export { useLaunchAgentPick } from './hooks/useLaunchAgentPick'
export {
  launchAgentPickMetadata,
  launchAgentPickOf,
  launchAgentPickRunner,
  launchAgentPickSuggestionAgent,
  launchModelChipOverrides,
  pickLaunchApi,
  pickLaunchCli,
  pickLaunchEffort,
  pickLaunchModel,
} from './utils/launchAgentPick'
export { NO_LAUNCH_AGENT_PICK } from './utils/launchAgentPickConstants'
export type {
  LaunchAgentAsked,
  LaunchAgentOwnPick,
  LaunchAgentPick,
  LaunchAgentPickMetadata,
  LaunchModelChipSlot,
  LaunchSuggestionAgent,
} from './utils/launchAgentPickTypes'
export { useRunModelChip } from './hooks/useRunModelChip'
export {
  processRunModelChipView,
  processRunModelPick,
  runModelChangeBody,
  runModelChipSlot,
  runModelShortLabel,
} from './utils/runModelChange'
export {
  RUN_MODEL_API_LABEL,
  RUN_MODEL_NOTE_NEXT_STEP,
  RUN_MODEL_NOTE_NOW,
  RUN_MODEL_NOTE_WAITING,
  RUN_MODEL_PENDING_SUFFIX,
} from './utils/runModelChangeConstants'
export type {
  RunModelChangeBody,
  RunModelChipSlot,
  RunModelChipView,
  RunModelPending,
} from './utils/runModelChangeTypes'
export { useAgentRunChipCli, type AgentRunChipCliWiring } from './hooks/useAgentRunChipCli'
export { useCliRunArtifact, type UseCliRunArtifact } from './hooks/useCliRunArtifact'
export { usePendingAsksByChat } from './hooks/usePendingAsksByChat'
export {
  useClaimedAsks,
  useInlineApprovals,
  type InlineApprovalRowProps,
  type UseInlineApprovals,
} from './hooks/useInlineApprovals'
export { claimedAskIds, inlineApprovalDecisions } from './utils/inlineApprovals'
export { useHeldAgentMessages, type UseHeldAgentMessages } from './hooks/useHeldAgentMessages'
export { heldAgentMessageViews } from './utils/heldAgentMessages'
export type { HeldAgentMessageView } from './utils/heldAgentMessagesTypes'
export {
  alwaysAllowChoiceView,
  alwaysAllowDecision,
  alwaysAllowScopeOf,
  cliAlwaysAllowScopes,
  decisionGrantScope,
  grantCoversOf,
  grantRuleText,
} from './utils/alwaysAllow'
export * from './utils/alwaysAllowConstants'
export * from './utils/actionRules'
export * from './utils/actionRulesConstants'
export type * from './utils/actionRulesTypes'
export { useActionRules, type UseActionRules } from './hooks/useActionRules'
export { usePendingToolGrants, type UsePendingToolGrants } from './hooks/usePendingToolGrants'

// The chat-rendering diagnostic: one bounded JSON document pairing the chat's
// stored messages and each CLI run's RAW transcript with the steps + messages
// those entries render as.
export { useChatDebugDump, type UseChatDebugDump } from './hooks/useChatDebugDump'
export {
  buildChatDebugDump,
  chatDebugText,
  fitsChatDebugBudget,
  serializeChatDebugDump,
  utf8ByteLength,
} from './utils/chatDebugDump'
export {
  CHAT_DEBUG_DUMP_VERSION,
  CHAT_DEBUG_INTERPRETED_BUDGET_CHARS,
  CHAT_DEBUG_MESSAGES_BUDGET_CHARS,
  CHAT_DEBUG_RAW_TRANSCRIPT_BUDGET_CHARS,
  CHAT_DEBUG_TEXT_PREFIX_CHARS,
} from './utils/chatDebugDumpConstants'
export type {
  ChatDebugCliRun,
  ChatDebugCliRunner,
  ChatDebugCounts,
  ChatDebugDump,
  ChatDebugDumpInput,
  ChatDebugDumpSerialized,
  ChatDebugLimits,
  ChatDebugMessage,
  ChatDebugStep,
  ChatDebugText,
  ChatDebugToolCall,
  ChatDebugToolResult,
} from './utils/chatDebugDumpTypes'

// What a CLI run is doing right now: transcript accumulation for the live view
// plus the single activity line (booting / running <tool> / waiting on you).
export {
  appendCliRunTranscript,
  blockedOnFromGrants,
  blockedToolNames,
  describeCliRunActivity,
  formatCliElapsed,
  lastCliActionAtMs,
  mergeCliRunTranscript,
  runningCliToolNames,
} from './utils/cliRunActivity'
export type {
  CliRunActivity,
  CliRunActivityInput,
  CliRunActivityTone,
  CliRunBlockedOn,
} from './utils/cliRunActivityTypes'
export {
  CLI_BLOCKED_SUBLABEL,
  CLI_BOOT_SUBLABEL,
  CLI_ELAPSED_TICK_MS,
  CLI_QUESTION_SUBLABEL,
  CLI_TRANSCRIPT_CACHE_MAX_RUNS,
  CLI_TRANSCRIPT_FLUSH_MS,
} from './utils/cliRunActivityConstants'
export { CliRunTranscriptCache, cliRunTranscripts } from './utils/cliRunTranscriptCache'
export { applyChatLiveStatePatch, mergeChatLiveState } from './utils/chatLiveState'

// Message deletion. `deleteLastChatMessage` is the only delete the API offers,
// so the control is last-only — and on a CLI turn one stored message owns the
// whole run, which the label has to admit.
export { describeLastMessageDelete, refuseWhileRunActive } from './utils/chatMessageDelete'
export { isGeneralProjectChat, isGeneralGroupChat } from './utils/chatContextGuards'
export {
  CLI_TURN_DELETE_ACTION_LABEL,
  CLI_TURN_DELETE_LABEL,
  MESSAGE_DELETE_LABEL,
} from './utils/chatMessageDeleteConstants'
export type { MessageDeleteControl, MessageDeleteInput } from './utils/chatMessageDeleteTypes'

// Turn restart. Offered only on a chat whose LAST message is the user's — the
// shape a turn leaves behind when the agent never answered it.
export { describeLastUserMessageRestart, isRestartableChatTail } from './utils/chatMessageRestart'
export {
  MESSAGE_RESTART_ACTION_LABEL,
  MESSAGE_RESTART_BUSY_LABEL,
  MESSAGE_RESTART_LABEL,
} from './utils/chatMessageRestartConstants'
export type { MessageRestartControl, MessageRestartInput } from './utils/chatMessageRestartTypes'

// Mid-run `askUser` questions — a broker action answered with text rather than
// approved. Pure parsing / decision mappers behind the question card.
export {
  answerDecision,
  answeredQuestionOf,
  canSubmitAnswer,
  declineDecision,
  isQuestionAction,
  isQuestionGrant,
  parseQuestionPayload,
  partitionGrants,
  splitParkedAsks,
  userAsks,
} from './utils/agentQuestions'
export {
  QUESTION_ACTION_KIND,
  QUESTION_AGENT_DECIDES_ANSWER,
  QUESTION_AGENTS_PICK,
  QUESTION_ANSWER_PLACEHOLDER,
  QUESTION_ANSWERED_BY,
  QUESTION_CARD_TITLE,
  QUESTION_DECLINE_LABEL,
  QUESTION_DECLINED_ANSWER,
  QUESTION_FALLBACK_PROMPT,
  QUESTION_MORE,
  QUESTION_OPTION_SEND,
  QUESTION_PAGER,
  QUESTION_PARK_LABEL,
  QUESTION_PICKER_EMPTY,
  QUESTION_PICKER_FILTER,
  QUESTION_PICKER_LIMIT,
  QUESTION_PICKER_LOADING,
  QUESTION_PICKER_VERB,
  QUESTION_REOPEN_LABEL,
  QUESTION_SOMETHING_ELSE,
  QUESTION_STILL_WAITING,
  QUESTION_SUBMIT_LABEL,
} from './utils/agentQuestionConstants'
export type {
  AgentQuestion,
  AgentQuestionDecision,
  AgentQuestionOption,
  AnsweredQuestionView,
  QuestionPickerItem,
  QuestionPickerKind,
} from './utils/agentQuestionTypes'
export {
  branchPickerItems,
  chatPickerItems,
  featurePickerItems,
  filePickerItems,
  filterPickerItems,
  processPickerItems,
  projectPickerItems,
  storyPickerItems,
  unmatchedOptions,
  withAgentPicks,
} from './utils/questionPicker'
export {
  useContextPickerItems,
  useProcessPickerItems,
  type QuestionPickerItems,
} from './hooks/useQuestionPickerItems'

// One card for every tool that waits on the person — what it wants, the thing
// itself, the agent's reason, a verb on the button.
export {
  featureWorkAskView,
  featureWorkLaunchCheck,
  gitChangeAskView,
  gitSetupAskView,
  groupWorkAskView,
  runProposalAskView,
  toolAskCardView,
  toolAskDecidedLine,
  toolAskDecidedLinesAwaitingRows,
  toolAskScopeOptions,
  toolAskWithFinding,
} from './utils/toolAskCard'
export { toolAskRowView } from './utils/toolAskRow'
export {
  displayToolCallOf,
  displayToolMessageOf,
  displayToolMessagesOf,
  findToolsRowView,
} from './utils/toolCatalogueUtils'
export { FIND_TOOLS_COPY, FIND_TOOLS_NAME, USE_TOOL_NAME } from './utils/toolCatalogueConstants'
export type { DisplayToolCall, FindToolsRowView } from './utils/toolCatalogueTypes'
export {
  FEATURE_WORK_ASK,
  GIT_SETUP_ASK,
  GROUP_WORK_ASK,
  RUN_PROPOSAL_ASK,
  TOOL_ASK_COPY,
  TOOL_ASK_PREVIEW_LINES,
  TOOL_ASK_SCOPE,
} from './utils/toolAskCardConstants'
export type {
  ToolAskBody,
  ToolAskCardView,
  ToolAskRowView,
  ToolAskDecidedLine,
  ToolAskIcon,
  ToolAskLaunchCheck,
  ToolAskProblemFields,
  ToolAskScopeOption,
  ToolAskTone,
} from './utils/toolAskCardTypes'

// In-chat credential capture — an agent asks for credentials, the chat renders
// the form, and the client posts the fields straight to the credentials API.
// Only `captureSubmitBody` ever touches the secret, and only to build that
// request; the capture record the hook holds is secret-free by construction.
export { useCredentialCaptures, type UseCredentialCaptures } from './hooks/useCredentialCaptures'
export { captureHelp } from './utils/credentialCaptureHelp'
export {
  awaitingCaptures,
  belongsToChat,
  captureCardTitle,
  capturesBlockedOn,
  captureFields,
  captureFormErrors,
  captureCloudIdSite,
  captureFormWith,
  captureStatusDisplay,
  captureSubmitBody,
  captureToolName,
  emptyCaptureForm,
  isAwaitingUser,
  isCaptureFormValid,
  isCaptureSecretField,
  isCredentialCapture,
  upsertCapture,
} from './utils/credentialCaptures'
export {
  CAPTURE_CANCEL_ERROR,
  CAPTURE_CANCEL_LABEL,
  CAPTURE_CARD_PRIVACY_NOTE,
  CAPTURE_CARD_TITLES,
  CAPTURE_CREDENTIAL_NAME_PREFIX,
  CAPTURE_FIELD_REQUIRED,
  CAPTURE_PURPOSE_LABEL,
  CAPTURE_SUBMIT_ERROR,
  CAPTURE_SUBMIT_LABEL,
  CREDENTIAL_CAPTURE_EVENT,
  CREDENTIAL_CAPTURE_FIELDS,
  CREDENTIAL_CAPTURE_STATUS_DISPLAY,
  CREDENTIAL_CAPTURE_TOOL_NAMES,
} from './utils/credentialCaptureConstants'
export type {
  CredentialCapture,
  CredentialCaptureFieldName,
  CredentialCaptureFieldOption,
  CredentialCaptureFields,
  CredentialCaptureFieldSpec,
  CredentialHelp,
  CredentialCaptureFieldType,
  CredentialCaptureKind,
  CredentialCaptureFormErrors,
  CredentialCaptureFormValues,
  CredentialCaptureStatus,
  CredentialCaptureStatusDisplay,
  CredentialCaptureTone,
} from './utils/credentialCaptureTypes'

// Git credentials (HTTPS PATs / SSH keys) CRUD — any host, not just GitHub.
export {
  GitCredentialsProvider,
  useGitCredentials,
  type GitCredentialsContextValue,
} from './contexts/GitCredentialsContext'
export { formatGitCredentialHost } from './utils/gitCredentials'
export {
  GIT_CREDENTIALS_EMPTY,
  GIT_CREDENTIALS_EVENT,
  GIT_CREDENTIALS_TIP,
  GIT_CREDENTIALS_TITLE,
  GIT_CREDENTIAL_FIX_TEXT,
  GIT_CREDENTIAL_HOST_UNKNOWN,
  GIT_CREDENTIAL_SAVE_COPY,
} from './utils/gitCredentialConstants'
export { pendingGitCredential, withGitCredentialEdit } from './utils/gitCredentialSave'
export { credentialSettingsOpener, gitOpError, remoteGitOpError } from './utils/gitOpError'
export { REMOTE_GIT_OP_LABELS } from './utils/gitOpErrorConstants'
export type { GitOpError } from './utils/gitOpErrorTypes'
export {
  AGENT_RUNNER_EVENT,
  LLM_CONFIGS_EVENT,
  PROVIDER_CONNECTIONS_EVENT,
  WEB_SEARCH_KEYS_EVENT,
} from './utils/credentialStoreEventConstants'
export {
  connectorNewItemsById,
  connectorNewItemsIndicator,
  connectorShownItems,
  withConnectorNewItems,
} from './utils/connectorNewItems'
export {
  CONNECTOR_NEW_ITEMS_CHANNEL,
  CONNECTOR_NEW_ITEMS_EVENT,
} from './utils/connectorNewItemsConstants'
export type {
  AssignedItemsToShow,
  ConnectorItemIdentity,
  ConnectorNewItems,
} from './utils/connectorNewItemsTypes'

// Provider connections (Jira / GitHub Issues / … ticket providers) CRUD + the
// B3 connectors: list assigned items + import a ticket into a project as a Story.
export {
  ProviderConnectionsProvider,
  useOptionalProviderConnections,
  useProviderConnections,
  type ProviderConnectionsContextValue,
  type ProviderConnectionCreateBody,
  type ProviderConnectionEditInput,
} from './contexts/ProviderConnectionsContext'
// Who uses a connection (its Used by): everywhere, or chosen groups and projects.
export {
  connectionNotUsedHere,
  connectionScopeKind,
  connectionScopeLabel,
  connectionScopeOf,
  connectionScopeSections,
  connectionsUsableIn,
  connectionUseContext,
  connectionUsedInTitle,
  scopeForUsedIn,
  toggleUsedBy,
  usedByChanged,
  usedByDraftOf,
  usedByEverywhere,
  usedByHint,
  usedByOptions,
  usedByScopeOf,
  withConnectionScope,
  withSignInScope,
} from './utils/providerConnectionScope'
export {
  CONNECTION_SCOPE_COPY,
  CONNECTION_SCOPE_LABEL_NAMES,
  CONNECTION_SCOPE_LABEL_SEPARATOR,
  CONNECTION_SCOPE_MAIN_GROUP_TYPE,
  USED_BY_DEFAULT_LAYOUT,
  USED_BY_LAYOUT_LABELS,
  USED_BY_LAYOUTS,
} from './utils/providerConnectionScopeConstants'
export type {
  ConnectionScopeChange,
  ConnectionScopeGroup,
  ConnectionScopeKind,
  ConnectionScopeNames,
  ConnectionScopeProject,
  ConnectionScopeSection,
  ConnectionUsedIn,
  ConnectionWithScope,
  ProviderConnectionScope,
  UsedByDraft,
  UsedByLayout,
  UsedByOption,
} from './utils/providerConnectionScopeTypes'
export {
  useConnectionScopeNames,
  useConnectionsUsedIn,
  type UseConnectionsUsedIn,
} from './hooks/useConnectionsUsedIn'
export { useConnectionSectionsShown } from './hooks/useConnectionSectionsShown'
export * from './utils/npmConnection'
export * from './utils/npmConnectionConstants'
export type * from './utils/npmConnectionTypes'
export * from './hooks/useNpmConnectionChecks'
export { useNewConnectionSources } from './hooks/useNewConnectionSources'
export {
  asksUsedByAfterCreate,
  connectionDeleteCopy,
  connectionKindOf,
  connectionLine,
  connectionRowActions,
  connectionSectionsShown,
  mcpSectionShown,
  mcpServerConnectionBody,
  mcpServerConnectionDraftProblem,
  newConnectionScope,
  recordingSiteChoices,
  recordingSiteConnectionBody,
  recordingSitesOffered,
  recordingSitesViewUsedIn,
  slackSignInOffered,
} from './utils/connectionKinds'
export {
  CONNECTION_KIND_COPY,
  CONNECTION_KINDS_ASKING_USED_BY,
  CONNECTION_KINDS_STARTING_NOWHERE,
  NEW_CONNECTION_DEFAULT_KIND,
  NEW_CONNECTION_KIND_OPTIONS,
  NO_CONNECTION_SECTIONS,
} from './utils/connectionKindsConstants'
export type {
  ConnectionDeleteCopy,
  ConnectionKind,
  ConnectionOfKind,
  ConnectionRowActions,
  ConnectionSectionsShown,
  ConnectionSectionsState,
  NewConnectionBody,
  NewConnectionKind,
  NewConnectionKindOption,
  RecordingSiteChoice,
} from './utils/connectionKindsTypes'
// Binding a Jira connection to a group or project: key parsing and the one-line summary.
export {
  chooseTicketConnection,
  connectorWriteBackOf,
  describeEffectiveTicketBinding,
  describeTicketBinding,
  effectiveTicketBinding,
  readTicketConnection,
  ticketTransitionStanding,
  ticketTransitionStatuses,
  listsTicketStatuses,
  withSignOffTransition,
  withTicketConnection,
  formatJiraProjectKeys,
  hasTicketProjects,
  ticketAccessCopy,
  ticketConnectionsOf,
  ticketTransitionChoiceOf,
  ticketTransitionChoices,
  ticketTransitionOfChoice,
  parseJiraProjectKeys,
} from './utils/ticketConnection'
export type {
  EffectiveTicketBinding,
  TicketStatusList,
  TicketTransitionChoice,
  TicketTransitionLayout,
  TicketTransitionStanding,
} from './utils/ticketConnectionTypes'
export {
  TICKET_ACCESS_LABELS,
  TICKET_PICKER_COPY,
  TICKET_PICKER_INHERIT,
  TICKET_PICKER_NONE,
  TICKET_TRANSITION_DEFAULT_LAYOUT,
  TICKET_TRANSITION_FIELD,
  TICKET_TRANSITION_LAYOUT_LABELS,
  TICKET_TRANSITION_LAYOUTS,
  TICKET_TRANSITION_STANDING,
  TICKET_TYPED_STATE_PROVIDERS,
} from './utils/ticketConnectionConstants'
// The connection form's fields per provider, and its browser sign-in.
export {
  isJiraCloudId,
  isJiraSiteUrl,
  isOAuthConnection,
  jiraCloudIdHint,
  jiraCloudIdProblem,
  jiraCloudIdSiteOf,
  jiraTokenTypeOf,
  providerBaseUrlProblem,
  providerConnectionDraftOf,
  providerConnectionDraftProblem,
  providerConnectionDraftWithSite,
  providerConnectionFieldsOf,
  providerConnectionLabel,
  providerConnectionLine,
  providerConnectionSpec,
  offersProviderOAuth,
  providerOAuthDraftProblem,
  providerOAuthReconnectBody,
  providerOAuthStartBody,
  providerTokenFieldCopy,
} from './utils/providerConnectionForm'
export {
  JIRA_TOKEN_COPY,
  JIRA_TOKEN_TYPES,
  PROVIDER_CONNECTION_DEFAULT_LAYOUT,
  PROVIDER_CONNECTION_DEFAULT_METHOD,
  PROVIDER_CONNECTION_FORM_LAYOUT_LABELS,
  PROVIDER_CONNECTION_FORM_LAYOUTS,
  PROVIDER_CONNECTION_KEEP_TOKEN_HINT,
  PROVIDER_CONNECTION_NEW_TOKEN_LABEL,
  PROVIDER_CONNECTION_OPTIONS,
  PROVIDER_OAUTH_COPY,
} from './utils/providerConnectionFormConstants'
export type {
  JiraCloudIdStatus,
  JiraTokenType,
  ProviderConnectionDraft,
  ProviderConnectionFormLayout,
  ProviderConnectionMethod,
  ProviderOAuthActions,
  ProviderOAuthStarted,
  ProviderOAuthState,
  ProviderSignInReport,
} from './utils/providerConnectionFormTypes'
export { useProviderOAuthFlow, type UseProviderOAuthFlow } from './hooks/useProviderOAuthFlow'
export { useProviderSignIn, type UseProviderSignIn } from './hooks/useProviderSignIn'
export {
  awsIdentityOf,
  clockOf,
  hasSignInEnded,
  needsProviderSignIn,
  providerSignInConnectionOf,
  providerSignInSpec,
  providerSignInStartBody,
  providerSignInView,
  providerSignInWho,
  providerSignInsShown,
  withoutProviderSignIns,
} from './utils/providerSignIn'
export {
  AWS_PROVIDER,
  PROVIDER_SIGN_IN_COPY,
  PROVIDER_SIGN_IN_TICK_MS,
  PROVIDER_SIGN_INS,
} from './utils/providerSignInConstants'
export type * from './utils/providerSignInTypes'
export { useTicketStatuses } from './hooks/useTicketStatuses'
export { useJiraCloudIdLookup } from './hooks/useJiraCloudIdLookup'
// What approving a sign-off would post to its tickets.
export { ticketPostView } from './utils/ticketPost'
export {
  TICKET_POST_DEFAULT_LAYOUT,
  TICKET_POST_LAYOUT_LABELS,
  TICKET_POST_LAYOUTS,
  TICKET_POST_TEXT,
} from './utils/ticketPostConstants'
export type {
  TicketPost,
  TicketPostLayout,
  TicketPostTicket,
  TicketPostView,
} from './utils/ticketPostTypes'
export { useTicketPost, type UseTicketPost } from './hooks/useTicketPost'
// A group's or a project's sign-off outputs in Settings.
export { useSignOffOutputs, type UseSignOffOutputs } from './hooks/useSignOffOutputs'
export {
  signOffOutputDraftOf,
  signOffOutputDraftProblem,
  signOffOutputOfDraft,
  signOffOutputSettingViews,
  signOffOutputsIntro,
  signOffOutputTestDetailOf,
  signOffTemplateChoices,
} from './utils/signOffOutputSettings'
export {
  SIGN_OFF_OUTPUT_COPY,
  SIGN_OFF_OUTPUT_EMPTY_DRAFT,
  SIGN_OFF_OUTPUT_PROBLEMS,
  SIGN_OFF_OUTPUTS_DEFAULT_LAYOUT,
  SIGN_OFF_OUTPUTS_LAYOUT_LABELS,
  SIGN_OFF_OUTPUTS_LAYOUTS,
  SIGN_OFF_OUTPUT_TEST_DETAIL_LABELS,
  SIGN_OFF_OUTPUT_TEST_DETAIL_SUMMARY,
  SIGN_OFF_OUTPUT_TEST_DETAILS,
} from './utils/signOffOutputSettingsConstants'
export type {
  SignOffOutputFormDraft,
  SignOffOutputOwner,
  SignOffOutputsLayout,
  SignOffOutputSettingView,
  SignOffTemplateChoice,
} from './utils/signOffOutputSettingsTypes'

export { useBranchCleanUp } from './hooks/useBranchCleanUp'
export { BranchCleanUpStore } from './hooks/branchCleanUpStore'
export { confirmBranchCleanUp, readBranchCleanUp } from './api/branchCleanUpApi'
export { branchCleanUpKeptLabel, branchCleanUpView } from './utils/branchCleanUpUtils'
export { BRANCH_CLEAN_UP_COPY } from './utils/branchCleanUpConstants'
export type {
  BranchCleanUpCardProps,
  BranchCleanUpDoneView,
  BranchCleanUpListView,
  BranchCleanUpPausedView,
  BranchCleanUpRow,
  BranchCleanUpState,
  BranchCleanUpView,
} from './utils/branchCleanUpTypes'
export { useDeliverySettings, type UseDeliverySettings } from './hooks/useDeliverySettings'
export { saveGroupDelivery } from './api/deliverySettingsApi'
export {
  deliveryBranchPreview,
  deliveryDraftOf,
  deliveryDraftProblems,
  deliverySettingsOfDraft,
  deliverySettingsView,
  readDeliverySettings,
  sameDeliverySettings,
  withDeliverySettings,
} from './utils/deliverySettings'
export {
  DELIVERY_EMPTY_DRAFT,
  DELIVERY_MERGE_METHOD_LABELS,
  DELIVERY_PREVIEW_SAMPLE,
  DELIVERY_SETTINGS_COPY,
} from './utils/deliverySettingsConstants'
export type {
  DeliveryBranchPreview,
  DeliveryChoiceOption,
  DeliveryDeletesMerged,
  DeliveryDraftProblems,
  DeliveryFormDraft,
  DeliveryMainGroup,
  DeliveryMergeChoice,
  DeliveryOwner,
  DeliveryPrFirstChoice,
  DeliverySettingsInput,
  DeliverySettingsView,
  DeliverySwitchChoice,
} from './utils/deliverySettingsTypes'
export {
  useSignOffEvidenceSettings,
  type UseSignOffEvidenceSettings,
} from './hooks/useSignOffEvidenceSettings'
export { useRunSignOffEvidence, type UseRunSignOffEvidence } from './hooks/useRunSignOffEvidence'
export { useSignOffEvidenceHolds } from './hooks/useSignOffEvidenceHolds'
export {
  readRunSignOffEvidence,
  revealRunSignOffEvidence,
  saveGroupSignOffEvidence,
} from './api/signOffEvidenceApi'
export {
  readSignOffEvidenceSettings,
  signOffEvidenceSettingsView,
  withSignOffEvidenceChange,
  withSignOffEvidenceSettings,
} from './utils/signOffEvidenceSettings'
export { SIGN_OFF_EVIDENCE_SETTINGS_COPY } from './utils/signOffEvidenceSettingsConstants'
export type {
  SignOffEvidenceMainGroup,
  SignOffEvidenceModeOption,
  SignOffEvidenceOwner,
  SignOffEvidenceSettingsInput,
  SignOffEvidenceSettingsView,
} from './utils/signOffEvidenceSettingsTypes'
export { signOffEvidenceHolds, signOffEvidenceSectionView } from './utils/signOffEvidenceSection'
export {
  SIGN_OFF_EVIDENCE_KIND_LABELS,
  SIGN_OFF_EVIDENCE_MISSING_THUMB,
  SIGN_OFF_EVIDENCE_RECORDING_THUMB,
  SIGN_OFF_EVIDENCE_SECTION_COPY,
} from './utils/signOffEvidenceSectionConstants'
export type {
  SignOffEvidenceRowAction,
  SignOffEvidenceRowView,
  SignOffEvidenceSectionView,
} from './utils/signOffEvidenceSectionTypes'
export { useProcessDelivery, type UseProcessDelivery } from './hooks/useProcessDelivery'
export { ProcessDeliveryStore } from './hooks/processDeliveryStore'
export { useProcessPublishNow, type UseProcessPublishNow } from './hooks/useProcessPublishNow'
export { ProcessPublishNowStore } from './hooks/processPublishNowStore'
export { useStoryPlan, type UseStoryPlan } from './hooks/useStoryPlan'
export { StoryPlanStore } from './hooks/storyPlanStore'
export { useGroupPlan, type UseGroupPlan } from './hooks/useGroupPlan'
export { GroupPlanStore } from './hooks/groupPlanStore'
export {
  readGroupPlan,
  readGroupPlanRun,
  removeGroupPlanLeg,
  replanGroupPlanLeg,
  runApprovedGroupPlanLegs,
  sendGroupPlanDecision,
} from './api/groupPlanApi'
export { sendPlanDismissal } from './api/planDismissalApi'
export {
  groupPlanDecisions,
  groupPlanDismissal,
  groupPlanDismissible,
  groupPlanLegRows,
  groupPlanMovedBy,
  groupPlanPhase,
  withGroupPlanAnswer,
} from './utils/groupPlanGate'
export {
  groupPlanAnyAtGate,
  groupPlanLegActions,
  groupPlanLegAtGate,
  groupPlanKeptOutRows,
  groupPlanLegsKnown,
  groupPlanRemovedRows,
  groupPlanRunApproved,
  withGroupPlanApprovedRun,
  withGroupPlanLegRejected,
  withGroupPlanLegRemoved,
  withGroupPlanLegReplanned,
  withGroupPlanLegRestored,
} from './utils/groupPlanHold'
export * from './utils/groupPlanGateConstants'
export {
  groupPlanOrderView,
  groupPlanPublishingChoices,
  groupPlanPublishingWith,
  groupPlanRunAsPlanned,
} from './utils/groupPlanOrder'
export * from './utils/groupPlanOrderConstants'
export type * from './utils/groupPlanOrderTypes'
export {
  planGateChangedRows,
  planGateChangesNothing,
  planGateClamp,
  planGateFeatureViews,
  planGateFieldView,
  planGateOneLine,
  planGateSameWords,
  planGateTextNote,
} from './utils/planGateChanges'
export * from './utils/planGateChangesConstants'
export type * from './utils/planGateChangesTypes'
export type * from './utils/groupPlanGateTypes'
export { readStoryPlan, saveStoryPlanAnswer } from './api/storyPlanApi'
export {
  isPlanGateStep,
  isStoryPlanningRun,
  storyPlanDecisions,
  storyPlanningRunOf,
  storyPlanGateView,
  storyPlanPhaseReads,
  storyPlanRunPhase,
  withPlanBuiltKeep,
  withPlanQuestionAnswer,
} from './utils/storyPlanGate'
export * from './utils/storyPlanGateConstants'
export type * from './utils/storyPlanGateTypes'
export { useStoryPlanReview } from './hooks/useStoryPlanReview'
export { useStoryPlanListReveal } from './hooks/useStoryPlanListReveal'
export {
  storyPlanFeatureTarget,
  storyPlanQuestionTarget,
  storyPlanReviewButtons,
  storyPlanReviewListEmpty,
  storyPlanReviewShows,
  storyPlanReviewStage,
  storyPlanReviewView,
  storyPlanTargetFeature,
} from './utils/storyPlanReview'
export * from './utils/storyPlanReviewConstants'
export type * from './utils/storyPlanReviewTypes'
export {
  groupPlanApprovedOf,
  groupPlanShows,
  planApprovedMeta,
  planningRunBuildOf,
  storyPlanApprovedOf,
} from './utils/planApproved'
export * from './utils/planApprovedConstants'
export type * from './utils/planApprovedTypes'
export type * from './utils/planDismissalTypes'
export { PlanDismissals } from './hooks/planDismissals'
export { usePlanDismissed } from './hooks/usePlanDismissed'
export {
  publishProcessGroup,
  readProcessDelivery,
  saveProcessPublishEdits,
} from './api/processDeliveryApi'
export {
  isGroupPublishPark,
  isProcessPublishGate,
  mergeProcessPublishEdits,
  processDeliveryPath,
  processDeliveryRepoOf,
  processDeliveryUnpublishedLine,
  processGroupReadsDelivery,
  processLegPublishBody,
  processLegPublishCard,
  processMergeActive,
  processMergeRows,
  processPublicationView,
  processPublishBody,
  processPublishEdits,
  processPublishEditsChanged,
  processPublishView,
  processPublishBringInBase,
  processSignOffAnswerHolds,
  processSignOffBaseBesideAnswers,
  processSignOffBaseRows,
  processRunPublishesNow,
} from './utils/processDelivery'
export {
  PROCESS_DELIVERY_LEG_STATUSES,
  PROCESS_DELIVERY_POLL_MS,
  PROCESS_MERGE_ACTIVE_PHASES,
  PROCESS_MERGE_CHECKS_LINK,
  PROCESS_MERGE_FAILED_CHECKS,
  PROCESS_MERGE_HEADING,
  PROCESS_MERGE_OPEN_LABELS,
  PROCESS_MERGE_PHASE_VIEW,
  PROCESS_PUBLICATION_BADGES,
  PROCESS_PUBLICATION_LINK,
  PROCESS_PUBLISH_COPY,
  PROCESS_PUBLISH_NOW_COPY,
} from './utils/processDeliveryConstants'
export type {
  ProcessDeliveryData,
  ProcessDeliveryLink,
  ProcessDeliveryRepo,
  ProcessDeliveryState,
  ProcessDeliveryTarget,
  ProcessGroupPublishBody,
  ProcessLegPublish,
  ProcessLegPublishBody,
  ProcessLegPublishCard,
  ProcessMergePhase,
  ProcessMergeProgress,
  ProcessMergeRow,
  ProcessPublicationView,
  ProcessPublishBody,
  ProcessPublishEdit,
  ProcessPublishRepoBody,
  ProcessPublishRow,
  ProcessPublishWhenReady,
  ProcessPublishNowState,
  ProcessPublishView,
  ProcessSignOffBaseRow,
} from './utils/processDeliveryTypes'

// Project groups (MAIN exclusive + SCOPE overlapping) — sidebar / nav source
// of truth across clients. Refreshes on the `projects:updated` WS topic, which carries group changes too.
export {
  ProjectsGroupsProvider,
  ProjectsGroupsContext,
  useOptionalProjectsGroups,
  useProjectsGroups,
  type GroupType,
  type ProjectsGroup,
  type ProjectsGroupsContextValue,
} from './contexts/ProjectsGroupsContext'

// The "overseer" — central / config-repo state (remote URL, setup status).
// Listens to the `overseer:updated` WS topic.
export {
  OverseerProvider,
  useOverseer,
  type OverseerContextValue,
} from './contexts/OverseerContext'

// Projects list + active project selection. Persists the active id via
// `useAppSettings().userPreferences.lastActiveProjectId` so the headless
// `AppSettingsProvider` must be mounted above this one.
export {
  ProjectsContext,
  ProjectsProvider,
  useActiveProject,
  useProjects,
  useProjectsOptional,
  type ProjectsContextValue,
} from './contexts/ProjectsContext'
export * from './utils/projectRenameKeysUtils'
export * from './utils/projectRenameKeysTypes'
export * from './utils/projectStorageKeysConstants'
export * from './utils/projectView'
export * from './utils/projectViewConstants'
export type * from './utils/projectViewTypes'
export * from './utils/badgeView'
export * from './utils/badgeViewConstants'
export type * from './utils/badgeViewTypes'
export * from './utils/templateRunNotice'
export * from './utils/templateRunNoticeConstants'
export type * from './utils/templateRunNoticeTypes'
export * from './hooks/useProjectViews'
export {
  useProjectTemplateSetting,
  type UseProjectTemplateSetting,
} from './hooks/useProjectTemplateSetting'
export { useTabNoticeShown } from './hooks/useTabNoticeShown'
export * from './hooks/useProjectBadgeViews'
export * from './hooks/useProjectViewSwitch'
export * from './utils/projectRenameRouteUtils'
export * from './utils/projectRenameRouteTypes'
export * from './utils/projectRenameRouteConstants'
export { useRenamedProjectRoute } from './hooks/useRenamedProjectRoute'

// Catalog of project templates the user can fork from. Bundles the
// `createFromTemplate` mutation alongside the catalog read — matches the
// `LLMConfigsContext.createConfig` pattern of co-locating mutations with
// their list. Requires `AuthProvider` + `ApiProvider` above.
export {
  TemplatesContext,
  TemplatesProvider,
  useTemplates,
  type Template,
  type TemplateForkProgress,
  type TemplatesContextValue,
  type CreateFromTemplateInput,
  type CreateFromTemplateGithubInput,
  type CreateFromTemplateResult,
} from './contexts/TemplatesContext'
export {
  useCreateFromTemplateForm,
  type UseCreateFromTemplateForm,
  type UseCreateFromTemplateFormOptions,
} from './hooks/useCreateFromTemplateForm'
export {
  sanitizeProjectId,
  suggestProjectIdFromName,
  projectIdAvailability,
  templateDifficultyLabel,
  forkProgressLabel,
  isForkProgressTerminal,
  parseTemplateForkProgress,
  type ProjectIdAvailability,
} from './utils/createFromTemplate'
export {
  TEMPLATE_FORK_PROGRESS_EVENT,
  TEMPLATE_FORK_DONE_TIMEOUT_MS,
  CREATE_FROM_TEMPLATE_COPY,
  TEMPLATE_DIFFICULTY_LABEL,
  TEMPLATE_FORK_PHASE_LABEL,
} from './utils/createFromTemplateConstants'

// Template-update check for a forked project — compares recorded provenance
// with the catalog tip so hosts can show "Template updates available".
export {
  useProjectTemplateUpdates,
  type UseProjectTemplateUpdates,
} from './hooks/useProjectTemplateUpdates'
export {
  isTemplateUpdatesAvailable,
  templateUpdatesAvailableLabel,
  templateUpdatesStatusLabel,
  type TemplateUpdatesCheck,
  type TemplateUpdatesStatus,
} from './utils/templateUpdates'
export {
  TEMPLATE_UPDATES_AVAILABLE_LABEL,
  TEMPLATE_UPDATES_STATUS_LABEL,
} from './utils/templateUpdatesConstants'

// App-view URL + signed-token refresh for one project. Standalone hook
// (no context) because the surface is per-project; bundling it into
// `ProjectsContext` would couple the catalog to a per-project transport.
export { useProjectAppView, type UseProjectAppView } from './hooks/useProjectAppView'
export { useLiveAppCapture } from './hooks/useLiveAppCapture'
export type { ProjectAppViewHandle } from './utils/appCapture'
export {
  useAppPointing,
  type UseAppPointingOptions,
  type UseAppPointingResult,
} from './hooks/useAppPointing'
export {
  useAppPageCapture,
  type UseAppPageCaptureOptions,
  type UseAppPageCaptureResult,
} from './hooks/useAppPageCapture'
export { framePicture, inwardCrop } from './utils/pageCapture'
export {
  useAppPagePlaces,
  type UseAppPagePlacesOptions,
  type UseAppPagePlacesResult,
} from './hooks/useAppPagePlaces'
export {
  useLiveAgentAppNoteChanges,
  useLiveAgentAppNotes,
  type UseLiveAgentAppNoteChangesOptions,
  type UseLiveAgentAppNotesOptions,
} from './hooks/useLiveAgentAppNotes'
export {
  appNoteChangeFor,
  liveAgentAppNoteReplies,
  liveAgentAppNotes,
  withAppNoteChange,
} from './utils/appNoteChanges'
export {
  agentAppNoteReplies,
  agentAppNotesOf,
  appNoteLabel,
  appNoteOpensPicture,
  appNotePage,
  appNotePictureKind,
  appNotesOf,
  appPageMarks,
  appNoteRect,
  appNoteRows,
  appNoteRowsUnderHead,
  appNoteShowPage,
  appNoteSourceAddress,
  appNotesSummary,
  appNoteTargetBox,
  appNoteTargetOfArea,
  appNoteTargetOfPick,
  appNoteTargetText,
  appNoteWhere,
  appPageTitle,
  appPointingChoices,
  appPointingHint,
  appPointingModes,
  appPointingSource,
  appViewTitle,
  chatAppNotesOf,
  nextAppNoteId,
  parseAppElementPick,
  websitePointingSource,
  withAppNote,
} from './utils/appNotes'
export { appNotePictureFit, appNotePictureRoom } from './utils/appNotePicture'
export {
  APP_NOTE_CHANGED_EVENT,
  APP_NOTE_FLASH_MS,
  APP_NOTE_MIN_MARK_PX,
  APP_NOTE_PICTURE_READABLE_PX,
  APP_NOTE_PICTURE_FIT_OF_SOURCE,
  APP_NOTE_TEXT,
  APP_POINTING_DEFAULT_OPTIONS,
  APP_POINTING_MODES,
  APP_POINTING_OPTIONS,
  APP_POINTING_TEXT,
  APP_NOTE_REFUSED_CODE,
  NOTE_FOR_AGENT_TEXT,
  PAGE_BESIDE_CHAT_MIN_WIDTH_PX,
} from './utils/appNotesConstants'
export type {
  AppElementPick,
  AppNote,
  AppNoteAreaTarget,
  AppNoteAttachmentSource,
  AppNoteLinesTarget,
  AppNoteMomentTarget,
  AppNotePictureKind,
  AppNotePictureFit,
  AppNotePictureDrawn,
  AppPointingPage,
  AttachmentPlace,
  AppNoteAuthor,
  AppNoteChange,
  AppNoteChangedEvent,
  AppNoteComposerProps,
  AppNoteDraft,
  AppNoteElementTarget,
  AppNoteBox,
  AppNoteInput,
  AppNotePage,
  AppNotePageName,
  AppNoteRow,
  AppNoteShowPage,
  AppNoteSocket,
  AppNoteSource,
  AppNoteTarget,
  AppPageFound,
  AppPageCapture,
  AppPageMark,
  AppPagePointing,
  AppPointing,
  AppPointingRecording,
  AppPointingCaptureHost,
  AppPointingMode,
  AppPointingOptions,
  AppPointingChoices,
  AppPointingProject,
  LiveAgentAppNotes,
} from './utils/appNotesTypes'
export { useScreenshotAnnotation } from './hooks/useScreenshotAnnotation'
export { ScreenshotAnnotationDraft } from './utils/screenshotAnnotationDraft'
export {
  cropToImagePixels,
  keptAttachmentPath,
  previewCropMapping,
  resolveScreenshotCrop,
  screenshotCropPercent,
  screenshotDragRect,
  screenshotPreviewUri,
  screenshotUnavailableReason,
} from './utils/screenshotAnnotation'
export {
  SCREENSHOT_ANNOTATION_IDLE,
  SCREENSHOT_ANNOTATION_TEXT,
} from './utils/screenshotAnnotationConstants'
export type * from './utils/screenshotAnnotationTypes'
export { useProjectData, type UseProjectData } from './hooks/useProjectData'

// Per-project encrypted store of standing context (logins, API keys,
// conventions) an agent can reach for, plus the deliberate one-at-a-time
// reveal of a stored value.
export { useProjectNotes, type UseNotes, type UseProjectNotes } from './hooks/useProjectNotes'
export {
  useOwnerTools,
  useToolsFile,
  useToolsFiles,
  useProjectRef,
  useResolveResourceNav,
  useToolsProjectIds,
  useToolsRemote,
  useToolsStories,
  type UseOwnerTools,
  type UseToolsFile,
  type UseToolsFiles,
  type UseToolsRemote,
  type UseToolsStories,
} from './hooks/useOwnerTools'
// Design — a project's apps, screens and components, states, versions,
// proposals and tidy-up plans, and its storage usage.
export { useDesign, type UseDesign } from './hooks/useDesign'
export { useDesignPreview, type UseDesignPreview } from './hooks/useDesignPreview'
export { useDesignViewToken } from './hooks/useDesignViewToken'
export { useDesignPlayground, type UseDesignPlayground } from './hooks/useDesignPlayground'
export {
  designPlaygroundElapsed,
  designPlaygroundFrameNext,
  designPlaygroundFrameUrl,
  designPlaygroundPollMs,
  designPlaygroundPresetName,
  designPlaygroundSaveLabel,
  designPlaygroundSavedAt,
  designPlaygroundSaveTargets,
  designPlaygroundSceneGroups,
  designPlaygroundView,
} from './utils/designPlayground'
export { useStorageUsage } from './hooks/useStorageUsage'
export {
  designActionsFor,
  designSnapshot,
  designStateOf,
  designViewTokenFor,
  ensureDesign,
  refreshDesign,
  refreshStorageTotals,
  refreshStorageUsage,
  resetDesignStore,
  storageTotalsSnapshot,
  subscribeDesign,
} from './hooks/designStore'
export type {
  DesignActions,
  DesignPlaygroundStatus,
  DesignLoad,
  DesignProjectState,
  DesignProposeEntry,
  DesignSourceChoice,
  DesignUploadInput,
  DesignViewToken,
  StorageTotalsState,
} from './hooks/designStoreTypes'
export {
  designAppNav,
  designAskSummary,
  designCaseMatrix,
  designComponentUsers,
  designDeleteSummary,
  designDiscussDraft,
  designFileTargets,
  designFirstProposal,
  designHistory,
  designOriginText,
  designPreviewShown,
  designProposalGroups,
  designProposalSummary,
  designReferencePreview,
  designSelection,
  designTidyMoveView,
  storageUsageBreakdown,
  storageUsageSummary,
  storageWarningNotification,
} from './utils/designView'
export {
  DESIGN_APP_KIND_LABELS,
  DESIGN_CELL_STATUS_LABELS,
  DESIGN_COMPARE_MARK_LABELS,
  DESIGN_PLAYGROUND_FADE_MS,
  DESIGN_PLAYGROUND_IDLE_POLL_MS,
  DESIGN_PLAYGROUND_POLL_MS,
  DESIGN_PLAYGROUND_UPDATED_MS,
  DESIGN_PROPOSAL_STATUS_LABELS,
  DESIGN_TAB_LABELS,
  DESIGN_TEXT,
  DESIGN_TIDY_KIND_LABELS,
  STORAGE_WARNING_TAG,
  STORAGE_WARNING_TEXT,
} from './utils/designViewConstants'
export type {
  DesignAppNav,
  DesignAskSummary,
  DesignCaseMatrix,
  DesignDeleteTarget,
  DesignFileTarget,
  DesignHistoryScreen,
  DesignNavScreen,
  DesignPlaygroundBar,
  DesignPlaygroundDevice,
  DesignPlaygroundFrame,
  DesignPlaygroundSaveTarget,
  DesignPlaygroundSceneGroup,
  DesignPlaygroundView,
  DesignProposalGroup,
  DesignProposalListItem,
  DesignSelection,
  DesignSelectionParams,
  DesignTab,
  DesignTidyMoveView,
  StorageUsageRow,
  StorageWarningNotification,
} from './utils/designViewTypes'
export {
  designContentUrl,
  designFileRequest,
  designShownOfEntry,
  designShownOfVersion,
  designSourceFileName,
  designSourceMediaType,
  designVariantName,
  designViewKind,
  findDesignScreen,
  findDesignState,
  referenceDesignOf,
  storageUsageFraction,
} from './utils/design'
export { DESIGN_BUILD_ROOT_DIR, DESIGN_BUILD_VARIANT_NAMES } from './utils/designConstants'
export type { DesignShown, DesignViewKind } from './utils/designTypes'
export { useGroupNotes } from './hooks/useGroupNotes'
export { useGroupStories, type UseGroupStories } from './hooks/useGroupStories'
export { useGroupStoryListFilter } from './hooks/useGroupStoryListFilter'
export { useGroupStoryFolds } from './hooks/useGroupStoryFolds'
export { useGroupStory, type UseGroupStory } from './hooks/useGroupStory'
export { useGroupStoryPromptLookup } from './hooks/useGroupStoryPromptLookup'
export { useGroupStoryRun, type UseGroupStoryRun } from './hooks/useGroupStoryRun'
export { useStoryGroupStories } from './hooks/useStoryGroupStories'
export { useChatContextTickets } from './hooks/useChatContextTickets'
export { splitTextLinks } from './utils/textLinks'
export type { TextLinkSegment } from './utils/textLinksTypes'
export {
  azureDevOpsPlaceOf,
  azureWorkItemOfUrl,
  chatTicketSite,
  splitTicketLinks,
  ticketLinkOf,
  ticketProviderOfUrl,
  ticketSiteOf,
  ticketUrlOnSite,
} from './utils/ticketLinks'
export type {
  AzureDevOpsPlace,
  AzureWorkItemLink,
  ChatTicketSiteInput,
  TicketLink,
  TicketLinkSegment,
  TicketSite,
} from './utils/ticketLinksTypes'
export {
  openTicketLabel,
  ticketProviderName,
  ticketProviderOf,
  ticketProviderOrDefault,
  ticketReadFailedLine,
  ticketRefKey,
} from './utils/ticketProvider'
export {
  DEFAULT_TICKET_PROVIDER,
  TICKET_PROVIDER_NAMES,
  TICKET_PROVIDER_TEXT,
} from './utils/ticketProviderConstants'
export type { TicketProvider, TicketProviderRef } from './utils/ticketProviderTypes'
export { ticketStatusLozenge, ticketStatusTone } from './utils/ticketStatus'
export { ticketCardView } from './utils/ticketCard'
export {
  JIRA_STATUS_CATEGORY_TONE,
  TICKET_CARD_DEFAULT_LAYOUT,
  TICKET_CARD_LAYOUT_LABELS,
  TICKET_CARD_LAYOUTS,
  TICKET_CARD_TEXT,
  TICKET_STATUS_TONE,
} from './utils/ticketCardConstants'
export type {
  TicketCardFact,
  TicketCardLayout,
  TicketCardView,
  TicketPreview,
  TicketPreviewState,
  TicketStatusLozengeView,
  TicketStatusTone,
} from './utils/ticketCardTypes'
export {
  isTicketMoveKeyReadable,
  isTicketStatusMoveTool,
  readsTicketMoveAsk,
  ticketMoveArgsOf,
  ticketMoveCallArgs,
  ticketMoveTargetName,
  ticketStatusMoveProvider,
  ticketStatusMoveView,
} from './utils/ticketStatusMove'
export {
  TICKET_STATUS_MOVE_ASK,
  TICKET_STATUS_MOVE_DEFAULT_LAYOUT,
  TICKET_STATUS_MOVE_LAYOUT_LABELS,
  TICKET_STATUS_MOVE_LAYOUTS,
  TICKET_STATUS_MOVE_OUTCOME,
  TICKET_STATUS_MOVE_TEXT,
  TICKET_STATUS_MOVE_TOOLS,
} from './utils/ticketStatusMoveConstants'
export type {
  TicketMoveArgs,
  TicketMoveAskState,
  TicketMoveStatus,
  TicketStatusMoveInput,
  TicketStatusMoveLayout,
  TicketStatusMoveOutcome,
  TicketStatusMoveView,
} from './utils/ticketStatusMoveTypes'
export {
  chatMadeItems,
  designDraftCases,
  designProposalCallView,
  designProposalDescription,
  groupStoryLinkOf,
  isDesignProposalTool,
} from './utils/chatMadeLinks'
export {
  CHAT_MADE_TEXT,
  DESIGN_PROPOSAL_MAKING_TOOLS,
  DESIGN_PROPOSAL_TOOLS,
  MADE_FEATURE_TOOL,
  MADE_GROUP_STORY_TOOL,
  MADE_STORY_TOOL,
} from './utils/chatMadeLinksConstants'
export type {
  ChatMadeItem,
  ChatMadeItemsInput,
  DesignDraftCases,
  DesignProposalCallView,
  DesignProposalMade,
  GroupStoryLink,
} from './utils/chatMadeLinksTypes'
export {
  isTicketStoryProposalTool,
  ticketStoryFeaturesFold,
  partsOrderLine,
  partsOrderSteps,
  ticketStoryProposalView,
  ticketStoryProposalTicketKeys,
} from './utils/ticketStoryProposal'
export {
  TICKET_STORY_DESCRIPTION_FOLD_CHARS,
  TICKET_STORY_DESCRIPTION_FOLD_LINES,
  TICKET_STORY_FEATURES_SHOWN,
  TICKET_STORY_PROPOSAL_ASK,
  TICKET_STORY_PROPOSAL_DEFAULT_LAYOUT,
  TICKET_STORY_PROPOSAL_LAYOUT_LABELS,
  TICKET_STORY_PROPOSAL_LAYOUTS,
  TICKET_STORY_PROPOSAL_OUTCOME,
  TICKET_STORY_PROPOSAL_TEXT,
  TICKET_STORY_PROPOSAL_TOOL,
} from './utils/ticketStoryProposalConstants'
export type {
  TicketStoryFeatureView,
  TicketStoryFeaturesFold,
  TicketStoryPartStory,
  TicketStoryPartView,
  TicketStoryProposalInput,
  TicketStoryProposalLayout,
  TicketStoryProposalOutcome,
  TicketStoryProposalView,
  TicketStoryTicketView,
} from './utils/ticketStoryProposalTypes'
export { TicketPreviewStore, ticketPreviewStoreFor } from './hooks/ticketPreviewStore'
export { JiraMoveAskStore } from './hooks/jiraMoveAskStore'
export { useJiraMoveAsk } from './hooks/useJiraMoveAsk'
export { JiraMoveAskProvider, useJiraMoveAskStore } from './contexts/JiraMoveAskContext'
export {
  ChatTicketLinksProvider,
  TicketLinksProvider,
  useTicketLinks,
  useTicketPreview,
  type TicketLinksValue,
} from './contexts/TicketLinksContext'
export { useProjectGroupStories } from './hooks/useProjectGroupStories'
export {
  useGroupStoryRunPreview,
  type UseGroupStoryRunPreview,
} from './hooks/useGroupStoryRunPreview'
export {
  useGroupProjectStories,
  type GroupProjectStoryOption,
} from './hooks/useGroupProjectStories'
export { useProcessGroupRunChat, type UseProcessGroupRunChat } from './hooks/useProcessGroupRunChat'
export {
  filterGroupStories,
  groupStoryFormFor,
  groupStoryFormMovedPart,
  groupStoryFormPartMoves,
  groupStoryFormProblems,
  groupStoryFormRequest,
  groupStoryFormWithLink,
  groupStoryFormWithLinkStory,
  groupStoryFormWithoutLink,
  groupStoryFormWithoutPart,
  groupStoryFormWithPart,
  groupStoryLinksText,
  groupStoryListCount,
  groupStoryListProjects,
  groupStoryNeedOptions,
  groupStoryNeedTitles,
  groupStoryPartName,
  groupStoryPartPlace,
  groupStoryPartsText,
  groupStoryProgress,
  groupStoryRunBlockedReason,
  groupStoryRunButton,
  groupStoryRunState,
  groupStoriesOfStory,
  groupStoryStepColumns,
  groupStoryToggledFold,
  isLiveGroupStoryRun,
} from './utils/groupStoryView'
export {
  GROUP_STORY_ACTION_LABELS,
  GROUP_STORY_ALL_PROJECTS,
  GROUP_STORY_FOLDS_DEFAULT,
  GROUP_STORY_FORM_LABELS,
  GROUP_STORY_LIST_FILTER_DEFAULT,
  GROUP_STORY_PAGE_LABELS,
  GROUP_STORY_RUN_FILTER_OPTIONS,
  GROUP_STORY_SORT_OPTIONS,
} from './utils/groupStoryConstants'
export type {
  GroupStoryFoldControls,
  GroupStoryFolds,
  GroupStoryForm,
  GroupStoryFormLink,
  GroupStoryFormPartMoves,
  GroupStoryFormRow,
  GroupStoryLinkView,
  GroupStoryListFilter,
  GroupStoryListView,
  GroupStoryListLayout,
  GroupStoryMemberProject,
  GroupStoryMembership,
  GroupStoryMembershipsByStory,
  GroupStoryPartChoice,
  GroupStoryPartView,
  GroupStoryRunBody,
  GroupStoryRunButton,
  GroupStoryRunFilter,
  GroupStoryRunPreview,
  GroupStoryRunStartedAnswer,
  GroupStoryRunState,
  GroupStoryRunSummary,
  GroupStorySorting,
  GroupStoryStepColumn,
  GroupStoryView,
  GroupStoryWriteBody,
} from './utils/groupStoryTypes'
export { referenceGroupId } from './utils/referenceScope'
export { useProjectNoteTexts } from './hooks/useProjectNoteTexts'
export {
  ReferenceRenderingContext,
  useCanonicalizeReferences,
  useEffectiveReferenceRenderer,
  useReferenceRendering,
  type ReferenceRendering,
} from './contexts/ReferenceRenderingContext'
export { useProcesses, type UseProcesses } from './hooks/useProcesses'
export { useProcessLibraryGroup } from './hooks/useProcessLibraryGroup'
export {
  processRunAnswersInFlight,
  useProcessRun,
  type UseProcessRun,
  type ProcessRunBranch,
  type DeleteProcessRunResult,
  type ProcessRunDelegation,
  type ProcessRunChatOpened,
} from './hooks/useProcessRun'
export { useRunDiagnostics, type UseRunDiagnostics } from './hooks/useRunDiagnostics'
export { useProcessRunClosure, type UseProcessRunClosure } from './hooks/useProcessRunClosure'
export {
  useProcessRunAlreadyLanded,
  type UseProcessRunAlreadyLanded,
} from './hooks/useProcessRunAlreadyLanded'
export {
  useProcessRunBringInPushed,
  type UseProcessRunBringInPushed,
} from './hooks/useProcessRunBringInPushed'
export { useProcessRunStopCause, type UseProcessRunStopCause } from './hooks/useProcessRunStopCause'
export { takeProcessRunStopCause } from './api/processRunStopCauseApi'
export {
  processGrantTurnLimitView,
  processLaunchTurnLimitView,
  processRetryAnswerPick,
  processRetryChoiceOf,
  processRetryModeShown,
  processRetryPickStart,
  processRetryTurnLimitShown,
  processRetryTurnLimitView,
  processRunTurnLimitView,
  processTurnLimitOfView,
} from './utils/processTurnLimitView'
export type { ProcessRetryPick, ProcessTurnLimitView } from './utils/processTurnLimitViewTypes'
export {
  PROCESS_RETRY_MODE_HEADING,
  PROCESS_TURN_LIMIT_CHIP,
  PROCESS_TURN_LIMIT_EDIT_LABEL,
  PROCESS_TURN_LIMIT_SAVE_LABEL,
  PROCESS_TURN_LIMIT_SLIDER_LABEL,
} from './utils/processTurnLimitViewConstants'
export { processRunStepSpendChip } from './utils/processStepSpendView'
export {
  processRetrySpendAmount,
  processRetrySpendPick,
  processRetrySpendReady,
  processRetrySpendStart,
  processRetrySpendView,
} from './utils/processRetrySpendView'
export {
  processRetryDefinitionChoiceStart,
  processRetryDefinitionsOf,
  processRetryDefinitionsOffered,
  processRetryDefinitionsView,
  processRetryUseCurrentDefinitions,
} from './utils/processRetryDefinitions'
export {
  PROCESS_RETRY_DEFINITIONS_CURRENT,
  PROCESS_RETRY_DEFINITIONS_FROZEN,
  PROCESS_RETRY_DEFINITIONS_HEADING,
} from './utils/processRetryDefinitionsConstants'
export type {
  ProcessRetryDefinitionChoice,
  ProcessRetryDefinitionRef,
  ProcessRetryDefinitionsOffer,
  ProcessRetryDefinitionsView,
} from './utils/processRetryDefinitionsTypes'
export {
  filingSupersededBy,
  isSupersededFiling,
  partitionFilings,
  supersededFilingsHeading,
  supersededFilingsSummary,
} from './utils/supersededFilings'
export {
  SUPERSEDED_FILINGS_LABEL,
  SUPERSEDED_FILINGS_NOTE,
} from './utils/supersededFilingsConstants'
export type { FilingSupersededBy } from './utils/supersededFilingsTypes'
export type { ProcessRetrySpendView } from './utils/processRetrySpendViewTypes'
export {
  PROCESS_RETRY_SPEND_HINT,
  PROCESS_RETRY_SPEND_LABEL,
  PROCESS_RETRY_SPEND_TOO_LOW,
} from './utils/processRetrySpendViewConstants'
export {
  PROCESS_STEP_SPEND_CHIP,
  PROCESS_STEP_SPEND_TITLE,
} from './utils/processStepSpendViewConstants'
export {
  processGroupRunManagerView,
  processManagerLimitsSummary,
  processManagerSummary,
  processManagerWaitRows,
  processRunManagerView,
} from './utils/processManagerView'
export {
  launchManagerAsked,
  launchManagerMetadata,
  launchManagerModelOf,
  launchManagerModelSlotOf,
  launchManagerView,
} from './utils/launchManager'
export * from './utils/launchManagerConstants'
export type {
  LaunchManagerLimitFieldView,
  LaunchManagerLimitsTyped,
  LaunchManagerMetadata,
  LaunchManagerMetadataInput,
  LaunchManagerPick,
  LaunchManagerFallbackRow,
  LaunchManagerView,
  LaunchManagerViewInput,
} from './utils/launchManagerTypes'
export type { ProcessManagerLimitKey } from 'thefactory-tools/types'
export {
  processManagerBudgetView,
  processManagerHandedOverLine,
  processManagerLimitAmount,
} from './utils/processManagerBudgetView'
export * from './utils/processManagerBudgetViewConstants'
export type {
  ProcessManagerBudgetRow,
  ProcessManagerBudgetView,
} from './utils/processManagerBudgetViewTypes'
export {
  processManagerRaiseOffer,
  processManagerRaisable,
  processManagerRaiseDraft,
  processManagerRaiseRows,
  processManagerRaisedLimits,
  processManagerSavesIn,
  stepProcessManagerLimit,
} from './utils/processManagerRaise'
export * from './utils/processManagerRaiseConstants'
export type {
  ProcessManagerAskOnceLine,
  ProcessManagerAskOnceLocal,
  ProcessManagerLimitsState,
  ProcessManagerLimitsTarget,
  ProcessManagerRaise,
  ProcessManagerRaiseOffer,
  ProcessManagerRaiseRow,
} from './utils/processManagerRaiseTypes'
export { useProcessRunManagerHolder } from './hooks/useProcessRunManagerHolder'
export { useRunManagerLimits, type UseRunManagerLimits } from './hooks/useRunManagerLimits'
export { useRunManagerAskOnce } from './hooks/useRunManagerAskOnce'
export { useLaunchManager, type UseLaunchManager } from './hooks/useLaunchManager'
export { readEffectiveManagerDefaults } from './api/managerDefaultsApi'
export type { ProcessManagerAutonomy, ProcessRunStopHolder } from 'thefactory-tools/types'
export { processRunStopHolder, processRunStopHolderOf } from 'thefactory-tools/utils'
export type {
  ProcessManagerEscalationView,
  ProcessManagerPreReadView,
  ProcessManagerWaitRowView,
  ProcessRunManagerView,
} from './utils/processManagerViewTypes'
export {
  PROCESS_MANAGER_FOUND_LABEL,
  PROCESS_MANAGER_OPEN_CHAT_LABEL,
  PROCESS_MANAGER_PRE_READ_TITLE,
  PROCESS_MANAGER_RECOMMENDS_LABEL,
  PROCESS_MANAGER_TRIED_LABEL,
  PROCESS_MANAGER_WAITS_COPY,
  PROCESS_PARKED_TICK_MS,
} from './utils/processManagerViewConstants'
export {
  processRunClosureOfRows,
  processRunClosureOptions,
  processRunClosureRows,
  processRunClosureRowsProblem,
  withProcessRunClosurePick,
} from './utils/processRunClosureView'
export type {
  ProcessRunClosureOption,
  ProcessRunClosureRow,
} from './utils/processRunClosureViewTypes'
export {
  processAlreadyLandedOffer,
  processAlreadyOnBaseSignOff,
  processNamedLandingConfirm,
  processNamedLandingInput,
  processNamedLandingAsks,
  processNamedLandingShown,
  processNothingToMergeSignOff,
  processReportApproveWords,
  processSignOffWayless,
} from './utils/processAlreadyLanded'
export {
  PROCESS_ACCEPT_REPORT_COPY,
  PROCESS_ALREADY_LANDED_FEATURE_DONE,
  PROCESS_ALREADY_LANDED_FEATURE_STAYS,
  PROCESS_ALREADY_LANDED_FEATURES_HEAD,
  PROCESS_NAMED_LANDING_COPY,
} from './utils/processAlreadyLandedConstants'
export type {
  ProcessAlreadyLandedOffer,
  ProcessAlreadyMergedAction,
  ProcessAlreadyOnBaseSignOff,
  ProcessNamedLanding,
  ProcessNamedLandingAction,
  ProcessNothingToMergeSignOff,
  ProcessRunLandingPreview,
} from './utils/processAlreadyLandedTypes'
export { ticketUpdateCard, ticketUpdateDraftCard } from './utils/ticketUpdate'
export {
  attachmentPreviewText,
  handoffOutputSection,
  signOffAttachmentMedia,
  withAttaching,
} from './utils/signOffAttachments'
export {
  addableAttachments,
  attachmentCitation,
  joinSignOffMessage,
  splitSignOffMessage,
  uncitedAttachments,
  withAttachmentCited,
  withSignOffWords,
} from './utils/signOffMessage'
export type {
  SignOffCitation,
  SignOffFiledItem,
  SignOffMessageParts,
} from './utils/signOffMessageTypes'
export { SignOffAttachQueue } from './utils/signOffAttachQueue'
export { ticketUpdateCardFile, ticketUpdateFileKind } from './utils/ticketUpdateFile'
export { SIGN_OFF_ATTACHMENTS_TEXT } from './utils/signOffAttachmentsConstants'
export type {
  SignOffAttachmentEditTarget,
  SignOffAttachmentMedia,
} from './utils/signOffAttachmentsTypes'
export { useSignOffAttachmentEdit } from './hooks/useSignOffAttachmentEdit'
export type { UseSignOffAttachmentEdit } from './hooks/useSignOffAttachmentEdit'
export { useSignOffAttachmentMedia } from './hooks/useSignOffAttachmentMedia'
export type { UseSignOffAttachmentMedia } from './hooks/useSignOffAttachmentMedia'
export { useSignOffAttachmentText } from './hooks/useSignOffAttachmentText'
export { TICKET_UPDATE_COPY } from './utils/ticketUpdateConstants'
export type {
  TicketUpdateAttachment,
  TicketUpdateCardFile,
  TicketUpdateFileKind,
  TicketUpdateCardView,
  TicketUpdateDraftView,
  TicketUpdateInReviewMove,
  TicketUpdateInReviewView,
  TicketUpdateEdit,
  TicketUpdateTemplate,
  TicketUpdateChannel,
  TicketUpdateData,
  TicketUpdatePhase,
  TicketUpdatePosted,
  TicketUpdateState,
} from './utils/ticketUpdateTypes'
export { TicketUpdateStore } from './hooks/ticketUpdateStore'
export { useTicketUpdate, type UseTicketUpdate } from './hooks/useTicketUpdate'
export { groupSignOffFilePlaces, signOffFileUrl } from './utils/signOffFile'
export { SIGN_OFF_FILE_TEXT } from './utils/signOffFileConstants'
export type {
  SignOffFile,
  SignOffFilePlace,
  SignOffFileProof,
  SignOffFilesState,
  SignOffFileTarget,
} from './utils/signOffFileTypes'
export { useSignOffFiles, type UseSignOffFiles } from './hooks/useSignOffFiles'
export {
  emptyHostProofDraft,
  fileHostProof,
  endGroupProofSettle,
  groupHostProofTarget,
  groupProofPicks,
  hostProofLine,
  hostProofPickOf,
  hostProofSettles,
  picksWithout,
  startGroupProofSettle,
  hostProofProblem,
  hostProofSummary,
  hostProofUploads,
} from './utils/hostProof'
export {
  HOST_PROOF_LOG_NAME,
  HOST_PROOF_NEEDS_YOU_GROUP_KEY,
  HOST_PROOF_PICK_KEY,
  HOST_PROOF_TEXT,
} from './utils/hostProofConstants'
export type {
  GroupProofSettleState,
  GroupProofTargets,
  HostProofAdd,
  HostProofDraft,
  HostProofFeature,
  HostProofFiled,
  HostProofMode,
  HostProofPick,
  HostProofPickGroup,
  HostProofPicking,
  HostProofSettle,
  HostProofUpload,
} from './utils/hostProofTypes'
export { useNeedsYouProof } from './hooks/useNeedsYouProof'
export {
  NO_NEEDS_YOU_PROOF,
  settleNeedsYouProof,
  startNeedsYouProof,
} from './hooks/needsYouProofState'
export { ticketFeedbackCard, ticketFeedbackPick, ticketFeedbackTime } from './utils/ticketFeedback'
export { TICKET_FEEDBACK_COPY, TICKET_FEEDBACK_SOURCE } from './utils/ticketFeedbackConstants'
export type {
  TicketFeedbackAsk,
  TicketFeedbackAskBody,
  TicketFeedbackAskOptions,
  TicketFeedbackAskView,
  TicketFeedbackCardView,
  TicketFeedbackData,
  TicketFeedbackItem,
  TicketFeedbackItemView,
  TicketFeedbackLeg,
  TicketFeedbackPickView,
  TicketFeedbackSource,
  TicketFeedbackState,
} from './utils/ticketFeedbackTypes'
export { TicketFeedbackStore } from './hooks/ticketFeedbackStore'
export { useTicketFeedback, type UseTicketFeedback } from './hooks/useTicketFeedback'
export { useProcessRunNamedLanding } from './hooks/useProcessRunNamedLanding'
export {
  PROCESS_RETRY_MODE_DETAILS,
  PROCESS_RETRY_MODE_LABELS,
  PROCESS_RUN_CLOSURE_ACTION_COPY,
} from 'thefactory-tools/constants'
export type {
  ProcessFeatureClosure,
  ProcessFeatureClosureCandidate,
  ProcessFeatureClosureStatus,
  ProcessRetryMode,
  ProcessRetryOffer,
  ProcessTurnLimit,
  ProcessTurnLimitOffer,
} from 'thefactory-tools/types'
export { useProcessRuns, type UseProcessRuns } from './hooks/useProcessRuns'
export { PROCESS_RUN_LIST_COPY } from './utils/processRunListQueryConstants'
export type { ProcessRunListRequest } from './utils/processRunListQuery'
export {
  isProcessRunActive,
  isProcessRunCurrent,
  PROCESS_RUN_ACTIVE_STATUSES,
  splitProcessRunsByCurrent,
} from './utils/processRunCurrent'
export { compareRunsNewestFirst } from './utils/processRunOrder'
export {
  processRunAttentionSection,
  isProcessRunHistoryOnly,
  processRunAttentionSections,
  processRunListRow,
  processRunNeedLine,
  processRunWaitingCount,
} from './utils/processRunAttention'
export {
  PROCESS_RUN_ATTENTION_SECTIONS,
  PROCESS_RUN_FRESH_TITLE,
  PROCESS_RUN_WAITING_TITLE,
} from './utils/processRunAttentionConstants'
export type {
  ProcessRunAttentionSection,
  ProcessRunAttentionSectionId,
  ProcessRunListRow,
  ProcessRunAcceptRequest,
  ProcessRunNeedLookup,
} from './utils/processRunAttentionTypes'
export { useProcessProposal, type UseProcessProposal } from './hooks/useProcessProposal'
export {
  useProcessGroupRun,
  type UseProcessGroupRun,
  type ProcessGroupRunUpdate,
} from './hooks/useProcessGroupRun'
export {
  useProcessGroupLegLanding,
  type UseProcessGroupLegLanding,
} from './hooks/useProcessGroupLegLanding'
export { useProcessGroupRebuildPlans } from './hooks/useProcessGroupRebuildPlans'
export {
  useProcessGroupRuns,
  shouldTrackProcessGroupRunUpdate,
  type UseProcessGroupRuns,
} from './hooks/useProcessGroupRuns'
export { applyGroupSignOffUpdate, useGroupSignOffCounts } from './hooks/useGroupSignOffCounts'
export {
  useProcessGroupLaunchPreview,
  type UseProcessGroupLaunchPreview,
} from './hooks/useProcessGroupLaunchPreview'
export {
  isStartGroupWorkGrant,
  processGroupLaunchLegsByWave,
  processGroupLegWaitsFor,
  startGroupWorkGrantSummary,
} from './utils/processGroupLaunch'
export {
  PROCESS_GROUP_LAUNCH_BLURB,
  PROCESS_GROUP_ON_BRANCH_BLURB,
  PROCESS_GROUP_ON_BRANCH_LINE,
  START_GROUP_WORK_TOOL_NAME,
} from './utils/processGroupLaunchConstants'
export type {
  ProcessGroupLaunchLeg,
  ProcessGroupLaunchPreview,
  ProcessGroupLegRequest,
  StartGroupWorkGrantSummary,
} from './utils/processGroupLaunchTypes'
export {
  groupSignOffCounts,
  isGroupRunAtSignOff,
  isGroupSignOffPark,
  processGroupDraftsTicketUpdate,
  processGroupBadge,
  processGroupCanRevive,
  processGroupLiveState,
  processGroupCardView,
  processGroupLandedNextView,
  processGroupLandingCheckView,
  processGroupLandingPlanLegIds,
  processGroupLegRows,
  processGroupParkView,
  processGroupTotalsLine,
  processGroupResumeInput,
  processGroupResumeRebuildLegIds,
  processGroupResumeView,
  processGroupRevivedShown,
  processGroupWorkMs,
} from './utils/processGroupView'
export { processGroupParkAnswersView } from './utils/processGroupParkAnswers'
export {
  isProcessGroupOnBranch,
  processGroupLegIntegrationModes,
  processGroupLegMergeGate,
} from 'thefactory-tools/utils'
export {
  PROCESS_GROUP_CARD_CTA,
  PROCESS_GROUP_LANDING_FEATURES_DONE,
  PROCESS_GROUP_LEG_OPEN_LABEL,
  PROCESS_GROUP_LEG_OPEN_LABELS,
  PROCESS_GROUP_LEG_STATUS_VIEW,
  PROCESS_GROUP_MARK_LANDED_LABEL,
  PROCESS_GROUP_MODE_LABELS,
  PROCESS_GROUP_PARTLY_DONE_BADGE,
  PROCESS_GROUP_RESUME_LABEL,
  PROCESS_GROUP_RUN_KIND_LABEL,
  PROCESS_GROUP_STOP_CONFIRM_COPY,
} from './utils/processGroupViewConstants'
export type {
  ProcessGroupCardView,
  ProcessGroupLandingCheckView,
  ProcessGroupBadgeInput,
  ProcessGroupLegRow,
  ProcessGroupLiveState,
  ProcessGroupPackagePublishView,
  ProcessGroupParkView,
  ProcessGroupResumeView,
  ProcessGroupStopAnswerInput,
} from './utils/processGroupViewTypes'
export { processGroupPackagePublishView } from './utils/processGroupPackagePublish'
export {
  PROCESS_GROUP_PACKAGE_PUBLISH_COPY,
  PROCESS_GROUP_PACKAGE_PUBLISH_STATE_VIEW,
} from './utils/processGroupPackagePublishConstants'
export {
  processGroupLegSettable,
  processGroupLegSettingsChange,
  processGroupLegSettingsView,
  processGroupWithLegBase,
} from './utils/processGroupLegSettings'
export { PROCESS_GROUP_LEG_SETTINGS_COPY } from './utils/processGroupLegSettingsConstants'
export type {
  ProcessGroupLegBaseChange,
  ProcessGroupLegSettingsForm,
  ProcessGroupLegSettingsView,
  ProcessGroupLegStackOption,
} from './utils/processGroupLegSettingsTypes'
export {
  useProcessGroupLegSettings,
  type UseProcessGroupLegSettings,
} from './hooks/useProcessGroupLegSettings'
export {
  processProposalView,
  type ProcessProposalView,
  type ProposalChip,
  type ProposalFeatureRow,
} from './utils/processProposalView'
// How a process reads on screen — shared by the `web/` and `native/` peers so
// the two cannot drift on an outcome's name or its status colour.
export {
  PROCESS_KIND_BLURB,
  processStepToolsView,
  PROCESS_OUTCOME_VIEW,
  PROCESS_RUN_STATUS_VIEW,
  blankProcessDefinition,
  blankProcessStep,
  copyProcessDefinition,
  isProcessFork,
  parkedRunRef,
  processDefaultSaveTarget,
  processForkNote,
  processLibraryGroup,
  processRemoval,
  processSaveTargets,
  processScopeLabel,
  processShadowNote,
  processStepName,
  processRunChain,
  processRunChipLabel,
  processRunPersonEnding,
  processRunSpend,
  processStepTone,
  processAttemptTone,
  processStepFinishedView,
  processStepAgentTypeOfRun,
  processNodeState,
  processNodeTone,
  processNodeGlyph,
  processNodeLook,
  processNodeBadge,
  processNodeSummary,
  PROCESS_LIVE_TONE,
  formatProcessDuration,
  processRunWorkMs,
  processRunWorkLabel,
  processStepWorkMs,
  processStepCostLabel,
  processStepCostTitle,
  processIterationBadge,
  processLoopSenders,
  isProcessRunAtSignOff,
  processRunBadge,
  processRunCardView,
  hasIsolatedAttempts,
  verifyReviewStatus,
  processAttemptLeaf,
  processLeafReview,
  isProcessLeafOpenable,
  latestOpenableAttempt,
  type ProcessStatusTone,
  type ProcessNodeState,
  type ProcessRunCardView,
  type VerifyReviewStatus,
  type ProcessOpenLeaf,
} from './utils/processView'
// A step the run carried on past although it was never proven — "Accepted
// unchecked" in gold wherever a step's status shows, saying who accepted it.
export {
  isProcessEntryAcceptedUnchecked,
  processAcceptedByList,
  processAcceptedByWord,
  processEntryAcceptedUnchecked,
  processStepAcceptedUnchecked,
} from './utils/processAcceptedUnchecked'
export {
  PROCESS_ACCEPTED_BY,
  PROCESS_ACCEPTED_NEVER_PROVEN,
  PROCESS_ACCEPTED_UNCHECKED_COUNT,
  PROCESS_ACCEPTED_UNCHECKED_LABEL,
  PROCESS_ACCEPTED_UNCHECKED_NOTE,
  PROCESS_ACCEPTED_UNCHECKED_TONE,
} from './utils/processAcceptedUncheckedConstants'
export type {
  ProcessAcceptedEntry,
  ProcessAcceptedUncheckedView,
} from './utils/processAcceptedUncheckedTypes'
export type {
  ProcessNodeLook,
  ProcessNodeSummary,
  ProcessRunPersonEnding,
} from './utils/processViewTypes'
export {
  PROCESS_GATE_LOOP_NO_LIMIT,
  PROCESS_PARK_ASK_AGENT_COPY,
  PROCESS_GROUP_RUN_CHIP_GONE,
  PROCESS_GROUP_RUN_CHIP_LOADING,
  PROCESS_RUN_CHIP_GONE,
  PROCESS_RUN_CHIP_LOADING,
  PROCESS_RUN_PERSON_ENDING_VIEW,
  PROCESS_RUN_WORDS,
  PROCESS_REVIVE_COPY,
  PROCESS_SCOPE_BADGES,
  PROCESS_SCOPE_COPY,
  PROCESS_SEND_BACK_COPY,
  PROCESS_SPEND_CAP_TITLE,
  PROCESS_STOP_CONFIRM_COPY,
  PROCESS_CLOSE_UNMERGED_CONFIRM_COPY,
  PROCESS_SPEND_TITLE,
} from './utils/processViewConstants'
export {
  addAnswerFiles,
  answerTakesFiles,
  choiceTakesNote,
  parkAnswerOpensNote,
  parkDetailForNote,
  parkNoteCopy,
  parkNoteLimit,
  parkNoteRequired,
  parkNoteToSend,
  parkRecoveryDraft,
  requestProofChoices,
  toggleRequestedProof,
  waitingNoteCopy,
} from './utils/processParkNote'
// What a request for changes starts out requiring is settled once, in
// `thefactory-tools`, so the sign-off and an agent's request require the same.
export { requestChangesProofPreset, uiChangeScopeOf } from 'thefactory-tools/utils'
export {
  ACCEPT_DROPPED_NOTE_COPY,
  DECLINE_NOTE_COPY,
  DEFER_NOTE_COPY,
  ANSWER_FILES_CHOICES,
  ANSWER_FILES_COPY,
  ANSWER_FILES_MAX,
  PARK_NOTE_CANCEL,
  PARK_NOTE_CHOICES,
  PARK_NOTE_COPY,
  PARK_NOTE_COUNTER_FROM,
  PARK_NOTE_REQUIRED_CHOICES,
  PARK_NOTE_TOO_LONG,
  PARK_RECOVERY_DRAFT_COPY,
  REQUEST_PROOF_CHOICES,
  REQUEST_PROOF_HEADING,
  RETRY_NOTE_COPY,
  RETRY_OPTIONAL_NOTE_COPY,
  TRY_IT_PROOF_KIND,
  SEND_TO_DEVELOPER_NOTE_COPY,
  SEND_TO_DEVELOPER_UNCHECKED_NOTE_COPY,
  WAITING_NOTE_COPY,
} from './utils/processParkNoteConstants'
export {
  isResumeParkChoice,
  processWaitingDetails,
  processWaitingHeading,
  processWaitingTitleLine,
  processWaitingDelegatedView,
  processWaitingView,
} from './utils/processWaitingView'
export {
  WAITING_DELEGATED_DETAIL,
  WAITING_DELEGATED_HEADING,
  WAITING_DELEGATED_OPEN,
  WAITING_DELEGATING_HEADING,
} from './utils/processWaitingViewConstants'
export type {
  ProcessWaitingDelegatedView,
  ProcessWaitingDetail,
  ProcessWaitingRequestView,
  ProcessWaitingView,
} from './utils/processWaitingViewTypes'
export type {
  AnswerFilesSource,
  ParkNoteCopy,
  ParkNoteLimit,
  RequestProofChoice,
} from './utils/processParkNoteTypes'
export { useParkAnswers } from './hooks/useParkAnswers'
export {
  StopDrafts,
  useStopDraft,
  useStopDraftSent,
  useStopForm,
  useStopFormBack,
  useUnsentStopDraft,
  useUnsentWords,
} from './contexts/StopDraftsContext'
export { useParkNoteDraft } from './hooks/useParkNoteDraft'
export { useStopState } from './hooks/useStopState'
export { useSignOffDecision } from './hooks/useSignOffDecision'
export type { SignOffDecision, SignOffStep } from './hooks/useSignOffDecisionTypes'
export { useAskedAction } from './hooks/useAskedAction'
export {
  groupPlanLegStopKey,
  groupPlanStopKey,
  groupPlanStops,
  groupSignOffStopKey,
  groupSignOffStops,
  processGroupStopKey,
  processStopRef,
} from './utils/stopKey'
export type { GroupStops, StopRef } from './utils/stopKeyTypes'
export { STOP_DRAFT_COPY, STOP_FORM } from './utils/stopDraftConstants'
export { unsentStopLine } from './utils/stopDraft'
export type { StopDraftForm, StopPlace, UnsentStopDraft } from './utils/stopDraftTypes'
export { parkAddedNoteCopy, processAnswerNoteReach } from './utils/processAnswerNote'
export { ANSWER_NOTE_COPY } from './utils/processAnswerNoteConstants'
export type { ParkNoteReach } from './utils/processAnswerNoteTypes'
export type { ParkAnswerRow, UseParkAnswers } from './hooks/useParkAnswersTypes'
export {
  parkAnswerIsMinor,
  parkAnswerReopened,
  parkAnswerSubs,
  parkAnswersHeldReasons,
  parkAnswerRetryPickStart,
  parkAnswerTakesOptionalNote,
  parkOwnAnswerChoice,
  processParkAnswersView,
} from './utils/processParkAnswers'
export { partialProofOfChoices, partialProofView } from './utils/processPartialProofView'
export { PARTIAL_PROOF_COPY } from './utils/processPartialProofViewConstants'
export type { PartialProofView, ProofPointList } from './utils/processPartialProofViewTypes'
export {
  preExistingBreakBase,
  preExistingBreakOfChoices,
  preExistingBreakView,
} from './utils/processPreExistingBreakView'
export { PRE_EXISTING_BREAK_COPY } from './utils/processPreExistingBreakViewConstants'
export type { PreExistingBreakView } from './utils/processPreExistingBreakViewTypes'
export {
  signoffCanTry,
  signoffCarriedPlaced,
  signoffCarriedView,
} from './utils/processSignoffCarriedView'
export { SIGNOFF_CARRIED_COPY } from './utils/processSignoffCarriedViewConstants'
export type {
  SignoffCanTryInput,
  SignoffCarriedPlaced,
  SignoffCarriedRun,
  SignoffCarriedSection,
  SignoffCarriedView,
  SignoffLeftOutRow,
  SignoffPointsGroup,
} from './utils/processSignoffCarriedViewTypes'
export { RUN_DETAILS_COPY } from './utils/runDetailsConstants'
export {
  PARK_ANSWERS_COPY,
  PARK_MINOR_CHOICES,
  PARK_ANSWER_CONFIRM,
} from './utils/processParkAnswersConstants'
export type {
  ParkAnswerHolds,
  ParkAnswerOffer,
  ParkAnswerView,
  ParkAnswerKept,
  ParkAnswerOpened,
  ParkAnswerOpenedAt,
  ParkAnswersView,
} from './utils/processParkAnswersTypes'
export {
  optimisticAnsweredRun,
  optimisticMirrorRun,
  parkPendingAnswerKey,
  processAnswerPendingLine,
  processResumeAnswer,
  processRunAnswering,
  processRunRecordIsStale,
  processRunAnsweredDone,
  processRunShownWhileAnswering,
} from './utils/processRunAnswer'
export { PROCESS_ANSWER_PENDING_FALLBACK } from './utils/processRunAnswerConstants'
export {
  processHandFinishConfirm,
  processHandFinishFollowTip,
  processHandFinishPick,
  processHandFinishPickValue,
  processHandFinishProblem,
  processHandFinishStart,
  processHandFinishView,
} from './utils/processHandFinishView'
export { PROCESS_HAND_FINISH_COPY } from './utils/processHandFinishViewConstants'
export type {
  ProcessHandFinishDraft,
  ProcessHandFinishView,
  ProcessHandFinishWhole,
} from './utils/processHandFinishViewTypes'
export type {
  ProcessAnswerChoice,
  ProcessAnswerFrom,
  ProcessAnswerInFlight,
  ProcessRunAnswering,
} from './utils/processRunAnswerTypes'
export {
  processCirclingRecommendation,
  processCirclingView,
  processParkCirclingView,
  processStepCirclingView,
} from './utils/processCirclingView'
export * from './utils/processCirclingViewConstants'
export type { ProcessCirclingView } from './utils/processCirclingViewTypes'
export {
  isIntegratingApproval,
  processIntegrationBadge,
  processIntegrationChoices,
  processIntegrationView,
  processRunIntegrationModes,
  soleIntegrationMode,
} from './utils/processIntegration'
export {
  PROCESS_INTEGRATION_BADGE,
  PROCESS_INTEGRATION_BRING_IN,
  PROCESS_INTEGRATION_CANCEL,
  PROCESS_INTEGRATION_CHOOSER_HEAD,
  PROCESS_INTEGRATION_CHOOSER_NOTE,
  PROCESS_INTEGRATION_COMPARE_LINK,
  PROCESS_INTEGRATION_CONFLICT,
  PROCESS_INTEGRATION_DETAILS_HEAD,
  PROCESS_INTEGRATION_NEVER_TRIED,
  PROCESS_INTEGRATION_SHADOW,
  PROCESS_INTEGRATION_WAYLESS,
  PROCESS_INTEGRATION_PR_LINK,
  PROCESS_INTEGRATION_RETRY,
  PROCESS_INTEGRATION_RETRY_HEAD,
} from './utils/processIntegrationConstants'
export type {
  ProcessIntegrationChoice,
  ProcessIntegrationView,
} from './utils/processIntegrationTypes'
export {
  processIntegrationAccountLabel,
  processIntegrationFormPreview,
  processIntegrationFormWords,
  processIntegrationIdentityLabel,
} from './utils/processIntegrationForm'
// How approved work lands is settled once, in `thefactory-tools`, so the
// sign-off and the agent's approval card start from — and refuse — the same.
export {
  processIntegrationFormDecision,
  processIntegrationFormStart,
  processIntegrationModesOffered,
} from 'thefactory-tools/utils'
export {
  PROCESS_INTEGRATION_FORM_NO_ACCOUNT,
  PROCESS_INTEGRATION_FORM_NO_IDENTITY,
  PROCESS_INTEGRATION_FORM_NO_MESSAGE,
  PROCESS_INTEGRATION_FORM_NO_TITLE,
} from 'thefactory-tools/constants'
export {
  PROCESS_INTEGRATION_CHECK_MERGE,
  PROCESS_INTEGRATION_FORM_LABELS,
} from './utils/processIntegrationFormConstants'
export type { ProcessIntegrationForm, ProcessIntegrationFormResult } from 'thefactory-tools/types'
export type {
  ProcessIntegrationPreview,
  ProcessIntegrationPreviewEntry,
} from './utils/processIntegrationFormTypes'
export {
  useProcessIntegrationOptions,
  type UseProcessIntegrationOptions,
} from './hooks/useProcessIntegrationOptions'
export { useProcessRunChanges, type UseProcessRunChanges } from './hooks/useProcessRunChanges'
export {
  gitDiffChangeFile,
  processChangesChipLabel,
  processChangesSection,
  processChangesSummary,
} from './utils/processRunChanges'
export {
  PROCESS_CHANGES_FILES,
  PROCESS_CHANGES_TEXT,
  PROCESS_CHANGES_UNREADABLE,
} from './utils/processRunChangesConstants'
export type {
  GitChangeFile,
  ProcessChangeRow,
  ProcessChangesBody,
} from './utils/processRunChangesTypes'
export {
  baseBranchChoice,
  baseBranchChoiceView,
  baseBranchMetadata,
  groupBaseBranchMetadata,
} from './utils/processBaseBranch'
export {
  BASE_BRANCH_ASKED_MISSING,
  BASE_BRANCH_CURRENT_TAG,
  BASE_BRANCH_FOLLOWS_OPEN_RUN,
  BASE_BRANCH_LABEL,
  BASE_BRANCH_NOTE,
  BASE_BRANCH_OTHERS_HEADING,
} from './utils/processBaseBranchConstants'
export type {
  BaseBranchChoiceView,
  BaseBranchMetadata,
  BaseBranchRowView,
  GroupBaseBranchMetadata,
} from './utils/processBaseBranchTypes'
export { useAgentTypeSettings, type UseAgentTypeSettings } from './hooks/useAgentTypeSettings'
export { useCapabilitySettings, type UseCapabilitySettings } from './hooks/useCapabilitySettings'
export { capabilitySettingsView, signOffRecordingSettingRow } from './utils/capabilitySettings'
export type {
  CapabilityBadge,
  CapabilitySettingsInput,
  CapabilitySettingsOwner,
  CapabilitySettingsRow,
  CapabilitySettingsSection,
  CapabilitySettingsView,
} from './utils/capabilitySettingsTypes'
export {
  groupTicketsStoreFor,
  useGroupTickets,
  useGroupTicketStatuses,
  type TicketReviewKnown,
  type UseGroupTickets,
  type UseReviewPasteBox,
} from './hooks/useGroupTickets'
export { GroupTicketsStore } from './hooks/groupTicketsStore'
export { useGroupTicketPage, type UseGroupTicketPage } from './hooks/useGroupTicketPage'
export {
  GroupTicketOverviewStore,
  type GroupTicketOverviewSnapshot,
} from './hooks/groupTicketOverviewStore'
export {
  useGroupTicketTabsProposal,
  useGroupTicketTabsSettings,
  type UseGroupTicketTabsProposal,
  type UseGroupTicketTabsSettings,
} from './hooks/useGroupTicketTabsSettings'
export {
  GroupTicketTabsEditorStore,
  groupTicketTabsEditorStoreFor,
} from './hooks/groupTicketTabsEditorStore'
export {
  readGroupTicketOverview,
  readGroupTicketTabs,
  readSuggestedGroupTicketTabs,
  saveGroupTicketTabs,
} from './api/groupTicketTabsApi'
export {
  groupTicketRepliesView,
  groupTicketRowActions,
  groupTicketShownTab,
  groupTicketTabItems,
  groupTicketTabSummary,
  type GroupTicketActionFacts,
} from './utils/groupTicketTabs'
export {
  changeGroupTicketTabs,
  groupTicketTabsEditorView,
  groupTicketTabsSuggestionView,
} from './utils/groupTicketTabsEditor'
export { groupTicketPageView, groupTicketUpdateLinks } from './utils/groupTicketPage'
export {
  GROUP_TICKET_NEW_TAB,
  GROUP_TICKET_SIDE_LABELS,
  GROUP_TICKET_STATUS_CATEGORIES,
  GROUP_TICKET_STATUS_CATEGORY_LABELS,
  GROUP_TICKET_TAB_ACTION_LABELS,
  GROUP_TICKET_TAB_ACTIONS,
  GROUP_TICKET_TAB_ROW_TEXT,
  GROUP_TICKET_TAB_SPRINT_LABELS,
  GROUP_TICKET_TAB_SPRINTS,
  GROUP_TICKET_TABS_MAX,
  GROUP_TICKET_TABS_TEXT,
} from './utils/groupTicketTabConstants'
export type {
  GroupTicketReplies,
  GroupTicketRepliesView,
  GroupTicketSide,
  GroupTicketStatusCategory,
  GroupTicketTab,
  GroupTicketTabAction,
  GroupTicketTabEditorRow,
  GroupTicketTabItem,
  GroupTicketTabs,
  GroupTicketTabsChange,
  GroupTicketTabsEditorState,
  GroupTicketTabsEditorView,
  GroupTicketTabsSuggestedRow,
  GroupTicketTabsSuggestion,
  GroupTicketTabsSuggestionState,
  GroupTicketTabsSuggestionView,
  GroupTicketTabSideView,
  GroupTicketTabSprint,
  GroupTicketToneLabel,
} from './utils/groupTicketTabTypes'
export {
  GROUP_TICKET_PAGE_DEFAULT_LAYOUT,
  GROUP_TICKET_PAGE_LAYOUT_LABELS,
  GROUP_TICKET_PAGE_LAYOUTS,
  GROUP_TICKET_PAGE_TEXT,
  GROUP_TICKET_PART_FAILED,
  GROUP_TICKET_PR_CHECKS_VIEW,
  GROUP_TICKET_PR_STATE_VIEW,
  GROUP_TICKET_TABS_DEFAULT_LAYOUT,
  GROUP_TICKET_TABS_LAYOUT_LABELS,
  GROUP_TICKET_TABS_LAYOUTS,
  GROUP_TICKET_UPDATE_STATE_VIEW,
} from './utils/groupTicketPageConstants'
export type {
  GroupTicketChatView,
  GroupTicketFact,
  GroupTicketGroupStory,
  GroupTicketOverview,
  GroupTicketOverviewPart,
  GroupTicketPageLayout,
  GroupTicketPageState,
  GroupTicketPageView,
  GroupTicketPullRequest,
  GroupTicketPullRequestView,
  GroupTicketReviewRound,
  GroupTicketReviewRun,
  GroupTicketRoundView,
  GroupTicketRunView,
  GroupTicketSprint,
  GroupTicketTabsLayout,
  GroupTicketUpdate,
  GroupTicketUpdateView,
} from './utils/groupTicketPageTypes'
export {
  groupRunStartedWords,
  groupStoryTicketChips,
  chatContextTickets,
  groupStoryTicketRefs,
  groupTicketSectionRows,
  groupTicketStatuses,
  groupTicketsView,
  reviewOpenTicketKeys,
  ticketReviewStage,
  ticketChipView,
  ticketRefChipView,
  ticketLink,
  ticketMoveDecisionsOf,
  ticketMoveField,
  ticketMoveFields,
} from './utils/groupTickets'
export {
  GROUP_TICKETS_DEFAULT_LAYOUT,
  GROUP_TICKETS_LAYOUT_LABELS,
  GROUP_TICKETS_LAYOUTS,
  GROUP_TICKETS_TEXT,
  REVIEWED_VERDICT_WORDS,
  TICKET_CHIP_DEFAULT_LAYOUT,
  TICKET_CHIP_LAYOUT_LABELS,
  TICKET_CHIP_LAYOUTS,
  TICKET_MOVE_DEFAULT_LAYOUT,
  TICKET_MOVE_LAYOUT_LABELS,
  TICKET_MOVE_LAYOUTS,
  TICKET_MOVE_TEXT,
} from './utils/groupTicketConstants'
export type {
  GroupRunStartedWords,
  GroupTicket,
  GroupTicketAction,
  GroupTicketList,
  GroupTicketListName,
  GroupTicketReviewNews,
  GroupTicketRoundSummary,
  GroupTicketReviewStage,
  GroupTicketRow,
  GroupTicketRowGroup,
  GroupTicketRowGroupId,
  GroupTicketSearch,
  GroupTicketSection,
  GroupTicketSectionView,
  GroupTicketTabsRead,
  GroupTicketsLayout,
  GroupTicketsQuery,
  GroupTicketsShown,
  GroupTicketsState,
  GroupTicketsView,
  TicketChipLayout,
  TicketChipView,
  TicketLaunchMove,
  TicketMoveDecision,
  TicketMoveFieldView,
  TicketMoveLayout,
  TicketMoveOutcome,
  TicketPlanBody,
  TicketPlanStarted,
} from './utils/groupTicketTypes'
export {
  closeColleagueReview,
  dropColleagueReviewFinding,
  listColleagueReviews,
  markColleagueReviewWaitingGiven,
  readColleagueReview,
  startColleagueReview,
} from './api/colleagueReviewApi'
export { useColleagueReview, type UseColleagueReview } from './hooks/useColleagueReview'
export {
  useColleagueReviewClose,
  type UseColleagueReviewClose,
} from './hooks/useColleagueReviewClose'
export {
  reviewCloseBody,
  reviewCloseConfirmView,
  reviewCloseView,
  reviewClosedLine,
} from './utils/colleagueReviewClose'
export {
  REVIEW_CLOSE_DEFAULT_OUTCOME,
  REVIEW_CLOSE_NOTE_MAX_CHARS,
  REVIEW_CLOSE_OUTCOMES,
  REVIEW_CLOSE_TEXT,
} from './utils/colleagueReviewCloseConstants'
export type {
  ReviewCloseAnswer,
  ReviewCloseBody,
  ReviewCloseConfirmView,
  ReviewCloseContext,
  ReviewCloseInput,
  ReviewCloseOutcomeView,
  ReviewCloseView,
} from './utils/colleagueReviewCloseTypes'
export { useColleagueReviewCall, type UseColleagueReviewCall } from './hooks/useColleagueReviewCall'
export {
  ColleagueReviewStore,
  colleagueReviewKey,
  type ColleagueReviewSnapshot,
} from './hooks/colleagueReviewStore'
export {
  colleagueReviewCallKey,
  colleagueReviewCallRefusal,
  colleagueReviewCallRound,
  colleagueReviewCardView,
  colleagueReviewToolOf,
  reviewRecordingViews,
  reviewReplyToPost,
  reviewRoundView,
} from './utils/colleagueReviewCard'
export {
  COLLEAGUE_REVIEW_CARD_DEFAULT_LAYOUT,
  COLLEAGUE_REVIEW_CARD_LAYOUT_LABELS,
  COLLEAGUE_REVIEW_CARD_LAYOUTS,
  COLLEAGUE_REVIEW_CARD_TEXT,
  REVIEW_FINDING_GROUP_LABELS,
  REVIEW_FINDING_KIND_LABELS,
  REVIEW_FINDING_STATE_VIEW,
  REVIEW_VERDICT_VIEW,
  REVIEW_WAITING_STATE_VIEW,
} from './utils/colleagueReviewCardConstants'
export type {
  ColleagueReviewCardInput,
  ColleagueReviewCardLayout,
  ColleagueReviewCardView,
  ColleagueReviewTool,
  ReviewFindingGroupId,
  ReviewFindingGroupView,
  ReviewFindingView,
  ReviewPendingActions,
  ReviewRecordingView,
  ReviewRoundView,
  ReviewWaitingOnView,
} from './utils/colleagueReviewCardTypes'
export {
  reviewBoxAfterFailure,
  reviewBoxOf,
  reviewBoxProblem,
  reviewBoxSlackFiles,
  reviewBoxStartLabel,
  reviewBoxWithOffer,
  reviewChatContext,
  reviewDraftProblem,
  reviewOfChat,
  reviewStartBody,
  reviewStartedDestination,
  reviewStartLabel,
  reviewStartMissingFiles,
  reviewStartMode,
  withReviewFiles,
} from './utils/colleagueReviewStart'
export {
  COLLEAGUE_REVIEW_FILES_MAX,
  COLLEAGUE_REVIEW_MODES,
  COLLEAGUE_REVIEW_TEXT_MAX_CHARS,
  COLLEAGUE_REVIEW_TOPIC_PREFIX,
  COLLEAGUE_REVIEWS_EVENT,
  REVIEW_START_TEXT,
} from './utils/colleagueReviewStartConstants'
export type {
  ColleagueReviewMode,
  ColleagueReviewStartBody,
  ColleagueReviewStarted,
  ColleagueReviewStartedInline,
  ColleagueReviewStartedInRun,
  ReviewStartedDestination,
  ReviewBoxOffer,
  ReviewBoxSlackFile,
  ReviewDraft,
  ReviewDraftFile,
  ReviewFileUpload,
  ReviewPasteBox,
  ReviewStartOutcome,
  ReviewStartPhase,
} from './utils/colleagueReviewStartTypes'
export {
  clearColleagueReviewThread,
  dismissReviewOffer,
  listTicketReviewOffers,
  postColleagueReviewReply,
  readColleagueReviewChecks,
  readColleagueReviewSource,
  setColleagueReviewCheckRequired,
  setColleagueReviewSettings,
  watchColleagueReviewThread,
} from './api/colleagueReviewSourceApi'
export { ColleagueReviewSourceStore } from './hooks/colleagueReviewSourceStore'
export { ReviewMergeChecksStore } from './hooks/reviewMergeChecksStore'
export { readColleagueReviewMerge, startColleagueReviewMerge } from './api/colleagueReviewMergeApi'
export { ColleagueReviewMergeStore } from './hooks/colleagueReviewMergeStore'
export {
  colleagueReviewMergeStoreFor,
  useColleagueReviewMerge,
  type UseColleagueReviewMerge,
} from './hooks/useColleagueReviewMerge'
export {
  reviewCardMerge,
  reviewMergePullRequests,
  reviewMergeStartBody,
  reviewMergeProgressLine,
  reviewMergeView,
} from './utils/colleagueReviewMerge'
export {
  REVIEW_MERGE_PR_VIEW,
  REVIEW_MERGE_STATE_VIEW,
  REVIEW_MERGE_TEXT,
} from './utils/colleagueReviewMergeConstants'
export type {
  ReviewCardMerge,
  ReviewMergeJob,
  ReviewMergePullRequest,
  ReviewMergePullRequestState,
  ReviewMergeRowView,
  ReviewMergeSnapshot,
  ReviewMergeStart,
  ReviewMergeTicketMove,
  ReviewMergeView,
  ReviewMergeViewInput,
} from './utils/colleagueReviewMergeTypes'
export {
  colleagueReviewDecisionDraft,
  inlineReviewDecisionActions,
  isColleagueReviewDecisionGrant,
  isProcessActionsGate,
  reviewDecisionDecidedLine,
  reviewDecisionMetadata,
  reviewDecisionPullRequests,
  reviewDecisionProblem,
  reviewDecisionVerdict,
  reviewGateAnswer,
  reviewGateResumeBody,
  runReviewDecisionActions,
} from './utils/colleagueReviewDecision'
export {
  answerDecisionCardWithNote,
  composerAnswerHandBack,
  composerAnswerNote,
  composerClearsOnSend,
  composerMessageRoute,
  composerRunIdOfChat,
  reviewDecisionNoteMetadata,
  reviewGateNoteAnswer,
  type ComposerReviewRun,
} from './utils/composerAnswer'
export { COMPOSER_ANSWER_FILES_LABEL, COMPOSER_ANSWER_TEXT } from './utils/composerAnswerConstants'
export type { ComposerDraftPart, ComposerMessageRoute } from './utils/composerAnswerTypes'
export {
  ASK_COLLEAGUE_REVIEW_DECISION_TOOL_NAME,
  INLINE_REVIEW_DECISION_ACTIONS,
  REVIEW_DECISION_APPROVE_AND_MERGE,
  REVIEW_DECISION_KEEP_REVIEWING,
  REVIEW_DECISION_LABELS,
  REVIEW_DECISION_SEND_REPLY,
  REVIEW_DECISION_STOP,
  REVIEW_DECISION_TEXT,
} from './utils/colleagueReviewDecisionConstants'
export type {
  ReviewDecisionAction,
  ReviewDecisionArgs,
  ReviewDecisionVerdict,
  ReviewGateAnswer,
} from './utils/colleagueReviewDecisionTypes'
export {
  diffFiles,
  diffLineKinds,
  isReviewPushApproval,
  reviewBranchRow,
  reviewBranchUpdatesOf,
  reviewBranchStopRows,
  reviewPushApprovalIntro,
  reviewPushApprovalRows,
  reviewRunRound,
} from './utils/colleagueReviewBranchUpdates'
export {
  REVIEW_BRANCH_STATE_VIEW,
  REVIEW_BRANCH_UPDATES_INPUT_KEY,
  REVIEW_PUSH_APPROVAL_STEP_ID,
  REVIEW_UPDATE_BRANCHES_STEP_ID,
  REVIEW_PUSH_COPY,
} from './utils/colleagueReviewBranchUpdatesConstants'
export type {
  ColleagueReviewBranchCheck,
  ColleagueReviewBranchCheckRow,
  ColleagueReviewBranchRow,
  ColleagueReviewBranchState,
  ColleagueReviewBranchUpdate,
} from './utils/colleagueReviewBranchUpdatesTypes'
export { isOutsideWaitPending, processOutsideWaitView } from './utils/processOutsideWait'
export {
  PROCESS_OUTSIDE_PREVIEW_LINES,
  PROCESS_OUTSIDE_WAIT_COPY,
} from './utils/processOutsideWaitConstants'
export type { ProcessOutsideWaitView } from './utils/processOutsideWaitTypes'
export { processActionError } from './utils/processActionError'
export { processRunAcceptRequest } from './utils/processRunAcceptRequest'
export { useProcessRunNeedLookup } from './hooks/useProcessRunNeedLookup'
export { formatWaitedFor, processGroupLegWaitingOnYou } from './utils/processGroupLegWaiting'
export { PROCESS_GROUP_LEG_WAITING_ON_YOU } from './utils/processGroupLegWaitingConstants'
export { processStopCauseRequestId, processStopCauseView } from './utils/processStopCause'
export {
  PROCESS_STOP_CAUSE_COPY,
  PROCESS_STOP_CAUSE_SENDING,
} from './utils/processStopCauseConstants'
export type {
  ProcessStopCauseInput,
  ProcessStopCauseMoveView,
  ProcessStopCausePending,
  ProcessStopCauseRequestRow,
  ProcessStopCauseTaken,
  ProcessStopCauseView,
} from './utils/processStopCauseTypes'
export {
  groupSignOffWaitLine,
  isProcessParkWaitingElsewhere,
  isProcessRunWaitingOnWork,
  processGroupLegWaitLine,
  processPlannedWaitView,
  processRunWaitLine,
  processRunWaitView,
  processRunWaitingLine,
  processWaitActionBody,
  processWaitConfirmView,
  withPendingWaitAction,
} from './utils/processRunWait'
export { PROCESS_RUN_WAIT_COPY, PROCESS_WAIT_ACTION_LABELS } from './utils/processRunWaitConstants'
export type {
  GroupSignOffRepoWait,
  ProcessRunWaitActionView,
  ProcessRunWaitEntryView,
  ProcessRunWaitState,
  ProcessRunWaitView,
  ProcessWaitConfirmView,
  ProcessWaitPending,
} from './utils/processRunWaitTypes'
export {
  addProcessWaitForDraft,
  launchLegWaitsForMetadata,
  launchWaitsForMetadata,
  processProposalWaitLine,
  processWaitForDraftRows,
  processWaitForDraftsOf,
  processWaitForDraftsProblem,
  processWaitForOfDraft,
  processWaitForTargetKind,
  processWaitsForOfDrafts,
  removeProcessWaitForDraft,
  updateProcessWaitForDraft,
} from './utils/processWaitForDraft'
export { PROCESS_WAIT_FOR_LAUNCH_COPY } from './utils/processWaitForDraftConstants'
export type {
  LaunchLegWaitsForMetadata,
  LaunchWaitsForMetadata,
  ProcessWaitForDraft,
  ProcessWaitForDraftRow,
  ProcessWaitForDrafts,
} from './utils/processWaitForDraftTypes'
export {
  colleagueReviewSourceStoreFor,
  useColleagueReviewSource,
  useReviewOfferCount,
  type UseColleagueReviewSource,
} from './hooks/useColleagueReviewSource'
export { useGroupSlackSettings, type UseGroupSlackSettings } from './hooks/useGroupSlackSettings'
export {
  useSlackThreadKnowledge,
  type UseSlackThreadKnowledge,
} from './hooks/useSlackThreadKnowledge'
export {
  slackThreadKnowledgeBody,
  slackThreadKnowledgeView,
  slackThreadLinkProblem,
  slackThreadProjects,
  slackThreadStartLink,
} from './utils/slackThreadKnowledge'
export type {
  SlackThreadAction,
  SlackThreadKnowledgeBody,
  SlackThreadKnowledgeInput,
  SlackThreadKnowledgeState,
  SlackThreadKnowledgeView,
  SlackThreadProject,
  SlackThreadSave,
  SlackThreadSaved,
  SlackThreadSavedView,
  SlackThreadSaveFailure,
} from './utils/slackThreadKnowledgeTypes'
export {
  useBackgroundJob,
  useBackgroundJobRow,
  type UseBackgroundJob,
  type UseBackgroundJobRow,
} from './hooks/useBackgroundJob'
export { BackgroundJobsStore } from './hooks/backgroundJobsStore'
export { cancelRunningBackgroundJob, readBackgroundJobs } from './api/backgroundJobsApi'
export {
  backgroundJobEndedByOf,
  backgroundJobIconOf,
  backgroundJobOfToolRow,
  backgroundJobOwnerKeyOf,
  backgroundJobRowView,
  endsInSpan,
  reportedBackgroundJobOf,
} from './utils/backgroundJobRow'
export {
  BACKGROUND_JOB_DEFAULT_CANCEL_REASON,
  BACKGROUND_JOB_DEFAULT_LINE_LAYOUT,
  BACKGROUND_JOB_LINE_LAYOUT_LABELS,
  BACKGROUND_JOB_LINE_LAYOUTS,
  BACKGROUND_JOB_TEXT,
  BACKGROUND_JOB_TICK_MS,
  BACKGROUND_JOB_UNKNOWN_ENTRY,
  BACKGROUND_JOBS_POLL_MS,
} from './utils/backgroundJobRowConstants'
export type {
  BackgroundJobCancelOutcome,
  BackgroundJobCancelState,
  BackgroundJobEndedTone,
  BackgroundJobEntry,
  BackgroundJobLineLayout,
  BackgroundJobOwnerKey,
  BackgroundJobRowState,
  BackgroundJobRowView,
  BackgroundJobView,
  ReportedBackgroundJob,
} from './utils/backgroundJobRowTypes'
export { useReviewMergeChecks, type UseReviewMergeChecks } from './hooks/useReviewMergeChecks'
export {
  reviewCheckChangeNeeded,
  reviewMergeChecksShown,
  reviewMergeChecksView,
} from './utils/reviewMergeChecks'
export { REVIEW_MERGE_CHECKS_TEXT } from './utils/reviewMergeChecksConstants'
export type {
  ReviewCheckRequirement,
  ReviewMergeCheckView,
  ReviewMergeChecks,
  ReviewMergeChecksRepositoryView,
  ReviewMergeChecksSnapshot,
  ReviewMergeChecksView,
} from './utils/reviewMergeChecksTypes'
export {
  listRecordingSites,
  startRecordingSiteSignIn,
  type RecordingSiteSignIn,
} from './api/recordingSitesApi'
export { RecordingSitesStore } from './hooks/recordingSitesStore'
export { SIGN_IN_SESSION_ROUTES, sendSignInReturn } from './api/signInSessionsApi'
export { SignInSessionsStore } from './hooks/signInSessionsStore'
export { useSignInReturn } from './hooks/useSignInReturn'
export {
  signInSessionsStoreFor,
  useSignInBrowser,
  useSignInPageOpener,
  useSignInSession,
  type UseSignInBrowser,
  type UseSignInBrowserOptions,
  type UseSignInSession,
} from './hooks/useSignInSession'
export {
  pastedAddressOf,
  signInBrowserApi,
  signInBrowserSessionOf,
  signInEndedNotice,
  signInPageOf,
  signInReturnCloses,
  signInReturnOf,
  signInSessionChangeOf,
  signInSessionView,
  signInTabFate,
} from './utils/signInSession'
export {
  SIGN_IN_BROWSER_CONTEXT,
  SIGN_IN_PAGE_LINK,
  SIGN_IN_RETURN_PATHS,
  SIGN_IN_RETURN_TEXT,
  SIGN_IN_SESSIONS_EVENT,
  SIGN_IN_SESSION_TEXT,
  SIGN_IN_STREAM_SCOPE,
} from './utils/signInSessionConstants'
export type {
  SignInFallbackView,
  SignInPage,
  SignInPageOpener,
  SignInPageTab,
  SignInReturnOutcome,
  SignInReturnState,
  SignInSessionInputView,
  SignInSessionView,
  SignInSessionsApi,
  SignInSessionsSnapshot,
} from './utils/signInSessionTypes'
export { linkedTextParts } from './utils/linkedTextUtils'
export type { LinkedTextPart } from './utils/linkedTextTypes'
export { cliLoginCheckBusy, cliLoginChecksAfter, cliPlanNotRead } from './utils/cliLoginCheckUtils'
export {
  CLI_LOGIN_CHECK_TEXT,
  CLI_PLAN_READ_WAIT_MS,
  CLI_PLAN_USAGE_READ_EVENT,
  CLI_SUBSCRIPTION_WINDOWS_CHANGED_EVENT,
} from './utils/cliLoginCheckConstants'
export type {
  CliLoginCheck,
  CliLoginCheckChange,
  CliPlanNotRead,
  CliPlanNotReadOutcome,
  CliPlanUsageReadEvent,
} from './utils/cliLoginCheckTypes'
export { useRecordingSites, type UseRecordingSites } from './hooks/useRecordingSites'
export { githubSignInActions } from './api/githubSignInApi'
export { GithubSignInStore } from './hooks/githubSignInStore'
export { useGithubSignIn, type UseGithubSignIn } from './hooks/useGithubSignIn'
export { GITHUB_SIGN_IN_TEXT } from './utils/githubSignInConstants'
export type {
  GithubSignInActions,
  GithubSignInPurpose,
  GithubSignInState,
} from './utils/githubSignInTypes'
export { useMcpServerSignIn, type UseMcpServerSignIn } from './hooks/useMcpServerSignIn'
export {
  recordingSignInAskable,
  recordingSiteChangeOf,
  recordingSitesShown,
  recordingSitesView,
  recordingSitesWith,
} from './utils/recordingSites'
export {
  RECORDING_SIGN_IN_KIND,
  RECORDING_SITE_STATE_VIEW,
  RECORDING_SITES_EVENT,
  RECORDING_SITES_TEXT,
} from './utils/recordingSitesConstants'
export type {
  RecordingSiteRowState,
  RecordingSiteRowView,
  RecordingSitesSnapshot,
  RecordingSitesView,
} from './utils/recordingSitesTypes'
export {
  parseTicketStatuses,
  reviewBoxOfferLine,
  reviewOfferRowView,
  reviewSettingsChangeNeeded,
  reviewSettingsShown,
  reviewSettingsView,
  reviewSourceShown,
  reviewThreadView,
  reviewThreadWorks,
  slackClientIdProblem,
  slackConnectionView,
  slackMessageLink,
  slackOAuthRedirectUrl,
  slackReviewSettingsView,
  slackConnectionSignInBody,
  slackSignInBody,
  slackWatchLinkProblem,
  startReactionName,
  ticketStatusesText,
  waitingReviewOffers,
} from './utils/colleagueReviewSource'
export {
  DEFAULT_BACKEND_ORIGIN,
  REVIEW_OFFER_DEFAULT_LAYOUT,
  REVIEW_OFFER_LAYOUT_LABELS,
  REVIEW_OFFER_LAYOUTS,
  REVIEW_OFFER_TEXT,
  REVIEW_OFFERS_CHANNEL,
  REVIEW_POST_TEXT,
  SLACK_CONNECTION_NAME,
  SLACK_OAUTH_CALLBACK_PATH,
  SLACK_PROVIDER,
  SLACK_SETTINGS_DEFAULT_LAYOUT,
  SLACK_SETTINGS_LAYOUT_LABELS,
  SLACK_SETTINGS_LAYOUTS,
  SLACK_SETTINGS_TEXT,
  SLACK_THREAD_KNOWLEDGE_TEXT,
} from './utils/colleagueReviewSourceConstants'
export { clockTime, reviewReadHealthView } from './utils/reviewSourceHealth'
export type {
  ReviewOffer,
  ReviewOfferLayout,
  ReviewOfferRowView,
  ReviewReadHealthView,
  ReviewReplyPost,
  ReviewReplyPostView,
  ReviewReplyToPost,
  ReviewSettingsChange,
  ReviewSettingsView,
  ReviewSourceConnection,
  ReviewSourceHealth,
  ReviewSourcePending,
  ReviewSourcePoll,
  ReviewSourceSettings,
  ReviewSourceSnapshot,
  ReviewSourceStatus,
  ReviewThreadView,
  ReviewThreadWatch,
  SlackConnectionEntry,
  SlackConnectionView,
  SlackReviewSettingsInput,
  SlackReviewSettingsState,
  SlackReviewSettingsView,
  SlackSettingsLayout,
  TicketReviewOffer,
} from './utils/colleagueReviewSourceTypes'
// "Add a repo" on a group run's page.
export { useGroupRunAddLeg, type UseGroupRunAddLeg } from './hooks/useGroupRunAddLeg'
export {
  groupRunAddLegBody,
  groupRunAddLegButton,
  groupRunAddLegView,
} from './utils/groupRunAddLeg'
export {
  GROUP_RUN_ADD_LEG_FROM_GROUP_STORY,
  GROUP_RUN_ADD_LEG_NO_AFTER,
  GROUP_RUN_ADD_LEG_TEXT,
} from './utils/groupRunAddLegConstants'
export type {
  GroupRunAddLegButtonView,
  GroupRunAddLegDraft,
  GroupRunAddLegInput,
  GroupRunAddLegOption,
  GroupRunAddLegView,
} from './utils/groupRunAddLegTypes'
export { useGroupSignOff, type UseGroupSignOff } from './hooks/useGroupSignOff'
export { useGroupSignOffDemo, type UseGroupSignOffDemo } from './hooks/useGroupSignOffDemo'
export { GroupSignOffDemoStore } from './hooks/groupSignOffDemoStore'
export {
  groupSignOffDemoAsked,
  groupSignOffDemoDraft,
  groupSignOffDemoRebuilding,
  groupSignOffDemoScreen,
  groupSignOffDemoStopped,
} from './utils/groupSignOffDemo'
export { GROUP_SIGN_OFF_DEMO_TEXT } from './utils/groupSignOffDemoConstants'
export type {
  GroupSignOffDemoData,
  GroupSignOffDemoDraft,
  GroupSignOffDemoPhase,
  GroupSignOffDemoRepo,
  GroupSignOffDemoRow,
  GroupSignOffDemoScreen,
  GroupSignOffDemoState,
} from './utils/groupSignOffDemoTypes'
export { useRunSignOffOutputs, type UseRunSignOffOutputs } from './hooks/useRunSignOffOutputs'
export { evidenceDataUri } from './hooks/evidenceImageLoader'
export {
  groupSignOffAnswers,
  groupSignOffPending,
  groupSignOffPhase,
  groupSignOffRepoRowsPlace,
  groupSignOffScreen,
  signOffOutputChips,
  signOffOutputSegments,
  signOffSectionKey,
} from './utils/groupSignOff'
export {
  draftsWithRecordingLink,
  fillManagedRecordingBlock,
  groupRecordingLoomText,
  groupSignOffRecording,
  recordingSaveRewritesDrafts,
} from './utils/groupRecording'
export { isHeldForGroupSignOff } from './utils/groupSignOffHold'
export {
  GROUP_HANDOFF_MERGE_TEXT,
  GROUP_REVIEW_HANDOFF_TEXT,
  GROUP_SIGN_OFF_COMPLETE_TEXT,
  GROUP_SIGN_OFF_DEFAULT_LAYOUT,
  GROUP_SIGN_OFF_LAYOUT_LABELS,
  GROUP_SIGN_OFF_LAYOUTS,
  GROUP_SIGN_OFF_SUBMITTED_DEFAULT_LAYOUT,
  GROUP_SIGN_OFF_SUBMITTED_LAYOUT_LABELS,
  GROUP_SIGN_OFF_SUBMITTED_LAYOUTS,
  GROUP_SIGN_OFF_TEXT,
  SIGN_OFF_OUTPUT_DEFAULT_LAYOUT,
  SIGN_OFF_OUTPUT_LAYOUT_LABELS,
  SIGN_OFF_OUTPUT_LAYOUTS,
  SIGN_OFF_OUTPUT_TEXT,
} from './utils/groupSignOffConstants'
export type {
  GroupReviewHandoffAction,
  GroupReviewHandoffView,
  GroupSignOffAttachment,
  GroupSignOffComplete,
  GroupSignOffData,
  GroupSignOffDecision,
  GroupSignOffLayout,
  GroupSignOffMergeMyself,
  GroupSignOffRepoRowsPlace,
  GroupSignOffLink,
  GroupSignOffPhase,
  GroupSignOffPullRequest,
  GroupSignOffRecordingExtra,
  GroupSignOffRecordingScript,
  GroupSignOffRecordingScriptItem,
  GroupSignOffRecordingVideo,
  GroupSignOffRecordingView,
  GroupSignOffPullRequestState,
  GroupSignOffRepo,
  GroupSignOffRepoRow,
  GroupSignOffScreen,
  GroupSignOffState,
  GroupSignOffSubmittedLayout,
  SignOffOutputActions,
  SignOffOutputChipView,
  SignOffOutputDocument,
  SignOffOutputTestsView,
  SignOffOutputDraft,
  SignOffOutputDraftView,
  SignOffOutputLayout,
  SignOffOutputPanelView,
  SignOffOutputSectionView,
  SignOffOutputsData,
  SignOffOutputsHeld,
  SignOffOutputsState,
  SignOffTextSegment,
} from './utils/groupSignOffTypes'
export {
  signOffApproveHolds,
  signOffBaseRowBesideAnswers,
  signOffBaseStandingRow,
} from './utils/signOffBaseStanding'
export {
  SIGN_OFF_APPROVE_HELD,
  SIGN_OFF_BASE_STANDING_COPY,
  SIGN_OFF_BASE_STANDING_TONES,
  SIGN_OFF_PUSHED_COPY,
} from './utils/signOffBaseStandingConstants'
export type {
  SignOffBaseStanding,
  SignOffBaseStandingFacts,
  SignOffBaseStandingRow,
  SignOffBaseStandingSource,
  SignOffBringInBase,
  SignOffProofBaseRow,
  SignOffPushedRow,
  SignOffRepoBaseStanding,
} from './utils/signOffBaseStandingTypes'
export { useRunWalkthrough, type UseRunWalkthrough } from './hooks/useRunWalkthrough'
export { loomLinkProblem, loomWalkthroughView } from './utils/runWalkthrough'
export {
  LOOM_WALKTHROUGH_DEFAULT_LAYOUT,
  LOOM_WALKTHROUGH_LAYOUT_LABELS,
  LOOM_WALKTHROUGH_LAYOUTS,
  LOOM_WALKTHROUGH_TEXT,
} from './utils/runWalkthroughConstants'
export type {
  LoomWalkthroughActions,
  LoomWalkthroughLayout,
  LoomWalkthroughRow,
  LoomWalkthroughView,
  RunWalkthroughItem,
  RunWalkthroughRead,
  RunWalkthroughSending,
  RunWalkthroughState,
} from './utils/runWalkthroughTypes'
export { useMcpServers, type UseMcpServers } from './hooks/useMcpServers'
export {
  mcpServerClientDraftOf,
  mcpServerClientDraftProblem,
  mcpServerClientInputOf,
  mcpServerClientLine,
  mcpServerClientToSend,
  mcpServerDraftProblem,
  mcpServerHost,
  mcpServerRedirectProblem,
  mcpServerInputOf,
  mcpServerOwnerUsedIn,
  mcpServerOwnRows,
  mcpServersIntro,
  mcpServerViews,
  mcpToolsSummary,
} from './utils/mcpServers'
export {
  MCP_SERVER_ACTIONS,
  MCP_SERVER_ASKS_TAG,
  MCP_SERVER_AUTH_HINTS,
  MCP_SERVER_AUTH_LABELS,
  MCP_SERVER_AUTH_ORDER,
  MCP_SERVER_CLIENT_TEXT,
  MCP_SERVER_EMPTY_DRAFT,
  MCP_SERVER_FIELD_LABELS,
  MCP_SERVER_NAME_HINT,
  MCP_SERVER_NAME_PLACEHOLDER,
  MCP_SERVER_ONLY_READS_HINT,
  MCP_SERVER_ONLY_READS_LABEL,
  MCP_SERVER_REMOVE_CONFIRM,
  MCP_SERVER_TOKEN_HINT,
  MCP_SERVER_TOKEN_SAVED_HINT,
  MCP_SERVER_TOOLS_HEADING,
  MCP_SERVER_TOOLS_HINT,
  MCP_SERVER_URL_PLACEHOLDER,
  MCP_SERVERS_DEFAULT_LAYOUT,
  MCP_SERVERS_HEADING,
  MCP_SERVERS_LAYOUT_LABELS,
  MCP_SERVERS_LAYOUTS,
  MCP_SERVERS_LOADING,
  MCP_SERVERS_NONE_YET,
} from './utils/mcpServersConstants'
export type {
  McpServerAccess,
  McpServerAuthType,
  McpServerClient,
  McpServerClientDraft,
  McpServerClientInput,
  McpServerDraft,
  McpServerEdit,
  McpServerSignIn,
  McpServerSignIns,
  McpServerInput,
  McpServerOwner,
  McpServerRow,
  McpServersLayout,
  McpServerStanding,
  McpServerStatus,
  McpServerStatusTone,
  McpServerTestResult,
  McpServerView,
  McpToolView,
} from './utils/mcpServersTypes'
export {
  agentTypeDraftOf,
  agentTypeDraftProblem,
  agentTypeSaveRequest,
  agentTypeSettingsView,
  agentTypeSlotsWith,
} from './utils/agentTypeSettings'
export {
  AGENT_TYPE_ACTIONS,
  AGENT_TYPE_BUILTINS_HEADING,
  AGENT_TYPE_DRAFT_PROBLEMS,
  AGENT_TYPE_FIELD_HINTS,
  AGENT_TYPE_FIELD_LABELS,
  AGENT_TYPE_INHERITED_HEADING,
  AGENT_TYPE_NONE_YET,
  AGENT_TYPE_OWN_HEADING,
  AGENT_TYPE_PROVING_ROLES,
  AGENT_TYPE_REMOVE_CONFIRM,
  AGENT_TYPE_SETTINGS_GROUP_INTRO,
  AGENT_TYPE_SETTINGS_HEADING,
  AGENT_TYPE_SETTINGS_PROJECT_INTRO,
  AGENT_TYPE_SLOT_DEFAULTS_HEADING,
  AGENT_TYPE_SLOT_DEFAULTS_NOTE,
} from './utils/agentTypeSettingsConstants'
export type {
  AgentTypeDraft,
  AgentTypeOwner,
  AgentTypeRowView,
  AgentTypeSaveRequest,
  AgentTypeSettingsData,
  AgentTypeSettingsView,
  AgentTypeSlotSettingView,
} from './utils/agentTypeSettingsTypes'
export {
  agentTypeOptionView,
  agentTypeSlotRows,
  agentTypeSlotsMetadata,
  agentTypeSlotsOf,
} from './utils/agentTypeSlotChoice'
export {
  AGENT_TYPE_NOT_PROVING_TAG,
  AGENT_TYPE_SCOPE_LABELS,
  AGENT_TYPE_SLOT_LABELS,
  AGENT_TYPE_SLOT_NOTE,
  AGENT_TYPE_SLOT_PICKED_LABEL,
  AGENT_TYPE_SLOT_SOURCE_LABELS,
  AGENT_TYPE_SLOTS_HEADING,
} from './utils/agentTypeSlotChoiceConstants'
export type {
  AgentTypeOptionView,
  AgentTypeSlotPicks,
  AgentTypeSlotRowView,
  AgentTypeSlotsMetadata,
} from './utils/agentTypeSlotChoiceTypes'
export {
  featureProcessChoice,
  featureProcessLabel,
  featureProcessMetadata,
  featureProcessOptions,
  groupFeatureProcessChoice,
  groupFeatureProcessDefault,
  proposalFeatureProcessId,
} from './utils/processFeatureProcess'
export {
  FEATURE_PROCESS_COPY,
  FEATURE_PROCESS_EXTEND_NOTE,
  FEATURE_PROCESS_FIX_NOTE,
  FEATURE_PROCESS_QUESTION,
  FEATURE_PROCESS_DEFAULT_TAG,
  LAUNCH_HOW_IT_RUNS_HEADING,
} from './utils/processFeatureProcessConstants'
export type {
  FeatureProcessMetadata,
  FeatureProcessOptionView,
} from './utils/processFeatureProcessTypes'
export {
  launchFeatureListItems,
  launchFeaturePickMetadata,
  launchFeaturePickOffered,
  launchFeaturePickRows,
  launchFeaturePicked,
  launchFeaturePreviewIds,
  toggleLaunchFeaturePick,
} from './utils/launchFeaturePick'
export {
  LAUNCH_FEATURE_ADDED,
  LAUNCH_FEATURE_LEFT_OUT,
  LAUNCH_FEATURE_PICK_NONE,
  launchFeaturePickCount,
} from './utils/launchFeaturePickConstants'
export type {
  LaunchFeatureListItem,
  LaunchFeaturePickCandidate,
  LaunchFeaturePickMetadata,
  LaunchFeaturePickRow,
} from './utils/launchFeaturePickTypes'
export {
  launchFeatureRows,
  launchProofPlanRows,
  proofKindOptions,
  proofPlanDraftOf,
  proofPlanDraftsEqual,
  proofPlanFieldText,
  proofPlanMarkRows,
  proofPlanMetadata,
  proofPlanOfDraft,
  proofPlanSummaryLine,
  setLaunchLiveCheck,
  setLaunchProofNotes,
  toggleLaunchProofKind,
  toggleProofPlanDraftKind,
} from './utils/proofPlanView'
export {
  changeGroupLiveCheckPick,
  changeLiveCheckDraft,
  groupLaunchLiveCheckMetadata,
  groupLegLiveCheckRows,
  isLiveCheckMode,
  launchLiveCheckView,
  launchStartDraft,
  liveCheckDraftOf,
  liveCheckOfferDraft,
  liveCheckOptionsOf,
  liveCheckSecretHint,
  withLiveCheckChip,
  withLiveCheckDraft,
} from './utils/liveCheckLaunch'
export * from './utils/liveCheckLaunchConstants'
export {
  groupLaunchLiveTestsMetadata,
  groupLegLiveTestsRows,
  launchLiveBackendView,
  toggleGroupLiveTests,
  withLiveRelatedNotes,
  withoutLiveRelatedNotes,
} from './utils/liveBackendLaunch'
export * from './utils/liveBackendLaunchConstants'
export type {
  GroupLaunchLiveTestsMetadata,
  GroupLaunchLiveTestsOff,
  GroupLegLiveTestsOffer,
  GroupLegLiveTestsRow,
  LaunchLiveBackendView,
  LiveRelatedOffer,
} from './utils/liveBackendLaunchTypes'
export type {
  GroupLaunchLiveCheckMetadata,
  GroupLaunchLiveCheckPicks,
  GroupLegLiveCheckOffer,
  GroupLegLiveCheckRow,
  LaunchLiveCheckView,
  LiveCheckChoice,
  LiveCheckChoiceOption,
  LiveCheckDraft,
  LiveCheckMode,
  LiveCheckOffer,
  LiveCheckOptions,
} from './utils/liveCheckLaunchTypes'
export {
  isLiveCheckStep,
  isLiveCheckWatchStep,
  liveCheckWatchDecidedLine,
  liveCheckWatchState,
  liveCheckWatchView,
} from './utils/liveCheckWatch'
export * from './utils/liveCheckWatchConstants'
export type { LiveCheckWatchState, LiveCheckWatchView } from './utils/liveCheckWatchTypes'
export {
  PROOF_KIND_STATUS_TONES,
  PROOF_KIND_STATUS_WORDS,
  PROOF_PLAN_AUTOMATIC_LABEL,
  PROOF_PLAN_CONFIRM_DETAIL,
  PROOF_PLAN_CONFIRM_HEADING,
  PROOF_PLAN_EDITED_LABEL,
  PROOF_PLAN_EDITOR_HINT,
  PROOF_PLAN_EDITOR_LABEL,
  PROOF_PLAN_EMPTY_LABEL,
  PROOF_PLAN_EXTEND_NOTE,
  PROOF_PLAN_INHERITS_PREFIX,
  PROOF_PLAN_NOTES_PLACEHOLDER,
  PROOF_PLAN_SAVE_LABEL,
  PROOF_PLAN_EMPTY_SHORT,
  LAUNCH_FEATURES_HEADING,
  PROOF_PLAN_SIGNOFF_HEADING,
  PROOF_PLAN_SOURCE_LABELS,
} from './utils/proofPlanViewConstants'
export type {
  LaunchProofFlag,
  LaunchProofKindView,
  LaunchProofPlanEdits,
  LaunchProofPlanRow,
  ProofKindOptionView,
  ProofPlanDraft,
  ProofPlanLaunchMetadata,
  ProofPlanMarkRow,
  LaunchFeatureRow,
} from './utils/proofPlanViewTypes'
export {
  proofChangeDraftStart,
  proofChangeKindLabel,
  proofChangeView,
  toggleProofChangeKind,
} from './utils/processProofChangeView'
export {
  PROOF_CHANGE_CANCEL_LABEL,
  PROOF_CHANGE_HEADING,
  PROOF_CHANGE_HINT,
  PROOF_CHANGE_KEPT_CHIP,
  PROOF_CHANGE_NOTE_PLACEHOLDER,
  PROOF_CHANGE_SAVE_LABEL,
  PROOF_CHANGE_SCREENS_CAN_GO,
  PROOF_CHANGE_SCREENS_KEPT,
  PROOF_CHANGE_SEND_LABEL,
  PROOF_CHANGE_VIDEO_CAN_GO,
  PROOF_CHANGE_VIDEO_KEPT,
} from './utils/processProofChangeViewConstants'
export type {
  ProofChangeDraft,
  ProofChangeKeptLook,
  ProofChangeKindView,
  ProofChangeView,
} from './utils/processProofChangeViewTypes'
export {
  featureSplitDraftStart,
  featureSplitResumeFields,
  featureSplitView,
  parkChoicesWithSplit,
  toggleFeatureSplitPoint,
} from './utils/processFeatureSplitView'
export {
  FEATURE_SPLIT_CANCEL_LABEL,
  FEATURE_SPLIT_CHANGE_PROOF_LABEL,
  FEATURE_SPLIT_COUNT,
  FEATURE_SPLIT_HEADING,
  FEATURE_SPLIT_HINT,
  FEATURE_SPLIT_MOVES_CHIP,
  FEATURE_SPLIT_NOTE_PLACEHOLDER,
  FEATURE_SPLIT_PICK_POINTS,
  FEATURE_SPLIT_SEND_LABEL,
  FEATURE_SPLIT_STAYS_CHIP,
  FEATURE_SPLIT_TITLE_PLACEHOLDER,
} from './utils/processFeatureSplitViewConstants'
export type {
  FeatureSplitDraft,
  FeatureSplitPointLook,
  FeatureSplitPointView,
  FeatureSplitResumeFields,
  FeatureSplitView,
} from './utils/processFeatureSplitViewTypes'
export {
  processAmendmentView,
  processOpenWorkMetadata,
  processOpenWorkView,
} from './utils/processOpenWork'
export {
  OPEN_WORK_BLOCKED,
  OPEN_WORK_EXTEND_LABEL,
  OPEN_WORK_FRESH_LABEL,
  OPEN_WORK_NEW_ON_BRANCH_LABEL,
  OPEN_WORK_RISKY_TAG,
  OPEN_WORK_PICK_HINT,
  OPEN_WORK_WARNING_PARALLEL,
  OPEN_WORK_WARNING_UNREVIEWED,
} from './utils/processOpenWorkConstants'
export type {
  ProcessAmendmentView,
  ProcessOpenWorkMetadata,
  ProcessOpenWorkOptionView,
  ProcessOpenWorkView,
} from './utils/processOpenWorkTypes'
export { launchOverlapView } from './utils/launchOverlap'
export type { LaunchOverlapView } from './utils/launchOverlapTypes'
export { signoffOutsideScopeFiles } from './utils/signoffOutsideScope'
export {
  attemptUiImpactNote,
  reviewUiImpactNote,
  screensDecisionNote,
  screensDecisionUiImpact,
} from './utils/uiImpactView'
export {
  REVIEW_UI_IMPACT_DISAGREES,
  REVIEW_UI_IMPACT_JUDGED,
  SCREENS_DECISION_LABELS,
  UI_IMPACT_HIDDEN_LABEL,
  UI_IMPACT_JUDGE_WORDS,
  UI_IMPACT_SHOWS_LABEL,
} from './utils/uiImpactViewConstants'
export type { ScreensDecisionNote, UiImpactNote, UiImpactTone } from './utils/uiImpactViewTypes'
export type { ChangeScreensDecision, ChangeScreensNeed } from 'thefactory-tools/types'
// The process engine's pure readers, re-exported so apps reach them through
// `thefactory-ui` rather than importing `thefactory-tools` directly. They must
// agree with the driver's own derivation — `processStepStates` projects a run
// onto the plan the DRIVER froze, so a client-side re-implementation would
// render a pipeline the backend does not agree with.
export {
  isProcessGateLoop,
  isProcessParkChoiceOffered,
  processAlreadyDoneLines,
  isProcessRunParkChoiceOffered,
  isReflectedPark,
  processBaseMovedNote,
  processParkAskableStepId,
  processParkChoices,
  processRunParkChoices,
  processRunProgress,
  processRunRevivable,
  processRunSendBackGateId,
  processStepStates,
  processVerifyReview,
  stepChainSummary,
} from 'thefactory-tools/utils'
export type {
  ProcessBaseConflict,
  ProcessBaseMoved,
  ProcessBaseUpdate,
  ProcessParkChoice,
  ProcessFeatureSplitOffer,
  ProcessProofChangeOffer,
  ProcessStepState,
  ProcessVerifyReview,
} from 'thefactory-tools/types'
export {
  processNeedsYouItemId,
  processNeedsYouItems,
  processNeedsYouOpenCount,
  processRunChatContext,
  processRunIdOfChatContext,
  chatProcessRunId,
} from 'thefactory-tools/utils'
export type { ProcessNeedsYouItem, ProcessNeedsYouResolution } from 'thefactory-tools/types'
export {
  runNeedsYouDiscussDraft,
  runNeedsYouItemParts,
  runNeedsYouTriageBrief,
  runNeedsYouOutcome,
  runNeedsYouProvingCard,
  runNeedsYouResolveAction,
  runNeedsYouView,
  runOpenDecision,
} from './utils/runNeedsYouView'
export { needsYouReferenceView } from './utils/needsYouReference'
export { NEEDS_YOU_LINK_PARAM, NEEDS_YOU_REFERENCE_COPY } from './utils/needsYouReferenceConstants'
export type {
  NeedsYouItemLink,
  NeedsYouReferenceInput,
  NeedsYouReferenceView,
} from './utils/needsYouReferenceTypes'
export { useRunNeedsYouItems } from './hooks/useRunNeedsYouItems'
export { useGroupProofPicks } from './hooks/useGroupProofPicks'
export { RUN_NEEDS_YOU_ITEMS_LOAD_FAILED } from './utils/runNeedsYouItemsConstants'
export type {
  RunNeedsYouItem,
  RunNeedsYouItemsResult,
  RunNeedsYouItemsState,
} from './utils/runNeedsYouItemsTypes'
export { useRunNeedsYouOffers } from './hooks/useRunNeedsYouOffers'
export {
  runNeedsYouChoosingCard,
  runNeedsYouItemOffers,
  runNeedsYouOffersView,
  settleNeedsYouOfferChoice,
  startNeedsYouOfferChoice,
} from './utils/runNeedsYouOffers'
export { NEEDS_YOU_OFFERS_COPY } from './utils/runNeedsYouOffersConstants'
export type {
  NeedsYouOfferChoice,
  NeedsYouOfferView,
  NeedsYouOffersView,
  RunNeedsYouOfferActions,
  RunNeedsYouOffers,
} from './utils/runNeedsYouOffersTypes'
export { runPendingChangesView } from './utils/runPendingChangesView'
export {
  RUN_PENDING_CHANGES_START_HINT,
  RUN_PENDING_CHANGE_ADDED,
  RUN_PENDING_CHANGE_REMOVE_LABEL,
  RUN_PENDING_CHANGE_RERUN,
  RUN_PENDING_CHANGE_REWORKED,
} from './utils/runPendingChangesViewConstants'
export type {
  RunPendingChangeItem,
  RunPendingChangesView,
} from './utils/runPendingChangesViewTypes'
export { runCarriedOutChangesView } from './utils/runCarriedOutChangesView'
export { RUN_CARRIED_OUT_CHANGES_TITLE } from './utils/runCarriedOutChangesViewConstants'
export type {
  RunCarriedOutChangeItem,
  RunCarriedOutChangesView,
} from './utils/runCarriedOutChangesViewTypes'
export { NEEDS_YOU_PROVEN_SUMMARY } from 'thefactory-tools/constants'
export {
  NEEDS_YOU_COVERED_OUTCOME,
  NEEDS_YOU_DISCUSS_LABEL,
  NEEDS_YOU_TRIAGE_LABEL,
  NEEDS_YOU_FINE_LABEL,
  NEEDS_YOU_KEEP_LABEL,
  NEEDS_YOU_FOCUS_LIT_MS,
  RUN_CHAT_OPEN_LABEL,
  RUN_CHAT_OPENING,
  RUN_CHAT_PLACEHOLDER,
  RUN_CHAT_TITLE,
} from './utils/runNeedsYouViewConstants'
export type {
  NeedsYouCard,
  NeedsYouCardsView,
  NeedsYouProof,
  NeedsYouProofState,
  NeedsYouResolveAction,
  RunNeedsYouActions,
  RunNeedsYouFocus,
  RunNeedsYouProofActions,
} from './utils/runNeedsYouViewTypes'
export { RunNeedsYouProvider, useRunNeedsYou } from './contexts/RunNeedsYouContext'
export {
  RunChatDraftProvider,
  useRunChatDraft,
  type OpenRunChatDraft,
} from './contexts/RunChatDraftContext'
export {
  ChatActionsProvider,
  useChatActions,
  type ChatActions,
} from './contexts/ChatActionsContext'
export {
  capabilityChatDraft,
  capabilitySetupHandler,
  capabilitySetupOffered,
  isCapabilityMethod,
} from './utils/capabilityChatDraft'
export { CAPABILITY_SETUP_LABEL } from './utils/capabilityChatDraftConstants'
export type {
  CapabilityDraftContext,
  CapabilityDraftTarget,
  CapabilityKind,
  CapabilityMethodId,
} from './utils/capabilityChatDraftTypes'
export {
  isRunProposalGrant,
  runProposalArgs,
  runProposalCriteria,
  runProposalHostDetail,
  runProposalOneLine,
  runProposalStartDetail,
  runProposalStepName,
  runProposalToolName,
  runProposalView,
} from './utils/runProposalView'
export {
  runProposalLandingEdits,
  runProposalLandingForm,
  runProposalLandingLine,
  runProposalLandingProblem,
  runProposalLandingWithMode,
} from './utils/runProposalLanding'
export {
  runProposalEdit,
  runProposalEditArgs,
  runProposalEditProblem,
  runProposalEditStart,
} from './utils/runProposalEditView'
export {
  RUN_PROPOSAL_COLLAPSE_LABEL,
  RUN_PROPOSAL_DECLINE_LABEL,
  RUN_PROPOSAL_EXPAND_LABEL,
  RUN_PROPOSAL_LANDING_LABELS,
  RUN_PROPOSAL_LANDING_MODE_LABELS,
  RUN_PROPOSAL_LATER_LABEL,
  RUN_PROPOSAL_OPEN_FULL_LABEL,
  RUN_PROPOSAL_TOOL_NAMES,
} from './utils/runProposalViewConstants'
export type {
  RunProposalKind,
  RunProposalLanding,
  RunProposalSection,
  RunProposalStartDetail,
  RunProposalView,
  RunProposalEdit,
  RunProposalEditState,
} from './utils/runProposalViewTypes'
export { processBaseMovedView } from './utils/processBaseMovedView'
export { PROCESS_BASE_MOVED_COPY } from './utils/processBaseMovedViewConstants'
export type { ProcessBaseMovedView } from './utils/processBaseMovedViewTypes'
export { isAgentRunChatContext } from 'thefactory-tools/utils'
export { agentNeverStartedNote, isAgentRunChatKey } from './utils/agentRunTranscript'
export {
  AGENT_NEVER_STARTED,
  AGENT_RUN_TRANSCRIPT_EMPTY,
} from './utils/agentRunTranscriptConstants'
export { AGENT_RUN_TYPES, PROCESS_STEP_KINDS } from 'thefactory-tools/constants'
export type {
  ProcessDefinition,
  ProcessGroupLeg,
  ProcessGroupLegMergeGate,
  ProcessGroupLegRef,
  ProcessGroupLegStatus,
  ProcessGroupPark,
  ProcessGroupParkReason,
  ProcessGroupResumeChoice,
  ProcessGroupResumeInput,
  ProcessGroupRun,
  ProcessGroupRunTotals,
  ProcessIntegrationAccountOption,
  ProcessIntegrationDecision,
  ProcessIntegrationIdentityOption,
  ProcessIntegrationMode,
  ProcessIntegrationOptions,
  ProcessOpenWork,
  ProcessFeatureDelivery,
  ProcessLaunchDecision,
  ProcessOpenWorkChoice,
  ProcessOpenWorkDecision,
  ProcessProposal,
  ProcessRunIntegration,
  ProcessWorkBranch,
  ProcessLedgerEntry,
  ProcessLoop,
  ProcessNodeRunRef,
  ProcessPark,
  ProcessParkReason,
  ProcessPlan,
  ProcessPlanStep,
  ProcessParkAction,
  ProcessResumeChoice,
  ProcessRun,
  ProcessRunStatus,
  ProcessDroppedChangeAcceptance,
  ProcessDroppedChangeAcceptedRow,
  ProcessWaitingAsk,
  ProcessWaitingItemChoice,
  ProcessWaitingKind,
  RunDiagnostics,
  RunDiagnosticsEvent,
  ProcessScope,
  ProcessWriteScope,
  ProcessStep,
  ProcessStepKind,
  ProcessStepOutcome,
} from 'thefactory-tools/types'
export { useProjectNoteReveal, type UseProjectNoteReveal } from './hooks/useProjectNoteReveal'
export {
  canRevealNote,
  emptyNoteForm,
  isEmptyNotePatch,
  isNoteFormValid,
  noteAccessHelp,
  noteAccessLabel,
  noteAuthorLabel,
  noteCreateBody,
  noteFormErrors,
  noteFormValues,
  noteKindLabel,
  noteHidesValue,
  notePatchBody,
  noteSaveProblem,
  notePurposeHelp,
  notePurposeLabel,
  openTestAccountNotes,
  projectNoteChipView,
  sortNotes,
  linkedNoteState,
} from './utils/projectNotes'
export {
  EMPTY_NOTE_FORM,
  NOTE_ACCESS_HELP,
  NOTE_ACCESS_LABELS,
  NOTE_ACCESS_NOTE,
  NOTE_AGENT_AUTHOR_LABEL,
  NOTE_KIND_HELP,
  NOTE_KIND_LABELS,
  NOTE_LABEL_REQUIRED,
  NOTE_REVEAL_TIMEOUT_MS,
  NOTE_SECRET_HIDDEN,
  NOTE_VALUE_MASK,
  NOTE_VALUE_REQUIRED,
  NOTE_VALUE_UNCHANGED_HINT,
  NOTE_LINK_PARAM,
  NOTE_LINK_MISSING,
  NOTE_PURPOSE_HELP,
  NOTE_PURPOSE_LABEL,
  NOTE_PURPOSE_OPTIONS,
  NOTE_TEST_ACCOUNTS_HIDDEN,
} from './utils/projectNotesConstants'
export type {
  LinkedNoteState,
  NotePurposeChoice,
  ProjectNoteChipView,
  ProjectNoteCreateBody,
  ProjectNoteFormErrors,
  ProjectNoteFormMode,
  ProjectNoteFormValues,
  ProjectNotePatchBody,
} from './utils/projectNotesTypes'
export {
  decisionHolding,
  decisionNoteProposal,
  decisionNoteSupersedesMetadata,
  noteListRows,
  readReplacesText,
  replacesTextProblem,
  supersedesAsText,
} from './utils/decisionNotes'
export {
  DECISION_NOTE_ASK,
  DECISION_NOTE_COPY,
  PROPOSE_DECISION_NOTE_TOOL,
} from './utils/decisionNotesConstants'
export type {
  DecisionNoteProposal,
  DecisionReplaced,
  ListedNote,
  NoteListRow,
  ReplacesOwner,
  ReplacesRead,
} from './utils/decisionNotesTypes'
export { useProjectDataBridge } from './hooks/useProjectDataBridge'
export {
  useProjectGithubRepo,
  sanitizeRepoName,
  githubRepoReadiness,
  type UseProjectGithubRepoOptions,
  type UseProjectGithubRepoResult,
  type GithubRepoNameStatus,
  type GithubRepoReadiness,
} from './hooks/useProjectGithubRepo'
export type { ProjectDataQuery, ProjectDataPutInput, ProjectDataRef } from './api/projectData'

// App↔Overseer postMessage bridge protocol (shared by the ProjectAppView
// web + native transports; semantics supplied by the host's onBridgeMessage).
export {
  BRIDGE_PREFIX,
  bridgeMessageName,
  buildBridgePush,
  buildBridgeResponse,
  parseBridgeMessage,
  type BridgeRequest,
  type BridgeResponse,
} from './utils/appBridge'
export * from './utils/appBridgeConstants'
export type { AppFileToSave, SaveAppFile } from './utils/appFilesTypes'
export {
  appLiveDataEntry,
  appSourceNotFound,
  appSourceSchedule,
  dataChangedPush,
  declaredSourceId,
  findAppSource,
  liveDataChangedPush,
  parseAppSchedulePayload,
  parseAppSourceId,
  projectSourceId,
  schedulePatch,
  withSourceSchedules,
} from './utils/appLiveData'
export * from './utils/appLiveDataConstants'
export type {
  AppDataChangedPayload,
  AppLiveDataChangedPayload,
  AppLiveDataEntry,
  AppLiveDataSchedule,
  AppLiveDataScheduleRequest,
} from './utils/appLiveDataTypes'
export { currentUserFromCredentials } from './utils/appUser'
export { APP_USER_NONE } from './utils/appUserConstants'
export type { AppCurrentUser, AppUserCredential } from './utils/appUserTypes'
export { AppPushChannel } from './utils/appPushChannel'
export type { AppPushListener } from './utils/appPushChannelTypes'
export { useAppBridgePushes } from './hooks/useAppBridgePushes'
export {
  isWorkStartRequest,
  parseWorkStartPayload,
  workStartDeclined,
  workStartDraftError,
  workStartEditable,
  workStartFeatures,
  workStartStarted,
} from './utils/appWorkStart'
export * from './utils/appWorkStartConstants'
export * from './utils/oneShotStart'
export * from './utils/oneShotStartConstants'
export type { OneShotProcess } from './utils/oneShotStartTypes'
export { workFilesHeading } from './utils/workFiles'
export {
  AppRunChangeFilter,
  appRunQueryOf,
  appRunStateOf,
  openChildRunId,
} from './utils/appRunState'
export * from './utils/appRunStateConstants'
export type {
  AppRunChangedPayload,
  AppRunQuery,
  AppRunState,
  AppRunStateKind,
} from './utils/appRunStateTypes'
export * from './utils/workFilesConstants'
export { AppWorkStartStore } from './utils/appWorkStartStore'
export type {
  AppWorkFeatureDraft,
  AppWorkStartAsk,
  AppWorkStartDraft,
  AppWorkStartListener,
  AppWorkStartProgress,
  AppWorkStartReply,
} from './utils/appWorkStartTypes'
export { useAppRunStrip, type UseAppRunStrip } from './hooks/useAppRunStrip'
export { appRunStripRun, appRunStripView } from './utils/appRunStrip'
export type {
  AppRunStripAction,
  AppRunStripAnswer,
  AppRunStripLine,
  AppRunStripState,
  AppRunStripStep,
  AppRunStripView,
} from './utils/appRunStripTypes'
export { useAppWorkStart, type UseAppWorkStart } from './hooks/useAppWorkStart'
export {
  featureRequestBody,
  featureRequestDeclined,
  featureRequestDraftError,
  featureRequestLines,
  featureRequestLinesText,
  featureRequestSent,
  isFeatureRequestRequest,
  parseFeatureRequestPayload,
} from './utils/appFeatureRequest'
export * from './utils/appFeatureRequestConstants'
export { AppFeatureRequestStore } from './utils/appFeatureRequestStore'
export type {
  AppFeatureRequestAsk,
  AppFeatureRequestDraft,
  AppFeatureRequestListener,
  AppFeatureRequestReply,
} from './utils/appFeatureRequestTypes'
export { useAppFeatureRequest, type UseAppFeatureRequest } from './hooks/useAppFeatureRequest'
export { parseAppChatSidebar } from './utils/appChatSidebar'
export type { AppChatSidebarRequest } from './utils/appChatSidebarTypes'
export * from './utils/appChatSidebarConstants'
export { appDirtyLeaveMessage, isAppDirtyRequest, parseAppDirtyPayload } from './utils/appDirty'
export {
  APP_DIRTY_DEFAULT_MESSAGE,
  APP_DIRTY_MESSAGE,
  APP_DIRTY_TYPE,
} from './utils/appDirtyConstants'
export type { AppDirtyPayload } from './utils/appDirtyTypes'

// Entities (knowledge graph nodes) for the active project. Listens to the
// `entities:updated` WS topic.
export {
  EntitiesProvider,
  useEntities,
  type EntitiesContextValue,
} from './contexts/EntitiesContext'

// Live data: the global catalogue of data sources + the active project's
// subscriptions. Listens to the `liveData:updated` WS topic.
export {
  DataSourcesProvider,
  useDataSources,
  type DataSourcesContextValue,
} from './contexts/DataSourcesContext'
export {
  emptySourceForm,
  sourceToForm,
  formToSourceInput,
  formToSourcePatch,
  validateSourceForm,
  humanizeMs,
  isSourceFresh,
  isTaskAdapter,
  isTaskSource,
  type LiveDataSourceForm,
} from './utils/liveDataForm'

// Per-project test + coverage runs. Wires the `tests:progress` / `tests:result`
// WS topics into a deferred runner so callers can `await` a unit / coverage
// run and get back the final result.
export {
  TestsProvider,
  useTests,
  useTestsDetail,
  type TestsContextValue,
  type TestsRunKind,
  type TestsRunningJob,
} from './contexts/TestsContext'

// Stories + features for the active project, with dependency resolution
// (display-index → uuid normalisation, blocker lookup). Listens to the
// `stories:updated` WS topic.
export { usePrefetchProjectStories } from './hooks/usePrefetchProjectStories'
export {
  prefetchProjectStories,
  StoriesProvider,
  useStories,
  useStoriesOptional,
  type StoriesContextValue,
} from './contexts/StoriesContext'
export type {
  DependencyResolution,
  InvalidRefError,
  LoadingRef,
  ResolvedFeatureRef,
  ResolvedRef,
  ResolvedStoryRef,
} from './utils/storyDependencyTypes'
export { chatToolsRef } from './utils/chatToolsRef'
export {
  isKeepingInView,
  keepInViewOnLayout,
  keepInViewStart,
  keepInViewStopped,
} from './utils/keepInView'
export {
  KEEP_IN_VIEW_HARD_MS,
  KEEP_IN_VIEW_MAX_MS,
  KEEP_IN_VIEW_MIN_SHIFT_PX,
  KEEP_IN_VIEW_POLL_MS,
} from './utils/keepInViewConstants'
export type { KeepInViewState } from './utils/keepInViewTypes'
export type { ChatToolsRef } from './utils/chatToolsRefTypes'
export {
  dependencyChipFor,
  dependencyChipOf,
  featureShownStatus,
  storyOfResolution,
} from './utils/storyDependency'

// Web-search API key store (per-provider). Token-gated initial load; CRUD
// goes through `/web-search/keys` endpoints. Shared across all clients.
export {
  WebSearchKeysProvider,
  useWebSearchKeys,
  type WebSearchKeysContextValue,
} from './contexts/WebSearchKeysContext'

// Per-project file list + selected-file content + CRUD. Listens to the
// `files:changed` WS topic. Routes binary/PDF/image clicks to the raw-bytes
// endpoint by skipping the text read for non-text extensions.
export { FilesProvider, useFiles, type FilesContextValue } from './contexts/FilesContext'
export type {
  FileChangeOrigin,
  PendingFileChange,
  PendingFileChangeActions,
} from './utils/pendingFileChange'
export type { FileMergeInput, FileMergeDialogProps } from './hooks/useFileMerge'

// Ingestion job tracker. Listens to `ingestion:progress` WS topic and
// maintains a Map of in-flight + recently-completed jobs.
export {
  IngestionProvider,
  useIngestion,
  type IngestionContextValue,
  type IngestionJobState,
} from './contexts/IngestionContext'

// Tool registry + execute / preview. Token-gated initial load; per-call
// project context comes from `useActiveProject`.
export { ToolsProvider, useTools, type ToolsContextValue } from './contexts/ToolsContext'

// Agent-run orchestration. Derives `runs` from `useChats()` and starts /
// cancels / deletes / rates runs via the backend. Requires the chats /
// LLM-configs / git-credentials / web-search-keys providers above it.
export {
  AgentsProvider,
  useAgents,
  type AgentsContextValue,
  type RunChat,
} from './contexts/AgentsContext'

// Per-project git state (status / branches / log / stashes) + every
// mutation op (commit, push, pull, stash, merge, etc.). Takes a `storage`
// adapter for per-project merge prefs persistence — host apps pass a
// `localStorage`-backed adapter on web/desktop and an MMKV-backed
// adapter on mobile.
export {
  GitProvider,
  useGit,
  useGitWithLog,
  type GitCommitAndPushOptions,
  type GitContextValue,
  type GitProviderProps,
  type GitSelection,
  type LocalDiff,
  type LocalDiffEntry,
  type MergePreferences,
} from './contexts/GitContext'

// Read-only overseer Git data layer — shared between web, desktop, and
// mobile. Tracks just the commit log (paged) and exposes a per-commit
// diff fetcher; subscribes to `overseer:git-status-changed` over the WS
// hub for live refresh. The mutating side of the overseer (commit, push,
// daily-squash) is owned by the backend, not the UI.
export {
  OverseerGitProvider,
  useOverseerGit,
  OVERSEER_AUTOMATION_TOOLTIP,
  type OverseerGitContextValue,
} from './contexts/OverseerGitContext'

// SWR cache primitive. App-side contexts that the host owns
// (GitContext, AgentsContext) import this to cache per-project bundles
// so project switches render from memory while a background revalidate
// reconciles with the backend. See
// thefactory-ui/src/headless/utils/projectResourceCache.ts for the
// LRU + ETag semantics.
export { ProjectResourceCache, type CacheEntry } from './utils/projectResourceCache'

export type { RunCliCapabilityCheckResponse } from './api/generated/types.gen.js'

/**
 * Pure SDK values the apps need, re-exported so they reach them through this
 * package rather than taking a second dependency on `thefactory-tools`.
 *
 * ARCHITECTURE.md keeps the direct-thefactory-tools exception deliberately
 * narrow: a pure function with no node dependencies AND a hard "must byte-match
 * the backend's own derivation" justification. These three do not clear that
 * bar — they are ordinary shared values — so they belong here, where one import
 * edge serves all three clients and a change is felt in one place.
 */
export { parseLiteLLMPrices } from 'thefactory-tools/utils'
export { EMPTY_TREE_SHA } from 'thefactory-tools/constants'
export { CHAT_ATTACHMENT_MAX_BYTES } from 'thefactory-tools/constants'
export type { FeatureRequestAcceptance } from 'thefactory-tools/types'

export { isWsReopen } from './utils/wsReconnect'
export { useOnWsReopen } from './hooks/useOnWsReopen'
export {
  gitSetupArgs,
  gitSetupDecisionMetadata,
  gitSetupFormFor,
  gitSetupFormProblem,
  gitSetupMilestone,
  gitSetupPlan,
  isGitSetupGrant,
  toolRowMilestone,
} from './utils/gitSetupApproval'
export {
  GIT_SETUP_COPY,
  GIT_SETUP_TOOL_NAME,
  TOOL_AWAITING_DECISION_LABEL,
} from './utils/gitSetupApprovalConstants'
export { GIT_DIFF_SUPPRESSED_MESSAGE } from './utils/gitDiffConstants'
export type { GitSetupForm, GitSetupPlan, ToolRowMilestone } from './utils/gitSetupApprovalTypes'
export {
  activityStopApprovalView,
  activityStopArgs,
  activityStopCardOf,
  activityStopMilestone,
  isActivityStopGrant,
} from './utils/activityStopApproval'
export { featureQuestionAnswerMilestone } from './utils/featureQuestionAnswerRow'
export { FEATURE_QUESTION_ANSWER_ROW_COPY } from './utils/featureQuestionAnswerRowConstants'
export {
  ACTIVITY_STOP_COPY,
  ACTIVITY_STOP_OUTCOME_COPY,
  STOP_ACTIVITY_TOOL_NAME,
} from './utils/activityStopApprovalConstants'
export type {
  ActivityStopApprovalView,
  ActivityStopFact,
  ActivityStopStepRow,
} from './utils/activityStopApprovalTypes'
export {
  commitReceiptShas,
  commitReceiptView,
  gitChangeArgs,
  gitChangeCard,
  gitChangeDecisionMetadata,
  gitChangeEditValues,
  gitChangeMilestone,
  gitChangeProblem,
  isGitChangeGrant,
  commitReceiptFiles,
} from './utils/gitChangeApproval'
export {
  COMMIT_RECEIPT_COPY,
  GIT_CHANGE_COPY,
  GIT_CHANGE_RUN_BUSY,
  GIT_CHANGE_TOOL_NAMES,
} from './utils/gitChangeApprovalConstants'
export {
  PROCESS_WORK_BRANCH_CHANGES_LABEL,
  processWorkBranchChangeRows,
} from './utils/processWorkBranchChangesView'
export type { ProcessWorkBranchChangeRow } from './utils/processWorkBranchChangesView'
export { processDroppedChangeGroups } from './utils/processDroppedChange'
export {
  PROCESS_DROPPED_CHANGE_KEPT,
  PROCESS_DROPPED_CHANGE_WHO,
} from './utils/processDroppedChangeConstants'
export type {
  ProcessDroppedChangeFile,
  ProcessDroppedChangeGroup,
} from './utils/processDroppedChangeTypes'
export { signoffDetailsView } from './utils/signoffDetails'
export { SIGNOFF_DETAILS_COPY } from './utils/signoffDetailsConstants'
export type {
  SignoffDetailsInput,
  SignoffDetailsRow,
  SignoffDetailsRowKey,
  SignoffDetailsSection,
  SignoffDetailsView,
} from './utils/signoffDetailsTypes'
export type {
  CommitReceiptFile,
  CommitReceiptView,
  GitChangeCardView,
  GitChangeCommitView,
  GitChangeEditView,
  GitChangeFileView,
} from './utils/gitChangeApprovalTypes'

export { commitLinkNotice, resolveCommitLink } from './utils/gitCommitLink'
export {
  GIT_COMMIT_LINK_MAX_COMMITS,
  GIT_COMMIT_LINK_MIN_LENGTH,
} from './utils/gitCommitLinkConstants'
export type { GitCommitLinkResolution } from './utils/gitCommitLinkTypes'
export { useGitCommitLink } from './hooks/useGitCommitLink'
export {
  branchMenuItems,
  canPushBranch,
  commitsToBringInLabel,
  mergeBannerTitle,
  mergeBlockedReason,
  mergeChecksOnByDefault,
  mergeChecksView,
  mergeLeftBranchToPush,
  mergeOutcomeLine,
  mergeSentence,
  mergeSourceOptions,
  mergeSourceRef,
} from './utils/gitMerge'
export { GIT_MERGE_TEXT } from './utils/gitMergeConstants'
export { GitPushAfterCommitError, commitButtonLabel, commitThenPush } from './utils/gitCommitPush'
export { GIT_COMMIT_PUSH_TEXT } from './utils/gitCommitPushConstants'
export type {
  GitCommitButtonInput,
  GitCommitPushPhase,
  GitCommitPushSteps,
} from './utils/gitCommitPushTypes'
export type {
  GitBranchMenuAction,
  GitBranchMenuItem,
  GitBranchSection,
  GitMergeChecksView,
  GitMergeOutcomeLine,
  GitMergeSourceOption,
} from './utils/gitMergeTypes'
export type { MergeChecks } from 'thefactory-tools/types'
export { useCommitsToBringIn, type CommitsToBringIn } from './hooks/useCommitsToBringIn'
export {
  chatChangesNotice,
  discardedEditPaths,
  heldChatChangesNote,
  withDiscardWarnings,
} from './utils/chatChangesView'
export { CHAT_CHANGES_COPY } from './utils/chatChangesViewConstants'
export {
  SEND_CHAT_MESSAGE_COPY,
  SEND_CHAT_MESSAGE_OUTCOME_LABEL,
  chatTitleFromContextId,
  collapsedMessage,
  isSendChatMessageTool,
  sendChatMessageTargetLink,
  sendChatMessageView,
} from './utils/sendChatMessageView'
export type {
  SendChatMessageInput,
  SendChatMessageOutcome,
  SendChatMessageOutcomeStatus,
  SendChatMessageView,
} from './utils/sendChatMessageView'
export { useProcessCleanup, type UseProcessCleanup } from './hooks/useProcessCleanup'
export {
  isProcessCleanupContextDoc,
  processCleanupEditable,
  processCleanupHeadline,
  processCleanupRows,
} from './utils/processCleanupView'
export {
  PROCESS_CLEANUP_BY_LABELS,
  PROCESS_CLEANUP_CONTEXT_DOC_LABEL,
  PROCESS_CLEANUP_COPY,
  PROCESS_CLEANUP_DEVICE_OUTCOME_LABELS,
  PROCESS_CLEANUP_KIND_LABELS,
  PROCESS_CLEANUP_OUTCOME_LABELS,
} from './utils/processCleanupViewConstants'
export type { ProcessCleanupRow } from './utils/processCleanupViewTypes'
export { readProcessTryBuild } from './api/processTryBuildApi'
export { useProcessTryBuild, type UseProcessTryBuild } from './hooks/useProcessTryBuild'
export {
  processTryBuildDisplay,
  processTryBuildLinkExpired,
  processTryBuildRefreshDelay,
} from './utils/processTryBuildView'
export {
  PROCESS_TRY_BUILD_COPY,
  PROCESS_TRY_BUILD_LINK_REFRESH_LEAD_MS,
  PROCESS_TRY_BUILD_NOT_SHOWN_TITLE,
  PROCESS_TRY_BUILD_REFRESH_FLOOR_MS,
} from './utils/processTryBuildViewConstants'
export type {
  ProcessTryBuildCheck,
  ProcessTryBuildCheckRow,
  ProcessTryBuildDisplay,
  ProcessTryBuildDownload,
  ProcessTryBuildStatus,
  ProcessTryBuildTone,
  ProcessTryBuildView,
} from './utils/processTryBuildViewTypes'
export {
  openTestAppPage,
  readTestSession,
  startTestSession,
  stopTestSession,
} from './api/testSessionApi'
export { TestAppPageStore } from './hooks/testAppPageStore'
export { TestAppRefusals, testAppRefusals } from './hooks/testAppRefusals'
export {
  useTestAppPage,
  useTestAppShown,
  type UseTestAppPage,
  type UseTestAppPageOptions,
} from './hooks/useTestAppPage'
export { testAppOpensHere, testAppPageCover } from './utils/testAppPage'
export type {
  TestAppPage,
  TestAppPageCover,
  TestAppPagePhase,
  TestAppPageState,
} from './utils/testAppPageTypes'
export { TestSessionStore } from './hooks/testSessionStore'
export { useTestSession, type UseTestSession } from './hooks/useTestSession'
export { testSessionDisplay } from './utils/testSessionView'
export {
  TEST_APP_PAGE_COPY,
  TEST_SESSION_COPY,
  TEST_SESSION_EVENT,
  TEST_SESSION_LINE_LABELS,
  TEST_SESSION_SHOWN_LINES,
  TEST_SESSION_STOP_CONFIRM_COPY,
} from './utils/testSessionViewConstants'
export type {
  TestSession,
  TestSessionAction,
  TestSessionCount,
  TestSessionDisplay,
  TestSessionHelper,
  TestSessionHelperRow,
  TestSessionHelperStatus,
  TestSessionLine,
  TestSessionLineKind,
  TestSessionLineRow,
  TestSessionLog,
  TestSessionPart,
  TestSessionPending,
  TestSessionProof,
  TestSessionProofRow,
  TestSessionState,
  TestSessionStatus,
  TestSessionTone,
  TestSessionView,
} from './utils/testSessionViewTypes'
export { qrCodePath } from './utils/qrCodePath'
export { QR_CODE_QUIET_MODULES } from './utils/qrCodePathConstants'
export type { QrCodePath } from './utils/qrCodePathTypes'
export {
  storyNoteAuthorLabel,
  storyNoteFormError,
  storyNoteFormValues,
  storyNotePatch,
  storyNotesOf,
} from './utils/storyNotes'
export {
  EMPTY_STORY_NOTE_FORM,
  STORY_NOTE_AUTHOR_LABELS,
  STORY_NOTES_COPY,
} from './utils/storyNotesConstants'
export type { StoryNoteFormValues, StoryNotesTarget } from './utils/storyNotesTypes'
export {
  byChatListAttention,
  chatListBackNotice,
  chatListFilterCounts,
  chatListHiddenNotice,
  chatListPool,
  chatListRow,
  chatListSections,
  isChatInChatList,
  matchesChatListFilter,
  withChatListHidden,
} from './utils/chatList'
export {
  CHAT_LIST_COPY,
  CHAT_LIST_EMPTY,
  CHAT_LIST_FILTERS,
  CHAT_LIST_GROUP_MAIN_TITLE,
  CHAT_LIST_NOTICE_MS,
  CHAT_LIST_SUBS,
  chatListShownNotice,
} from './utils/chatListConstants'
export type {
  ChatListChat,
  ChatListFilter,
  ChatListNotice,
  ChatListPlacement,
  ChatListRow,
  ChatListRowInput,
  ChatListScope,
  ChatListSection,
  ChatListWork,
} from './utils/chatListTypes'
export { useChatList } from './hooks/useChatList'
export {
  chatReturnsToList,
  isChatArchivedFromList,
  isChatClosedToList,
  isChatHiddenFromList,
} from 'thefactory-tools/utils'
export { listDropSide, listReorderToIndex } from './utils/listReorder'
export {
  listDragSlot,
  listMoveTarget,
  listRevealOffset,
  listRowShift,
  listSettleOffset,
  listSlotTops,
} from './utils/listDragSlots'
export type { ListDropSide, ListDropTarget, ListReveal } from './utils/listReorderTypes'
export {
  launchSuggestionBody,
  launchSuggestionPicks,
  launchSuggestionProofEdits,
  launchSuggestionRows,
  workLaunchChatAgent,
  workLaunchOptions,
} from './utils/workLaunchView'
export * from './utils/workLaunchViewConstants'
export type {
  LaunchSuggestionBody,
  LaunchSuggestionInput,
  LaunchSuggestionPicks,
  LaunchSuggestionRow,
  WorkLaunchChoice,
  WorkLaunchOptionView,
} from './utils/workLaunchViewTypes'
export { storyLaunchGrant, type StoryLaunchGrantInput } from './utils/storyLaunchGrant'
export {
  startStoryWorkRequest,
  useLaunchSuggestion,
  useProjectWorkLaunch,
  useWorkLaunchAgent,
  type LaunchSuggestionState,
  type StoryWorkStarted,
} from './hooks/useWorkLaunch'
export { startRequestWork } from './hooks/useCrossProjectRequests'
export { useStartWork, type StartWorkState } from './hooks/useStartWork'
export { useStoryReadinessFix } from './hooks/useStoryReadinessFix'
export type { StartWorkOutcome, StartWorkTarget } from './utils/workLaunchViewTypes'
export { useFeatureRequestStart, type FeatureRequestStart } from './hooks/useFeatureRequestStart'

export {
  addProcessLaunchVariant,
  isProcessLaunchOneRef,
  leaveProcessLaunchField,
  pressProcessLaunch,
  processLaunchDraft,
  processLaunchFieldMarked,
  processLaunchGaps,
  processLaunchGapsLine,
  processLaunchInputValues,
  processLaunchLayout,
  processLaunchMarked,
  processLaunchPatchLabel,
  processLaunchPlainProblem,
  processLaunchProblem,
  processLaunchProblems,
  processLaunchProblemTone,
  processLaunchRefMarked,
  processLaunchRefRowKey,
  processLaunchRefToggleLabel,
  processLaunchRepos,
  processLaunchShortRef,
  processLaunchShown,
  processLaunchVariantId,
  processLaunchVariantRows,
  processLaunchPatchSource,
  processLaunchPatchFromTools,
  processLaunchVariants,
  removeProcessLaunchVariant,
  setProcessLaunchRef,
  setProcessLaunchValue,
  setProcessLaunchVariantField,
  setProcessLaunchVariantLabel,
  toggleProcessLaunchOneRef,
} from './utils/processLaunchForm'
export {
  PROCESS_LAUNCH_COPY,
  PROCESS_LAUNCH_PATCH_SOURCES,
} from './utils/processLaunchFormConstants'
export {
  filterProcessLaunchRefChoices,
  isProcessLaunchRefPicked,
  processLaunchRefChoices,
  processLaunchRefRows,
  processLaunchRefStep,
  processLaunchRefTyped,
} from './utils/processLaunchRefChoices'
export {
  PROCESS_LAUNCH_REF_COMMITS,
  PROCESS_LAUNCH_REF_COPY,
} from './utils/processLaunchRefChoicesConstants'
export type {
  ProcessLaunchRefBranch,
  ProcessLaunchRefChoice,
  ProcessLaunchRefCommit,
  ProcessLaunchRefRow,
  ProcessLaunchRefSource,
} from './utils/processLaunchRefChoicesTypes'
export {
  useProcessLaunchRefChoices,
  type UseProcessLaunchRefChoices,
} from './hooks/useProcessLaunchRefChoices'
export { patchToolsChipOf, toolsFileChipOwner } from './utils/toolsFileChip'
export { TOOLS_SCOPE_LABEL } from './utils/toolsFileChipConstants'
export type { ToolsFileChipView } from './utils/toolsFileChipTypes'
export type {
  ProcessLaunchDraft,
  ProcessLaunchFieldDraft,
  ProcessLaunchFocus,
  ProcessLaunchGap,
  ProcessLaunchInputValues,
  ProcessLaunchLayout,
  ProcessLaunchNoteName,
  ProcessLaunchPatchSource,
  ProcessLaunchProblem,
  ProcessLaunchProblemTone,
  ProcessLaunchRefDraft,
  ProcessLaunchRepo,
  ProcessLaunchRepos,
  ProcessLaunchValueDraft,
  ProcessLaunchVariantChip,
  ProcessLaunchVariantDraft,
  ProcessLaunchVariantRow,
} from './utils/processLaunchFormTypes'
export {
  isProcessReportAccepted,
  isProcessVariantRun,
  isProcessVariantStep,
  processVariantJoinLine,
  processVariantRunView,
  processVariantHeading,
  processVariantLanes,
  processVariantReport,
  processVariantSteps,
} from './utils/processVariantView'
export { processVariantChildView } from './utils/processVariantChild'
export { PROCESS_VARIANT_BADGE, PROCESS_VARIANT_COPY } from './utils/processVariantViewConstants'
export { scriptLogSections, scriptStepLogView } from './utils/scriptStepLogView'
export {
  SCRIPT_ASK_BADGE,
  SCRIPT_SOURCE_BADGES,
  SCRIPT_STEP_LOG_COPY,
  SCRIPT_TAKE_OVER_BADGE,
  SCRIPT_TAKE_OVER_BADGES,
} from './utils/scriptStepLogViewConstants'
export type {
  ScriptLogBadge,
  ScriptLogRowView,
  ScriptLogSectionView,
  ScriptStepLogView,
} from './utils/scriptStepLogViewTypes'
export type {
  ProcessRunEvidenceGroupView,
  ProcessVariantChildView,
  ProcessVariantFact,
  ProcessVariantFindings,
  ProcessVariantLane,
  ProcessVariantLaneStatus,
  ProcessVariantLanesView,
  ProcessVariantRecording,
  ProcessVariantReportView,
  ProcessVariantRunView,
  ProcessVariantSection,
  ProcessVariantStepLog,
} from './utils/processVariantViewTypes'
export {
  isStartProcessRunGrant,
  processLaunchScopeOf,
  processRunAskView,
  processRunLaunchGrant,
  processRunPreviewBody,
  processRunStartBody,
  startProcessRunGrantSummary,
} from './utils/processRunLaunchGrant'
export type {
  ProcessLaunchStart,
  ProcessRunGrantSummary,
  ProcessRunLaunchGrantInput,
  ProcessRunPreviewBody,
  ProcessRunStartBody,
} from './utils/processRunLaunchGrantTypes'
export {
  PROCESS_RUN_START_BODY_KEYS,
  PROCESS_RUN_START_CHECKOUT_KEYS,
  PROCESS_RUN_START_GROUP_KEYS,
} from './utils/processRunLaunchGrantConstants'
export { launchGroupStoryOptions } from './utils/launchGroupStory'
export { processGroupParentLink } from './utils/processGroupParent'
export { processRunGroupStoryStep } from './utils/processRunGroupStory'
export { PROCESS_RUN_GROUP_STORY_COPY } from './utils/processRunGroupStoryConstants'
export { PROCESS_GROUP_PARENT_COPY } from './utils/processGroupParentConstants'
export type { ProcessGroupParentLink } from './utils/processGroupParentTypes'
export {
  LAUNCH_GROUP_STORY_COPY,
  LAUNCH_GROUP_STORY_PLANNER_VALUE,
} from './utils/launchGroupStoryConstants'
export type { LaunchGroupStoryOption } from './utils/launchGroupStoryTypes'
export { processLaunchDrafts } from './hooks/processLaunchDrafts'
export { processLaunchStarts } from './hooks/processLaunchStarts'
export {
  useLaunchableProcesses,
  useStorylessProcesses,
  useProcessLaunchStart,
  useProcessRunLaunch,
} from './hooks/useProcessRunLaunch'
export type { UseProcessLaunchStart, UseProcessRunLaunch } from './hooks/useProcessRunLaunch'
export { START_PROCESS_RUN_TOOL_NAME } from './utils/pendingToolGrantsConstants'
export {
  blankProcessInput,
  blankProcessInputField,
  isSeededProcess,
  processExpandChoices,
  processExpandOf,
  PROCESS_EDITOR_COPY,
  PROCESS_INPUT_KIND_LABELS,
  processDefinitionInputProblems,
  processInputKindChoices,
  processRunsWithoutStory,
  processStartsFromForm,
  setProcessInput,
  withProcessExpand,
} from './utils/processEditorInputs'
export {
  launchProcessChoices,
  launchProcessPickers,
  processChecksModeChoices,
  processChecksPicker,
  processStepCheckIds,
  processStepKindChoices,
  processChoosingInputs,
  processFromInputChoices,
  processFromInputLine,
  processLoopLimit,
  processLoopRule,
  processSpendCapField,
  processSpendCapLine,
  processStepChecksLabel,
  processStepChecksMode,
  processStepSource,
  withProcessCheckToggled,
  withProcessChecksMode,
  withProcessSpendCap,
  withProcessStepKind,
  withProcessStepSource,
} from './utils/processStepRules'
export {
  PROCESS_LARGE_REPEAT_ITERATIONS,
  PROCESS_LOOP_MAX_ITERATIONS_LIMIT,
} from 'thefactory-tools/constants'
export type {
  ProcessChecksPickerView,
  ProcessChecksPickOption,
  ProcessPickChoice,
  ProcessSpendCapFieldView,
  ProcessStepSource,
} from './utils/processStepRulesTypes'
export { readColleagueReviewCommits } from './api/colleagueReviewApi'
export { reviewCommitsOfState, reviewCommitsView } from './utils/reviewCommits'
export { REVIEW_COMMITS_TEXT } from './utils/reviewCommitsConstants'
export type {
  ReviewCommits,
  ReviewCommitsState,
  ReviewCommitsView,
  ReviewPullRequestCommits,
  ReviewPullRequestCommitsState,
} from './utils/reviewCommitsTypes'
export { ReviewCommitsStore } from './hooks/reviewCommitsStore'
export { reviewCommitsStoreFor, useReviewCommits } from './hooks/useReviewCommits'
export { reviewReplyLine, reviewReplyView, waitingReviewReply } from './utils/reviewReply'
export {
  REVIEW_REPLY_BANNER_DEFAULT_LAYOUT,
  REVIEW_REPLY_BANNER_LAYOUT_LABELS,
  REVIEW_REPLY_BANNER_LAYOUTS,
  REVIEW_REPLY_PREVIEW_CHARS,
  REVIEW_REPLY_PREVIEW_LINES,
  REVIEW_REPLY_TEXT,
} from './utils/reviewReplyConstants'
export type {
  ReviewReplyBannerLayout,
  ReviewReplySource,
  ReviewReplyView,
} from './utils/reviewReplyTypes'
export { reviewChatSlotKind } from './utils/reviewChatSlot'
export type { ReviewChatSlotKind } from './utils/reviewChatSlotTypes'
export {
  reviewRunFollowsMerge,
  reviewRunRoundNow,
  reviewRunTitle,
  reviewRunWorkingView,
  ticketReviewLiveRun,
  ticketReviewRunCardKind,
  ticketReviewRunLine,
} from './utils/ticketReviewRun'
export type {
  ReviewedTicket,
  ReviewRunWorkingView,
  TicketReviewRunCardKind,
} from './utils/ticketReviewRunTypes'
export { useTicketReviewRun, type UseTicketReviewRun } from './hooks/useTicketReviewRun'
export { useRunTitle } from './hooks/useRunTitle'
export { reviewRunRoundSuffix } from './utils/ticketReviewRunConstants'
export {
  groupTicketPath,
  groupTicketRunPath,
  groupTicketSidebarView,
  groupTicketsPath,
} from './utils/groupTicketSidebar'
export {
  GROUP_TICKET_SIDEBAR_DEFAULT_ROW_LOOK,
  GROUP_TICKET_SIDEBAR_ROW_LOOK_LABELS,
  GROUP_TICKET_SIDEBAR_ROW_LOOKS,
  GROUP_TICKET_SIDEBAR_TEXT,
} from './utils/groupTicketSidebarConstants'
export type {
  GroupTicketSidebarGroup,
  GroupTicketSidebarRowLook,
  GroupTicketSidebarSection,
  GroupTicketSidebarView,
} from './utils/groupTicketSidebarTypes'
export {
  isRunChatStep,
  runConversationOpenKey,
  runConversationView,
} from './utils/processRunConversation'
export { RUN_CONVERSATION_COPY } from './utils/processRunConversationConstants'
export type { RunConversationState, RunConversationView } from './utils/processRunConversationTypes'
export {
  ticketRunIndex,
  ticketRunMergeKeys,
  ticketRunOpenWords,
  ticketRunState,
} from './utils/ticketRunState'
export { useReviewMergeJobs, useTicketRuns, type UseTicketRuns } from './hooks/useTicketRuns'
export {
  NO_TICKET_RUNS,
  TICKET_RUN_DEFAULT_LAYOUT,
  TICKET_RUN_LAYOUT_LABELS,
  TICKET_RUN_LAYOUTS,
  TICKET_RUN_NAMES,
  TICKET_RUN_TEXT,
} from './utils/ticketRunStateConstants'
export type {
  TicketRunIndex,
  TicketRunKind,
  TicketRunLayout,
  TicketRunOpen,
  TicketRunState,
  TicketRunSubject,
} from './utils/ticketRunStateTypes'
export { useReviewChatSlot, type UseReviewChatSlot } from './hooks/useReviewChatSlot'
export { reviewReplyBoxOffer, reviewReplySources } from './utils/reviewReply'
export * from './utils/runThroughReport'
export * from './utils/runThroughReportConstants'
export type * from './utils/runThroughReportTypes'
export * from './utils/runThroughIssueReview'
export * from './utils/runThroughIssueReviewConstants'
export type * from './utils/runThroughIssueReviewTypes'
export * from './utils/walkthroughScrubber'
export * from './utils/walkthroughScrubberConstants'
export type * from './utils/walkthroughScrubberTypes'
export {
  useRunThroughIssueReview,
  type UseRunThroughIssueReview,
  type UseRunThroughIssueReviewOptions,
} from './hooks/useRunThroughIssueReview'
export * from './utils/evidenceReference'
export * from './utils/evidenceReferenceConstants'
export { EVIDENCE_MOMENT_LINK_PARAM } from './utils/evidenceLinkConstants'
export type * from './utils/evidenceReferenceTypes'
export { EvidenceReferenceStore, evidenceReferenceKey } from './hooks/evidenceReferenceStore'
export { useEvidenceReference, type UseEvidenceReference } from './hooks/useEvidenceReference'
export * from './utils/processAgentPause'
export * from './utils/processAgentPauseConstants'
export type * from './utils/processAgentPauseTypes'
export { useAgentPauseDecision, type UseAgentPauseDecision } from './hooks/useAgentPauseDecision'
export {
  boxBetween,
  canGoBack,
  canGoForward,
  driverOf,
  fitFrame,
  frameSrc,
  isMarkable,
  keyInput,
  noteLabel,
  noteTitle,
  noteWhere,
  pickRing,
  shortSelector,
  shownSession,
  remoteBrowserBarName,
  stagedAppNote,
  toChatAppNote,
  toPagePoint,
  viewBoxOf,
  type RemoteBrowserKeyPress,
} from './utils/remoteBrowser'
export {
  agentActivityCaption,
  agentActivityMark,
  agentPageCaption,
  agentPageOf,
  driverBadge,
} from './utils/remoteBrowserAgent'
export {
  REMOTE_BROWSER_AGENT_CLEAR_MS,
  REMOTE_BROWSER_AGENT_DRAW_MS,
  REMOTE_BROWSER_AGENT_MOVE_MS,
  REMOTE_BROWSER_AGENT_TEXT,
  REMOTE_BROWSER_SCROLL_DIRECTIONS,
  REMOTE_BROWSER_EMPTY_STATE,
  REMOTE_BROWSER_EVENT,
  REMOTE_BROWSER_MESSAGE,
  REMOTE_BROWSER_MIN_MARK_PX,
  REMOTE_BROWSER_MODES,
  REMOTE_BROWSER_MOVE_EVERY_MS,
  REMOTE_BROWSER_NAMED_KEYS,
  REMOTE_BROWSER_PICK_RING_PX,
  REMOTE_BROWSER_RESIZE_AFTER_MS,
  REMOTE_BROWSER_TEXT,
  REMOTE_BROWSER_LOCAL_ADDRESS_CODE,
  REMOTE_BROWSER_RECORDING_IDLE,
  REMOTE_BROWSER_RECORDING_MAX_SEC,
  REMOTE_BROWSER_RECORDING_WARN_LEFT_MS,
  REMOTE_BROWSER_RECORDING_TICK_MS,
  REMOTE_BROWSER_RECORDING_CAP_SLACK_SEC,
} from './utils/remoteBrowserConstants'
export {
  remoteBrowserBarRecording,
  remoteBrowserLocalRefusalOf,
  remoteBrowserRecordingCapped,
  remoteBrowserRecordingNotice,
  remoteBrowserRecordingPill,
} from './utils/remoteBrowserRecording'
export { useRemoteBrowserRecordingPill } from './hooks/useRemoteBrowserRecordingPill'
export {
  momentWithPage,
  notesPageEntries,
  recordingPageName,
  recordingPageStrip,
} from './utils/recordingPages'
export { RECORDING_PAGES_TEXT } from './utils/recordingPagesConstants'
export type * from './utils/recordingPagesTypes'
export { attachmentEarlierNotes } from './utils/attachmentEarlierNotes'
export { attachmentDrawnNotes } from './utils/attachmentViewerMarks'
export type * from './utils/remoteBrowserTypes'
export { normalizeAddress, shortAddress } from './utils/webAddress'
export { remoteBrowserMarks } from './utils/remoteBrowserMarks'
export { RemoteBrowserStore } from './utils/remoteBrowserStore'
export { REMOTE_BROWSER_ROUTES } from './api/remoteBrowserApi'
export {
  useRemoteBrowser,
  type UseRemoteBrowserOptions,
  type UseRemoteBrowserResult,
} from './hooks/useRemoteBrowser'
export { useAgentDriving } from './hooks/useAgentDriving'
export { agentDriving, isPointingToolName } from './utils/agentDriving'
export type * from './utils/agentDrivingTypes'
export * from './utils/workQueue'
export * from './utils/workQueueConstants'
export type * from './utils/workQueueTypes'
export {
  addToWorkQueue,
  moveInWorkQueue,
  readProcessRunSlots,
  readRunSlots,
  readWorkQueue,
  removeFromWorkQueue,
} from './api/workQueueApi'
export { useWorkQueue, type UseWorkQueue, type UseWorkQueueOptions } from './hooks/useWorkQueue'
export { RUN_SLOTS_COPY, RUN_SLOTS_POLL_MS } from './utils/runSlotsConstants'
export {
  runSlotsChipText,
  runSlotsChipView,
  runSlotsPanelView,
  stripRunSlotWaitParenthetical,
} from './utils/runSlots'
export type {
  RunSlotsChipText,
  RunSlotsChipView,
  RunSlotsPanelView,
  RunSlotsRowView,
} from './utils/runSlotsTypes'
export { useRunSlots, type UseRunSlots } from './hooks/useRunSlots'
export * from './utils/supervisorPanel'
export * from './hooks/useDeferredAnswer'
export * from './hooks/useCauseAnswers'
export { causeAnsweredLine, causeMissedLine, causeMissedToast } from './utils/causeAnswer'
export type {
  CauseAnswered,
  CauseCard,
  CauseMissedRun,
  CauseMissWhy,
} from './utils/causeAnswerTypes'
export * from './hooks/useRunCauseGroup'
export * from './utils/supervisorCauseAsk'
export * from './utils/supervisorCauseAskConstants'
export type * from './utils/supervisorCauseAskTypes'
export * from './utils/supervisorPanelConstants'
export type * from './utils/supervisorPanelTypes'
export * from './utils/fullAutoCard'
export * from './utils/fullAutoCardConstants'
export type * from './utils/fullAutoCardTypes'
export * from './utils/supervisorDrawer'
export * from './utils/supervisorDrawerConstants'
export type * from './utils/supervisorDrawerTypes'
export {
  readScopeStops,
  readSupervisor,
  switchSupervisor,
  undoSupervisorAction,
} from './api/supervisorApi'
export { useSupervisor, type UseSupervisor, type UseSupervisorOptions } from './hooks/useSupervisor'
export { useSupervisorDrawer } from './hooks/useSupervisorDrawer'
export {
  useScopeManagerDefaults,
  type UseScopeManagerDefaults,
} from './hooks/useScopeManagerDefaults'
export { readScopeManagerDefaults, saveScopeManagerDefaults } from './api/managerDefaultsApi'
export * from './utils/scopeManagerDefaults'
export * from './utils/scopeManagerDefaultsConstants'
export type * from './utils/scopeManagerDefaultsTypes'
export { useScopeMemory, type UseScopeMemoryOptions } from './hooks/useScopeMemory'
export { readScopeMemory, saveScopeMemory } from './api/scopeMemoryApi'
export * from './utils/scopeMemory'
export * from './utils/scopeMemoryConstants'
export type * from './utils/scopeMemoryTypes'
export * from './utils/stopFinding'
export * from './utils/stopFindingConstants'
export type * from './utils/stopFindingTypes'
export { useRunFullAuto, type UseRunFullAuto } from './hooks/useRunFullAuto'
export { useRunChatFullAuto, type UseRunChatFullAuto } from './hooks/useRunChatFullAuto'
export * from './utils/launchPlanning'
export * from './utils/launchPlanningConstants'
export type * from './utils/launchPlanningTypes'
export * from './utils/storyReadinessView'
export * from './utils/storyReadinessViewConstants'
export type * from './utils/storyReadinessViewTypes'
export * from './utils/storiesLoad'
export * from './utils/storiesLoadConstants'
export * from './utils/tryItView'
export * from './utils/tryItViewConstants'
export type * from './utils/tryItViewTypes'
export { useTryItUrl, type UseTryItUrl } from './hooks/useTryItUrl'
export {
  useEvidenceGrantUrl,
  type EvidenceGrantMint,
  type UseEvidenceGrantUrl,
} from './hooks/useEvidenceGrantUrl'
export * from './utils/deployment'
export * from './utils/deploymentConstants'
export * from './utils/deploymentNpm'
export type * from './utils/deploymentTypes'
export * from './utils/deploymentPage'
export type * from './utils/deploymentPageTypes'
export * from './hooks/useDeployments'
export { DeploymentStore } from './hooks/deploymentStore'
export * from './hooks/useDeploymentOpenSteps'
export * from './hooks/useDeploymentFixerTranscript'
export * from './hooks/useDeploymentRecipeDraft'
export * from './hooks/useDeploymentNeedsYouCount'

// A project's goal loop: rounds towards one approved goal, kept only when they measure better.
export * from './utils/goalLoopFormat'
export * from './utils/goalLoopView'
export * from './utils/goalLoopAgents'
export * from './utils/goalLoopAgentWork'
export * from './utils/goalLoopPaused'
export * from './utils/goalLoopWork'
export * from './utils/goalLoopChart'
export * from './utils/goalLoopActions'
export * from './utils/goalLoopViewConstants'
export type * from './utils/goalLoopViewTypes'
export { GoalLoopStore } from './hooks/goalLoopStore'
export * from './hooks/useGoalLoop'
export * from './hooks/useGoalAgentList'
export * from './hooks/useGoalLoopNavState'
export {
  appPointingModesOf,
  attachmentFileNotes,
  attachmentFileOf,
  attachmentWithPagesVisited,
  attachmentLinesTarget,
  attachmentNoteSource,
  attachmentNoteTicks,
  attachmentPlaceOf,
  attachmentPointingAdapter,
  attachmentPointingFirstMode,
  attachmentPointingModes,
  attachmentPointingPlace,
  attachmentVideoFlagNote,
  attachmentVideoFlags,
  attachmentWhere,
  attachmentWholeTarget,
  momentClock,
  momentTimeOf,
} from './utils/attachmentPointing'
export {
  ATTACHMENT_KIND_NAMES,
  ATTACHMENT_MOMENT_STEPS_PER_SEC,
  ATTACHMENT_POINTING_FIRST_MODE,
  ATTACHMENT_POINTING_HINTS,
  ATTACHMENT_POINTING_MODES_OF,
  ATTACHMENT_POINTING_TEXT,
  ATTACHMENT_VIEWER_OF_FORM,
} from './utils/attachmentPointingConstants'
export type * from './utils/attachmentPointingTypes'
export { attachmentTileOf } from './utils/attachmentTile'
export { appNoteGroups } from './utils/appNoteGroups'
export type * from './utils/appNoteGroupsTypes'
export { attachmentNotesPanelNotes, nextNotesPanel, notesPanelView } from './utils/notesPanel'
export { NOTES_PANEL_START, NOTES_PANEL_TEXT } from './utils/notesPanelConstants'
export type * from './utils/notesPanelTypes'
export { useNotesPanel, useNotesPanelShownNote, type UseNotesPanel } from './hooks/useNotesPanel'
export { sentNoteFileNotes, sentNoteOpening } from './utils/sentNoteOpening'
export type * from './utils/sentNoteOpeningTypes'
export {
  agentPageNow,
  chatFileEarlierNotes,
  chatFilePointable,
  composerNoteChatOpening,
  messageClock,
  nextChatFile,
  openedSentNoteId,
  openedSentNoteOf,
  pointAtChatFile,
  sentNoteChatOpening,
} from './utils/chatFileOpening'
export type * from './utils/chatFileOpeningTypes'
export { appNoteToolRow } from './utils/appNoteToolRows'
export {
  APP_NOTE_TOOL_FILE_ARGS,
  APP_NOTE_TOOL_LABELS,
  APP_NOTE_TOOL_ROW_TEXT,
} from './utils/appNoteToolRowsConstants'
export type * from './utils/appNoteToolRowsTypes'
export {
  attachedHtmlFrameMessage,
  attachedHtmlFrameStart,
  attachedHtmlNoteSource,
  attachedHtmlOnFile,
  nextAttachedHtmlFrame,
} from './utils/attachedHtmlFrame'
export type * from './utils/attachedHtmlFrameTypes'
export { useAttachedHtmlFrameHost } from './hooks/useAttachedHtmlFrameHost'
export {
  markdownBlockAt,
  markdownBlocksOf,
  markdownHeadingAt,
  markdownOutlineOf,
} from './utils/markdownBlocks'
export type * from './utils/markdownBlocksTypes'
export {
  pdfFindOnPage,
  pdfFitWidthScale,
  pdfNextRotation,
  pdfPageAtScroll,
  pdfPageWithin,
  pdfTextLayerRuns,
  pdfZoomStep,
} from './utils/pdfDocument'
export { PDF_ROTATIONS, PDF_VIEWER_TEXT, PDF_ZOOM_STEPS } from './utils/pdfDocumentConstants'
export type * from './utils/pdfDocumentTypes'
export { PdfDocumentModel } from './utils/PdfDocumentModel'
export { PdfDocumentTextModel } from './utils/PdfDocumentTextModel'
export { useChatPdfWords } from './hooks/useChatPdfWords'
export { useChatPdfPageAddresses, type ChatPdfPageAddressOf } from './hooks/useChatPdfPageAddresses'
export {
  readAttachedHtmlSettings,
  useAttachedHtmlSettings,
  writeAttachedHtmlSettings,
  type UseAttachedHtmlSettings,
} from './hooks/useAttachedHtmlSettings'
export {
  useAttachmentPointing,
  type AttachmentMediaState,
  type AttachmentPointing,
  type UseAttachmentPointingOptions,
} from './hooks/useAttachmentPointing'
export {
  readChatAttachmentMedia,
  readChatDocumentTextOf,
  type ChatAttachmentMedia,
} from './api/attachmentMediaApi'
export {
  pickedTakePlan,
  referenceSuggestions,
  suggestedReferences,
  takeTogetherView,
  ticketKeysOfText,
  withPickedTicket,
  withReferencePicked,
} from './utils/ticketTakeTogether'
export { TAKE_TOGETHER_SUGGESTIONS, TAKE_TOGETHER_TEXT } from './utils/ticketTakeTogetherConstants'
export type {
  PickedTakePlan,
  TakeTogetherReferencesView,
  TakeTogetherTicket,
  TakeTogetherView,
} from './utils/ticketTakeTogetherTypes'
export { CLI_AGENT_CARD_TEXT, CLI_AGENT_NAMES } from './utils/cliAgentCardConstants'
export {
  cliAgentCardNotice,
  cliAgentCardOpen,
  cliAgentName,
  cliImageStartErrorsLeft,
  cliLoginLineView,
  withCliAgentCardOpen,
} from './utils/cliAgentCardUtils'
export type {
  CliAgentCardNotice,
  CliAgentCardNoticeContext,
  CliLoginLineContext,
  CliLoginLineLogin,
  CliLoginLineView,
  CliPlanKeptOnLeave,
} from './utils/cliAgentCardTypes'
export { useCliAgentCardsOpen, type UseCliAgentCardsOpen } from './hooks/useCliAgentCardsOpen'
export { useBuildElapsed } from './hooks/useBuildElapsed'
export { useCliPlanKeptOnLeave, useCommitOnLeave } from './hooks/useCommitOnLeave'
export {
  groupReferenceOnlyRows,
  isReferenceOnly,
  withReferenceOnly,
} from './utils/groupReferenceOnly'
export { GROUP_REFERENCE_ONLY_COPY } from './utils/groupReferenceOnlyConstants'
export type {
  GroupReferenceOnlyChange,
  GroupReferenceOnlyRow,
} from './utils/groupReferenceOnlyTypes'
export { useGroupReferenceOnly, type UseGroupReferenceOnly } from './hooks/useGroupReferenceOnly'
export { groupTicketMoveFailedLine, groupTicketMoveRows } from './utils/groupTicketMove'
export { GROUP_TICKET_MOVE_COPY } from './utils/groupTicketMoveConstants'
export type { GroupTicketMoveRow, GroupTicketMoveView } from './utils/groupTicketMoveTypes'
export { useGroupTicketMove, type UseGroupTicketMove } from './hooks/useGroupTicketMove'
export {
  groupSignOffDeployTick,
  groupSignOffDeployment,
  groupSignOffDeploymentIds,
  withDeployThen,
} from './utils/groupSignOffDeploy'
export { GROUP_SIGN_OFF_DEPLOY_TEXT } from './utils/groupSignOffDeployConstants'
export type {
  GroupSignOffDeployRow,
  GroupSignOffDeploymentView,
  GroupSignOffDeploys,
  GroupSignOffDeployStatus,
  GroupSignOffDeployTick,
} from './utils/groupSignOffDeployTypes'
export {
  gitCredentialConnectionOptions,
  gitCredentialConnectionState,
  gitCredentialTokenCreate,
  gitCredentialTokenDraftOf,
  gitCredentialTokenFieldProblem,
  gitCredentialTokenPatch,
  gitCredentialTokenReady,
  gitCredentialTokenRow,
  withTokenChoice,
} from './utils/gitCredentialToken'
export { GIT_CREDENTIAL_TOKEN_COPY } from './utils/gitCredentialTokenConstants'
export type {
  GitCredentialConnectionOption,
  GitCredentialConnectionState,
  GitCredentialTokenChoice,
  GitCredentialTokenDraft,
  GitCredentialTokenRowView,
} from './utils/gitCredentialTokenTypes'
