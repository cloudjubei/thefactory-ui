// Public surface for @uikit/native.
// React Native peers of `src/web/`. May import @uikit/tokens and @uikit/headless.
//
// Conventions mirror `src/web/index.ts`: components are surfaced as named
// exports regardless of whether the underlying module uses `export default`;
// types travel with their component as `<ComponentName>Props`.

export * from '../tokens/native'

// Hooks — runtime theme accessor (NativeWind-driven). Every chrome / surface
// component that switches colours on theme change reads through this hook.
export { useNativeTheme, type NativeThemeValue } from './hooks/useNativeTheme'
export { useProjectReferenceRenderer, useReferenceRenderer } from './hooks/useReferenceRenderer'
export { default as ReferenceRenderingProvider } from './compound/ReferenceRenderingProvider'

// Primitives
export { default as Alert, type AlertProps, type AlertVariant } from './primitives/Alert'
export { Button, type ButtonProps, type ButtonVariant, type ButtonSize } from './primitives/Button'
export {
  default as IconButton,
  type IconButtonProps,
  type IconButtonSize,
} from './primitives/IconButton'
export { default as DotBadge, type DotBadgeProps } from './primitives/DotBadge'
export { default as Field, type FieldProps } from './primitives/Field'
export { Input, type InputProps, type InputSize } from './primitives/Input'
export {
  ConfirmDialog,
  Modal,
  type ConfirmDialogProps,
  type ModalProps,
  type ModalSize,
} from './primitives/Modal'
export { OverlayProvider, OverlayPortal, useHasOverlayProvider } from './primitives/Overlay'
export {
  default as FullScreenOverlay,
  type FullScreenOverlayProps,
} from './primitives/FullScreenOverlay'
export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  type SelectContentProps,
  type SelectGroupProps,
  type SelectItemProps,
  type SelectProps,
  type SelectTriggerProps,
  type SelectTriggerSize,
  type SelectValueProps,
} from './primitives/Select'
export {
  default as SegmentedControl,
  type SegmentedControlProps,
  type SegmentedOption,
  type SegmentedSize,
} from './primitives/SegmentedControl'
export {
  default as Skeleton,
  SkeletonText,
  type SkeletonProps,
  type SkeletonTextProps,
} from './primitives/Skeleton'
export { default as Spinner, type SpinnerProps } from './primitives/Spinner'
export { default as SpinnerWithDot, type SpinnerWithDotProps } from './primitives/SpinnerWithDot'
export { Slider, type SliderProps } from './primitives/Slider'
export { SecretInput, type SecretInputProps } from './primitives/SecretInput'
export { Switch, type SwitchProps } from './primitives/Switch'
export { TurnLimitField, type TurnLimitFieldProps } from './compound/TurnLimitField'
export {
  default as ProcessPipeline,
  type ProcessPipelineProps,
} from './compound/process/ProcessPipeline'
export {
  default as AgentPausePanel,
  AgentPauseMarker,
  type AgentPausePanelProps,
} from './compound/process/AgentPauseStep'
export type { NativeAnswerFiles } from './compound/process/answerFilesNativeTypes'
export { default as StepsStrip, type StepsStripProps } from './compound/process/StepsStrip'
export {
  default as ProcessRunChip,
  type ProcessRunChipProps,
} from './compound/process/ProcessRunChip'
export { default as ProcessesView } from './screens/ProcessesView'
export { default as LoopView, type LoopViewProps } from './screens/LoopView'
export { default as GoalLoopPage, type GoalLoopPageProps } from './compound/goalLoop/GoalLoopPage'
export {
  default as ProcessRunsView,
  RunRow,
  RunSection,
  type ProcessRunsViewProps,
} from './screens/ProcessRunsView'
export {
  default as OwnerToolsTabConnected,
  OwnerToolsFileScreen,
  OwnerToolsFileScreenConnected,
  OwnerToolsPanel,
  OwnerToolsTab,
  type OwnerToolsFileScreenConnectedProps,
  type OwnerToolsFileScreenProps,
  type OwnerToolsPanelProps,
  type OwnerToolsTabConnectedProps,
  type OwnerToolsTabProps,
} from './screens/OwnerToolsView'
export {
  default as ToolsStoryList,
  type ToolsStoryListItem,
  type ToolsStoryListProps,
} from './compound/ownerTools/ToolsStoryList'
export {
  default as ToolsRemoteSettings,
  ToolsRemoteSection,
  type ToolsRemoteSectionProps,
  type ToolsRemoteSettingsProps,
} from './compound/settings/ToolsRemoteSection'
export {
  default as ProcessScriptPick,
  type ProcessScriptPickProps,
} from './compound/process/ProcessScriptPick'
export {
  default as EvidenceView,
  EvidenceViewBody,
  type EvidenceViewBodyProps,
  type EvidenceViewProps,
} from './screens/EvidenceView'
export {
  default as ProcessGroupRunsView,
  type ProcessGroupRunsViewProps,
} from './screens/ProcessGroupRunsView'
export {
  default as ProcessGroupPipeline,
  ProcessGroupLegCard,
  type ProcessGroupLegCardProps,
  type ProcessGroupPipelineProps,
} from './compound/process/ProcessGroupPipeline'
export {
  default as ProcessGroupRunChatButton,
  type ProcessGroupRunChatButtonProps,
} from './compound/process/ProcessGroupRunChatButton'
export {
  default as GroupStoriesList,
  type GroupStoriesListProps,
} from './compound/groupStories/GroupStoriesList'
export {
  default as GroupStoryPage,
  type GroupStoryPageProps,
} from './compound/groupStories/GroupStoryPage'
export {
  GroupStoryFormDialog,
  GroupStoryFormFields,
  type GroupStoryFormDialogProps,
  type GroupStoryFormProps,
} from './compound/groupStories/GroupStoryForm'
export {
  default as GroupStoryRunDialog,
  type GroupStoryRunDialogProps,
  type GroupStoryRunStarted,
} from './compound/groupStories/GroupStoryRunDialog'
export {
  default as PartOfGroupStoryChip,
  type PartOfGroupStoryChipProps,
} from './compound/groupStories/PartOfGroupStoryChip'
export {
  GroupStoryChip,
  GroupStoryRunStatus,
  GroupStoryStoryChip,
  GroupStoryToneBadge,
  type GroupStoryChipTone,
} from './compound/groupStories/GroupStoryBits'
export {
  GroupStoriesScreen,
  GroupToolsStories,
  GroupToolsStoriesSection,
  GroupStoryScreen,
  type GroupStoriesScreenProps,
  type GroupStoryScreenProps,
} from './compound/groupStories/GroupStoryScreens'
export {
  default as ProcessGroupRunChip,
  type ProcessGroupRunChipProps,
} from './compound/process/ProcessGroupRunChip'
export {
  default as ProcessGroupParkReview,
  type ProcessGroupParkReviewProps,
} from './compound/process/ProcessGroupParkReview'
export { Textarea, type TextareaProps } from './primitives/Textarea'
export {
  ToastProvider,
  useSignedInToasts,
  useToast,
  type ToastMessage,
  type ToastVariant,
} from './primitives/Toast'
export {
  default as Tooltip,
  type TooltipPlacement,
  type TooltipProps,
  type TooltipSideAlign,
  type TooltipVariant,
} from './primitives/Tooltip'

