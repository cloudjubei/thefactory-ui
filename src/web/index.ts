// Public surface for @uikit/web.
// DOM + Tailwind. May import @uikit/tokens and @uikit/headless.
//
// Conventions:
//   - Components are exposed as named exports here regardless of whether the
//     underlying module uses `export default`. Internal/deep imports remain free
//     to use the default form.
//   - Types travel with their component. Props types use the `<ComponentName>Props`
//     form; supporting unions stay alongside (e.g. `TooltipPlacement`).

// Primitives
export { default as Alert, type AlertProps, type AlertVariant } from './primitives/Alert'
export { Button, type ButtonProps } from './primitives/Button'
export { BottomSheet, type BottomSheetProps } from './primitives/BottomSheet'
export { FullScreenOverlay, type FullScreenOverlayProps } from './primitives/FullScreenOverlay'
export { Chip, type ChipProps } from './primitives/Chip'
export { DotBadge, type DotBadgeProps } from './primitives/DotBadge'
export { default as Field, type FieldProps } from './primitives/Field'
export { Input, type InputProps, type InputSize } from './primitives/Input'
export {
  ConfirmDialog,
  Modal,
  type ModalPlacement,
  type ModalProps,
  type ModalSize,
} from './primitives/Modal'
export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  type SelectTriggerSize,
} from './primitives/Select'
export {
  NativeSelect,
  type NativeSelectProps,
  type NativeSelectSize,
} from './primitives/NativeSelect'
export {
  default as SegmentedControl,
  type SegmentedControlProps,
  type SegmentedOption,
  type SegmentedSize,
} from './primitives/SegmentedControl'
export { default as Skeleton, SkeletonText } from './primitives/Skeleton'
export { default as Spinner } from './primitives/Spinner'
export { default as SpinnerWithDot, type SpinnerWithDotProps } from './primitives/SpinnerWithDot'
export { default as Surface, type SurfaceProps } from './primitives/Surface'
export { Switch, type SwitchProps } from './primitives/Switch'
export { TurnLimitField, type TurnLimitFieldProps } from './compound/TurnLimitField'
export { Textarea } from './primitives/Textarea'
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

