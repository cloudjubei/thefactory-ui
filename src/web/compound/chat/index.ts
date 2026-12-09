export { default as AgentQuestionCard, type AgentQuestionCardProps } from './AgentQuestionCard'
export { default as StuckCard, type StuckCardLayout, type StuckCardProps } from './StuckCard'
export { default as ChatBody, type ChatBodyProps } from './ChatBody'
export {
  default as CliRunArtifactPanel,
  type CliRunArtifactPanelProps,
} from './CliRunArtifactPanel'
export { ChatChangesBar, type ChatChangesBarProps } from './ChatChangesBar'
export {
  ChatChangesBarConnected,
  type ChatChangesBarConnectedProps,
} from './ChatChangesBarConnected'
export { ChatChangesMarker, type ChatChangesMarkerProps } from './ChatChangesMarker'
export {
  ChatChangesMarkerConnected,
  type ChatChangesMarkerConnectedProps,
} from './ChatChangesMarkerConnected'
export { ChatReviewPanel, type ChatReviewPanelProps } from './ChatReviewPanel'
export {
  ChatReviewPanelConnected,
  type ChatReviewPanelConnectedProps,
} from './ChatReviewPanelConnected'
export {
  default as EvidenceImageOverlay,
  type EvidenceImageOverlayProps,
} from './EvidenceImageOverlay'
export {
  default as EvidenceTargetOverlay,
  type EvidenceTargetOverlayProps,
} from './EvidenceTargetOverlay'
export {
  default as CredentialCaptureCard,
  type CredentialCaptureCardProps,
} from './CredentialCaptureCard'
export { default as ChatHeader, type ChatHeaderProps } from './ChatHeader'
export { default as ChatKindTile, type ChatKindTileProps } from './ChatKindTile'
export { default as ChatSettingsMenu, type ChatSettingsMenuProps } from './ChatSettingsMenu'
export { default as ChatInput, type ChatInputProps } from './ChatInput'
export {
  default as ScreenshotAnnotationPanel,
  type ScreenshotAnnotationPanelProps,
} from './ScreenshotAnnotationPanel'
export { default as AppNoteRows, type AppNoteRowsProps } from './AppNoteRows'
export { default as AppPointingBar, type AppPointingBarProps } from './AppPointingBar'
export { default as ComposerAddMenu, type ComposerAddMenuProps } from './ComposerAddMenu'
export { default as SentAppNotes, type SentAppNotesProps } from './SentAppNotes'
export {
  default as ComposerRecordingRows,
  type ComposerRecordingRowsProps,
} from './ComposerRecordingRows'
export {
  default as ComposerEvidenceProject,
  type ComposerEvidenceProjectProps,
} from './ComposerEvidenceProject'
export { default as SentRecordings, type SentRecordingsProps } from './SentRecordings'
export { default as AppPageNotes, type AppPageNotesProps } from './AppPageNotes'
export { default as PageBesideChat, type PageBesideChatProps } from './PageBesideChat'
export {
  default as AppPageCaptureLayer,
  type AppPageCaptureLayerProps,
} from './AppPageCaptureLayer'
export { default as AppNotePicture, type AppNotePictureProps } from './AppNotePicture'
export { default as AppNoteNumber, type AppNoteNumberProps } from './AppNoteNumber'
export { ChatDropController, useChatDropTarget } from './ChatDropController'
export {
  default as PendingMessagesStack,
  type PendingMessagesStackProps,
} from './PendingMessagesStack'
export {
  default as ChatSettingsDropdown,
  type ChatSettingsDropdownProps,
  type CompletionSettingsLike,
  type ToolToggle,
} from './ChatSettingsDropdown'
export {
  default as HistorySummarizationSettings,
  type HistorySummarization,
  type HistorySummarizationSettingsProps,
} from './HistorySummarizationSettings'
export {
  default as MessageSanitizationSettings,
  type MessageSanitization,
  type MessageSanitizationSettingsProps,
} from './MessageSanitizationSettings'
export {
  default as ChatTopicCreateModal,
  type ChatTopicCreateModalProps,
} from './ChatTopicCreateModal'
export {
  default as ChatTopicCreateModalConnected,
  type ChatTopicCreateModalProps as ChatTopicCreateModalConnectedProps,
} from './ChatTopicCreateModalConnected'
export {
  default as ChatDynamicContextModal,
  type ChatDynamicContextModalProps,
} from './ChatDynamicContextModal'
export { default as LaunchCapsFields, type LaunchCapsFieldsProps } from './LaunchCapsFields'
export { default as ChatDebugModal, type ChatDebugModalProps } from './ChatDebugModal'
export {
  default as ChatContextSettings,
  type ChatContextSettingsProps,
} from './ChatContextSettings'
export {
  default as SystemPromptViewerConnected,
  type SystemPromptViewerConnectedProps,
} from './SystemPromptViewerConnected'
export {
  default as UsageModalConnected,
  type UsageModalProps as UsageModalConnectedProps,
} from './UsageModalConnected'
export { default as MessageList, type MessageListProps } from './MessageList'
export {
  default as ChatNotifyLevelPicker,
  type ChatNotifyLevelPickerProps,
} from './ChatNotifyLevelPicker'
export { default as AgentExchangeBlock, type AgentExchangeBlockProps } from './AgentExchangeBlock'
export {
  ManagerBriefCardView,
  ManagerCardView,
  ManagerEscalationCardView,
  ManagerOutcomeCardView,
  ManagerStopLine,
  type ManagerCardLinks,
} from './ManagerCards'
export { default as MessageRow, type MessageRowProps } from './MessageRow'
export { default as ChatStopCard, type ChatStopCardProps } from './ChatStopCard'
export { default as SystemPromptBubble, type SystemPromptBubbleProps } from './SystemPromptBubble'
export {
  default as SystemPromptViewerModal,
  type SystemPromptViewerModalProps,
} from './SystemPromptViewerModal'
export { default as ThinkingRow, type ThinkingRowProps } from './ThinkingRow'
export {
  default as SendChatMessagePreview,
  type SendChatMessagePreviewProps,
} from './SendChatMessagePreview'
export {
  default as SendChatMessageCard,
  type SendChatMessageCardProps,
} from './SendChatMessageCard'

export {
  StatusIcon,
  StatusPill,
  ToolCallCard,
  ToolCallHoverCard,
  type ToolCallCardProps,
  type ToolCallHoverCardProps,
} from './ToolCall'

export type {
  ChatContextLike,
  ChatLiveStateLike,
  ChatMessageLike,
  MessageUsageLike,
  ToolCallLike,
  ToolResultLike,
  ToolResultTypeLike,
} from '../../../headless/utils/chatTypes'

export { interpolatePrompt } from 'thefactory-tools/utils'
export type { PromptVariables } from 'thefactory-tools/types'

export {
  asArray,
  asRecord,
  buildUnifiedDiffIfPresent,
  extract,
  FieldDiff,
  InlineOldNew,
  isCompletelyNewFile,
  looksLikeDiffPatchText,
  NewContentOnly,
  PatchPreview,
  PreLimited,
  renderToolPreview,
  ReorderList,
  Row,
  SectionTitle,
  SmallBadge,
  toLines,
  tryString,
  WriteMultiToolsPreview,
  WriteToolsPreview,
  type FeatureShape,
  type RenderToolPreviewArgs,
  type StoryShape,
  type ToolPreview,
  type ToolPreviewHooks,
  type WriteMultiToolsPreviewProps,
  type WriteToolsPreviewProps,
} from './toolPreviews'