// Compounds
export { BranchChip, type BranchChipProps, type BranchChipType } from './compound/BranchChip'
export {
  default as DependencyChip,
  type DependencyChipKind,
  type DependencyChipProps,
  type DependencyChipVariant,
} from './compound/DependencyChip'
export { FeatureCard, type FeatureCardData, type FeatureCardProps } from './compound/FeatureCard'
export {
  FeatureRequestCard,
  type FeatureRequestCardData,
  type FeatureRequestCardProps,
  type FeatureRequestCardStatus,
} from './compound/FeatureRequestCard'
export {
  default as FeatureRequestBriefCard,
  type FeatureRequestBriefCardProps,
} from './compound/FeatureRequestBriefCard'
export {
  default as FeatureRequestDecision,
  type FeatureRequestDecisionProps,
} from './compound/FeatureRequestDecision'
export {
  default as FeatureRequestFullView,
  type FeatureRequestFullViewProps,
} from './compound/FeatureRequestFullView'
export {
  default as IncomingFeatureRequestCard,
  FeatureRequestProvenance,
  type IncomingFeatureRequestCardProps,
} from './compound/IncomingFeatureRequestCard'
export {
  default as NotificationBadge,
  getNotificationBadgeColor,
  type NotificationBadgeColor,
  type NotificationBadgeProps,
} from './compound/NotificationBadge'
export {
  default as StatusControl,
  STATUS_DOT_COLOR,
  STATUS_LABELS,
  STATUS_ORDER,
  statusKey,
  statusLabel,
  type StatusControlProps,
  type StatusSemanticKey,
  type StoryStatus,
} from './compound/StatusControl'
export { StoryCard, type StoryCardData, type StoryCardProps } from './compound/StoryCard'
export {
  PROJECT_ICON_REGISTRY,
  PROJECT_ICONS,
  renderProjectIcon,
  type ProjectIconKey,
} from './compound/projectIcons'
export { default as CodeInfoChip, type CodeInfoChipProps } from './compound/CodeInfoChip'
export { renderLanguageIcon, type CodeInfoLanguage } from './compound/codeInfoIcons'
export {
  default as ActionMenu,
  type ActionMenuItem,
  type ActionMenuProps,
} from './compound/ActionMenu'
export {
  default as ContextFillChip,
  type ContextFillChipAppearance,
  type ContextFillChipProps,
} from './compound/chips/ContextFillChip'
export {
  default as ContextFillBody,
  type ContextFillBodyProps,
} from './compound/chips/ContextFillBody'
export { default as CostChip, type CostChipProps } from './compound/chips/CostChip'
export {
  default as PlanWindowChip,
  type PlanWindowChipProps,
} from './compound/chips/PlanWindowChip'
export { default as ToneBadge, type ToneBadgeProps } from './compound/chips/ToneBadge'
export { default as LoopChip, type LoopChipProps } from './compound/chips/LoopChip'
export { default as DurationChip, type DurationChipProps } from './compound/chips/DurationChip'
export { default as ProjectChip, type ProjectChipProps } from './compound/chips/ProjectChip'
export { default as ToolsFileChip, type ToolsFileChipProps } from './compound/chips/ToolsFileChip'
export { default as ProjectName, type ProjectNameProps } from './compound/chips/ProjectName'
export { useScrollRevealFor } from './hooks/useScrollRevealFor'
export { useKeepInView } from './hooks/useKeepInView'
export { ScrollRevealProvider, useScrollReveal } from './compound/ScrollRevealContext'
export type { RevealScroller, RevealTarget, ScrollReveal } from './compound/scrollRevealTypes'
export {
  default as StatusChip,
  type ChipState,
  type StatusChipProps,
} from './compound/chips/StatusChip'
export { default as TurnChip, type TurnChipProps } from './compound/chips/TurnChip'
export { default as CheckChip, type CheckChipProps } from './compound/chips/CheckChip'
export { default as TicketChip, type TicketChipProps } from './compound/chips/TicketChip'
export {
  default as TicketStatusLozenge,
  type TicketStatusLozengeProps,
} from './compound/chips/TicketStatusLozenge'
export {
  default as TicketCard,
  TicketKeyLink,
  TicketPreviewPanel,
  type TicketCardProps,
  type TicketKeyLinkProps,
  type TicketPreviewPanelProps,
} from './compound/chips/TicketCard'
export {
  default as TicketLinkChip,
  type TicketLinkChipProps,
} from './compound/chips/TicketLinkChip'
export { default as TicketMark, type TicketMarkProps } from './compound/chips/TicketMark'
export {
  default as TicketStatusMoveCard,
  TicketStatusMoveConnected,
  type TicketStatusMoveCardProps,
  type TicketStatusMoveConnectedProps,
} from './compound/chat/TicketStatusMoveCard'
export {
  default as TicketStoryProposalCard,
  TicketStoryProposalConnected,
  type TicketStoryProposalCardProps,
  type TicketStoryProposalConnectedProps,
} from './compound/chat/TicketStoryProposalCard'
export {
  default as GroupTicketsList,
  type GroupTicketsListProps,
} from './compound/groupStories/GroupTicketsList'
export {
  default as ColleagueReviewPasteBox,
  ColleagueReviewPasteForm,
  type ColleagueReviewPasteBoxProps,
  type ColleagueReviewPasteFormProps,
} from './compound/groupStories/ColleagueReviewPasteBox'
export {
  default as ColleagueReviewCard,
  ColleagueReviewConnected,
  MergeSection as ReviewMergeSection,
  type ColleagueReviewCardProps,
  type ColleagueReviewConnectedProps,
} from './compound/chat/ColleagueReviewCard'
export {
  default as ColleagueReviewDecisionCard,
  ColleagueReviewDecisionPanel,
  RunPushApprovalCard,
  RunReviewDecisionCard,
  type ColleagueReviewDecisionCardProps,
  type ColleagueReviewDecisionPanelProps,
  type RunReviewDecisionCardProps,
} from './compound/chat/ColleagueReviewDecisionCard'
export {
  default as RunOutsideWaitCard,
  type RunOutsideWaitCardProps,
} from './compound/process/RunOutsideWaitCard'
export {
  default as RunStopCauseCard,
  type RunStopCauseCardProps,
} from './compound/process/RunStopCauseCard'
export { default as RunWaitCard, type RunWaitCardProps } from './compound/process/RunWaitCard'
export {
  default as LaunchWaitFields,
  type LaunchWaitFieldsProps,
} from './compound/chat/LaunchWaitFields'
export {
  default as ReviewBranchRows,
  type ReviewBranchRowsProps,
} from './compound/process/ReviewBranchRows'
export {
  GroupTicketsScreen,
  openStartedReview,
  type GroupTicketsScreenProps,
} from './compound/groupStories/GroupTicketsScreen'
export {
  default as GroupTicketPage,
  type GroupTicketPageActions,
  type GroupTicketPageProps,
} from './compound/groupStories/GroupTicketPage'
export {
  GroupTicketPageScreen,
  type GroupTicketPageScreenProps,
} from './compound/groupStories/GroupTicketPageScreen'
export {
  default as GroupTicketTabsSettings,
  GroupTicketTabsPanel,
  type GroupTicketTabsPanelProps,
  type GroupTicketTabsSettingsProps,
} from './compound/settings/GroupTicketTabsSettings'
export {
  default as GroupReferenceOnlySettings,
  GroupReferenceOnlyPanel,
  type GroupReferenceOnlyPanelProps,
} from './compound/settings/GroupReferenceOnlySettings'
export {
  default as GroupTicketTabsProposal,
  GroupTicketTabsSuggestionCard,
  type GroupTicketTabsProposalProps,
  type GroupTicketTabsSuggestionCardProps,
} from './compound/settings/GroupTicketTabsSuggestion'
export {
  default as TicketMoveField,
  type TicketMoveFieldProps,
} from './compound/chat/TicketMoveField'
export {
  default as TicketMoveFields,
  type TicketMoveFieldsProps,
} from './compound/chat/TicketMoveFields'
export {
  default as LoomWalkthroughPanel,
  type LoomWalkthroughPanelProps,
} from './compound/process/signoff/LoomWalkthroughPanel'
export {
  default as GroupSignOff,
  type GroupSignOffProps,
} from './compound/process/signoff/GroupSignOff'
export type { GroupRecordingControls } from './compound/process/signoff/GroupRecordingPanel'
export {
  default as GroupSignOffDemo,
  GroupSignOffDemoCard,
  type GroupSignOffDemoCardProps,
} from './compound/process/signoff/GroupSignOffDemo'
export {
  default as SignOffOutputPanel,
  type SignOffOutputPanelProps,
} from './compound/process/signoff/SignOffOutputPanel'
export {
  default as TicketPostNote,
  type TicketPostNoteProps,
} from './compound/process/signoff/TicketPostNote'
export { default as HandoffButton, type HandoffButtonProps } from './compound/chips/HandoffButton'
export {
  default as SetUpWithAgentButton,
  type SetUpWithAgentButtonProps,
} from './compound/chips/SetUpWithAgentButton'
export { default as HelpChip, type HelpChipProps } from './compound/chips/HelpChip'
export { default as RefChip, type RefChipKind, type RefChipProps } from './compound/chips/RefChip'
export { default as CommitChip, type CommitChipProps } from './compound/chips/CommitChip'
export {
  default as CommitChipBase,
  CommitCard,
  type CommitCardProps,
  type CommitChipBaseProps,
} from './compound/chips/CommitChipBase'
export { CommitOpenerProvider, useCommitOpener } from './compound/chips/CommitOpenerContext'
export type { CommitOpener } from './compound/chips/commitOpenerTypes'
export { default as ReferenceChip, type ReferenceChipProps } from './compound/chips/ReferenceChip'
export {
  default as ReferencePreviewSheet,
  type ReferencePreviewSheetProps,
} from './compound/chips/ReferencePreviewSheet'
export {
  default as RunReferenceChip,
  type RunReferenceChipProps,
} from './compound/chips/RunReferenceChip'
export {
  default as NeedsYouReferenceChip,
  NeedsYouReferenceChipView,
  type NeedsYouReferenceChipProps,
  type NeedsYouReferenceChipViewProps,
} from './compound/chips/NeedsYouReferenceChip'
export {
  default as EvidenceReferenceChip,
  EvidenceReferenceChipView,
  type EvidenceReferenceChipProps,
  type EvidenceReferenceChipViewProps,
} from './compound/chips/EvidenceReferenceChip'
export {
  default as RunActionButton,
  type RunActionButtonProps,
} from './compound/chips/RunActionButton'
export {
  default as DependencyBullet,
  type DependencyBulletProps,
  type DependencyCardShape,
  type ResolvedDependency,
} from './compound/stories/DependencyBullet'
export { default as DependencyRef, type DependencyRefProps } from './compound/stories/DependencyRef'
export {
  default as FeatureMovedNow,
  type FeatureMovedNowProps,
} from './compound/stories/FeatureMovedNow'
export {
  default as ExclamationChip,
  type ExclamationChipProps,
} from './compound/stories/ExclamationChip'
export {
  default as FeatureKindChip,
  type FeatureKindChipProps,
} from './compound/stories/FeatureKindChip'
export {
  default as StoryAndFeatureCallout,
  type StoryAndFeatureCalloutProps,
} from './compound/stories/StoryAndFeatureCallout'
export { default as WarningChip, type WarningChipProps } from './compound/stories/WarningChip'
export {
  default as AcceptanceOutsideNotice,
  type AcceptanceOutsideNoticeProps,
} from './compound/stories/AcceptanceOutsideNotice'
export {
  default as AcceptanceOutsideMark,
  type AcceptanceOutsideMarkProps,
} from './compound/stories/AcceptanceOutsideMark'
export {
  default as AcceptanceCriteriaList,
  type AcceptanceCriteriaListProps,
} from './compound/stories/AcceptanceCriteriaList'
export {
  default as AgentModelQuickSelect,
  type AgentModelQuickSelectProps,
  type ModelQuickSelectOption,
} from './compound/agents/AgentModelQuickSelect'
export {
  default as AgentRunBullet,
  type AgentRunBulletData,
  type AgentRunBulletProps,
} from './compound/agents/AgentRunBullet'
export {
  default as AgentRunRowCard,
  type AgentRunRowCardData,
  type AgentRunRowCardProps,
} from './compound/agents/AgentRunRowCard'
export {
  ModelChip,
  type ModelChipConfig,
  type ModelChipMode,
  type ModelChipProps,
  type ModelPriceRecord,
} from './compound/ModelChip'
export {
  default as RunAgentButton,
  AGENT_RUN_TYPES,
  AGENT_RUN_TYPE_LABELS,
  type AgentRunType,
  type RunAgentButtonProps,
} from './compound/RunAgentButton'
export {
  default as StoryForm,
  type StoryFormHandle,
  type StoryFormProps,
  type StoryFormValues,
} from './compound/StoryForm'
export { PathDisplay, splitPath, type PathDisplayProps } from './compound/PathDisplay'
export {
  default as FileDisplay,
  type FileDisplayProps,
  type UikitFileMeta,
} from './compound/files/FileDisplay'
export { default as FileSelector, type FileSelectorProps } from './compound/files/FileSelector'
export {
  default as ContextFileChip,
  type ContextFileChipProps,
} from './compound/stories/ContextFileChip'
export { default as RichText, type RichTextProps } from './compound/files/RichText'
export {
  default as ReferenceTextarea,
  type ReferenceTextareaProps,
} from './compound/files/ReferenceTextarea'
export {
  default as GroupHome,
  type GroupHomeProjectCard,
  type GroupHomeProps,
} from './compound/GroupHome'
export {
  default as GroupHomeConnected,
  type GroupHomeConnectedProps,
} from './compound/GroupHomeConnected'
export {
  default as GroupConstellation,
  type GroupConstellationProps,
} from './compound/groupHome/GroupConstellation'
export { default as BottomSheet, type BottomSheetProps } from './primitives/BottomSheet'
export { default as ChatBody, type ChatBodyProps } from './compound/chat/ChatBody'
export type { NativeAttachmentImages } from './compound/chat/chatNativeTypes'
export {
  default as PendingMessagesStack,
  type PendingMessagesStackProps,
} from './compound/chat/PendingMessagesStack'
export {
  default as CliRunArtifactPanel,
  type CliRunArtifactPanelProps,
} from './compound/chat/CliRunArtifactPanel'
// The review surfaces' host slots: saving a file, and the app's video player for walkthroughs.
export type {
  InlineVideo,
  InlineVideoHandle,
  MediaHost,
  SaveFileHandler,
  SaveFileRequest,
} from './compound/chat/signoff/signoffTypes'
export { MediaHostProvider, useMediaHost } from './compound/chat/signoff/MediaHostContext'
export {
  default as WalkthroughTab,
  type WalkthroughTabProps,
} from './compound/chat/signoff/WalkthroughTab'
export {
  default as RunThroughTab,
  type RunThroughTabProps,
} from './compound/chat/signoff/RunThroughTab'
export { default as TryItTab, type TryItTabProps } from './compound/chat/signoff/TryItTab'
export { ChatChangesBar, type ChatChangesBarProps } from './compound/chat/ChatChangesBar'
export {
  ChatChangesBarConnected,
  type ChatChangesBarConnectedProps,
} from './compound/chat/ChatChangesBarConnected'
export { ChatChangesMarker, type ChatChangesMarkerProps } from './compound/chat/ChatChangesMarker'
export {
  ChatChangesMarkerConnected,
  type ChatChangesMarkerConnectedProps,
} from './compound/chat/ChatChangesMarkerConnected'
export { ChatReviewScreen, type ChatReviewScreenProps } from './compound/chat/ChatReviewScreen'
export {
  ChatReviewScreenConnected,
  type ChatReviewScreenConnectedProps,
} from './compound/chat/ChatReviewScreenConnected'
export {
  default as EvidenceImageOverlay,
  type EvidenceImageOverlayProps,
} from './compound/chat/EvidenceImageOverlay'
export {
  default as EvidenceTargetOverlay,
  type EvidenceTargetOverlayProps,
} from './compound/chat/EvidenceTargetOverlay'
export { default as ChatHeader, type ChatHeaderProps } from './compound/chat/ChatHeader'
export { default as ChatKindTile, type ChatKindTileProps } from './compound/chat/ChatKindTile'
export {
  default as ChatSettingsMenu,
  type ChatSettingsMenuProps,
} from './compound/chat/ChatSettingsMenu'
export { default as ChatNotifySettings } from './compound/settings/ChatNotifySettings'
export {
  default as ChatNotifyLevelPicker,
  type ChatNotifyLevelPickerProps,
} from './compound/chat/ChatNotifyLevelPicker'
export {
  default as AgentExchangeBlock,
  type AgentExchangeBlockProps,
} from './compound/chat/AgentExchangeBlock'
export {
  ManagerBriefCardView,
  ManagerCardView,
  ManagerEscalationCardView,
  ManagerOutcomeCardView,
  ManagerStopLine,
  type ManagerCardLinks,
} from './compound/chat/ManagerCards'
export {
  default as ChatSettingsDropdown,
  type ChatSettingsDropdownProps,
  type CompletionSettingsLike,
  type ToolToggle,
} from './compound/chat/ChatSettingsDropdown'
export {
  default as HistorySummarizationSettings,
  type HistorySummarization,
  type HistorySummarizationSettingsProps,
} from './compound/chat/HistorySummarizationSettings'
export {
  default as MessageSanitizationSettings,
  type MessageSanitization,
  type MessageSanitizationSettingsProps,
} from './compound/chat/MessageSanitizationSettings'
export {
  default as ChatTopicCreateModal,
  type ChatTopicCreateModalProps,
} from './compound/chat/ChatTopicCreateModal'
export {
  default as SystemPromptViewerModal,
  type SystemPromptViewerModalProps,
} from './compound/chat/SystemPromptViewerModal'
export {
  default as AgentQuestionCard,
  type AgentQuestionCardProps,
} from './compound/chat/AgentQuestionCard'
export {
  default as LaunchCapsFields,
  type LaunchCapsFieldsProps,
} from './compound/chat/LaunchCapsFields'
export {
  default as ProjectDefaultCapsField,
  type ProjectDefaultCapsFieldProps,
} from './compound/projects/ProjectDefaultCapsField'
export {
  default as ProjectFakeDataInProductField,
  type ProjectFakeDataInProductFieldProps,
} from './compound/projects/ProjectFakeDataInProductField'
export {
  default as LaunchFakeDataChoice,
  type LaunchFakeDataChoiceProps,
} from './compound/chat/LaunchFakeDataChoice'
export {
  default as StuckCard,
  type StuckCardLayout,
  type StuckCardProps,
} from './compound/chat/StuckCard'
export {
  default as CredentialCaptureCard,
  type CredentialCaptureCardProps,
} from './compound/chat/CredentialCaptureCard'
export { default as UsageModal, type UsageModalProps } from './compound/chat/UsageModal'
export {
  default as UsageModalConnected,
  type UsageModalConnectedProps,
} from './compound/chat/UsageModalConnected'
export {
  default as MessageUsageSheet,
  type MessageUsageSheetProps,
} from './compound/chat/MessageUsageSheet'
export {
  default as ChatInput,
  type ChatInputAttachment,
  type ChatInputProps,
} from './compound/chat/ChatInput'
export {
  default as ScreenshotAnnotationPanel,
  type ScreenshotAnnotationPanelProps,
} from './compound/chat/ScreenshotAnnotationPanel'
export { default as AppNoteRows, type AppNoteRowsProps } from './compound/chat/AppNoteRows'
export { default as AppPointingBar, type AppPointingBarProps } from './compound/chat/AppPointingBar'
export {
  default as ComposerAddMenu,
  type ComposerAddMenuProps,
} from './compound/chat/ComposerAddMenu'
export { default as SentAppNotes, type SentAppNotesProps } from './compound/chat/SentAppNotes'
export {
  default as ComposerRecordingRows,
  type ComposerRecordingRowsProps,
} from './compound/chat/ComposerRecordingRows'
export {
  default as ComposerEvidenceProject,
  type ComposerEvidenceProjectProps,
} from './compound/chat/ComposerEvidenceProject'
export { default as SentRecordings, type SentRecordingsProps } from './compound/chat/SentRecordings'
export { default as AppPageNotes, type AppPageNotesProps } from './compound/chat/AppPageNotes'
export { default as PageBesideChat, type PageBesideChatProps } from './compound/chat/PageBesideChat'
export {
  default as PointingDock,
  PointingCloseButton,
  PointingLiveDot,
  PointingModeIcon,
  type PointingDockProps,
} from './compound/chat/pointing/PointingDock'
export { default as AppNoteGroupHead } from './compound/chat/AppNoteGroupHead'
export {
  default as AttachmentViewer,
  type AttachmentViewerProps,
} from './compound/chat/attachments/AttachmentViewer'
export {
  default as AttachmentPointingDock,
  type AttachmentPointingDockProps,
} from './compound/chat/attachments/AttachmentPointingDock'
export {
  default as AttachmentNotesPanel,
  type AttachmentNotesPanelProps,
} from './compound/chat/attachments/AttachmentNotesPanel'
export {
  default as AttachmentTile,
  type AttachmentTileProps,
} from './compound/chat/attachments/AttachmentTile'
export {
  default as ChatVideoTile,
  type ChatVideoTileProps,
} from './compound/chat/attachments/ChatVideoTile'
export {
  ChatAttachmentsProvider,
  useChatAttachments,
} from './compound/chat/attachments/ChatAttachmentsContext'
export type * from './compound/chat/attachments/attachmentViewerTypes'
export {
  default as AppPageCaptureLayer,
  type AppPageCaptureLayerProps,
} from './compound/chat/AppPageCaptureLayer'
export { default as AppNotePicture, type AppNotePictureProps } from './compound/chat/AppNotePicture'
export { default as AppNoteNumber, type AppNoteNumberProps } from './compound/chat/AppNoteNumber'
export { default as MessageList, type MessageListProps } from './compound/chat/MessageList'
export { default as MessageRow, type MessageRowProps } from './compound/chat/MessageRow'
export { default as ChatStopCard, type ChatStopCardProps } from './compound/chat/ChatStopCard'
export {
  default as ToolCallCard,
  type ToolCallCardProps,
} from './compound/chat/ToolCall/ToolCallCard'
export {
  default as BackgroundJobLine,
  type BackgroundJobLineProps,
} from './compound/chat/ToolCall/BackgroundJobLine'
export {
  default as SendChatMessagePreview,
  type SendChatMessagePreviewProps,
} from './compound/chat/SendChatMessagePreview'
export {
  default as SendChatMessageCard,
  type SendChatMessageCardProps,
} from './compound/chat/SendChatMessageCard'
export {
  default as ToolPreviewSheet,
  type ToolPreviewSheetProps,
} from './compound/chat/ToolCall/ToolPreviewSheet'
export {
  FieldDiff,
  InlineOldNew,
  MonoText,
  NewContentOnly,
  PatchPreview,
  PreLimited,
  ReorderList,
  Row,
  SecondaryText,
  SectionTitle,
  SmallBadge,
  WriteMultiToolsPreview,
  WriteToolsPreview,
  renderToolPreviewNative,
  type FeatureShape,
  type RenderToolPreviewArgs,
  type StoryShape,
  type ToolPreview,
  type ToolPreviewHooks,
  type WriteMultiToolsPreviewProps,
  type WriteToolsPreviewProps,
} from './compound/chat/toolPreviews'
export {
  default as ChatDynamicContextModal,
  type ChatDynamicContextModalProps,
} from './compound/chat/ChatDynamicContextModal'
export { default as ChatDebugModal, type ChatDebugModalProps } from './compound/chat/ChatDebugModal'
export {
  default as SystemPromptBubble,
  type SystemPromptBubbleProps,
} from './compound/chat/SystemPromptBubble'
export { default as ThinkingRow, type ThinkingRowProps } from './compound/chat/ThinkingRow'