// Compound
export { BranchChip, type BranchChipProps, type BranchChipType } from './compound/BranchChip'
export { default as Code, type CodeProps } from './compound/Code'
export {
  default as CollapsibleSidebar,
  type CollapsibleSidebarItem,
  type CollapsibleSidebarProps,
} from './compound/CollapsibleSidebar'
export {
  default as DisconnectedBanner,
  type DisconnectedBannerProps,
} from './compound/DisconnectedBanner'
// `parseUnifiedDiff` / `generateHunkPatch` / `ParsedHunk` are owned by
// `thefactory-ui/headless` — import them from there, not the web barrel.
export {
  BinaryDiffView,
  DiffViewer,
  generateSelectedPatch,
  InlineTextDiff,
  SimpleSplitText,
  SimpleUnifiedDiff,
  StructuredUnifiedDiff,
  type BinaryDiffRecovery,
  type BinaryDiffViewProps,
  type DiffViewerProps,
  type IntraMode,
  type StructuredUnifiedDiffProps,
} from './compound/diff'
export {
  applyReference,
  FileDisplay,
  FileMentionsTextarea,
  FileMentionsTextareaConnected,
  FileInfoButton,
  FilePane,
  FilePaneHeader,
  FileMergeDialog,
  FilePreviewDialog,
  FilePreviewDialogConnected,
  FileSelector,
  HtmlEditor,
  FileTree,
  FileTypeIcon,
  ImageViewer,
  parseReference,
  PdfViewer,
  ProjectFileChip,
  ReferenceTextarea,
  RichText,
  ToolsFilePicker,
  type ToolsFilePickerProps,
  type FileDisplayProps,
  type FileInfoButtonProps,
  type FileInfoData,
  type FileMentionsTextareaProps,
  type FileMentionsTextareaConnectedProps,
  type FilePaneHeaderProps,
  type FilePaneProps,
  type FilePreviewDialogConnectedProps,
  type FilePreviewDialogProps,
  type FileSelectorProps,
  type FileTreeEntry,
  type FileTreeProps,
  type FileTypeIconProps,
  type HtmlEditorPaneView,
  type ProjectFileChipProps,
  type HtmlEditorProps,
  type ImageViewerProps,
  type PdfViewerProps,
  type ReferenceParse,
  type ReferenceSuggestion,
  type ReferenceTextareaProps,
  type RichTextProps,
  type UikitFileMeta,
} from './compound/files'
export {
  CheckChip,
  CommitCard,
  CommitChip,
  CommitChipBase,
  ContextFillChip,
  ContextFillPanel,
  CostChip,
  DurationChip,
  HandoffButton,
  PlanWindowChip,
  HelpChip,
  ProjectChip,
  RefChip,
  ReferenceChip,
  ReferencePreviewCard,
  RunActionButton,
  RunReferenceChip,
  NeedsYouReferenceChip,
  NeedsYouReferenceChipView,
  EvidenceReferenceChip,
  EvidenceReferenceChipView,
  EvidencePreviewCard,
  SetUpWithAgentButton,
  StatusChip,
  StatusIcon,
  TurnChip,
  type CheckChipProps,
  type ChipState,
  type CommitCardProps,
  type CommitChipBaseProps,
  type CommitChipProps,
  type ContextFillChipAppearance,
  type ContextFillChipProps,
  type ContextFillPanelProps,
  type CostChipProps,
  type DurationChipProps,
  type HandoffButtonProps,
  type PlanWindowChipProps,
  type HelpChipProps,
  type ProjectChipProps,
  type RefChipKind,
  type RefChipProps,
  type ReferenceChipProps,
  type ReferencePreviewCardProps,
  type RunActionButtonProps,
  type RunReferenceChipProps,
  type NeedsYouReferenceChipProps,
  type NeedsYouReferenceChipViewProps,
  type EvidenceReferenceChipProps,
  type EvidenceReferenceChipViewProps,
  type EvidencePreviewCardProps,
  type SetUpWithAgentButtonProps,
  type StatusChipProps,
} from './compound/chips'
export { TicketChip, type TicketChipProps } from './compound/chips'
export { LoopChip, type LoopChipProps } from './compound/chips'
export { ToolsFileChip, type ToolsFileChipProps } from './compound/chips'
export {
  TicketCard,
  TicketKeyLink,
  TicketLinkChip,
  TicketMark,
  TicketPreviewPanel,
  TicketStatusLozenge,
  type TicketCardProps,
  type TicketKeyLinkProps,
  type TicketLinkChipProps,
  type TicketMarkProps,
  type TicketPreviewPanelProps,
  type TicketStatusLozengeProps,
} from './compound/chips'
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
  CommandPalette,
  type CommandPaletteItem,
  type CommandPaletteProps,
} from './compound/CommandPalette'
export {
  default as ContextMenu,
  type ContextMenuItem,
  type ContextMenuProps,
} from './compound/ContextMenu'
export {
  default as OverflowMenu,
  type OverflowMenuItem,
  type OverflowMenuProps,
} from './compound/OverflowMenu'
export {
  AgentRunBullet,
  AgentModelQuickSelect,
  AgentRunRowCard,
  type AgentRunBulletData,
  type AgentRunBulletProps,
  type AgentModelQuickSelectProps,
  type AgentRunRowCardData,
  type AgentRunRowCardProps,
  type ModelQuickSelectOption,
} from './compound/agents'
export { default as ErrorBubble, type ErrorBubbleProps } from './compound/ErrorBubble'
export {
  default as GroupHome,
  type GroupHomeProps,
  type GroupHomeProjectCard,
} from './compound/GroupHome'
export {
  default as GroupHomeConnected,
  type GroupHomeConnectedProps,
} from './compound/GroupHomeConnected'
export {
  default as GroupConstellation,
  type GroupConstellationProps,
} from './compound/groupHome/GroupConstellation'
export { default as JsonView, type JsonViewProps } from './compound/JsonView'
export { default as Markdown, type MarkdownProps } from './compound/Markdown'
export {
  default as MarkdownEditor,
  MARKDOWN_PANE_OPTIONS,
  type MarkdownEditorPaneView,
  type MarkdownEditorProps,
} from './compound/MarkdownEditor'
export {
  default as NotificationBadge,
  getNotificationBadgeColorClass,
  type NotificationBadgeColor,
  type NotificationBadgeProps,
} from './compound/NotificationBadge'
export {
  ICON_RAIL_DEFAULT_WIDTH,
  IconRail,
  IconRailButton,
  type IconRailButtonProps,
  type IconRailProps,
} from './compound/IconRail'
export { PathDisplay, splitPath } from './compound/PathDisplay'
export {
  PROJECT_ICON_REGISTRY,
  PROJECT_ICONS,
  renderProjectIcon,
  type ProjectIconKey,
} from './compound/projectIcons'
export { ResizeHandle, type ResizeHandleProps } from './compound/ResizeHandle'
export { default as SafeText, type SafeTextProps } from './compound/SafeText'
export { CodeInfoChip, type CodeInfoChipProps } from './compound/CodeInfoChip'
export { CopyButton, type CopyButtonProps } from './compound/CopyButton'
export { TerminalOutput, type TerminalOutputProps } from './compound/TerminalOutput'
export { FeatureCard, type FeatureCardData, type FeatureCardProps } from './compound/FeatureCard'
export {
  StoryCard,
  type StoryCardData,
  type StoryCardProps,
  type StoryStatus,
} from './compound/StoryCard'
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
  default as StatusControl,
  StatusPicker,
  STATUS_LABELS,
  STATUS_ORDER,
  statusKey,
  type StatusControlProps,
  type StatusPickerProps,
  type StatusPickerValue,
  type StatusSemanticKey,
} from './compound/StatusControl'
export {
  OptionPicker,
  type OptionPickerProps,
  type OptionPickerOption,
} from './compound/OptionPicker'
export {
  default as DependencyChip,
  type DependencyChipKind,
  type DependencyChipProps,
  type DependencyChipVariant,
} from './compound/DependencyChip'
export {
  STORY_SORT_OPTIONS,
  FEATURE_SORT_OPTIONS,
  STATUS_OPTIONS,
  type StoryListSorting,
  type FeatureListSorting,
} from './compound/storiesOptions'
export {
  WarningChip,
  ExclamationChip,
  FeatureKindChip,
  ContextFileChip,
  ContextInfoButton,
  StoryAndFeatureCalloutBase,
  StoryAndFeatureCallout,
  StoryFormConnected,
  DependencyBulletBase,
  DependencyBullet,
  AcceptanceOutsideNotice,
  AcceptanceOutsideMark,
  AcceptanceCriteriaList,
  type AcceptanceOutsideNoticeProps,
  type AcceptanceOutsideMarkProps,
  type AcceptanceCriteriaListProps,
  type WarningChipProps,
  type ExclamationChipProps,
  type FeatureKindChipProps,
  type ContextFileChipProps,
  type ContextInfoButtonProps,
  type StoryAndFeatureCalloutBaseProps,
  type StoryAndFeatureCalloutProps,
  type StoryFormConnectedProps,
  type DependencyBulletBaseProps,
  type DependencyBulletProps,
  type DependencyCardShape,
  type ResolvedDependency,
} from './compound/stories'
export { default as BlockersField, type BlockersFieldProps } from './compound/stories/BlockersField'
export {
  default as FeatureMovedNow,
  type FeatureMovedNowProps,
} from './compound/stories/FeatureMovedNow'
export {
  default as ProofPlanEditor,
  type ProofPlanEditorProps,
} from './compound/stories/ProofPlanEditor'
export { default as ScreenErrorBoundary } from './compound/shell/ScreenErrorBoundary'
export {
  default as ShellTabs,
  type ShellTabsProps,
  type TabDef as ShellTabsTabDef,
  type TabKey as ShellTabsTabKey,
} from './compound/shell/ShellTabs'
export { default as LoadingScreen, type LoadingScreenProps } from './compound/shell/LoadingScreen'
export { default as BackendStartupGate } from './compound/shell/BackendStartupGate'
export { default as RouterLeaveGuard } from './compound/shell/RouterLeaveGuard'
export { default as NavIndicator, type NavIndicatorProps } from './compound/shell/NavIndicator'
export {
  default as ProjectViewSwitch,
  type ProjectViewSwitchProps,
} from './compound/shell/ProjectViewSwitch'
export { default as InkBadge, type InkBadgeProps } from './compound/shell/InkBadge'
export { default as UnifiedDiffView } from './compound/files/UnifiedDiffView'

