import { ACCEPTED_UNCHECKED_SCENES } from '../scenes/acceptedUnchecked'
import { ACTIVITY_STOP_SCENES } from '../scenes/activityStop'
import { TRAINER_SUGGESTION_SCENES } from '../scenes/trainerSuggestions'
import { STORY_WRITE_CARD_SCENES } from '../scenes/storyWriteCards'
import { AGENT_TYPE_SCENES } from '../scenes/agentTypes'
import { ANSWER_FILES_SCENES } from '../scenes/answerFiles'
import { ASK_ROW_SCENES } from '../scenes/askRows'
import { BACKEND_CONNECTION_SCENES } from '../scenes/backendConnection'
import { DOCKER_DISK_SCENES } from '../scenes/dockerDisk'
import { MACHINE_CHECK_LIMITS_SCENES } from '../scenes/machineCheckLimits'
import { SHORTCUTS_SETTINGS_SCENES } from '../scenes/shortcutsSettings'
import { BEFORE_AFTER_VIDEO_SCENES } from '../scenes/beforeAfterVideo'
import { APP_BRIDGE_ASK_SCENES } from '../scenes/appBridgeAsks'
import { APP_FEATURE_REQUEST_SCENES } from '../scenes/appFeatureRequest'
import { APP_RUN_STRIP_SCENES } from '../scenes/appRunStrip'
import { APP_NOTE_SCENES } from '../scenes/appNotes'
import { APP_NOTE_SEND_SCENES } from '../scenes/appNoteSend'
import { POINTING_SCENES } from '../scenes/pointing'
import { ATTACHMENT_POINTING_SCENES } from '../scenes/attachmentPointing'
import { REPORT_ISSUE_SCENES } from '../scenes/reportIssue'
import { CHAT_RECORDING_SCENES } from '../scenes/chatRecordings'
import { SCREENSHOT_ANNOTATION_SCENES } from '../scenes/screenshotAnnotation'
import { REMOTE_BROWSER_SCENES } from '../scenes/remoteBrowser'
import { BROWSER_RECORDING_SCENES } from '../scenes/browserRecording'
import { APP_UNREAD_SCENES } from '../scenes/appUnread'
import { TEMPLATE_VIEW_SCENES } from '../scenes/templateView'
import { CHAT_SCENES } from '../scenes/chat'
import { CHAT_HIDDEN_TAIL_SCENES } from '../scenes/chatHiddenTail'
import { CHAT_LAST_ROW_SCENES } from '../scenes/chatLastRow'
import { CHAT_LIST_CLOSED_SCENES } from '../scenes/chatListClosed'
import { CHAT_LIST_RUN_CHAT_SCENES } from '../scenes/chatListRunChat'
import { CHAT_STOP_SCENES } from '../scenes/chatStop'
import { CHAT_TOOL_STEP_SCENES } from '../scenes/chatToolSteps'
import { BACKGROUND_JOB_SCENES } from '../scenes/backgroundJobs'
import { CIRCLING_SCENES } from '../scenes/circling'
import { INTEGRATION_STOP_SCENES } from '../scenes/integrationStop'
import { MERGE_RECOVERY_SCENES } from '../scenes/mergeRecoveries'
import { MERGE_BASE_STOP_SCENES } from '../scenes/mergeBaseStop'
import { SIGN_OFF_PROOF_BASE_SCENES } from '../scenes/signOffProofBase'
import { SIGN_OFF_ACTIONS_SCENES } from '../scenes/signOffActions'
import { SIGN_OFF_DETAILS_SCENES } from '../scenes/signOffDetails'
import { CAPABILITY_SETTINGS_SCENES } from '../scenes/capabilitySettings'
import { CLI_CAPABILITY_CARD_SCENES } from '../scenes/cliCapabilityCard'
import { CHAT_CHANGES_SCENES } from '../scenes/chatChanges'
import { GROUP_ADD_REPO_SCENES } from '../scenes/groupAddRepo'
import { SETTLE_RUN_PROPOSAL_SCENES } from '../scenes/settleRunProposal'
import { COMMITTED_NOTHING_SCENES } from '../scenes/committedNothing'
import { CHAT_CHANGES_DOCK_SCENES } from '../scenes/chatChangesDock'
import { DISCARD_NOTES_SCENES } from '../scenes/discardNotes'
import { CHECK_RUN_SCENES } from '../scenes/checkRun'
import { SUPERVISOR_QUEUE_SCENES } from '../scenes/supervisorQueue'
import { SCOPE_MEMORY_SCENES } from '../scenes/scopeMemory'
import { MANAGER_FINDING_SCENES } from '../scenes/managerFindings'
import { MANAGER_WAIT_SCENES } from '../scenes/managerWaits'
import { LAUNCH_MANAGER_SCENES } from '../scenes/launchManager'
import { FULL_AUTO_SCENES } from '../scenes/fullAuto'
import { MANAGER_CHIP_SCENES } from '../scenes/managerChip'
import { MANAGER_TAB_SCENES } from '../scenes/managerTab'
import { CHECKS_UNFINISHED_SCENES } from '../scenes/checksUnfinished'
import { SIGNOFF_ANSWER_IN_VIEW_SCENES } from '../scenes/signoffAnswerInView'
import { COMMIT_CHECKS_SCENES } from '../scenes/commitChecks'
import { COMMIT_RECEIPT_SCENES } from '../scenes/commitReceipt'
import { CHAT_TICKET_SCENES } from '../scenes/chatTicketContext'
import { CONTEXT_FILL_SCENES } from '../scenes/contextFill'
import { PLAN_WINDOW_SCENES } from '../scenes/planWindow'
import { CLI_AGENT_CARDS_SCENES } from '../scenes/cliAgentCards'
import { CLI_PLAN_READ_SCENES } from '../scenes/cliPlanRead'
import { COST_CHIP_SCENES } from '../scenes/costChip'
import { CHAT_PAUSED_RUN_SCENES } from '../scenes/chatPausedRun'
import { CROSS_PROJECT_RESUME_SCENES } from '../scenes/crossProjectResume'
import { DEPLOYMENT_SCENES } from '../scenes/deployment'
import { GOAL_LOOP_SCENES } from '../scenes/goalLoop'
import { DESIGN_SCENES } from '../scenes/design'
import { DOCUMENT_REPORT_SCENES } from '../scenes/documentReport'
import { DROPPED_CHANGE_SCENES } from '../scenes/droppedChange'
import { SEND_TO_DEVELOPER_UNCHECKED_SCENES } from '../scenes/sendToDeveloperUnchecked'
import { RETRY_NOTE_DETAIL_SCENES } from '../scenes/retryNoteDetail'
import { RETRY_OPTIONAL_NOTE_SCENES } from '../scenes/retryOptionalNote'
import { READY_ANSWER_SCENES } from '../scenes/readyAnswers'
import { HAND_FINISH_SCENES } from '../scenes/handFinish'
import { NOTE_CAP_SCENES } from '../scenes/noteCap'
import { LEG_WAITING_ON_YOU_SCENES } from '../scenes/legWaitingOnYou'
import { PLANNING_RUN_BUILD_SCENES } from '../scenes/planningRunBuild'
import { ACCEPT_REQUEST_STOP_SCENES } from '../scenes/acceptRequestStop'
import { STOP_CAUSE_SCENES } from '../scenes/stopCause'
import { REVIEW_GAP_SCENES } from '../scenes/reviewGap'
import { STOP_CHANGED_SCENES } from '../scenes/stopChanged'
import { SIGN_OFF_DECISIONS_SCENES } from '../scenes/signOffDecisions'
import { RUN_WAITS_FOR_SCENES } from '../scenes/runWaitsFor'
import { FEATURE_POOL_SCENES } from '../scenes/featurePool'
import { FEATURE_REQUEST_CARD_SCENES } from '../scenes/featureRequestCard'
import { FEATURE_REQUEST_WAIT_CYCLE_SCENES } from '../scenes/featureRequestWaitCycle'
import { FILE_PREVIEW_SCENES } from '../scenes/filePreview'
import { FILE_PANE_INCOMING_SCENES } from '../scenes/filePaneIncoming'
import { FILE_PANE_VIDEO_SCENES } from '../scenes/filePaneVideo'
import { FILE_SUGGESTION_SCENES } from '../scenes/fileSuggestions'
import { FILE_TREE_SCENES } from '../scenes/fileTree'
import { GIT_FILE_STATUS_ICON_SCENES } from '../scenes/gitFileStatusIcons'
import { GIT_RENAMED_ROWS_SCENES } from '../scenes/gitRenamedRows'
import { GIT_GRAPH_UNCOMMITTED_SCENES } from '../scenes/gitGraphUncommitted'
import { GIT_PUSH_AFTER_SCENES } from '../scenes/gitPushAfter'
import { GIT_STASH_SCENES } from '../scenes/gitStash'
import { GIT_REAUTHORIZATION_SCENES } from '../scenes/gitReauthorization'
import { GIT_CREDENTIAL_TOKEN_SCENES } from '../scenes/gitCredentialToken'
import { GITHUB_SIGN_IN_SCENES } from '../scenes/githubSignIn'
import { GROUP_HOME_SCENES } from '../scenes/groupHome'
import { GROUP_REFERENCE_ONLY_SCENES } from '../scenes/groupReferenceOnly'
import { GROUP_SEARCH_SCENES } from '../scenes/groupSearch'
import { PROJECT_RUNS_SCENES } from '../scenes/projectRuns'
import { OWNER_TOOLS_SECTION_SCENES } from '../scenes/ownerToolsSection'
import { OWNER_TOOLS_LABEL_SCENES } from '../scenes/ownerToolsLabel'
import { OWNER_TOOLS_PICK_SCENES } from '../scenes/ownerToolsPick'
import { OWNER_TOOLS_REMOTE_SCENES } from '../scenes/ownerToolsRemote'
import { GROUP_SIGN_OFF_SCENES } from '../scenes/groupSignOff'
import { GROUP_SIGN_OFF_DEPLOY_SCENES } from '../scenes/groupSignOffDeploy'
import { GROUP_SIGN_OFF_DEMO_SCENES } from '../scenes/groupSignOffDemo'
import { GROUP_RUN_HEADER_SCENES } from '../scenes/groupRunHeader'
import { RUN_SLOTS_SCENES } from '../scenes/runSlots'
import { GROUP_RUN_ADD_LEG_SCENES } from '../scenes/groupRunAddLeg'
import { GROUP_STORY_SCENES } from '../scenes/groupStories'
import { KNOWLEDGE_SCENES } from '../scenes/knowledge'
import { KNOWLEDGE_EVALUATION_SCENES } from '../scenes/knowledgeEvaluation'
import { LAND_NOTICE_SCENES } from '../scenes/landNotice'
import { LAUNCH_MODEL_CHIP_SCENES } from '../scenes/launchModelChip'
import { LEAVE_GUARD_SCENES } from '../scenes/leaveGuard'
import { MCP_SERVER_CARD_SCENES } from '../scenes/mcpServerCard'
import { MCP_SERVER_SCENES } from '../scenes/mcpServers'
import { PROVIDER_CONNECTION_FORM_SCENES } from '../scenes/providerConnectionForm'
import { CONNECTION_SCOPE_SCENES } from '../scenes/connectionScope'
import { CONNECTION_KINDS_SCENES } from '../scenes/connectionKinds'
import { SIGN_OFF_OUTPUT_SETTINGS_SCENES } from '../scenes/signOffOutputSettings'
import { SIGN_OFF_RECORDING_SETTING_SCENES } from '../scenes/signOffRecordingSetting'
import { SIGN_OFF_EVIDENCE_SCENES } from '../scenes/signOffEvidence'
import { PR_FIRST_DELIVERY_SCENES } from '../scenes/prFirstDelivery'
import { GROUP_LEG_PUBLISH_SCENES } from '../scenes/groupLegPublish'
import { GROUP_PACKAGE_PUBLISH_SCENES } from '../scenes/groupPackagePublish'
import { GROUP_LEG_SETTINGS_SCENES } from '../scenes/groupLegSettings'
import { GROUP_STOP_HELD_SCENES } from '../scenes/groupStopHeld'
import { GROUP_STOP_NOTE_SCENES } from '../scenes/groupStopNote'
import { TICKET_FEEDBACK_SCENES } from '../scenes/ticketFeedback'
import { TICKET_UPDATE_SCENES } from '../scenes/ticketUpdate'
import { NAMED_LANDING_SCENES } from '../scenes/namedLanding'
import { TICKET_POST_SCENES } from '../scenes/ticketPost'
import { TICKET_TRANSITION_SCENES } from '../scenes/ticketTransition'
import { TICKET_STATUS_MOVE_SCENES } from '../scenes/ticketStatusMove'
import { TICKET_LINK_CHIP_SCENES } from '../scenes/ticketLinkChip'
import { TICKET_STORY_PROPOSAL_SCENES } from '../scenes/ticketStoryProposal'
import { CHAT_MADE_LINKS_SCENES } from '../scenes/chatMadeLinks'
import { MODEL_EFFORT_SCENES } from '../scenes/modelEffort'
import { OPEN_RUN_SCENES } from '../scenes/openRun'
import { PRIMITIVE_SCENES } from '../scenes/primitives'
import { PARK_CLOSING_SCENES } from '../scenes/parkClosing'
import { PROCESS_SCENES } from '../scenes/process'
import { PROCESS_CHECKS_SCENES } from '../scenes/processChecks'
import { PROCESS_FEATURE_SCENES } from '../scenes/processFeatures'
import { PROCESS_LAUNCH_SCENES } from '../scenes/processLaunch'
import { PROCESS_MODEL_SCENES } from '../scenes/processModel'
import { PROCESS_STEP_TOOL_SCENES } from '../scenes/processStepTools'
import { PROJECT_EDITOR_LIMIT_SCENES } from '../scenes/projectEditorLimits'
import { CREATE_FROM_TEMPLATE_SCENES } from '../scenes/createFromTemplate'
import { PROJECT_OVERVIEW_MODEL_SCENES } from '../scenes/projectOverviewModel'
import { PROOF_CHANGE_SCENES } from '../scenes/proofChange'
import { FEATURE_SPLIT_SCENES } from '../scenes/featureSplit'
import { FAKE_DATA_IN_PRODUCT_SCENES } from '../scenes/fakeDataInProduct'
import { LIVE_CHECK_SCENES } from '../scenes/liveCheck'
import { DECISION_NOTE_SCENES } from '../scenes/decisionNotes'
import { LIVE_BACKEND_SCENES } from '../scenes/liveBackend'
import { GROUP_PLAN_GATE_SCENES } from '../scenes/groupPlanGate'
import { GROUP_PLAN_HOLD_SCENES } from '../scenes/groupPlanHold'
import { GROUP_PLAN_ENDED_PAGE_SCENES } from '../scenes/groupPlanEndedPage'
import { NEW_PACKAGE_DESIGN_SCENES } from '../scenes/newPackageDesigns'
import { NEW_PACKAGE_SCENES } from '../scenes/newPackage'
import { NPM_PUBLISH_SCENES } from '../scenes/npmPublish'
import { PLAN_GATE_SCENES } from '../scenes/planGate'
import { STORY_PLAN_REVIEW_SCENES } from '../scenes/storyPlanReview'
import { ALREADY_BUILT_SCENES } from '../scenes/alreadyBuilt'
import { CAUSE_ASK_SCENES } from '../scenes/causeAsk'
import { REGENERATED_MERGE_SCENES } from '../scenes/regeneratedMerge'
import { NEEDS_YOU_REFERENCE_SCENES } from '../scenes/needsYouReferences'
import { RUN_ACCESS_SCENES } from '../scenes/runAccess'
import { RUN_ANSWERS_SCENES } from '../scenes/runAnswers'
import { RUN_DIAGNOSTICS_SCENES } from '../scenes/runDiagnostics'
import { RUN_THROUGH_SCENES } from '../scenes/runThrough'
import { TRY_IT_SCENES } from '../scenes/tryIt'
import { RUN_THROUGH_ISSUE_REVIEW_SCENES } from '../scenes/runThroughIssueReview'
import { EVIDENCE_LINK_SCENES } from '../scenes/evidenceLinks'
import { AGENT_PAUSE_SCENES } from '../scenes/agentPause'
import { TEST_WITH_ME_SCENES } from '../scenes/testWithMe'
import { TRY_ON_PHONE_SCENES } from '../scenes/tryOnPhone'
import { RUN_NEEDS_YOU_SCENES } from '../scenes/runNeedsYou'
import { MANAGER_PICK_SCENES } from '../scenes/managerPick'
import { HOST_PROOF_SCENES } from '../scenes/hostProof'
import { RUNNING_TONE_SCENES } from '../scenes/runningTone'
import { RUN_TIME_DETAILS_SCENES } from '../scenes/runTimeDetails'
import { SEND_CHAT_MESSAGE_SCENES } from '../scenes/sendChatMessage'
import { STORY_CHANGE_ERROR_SCENES } from '../scenes/storyChangeErrors'
import { STUCK_SCENES } from '../scenes/stuck'
import { RETRY_DEFINITIONS_SCENES } from '../scenes/retryDefinitions'
import { SUPERSEDED_FILINGS_SCENES } from '../scenes/supersededFilings'
import { PROOF_SCOPE_SCENES } from '../scenes/proofScope'
import { SPEND_LIMIT_SCENES } from '../scenes/spendLimit'
import { STORY_WORK_SCENES } from '../scenes/storyWork'
import { GROUP_TICKETS_SCENES } from '../scenes/groupTickets'
import { GROUP_TICKET_TAB_SCENES } from '../scenes/groupTicketTabs'
import { COLLEAGUE_REVIEW_SCENES } from '../scenes/colleagueReview'
import { SLACK_REVIEW_SCENES } from '../scenes/slackReview'
import { REVIEW_MERGE_CHECKS_SCENES } from '../scenes/reviewMergeChecks'
import { RECORDING_SITES_SCENES } from '../scenes/recordingSites'
import { SIGN_IN_SESSION_SCENES } from '../scenes/signInSession'
import { CLI_SIGN_IN_SCENES } from '../scenes/cliSignIn'
import { CLI_IMAGE_UPDATE_SCENES } from '../scenes/cliImageUpdate'
import { REVIEW_CLOSE_SCENES } from '../scenes/reviewClose'
import { REVIEW_RUN_ROUNDS_SCENES } from '../scenes/reviewRunRounds'
import { REVIEW_RUN_PAGE_SCENES } from '../scenes/reviewRunPage'
import { REVIEW_CHAT_SLOT_SCENES } from '../scenes/reviewChatSlot'
import { TICKET_RUN_SCENES } from '../scenes/ticketRuns'
import { TICKETS_SIDEBAR_SCENES } from '../scenes/ticketsSidebar'
import { TICKET_SCENES } from '../scenes/ticketFlow'
import { TICKET_NEW_ITEMS_SCENES } from '../scenes/ticketNewItems'
import { AWS_SIGN_IN_SCENES } from '../scenes/awsSignIn'
import { UI_IMPACT_SCENES } from '../scenes/uiImpact'
import { USAGE_SCENES } from '../scenes/usage'
import { CLI_PLAN_SCENES } from '../scenes/cliPlans'
import { PROVIDER_BILLING_SCENES } from '../scenes/providerBilling'
import { BILLING_KEY_CAPTURE_SCENES } from '../scenes/billingKeyCapture'
import { VARIANT_RUN_SCENES } from '../scenes/variantRun'
import { REPO_UNCHANGED_SIGN_OFF_SCENES } from '../scenes/repoUnchangedSignOff'
import { GROUP_PROCESS_LAUNCH_SCENES } from '../scenes/groupProcessLaunch'
import { GROUP_RUN_LEGS_SCENES } from '../scenes/groupRunLegs'
import { SCRIPT_STEP_SCENES } from '../scenes/scriptStep'
import { PROCESS_STEP_RULES_SCENES } from '../scenes/processStepRules'
import { VIDEO_ATTACHMENT_SCENES } from '../scenes/videoAttachments'
import { VIDEO_TIMELINE_SCENES } from '../scenes/videoTimeline'
import { SHOWN_FILE_SCENES } from '../scenes/shownFiles'
import { PROJECT_DEVICE_SETTINGS_SCENES } from '../scenes/projectDeviceSettings'
import { HOST_CHECK_CONSENT_SCENES } from '../scenes/hostCheckConsent'
import { MACHINE_TOOLS_SCENES } from '../scenes/machineTools'
import { PROJECT_SERVE_SETTINGS_SCENES } from '../scenes/projectServeSettings'
import { BUILD_LIMIT_AFTER_SAVE_SCENES } from '../scenes/buildLimitAfterSave'
import { PROJECT_CHECK_SETTINGS_SCENES } from '../scenes/projectCheckSettings'
import { SIGNOFF_CHIP_SCENES } from '../scenes/signoffChips'
import { SIGNOFF_READING_SCENES } from '../scenes/signoffReading'
import { CODE_REVIEW_LEFT_OPEN_SCENES } from '../scenes/codeReviewLeftOpen'
import { WAITING_RETRY_NOTE_SCENES } from '../scenes/waitingRetryNote'
import { VIDEO_SETTINGS_SCENES } from '../scenes/videoSettings'
import { WORK_LAUNCH_SCENES } from '../scenes/workLaunch'
import { WORKFLOW_GUARD_SCENES } from '../scenes/workflowGuards'
import {
  DESIGN_PLAYGROUND_PLAY_PARAM,
  DESIGN_PLAYGROUND_SCENE_PARAM,
  DESIGN_PLAYGROUND_SCENES_MESSAGE,
  DESIGN_PLAYGROUND_THEME_PARAM,
} from 'thefactory-tools/constants'
import type { DesignPlaygroundTheme } from 'thefactory-tools/types'
import { designPlaygroundValues } from 'thefactory-tools/utils'
import type { Scene, SceneGroup, SceneState } from './types'