// Timeline / Gantt compound (project timeline screen — body)
export {
  TimelineGantt,
  type TimelineGanttLabel,
  type TimelineGanttProps,
  type TimelineGanttStory,
} from './compound/timeline/TimelineGantt'

// Status / shell compounds
export {
  default as DisconnectedBanner,
  type DisconnectedBannerProps,
} from './compound/DisconnectedBanner'
export { default as AppHeader, type AppHeaderProps } from './compound/shell/AppHeader'
export {
  default as NavDrawer,
  type NavDrawerGroup,
  type NavDrawerItem,
  type NavDrawerProps,
} from './compound/shell/NavDrawer'
export { default as NavIndicator, type NavIndicatorProps } from './compound/shell/NavIndicator'
export {
  default as ProjectViewSwitch,
  type ProjectViewSwitchProps,
} from './compound/shell/ProjectViewSwitch'
export { default as InkBadge, type InkBadgeProps } from './compound/shell/InkBadge'
export { default as ScreenShell, type ScreenShellProps } from './compound/shell/ScreenShell'
export { default as LeaveGuard } from './compound/shell/LeaveGuard'

// Text / code viewers
export { default as Markdown, type MarkdownProps } from './compound/Markdown'
export { default as Code, type CodeProps } from './compound/Code'
export { TerminalOutput, type TerminalOutputProps } from './compound/TerminalOutput'
export {
  default as FileMentionsTextarea,
  type FileMentionsTextareaHandle,
  type FileMentionsTextareaProps,
} from './compound/files/FileMentionsTextarea'