// Project timeline (Gantt) — shared types, date / item utils, grid row,
// and the connected hover card.
export type {
  HoverInfo,
  RowDefinition,
  RowItem,
  TimelineLabel,
  TimestampContent,
  Unit,
  Zoom,
} from './compound/projectTimeline/ProjectTimelineTypes'
export {
  addDays,
  addMonths,
  addWeeks,
  clamp,
  diffInDays,
  diffInMonths,
  diffInWeeks,
  getUnitIndex,
  isoWeekNumber,
  startOfDay,
  startOfMonth,
  startOfWeek,
  tsToInput,
} from './compound/projectTimeline/timelineDateUtils'
export {
  ENTITY_TYPE,
  buildAllProjectsRows,
  buildLabelRows,
  getStoryCompletedAt,
  mapFeatureToTimelineLabel,
  mapStoryToTimelineLabel,
  normalizeLabels,
  storyColorStyles,
  type AllProjectsBuildInput,
} from './compound/projectTimeline/timelineItemUtils'
export { TimelineGridRow } from './compound/projectTimeline/TimelineGridRow'
export { TimelineHoverCard } from './compound/projectTimeline/TimelineHoverCard'

// Settings panels (connected to the lifted contexts).
export {
  default as VisualSettings,
  type VisualSettingsProps,
} from './compound/settings/VisualSettings'
export {
  default as BadgeSettings,
  type BadgeSettingsProps,
} from './compound/settings/BadgeSettings'
export { default as NotificationSettings } from './compound/settings/NotificationSettings'
export {
  default as BackendConnectionPanel,
  type BackendConnectionPanelProps,
} from './compound/settings/BackendConnectionPanel'
export { default as CrossProjectSettings } from './compound/settings/CrossProjectSettings'
export {
  default as ProjectOverviewModelField,
  type ProjectOverviewModelFieldProps,
} from './compound/settings/ProjectOverviewModelField'
export {
  default as SavedRulesSettings,
  type SavedRulesSettingsProps,
} from './compound/rules/SavedRulesSettings'
export { default as ChatMessagingSetting } from './compound/settings/ChatMessagingSetting'
export {
  default as ChatRulesPanel,
  type ChatRulesPanelProps,
} from './compound/rules/ChatRulesPanel'
export { default as ActionRuleRow, type ActionRuleRowProps } from './compound/rules/ActionRuleRow'

// Shell-level connected components: command menu + shortcuts help overlay.
export { default as CommandMenu, type CommandMenuProps } from './compound/shell/CommandMenu'
export { default as ShortcutsHelp } from './compound/shell/ShortcutsHelp'

// Stories Kanban board.
export { default as BoardView, type BoardViewProps } from './compound/stories/BoardView'
export { default as RunAgentButton, type RunAgentButtonProps } from './compound/RunAgentButton'
export {
  default as StoryForm,
  type StoryFormProps,
  type StoryFormValues,
} from './compound/StoryForm'
export { renderLanguageIcon, type CodeInfoLanguage } from './compound/codeInfoIcons'
export { SecretInput, type SecretInputProps } from './compound/SecretInput'
export {
  TimeAxisHeader,
  TimeAxisRow,
  type TimeAxisHeaderGroup,
  type TimeAxisHeaderProps,
  type TimeAxisRowProps,
  type TimeAxisUnit,
} from './compound/TimeAxis'
export { default as TypewriterText, type TypewriterTextProps } from './compound/TypewriterText'
export {
  ShortcutsHelpView,
  type ShortcutEntry,
  type ShortcutsHelpViewProps,
} from './compound/ShortcutsHelpView'
export { UsageModal, type UsageModalProps } from './compound/UsageModal'
export {
  ModelChip,
  type ModelChipConfig,
  type ModelChipMode,
  type ModelChipProps,
} from './compound/ModelChip'
export {
  default as ModelChipConnected,
  type ModelChipConnectedProps,
} from './compound/ModelChipConnected'
export {
  default as LLMProviderIcon,
  LLM_PROVIDER_STYLES,
  type LLMProviderIconProps,
  type LLMProviderId,
} from './compound/LLMProviderIcon'
export {
  ChatSidebarPanel,
  type ChatSidebarPanelChildrenArgs,
  type ChatSidebarPanelProps,
} from './compound/ChatSidebarPanel'