/**
 * Every scene the showcase serves, in the order the index lists them. A visible change to a
 * component adds or updates its scene here — see "Component showcase" in docs/ARCHITECTURE.md.
 */
export const SCENES: readonly Scene[] = [
  ...CHAT_SCENES,
  ...ASK_ROW_SCENES,
  ...CHAT_LIST_CLOSED_SCENES,
  ...CHAT_LIST_RUN_CHAT_SCENES,
  ...SEND_CHAT_MESSAGE_SCENES,
  ...FILE_SUGGESTION_SCENES,
  ...FILE_TREE_SCENES,
  ...FILE_PREVIEW_SCENES,
  ...FILE_PANE_VIDEO_SCENES,
  ...FILE_PANE_INCOMING_SCENES,
  ...VIDEO_ATTACHMENT_SCENES,
  ...VIDEO_TIMELINE_SCENES,
  ...SHOWN_FILE_SCENES,
  ...MODEL_EFFORT_SCENES,
  ...CHAT_TICKET_SCENES,
  ...CONTEXT_FILL_SCENES,
  ...PLAN_WINDOW_SCENES,
  ...CLI_PLAN_READ_SCENES,
  ...CLI_AGENT_CARDS_SCENES,
  ...STUCK_SCENES,
  ...CHAT_STOP_SCENES,
  ...CHAT_HIDDEN_TAIL_SCENES,
  ...CHAT_LAST_ROW_SCENES,
  ...CHAT_TOOL_STEP_SCENES,
  ...BACKGROUND_JOB_SCENES,
  ...ACTIVITY_STOP_SCENES,
  ...TRAINER_SUGGESTION_SCENES,
  ...STORY_WRITE_CARD_SCENES,
  ...CHAT_CHANGES_SCENES,
  ...GROUP_ADD_REPO_SCENES,
  ...SETTLE_RUN_PROPOSAL_SCENES,
  ...COMMITTED_NOTHING_SCENES,
  ...CHAT_CHANGES_DOCK_SCENES,
  ...DISCARD_NOTES_SCENES,
  ...CHECKS_UNFINISHED_SCENES,
  ...SIGNOFF_ANSWER_IN_VIEW_SCENES,
  ...CHECK_RUN_SCENES,
  ...SUPERVISOR_QUEUE_SCENES,
  ...SCOPE_MEMORY_SCENES,
  ...MANAGER_FINDING_SCENES,
  ...MANAGER_WAIT_SCENES,
  ...LAUNCH_MANAGER_SCENES,
  ...FULL_AUTO_SCENES,
  ...MANAGER_CHIP_SCENES,
  ...MANAGER_TAB_SCENES,
  ...COMMIT_RECEIPT_SCENES,
  ...CHAT_PAUSED_RUN_SCENES,
  ...FEATURE_REQUEST_CARD_SCENES,
  ...FEATURE_REQUEST_WAIT_CYCLE_SCENES,
  ...OPEN_RUN_SCENES,
  ...LAND_NOTICE_SCENES,
  ...PROCESS_SCENES,
  ...RUN_TIME_DETAILS_SCENES,
  ...PROCESS_LAUNCH_SCENES,
  ...VARIANT_RUN_SCENES,
  ...REPO_UNCHANGED_SIGN_OFF_SCENES,
  ...GROUP_PROCESS_LAUNCH_SCENES,
  ...GROUP_RUN_LEGS_SCENES,
  ...SCRIPT_STEP_SCENES,
  ...PROCESS_STEP_RULES_SCENES,
  ...COST_CHIP_SCENES,
  ...PROCESS_CHECKS_SCENES,
  ...ACCEPTED_UNCHECKED_SCENES,
  ...PROCESS_FEATURE_SCENES,
  ...PROCESS_MODEL_SCENES,
  ...PROCESS_STEP_TOOL_SCENES,
  ...PROOF_CHANGE_SCENES,
  ...FEATURE_SPLIT_SCENES,
  ...FAKE_DATA_IN_PRODUCT_SCENES,
  ...LIVE_CHECK_SCENES,
  ...DECISION_NOTE_SCENES,
  ...LIVE_BACKEND_SCENES,
  ...PLAN_GATE_SCENES,
  ...STORY_PLAN_REVIEW_SCENES,
  ...ALREADY_BUILT_SCENES,
  ...CAUSE_ASK_SCENES,
  ...GROUP_PLAN_GATE_SCENES,
  ...GROUP_PLAN_HOLD_SCENES,
  ...GROUP_PLAN_ENDED_PAGE_SCENES,
  ...NEW_PACKAGE_DESIGN_SCENES,
  ...NEW_PACKAGE_SCENES,
  ...BEFORE_AFTER_VIDEO_SCENES,
  ...ANSWER_FILES_SCENES,
  ...VIDEO_SETTINGS_SCENES,
  ...PROJECT_DEVICE_SETTINGS_SCENES,
  ...HOST_CHECK_CONSENT_SCENES,
  ...MACHINE_TOOLS_SCENES,
  ...PROJECT_SERVE_SETTINGS_SCENES,
  ...BUILD_LIMIT_AFTER_SAVE_SCENES,
  ...PROJECT_CHECK_SETTINGS_SCENES,
  ...CROSS_PROJECT_RESUME_SCENES,
  ...UI_IMPACT_SCENES,
  ...PARK_CLOSING_SCENES,
  ...DROPPED_CHANGE_SCENES,
  ...SEND_TO_DEVELOPER_UNCHECKED_SCENES,
  ...RETRY_NOTE_DETAIL_SCENES,
  ...RETRY_OPTIONAL_NOTE_SCENES,
  ...READY_ANSWER_SCENES,
  ...HAND_FINISH_SCENES,
  ...NOTE_CAP_SCENES,
  ...LEG_WAITING_ON_YOU_SCENES,
  ...PLANNING_RUN_BUILD_SCENES,
  ...ACCEPT_REQUEST_STOP_SCENES,
  ...STOP_CAUSE_SCENES,
  ...REVIEW_GAP_SCENES,
  ...STOP_CHANGED_SCENES,
  ...SIGN_OFF_DECISIONS_SCENES,
  ...CIRCLING_SCENES,
  ...MERGE_RECOVERY_SCENES,
  ...INTEGRATION_STOP_SCENES,
  ...MERGE_BASE_STOP_SCENES,
  ...SIGN_OFF_PROOF_BASE_SCENES,
  ...SIGN_OFF_ACTIONS_SCENES,
  ...SIGN_OFF_DETAILS_SCENES,
  ...SPEND_LIMIT_SCENES,
  ...RETRY_DEFINITIONS_SCENES,
  ...WAITING_RETRY_NOTE_SCENES,
  ...SUPERSEDED_FILINGS_SCENES,
  ...PROOF_SCOPE_SCENES,
  ...SIGNOFF_CHIP_SCENES,
  ...SIGNOFF_READING_SCENES,
  ...CODE_REVIEW_LEFT_OPEN_SCENES,
  ...REGENERATED_MERGE_SCENES,
  ...RUN_ACCESS_SCENES,
  ...RUN_ANSWERS_SCENES,
  ...RUN_DIAGNOSTICS_SCENES,
  ...RUN_THROUGH_SCENES,
  ...TRY_IT_SCENES,
  ...RUN_THROUGH_ISSUE_REVIEW_SCENES,
  ...EVIDENCE_LINK_SCENES,
  ...AGENT_PAUSE_SCENES,
  ...TRY_ON_PHONE_SCENES,
  ...TEST_WITH_ME_SCENES,
  ...RUN_NEEDS_YOU_SCENES,
  ...MANAGER_PICK_SCENES,
  ...HOST_PROOF_SCENES,
  ...RUN_WAITS_FOR_SCENES,
  ...NEEDS_YOU_REFERENCE_SCENES,
  ...RUNNING_TONE_SCENES,
  ...STORY_WORK_SCENES,
  ...STORY_CHANGE_ERROR_SCENES,
  ...WORK_LAUNCH_SCENES,
  ...LAUNCH_MODEL_CHIP_SCENES,
  ...KNOWLEDGE_EVALUATION_SCENES,
  ...FEATURE_POOL_SCENES,
  ...AGENT_TYPE_SCENES,
  ...MCP_SERVER_SCENES,
  ...MCP_SERVER_CARD_SCENES,
  ...PROVIDER_CONNECTION_FORM_SCENES,
  ...CONNECTION_SCOPE_SCENES,
  ...CONNECTION_KINDS_SCENES,
  ...NPM_PUBLISH_SCENES,
  ...SIGN_OFF_OUTPUT_SETTINGS_SCENES,
  ...PR_FIRST_DELIVERY_SCENES,
  ...GROUP_LEG_PUBLISH_SCENES,
  ...GROUP_PACKAGE_PUBLISH_SCENES,
  ...GROUP_LEG_SETTINGS_SCENES,
  ...GROUP_STOP_HELD_SCENES,
  ...GROUP_STOP_NOTE_SCENES,
  ...TICKET_UPDATE_SCENES,
  ...TICKET_FEEDBACK_SCENES,
  ...NAMED_LANDING_SCENES,
  ...TICKET_POST_SCENES,
  ...TICKET_TRANSITION_SCENES,
  ...TICKET_STATUS_MOVE_SCENES,
  ...TICKET_LINK_CHIP_SCENES,
  ...TICKET_STORY_PROPOSAL_SCENES,
  ...CHAT_MADE_LINKS_SCENES,
  ...WORKFLOW_GUARD_SCENES,
  ...KNOWLEDGE_SCENES,
  ...GROUP_HOME_SCENES,
  ...GROUP_REFERENCE_ONLY_SCENES,
  ...DEPLOYMENT_SCENES,
  ...GOAL_LOOP_SCENES,
  ...GROUP_SEARCH_SCENES,
  ...PROJECT_RUNS_SCENES,
  ...OWNER_TOOLS_SECTION_SCENES,
  ...OWNER_TOOLS_LABEL_SCENES,
  ...OWNER_TOOLS_PICK_SCENES,
  ...OWNER_TOOLS_REMOTE_SCENES,
  ...PROJECT_EDITOR_LIMIT_SCENES,
  ...CREATE_FROM_TEMPLATE_SCENES,
  ...GROUP_STORY_SCENES,
  ...GROUP_TICKETS_SCENES,
  ...GROUP_TICKET_TAB_SCENES,
  ...COLLEAGUE_REVIEW_SCENES,
  ...SLACK_REVIEW_SCENES,
  ...REVIEW_MERGE_CHECKS_SCENES,
  ...RECORDING_SITES_SCENES,
  ...SIGN_IN_SESSION_SCENES,
  ...CLI_SIGN_IN_SCENES,
  ...CLI_IMAGE_UPDATE_SCENES,
  ...GITHUB_SIGN_IN_SCENES,
  ...REVIEW_RUN_ROUNDS_SCENES,
  ...REVIEW_CLOSE_SCENES,
  ...REVIEW_RUN_PAGE_SCENES,
  ...REVIEW_CHAT_SLOT_SCENES,
  ...TICKET_RUN_SCENES,
  ...TICKETS_SIDEBAR_SCENES,
  ...TICKET_SCENES,
  ...TICKET_NEW_ITEMS_SCENES,
  ...AWS_SIGN_IN_SCENES,
  ...GROUP_SIGN_OFF_SCENES,
  ...GROUP_SIGN_OFF_DEPLOY_SCENES,
  ...GROUP_SIGN_OFF_DEMO_SCENES,
  ...GROUP_RUN_HEADER_SCENES,
  ...RUN_SLOTS_SCENES,
  ...GROUP_RUN_ADD_LEG_SCENES,
  ...DESIGN_SCENES,
  ...LEAVE_GUARD_SCENES,
  ...APP_BRIDGE_ASK_SCENES,
  ...APP_FEATURE_REQUEST_SCENES,
  ...APP_RUN_STRIP_SCENES,
  ...APP_UNREAD_SCENES,
  ...TEMPLATE_VIEW_SCENES,
  ...APP_NOTE_SCENES,
  ...APP_NOTE_SEND_SCENES,
  ...POINTING_SCENES,
  ...ATTACHMENT_POINTING_SCENES,
  ...SCREENSHOT_ANNOTATION_SCENES,
  ...REMOTE_BROWSER_SCENES,
  ...BROWSER_RECORDING_SCENES,
  ...DOCUMENT_REPORT_SCENES,
  ...GIT_GRAPH_UNCOMMITTED_SCENES,
  ...GIT_STASH_SCENES,
  ...GIT_REAUTHORIZATION_SCENES,
  ...GIT_CREDENTIAL_TOKEN_SCENES,
  ...COMMIT_CHECKS_SCENES,
  ...GIT_PUSH_AFTER_SCENES,
  ...USAGE_SCENES,
  ...CLI_PLAN_SCENES,
  ...PROVIDER_BILLING_SCENES,
  ...BILLING_KEY_CAPTURE_SCENES,
  ...CAPABILITY_SETTINGS_SCENES,
  ...SIGN_OFF_RECORDING_SETTING_SCENES,
  ...SIGN_OFF_EVIDENCE_SCENES,
  ...CLI_CAPABILITY_CARD_SCENES,
  ...BACKEND_CONNECTION_SCENES,
  ...DOCKER_DISK_SCENES,
  ...MACHINE_CHECK_LIMITS_SCENES,
  ...SHORTCUTS_SETTINGS_SCENES,
  ...REPORT_ISSUE_SCENES,
  ...CHAT_RECORDING_SCENES,
  ...PROJECT_OVERVIEW_MODEL_SCENES,
  ...PRIMITIVE_SCENES,
  ...GIT_FILE_STATUS_ICON_SCENES,
  ...GIT_RENAMED_ROWS_SCENES,
]