// Rich-input compounds (FeatureForm + DependencySelector)
export {
  default as DependencySelector,
  type DependencySelectorProps,
} from './compound/stories/DependencySelector'
export {
  default as FeatureForm,
  type FeatureFormHandle,
  type FeatureFormProps,
  type FeatureFormValues,
  type FeatureFormInitialValues,
} from './compound/stories/FeatureForm'

export {
  default as FileTree,
  type FileTreeEntry,
  type FileTreeProps,
} from './compound/files/FileTree'
export { default as ImageViewer, type ImageViewerProps } from './compound/files/ImageViewer'
export {
  default as DragReorderList,
  type DragReorderListProps,
} from './compound/lists/DragReorderList'
export { default as FileTypeIcon, type FileTypeIconProps } from './compound/files/FileTypeIcon'
export {
  default as ToolsFilePicker,
  type ToolsFilePickerProps,
} from './compound/files/ToolsFilePicker'
export {
  default as FilePaneHeader,
  type FilePaneHeaderProps,
} from './compound/files/FilePaneHeader'
export { default as FileMergeDialog } from './compound/files/FileMergeDialog'
export {
  default as FilePreviewSheet,
  type FilePreviewSheetProps,
} from './compound/files/FilePreviewSheet'
export {
  default as FilePreviewSheetConnected,
  type FilePreviewSheetConnectedProps,
} from './compound/files/FilePreviewSheetConnected'
export {
  default as ProjectFileChip,
  type ProjectFileChipProps,
} from './compound/files/ProjectFileChip'
// The app's clipboard, handed to the shared views through `ClipboardHostProvider`,
// so this barrel stays free of `expo-clipboard`.
export { ClipboardHostProvider, useClipboardHost } from './compound/ClipboardHostContext'
export type { ClipboardHost } from './compound/clipboardHostTypes'