export { default as ChatNotifySettings } from './compound/settings/ChatNotifySettings'
// A chat's "Notify me", the agents' own exchange drawn quietly, and the card a stop shows.
export {
  AgentExchangeBlock,
  ChatNotifyLevelPicker,
  ManagerBriefCardView,
  ManagerCardView,
  ManagerEscalationCardView,
  ManagerOutcomeCardView,
  ManagerStopLine,
  ChatStopCard,
  type AgentExchangeBlockProps,
  type ChatStopCardProps,
  type ChatNotifyLevelPickerProps,
  type ManagerCardLinks,
} from './compound/chat'

// Chat view (lifted from web + desktop's ChatView)
export {
  AgentQuestionCard,
  StuckCard,
  ChatBody,
  CliRunArtifactPanel,
  ChatChangesBar,
  type ChatChangesBarProps,
  ChatChangesBarConnected,
  type ChatChangesBarConnectedProps,
  ChatChangesMarker,
  type ChatChangesMarkerProps,
  ChatChangesMarkerConnected,
  type ChatChangesMarkerConnectedProps,
  ChatReviewPanel,
  type ChatReviewPanelProps,
  ChatReviewPanelConnected,
  type ChatReviewPanelConnectedProps,
  EvidenceImageOverlay,
  EvidenceTargetOverlay,
  type EvidenceTargetOverlayProps,
  ChatContextSettings,
  LaunchCapsFields,
  ChatDebugModal,
  ChatDynamicContextModal,
  ChatHeader,
  ChatKindTile,
  ChatSettingsMenu,
  ChatInput,
  ScreenshotAnnotationPanel,
  type ScreenshotAnnotationPanelProps,
  AppNoteRows,
  type AppNoteRowsProps,
  AppPointingBar,
  type AppPointingBarProps,
  ComposerAddMenu,
  type ComposerAddMenuProps,
  SentAppNotes,
  type SentAppNotesProps,
  ComposerRecordingRows,
  type ComposerRecordingRowsProps,
  ComposerEvidenceProject,
  type ComposerEvidenceProjectProps,
  SentRecordings,
  type SentRecordingsProps,
  AppPageNotes,
  type AppPageNotesProps,
  PageBesideChat,
  type PageBesideChatProps,
  AppPageCaptureLayer,
  type AppPageCaptureLayerProps,
  AppNotePicture,
  type AppNotePictureProps,
  AppNoteNumber,
  type AppNoteNumberProps,
  ChatDropController,
  useChatDropTarget,
  PendingMessagesStack,
  type PendingMessagesStackProps,
  ChatSettingsDropdown,
  ChatTopicCreateModal,
  ChatTopicCreateModalConnected,
  CredentialCaptureCard,
  HistorySummarizationSettings,
  SystemPromptViewerConnected,
  UsageModalConnected,
  interpolatePrompt,
  MessageList,
  MessageRow,
  MessageSanitizationSettings,
  renderToolPreview,
  WriteToolsPreview,
  WriteMultiToolsPreview,
  StatusIcon as ChatToolStatusIcon,
  StatusPill as ChatToolStatusPill,
  SystemPromptBubble,
  SystemPromptViewerModal,
  ThinkingRow,
  ToolCallCard,
  ToolCallHoverCard,
  SendChatMessagePreview,
  SendChatMessageCard,
  type SendChatMessagePreviewProps,
  type SendChatMessageCardProps,
  type AgentQuestionCardProps,
  type StuckCardLayout,
  type StuckCardProps,
  type ChatBodyProps,
  type ChatContextLike,
  type ChatHeaderProps,
  type ChatKindTileProps,
  type ChatSettingsMenuProps,
  type ChatInputProps,
  type ChatLiveStateLike,
  type ChatMessageLike,
  type ChatSettingsDropdownProps,
  type ChatTopicCreateModalProps,
  type ChatTopicCreateModalConnectedProps,
  type ChatContextSettingsProps,
  type LaunchCapsFieldsProps,
  type ChatDebugModalProps,
  type ChatDynamicContextModalProps,
  type CredentialCaptureCardProps,
  type SystemPromptViewerConnectedProps,
  type UsageModalConnectedProps,
  type CompletionSettingsLike,
  type MessageListProps,
  type MessageRowProps,
  type MessageUsageLike,
  type SystemPromptBubbleProps,
  type SystemPromptViewerModalProps,
  type ThinkingRowProps,
  type ToolCallCardProps,
  type ToolCallHoverCardProps,
  type ToolCallLike,
  type ToolResultLike,
  type ToolResultTypeLike,
  type ToolToggle,
  type PromptVariables,
  type HistorySummarization,
  type HistorySummarizationSettingsProps,
  type MessageSanitization,
  type MessageSanitizationSettingsProps,
  type RenderToolPreviewArgs,
  type StoryShape,
  type FeatureShape,
  type ToolPreview,
  type ToolPreviewHooks,
  type WriteToolsPreviewProps,
  type WriteMultiToolsPreviewProps,
} from './compound/chat'
export {
  default as BackgroundJobLine,
  type BackgroundJobLineProps,
} from './compound/chat/ToolCall/BackgroundJobLine'