export const SCENE_GROUPS: readonly SceneGroup[] = [
  'Chat',
  'Process',
  'Project',
  'Design',
  'Settings',
  'Primitives',
]

/** What a playground URL asks for. */
export type SceneRoute =
  | { kind: 'index' }
  | { kind: 'scene'; scene: Scene }
  | { kind: 'state'; scene: Scene; state: SceneState }
  | { kind: 'play'; scene: Scene; values: Record<string, string> }
  | { kind: 'missing'; sceneId: string; stateId?: string }

/** The URL of a scene (every state) or of one of its states. */
export function sceneHref(sceneId: string, stateId?: string): string {
  const params = new URLSearchParams({ scene: sceneId })
  if (stateId !== undefined) params.set('state', stateId)
  return `?${params.toString()}`
}

/**
 * Read `?scene=<id>&state=<state>` against `scenes` — or `?scene=<id>&play=1&<control>=<value>`,
 * the scene set by its controls for the Design view's Playground. A state named wins, so a design
 * state saved at a state's address is captured as that state.
 */
export function routeOf(search: string, scenes: readonly Scene[] = SCENES): SceneRoute {
  const params = new URLSearchParams(search)
  const sceneId = params.get(DESIGN_PLAYGROUND_SCENE_PARAM)
  const stateId = params.get('state') ?? undefined
  if (!sceneId) return { kind: 'index' }
  const scene = scenes.find((s) => s.id === sceneId)
  if (!scene) return { kind: 'missing', sceneId, ...(stateId !== undefined ? { stateId } : {}) }
  if (stateId === undefined && params.get(DESIGN_PLAYGROUND_PLAY_PARAM) === '1') {
    if (!scene.play) return { kind: 'missing', sceneId }
    const controls = scene.controls ?? []
    const values = designPlaygroundValues(
      { id: scene.id, name: scene.title, kind: 'component', controls, presets: [] },
      search,
    )
    return { kind: 'play', scene, values }
  }
  if (stateId === undefined) return { kind: 'scene', scene }
  const state = scene.states.find((s) => s.id === stateId)
  return state ? { kind: 'state', scene, state } : { kind: 'missing', sceneId, stateId }
}