// Search — a project's files, stories, features and notes in one search.
export {
  default as ProjectSearchView,
  type ProjectSearchViewProps,
} from './compound/search/ProjectSearchView'
// Design — a project's design files in miniature and full screen, the compare,
// its storage meter, and the chip a design reference renders as. The web view
// and PDF view come from the app through `DesignHostProvider`, so this barrel
// stays free of `react-native-webview`.
export { DesignHostProvider, useDesignHost } from './compound/design/DesignHostContext'
export type { DesignHost } from './compound/design/designNativeTypes'
export {
  default as DesignFileThumb,
  type DesignFileThumbProps,
} from './compound/design/DesignFileThumb'
export {
  default as DesignFileBody,
  type DesignFileBodyProps,
} from './compound/design/DesignFileBody'
export {
  default as DesignFileViewer,
  type DesignFileViewerProps,
} from './compound/design/DesignFileViewer'
export {
  default as DesignCompareOverlay,
  type DesignCompareOverlayProps,
  type DesignCompareSide,
} from './compound/design/DesignCompareOverlay'
export {
  default as DesignReferenceChip,
  type DesignReferenceChipProps,
} from './compound/design/DesignReferenceChip'
export {
  default as DesignProposalChip,
  type DesignProposalChipProps,
} from './compound/design/DesignProposalChip'
export {
  default as GroupStoryLinkChip,
  type GroupStoryLinkChipProps,
} from './compound/chips/GroupStoryLinkChip'
export { default as ChatMadeItems, type ChatMadeItemsProps } from './compound/chat/ChatMadeItems'
export {
  DesignStorageMeter,
  DesignStorageWarning,
  type DesignStorageMeterProps,
} from './compound/design/DesignStorageMeter'
export { default as StorageUsageRows } from './compound/design/StorageUsageRows'

// Git screen compounds
export { default as UnifiedDiff, type UnifiedDiffProps } from './compound/git/UnifiedDiff'
export {
  default as BinaryDiffView,
  type BinaryDiffViewProps,
  type BinaryDiffRecovery,
} from './compound/git/BinaryDiffView'
export {
  default as GitFileRow,
  type GitFileEntryLike,
  type GitFileRowProps,
} from './compound/git/GitFileRow'
export {
  default as GitFileStatusIcon,
  type GitFileStatusIconProps,
} from './compound/git/GitFileStatusIcon'
export {
  GitFileChangesPills,
  type GitFileChangesPillsProps,
} from './compound/git/GitFileChangesPills'
export { default as CommitGraph, type CommitGraphProps } from './compound/git/CommitGraph'
export {
  default as MergeBranchSheet,
  type MergeBranchSheetProps,
} from './compound/git/MergeBranchSheet'
export {
  default as MergeInProgressBanner,
  type MergeInProgressBannerProps,
} from './compound/git/MergeInProgressBanner'
export {
  default as MergeOutcomeNotice,
  type MergeOutcomeNoticeProps,
} from './compound/git/MergeOutcomeNotice'
export {
  default as MergeChecksResult,
  type MergeChecksResultProps,
} from './compound/git/MergeChecksResult'
export { default as GitErrorAlert, type GitErrorAlertProps } from './compound/git/GitErrorAlert'
export {
  default as DiffOptionsToolbar,
  type DiffOptionsToolbarProps,
} from './compound/git/DiffOptionsToolbar'
export {
  default as GitFileDiffView,
  type GitFileDiffSource,
  type GitFileDiffViewProps,
} from './compound/git/GitFileDiffView'
export {
  default as MergeConflictResolver,
  type MergeConflictResolverProps,
} from './compound/git/MergeConflictResolver'

// Tests screen compounds
export { default as CoverageTable, type CoverageTableProps } from './compound/tests/CoverageTable'
export {
  default as TestCustomConfigInput,
  type TestConfigCandidate,
  type TestConfigEnvVarLike,
  type TestCustomConfigInputProps,
} from './compound/tests/TestCustomConfigInput'
export {
  default as TestResultsList,
  type TestResultsListProps,
} from './compound/tests/TestResultsList'
export {
  default as TestsAggregateBar,
  type TestsAggregateBarProps,
} from './compound/tests/TestsAggregateBar'
export {
  default as TestsProgressBar,
  type TestsProgressBarProps,
} from './compound/tests/TestsProgressBar'
export type {
  CoverageFileStatsLike,
  CoverageResultLike,
  TestFailureLike,
  TestNameLike,
  TestResultLike,
  TestStatusLike,
  TestSummaryLike,
  TestsResultLike,
} from './compound/tests/types'