// Tests view (lifted from web + desktop's TestsView)
export {
  CoverageTable,
  TEST_CONFIG_PATTERN,
  TestCustomConfigInput,
  TestResultsList,
  TestsAggregateBar,
  TestsProgressBar,
  formatUncoveredLines,
  isTestConfigPath,
  msToShort,
  pctBarClass,
  pctColorClass,
  type CoverageFileStatsLike,
  type CoverageResultLike,
  type CoverageTableProps,
  type TestConfigCandidate,
  type TestConfigEnvVarLike,
  type TestCustomConfigInputProps,
  type TestFailureLike,
  type TestNameLike,
  type TestResultLike,
  type TestResultsListProps,
  type TestStatusLike,
  type TestSummaryLike,
  type TestsAggregateBarProps,
  type TestsProgressBarProps,
  type TestsResultLike,
} from './compound/tests'

// Git view (lifted from web + desktop's GitView)
export {
  CheckoutDialog,
  CommitDialog,
  CommitDiffViewer,
  CreateBranchDialog,
  GitCommitGraph,
  GitCommitGraphHeader,
  GitCommitGraphRow,
  GitErrorAlert,
  GitFileChangesPills,
  GitFileDiffItem,
  GitFileRow,
  GitFileStatusIcon,
  GitSidebar,
  GitSidebarBranchFolder,
  GitSidebarBranchList,
  GitSidebarBranchRow,
  GitSidebarSectionHeader,
  GitSidebarStashRow,
  MergeBranchSheet,
  MergeConflictResolver,
  MergeDialog,
  MergeInProgressBanner,
  MergeOutcomeNotice,
  MergeChecksResult,
  StashDialog,
  computeCommitGraph,
  type CommitDialogProps,
  type CommitDiffFetcher,
  type CommitDiffViewerProps,
  type GitCommitGraphHeaderProps,
  type GitCommitGraphProps,
  type GitCommitGraphRowProps,
  type GitErrorAlertProps,
  type GitFileChangesPillsProps,
  type GitFileDiffItemProps,
  type GitFileRowProps,
  type GitFileStatusIconProps,
  type GitLocalFileEntry,
  type GitLogCommitLike,
  type GitLogRefLike,
  type GitMergeReportFileLike,
  type GitSidebarBranchFolderProps,
  type GitSidebarBranchListProps,
  type GitSidebarBranchRowProps,
  type GitSidebarProps,
  type GitSidebarSectionHeaderProps,
  type GitSidebarStashRowProps,
  type GitStashListItemLike,
  type GitUnifiedBranchLike,
  type GraphNode,
  type MergeBranchSheetProps,
  type MergeConflictResolverProps,
  type MergeDialogProps,
  type MergeInProgressBannerProps,
  type MergeOutcomeNoticeProps,
  type MergeChecksResultProps,
  type StashDialogProps,
} from './compound/git'

// Keyboard-shortcut provider — apps pass their `ShortcutsModifier` setting
// in; the provider owns the `window` keydown listener and dispatch.
export {
  ShortcutsProvider,
  useShortcuts,
  type Shortcut,
  type ShortcutHandler,
  type ShortcutsApi,
  type ShortcutsProviderProps,
} from './compound/shortcuts/ShortcutsContext'
export { ShortcutsProviderConnected } from './compound/shortcuts/ShortcutsProviderConnected'
export {
  ReportIssueShortcut,
  type ReportIssueShortcutProps,
} from './compound/shortcuts/ReportIssueShortcut'

// The browser side of the recorder: the screen through `getDisplayMedia`, the
// clip through MediaRecorder, and every stream's source (rrweb, console,
// network, errors, diagnostics) on this window.
export {
  DisplayMediaHost,
  browserClipPlatform,
  browserRecorderSources,
  overseerRecordingSource,
  type BrowserRecorderSourcesOptions,
} from './utils/browserRecorder'

// Report an issue on Overseer itself (web and desktop): the frame around the
// shell that docks the pointing bar, records under the pill and opens the
// review; its parts for showcases; and the hosts for screen access and Capture.
export {
  default as ReportIssueFrame,
  useReportIssueApi,
  type ReportIssueApi,
  type ReportIssueFrameProps,
} from './compound/reportIssue/ReportIssueFrame'
export {
  default as ReportIssueBar,
  type ReportIssueBarProps,
} from './compound/reportIssue/ReportIssueBar'
export {
  default as RecordingPill,
  type RecordingPillProps,
} from './compound/reportIssue/RecordingPill'
export {
  default as ReportIssueReviewSheet,
  type ReportIssueReviewSheetProps,
} from './compound/reportIssue/ReportIssueReviewSheet'
export {
  default as OverseerPointingLayer,
  type OverseerPointingLayerProps,
} from './compound/reportIssue/OverseerPointingLayer'
export {
  overseerCaptureAdapter,
  windowCaptureOf,
  windowScreenAccess,
  type WindowCaptureService,
  type WindowSnapshot,
} from './utils/reportIssueHosts'
export { overseerPickMarkup } from './utils/overseerPick'