/** The theme a playground URL asks for; left out, the showcase's own light theme. */
export function themeOf(search: string): DesignPlaygroundTheme | undefined {
  const theme = new URLSearchParams(search).get(DESIGN_PLAYGROUND_THEME_PARAM)
  return theme === 'dark' || theme === 'light' ? theme : undefined
}

/** What the showcase posts to a Design view framing it: every scene the Playground can set. */
export function playgroundMessage(scenes: readonly Scene[] = SCENES) {
  return {
    type: DESIGN_PLAYGROUND_SCENES_MESSAGE,
    scenes: scenes
      .filter((s) => s.play)
      .map((s) => ({
        id: s.id,
        name: s.title,
        kind: s.kind ?? 'component',
        group: s.group,
        controls: s.controls ?? [],
        presets: s.presets ?? [],
      })),
  }
}

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/
const RESERVED_PARAMS = new Set([
  DESIGN_PLAYGROUND_SCENE_PARAM,
  DESIGN_PLAYGROUND_PLAY_PARAM,
  DESIGN_PLAYGROUND_THEME_PARAM,
  'state',
])

/** What is wrong with a set of scenes — ids that would make two URLs collide or read badly. */
export function sceneProblems(scenes: readonly Scene[]): string[] {
  const problems: string[] = []
  const sceneIds = new Set<string>()
  for (const scene of scenes) {
    if (!ID.test(scene.id)) problems.push(`scene "${scene.id}": id is not kebab-case`)
    if (sceneIds.has(scene.id)) problems.push(`scene "${scene.id}": id used twice`)
    sceneIds.add(scene.id)
    if (scene.states.length === 0) problems.push(`scene "${scene.id}": no states`)
    const stateIds = new Set<string>()
    for (const state of scene.states) {
      if (!ID.test(state.id)) problems.push(`${scene.id}/${state.id}: id is not kebab-case`)
      if (stateIds.has(state.id)) problems.push(`${scene.id}/${state.id}: id used twice`)
      stateIds.add(state.id)
    }
    problems.push(...playProblems(scene))
  }
  return problems
}

/** What is wrong with a scene's controls: a name its URL cannot carry, or a preset no control takes. */
function playProblems(scene: Scene): string[] {
  const problems: string[] = []
  const controls = scene.controls ?? []
  if (controls.length > 0 && !scene.play) problems.push(`scene "${scene.id}": controls but no play`)
  const ids = new Set<string>()
  for (const control of controls) {
    if (!ID.test(control.id) || RESERVED_PARAMS.has(control.id)) {
      problems.push(`${scene.id}: control "${control.id}" cannot be a URL parameter`)
    }
    if (ids.has(control.id)) problems.push(`${scene.id}: control "${control.id}" used twice`)
    ids.add(control.id)
  }
  for (const preset of scene.presets ?? []) {
    for (const [key, value] of Object.entries(preset.values)) {
      const control = controls.find((c) => c.id === key)
      const allowed =
        control?.kind === 'toggle'
          ? value === 'true' || value === 'false'
          : control?.options.some((o) => o.id === value)
      if (!allowed) problems.push(`${scene.id}: preset "${preset.id}" sets ${key}=${value}`)
    }
  }
  return problems
}