// Project compounds
export {
  default as ProjectGithubRepoField,
  type ProjectGithubRepoFieldProps,
} from './compound/projects/ProjectGithubRepoField'
export {
  default as TicketConnectionPicker,
  type TicketConnectionPickerProps,
  type TicketConnectionPickerValue,
} from './compound/projects/TicketConnectionPicker'
export {
  default as ProjectCheckEnvField,
  type ProjectCheckEnvFieldProps,
} from './compound/projects/ProjectCheckEnvField'
export {
  default as ProjectCheckCommandsField,
  type ProjectCheckCommandsFieldProps,
} from './compound/projects/ProjectCheckCommandsField'
export {
  default as ProjectGeneratorsField,
  type ProjectGeneratorsFieldProps,
} from './compound/projects/ProjectGeneratorsField'
export {
  default as ProjectEvaluationDefaultsField,
  type ProjectEvaluationDefaultsFieldProps,
} from './compound/projects/ProjectEvaluationDefaultsField'
export {
  default as EvaluationLaunchAskBody,
  type EvaluationLaunchAskBodyProps,
} from './compound/chat/EvaluationLaunchAskBody'
export {
  default as ProjectTicketSettings,
  type ProjectTicketSettingsProps,
} from './compound/projects/ProjectTicketSettings'
export {
  default as ProjectFullViewSetting,
  ProjectFullViewSettingPanel,
  type ProjectFullViewSettingPanelProps,
  type ProjectFullViewSettingProps,
} from './compound/projects/ProjectFullViewSetting'
export {
  default as ProjectTemplateSetting,
  type ProjectTemplateSettingProps,
} from './compound/projects/ProjectTemplateSetting'
export {
  default as ProjectTemplateField,
  type ProjectTemplateFieldProps,
} from './compound/projects/ProjectTemplateField'
export {
  default as ProjectDeviceSettings,
  ProjectDeviceSettingsPanel,
  type ProjectDeviceSettingsPanelProps,
  type ProjectDeviceSettingsProps,
} from './compound/projects/ProjectDeviceSettings'
export {
  default as ProjectCheckHostConsentSettings,
  ProjectCheckHostConsentSettingsPanel,
  type ProjectCheckHostConsentSettingsPanelProps,
  type ProjectCheckHostConsentSettingsProps,
} from './compound/projects/ProjectCheckHostConsentSettings'
export {
  default as ProjectServeSettings,
  ProjectServeSettingsPanel,
  type ProjectServeSettingsPanelProps,
  type ProjectServeSettingsProps,
} from './compound/projects/ProjectServeSettings'
export {
  default as GroupTicketSettings,
  type GroupTicketSettingsProps,
} from './compound/projects/GroupTicketSettings'
export {
  default as AgentTypeSettings,
  type AgentTypeSettingsProps,
} from './compound/settings/AgentTypeSettings'
export {
  default as CapabilitySettings,
  type CapabilitySettingsProps,
} from './compound/settings/CapabilitySettings'
export {
  default as CapabilitySettingsPanel,
  CapabilitySettingsBadge,
  CapabilitySettingRow,
  type CapabilitySettingRowProps,
  type CapabilitySettingsPanelProps,
} from './compound/settings/CapabilitySettingsPanel'
export {
  default as MachineToolsSettings,
  type MachineToolsSettingsProps,
} from './compound/settings/MachineToolsSettings'
export {
  MachineToolsSettingsPanel,
  type MachineToolsSettingsPanelProps,
} from './compound/settings/MachineToolsSettingsPanel'
export {
  MachineToolUpdateFlow,
  type MachineToolUpdateFlowProps,
} from './compound/settings/MachineToolUpdateFlow'
export {
  default as SignOffOutputSettings,
  type SignOffOutputSettingsProps,
} from './compound/settings/SignOffOutputSettings'
export {
  default as SignOffOutputSettingsPanel,
  type SignOffOutputSettingsPanelProps,
} from './compound/settings/SignOffOutputSettingsPanel'
export {
  default as SignOffRecordingSetting,
  type SignOffRecordingSettingProps,
} from './compound/settings/SignOffRecordingSetting'
export {
  default as SignOffEvidenceSettings,
  type SignOffEvidenceSettingsProps,
} from './compound/settings/SignOffEvidenceSettings'
export {
  default as SignOffEvidenceSettingsPanel,
  type SignOffEvidenceSettingsPanelProps,
} from './compound/settings/SignOffEvidenceSettingsPanel'
export {
  default as SignOffEvidenceSection,
  type SignOffEvidenceSectionProps,
} from './compound/process/signoff/SignOffEvidenceSection'
export {
  default as RunSignoffEvidence,
  type RunSignoffEvidenceProps,
} from './compound/process/RunSignoffEvidence'
export { default as BranchCleanUpCard } from './compound/settings/BranchCleanUpCard'
export {
  default as DeliverySettings,
  type DeliverySettingsProps,
} from './compound/settings/DeliverySettings'
export {
  default as DeliverySettingsPanel,
  type DeliverySettingsPanelProps,
} from './compound/settings/DeliverySettingsPanel'
export { default as PublishCard, type PublishCardProps } from './compound/process/PublishCard'
export {
  default as RunPublishNow,
  PublishNowAction,
  type RunPublishNowProps,
  type PublishNowActionProps,
} from './compound/process/RunPublishNow'
export {
  default as TicketUpdateCard,
  GroupTicketUpdatePanel,
  GroupTicketUpdateDraftPanel,
  TicketUpdateDraftCard,
  type TicketUpdateDraftCardProps,
  RunTicketUpdatePanel,
  type TicketUpdateCardProps,
} from './compound/process/TicketUpdateCard'
export {
  default as GroupRunAddLegDialog,
  GroupRunAddLegButton,
  type GroupRunAddLegDialogProps,
} from './compound/process/GroupRunAddLegDialog'
export {
  default as SignOffFileAdd,
  type SignOffFileAddProps,
} from './compound/process/signoff/SignOffFileAdd'
export {
  default as TicketFeedbackCard,
  GroupTicketFeedbackPanel,
  type TicketFeedbackCardProps,
} from './compound/process/TicketFeedbackCard'
export {
  default as NamedLandingForm,
  RunNamedLandingPanel,
  type NamedLandingFormProps,
} from './compound/process/NamedLandingForm'
export {
  default as RunPublishCard,
  type RunPublishCardProps,
} from './compound/process/RunPublishCard'
export {
  default as GroupPublishCard,
  type GroupPublishCardProps,
} from './compound/process/GroupPublishCard'
export {
  default as PublicationChip,
  type PublicationChipProps,
} from './compound/process/PublicationChip'
export {
  default as MergeProgressList,
  MergeProgressRowView,
  type MergeProgressListProps,
} from './compound/process/MergeProgressList'
export {
  default as RunMergeProgress,
  type RunMergeProgressProps,
} from './compound/process/RunMergeProgress'
export {
  default as TicketTransitionField,
  type TicketTransitionFieldProps,
} from './compound/projects/TicketTransitionField'
export {
  default as McpServerSettings,
  McpServerSettingsPanel,
  type McpServerSettingsPanelProps,
  type McpServerSettingsProps,
} from './compound/settings/McpServerSettings'
export {
  default as AgentTypeSlotChooser,
  type AgentTypeSlotChooserProps,
} from './compound/chat/AgentTypeSlotChooser'