// Browser-storage bindings + connected settings providers — the per-device
// `localStorage` adapter every browser client shares, plus the
// `AppSettings` / `LLMConfigs` providers pre-wired with it (and, for
// AppSettings, the platform-aware defaults). Read state via `useAppSettings`
// / `useLLMConfigs` from `thefactory-ui/headless`.
export { localStorageAdapter } from './compound/storage/localStorageAdapter'
export { subscribePageHidden } from './compound/storage/subscribePageHidden'
export { AppSettingsProviderConnected } from './compound/settings/AppSettingsProviderConnected'
export { LLMConfigsProviderConnected } from './compound/settings/LLMConfigsProviderConnected'

// Per-chat "last seen" timestamps for unread badges, localStorage-backed
// with cross-tab + same-document sync. Pure helpers (`isChatUnread`,
// `markSeen`, `ChatsSeenMap`) come from `thefactory-ui/headless`.
export {
  CHATS_SEEN_EVENT,
  readChatsSeen,
  useChatsSeen,
  writeChatsSeen,
} from './compound/notifications/chatsSeen'
export {
  useChatContextLastRead,
  type UseChatContextLastReadApi,
} from './compound/notifications/chatLastRead'
export { useAppTabLastOpened } from './compound/notifications/appLastOpened'

// Utils
export { cn } from './utils/cn'
export { playBeep } from './utils/beep'
export { saveAppFile } from './utils/saveAppFile'
export { cropPicture, remoteBrowserCaptureAdapter } from './utils/pagePicture'
export {
  arrayBufferToBase64,
  detectUploadEncoding,
  type UploadEncoding,
} from './utils/uploadEncoding'
// Projects-related connected components (group editor, code-info modal, editor form).
export { default as ProjectGroupsEditor } from './compound/projects/ProjectGroupsEditor'
export {
  default as ProjectGithubRepoField,
  type ProjectGithubRepoFieldProps,
} from './compound/projects/ProjectGithubRepoField'
export {
  default as ProjectCodeInfoModal,
  type CodeInfoValue,
} from './compound/projects/ProjectCodeInfoModal'
export {
  ProjectEditorForm,
  blankProjectForm,
  projectToFormState,
  type ProjectEditorFormProps,
  type ProjectFormState,
} from './compound/projects/ProjectEditorForm'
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
  default as AgentTypeSettingsPanel,
  type AgentTypeSettingsPanelProps,
} from './compound/settings/AgentTypeSettingsPanel'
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
  type McpServerSettingsProps,
} from './compound/settings/McpServerSettings'
export {
  default as McpServerSettingsPanel,
  type McpServerSettingsPanelProps,
} from './compound/settings/McpServerSettingsPanel'
export {
  default as AgentTypeSlotChooser,
  type AgentTypeSlotChooserProps,
} from './compound/chat/AgentTypeSlotChooser'

// Settings panels — all wired to the lifted headless contexts.
export {
  default as DataLocationPanel,
  type DataLocation,
} from './compound/settings/DataLocationPanel'
export { default as DataLocationSettingsPanel } from './compound/settings/DataLocationSettingsPanel'
export { default as DatabaseSettings } from './compound/settings/DatabaseSettings'
export { default as DockerDiskPanel } from './compound/settings/DockerDiskPanel'
export {
  default as MachineCheckLimitsPanel,
  type MachineCheckLimitsPanelProps,
} from './compound/settings/MachineCheckLimitsPanel'
export { default as MachineCheckLimitsSettingsPanel } from './compound/settings/MachineCheckLimitsSettingsPanel'
export { default as GitCredentialsForm } from './compound/settings/GitCredentialsForm'
export type { GitCredentialsFormProps } from './compound/settings/GitCredentialsForm'
export {
  default as GitCredentialTokenField,
  type GitCredentialTokenFieldProps,
} from './compound/settings/GitCredentialTokenField'
export { default as GitCredentialsSettings } from './compound/settings/GitCredentialsSettings'
export { default as ProjectNotesSettings } from './compound/settings/ProjectNotesSettings'
export type { ProjectNotesSettingsProps } from './compound/settings/ProjectNotesSettings'
export {
  default as ProjectKnowledgeView,
  type ProjectKnowledgeViewProps,
} from './compound/knowledge/ProjectKnowledgeView'
export {
  default as ProjectKnowledgeViewConnected,
  type ProjectKnowledgeViewConnectedProps,
} from './compound/knowledge/ProjectKnowledgeViewConnected'
// Search — a project's files, stories, features and notes in one search.
export {
  default as ProjectSearchView,
  type ProjectSearchViewProps,
} from './compound/search/ProjectSearchView'
// Design — a project's screens and components, states, versions, proposals and
// tidy-up plans; storage usage.
export { default as DesignView, type DesignViewProps } from './compound/design/DesignView'
export {
  default as DesignFileViewer,
  type DesignFileViewerProps,
} from './compound/design/DesignFileViewer'
export {
  default as DesignFileThumb,
  type DesignFileThumbProps,
} from './compound/design/DesignFileThumb'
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
export { default as StorageUsageSettings } from './compound/settings/StorageUsageSettings'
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
export { default as GroupNotesSettings } from './compound/settings/GroupNotesSettings'
export type { GroupNotesSettingsProps } from './compound/settings/GroupNotesSettings'
export { default as NotesSettings } from './compound/settings/NotesSettings'
export type { NotesSettingsProps } from './compound/settings/NotesSettings'
export { default as ProjectNotesForm } from './compound/settings/ProjectNotesForm'
export type {
  ProjectNotesFormProps,
  ProjectNotesFormMode,
} from './compound/settings/ProjectNotesForm'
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
export { default as ProviderConnectionsForm } from './compound/settings/ProviderConnectionsForm'
export type { ProviderConnectionsFormProps } from './compound/settings/ProviderConnectionsForm'
export {
  default as ProviderSignInRow,
  type ProviderSignInRowProps,
} from './compound/settings/ProviderSignInRow'
export { default as ImportTicketsModal } from './compound/settings/ImportTicketsModal'
export type { ImportTicketsModalProps } from './compound/settings/ImportTicketsModal'
export { default as IngestionPanel } from './compound/settings/IngestionPanel'
export { default as OverseerPanel } from './compound/settings/OverseerPanel'
export { default as ProjectName, type ProjectNameProps } from './compound/chips/ProjectName'
export { useKeepInView } from './hooks/useKeepInView'
export {
  default as RemoteUrlForm,
  type RemoteUrlFormProps,
} from './compound/settings/RemoteUrlForm'
export {
  default as ToolsRemoteSettings,
  ToolsRemoteSection,
  type ToolsRemoteSectionProps,
  type ToolsRemoteSettingsProps,
} from './compound/settings/ToolsRemoteSection'
export {
  default as ToolsStoryList,
  type ToolsStoryListItem,
  type ToolsStoryListProps,
} from './compound/ownerTools/ToolsStoryList'
export {
  default as ProcessScriptPick,
  type ProcessScriptPickProps,
} from './compound/process/ProcessScriptPick'
export {
  default as VideoSettings,
  VideoSettingsPanel,
  type VideoSettingsPanelProps,
  type VideoSettingsProps,
} from './compound/settings/VideoSettings'
export { default as WebSearchSettings } from './compound/settings/WebSearchSettings'
export {
  default as LLMConfigForm,
  type LLMConfigFormHandle,
  type LLMConfigFormProps,
} from './compound/settings/LLMConfigForm'
export { default as CliConfigForm } from './compound/settings/CliConfigForm'
export {
  default as CliAddCredentialForm,
  type CliAddCredentialFormProps,
} from './compound/settings/CliAddCredentialForm'