// Settings compounds
export {
  default as ProjectNotesSettings,
  type ProjectNotesSettingsProps,
} from './compound/settings/ProjectNotesSettings'
export {
  default as ProjectKnowledgeView,
  type ProjectKnowledgeViewProps,
} from './compound/knowledge/ProjectKnowledgeView'
export {
  default as ProjectKnowledgeViewConnected,
  type ProjectKnowledgeViewConnectedProps,
} from './compound/knowledge/ProjectKnowledgeViewConnected'
export {
  default as GroupSlackSettings,
  SlackReviewSettingsPanel,
  type GroupSlackSettingsProps,
  type SlackReviewSettingsActions,
  type SlackReviewSettingsPanelProps,
} from './compound/settings/GroupSlackSettings'
export {
  default as GroupRecordingsSettings,
  type GroupRecordingsSettingsProps,
  RecordingSitesPanel,
  type RecordingSitesPanelProps,
} from './compound/settings/GroupRecordingsSettings'
export {
  ReviewMergeChecksPanel,
  type ReviewMergeChecksPanelProps,
} from './compound/settings/ReviewMergeChecks'
export {
  default as GroupNotesSettings,
  type GroupNotesSettingsProps,
} from './compound/settings/GroupNotesSettings'
export {
  default as NotesSettings,
  type NotesSettingsProps,
} from './compound/settings/NotesSettings'
export {
  default as VideoSettings,
  VideoSettingsPanel,
  type VideoSettingsPanelProps,
  type VideoSettingsProps,
} from './compound/settings/VideoSettings'
export {
  default as BackendConnectionTest,
  type BackendConnectionTestProps,
} from './compound/settings/BackendConnectionTest'
export {
  default as BackendResetCard,
  type BackendResetCardProps,
} from './compound/settings/BackendResetCard'
export {
  default as DockerDiskPanel,
  type DockerDiskPanelProps,
} from './compound/settings/DockerDiskPanel'
export {
  default as MachineCheckLimitsPanel,
  type MachineCheckLimitsPanelProps,
} from './compound/settings/MachineCheckLimitsPanel'
export { default as MachineCheckLimitsSettingsPanel } from './compound/settings/MachineCheckLimitsSettingsPanel'
export {
  default as UsageSettings,
  type UsageSettingsProps,
} from './compound/settings/UsageSettings'
export {
  CliPlanPanel,
  CliPlanSummary,
  type CliPlanPanelProps,
} from './compound/settings/CliPlanPanel'
export { ProviderBillingBlock } from './compound/settings/ProviderBillingBlock'
export {
  ApiKeyProviderBillingLine,
  ProviderBillingLine,
  type ApiKeyProviderBillingLineProps,
} from './compound/settings/ProviderBillingLine'
export {
  default as UsageSettingsView,
  type UsageSettingsViewProps,
} from './compound/settings/UsageSettingsView'
export {
  default as BadgeSettings,
  type BadgeSettingsProps,
} from './compound/settings/BadgeSettings'
export {
  default as ProjectNotesForm,
  type ProjectNotesFormProps,
  type ProjectNotesFormMode,
} from './compound/settings/ProjectNotesForm'
export {
  default as GitCredentialsForm,
  type GitCredentialsFormProps,
} from './compound/settings/GitCredentialsForm'
export {
  default as GitCredentialTokenField,
  type GitCredentialTokenFieldProps,
} from './compound/settings/GitCredentialTokenField'
export {
  default as GitCredentialTokenLines,
  type GitCredentialTokenLinesProps,
} from './compound/settings/GitCredentialTokenLines'
export { default as GitCredentialSaveError } from './compound/settings/GitCredentialSaveError'
export {
  default as ProviderConnectionsForm,
  type ProviderConnectionsFormProps,
} from './compound/settings/ProviderConnectionsForm'
export { default as ProviderConnectionsSettings } from './compound/settings/ProviderConnectionsSettings'
export {
  default as ConnectionUsedByEditor,
  type ConnectionUsedByEditorProps,
} from './compound/settings/ConnectionUsedByEditor'
export {
  default as ConnectionScopeChip,
  type ConnectionScopeChipProps,
} from './compound/settings/ConnectionScopeChip'
export {
  default as ScopedConnectionsSettings,
  type ScopedConnectionsSettingsProps,
} from './compound/settings/ScopedConnectionsSettings'
export {
  default as NewConnectionForm,
  type NewConnectionFormProps,
} from './compound/settings/NewConnectionForm'
export {
  default as ProviderSignInRow,
  type ProviderSignInRowProps,
} from './compound/settings/ProviderSignInRow'
export {
  default as ImportTicketsModal,
  type ImportTicketsModalProps,
} from './compound/settings/ImportTicketsModal'
export {
  default as LLMConfigForm,
  type LLMConfigFormHandle,
  type LLMConfigFormMode,
  type LLMConfigFormProps,
} from './compound/settings/LLMConfigForm'
export { default as CliConfigForm } from './compound/settings/CliConfigForm'
export {
  default as ProjectOverviewModelField,
  type ProjectOverviewModelFieldProps,
} from './compound/settings/ProjectOverviewModelField'
export {
  default as CliAddCredentialForm,
  type CliAddCredentialFormProps,
} from './compound/settings/CliAddCredentialForm'
export {
  default as LLMProviderIcon,
  LLM_PROVIDER_STYLES,
  type LLMProviderIconProps,
  type LLMProviderId,
} from './compound/LLMProviderIcon'

// Tools screen compounds
export { default as ToolArgInput, type ToolArgInputProps } from './compound/tools/ToolArgInput'
export { default as ToolArgsForm, type ToolArgsFormProps } from './compound/tools/ToolArgsForm'
export { default as ToolListCard, type ToolListCardProps } from './compound/tools/ToolListCard'
export {
  default as ToolResultPanel,
  type ToolResultPanelProps,
  type ToolResultStatus,
} from './compound/tools/ToolResultPanel'

// Chat-view domain types (re-exported from headless for convenience)
export type {
  ChatContextLike,
  ChatLiveStateLike,
  ChatMessageLike,
  MessageUsageLike,
  PendingQuestionGrant,
  PendingToolGrant,
  ToolCallLike,
  ToolResultLike,
  ToolResultTypeLike,
} from '../headless/utils/chatTypes'

// Template picker — native peer of the matching web compound. Same prop API.
//
export { default as AppRunStrip, type AppRunStripProps } from './compound/AppRunStrip'
export {
  default as AppWorkStartSheet,
  type AppWorkStartSheetProps,
} from './compound/AppWorkStartSheet'
export {
  default as OneShotStartCard,
  type OneShotStartCardProps,
} from './compound/chat/OneShotStartCard'
export { default as WorkFilesList, type WorkFilesListProps } from './compound/WorkFilesList'
export {
  default as AppFeatureRequestSheet,
  type AppFeatureRequestSheetProps,
} from './compound/AppFeatureRequestSheet'
export {
  default as LiveDataTaskSourceFields,
  type LiveDataTaskSourceFieldsProps,
} from './compound/LiveDataTaskSourceFields'
// `ProjectAppView` is **deliberately not exported here**. It depends on
// `react-native-webview` (an optional peer), and a top-level barrel
// export would force every native consumer to install + build the native
// binary for that package — crashing at module init otherwise. Import it
// from the dedicated subpath instead: `thefactory-ui/native/ProjectAppView`.
export { default as TemplatePicker, type TemplatePickerProps } from './compound/TemplatePicker'
export {
  default as CreateFromTemplateForm,
  type CreateFromTemplateFormProps,
} from './compound/CreateFromTemplateForm'
export {
  default as SavedRulesSettings,
  type SavedRulesSettingsProps,
} from './compound/rules/SavedRulesSettings'
export { default as ChatMessagingSetting } from './compound/settings/ChatMessagingSetting'
export {
  default as AttachedHtmlSetting,
  type AttachedHtmlSettingProps,
} from './compound/settings/AttachedHtmlSetting'
export {
  default as ChatRulesPanel,
  type ChatRulesPanelProps,
} from './compound/rules/ChatRulesPanel'
export { default as ActionRuleRow, type ActionRuleRowProps } from './compound/rules/ActionRuleRow'
export {
  default as AlwaysAllowControl,
  type AlwaysAllowControlProps,
} from './compound/chat/AlwaysAllowControl'
export {
  default as StoryNotesSection,
  type StoryNotesSectionProps,
} from './compound/stories/StoryNotesSection'
export {
  default as ProcessCleanupCard,
  type ProcessCleanupCardProps,
} from './compound/process/signoff/ProcessCleanupCard'
export {
  default as ProcessTryBuildCard,
  ProcessTryBuildPanel,
  type ProcessTryBuildCardProps,
  type ProcessTryBuildPanelProps,
} from './compound/process/signoff/ProcessTryBuildCard'
export {
  default as TestWithMeCard,
  TestWithMePanel,
  type TestWithMeCardProps,
  type TestWithMePanelProps,
} from './compound/process/signoff/TestWithMeCard'
export {
  default as RunCarriedOutChanges,
  type RunCarriedOutChangesProps,
} from './compound/process/RunCarriedOutChanges'
export { default as ChatList, type ChatListProps } from './compound/chat/ChatList'
export {
  default as AssistantConversationList,
  type AssistantConversationListProps,
} from './compound/chat/AssistantConversationList'
export {
  default as WorkLaunchChooser,
  type WorkLaunchChooserProps,
} from './compound/WorkLaunchChooser'
export {
  default as ProcessLaunchScreen,
  ProcessLaunchVariantScreen,
  processLaunchKey,
  type ProcessLaunchScreenProps,
  type ProcessLaunchVariantScreenProps,
} from './compound/chat/ProcessLaunchScreen'
export {
  default as ProcessLaunchRows,
  type ProcessLaunchRowsProps,
} from './compound/process/ProcessLaunchRows'
export {
  default as ProcessRunLaunchPanel,
  type ProcessRunLaunchPanelProps,
} from './compound/chat/ProcessRunLaunchPanel'
export {
  default as ProcessLaunchFields,
  ProcessLaunchVariantForm,
  type ProcessLaunchFieldsProps,
  type ProcessLaunchNote,
} from './compound/chat/ProcessLaunchFields'
export {
  default as ProcessVariantLanes,
  type ProcessVariantLanesProps,
} from './compound/process/ProcessVariantLanes'
export {
  default as ProcessVariantReport,
  ProcessVariantPage,
  type ProcessVariantReportProps,
} from './compound/process/ProcessVariantReport'
export {
  default as RunReportReview,
  RunReportDecision,
  type RunReportReviewProps,
} from './compound/process/RunReportReview'
export {
  default as RunThroughIssueReview,
  useRunThroughIssueReviewOnPage,
  type RunThroughIssueReviewProps,
} from './compound/process/RunThroughIssueReview'
export {
  default as RunThroughIssueReviewEntry,
  type RunThroughIssueReviewEntryProps,
} from './compound/process/RunThroughIssueReviewEntry'
export {
  default as RunThroughIssueReviewPanel,
  type RunThroughIssueReviewPanelProps,
} from './compound/process/RunThroughIssueReviewPanel'
export {
  default as StoryLaunchDock,
  type StoryLaunchDockProps,
} from './compound/chat/StoryLaunchDock'
export {
  default as LaunchSuggestionPanel,
  type LaunchSuggestionPanelProps,
} from './compound/chat/LaunchSuggestionPanel'
export {
  default as StartWorkDialog,
  type StartWorkDialogProps,
} from './compound/chat/StartWorkDialog'
export * from './compound/remoteBrowser'
export * from './compound/signIn'
export {
  default as NoteForAgentSheet,
  type NoteForAgentSheetProps,
} from './compound/chat/NoteForAgentSheet'
export {
  default as SupervisorButton,
  type SupervisorButtonProps,
} from './compound/supervisor/SupervisorButton'
export {
  default as SupervisorDrawer,
  type SupervisorDrawerProps,
} from './compound/supervisor/SupervisorDrawer'
export {
  default as SupervisorMemoryList,
  type SupervisorMemoryListProps,
} from './compound/supervisor/SupervisorMemoryList'
export { default as QueueChip, type QueueChipProps } from './compound/supervisor/QueueChip'
export {
  default as StopFindingCard,
  type StopFindingCardProps,
} from './compound/supervisor/StopFindingCard'
export {
  default as SupervisorCauseCard,
  type SupervisorCauseCardProps,
} from './compound/supervisor/SupervisorCauseCard'
export {
  default as EvidenceChips,
  type EvidenceChipsProps,
} from './compound/supervisor/EvidenceChips'
export {
  default as FullAutoCard,
  FullAutoChecks,
  type FullAutoCardProps,
} from './compound/supervisor/FullAutoCard'
export {
  default as SupervisorSheet,
  type SupervisorSheetProps,
} from './compound/supervisor/SupervisorSheet'
export {
  default as LaunchPlanFirstToggle,
  type LaunchPlanFirstToggleProps,
} from './compound/chat/LaunchPlanFirstToggle'
export { RunManagerChip, type RunManagerChipProps } from './compound/process/RunManagerChip'
export {
  default as LaunchManagerChip,
  type LaunchManagerChipProps,
} from './compound/chat/LaunchManagerChip'
export {
  default as RunManagerLimits,
  type RunManagerLimitsProps,
} from './compound/process/RunManagerLimits'
export {
  default as RunFullAutoAnswers,
  type RunFullAutoAnswersProps,
} from './compound/process/RunFullAutoAnswers'
export {
  default as StoryReadinessBadge,
  type StoryReadinessBadgeProps,
} from './compound/stories/StoryReadinessBadge'
export {
  default as StoriesLoadError,
  type StoriesLoadErrorProps,
} from './compound/stories/StoriesLoadError'
export {
  default as DeploymentProjectPage,
  type DeploymentProjectPageProps,
} from './compound/deployment/DeploymentProjectPage'
export {
  default as DeploymentProjectScreen,
  type DeploymentProjectScreenProps,
} from './compound/deployment/DeploymentProjectScreen'
export {
  default as DeploymentGroupPage,
  type DeploymentGroupPageProps,
} from './compound/deployment/DeploymentGroupPage'
export {
  default as DeploymentGroupScreen,
  type DeploymentGroupScreenProps,
} from './compound/deployment/DeploymentGroupScreen'
export { default as PlanGatePanel, type PlanGatePanelProps } from './compound/process/PlanGatePanel'
export {
  default as PlanGateFeatureChanges,
  type PlanGateFeatureChangesProps,
} from './compound/process/PlanGateFeatureChanges'
export {
  default as PlanGateMarkChip,
  type PlanGateMarkChipProps,
} from './compound/process/PlanGateMarkChip'
export { default as PlanGateBlock, type PlanGateBlockProps } from './compound/process/PlanGateBlock'
export {
  default as StoryPlanStrip,
  type StoryPlanStripProps,
} from './compound/stories/storyPlan/StoryPlanStrip'
export {
  default as StoryPlanFeatureMark,
  type StoryPlanFeatureMarkProps,
} from './compound/stories/storyPlan/StoryPlanFeatureMark'
export {
  default as StoryPlanFeatureReview,
  type StoryPlanFeatureReviewProps,
} from './compound/stories/storyPlan/StoryPlanFeatureReview'
export {
  default as StoryPlanNewFeatureRow,
  type StoryPlanNewFeatureRowProps,
} from './compound/stories/storyPlan/StoryPlanNewFeatureRow'
export {
  default as StoryPlanOverviewMark,
  type StoryPlanOverviewMarkProps,
} from './compound/stories/storyPlan/StoryPlanOverviewMark'
export {
  default as StoryPlanOverviewReview,
  type StoryPlanOverviewReviewProps,
} from './compound/stories/storyPlan/StoryPlanOverviewReview'
export {
  default as StoryPlanHiddenNote,
  type StoryPlanHiddenNoteProps,
} from './compound/stories/storyPlan/StoryPlanHiddenNote'
export {
  default as StoryPlanQuestion,
  type StoryPlanQuestionProps,
} from './compound/stories/storyPlan/StoryPlanQuestion'
export {
  default as StoryPlanFieldBoxes,
  type StoryPlanFieldBoxesProps,
} from './compound/stories/storyPlan/StoryPlanFieldBoxes'
export {
  default as PlanGateFieldDetail,
  type PlanGateFieldDetailProps,
} from './compound/process/PlanGateFieldDetail'
export {
  storyPlanFlashStyle,
  storyPlanReviewFeature,
  storyPlanRowStyle,
  storyPlanTitleStyle,
  storyPlanToneColor,
} from './compound/stories/storyPlan/storyPlanRow'
export { default as PlanApproved, type PlanApprovedProps } from './compound/process/PlanApproved'
export {
  default as PlanApprovedLine,
  type PlanApprovedLineProps,
} from './compound/process/PlanApprovedLine'
export {
  default as PlanGateDecisions,
  type PlanGateDecisionsProps,
} from './compound/process/PlanGateDecisions'
export {
  default as GroupPlanGatePanel,
  type GroupPlanGatePanelProps,
} from './compound/process/GroupPlanGatePanel'
export { default as GroupPlanGate, type GroupPlanGateProps } from './compound/process/GroupPlanGate'
export {
  default as GroupPlanActions,
  type GroupPlanActionsProps,
} from './compound/process/GroupPlanActions'
export {
  default as GroupPlanKeptOutLegs,
  type GroupPlanKeptOutLegsProps,
} from './compound/process/GroupPlanKeptOutLegs'
export {
  default as GroupPlanRemovedLegs,
  type GroupPlanRemovedLegsProps,
} from './compound/process/GroupPlanRemovedLegs'
export {
  default as TakeTogetherBar,
  type TakeTogetherActions,
  type TakeTogetherBarProps,
} from './compound/groupStories/TakeTogetherBar'
export {
  default as GroupTicketMoveSection,
  GroupTicketMovePanel,
  type GroupTicketMovePanelProps,
} from './compound/process/signoff/GroupTicketMoveSection'