// Shell-level overlay
export { default as DiagnosticsOverlay } from './compound/shell/DiagnosticsOverlay'

// Top-level screens shared by web + desktop (mobile renders its own
// native equivalents).
export { default as WelcomeView } from './screens/WelcomeView'
export { default as ProjectTimelineView } from './screens/ProjectTimelineView'
export { default as ProcessesView } from './screens/ProcessesView'
export { default as LoopView, type LoopViewProps } from './screens/LoopView'
export { default as GoalLoopPage, type GoalLoopPageProps } from './compound/goalLoop/GoalLoopPage'
export {
  default as ProcessRunsView,
  ProcessRunList,
  RunSection,
  type ProcessRunsViewProps,
} from './screens/ProcessRunsView'
export {
  default as OwnerToolsTabConnected,
  OwnerToolsPanel,
  OwnerToolsTab,
  type OwnerToolsPanelProps,
  type OwnerToolsTabConnectedProps,
  type OwnerToolsTabProps,
} from './screens/OwnerToolsView'
export {
  default as EvidenceView,
  EvidenceViewBody,
  type EvidenceViewBodyProps,
  type EvidenceViewProps,
} from './screens/EvidenceView'
export {
  default as ProcessPipeline,
  type ProcessPipelineProps,
} from './compound/process/ProcessPipeline'
export {
  default as AgentPausePanel,
  AgentPauseMarker,
  type AgentPausePanelProps,
} from './compound/process/AgentPauseStep'
export {
  default as SignoffReportPanel,
  type SignoffReportPanelProps,
} from './compound/process/signoff/SignoffReportPanel'
export { default as StepsStrip, type StepsStripProps } from './compound/process/StepsStrip'
export { default as HeaderBar, type HeaderBarProps } from './compound/HeaderBar'
export { default as ToneBadge, type ToneBadgeProps } from './compound/chips/ToneBadge'
export {
  default as ProcessRunChip,
  type ProcessRunChipProps,
} from './compound/process/ProcessRunChip'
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
  GroupStoryRunStatus,
  GroupStoryStoryChip,
  GroupStoryToneBadge,
} from './compound/groupStories/GroupStoryBits'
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
  openTicketRun,
  type GroupTicketsScreenProps,
} from './compound/groupStories/GroupTicketsScreen'
export {
  GroupTicketsSidebar,
  GroupTicketsSidebarList,
  GroupTicketsSplit,
  TicketsSplitLayout,
  type GroupTicketsSidebarListProps,
  type GroupTicketsSidebarProps,
  type GroupTicketsSplitProps,
  type TicketsSplitLayoutProps,
} from './compound/groupStories/GroupTicketsSidebar'
export {
  default as ListDetailSplit,
  type ListDetailSplitProps,
} from './compound/shell/ListDetailSplit'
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

// Overseer Git surface — read-only view + settings-panel entry point.
// Both shipped from `thefactory-ui/web` so web and desktop render the
// same screen; the host only owns the route + back-nav wiring (`onBack`).
export { default as OverseerGitView, type OverseerGitViewProps } from './screens/OverseerGitView'
export {
  default as OverseerGitPanel,
  type OverseerGitPanelProps,
} from './compound/settings/OverseerGitPanel'

// React hooks for `window.localStorage`-backed state. Used by resizable
// pane splits and collapsible-sidebar toggles across web + desktop.
export { useLocalStorageNumber, useLocalStorageBool } from './hooks/useLocalStorage'
export { useProjectSettingsConnected } from './hooks/useProjectSettingsConnected'
export {
  useWebNotifications,
  type NotificationPermissionState,
  type WebNotificationsApi,
} from './hooks/useWebNotifications'

// `useIsNarrowViewport` — Tailwind `md`-breakpoint media query as a hook.
// Drives the narrow / master-detail layout switches in `CommitDiffViewer`
// and any other layout that flips at the same width.
export { useIsNarrowViewport } from './hooks/useIsNarrowViewport'
// `useDragReorder` — drag a list's rows to reorder them, beside the row dropped on.
export { useDragReorder } from './hooks/useDragReorder'
export type { DragReorder, DragReorderOptions, DragReorderRowProps } from './hooks/useDragReorder'
export { useProjectReferenceRenderer, useReferenceRenderer } from './hooks/useReferenceRenderer'
export { default as ReferenceRenderingProvider } from './compound/ReferenceRenderingProvider'

// App-view surface (iframe) + template picker for the from-template
// wizard. Headless data + scheduling live in `useProjectAppView` and
// `TemplatesContext` respectively.
export {
  default as ProjectAppView,
  type ProjectAppViewProps,
  type ProjectAppViewHandle,
} from './compound/ProjectAppView'
export { default as AppRunStrip, type AppRunStripProps } from './compound/AppRunStrip'
export {
  default as AppWorkStartDialog,
  type AppWorkStartDialogProps,
} from './compound/AppWorkStartDialog'
export {
  default as OneShotStartCard,
  type OneShotStartCardProps,
} from './compound/chat/OneShotStartCard'
export { default as WorkFilesList, type WorkFilesListProps } from './compound/WorkFilesList'
export {
  default as AppFeatureRequestDialog,
  type AppFeatureRequestDialogProps,
} from './compound/AppFeatureRequestDialog'
export {
  default as LiveDataTaskSourceFields,
  type LiveDataTaskSourceFieldsProps,
} from './compound/LiveDataTaskSourceFields'
export { default as TemplatePicker, type TemplatePickerProps } from './compound/TemplatePicker'
export {
  default as CreateFromTemplateForm,
  type CreateFromTemplateFormProps,
} from './compound/CreateFromTemplateForm'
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
  default as ProcessLaunchDock,
  type ProcessLaunchDockProps,
} from './compound/chat/ProcessLaunchDock'
export {
  default as ProcessLaunchButton,
  type ProcessLaunchButtonProps,
  type ProcessLaunchOffer,
} from './compound/process/ProcessLaunchButton'
export {
  default as ProcessRunLaunchPanel,
  type ProcessRunLaunchPanelProps,
} from './compound/chat/ProcessRunLaunchPanel'
export {
  default as ProcessLaunchFields,
  type ProcessLaunchFieldsProps,
  type ProcessLaunchNote,
} from './compound/chat/ProcessLaunchFields'
export {
  default as ProcessVariantLanes,
  type ProcessVariantLanesProps,
} from './compound/process/ProcessVariantLanes'
export {
  default as ProcessVariantReport,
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
  default as NoteForAgentPopover,
  type NoteForAgentPopoverProps,
} from './compound/chat/NoteForAgentPopover'
export { NoteForAgentPopoverHost } from './compound/chat/noteForAgentPopoverHost'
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
  storyPlanReviewFeature,
  storyPlanRowProps,
  storyPlanTargetProps,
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
export { loadPdfjsDocument, renderPdfjsPage, type PdfjsDocument } from './utils/pdfjsDocument'
export {
  default as AttachmentViewer,
  type AttachmentViewerProps,
} from './compound/chat/attachments/AttachmentViewer'
export {
  default as AttachmentPointingBar,
  type AttachmentPointingBarProps,
} from './compound/chat/attachments/AttachmentPointingBar'
export {
  default as AttachmentNotesPanel,
  type AttachmentNotesPanelProps,
} from './compound/chat/attachments/AttachmentNotesPanel'
export {
  default as AttachmentTileView,
  type AttachmentTileProps,
} from './compound/chat/attachments/AttachmentTile'
export {
  default as ChatAttachmentTile,
  ChatVideoTile,
  type ChatAttachmentTileProps,
} from './compound/chat/attachments/ChatAttachmentTile'
export { default as PdfPageViewer, type PdfPageViewerProps } from './compound/files/PdfPageViewer'
export type {
  PdfPagesDocument,
  PdfPagesLoader,
  PdfPageViewerStart,
} from './compound/files/pdfPageViewerTypes'
export { PdfPagesProvider, usePdfPagesLoader } from './compound/files/PdfPagesContext'
export type { ChatFileViewing } from './compound/chat/attachments/chatFileViewingTypes'
export {
  ChatFileViewingProvider,
  useChatFileViewing,
} from './compound/chat/attachments/ChatFileViewingContext'
export { pdfjsPagesLoader } from './compound/files/pdfjsPagesLoader'
export { default as AttachedHtmlSettings } from './compound/settings/AttachedHtmlSettings'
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
