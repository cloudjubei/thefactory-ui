import type {
  DeploymentStep,
  ProcessGroupNewProjectPublishing,
  ProcessGroupResumeInput,
  ProcessRun,
  WorkQueueEntry,
  WorkQueueScope,
} from 'thefactory-tools/types'
import type {
  GetGitBranchDiffSummaryData,
  GetGitBranchDiffSummaryResponse,
  ConfirmBranchCleanUpData,
  ConfirmBranchCleanUpResponse,
  GetBranchCleanUpData,
  GetBranchCleanUpResponse,
  UpdateProjectData,
  UpdateProjectResponse,
  UpdateProjectsGroupData,
  UpdateProjectsGroupResponse,
  GetGoalLoopData,
  GetGoalLoopResponse,
  GoOnGoalLoopData,
  GoOnGoalLoopResponse,
  NoteGoalLoopLookedData,
  NoteGoalLoopLookedResponse,
  RaiseGoalLoopBudgetData,
  RaiseGoalLoopBudgetResponse,
  ReviveGoalLoopData,
  ReviveGoalLoopResponse,
  SetGoalLoopAgentsData,
  SetGoalLoopAgentsResponse,
  SignOffGoalLoopData,
  SignOffGoalLoopResponse,
  StartGoalLoopData,
  StartGoalLoopResponse,
  StopGoalLoopData,
  StopGoalLoopResponse,
  TryGoalLoopAgentAgainData,
  TryGoalLoopAgentAgainResponse,
  AnswerRunThroughIssueData,
  AddToGroupQueueData,
  AddToGroupQueueResponse,
  AddToOverseerQueueData,
  AddToOverseerQueueResponse,
  AddToProjectQueueData,
  AddToProjectQueueResponse,
  GetGroupQueueData,
  GetGroupQueueResponse,
  GetGroupSupervisorData,
  GetGroupSupervisorResponse,
  GetOverseerQueueData,
  GetOverseerQueueResponse,
  GetOverseerSupervisorData,
  GetOverseerSupervisorResponse,
  GetGroupManagerDefaultsData,
  GetGroupManagerDefaultsResponse,
  GetOverseerManagerDefaultsData,
  GetOverseerManagerDefaultsResponse,
  GetProcessRunSlotsData,
  GetProcessRunSlotsResponse,
  GetProjectManagerDefaultsData,
  GetProjectManagerDefaultsResponse,
  GetProjectQueueData,
  GetProjectQueueResponse,
  GetProjectSupervisorData,
  GetProjectSupervisorResponse,
  ListStopsData,
  ListStopsResponse,
  MoveInGroupQueueData,
  MoveInGroupQueueResponse,
  MoveInOverseerQueueData,
  MoveInOverseerQueueResponse,
  MoveInProjectQueueData,
  MoveInProjectQueueResponse,
  RemoveFromGroupQueueData,
  RemoveFromGroupQueueResponse,
  RemoveFromOverseerQueueData,
  RemoveFromOverseerQueueResponse,
  RemoveFromProjectQueueData,
  RemoveFromProjectQueueResponse,
  ResumeProcessRunData,
  ResumeProcessRunResponse,
  SetGroupSupervisorData,
  SetGroupSupervisorResponse,
  SetOverseerSupervisorData,
  SetOverseerSupervisorResponse,
  GetProjectScopeMemoryData,
  GetProjectScopeMemoryResponse,
  SetProjectScopeMemoryData,
  SetProjectScopeMemoryResponse,
  GetGroupScopeMemoryData,
  GetGroupScopeMemoryResponse,
  SetGroupScopeMemoryData,
  SetGroupScopeMemoryResponse,
  GetOverseerScopeMemoryData,
  GetOverseerScopeMemoryResponse,
  SetOverseerScopeMemoryData,
  SetOverseerScopeMemoryResponse,
  SetProjectSupervisorData,
  SetProjectSupervisorResponse,
  UndoGroupSupervisorActionData,
  UndoGroupSupervisorActionResponse,
  UndoProjectSupervisorActionData,
  UndoProjectSupervisorActionResponse,
  AnswerRunThroughIssueResponse,
  AddChatMessagesData,
  AddChatMessagesResponse,
  ChatContext,
  CompactChatNowData,
  CompactChatNowResponse,
  CountPendingCliAgentActionsByChatData,
  CountPendingCliAgentActionsByChatResponse,
  GetActiveCliStateData,
  GetActiveCliStateResponse,
  GetActiveRunnerKindData,
  GetActiveRunnerKindResponse,
  GetAllFileStatsData,
  GetAllFileStatsResponse,
  GetChatContextReadoutData,
  GetChatContextReadoutResponse,
  GetChatData,
  GetChatOpenChangesData,
  GetChatOpenChangesResponse,
  GetChatResponse,
  GetChatsSettingsData,
  GetChatsSettingsResponse,
  GetChatSummaryData,
  GetChatSummaryResponse,
  GetChatTurnData,
  GetChatTurnResponse,
  GetCostsByChatData,
  GetCostsByChatResponse,
  GetCliAgentRunData,
  GetCliAgentRunResponse,
  GetUsageViewData,
  GetUsageViewResponse,
  AddProviderBillingKeyData,
  AddProviderBillingKeyResponse,
  ListProviderBillingKeysData,
  ListProviderBillingKeysResponse,
  PullProviderBillingKeyData,
  PullProviderBillingKeyResponse,
  RemoveProviderBillingKeyData,
  RemoveProviderBillingKeyResponse,
  ListUncoveredSignInsData,
  ListUncoveredSignInsResponse,
  GetDbHealthData,
  GetDbDockerDiskData,
  GetDbDockerDiskResponse,
  ClearDbDockerSpaceData,
  ClearDbDockerSpaceResponse,
  ResizeDbDockerDiskData,
  ResizeDbDockerDiskResponse,
  GetDbHealthResponse,
  GetDesignPlaygroundData,
  GetDesignPlaygroundResponse,
  GetGitBundleData,
  GetGitBundleResponse,
  GetGitLocalDiffData,
  GetGitLocalDiffResponse,
  GetGitLogData,
  ListUnifiedGitBranchesData,
  ListUnifiedGitBranchesResponse,
  GetGitLogResponse,
  GetKnowledgeEvaluationSettingsData,
  GetKnowledgeEvaluationSettingsResponse,
  GetLastCoverageData,
  GetLastCoverageResponse,
  GetLastTestsCustomRunData,
  GetLastTestsCustomRunResponse,
  GetLastTestsRunData,
  GetLastTestsRunResponse,
  GetOverseerData,
  GetOverseerResponse,
  GetPricingData,
  GetPricingResponse,
  GetProjectsGroupConstellationData,
  GetProjectsGroupConstellationResponse,
  GetProcessCapabilitiesData,
  GetProcessCapabilitiesResponse,
  FinishRunThroughIssueReviewData,
  FinishRunThroughIssueReviewResponse,
  GetProcessRunData,
  GetProcessRunEvidenceData,
  GetProcessRunEvidenceResponse,
  PreviewProcessRunData,
  PreviewProcessRunResponse,
  StartProcessRunData,
  AttachProcessRunGroupStoryData,
  AttachProcessRunGroupStoryResponse,
  StartProcessRunResponse,
  GetProcessRunStatisticsData,
  GetProcessRunStatisticsResponse,
  GetProcessRunResponse,
  GetProjectDesignData,
  GetProjectDesignResponse,
  GetProjectDeviceAutomationData,
  GetProjectDeviceAutomationResponse,
  GetProjectKnowledgeOverviewData,
  GetProjectKnowledgeOverviewResponse,
  GetProjectStorageUsageData,
  GetProjectStorageUsageResponse,
  GetStoriesOrderData,
  GetStoriesOrderResponse,
  GetStorageUsageData,
  GetStorageUsageResponse,
  GetStoryData,
  GetStoryResponse,
  GetUserSettingData,
  GetUserSettingResponse,
  HealthData,
  HealthResponse,
  HealthStartupData,
  HealthStartupResponse,
  ListActionRulesData,
  ListActionRulesResponse,
  ListActivitiesData,
  ListActivitiesResponse,
  ListChatSummariesData,
  ListChatSummariesResponse,
  ListChatToolCatalogData,
  ListChatToolCatalogResponse,
  ListCliAgentModelsData,
  ListCliAgentModelsResponse,
  ListCliAgentRunSummariesData,
  ListCliAgentRunSummariesResponse,
  ListCliAuthCachesData,
  UpdateCliAuthCacheData,
  UpdateCliAuthCacheResponse,
  ListCliAuthCachesResponse,
  ListCliCapabilityScorecardsData,
  ListCliCapabilityScorecardsResponse,
  CheckCliImageUpdatesData,
  CheckCliImageUpdatesResponse,
  CheckProjectTemplateUpdatesData,
  CheckProjectTemplateUpdatesResponse,
  ListCliImageVersionsData,
  ListCliImageVersionsResponse,
  StartCliImageUpdateData,
  StartCliImageUpdateResponse,
  ListConnectionAssignedItemsData,
  ListConnectionAssignedItemsResponse,
  ListConnectionNewItemsData,
  ListConnectionNewItemsResponse,
  ListCredentialCapturesData,
  ListCredentialCapturesResponse,
  ListDataSourcesData,
  ListDataSourcesResponse,
  ListDecidedCliAgentActionsData,
  ListDecidedCliAgentActionsResponse,
  ListEntitiesData,
  ListEntitiesResponse,
  ListFeatureRequestsData,
  ListFeatureRequestsResponse,
  ListGitCredentialsData,
  ListGitCredentialsResponse,
  ListGroupAgentTypesData,
  ListGroupAgentTypesResponse,
  ListGroupMcpServersData,
  ListGroupMcpServersResponse,
  ListGroupMcpServerStatusData,
  ListGroupMcpServerStatusResponse,
  ListGroupNotesData,
  ListGroupNotesResponse,
  SearchGroupFilesData,
  SearchGroupFilesResponse,
  ListLlmConfigsData,
  ListLlmConfigsResponse,
  ListOverseerAuthProvidersData,
  ListOverseerAuthProvidersResponse,
  ListPendingCliAgentActionsData,
  ListPendingCliAgentActionsResponse,
  ListProcessesData,
  ListProcessesResponse,
  ListProcessGroupRunsData,
  ListProcessGroupRunsResponse,
  ListProcessRunsData,
  ListProcessRunsResponse,
  ListProjectAgentTypesData,
  ListProjectAgentTypesResponse,
  ListProjectDataData,
  ListProjectDataResponse,
  ListProjectDataSubscriptionsData,
  ListProjectDataSubscriptionsResponse,
  ListProjectGroupStoriesData,
  ListProjectGroupStoriesResponse,
  ListProjectMcpServersData,
  ListProjectMcpServersResponse,
  ListProjectMcpServerStatusData,
  ListProjectMcpServerStatusResponse,
  ListProjectNotesData,
  ListProjectNotesResponse,
  ListProjectsData,
  ListProjectsGroupsData,
  ListProjectsGroupsResponse,
  ListProjectsResponse,
  ListProviderConnectionsData,
  ListReviewEvidenceData,
  ListReviewEvidenceResponse,
  ListProviderConnectionsResponse,
  MarkConnectionItemsSeenData,
  MarkConnectionItemsSeenResponse,
  ReadProviderOAuthSetupData,
  ReadProviderOAuthSetupResponse,
  ResolveReviewEvidenceData,
  ResolveReviewEvidenceResponse,
  SendChatWithCliData,
  SendChatWithCliResponse,
  SendCompletionWithToolsData,
  SendCompletionWithToolsResponse,
  StartCliAuthLoginData,
  StartCliAuthLoginResponse,
  StartGitCredentialGithubSignInData,
  StartGitCredentialGithubSignInResponse,
  StartOverseerGithubSignInData,
  StartOverseerGithubSignInResponse,
  StartRecordingSiteSignInData,
  StartRecordingSiteSignInResponse,
  ListSourceRecordsData,
  ListSourceRecordsResponse,
  ListStoriesData,
  ListStoriesResponse,
  ListStoryGroupStoriesData,
  ListStoryGroupStoriesResponse,
  ListTemplatesData,
  ListTemplatesResponse,
  ListTestConfigCandidatesData,
  ListTestConfigCandidatesResponse,
  ListTestsData,
  ListTestsResponse,
  ListToolsData,
  ListToolsResponse,
  ListRecordingSitesData,
  ListRecordingSitesResponse,
  ListSignInSessionsData,
  ListSignInSessionsResponse,
  StartProviderOAuthData,
  StartProviderOAuthResponse,
  ReadProviderSignInData,
  ReadProviderSignInResponse,
  DeleteProviderConnectionData,
  DeleteProviderConnectionResponse,
  CloseSignInSessionData,
  CloseSignInSessionResponse,
  SwitchSignInSessionAlternativeData,
  SwitchSignInSessionAlternativeResponse,
  AnswerSignInSessionData,
  AnswerSignInSessionResponse,
  SetSignInSessionReturnLinkData,
  SetSignInSessionReturnLinkResponse,
  HandOverSignInReturnData,
  HandOverSignInReturnResponse,
  ListWebSearchKeysData,
  ListWebSearchKeysResponse,
  GetProcessRunTestSessionData,
  GetProcessRunTestSessionResponse,
  StartProcessRunTestSessionData,
  StartProcessRunTestSessionResponse,
  StopProcessRunTestSessionData,
  StopProcessRunTestSessionResponse,
  OpenProcessRunTestSessionBrowserData,
  OpenProcessRunTestSessionBrowserResponse,
  OpenProcessRunChatData,
  OpenProcessRunChatResponse,
  ListRemoteBrowserSessionsData,
  ListRemoteBrowserSessionsResponse,
  OpenRemoteBrowserSessionData,
  AllowRemoteBrowserHostData,
  AllowRemoteBrowserHostResponse,
  StartRemoteBrowserRecordingData,
  StartRemoteBrowserRecordingResponse,
  StopRemoteBrowserRecordingData,
  StopRemoteBrowserRecordingResponse,
  OpenRemoteBrowserSessionResponse,
  CloseRemoteBrowserSessionData,
  CloseRemoteBrowserSessionResponse,
  SendRemoteBrowserInputData,
  SendRemoteBrowserInputResponse,
  ResizeRemoteBrowserData,
  ResizeRemoteBrowserResponse,
  PickRemoteBrowserElementData,
  PickRemoteBrowserElementResponse,
  MarkRemoteBrowserAreaData,
  MarkRemoteBrowserAreaResponse,
  GetChatAttachmentDigestData,
  CreateChatMediaUrlData,
  CreateChatMediaUrlResponse,
  GetChatAttachmentDigestResponse,
  GetChatVideoTimelineData,
  GetChatVideoTimelineResponse,
  KeepChatRecordingData,
  KeepChatRecordingResponse,
  UploadAnyChatAttachmentData,
  UploadAnyChatAttachmentResponse,
  UploadChatAttachmentData,
  UploadChatAttachmentResponse,
} from '../headless/api/generated/types.gen'
import type { ChatRecordingBody } from '../headless/utils/recorderTypes'
import type { TicketFeedbackData } from '../headless/utils/ticketFeedbackTypes'
import {
  FAKE_BACKEND_VERSION,
  FAKE_CHAT_ATTACHMENT_REFUSED,
  FAKE_CHAT_RECORDING_REFUSED_CODE,
  FAKE_PROCESS_STEP_KINDS,
  FAKE_SIGN_IN_REFUSED,
} from './fakeBackendConstants'
import type { FakeRoute, FakeRouteMethod, FakeRouteRequest } from './fakeBackendTypes'
import { fakeChatToolCatalog } from './fakeChatToolCatalog'
import {
  FAKE_CLI_AUTH_CACHES,
  FAKE_CLI_STATE,
  FAKE_DB_HEALTH,
  FAKE_DOCKER_DISK,
  FAKE_GIT_CREDENTIALS,
  FAKE_GROUP_NOTES,
  FAKE_GROUP_STORIES,
  FAKE_KNOWLEDGE_EVALUATION,
  FAKE_OVERSEER,
  FAKE_PROJECT_NOTES,
  FAKE_RECORDING_SITES,
  fakeCliSignIn,
  fakeGithubSignIn,
  fakeRecordingSignIn,
  FAKE_STORAGE_USAGE,
  FAKE_TEST_PATHS,
  FAKE_TESTS_RESULT,
  FAKE_WEB_SEARCH_KEYS,
  fakeProjectStorageUsage,
} from './fixtures/account'
import { GROUP_DATA, PROJECT_DATA } from './fixtures/agentTypes'
import {
  FAKE_VARIANT_PROCESS,
  FAKE_VARIANT_RUN_ID,
  fakeVariantEvidence,
  fakeVariantPreview,
  fakeVariantRun,
} from './fixtures/variantRun'
import { FAKE_CLI_RUN } from './fixtures/cliRuns'
import {
  FAKE_CHAT_SETTINGS,
  FAKE_CHATS,
  appendFakeChatMessages,
  fakeChatOf,
  fakeChatSummaryOf,
  findFakeChat,
} from './fixtures/chats'
import { FAKE_CONTEXT_READOUT } from './fixtures/chatContext'
import { PLAY_INDEX } from './fixtures/design'
import { FAKE_FEATURE_REQUESTS } from './fixtures/featureRequests'
import { FAKE_MANAGER_DEFAULTS } from './fixtures/managerDefaults'
import { FakeScopeMemories } from './FakeScopeMemories'
import { BRANCHES, DONE_GIT, fakeGitBundle, LOG } from './fixtures/git'
import { codeOnlyOverview } from './fixtures/knowledge'
import { FAKE_DATA_SUBSCRIPTIONS, FAKE_SOURCE_RECORDS, TASK_SOURCE } from './fixtures/liveData'
import {
  fakeGroupMcpServers,
  fakeGroupMcpServerStatus,
  fakeProjectMcpServers,
  fakeProjectMcpServerStatus,
} from './fixtures/mcpServers'
import { API_CONFIG, CLI_MODELS, FAKE_LLM_CONFIGS } from './fixtures/models'
import {
  FAKE_PROCESS_RUN_STATISTICS,
  FAKE_PROCESS_RUNS,
  FAKE_PROCESSES,
  fakeProcessRunsMatching,
} from './fixtures/processRuns'
import {
  FAKE_FORKED_FROM_TEMPLATE_ID,
  FAKE_FORKED_TEMPLATE_PROVENANCE_COMMIT,
  FAKE_FORKED_TEMPLATE_UPSTREAM_COMMIT,
  FAKE_GROUP_ID,
  FAKE_PROJECTS,
} from './fixtures/projects'
import { FAKE_GROUP_CONSTELLATION } from './fixtures/projectsGroups'
import { fakeGroupSearch } from './fixtures/groupMemberReads'
import { FAKE_REJECTED_PLAN_GROUP_STORY } from './fixtures/groupPlanRejected'
import {
  FAKE_GROUP_LAUNCH_PROCESSES,
  FAKE_GROUP_PROCESS_RUN_ID,
  fakeGroupLaunchForm,
  fakeGroupProcessRun,
  fakeGroupLegsRun,
  FAKE_GROUP_LEGS_RUN_ID,
  type FakeProcessLaunchBody,
} from './fixtures/groupProcessLaunch'
import { FAKE_EVIDENCE_NOT_FOUND } from './fixtures/resolvedEvidenceConstants'
import { fakeReviewEvidenceList } from './fixtures/reviewEvidence'
import {
  FAKE_RUN_THROUGH_RUN,
  FAKE_RUN_THROUGH_RUN_ID,
  fakeRunThroughEvidence,
} from './fixtures/runThroughRun'
import { fakeEvidenceTargetOf, fakeResolvedEvidence } from './fixtures/resolvedEvidence'
import { FAKE_AT } from './fixtures/stamps'
import { FAKE_STORIES_BY_PROJECT } from './fixtures/stories'
import { FAKE_TICKET_CONNECTION } from './fixtures/ticketConnections'
import { FakeRunThroughReview, type FakeRunThroughReviewAnswer } from './FakeRunThroughReview'
import { FakeBranchCleanUps } from './FakeBranchCleanUps'
import { FakeProjects } from './FakeProjects'
import { FakeProjectsGroups } from './FakeProjectsGroups'
import { FakeChatAttachments } from './FakeChatAttachments'
import { FakeDeployments } from './FakeDeployments'
import { FakeGoalLoops } from './FakeGoalLoops'
import { FakeGroupRuns } from './FakeGroupRuns'
import { FakeTicketInbox } from './FakeTicketInbox'
import { FakeProviderSignIns } from './FakeProviderSignIns'
import { FakeProviderBillingKeys } from './FakeProviderBillingKeys'
import { FakeBackendSocket } from './FakeBackendSocket'
import { FakeCliImages } from './FakeCliImages'
import { FakeRemoteBrowsers } from './FakeRemoteBrowsers'
import {
  FakeTestSessions,
  fakeRunChat,
  fakeRunChatKey,
  type FakeTestedRun,
} from './FakeTestSessions'
import { FakeSupervisors } from './FakeSupervisors'
import { FakeWorkQueues } from './FakeWorkQueues'
import { FAKE_WORK_QUEUE_REFUSED } from './fakeWorkQueueConstants'
import { FAKE_RUN_SLOTS } from './fixtures/workQueue'
import { fakeUsageView } from './fixtures/usage'
import { FAKE_BROWSER_LOCAL_ADDRESS_CODE, FAKE_BROWSER_REFUSED } from './fakeRemoteBrowserConstants'

const FAKE_JIRA_CLOUD_ID = '11111111-2222-4333-8444-555555555555'

type ContractData = { url: string }

/**
 * One route, typed by the operation it fakes: `TData['url']` holds it to the
 * contract's path and `TResponse` its answer to the contract's body, so a change
 * to the API fails here instead of drifting.
 */
const route =
  (method: FakeRouteMethod) =>
  <TData extends ContractData, TResponse>(
    path: TData['url'],
    answer: (request: FakeRouteRequest) => TResponse | Promise<TResponse>,
  ): FakeRoute => ({ method, path, answer })

const read = route('GET')
const readByPost = route('POST')
const write = route('POST')
const put = route('PUT')
const remove = route('DELETE')
const patch = route('PATCH')

const publicRead = <TData extends ContractData, TResponse>(
  path: TData['url'],
  answer: (request: FakeRouteRequest) => TResponse,
): FakeRoute => ({ method: 'GET', path, isPublic: true, answer })

function contextOf({ body, missing }: FakeRouteRequest): ChatContext {
  const { context } = (body ?? {}) as { context?: ChatContext }
  return context ?? missing('The request names no chat context.')
}

const HEALTH: HealthResponse = {
  status: 'ok',
  version: FAKE_BACKEND_VERSION,
  uptime: 0,
  sandbox: { docker: 'ok', images: {} },
  fd: { soft: 'unlimited', hard: 'unlimited' },
  libuv: { totalHandles: 0, activeHandles: 0, byType: {} },
  spawn: { transientRetryCount: 0, transientRetryGiveUpCount: 0 },
  sessionLane: {
    liveChildren: 0,
    peakLiveChildren: 0,
    totalSpawned: 0,
    maxLiveChildren: 0,
    ceilingRejections: 0,
    liveByLabel: {},
    peakByLabel: {},
  },
}

const STARTUP: HealthStartupResponse = {
  serving: true,
  ready: true,
  searchIndex: {
    state: 'ready',
    projectsDone: FAKE_PROJECTS.length,
    projectsTotal: FAKE_PROJECTS.length,
  },
  knowledgeMaps: {
    state: 'ready',
    projectsDone: FAKE_PROJECTS.length,
    projectsTotal: FAKE_PROJECTS.length,
    queued: 0,
    failed: [],
    refused: [],
  },
  legacyNotes: { state: 'done', stores: [] },
}

const NO_COSTS: Omit<GetCostsByChatResponse, 'chatKey'> = {
  totalCostUSD: 0,
  totalPromptTokens: 0,
  totalCompletionTokens: 0,
  totalCachedReadInputTokens: 0,
  breakdown: {},
}

/** Every read the clients make to reach their main screens. Nothing here writes. */
const READS: readonly FakeRoute[] = [
  publicRead<HealthData, HealthResponse>('/health', () => HEALTH),
  publicRead<HealthStartupData, HealthStartupResponse>('/health/startup', () => STARTUP),

  read<ListLlmConfigsData, ListLlmConfigsResponse>('/api/v1/llm-configs', () => FAKE_LLM_CONFIGS),
  read<GetActiveRunnerKindData, GetActiveRunnerKindResponse>('/api/v1/agent-runner/active', () => ({
    activeRunnerKind: 'api',
    activeLlmConfigId: API_CONFIG.id,
  })),
  read<GetActiveCliStateData, GetActiveCliStateResponse>(
    '/api/v1/cli-configs/active',
    () => FAKE_CLI_STATE,
  ),
  read<ListCliCapabilityScorecardsData, ListCliCapabilityScorecardsResponse>(
    '/api/v1/cli-runs/probe/capability',
    () => [],
  ),
  read<ListCliAgentModelsData, ListCliAgentModelsResponse>(
    '/api/v1/cli-runs/probe/models',
    ({ query }) => ({
      models: CLI_MODELS.filter((model) => model.cli === query.get('cli')),
      efforts: ['low', 'medium', 'high'],
    }),
  ),
  read<ListGitCredentialsData, ListGitCredentialsResponse>(
    '/api/v1/git-credentials',
    () => FAKE_GIT_CREDENTIALS,
  ),
  read<ListWebSearchKeysData, ListWebSearchKeysResponse>(
    '/api/v1/web-search-keys',
    () => FAKE_WEB_SEARCH_KEYS,
  ),
  read<ListRecordingSitesData, ListRecordingSitesResponse>('/api/v1/recording-sites', () => ({
    sites: FAKE_RECORDING_SITES,
  })),
  write<StartRecordingSiteSignInData, StartRecordingSiteSignInResponse>(
    '/api/v1/recording-sites/{siteId}/sign-in',
    ({ params, missing }) => {
      const site = FAKE_RECORDING_SITES.find((held) => held.id === params.siteId)
      return site
        ? { site: { ...site, signingIn: true }, session: fakeRecordingSignIn(site) }
        : missing(`No fake recording site '${params.siteId}'.`)
    },
  ),
  write<StartCliAuthLoginData, StartCliAuthLoginResponse>('/api/v1/cli-auth/login', ({ body }) => ({
    session: fakeCliSignIn(body as StartCliAuthLoginData['body']),
  })),
  write<StartGitCredentialGithubSignInData, StartGitCredentialGithubSignInResponse>(
    '/api/v1/git-credentials/github/sign-in',
    () => ({ session: fakeGithubSignIn('git-credential') }),
  ),
  write<StartOverseerGithubSignInData, StartOverseerGithubSignInResponse>(
    '/api/v1/overseer/github/sign-in',
    () => ({ session: fakeGithubSignIn('bootstrap') }),
  ),
  {
    method: 'GET',
    path: '/api/v1/provider-connections/jira-cloud-id',
    answer: () => ({ cloudId: FAKE_JIRA_CLOUD_ID }),
  },
  read<GetOverseerData, GetOverseerResponse>('/api/v1/overseer', () => FAKE_OVERSEER),
  read<ListOverseerAuthProvidersData, ListOverseerAuthProvidersResponse>(
    '/api/v1/overseer/auth-providers',
    () => ({ providers: ['github'], githubFlows: ['device'] }),
  ),
  read<GetProjectsGroupConstellationData, GetProjectsGroupConstellationResponse>(
    '/api/v1/projects-groups/{id}/constellation',
    ({ params, missing }) =>
      params.id === FAKE_GROUP_ID
        ? FAKE_GROUP_CONSTELLATION
        : missing(`No fake group '${params.id}'.`),
  ),
  read<ListGroupMcpServersData, ListGroupMcpServersResponse>(
    '/api/v1/projects-groups/{id}/mcp-servers',
    ({ params, missing }) =>
      fakeGroupMcpServers(params.id) ?? missing(`No fake group '${params.id}'.`),
  ),
  read<ListGroupMcpServerStatusData, ListGroupMcpServerStatusResponse>(
    '/api/v1/projects-groups/{id}/mcp-servers/status',
    ({ params, missing }) =>
      fakeGroupMcpServerStatus(params.id) ?? missing(`No fake group '${params.id}'.`),
  ),
  read<ListProjectMcpServersData, ListProjectMcpServersResponse>(
    '/api/v1/projects/{id}/mcp-servers',
    ({ params }) => fakeProjectMcpServers(params.id),
  ),
  read<ListProjectMcpServerStatusData, ListProjectMcpServerStatusResponse>(
    '/api/v1/projects/{id}/mcp-servers/status',
    ({ params }) => fakeProjectMcpServerStatus(params.id),
  ),
  read<ListTemplatesData, ListTemplatesResponse>('/api/v1/templates', () => ({
    templates: [
      {
        id: 'investment-planner',
        name: 'Investment Planner',
        description:
          'A working investment planner you sculpt into your own — calculator, holdings tracker, and personalised top picks.',
        repoUrl: 'https://github.com/cloudjubei/thefactory-templates-financialplanner',
        difficulty: 'intermediate',
        estimatedTime: '1-2 hours',
      },
      {
        id: 'car-finder',
        name: 'Car Finder',
        description:
          'A working car-buying helper you sculpt into your own — a needs profile, a shortlist, fit-score comparison, and LLM-researched recommendations.',
        repoUrl: 'https://github.com/cloudjubei/thefactory-templates-carfinder',
        difficulty: 'intermediate',
        estimatedTime: '1-2 hours',
      },
      {
        id: 'plastic-free',
        name: 'Plastic-Free',
        description:
          'A working plastic-free replacement finder you sculpt into your own — state a goal, get products whose materials are verified with proof, stack your own criteria, and see every rejection explained.',
        repoUrl: 'https://github.com/cloudjubei/thefactory-templates-plasticfree',
        difficulty: 'intermediate',
        estimatedTime: '1-2 hours',
      },
    ],
  })),
  // Settled pixels for a forked project: provenance behind the catalog tip →
  // "Template updates available". Other projects are not from a template.
  read<CheckProjectTemplateUpdatesData, CheckProjectTemplateUpdatesResponse>(
    '/api/v1/projects/{projectId}/template-updates',
    ({ params, missing }) => {
      const project = FAKE_PROJECTS.find((row) => row.id === params.projectId)
      if (!project) return missing(`No fake project '${params.projectId}'.`)
      const provenance = project.metadata?.templateProvenance
      if (!provenance) return { available: false, status: 'not-from-template' }
      if (params.projectId === FAKE_FORKED_FROM_TEMPLATE_ID) {
        return {
          available: true,
          status: 'updates-available',
          provenance: {
            templateId: provenance.templateId,
            commit: FAKE_FORKED_TEMPLATE_PROVENANCE_COMMIT,
          },
          upstreamCommit: FAKE_FORKED_TEMPLATE_UPSTREAM_COMMIT,
        }
      }
      return {
        available: false,
        status: 'up-to-date',
        provenance: {
          templateId: provenance.templateId,
          commit: provenance.commit,
        },
        upstreamCommit: provenance.commit,
      }
    },
  ),
  read<GetPricingData, GetPricingResponse>('/api/v1/pricing', () => ({
    updatedAt: FAKE_AT,
    prices: [],
  })),
  read<ListToolsData, ListToolsResponse>('/api/v1/tools', () => []),
  read<ListEntitiesData, ListEntitiesResponse>('/api/v1/entities', () => []),
  read<GetUserSettingData, GetUserSettingResponse>('/api/v1/settings/{key}', () => ({
    value: null,
  })),
  read<ListUncoveredSignInsData, ListUncoveredSignInsResponse>(
    '/api/v1/usage/uncovered-sign-ins',
    () => [],
  ),
  read<GetStorageUsageData, GetStorageUsageResponse>(
    '/api/v1/storage-usage',
    () => FAKE_STORAGE_USAGE,
  ),
  read<GetDbHealthData, GetDbHealthResponse>('/api/v1/db/health', () => FAKE_DB_HEALTH),
  read<GetDbDockerDiskData, GetDbDockerDiskResponse>(
    '/api/v1/db/docker/disk',
    () => FAKE_DOCKER_DISK,
  ),
  write<ClearDbDockerSpaceData, ClearDbDockerSpaceResponse>('/api/v1/db/docker/clear', () => ({
    freedBytes: FAKE_DOCKER_DISK.reclaimableBytes,
    disk: {
      ...FAKE_DOCKER_DISK,
      usedBytes: FAKE_DOCKER_DISK.usedBytes - FAKE_DOCKER_DISK.reclaimableBytes,
      reclaimableBytes: 0,
    },
  })),
  write<ResizeDbDockerDiskData, ResizeDbDockerDiskResponse>(
    '/api/v1/db/docker/resize',
    (request) => {
      const { sizeGb } = (request.body ?? {}) as Partial<ResizeDbDockerDiskData['body']>
      const range = FAKE_DOCKER_DISK.resize
      if (!range || !sizeGb || sizeGb <= range.currentGb || sizeGb > range.maxGb) {
        return request.invalid('A resize names a whole size above the current one.')
      }
      return {
        disk: {
          ...FAKE_DOCKER_DISK,
          allocatedBytes: sizeGb * 1_000_000_000,
          resize: { ...range, currentGb: sizeGb },
        },
      }
    },
  ),

  read<ListProjectGroupStoriesData, ListProjectGroupStoriesResponse>(
    '/api/v1/projects/{projectId}/group-stories',
    () => ({}),
  ),
  read<ListStoryGroupStoriesData, ListStoryGroupStoriesResponse>(
    '/api/v1/projects/{projectId}/stories/{storyId}/group-stories',
    () => [],
  ),
  read<GetAllFileStatsData, GetAllFileStatsResponse>(
    '/api/v1/projects/{projectId}/files/stats',
    () => [],
  ),
  read<GetGitBundleData, GetGitBundleResponse>(
    '/api/v1/projects/{projectId}/git/bundle',
    ({ query }) => fakeGitBundle(Number(query.get('maxCount') ?? LOG.length)),
  ),
  read<ListUnifiedGitBranchesData, ListUnifiedGitBranchesResponse>(
    '/api/v1/projects/{projectId}/git/branches/unified',
    () => ({ ...DONE_GIT, branches: BRANCHES }),
  ),
  read<GetGitLogData, GetGitLogResponse>('/api/v1/projects/{projectId}/git/log', () => ({
    commits: LOG,
  })),
  readByPost<GetGitLocalDiffData, GetGitLocalDiffResponse>(
    '/api/v1/projects/{projectId}/git/local-diff',
    () => [],
  ),
  read<GetLastTestsRunData, GetLastTestsRunResponse>(
    '/api/v1/projects/{projectId}/tests/last-run',
    () => FAKE_TESTS_RESULT,
  ),
  read<GetLastTestsCustomRunData, GetLastTestsCustomRunResponse>(
    '/api/v1/projects/{projectId}/tests/last-custom-run',
    () => null,
  ),
  read<GetLastCoverageData, GetLastCoverageResponse>(
    '/api/v1/projects/{projectId}/tests/last-coverage',
    () => null,
  ),
  read<ListTestsData, ListTestsResponse>(
    '/api/v1/projects/{projectId}/tests/list',
    () => FAKE_TEST_PATHS,
  ),
  read<ListTestConfigCandidatesData, ListTestConfigCandidatesResponse>(
    '/api/v1/projects/{projectId}/tests/config-candidates',
    () => [],
  ),
  read<ListProjectDataData, ListProjectDataResponse>('/api/v1/projects/{projectId}/data', () => []),
  read<ListActivitiesData, ListActivitiesResponse>(
    '/api/v1/projects/{projectId}/activities',
    () => ({ activities: [] }),
  ),
  read<ListProjectNotesData, ListProjectNotesResponse>(
    '/api/v1/projects/{projectId}/notes',
    ({ params }) => FAKE_PROJECT_NOTES.filter((note) => note.projectId === params.projectId),
  ),
  read<GetProjectKnowledgeOverviewData, GetProjectKnowledgeOverviewResponse>(
    '/api/v1/projects/{projectId}/knowledge/overview',
    () => ({ overview: codeOnlyOverview(), hasCheckout: true }),
  ),
  read<GetKnowledgeEvaluationSettingsData, GetKnowledgeEvaluationSettingsResponse>(
    '/api/v1/projects/{projectId}/knowledge-evaluation/settings',
    () => FAKE_KNOWLEDGE_EVALUATION,
  ),
  read<GetProjectDesignData, GetProjectDesignResponse>(
    '/api/v1/projects/{projectId}/design',
    () => PLAY_INDEX,
  ),
  read<GetDesignPlaygroundData, GetDesignPlaygroundResponse>(
    '/api/v1/projects/{projectId}/design/playground',
    () => ({ status: 'none' }),
  ),
  read<GetProjectStorageUsageData, GetProjectStorageUsageResponse>(
    '/api/v1/projects/{projectId}/storage-usage',
    ({ params }) => fakeProjectStorageUsage(params.projectId ?? ''),
  ),
  read<GetProjectDeviceAutomationData, GetProjectDeviceAutomationResponse>(
    '/api/v1/projects/{projectId}/device-automation',
    () => ({ enabled: false }),
  ),
  read<ListProjectAgentTypesData, ListProjectAgentTypesResponse>(
    '/api/v1/projects/{projectId}/agent-types',
    () => PROJECT_DATA,
  ),
  read<ListProjectDataSubscriptionsData, ListProjectDataSubscriptionsResponse>(
    '/api/v1/projects/{projectId}/live-data/subscriptions',
    ({ params }) => FAKE_DATA_SUBSCRIPTIONS.filter((sub) => sub.projectId === params.projectId),
  ),
  read<ListDataSourcesData, ListDataSourcesResponse>('/api/v1/live-data/sources', () => [
    TASK_SOURCE,
  ]),
  read<ListSourceRecordsData, ListSourceRecordsResponse>(
    '/api/v1/live-data/sources/{id}/records',
    () => FAKE_SOURCE_RECORDS,
  ),

  read<ListGroupNotesData, ListGroupNotesResponse>('/api/v1/groups/{groupId}/notes', ({ params }) =>
    FAKE_GROUP_NOTES.filter((note) => note.groupId === params.groupId),
  ),
  readByPost<SearchGroupFilesData, SearchGroupFilesResponse>(
    '/api/v1/groups/{groupId}/files/search',
    ({ params, body, missing, invalid }) => {
      const { query } = (body ?? {}) as { query?: unknown }
      if (typeof query !== 'string') return invalid('The search names no query.')
      return fakeGroupSearch(params.groupId ?? '', query) ?? missing(`No group ${params.groupId}.`)
    },
  ),
  read<ListGroupAgentTypesData, ListGroupAgentTypesResponse>(
    '/api/v1/groups/{groupId}/agent-types',
    () => GROUP_DATA,
  ),

  read<ListChatSummariesData, ListChatSummariesResponse>('/api/v1/chats/summaries', () =>
    FAKE_CHATS.map(fakeChatSummaryOf),
  ),
  read<GetChatsSettingsData, GetChatsSettingsResponse>(
    '/api/v1/chats/settings',
    () => FAKE_CHAT_SETTINGS,
  ),
  readByPost<GetChatContextReadoutData, GetChatContextReadoutResponse>(
    '/api/v1/chats/context-readout',
    () => FAKE_CONTEXT_READOUT,
  ),
  readByPost<CompactChatNowData, CompactChatNowResponse>('/api/v1/chats/compact-now', () => ({
    outcome: 'nothing-needed',
  })),
  readByPost<GetChatData, GetChatResponse>('/api/v1/chats/get', (request) =>
    fakeChatOf(contextOf(request)),
  ),
  write<AddChatMessagesData, AddChatMessagesResponse>('/api/v1/chats/messages', (request) => {
    const body = request.body as AddChatMessagesData['body']
    if (!body?.context || !body.messages?.length) {
      return request.invalid('A chat message names its context and at least one message.')
    }
    return appendFakeChatMessages(body.context, body.messages)
  }),
  write<SendCompletionWithToolsData, SendCompletionWithToolsResponse>(
    '/api/v1/completions/send-with-tools',
    () => ({ resultType: 'success', results: [] }),
  ),
  write<SendChatWithCliData, SendChatWithCliResponse>(
    '/api/v1/completions/send-chat-with-cli',
    (request) => {
      const body = request.body as SendChatWithCliData['body']
      if (!body?.chatContext || !body.message) {
        return request.invalid('A CLI send names its chat and its message.')
      }
      appendFakeChatMessages(body.chatContext, [body.message])
      return {}
    },
  ),
  readByPost<GetChatSummaryData, GetChatSummaryResponse>('/api/v1/chats/summary', (request) => {
    const context = contextOf(request)
    const chat = findFakeChat(context)
    return chat
      ? fakeChatSummaryOf(chat)
      : request.missing(`No fake chat for ${JSON.stringify(context)}.`)
  }),
  read<ListChatToolCatalogData, ListChatToolCatalogResponse>(
    '/api/v1/tools/chat-catalog',
    ({ query }) => fakeChatToolCatalog(Object.fromEntries(query)),
  ),
  read<GetCostsByChatData, GetCostsByChatResponse>('/api/v1/costs/{chatKey}', ({ params }) => ({
    ...NO_COSTS,
    chatKey: params.chatKey ?? '',
  })),
  read<GetChatTurnData, GetChatTurnResponse>('/api/v1/completions/turn', () => ({ active: false })),
  read<GetChatOpenChangesData, GetChatOpenChangesResponse>('/api/v1/chat-open-changes', () => ({
    openChanges: null,
  })),
  read<ListActionRulesData, ListActionRulesResponse>('/api/v1/action-rules', () => ({ rules: [] })),
  read<ListFeatureRequestsData, ListFeatureRequestsResponse>(
    '/api/v1/feature-requests',
    () => FAKE_FEATURE_REQUESTS,
  ),
  read<ListCredentialCapturesData, ListCredentialCapturesResponse>(
    '/api/v1/credential-captures',
    () => [],
  ),
  read<CountPendingCliAgentActionsByChatData, CountPendingCliAgentActionsByChatResponse>(
    '/api/v1/cli-runs/actions/pending-by-chat',
    () => ({ counts: {} }),
  ),
  read<ListPendingCliAgentActionsData, ListPendingCliAgentActionsResponse>(
    '/api/v1/cli-runs/actions',
    () => [],
  ),
  read<ListDecidedCliAgentActionsData, ListDecidedCliAgentActionsResponse>(
    '/api/v1/cli-runs/actions/decided',
    () => [],
  ),
  read<ListCliAgentRunSummariesData, ListCliAgentRunSummariesResponse>(
    '/api/v1/cli-runs/summaries',
    () => [],
  ),

  read<GetCliAgentRunData, GetCliAgentRunResponse>(
    '/api/v1/cli-runs/{runId}',
    ({ params, missing }) =>
      params.runId === FAKE_CLI_RUN.id
        ? FAKE_CLI_RUN
        : missing(`No fake CLI run '${params.runId}'.`),
  ),
  read<GetProcessRunStatisticsData, GetProcessRunStatisticsResponse>(
    '/api/v1/process-runs/statistics',
    () => FAKE_PROCESS_RUN_STATISTICS,
  ),
  {
    method: 'GET',
    path: '/api/v1/process-runs/{runId}/ticket-post',
    answer: () => ({ tickets: [] }),
  },
  read<GetProcessRunEvidenceData, GetProcessRunEvidenceResponse>(
    '/api/v1/process-runs/{runId}/evidence',
    ({ params }) =>
      params.runId === FAKE_VARIANT_RUN_ID
        ? fakeVariantEvidence('done')
        : params.runId === FAKE_RUN_THROUGH_RUN_ID
          ? fakeRunThroughEvidence()
          : { runId: params.runId ?? '', groups: [] },
  ),
  read<ListReviewEvidenceData, ListReviewEvidenceResponse>(
    '/api/v1/projects/{projectId}/review-evidence',
    ({ params, query, missing }) =>
      fakeReviewEvidenceList(params.projectId ?? '', query) ??
      missing(`No fake project '${params.projectId}'.`),
  ),
  read<ResolveReviewEvidenceData, ResolveReviewEvidenceResponse>(
    '/api/v1/review-evidence/resolve',
    ({ query, invalid, missing }) => {
      const reading = fakeEvidenceTargetOf(query)
      if (!reading.ok) return invalid(reading.error)
      const { projectId, evidenceId } = reading.target
      return (
        fakeResolvedEvidence(reading.target) ??
        missing(FAKE_EVIDENCE_NOT_FOUND(projectId, evidenceId))
      )
    },
  ),
  {
    method: 'GET',
    path: '/api/v1/process-runs/{runId}/integration-options',
    answer: () => ({
      title: 'Sign-up trial',
      commits: [],
      fastForward: true,
      identities: [],
      accounts: [],
      defaults: {},
      nothingToMerge: true,
    }),
  },
  readByPost<PreviewProcessRunData, PreviewProcessRunResponse>(
    '/api/v1/process-runs/preview',
    ({ body, missing }) => {
      const launch = (body ?? {}) as FakeProcessLaunchBody
      if (launch.scope?.kind !== 'group') return fakeVariantPreview() as PreviewProcessRunResponse
      return (
        fakeGroupLaunchForm(launch) ??
        missing(`No process '${launch.processId}' for group '${launch.scope.groupId}'.`)
      )
    },
  ),
  write<AttachProcessRunGroupStoryData, AttachProcessRunGroupStoryResponse>(
    '/api/v1/process-runs/{runId}/group-story',
    ({ params, body, missing, invalid }) => {
      if (params.runId !== FAKE_GROUP_LEGS_RUN_ID) return missing(`No fake run '${params.runId}'.`)
      const groupStoryId = (body as { groupStoryId?: string } | undefined)?.groupStoryId
      if (!FAKE_GROUP_STORIES.some((story) => story.id === groupStoryId)) {
        return invalid(`There is no group story ${groupStoryId} in this group.`)
      }
      return fakeGroupLegsRun(groupStoryId) as AttachProcessRunGroupStoryResponse
    },
  ),
  write<StartProcessRunData, StartProcessRunResponse>(
    '/api/v1/process-runs',
    ({ body, missing, invalid }) => {
      const launch = (body ?? {}) as FakeProcessLaunchBody
      if (launch.scope?.kind !== 'group')
        return fakeVariantRun('running') as StartProcessRunResponse
      const form =
        fakeGroupLaunchForm(launch) ??
        missing(`No process '${launch.processId}' for group '${launch.scope.groupId}'.`)
      return form.problem
        ? invalid(form.problem)
        : (fakeGroupProcessRun(launch.scope.groupId) as StartProcessRunResponse)
    },
  ),
  read<ListProcessesData, ListProcessesResponse>('/api/v1/processes', ({ query }) => [
    ...FAKE_PROCESSES,
    FAKE_VARIANT_PROCESS,
    ...(query.get('groupId') && !query.get('projectId') ? FAKE_GROUP_LAUNCH_PROCESSES : []),
  ]),
  read<GetProcessCapabilitiesData, GetProcessCapabilitiesResponse>(
    '/api/v1/processes/capabilities',
    () => ({ kinds: [...FAKE_PROCESS_STEP_KINDS], implemented: [...FAKE_PROCESS_STEP_KINDS] }),
  ),
  read<ListProcessGroupRunsData, ListProcessGroupRunsResponse>(
    '/api/v1/process-group-runs',
    () => [],
  ),
  read<{ url: '/api/v1/process-group-runs/{groupRunId}/ticket-feedback' }, TicketFeedbackData>(
    '/api/v1/process-group-runs/{groupRunId}/ticket-feedback',
    () => ({ items: [], problems: [] }),
  ),
  write<{ url: '/api/v1/process-group-runs/{groupRunId}/ticket-feedback/ask-for-changes' }, never>(
    '/api/v1/process-group-runs/{groupRunId}/ticket-feedback/ask-for-changes',
    ({ params, missing }) => missing(`No fake group run '${params.groupRunId}'.`),
  ),
]

/** The AWS sign-in through the generic sign-in session routes, and signing out, held by `signIns`. */
function providerSignInRoutes(signIns: FakeProviderSignIns): FakeRoute[] {
  return [
    read<ReadProviderOAuthSetupData, ReadProviderOAuthSetupResponse>(
      '/api/v1/provider-connections/oauth/setup',
      () => signIns.setup(),
    ),
    write<StartProviderOAuthData, StartProviderOAuthResponse>(
      '/api/v1/provider-connections/oauth/{provider}/start',
      ({ params, body, refuse }) =>
        signIns.start(
          params.provider ?? '',
          (body ?? {}) as Partial<StartProviderOAuthData['body']>,
          refuse,
        ),
    ),
    read<ReadProviderSignInData, ReadProviderSignInResponse>(
      '/api/v1/provider-connections/oauth/sign-ins/{signInId}',
      ({ params, missing }) =>
        signIns.read(params.signInId ?? '') ?? missing(`No fake sign-in '${params.signInId}'.`),
    ),
    remove<DeleteProviderConnectionData, DeleteProviderConnectionResponse>(
      '/api/v1/provider-connections/{id}',
      ({ params, missing }) => signIns.signOut(params.id ?? '', missing),
    ),
    read<ListSignInSessionsData, ListSignInSessionsResponse>('/api/v1/sign-in-sessions', () => ({
      sessions: signIns.sessions(),
    })),
    remove<CloseSignInSessionData, CloseSignInSessionResponse>(
      '/api/v1/sign-in-sessions/{sessionId}',
      ({ params, missing }) => signIns.close(params.sessionId ?? '', missing),
    ),
    write<SwitchSignInSessionAlternativeData, SwitchSignInSessionAlternativeResponse>(
      '/api/v1/sign-in-sessions/{sessionId}/alternative',
      ({ params, refuse, missing }) => signIns.alternative(params.sessionId ?? '', refuse, missing),
    ),
    write<AnswerSignInSessionData, AnswerSignInSessionResponse>(
      '/api/v1/sign-in-sessions/{sessionId}/answer',
      ({ params, body, refuse, missing }) =>
        signIns.answer(
          params.sessionId ?? '',
          String((body as { text?: unknown } | undefined)?.text ?? ''),
          refuse,
          missing,
        ),
    ),
    put<SetSignInSessionReturnLinkData, SetSignInSessionReturnLinkResponse>(
      '/api/v1/sign-in-sessions/{sessionId}/return-link',
      ({ params, body, refuse, missing }) =>
        signIns.returnLink(
          params.sessionId ?? '',
          String((body as { url?: unknown } | undefined)?.url ?? ''),
          refuse,
          missing,
        ),
    ),
    write<HandOverSignInReturnData, HandOverSignInReturnResponse>(
      '/api/v1/sign-in-returns',
      ({ body, refuse }) => {
        const address = String((body as { address?: unknown } | undefined)?.address ?? '')
        const outcome = signIns.returned(address)
        return outcome ? { outcome } : refuse(404, FAKE_SIGN_IN_REFUSED.noSignInForAddress)
      },
    ),
  ]
}

/** The ticket connection, its tickets, and marking them seen: the one write, held by `inbox`. */
function ticketRoutes(inbox: FakeTicketInbox, signIns: FakeProviderSignIns): FakeRoute[] {
  return [
    read<ListProviderConnectionsData, ListProviderConnectionsResponse>(
      '/api/v1/provider-connections',
      () => [FAKE_TICKET_CONNECTION, ...signIns.connections()],
    ),
    read<ListConnectionNewItemsData, ListConnectionNewItemsResponse>(
      '/api/v1/provider-connections/new-items',
      () => inbox.newItems(),
    ),
    read<ListConnectionAssignedItemsData, ListConnectionAssignedItemsResponse>(
      '/api/v1/provider-connections/{id}/assigned-items',
      ({ params, missing }) =>
        inbox.assigned(params.id ?? '') ?? missing(`No fake connection '${params.id}'.`),
    ),
    write<MarkConnectionItemsSeenData, MarkConnectionItemsSeenResponse>(
      '/api/v1/provider-connections/{id}/seen',
      ({ params, body, missing }) => {
        const { identityEpoch = '', items = [] } = (body ?? {}) as Partial<
          MarkConnectionItemsSeenData['body']
        >
        return (
          inbox.markSeen(params.id ?? '', identityEpoch, items) ??
          missing(`No fake connection '${params.id}' under identity '${identityEpoch}'.`)
        )
      },
    ),
  ]
}

/**
 * The run reads, the stories, and going over the run-through's issues: the
 * answers and the story finishing makes, held by `review`.
 */
function runThroughReviewRoutes(
  review: FakeRunThroughReview,
  goalLoops: FakeGoalLoops,
): FakeRoute[] {
  const storiesOf = (projectId: string | undefined) => [
    ...(FAKE_STORIES_BY_PROJECT[projectId ?? ''] ?? []),
    ...review.stories(projectId ?? ''),
  ]
  const answered = (
    result: FakeRunThroughReviewAnswer,
    { missing, invalid }: Pick<FakeRouteRequest, 'missing' | 'invalid'>,
  ): ProcessRun => {
    if (result.ok) return result.run
    return result.status === 404 ? missing(result.error) : invalid(result.error)
  }
  const isRunThrough = (runId: string | undefined, missing: FakeRouteRequest['missing']) => {
    if (runId !== FAKE_RUN_THROUGH_RUN_ID) missing(`No run-through issues in run '${runId}'.`)
  }
  return [
    read<ListStoriesData, ListStoriesResponse>(
      '/api/v1/projects/{projectId}/stories',
      ({ params }) => storiesOf(params.projectId),
    ),
    read<GetStoriesOrderData, GetStoriesOrderResponse>(
      '/api/v1/projects/{projectId}/stories/order',
      ({ params }) => storiesOf(params.projectId).map((story) => story.id),
    ),
    read<GetStoryData, GetStoryResponse>(
      '/api/v1/projects/{projectId}/stories/{storyId}',
      ({ params, missing }) =>
        storiesOf(params.projectId).find((story) => story.id === params.storyId) ??
        missing(`No fake story '${params.storyId}' in '${params.projectId}'.`),
    ),
    read<GetProcessRunData, GetProcessRunResponse>(
      '/api/v1/process-runs/{runId}',
      ({ params, missing }) =>
        ((params.runId === FAKE_VARIANT_RUN_ID ? fakeVariantRun('done') : undefined) ??
          (params.runId === FAKE_RUN_THROUGH_RUN_ID ? review.run() : undefined) ??
          (params.runId === FAKE_GROUP_PROCESS_RUN_ID ? fakeGroupProcessRun() : undefined) ??
          (params.runId === FAKE_GROUP_LEGS_RUN_ID ? fakeGroupLegsRun() : undefined) ??
          FAKE_PROCESS_RUNS.find((run) => run.id === params.runId) ??
          [goalLoops.run()].find((run) => run?.id === params.runId) ??
          missing(`No fake run '${params.runId}'`)) as GetProcessRunResponse,
    ),
    write<AnswerRunThroughIssueData, AnswerRunThroughIssueResponse>(
      '/api/v1/process-runs/{runId}/issues/{issueId}/answer',
      (request) => {
        isRunThrough(request.params.runId, request.missing)
        return answered(
          review.answer(request.params.issueId ?? '', request.body),
          request,
        ) as AnswerRunThroughIssueResponse
      },
    ),
    write<FinishRunThroughIssueReviewData, FinishRunThroughIssueReviewResponse>(
      '/api/v1/process-runs/{runId}/issues/finish',
      (request) => {
        isRunThrough(request.params.runId, request.missing)
        return answered(review.finish(), request) as FinishRunThroughIssueReviewResponse
      },
    ),
  ]
}

type DeploymentStepBody = { stepId: string; sha: string }

/**
 * Deployments, written by hand as the SDK is until it is generated from these
 * routes: each answer the shape the backend's routes send.
 */
function groupRunRoutes(fake: FakeGroupRuns): FakeRoute[] {
  return [
    {
      method: 'GET',
      path: '/api/v1/process-group-runs/{groupRunId}',
      answer: ({ params, missing }) =>
        fake.run(params.groupRunId ?? '') ?? missing('Group run not found.'),
    },
    {
      method: 'GET',
      path: '/api/v1/process-group-runs/{groupRunId}/plan',
      answer: ({ params, missing }) =>
        fake.plan(params.groupRunId ?? '') ?? missing('The group run is not planning.'),
    },
    {
      method: 'POST',
      path: '/api/v1/process-group-runs/{groupRunId}/plan/dismiss',
      answer: ({ params, refuse }) => fake.dismissPlan(params.groupRunId ?? '', refuse),
    },
    {
      method: 'GET',
      path: '/api/v1/groups/{groupId}/group-stories',
      answer: ({ params }) =>
        fake.groupStories(
          [...FAKE_GROUP_STORIES, FAKE_REJECTED_PLAN_GROUP_STORY].filter(
            (story) => story.groupId === params.groupId,
          ),
        ),
    },
    {
      method: 'POST',
      path: '/api/v1/process-group-runs/{groupRunId}/plan',
      answer: ({ params, body, refuse }) =>
        fake.decide(
          params.groupRunId ?? '',
          body as { choice: string; newProjects?: ProcessGroupNewProjectPublishing[] },
          refuse,
        ),
    },
    {
      method: 'POST',
      path: '/api/v1/process-group-runs/{groupRunId}/resume',
      answer: ({ params, body, refuse }) =>
        fake.resume(params.groupRunId ?? '', body as ProcessGroupResumeInput, refuse),
    },
  ]
}

/** A project's goal loop, the person's actions on it, its changes and its rounds' runs. */
function goalLoopRoutes(loops: FakeGoalLoops): FakeRoute[] {
  return [
    read<GetGoalLoopData, GetGoalLoopResponse>(
      '/api/v1/projects/{projectId}/goal-loop',
      ({ params, refuse }) => loops.read(params.projectId ?? '', refuse),
    ),
    write<StartGoalLoopData, StartGoalLoopResponse>('/api/v1/goal-loops', ({ body, refuse }) =>
      loops.start(body as StartGoalLoopData['body'], refuse),
    ),
    write<StopGoalLoopData, StopGoalLoopResponse>(
      '/api/v1/goal-loops/{loopId}/stop',
      ({ params, refuse }) => loops.stop(params.loopId ?? '', refuse),
    ),
    write<ReviveGoalLoopData, ReviveGoalLoopResponse>(
      '/api/v1/goal-loops/{loopId}/revive',
      ({ params, refuse }) => loops.revive(params.loopId ?? '', refuse),
    ),
    write<GoOnGoalLoopData, GoOnGoalLoopResponse>(
      '/api/v1/goal-loops/{loopId}/go-on',
      ({ params, refuse }) => loops.goOn(params.loopId ?? '', refuse),
    ),
    write<NoteGoalLoopLookedData, NoteGoalLoopLookedResponse>(
      '/api/v1/goal-loops/{loopId}/look',
      ({ params, refuse }) => loops.look(params.loopId ?? '', refuse),
    ),
    write<RaiseGoalLoopBudgetData, RaiseGoalLoopBudgetResponse>(
      '/api/v1/goal-loops/{loopId}/budget',
      ({ params, body, refuse }) =>
        loops.raise(params.loopId ?? '', body as RaiseGoalLoopBudgetData['body'], refuse),
    ),
    write<SetGoalLoopAgentsData, SetGoalLoopAgentsResponse>(
      '/api/v1/goal-loops/{loopId}/agents',
      ({ params, body, refuse }) =>
        loops.setAgents(params.loopId ?? '', body as SetGoalLoopAgentsData['body'], refuse),
    ),
    write<TryGoalLoopAgentAgainData, TryGoalLoopAgentAgainResponse>(
      '/api/v1/goal-loops/{loopId}/agents/try-again',
      ({ params, body, refuse }) =>
        loops.tryAgain(params.loopId ?? '', body as TryGoalLoopAgentAgainData['body'], refuse),
    ),
    write<SignOffGoalLoopData, SignOffGoalLoopResponse>(
      '/api/v1/goal-loops/{loopId}/sign-off',
      ({ params, body, refuse }) =>
        loops.signOff(params.loopId ?? '', body as SignOffGoalLoopData['body'], refuse),
    ),
    {
      method: 'GET',
      path: '/api/v1/fake/goal-loop-scene',
      answer: () => loops.scenes(),
    },
    {
      method: 'POST',
      path: '/api/v1/fake/goal-loop-scene',
      answer: ({ body, refuse }) =>
        loops.show((body as { scene?: unknown } | undefined)?.scene, refuse),
    },
    readByPost<GetGitBranchDiffSummaryData, GetGitBranchDiffSummaryResponse>(
      '/api/v1/projects/{projectId}/git/diff-summary',
      ({ body, missing }) => {
        const refs = body as GetGitBranchDiffSummaryData['body']
        return (
          loops.diff(refs) ?? missing(`No fake change between ${refs.baseRef} and ${refs.headRef}.`)
        )
      },
    ),
    // Fixtures are the tools' ProcessRun. The generated client is behind that type
    // (escalation reasons the tools already have), so the boundary asserts it.
    read<ListProcessRunsData, ListProcessRunsResponse>('/api/v1/process-runs', ({ query }) => {
      const round = loops.run()
      return fakeProcessRunsMatching(
        query,
        round ? [...FAKE_PROCESS_RUNS, round] : FAKE_PROCESS_RUNS,
      ) as ListProcessRunsResponse
    }),
  ]
}

function deploymentRoutes(fake: FakeDeployments): FakeRoute[] {
  const step = (body: unknown) => body as DeploymentStepBody
  return [
    {
      method: 'GET',
      path: '/api/v1/projects/{id}/deployment-recipe',
      answer: ({ params }) => fake.recipe(params.id ?? ''),
    },
    {
      method: 'PUT',
      path: '/api/v1/projects/{id}/deployment-recipe',
      answer: ({ params, body, refuse }) =>
        fake.saveRecipe(params.id ?? '', (body as { steps: DeploymentStep[] }).steps ?? [], refuse),
    },
    {
      method: 'GET',
      path: '/api/v1/projects/{projectId}/deployment-package',
      answer: ({ params }) => fake.package(params.projectId ?? ''),
    },
    {
      method: 'GET',
      path: '/api/v1/projects/{id}/deployments',
      answer: ({ params }) => fake.runs(params.id ?? ''),
    },
    {
      method: 'POST',
      path: '/api/v1/projects/{id}/deployments',
      answer: ({ params, body, refuse }) =>
        fake.start(
          params.id ?? '',
          body as {
            skipStepIds?: string[]
            groupRunId?: string
            version?: string
            dryRun?: boolean
          },
          refuse,
        ),
    },
    {
      method: 'POST',
      path: '/api/v1/projects/{id}/deployments/sign-in-check',
      answer: ({ params, body }) =>
        fake.signInNeed([{ projectId: params.id ?? '', ...(body as { skipStepIds?: string[] }) }]),
    },
    {
      method: 'POST',
      path: '/api/v1/groups/{id}/deployments/sign-in-check',
      answer: ({ body }) =>
        fake.signInNeed(
          (body as { projects?: Array<{ projectId: string; skipStepIds?: string[] }> }).projects ??
            [],
        ),
    },
    {
      method: 'GET',
      path: '/api/v1/deployments/{runId}',
      answer: ({ params, missing }) =>
        fake.run(params.runId ?? '') ?? missing('No deployment with that id.'),
    },
    {
      method: 'GET',
      path: '/api/v1/deployments/{runId}/steps/{stepId}/log',
      answer: ({ params, query, missing }) =>
        fake.log(
          params.runId ?? '',
          params.stepId ?? '',
          Number(query.get('attempt')) || undefined,
        ) ?? missing('No deployment with that id.'),
    },
    {
      method: 'POST',
      path: '/api/v1/deployments/{runId}/steps/{stepId}/outputs/reveal',
      answer: ({ params, body, missing }) =>
        fake.revealOutput(
          params.runId ?? '',
          params.stepId ?? '',
          (body as { path?: string }).path ?? '',
        ) ?? missing('That file is not one this step built.'),
    },
    {
      method: 'POST',
      path: '/api/v1/deployments/{runId}/version',
      answer: ({ params, body, refuse }) =>
        fake.answerVersion(
          params.runId ?? '',
          body as { stepId: string; versions?: Array<{ label: string; version: string }> },
          refuse,
        ),
    },
    {
      method: 'POST',
      path: '/api/v1/deployments/{runId}/confirm',
      answer: ({ params, body, refuse }) => fake.confirm(params.runId ?? '', step(body), refuse),
    },
    {
      method: 'POST',
      path: '/api/v1/deployments/{runId}/retry',
      answer: ({ params, body, refuse }) => fake.retry(params.runId ?? '', step(body), refuse),
    },
    {
      method: 'POST',
      path: '/api/v1/deployments/{runId}/skip',
      answer: ({ params, body, refuse }) => fake.skip(params.runId ?? '', step(body), refuse),
    },
    {
      method: 'POST',
      path: '/api/v1/deployments/{runId}/stop',
      answer: ({ params, refuse }) => fake.stop(params.runId ?? '', refuse),
    },
    {
      method: 'GET',
      path: '/api/v1/groups/{id}/deployments',
      answer: ({ params }) => fake.groupRuns(params.id ?? ''),
    },
    {
      method: 'POST',
      path: '/api/v1/groups/{id}/deployments',
      answer: ({ params, body, refuse }) =>
        fake.startGroup(
          params.id ?? '',
          body as { projects: Array<{ projectId: string; skipStepIds?: string[] }> },
          refuse,
        ),
    },
    {
      method: 'GET',
      path: '/api/v1/deployment-group-runs/{id}',
      answer: ({ params, missing }) =>
        fake.groupRun(params.id ?? '') ?? missing('No deployment with that id.'),
    },
  ]
}

/**
 * The browsers beside the chats: each route names its chat in the `context` query, and a browser
 * that is not beside that chat is not found.
 */
function remoteBrowserRoutes(browsers: FakeRemoteBrowsers): FakeRoute[] {
  const chat = ({ query, invalid }: FakeRouteRequest) => {
    const context = query.get('context')
    return browsers.namesChat(context) ? context : invalid(FAKE_BROWSER_REFUSED.noContext)
  }
  const found = <T>(answer: T | undefined, { params, missing }: FakeRouteRequest): T =>
    answer ?? missing(FAKE_BROWSER_REFUSED.noSession(params.sessionId ?? ''))
  const session = (request: FakeRouteRequest) => ({
    projectId: request.params.projectId ?? '',
    context: chat(request),
    sessionId: request.params.sessionId ?? '',
  })
  return [
    read<ListRemoteBrowserSessionsData, ListRemoteBrowserSessionsResponse>(
      '/api/v1/projects/{projectId}/remote-browser/sessions',
      (request) => browsers.list(request.params.projectId ?? '', chat(request)) ?? [],
    ),
    write<OpenRemoteBrowserSessionData, OpenRemoteBrowserSessionResponse>(
      '/api/v1/projects/{projectId}/remote-browser/sessions',
      (request) => {
        const body = request.body as OpenRemoteBrowserSessionData['body']
        const host = browsers.refusedHost(chat(request), body.url)
        if (host)
          request.refuse(400, FAKE_BROWSER_REFUSED.localAddress(host), {
            code: FAKE_BROWSER_LOCAL_ADDRESS_CODE,
            host,
          })
        return found(browsers.open(request.params.projectId ?? '', chat(request), body), request)
      },
    ),
    write<AllowRemoteBrowserHostData, AllowRemoteBrowserHostResponse>(
      '/api/v1/projects/{projectId}/remote-browser/allowed-hosts',
      (request) => {
        const { host } = request.body as AllowRemoteBrowserHostData['body']
        return (
          browsers.allowHost(chat(request), host) ?? request.invalid(FAKE_BROWSER_REFUSED.noContext)
        )
      },
    ),
    write<StartRemoteBrowserRecordingData, StartRemoteBrowserRecordingResponse>(
      '/api/v1/projects/{projectId}/remote-browser/sessions/{sessionId}/recording/start',
      (request) => {
        const { projectId, context, sessionId } = session(request)
        const started = browsers.startRecording(projectId, context, sessionId)
        return started === null
          ? request.refuse(409, FAKE_BROWSER_REFUSED.recording)
          : found(started, request)
      },
    ),
    write<StopRemoteBrowserRecordingData, StopRemoteBrowserRecordingResponse>(
      '/api/v1/projects/{projectId}/remote-browser/sessions/{sessionId}/recording/stop',
      (request) => {
        const { projectId, context, sessionId } = session(request)
        return (
          browsers.stopRecording(projectId, context, sessionId) ??
          request.refuse(404, FAKE_BROWSER_REFUSED.notRecording)
        )
      },
    ),
    remove<CloseRemoteBrowserSessionData, CloseRemoteBrowserSessionResponse>(
      '/api/v1/projects/{projectId}/remote-browser/sessions/{sessionId}',
      (request) => {
        const { projectId, context, sessionId } = session(request)
        return found(browsers.close(projectId, context, sessionId), request)
      },
    ),
    write<SendRemoteBrowserInputData, SendRemoteBrowserInputResponse>(
      '/api/v1/projects/{projectId}/remote-browser/sessions/{sessionId}/input',
      (request) => {
        const { projectId, context, sessionId } = session(request)
        return found(browsers.input(projectId, context, sessionId), request)
      },
    ),
    write<ResizeRemoteBrowserData, ResizeRemoteBrowserResponse>(
      '/api/v1/projects/{projectId}/remote-browser/sessions/{sessionId}/resize',
      (request) => {
        const { projectId, context, sessionId } = session(request)
        const viewport = request.body as ResizeRemoteBrowserData['body']
        return found(browsers.resize(projectId, context, sessionId, viewport), request)
      },
    ),
    write<PickRemoteBrowserElementData, PickRemoteBrowserElementResponse>(
      '/api/v1/projects/{projectId}/remote-browser/sessions/{sessionId}/pick',
      (request) => {
        const { projectId, context, sessionId } = session(request)
        const point = request.body as PickRemoteBrowserElementData['body']
        return found(browsers.pick(projectId, context, sessionId, point), request)
      },
    ),
    write<MarkRemoteBrowserAreaData, MarkRemoteBrowserAreaResponse>(
      '/api/v1/projects/{projectId}/remote-browser/sessions/{sessionId}/mark',
      (request) => {
        const { projectId, context, sessionId } = session(request)
        const box = request.body as MarkRemoteBrowserAreaData['body']
        return found(browsers.mark(projectId, context, sessionId, box), request)
      },
    ),
  ]
}

const TESTED_RUNS: readonly FakeTestedRun[] = [FAKE_RUN_THROUGH_RUN, ...FAKE_PROCESS_RUNS].flatMap(
  ({ id, projectId }) => (projectId ? [{ id, projectId }] : []),
)

/** A run's test at its sign-off, and the chat its page opens beside. */
function testSessionRoutes(sessions: FakeTestSessions): FakeRoute[] {
  const run = ({ params, missing }: FakeRouteRequest): FakeTestedRun =>
    TESTED_RUNS.find(({ id }) => id === params.runId) ?? missing(`No fake run '${params.runId}'`)
  return [
    read<GetProcessRunTestSessionData, GetProcessRunTestSessionResponse>(
      '/api/v1/process-runs/{runId}/test-session',
      (request) => sessions.read(run(request)),
    ),
    write<StartProcessRunTestSessionData, StartProcessRunTestSessionResponse>(
      '/api/v1/process-runs/{runId}/test-session/start',
      (request) => sessions.start(run(request)),
    ),
    write<StopProcessRunTestSessionData, StopProcessRunTestSessionResponse>(
      '/api/v1/process-runs/{runId}/test-session/stop',
      (request) => sessions.stop(run(request)),
    ),
    write<OpenProcessRunTestSessionBrowserData, OpenProcessRunTestSessionBrowserResponse>(
      '/api/v1/process-runs/{runId}/test-session/browser',
      (request) => {
        const opened = sessions.open(run(request))
        return 'refused' in opened ? request.refuse(409, opened.refused) : opened
      },
    ),
    write<OpenProcessRunChatData, OpenProcessRunChatResponse>(
      '/api/v1/process-runs/{runId}/chat',
      (request) => {
        const context = fakeRunChat(run(request))
        return { chatContextId: fakeRunChatKey(context), context }
      },
    ),
  ]
}

const projectScope = ({ params }: FakeRouteRequest): WorkQueueScope => ({
  kind: 'project',
  projectId: params.projectId ?? '',
})

const groupScope = ({ params }: FakeRouteRequest): WorkQueueScope => ({
  kind: 'group',
  groupId: params.groupId ?? '',
})

const overseerScope = (): WorkQueueScope => ({ kind: 'overseer' })

function queueEntryOf({ body, invalid }: FakeRouteRequest): WorkQueueEntry {
  const { entry } = (body ?? {}) as { entry?: WorkQueueEntry }
  return entry ?? invalid(FAKE_WORK_QUEUE_REFUSED.noEntry)
}

function queueIndexOf({ body }: FakeRouteRequest): number | undefined {
  const { index } = (body ?? {}) as { index?: unknown }
  return typeof index === 'number' ? index : undefined
}

function queryContextOf({ query, refuse }: FakeRouteRequest): ChatContext {
  try {
    const context = JSON.parse(query.get('context') ?? '') as unknown
    if (
      context &&
      typeof context === 'object' &&
      !Array.isArray(context) &&
      typeof (context as { type?: unknown }).type === 'string'
    ) {
      return context as ChatContext
    }
  } catch {
    return refuse(400, FAKE_CHAT_ATTACHMENT_REFUSED.badContext)
  }
  return refuse(400, FAKE_CHAT_ATTACHMENT_REFUSED.badContext)
}

const bytesOf = (body: unknown): Uint8Array | undefined =>
  body instanceof Uint8Array ? body : undefined

/**
 * A chat's files and recordings: an upload kept in the chat's folder, a project
 * chat's on its project, a recording beside its clip, and each kept video's
 * digest and timeline, all held by `attachments`.
 */
function chatAttachmentRoutes(attachments: FakeChatAttachments): FakeRoute[] {
  return [
    write<UploadAnyChatAttachmentData, UploadAnyChatAttachmentResponse>(
      '/api/v1/chat-attachments',
      (request) =>
        attachments.keepFile(
          queryContextOf(request),
          request.query.get('name') ?? '',
          bytesOf(request.body),
          request.refuse,
        ),
    ),
    write<UploadChatAttachmentData, UploadChatAttachmentResponse>(
      '/api/v1/projects/{projectId}/chat-attachments',
      (request) => {
        const context = queryContextOf(request)
        const projectId = request.params.projectId ?? ''
        if (context.projectId !== projectId) {
          return request.refuse(400, FAKE_CHAT_ATTACHMENT_REFUSED.notProjectChat(projectId))
        }
        return attachments.keepFile(
          context,
          request.query.get('name') ?? '',
          bytesOf(request.body),
          request.refuse,
        )
      },
    ),
    write<KeepChatRecordingData, KeepChatRecordingResponse>('/api/v1/chat-recordings', (request) =>
      attachments.keepRecording(
        queryContextOf(request),
        request.body as ChatRecordingBody,
        (status, message) =>
          request.refuse(status, message, { code: FAKE_CHAT_RECORDING_REFUSED_CODE }),
      ),
    ),
    write<CreateChatMediaUrlData, CreateChatMediaUrlResponse>(
      '/api/v1/chat-attachments/media-url',
      (request) => {
        const { context, path } = request.body as CreateChatMediaUrlData['body']
        return attachments.mediaUrl(context, path, request.refuse)
      },
    ),
    read<GetChatAttachmentDigestData, GetChatAttachmentDigestResponse>(
      '/api/v1/chat-attachments/digest',
      (request) =>
        attachments.digest(
          queryContextOf(request),
          request.query.get('path') ?? '',
          request.refuse,
        ),
    ),
    read<GetChatVideoTimelineData, GetChatVideoTimelineResponse>(
      '/api/v1/chat-attachments/timeline',
      (request) =>
        attachments.timeline(
          queryContextOf(request),
          request.query.get('path') ?? '',
          request.refuse,
        ),
    ),
  ]
}

/**
 * Each scope's work queue — a project's, a group's, the Overseer's — read with
 * its states, titles, places and the work it may add, and changed by add, move
 * and remove, all held by `queues`.
 */
function workQueueRoutes(queues: FakeWorkQueues): FakeRoute[] {
  const answers = (scopeOf: (request: FakeRouteRequest) => WorkQueueScope) => ({
    read: (request: FakeRouteRequest) => queues.read(scopeOf(request), request.refuse),
    add: (request: FakeRouteRequest) =>
      queues.add(scopeOf(request), queueEntryOf(request), queueIndexOf(request), request.refuse),
    move: (request: FakeRouteRequest) =>
      queues.move(
        scopeOf(request),
        queueEntryOf(request),
        queueIndexOf(request) ?? request.invalid(FAKE_WORK_QUEUE_REFUSED.noIndex),
        request.refuse,
      ),
    remove: (request: FakeRouteRequest) =>
      queues.remove(scopeOf(request), queueEntryOf(request), request.refuse),
  })
  const project = answers(projectScope)
  const group = answers(groupScope)
  const overseer = answers(overseerScope)
  return [
    read<GetProjectQueueData, GetProjectQueueResponse>(
      '/api/v1/projects/{projectId}/queue',
      project.read,
    ),
    write<AddToProjectQueueData, AddToProjectQueueResponse>(
      '/api/v1/projects/{projectId}/queue',
      project.add,
    ),
    patch<MoveInProjectQueueData, MoveInProjectQueueResponse>(
      '/api/v1/projects/{projectId}/queue',
      project.move,
    ),
    remove<RemoveFromProjectQueueData, RemoveFromProjectQueueResponse>(
      '/api/v1/projects/{projectId}/queue',
      project.remove,
    ),
    read<GetGroupQueueData, GetGroupQueueResponse>('/api/v1/groups/{groupId}/queue', group.read),
    write<AddToGroupQueueData, AddToGroupQueueResponse>(
      '/api/v1/groups/{groupId}/queue',
      group.add,
    ),
    patch<MoveInGroupQueueData, MoveInGroupQueueResponse>(
      '/api/v1/groups/{groupId}/queue',
      group.move,
    ),
    remove<RemoveFromGroupQueueData, RemoveFromGroupQueueResponse>(
      '/api/v1/groups/{groupId}/queue',
      group.remove,
    ),
    read<GetOverseerQueueData, GetOverseerQueueResponse>('/api/v1/queue', overseer.read),
    write<AddToOverseerQueueData, AddToOverseerQueueResponse>('/api/v1/queue', overseer.add),
    patch<MoveInOverseerQueueData, MoveInOverseerQueueResponse>('/api/v1/queue', overseer.move),
    remove<RemoveFromOverseerQueueData, RemoveFromOverseerQueueResponse>(
      '/api/v1/queue',
      overseer.remove,
    ),
    read<GetProcessRunSlotsData, GetProcessRunSlotsResponse>(
      '/api/v1/process-runs/slots',
      () => FAKE_RUN_SLOTS,
    ),
    read<GetProjectManagerDefaultsData, GetProjectManagerDefaultsResponse>(
      '/api/v1/projects/{projectId}/manager-defaults',
      (request) => managerDefaultsOf(projectScope(request)),
    ),
    read<GetGroupManagerDefaultsData, GetGroupManagerDefaultsResponse>(
      '/api/v1/groups/{groupId}/manager-defaults',
      (request) => managerDefaultsOf(groupScope(request)),
    ),
    read<GetOverseerManagerDefaultsData, GetOverseerManagerDefaultsResponse>(
      '/api/v1/manager-defaults',
      () => managerDefaultsOf(overseerScope()),
    ),
  ]
}

/** A scope's manager defaults as the fake holds them: none of its own, the built-in ones in effect. */
function managerDefaultsOf(scope: WorkQueueScope): GetOverseerManagerDefaultsResponse {
  return { scope, defaults: {}, effective: FAKE_MANAGER_DEFAULTS }
}

function supervisorRoutes(supervisors: FakeSupervisors): FakeRoute[] {
  const change = ({ body }: FakeRouteRequest) => (body ?? {}) as SetOverseerSupervisorData['body']
  return [
    read<GetProjectSupervisorData, GetProjectSupervisorResponse>(
      '/api/v1/projects/{projectId}/supervisor',
      (request) => supervisors.read(projectScope(request), request.refuse),
    ),
    put<SetProjectSupervisorData, SetProjectSupervisorResponse>(
      '/api/v1/projects/{projectId}/supervisor',
      (request) => supervisors.set(projectScope(request), change(request), request.refuse),
    ),
    read<GetGroupSupervisorData, GetGroupSupervisorResponse>(
      '/api/v1/groups/{groupId}/supervisor',
      (request) => supervisors.read(groupScope(request), request.refuse),
    ),
    put<SetGroupSupervisorData, SetGroupSupervisorResponse>(
      '/api/v1/groups/{groupId}/supervisor',
      (request) => supervisors.set(groupScope(request), change(request), request.refuse),
    ),
    write<UndoProjectSupervisorActionData, UndoProjectSupervisorActionResponse>(
      '/api/v1/projects/{projectId}/supervisor/actions/{actionId}/undo',
      (request) =>
        supervisors.undo(projectScope(request), request.params.actionId ?? '', request.refuse),
    ),
    write<UndoGroupSupervisorActionData, UndoGroupSupervisorActionResponse>(
      '/api/v1/groups/{groupId}/supervisor/actions/{actionId}/undo',
      (request) =>
        supervisors.undo(groupScope(request), request.params.actionId ?? '', request.refuse),
    ),
    read<GetOverseerSupervisorData, GetOverseerSupervisorResponse>(
      '/api/v1/supervisor',
      (request) => supervisors.read(overseerScope(), request.refuse),
    ),
    put<SetOverseerSupervisorData, SetOverseerSupervisorResponse>('/api/v1/supervisor', (request) =>
      supervisors.set(overseerScope(), change(request), request.refuse),
    ),
    read<ListStopsData, ListStopsResponse>('/api/v1/stops', ({ query, invalid, refuse }) => {
      const scope = query.get('scope')
      const id = query.get('id')?.trim()
      if (scope === 'overseer') return supervisors.stops(overseerScope(), refuse)
      if (scope !== 'project' && scope !== 'group') {
        return invalid(FAKE_WORK_QUEUE_REFUSED.stopsIdRequired)
      }
      if (!id) return refuse(400, FAKE_WORK_QUEUE_REFUSED.stopsIdRequired)
      return supervisors.stops(
        scope === 'project' ? { kind: 'project', projectId: id } : { kind: 'group', groupId: id },
        refuse,
      )
    }),
    write<ResumeProcessRunData, ResumeProcessRunResponse>(
      '/api/v1/process-runs/{runId}/resume',
      ({ params, refuse }) => supervisors.resume(params.runId ?? '', refuse),
    ),
  ]
}

function scopeMemoryRoutes(memories: FakeScopeMemories): FakeRoute[] {
  return [
    read<GetProjectScopeMemoryData, GetProjectScopeMemoryResponse>(
      '/api/v1/projects/{projectId}/scope-memory',
      (request) => memories.read(projectScope(request), request.refuse),
    ),
    put<SetProjectScopeMemoryData, SetProjectScopeMemoryResponse>(
      '/api/v1/projects/{projectId}/scope-memory',
      (request) => memories.save(projectScope(request), request.body, request.refuse),
    ),
    read<GetGroupScopeMemoryData, GetGroupScopeMemoryResponse>(
      '/api/v1/groups/{groupId}/scope-memory',
      (request) => memories.read(groupScope(request), request.refuse),
    ),
    put<SetGroupScopeMemoryData, SetGroupScopeMemoryResponse>(
      '/api/v1/groups/{groupId}/scope-memory',
      (request) => memories.save(groupScope(request), request.body, request.refuse),
    ),
    read<GetOverseerScopeMemoryData, GetOverseerScopeMemoryResponse>(
      '/api/v1/scope-memory',
      (request) => memories.read(overseerScope(), request.refuse),
    ),
    put<SetOverseerScopeMemoryData, SetOverseerScopeMemoryResponse>(
      '/api/v1/scope-memory',
      (request) => memories.save(overseerScope(), request.body, request.refuse),
    ),
  ]
}

function projectsGroupRoutes(groups: FakeProjectsGroups): FakeRoute[] {
  return [
    read<ListProjectsGroupsData, ListProjectsGroupsResponse>('/api/v1/projects-groups', () =>
      groups.list(),
    ),
    patch<UpdateProjectsGroupData, UpdateProjectsGroupResponse>(
      '/api/v1/projects-groups/{id}',
      ({ params, body, missing, refuse }) =>
        groups.update(params.id ?? '', body as UpdateProjectsGroupData['body'], missing, refuse),
    ),
  ]
}

function projectRoutes(projects: FakeProjects, cleanUps: FakeBranchCleanUps): FakeRoute[] {
  return [
    read<ListProjectsData, ListProjectsResponse>('/api/v1/projects', () => projects.list()),
    patch<UpdateProjectData, UpdateProjectResponse>(
      '/api/v1/projects/{id}',
      ({ params, body, missing }) => {
        const id = params.id ?? ''
        const saved = projects.update(id, body as UpdateProjectData['body'], missing)
        cleanUps.settingSaved(id)
        return saved
      },
    ),
    read<GetBranchCleanUpData, GetBranchCleanUpResponse>(
      '/api/v1/projects/{projectId}/branch-clean-up',
      ({ params, missing }) => cleanUps.read(params.projectId ?? '', missing),
    ),
    write<ConfirmBranchCleanUpData, ConfirmBranchCleanUpResponse>(
      '/api/v1/projects/{projectId}/branch-clean-up',
      (request) =>
        cleanUps.confirm(
          request.params.projectId ?? '',
          request.body as ConfirmBranchCleanUpData['body'],
          request,
        ),
    ),
  ]
}

function providerBillingRoutes(keys: FakeProviderBillingKeys): FakeRoute[] {
  return [
    read<GetUsageViewData, GetUsageViewResponse>('/api/v1/usage', ({ query }) =>
      fakeUsageView(query.get('scope'), query.get('range'), keys.rows()),
    ),
    read<ListProviderBillingKeysData, ListProviderBillingKeysResponse>(
      '/api/v1/usage/provider-billing-keys',
      () => keys.list(),
    ),
    write<AddProviderBillingKeyData, AddProviderBillingKeyResponse>(
      '/api/v1/usage/provider-billing-keys',
      ({ body, refuse }) => keys.add(body as AddProviderBillingKeyData['body'], refuse),
    ),
    write<PullProviderBillingKeyData, PullProviderBillingKeyResponse>(
      '/api/v1/usage/provider-billing-keys/{id}/pull',
      ({ params, missing }) => keys.pull(params.id ?? '', missing),
    ),
    remove<RemoveProviderBillingKeyData, RemoveProviderBillingKeyResponse>(
      '/api/v1/usage/provider-billing-keys/{id}',
      ({ params, missing }) => keys.remove(params.id ?? '', missing),
    ),
  ]
}

type FakeCliSignIn = ListCliAuthCachesResponse[number]

/**
 * The fake's CLI sign-ins, with the plans saved on them: a plan edit sets or
 * clears the plan, and a cover (`coverFrom`) writes `coveredFrom` on the plan,
 * as the backend does when the period it reaches back is the current one.
 */
function cliSignInRoutes(): FakeRoute[] {
  const signIns = new Map<string, FakeCliSignIn>(FAKE_CLI_AUTH_CACHES.map((c) => [c.id, c]))
  return [
    read<ListCliAuthCachesData, ListCliAuthCachesResponse>('/api/v1/cli-auth-caches', () => [
      ...signIns.values(),
    ]),
    patch<UpdateCliAuthCacheData, UpdateCliAuthCacheResponse>(
      '/api/v1/cli-auth-caches/{id}',
      ({ params, body, missing }) => {
        const signIn = signIns.get(params.id ?? '')
        if (!signIn) return missing(`No fake CLI sign-in '${params.id}'.`)
        const { plan, coverFrom } = body as UpdateCliAuthCacheData['body']
        const { plan: held, ...rest } = signIn
        const next: FakeCliSignIn =
          plan === null
            ? rest
            : plan !== undefined
              ? { ...rest, plan: plan as FakeCliSignIn['plan'] }
              : held && coverFrom
                ? { ...rest, plan: { ...held, coveredFrom: coverFrom } }
                : signIn
        signIns.set(signIn.id, next)
        return next
      },
    ),
  ]
}

/**
 * The route table one fake server answers from: every read, the tickets it
 * has shown, which start new for each table, the run-through's issues, which
 * start unanswered for each table, the deployments and the group runs, which start as seeded,
 * the browsers beside the chats, whose frames go out through `socket`, and the
 * work queues, supervisors and scope memories, which start as seeded, and the chats' files and
 * recordings and the provider billing keys, which start with none, and the goal loop, which
 * starts in `goalLoopScene`.
 */
function cliImageRoutes(images: FakeCliImages): FakeRoute[] {
  return [
    read<ListCliImageVersionsData, ListCliImageVersionsResponse>('/api/v1/cli-images', () =>
      images.list(),
    ),
    readByPost<CheckCliImageUpdatesData, CheckCliImageUpdatesResponse>(
      '/api/v1/cli-images/check',
      () => images.list(),
    ),
    write<StartCliImageUpdateData, StartCliImageUpdateResponse>(
      '/api/v1/cli-images/update',
      ({ body, refuse }) =>
        images.start(body as StartCliImageUpdateData['body'] | undefined, (status, message) =>
          refuse(status, message),
        ),
    ),
  ]
}

export function fakeBackendRoutes(
  socket = new FakeBackendSocket(),
  {
    goalLoopScene,
    goalLoopTickMs,
  }: {
    goalLoopScene?: string | undefined
    /** Moves the goal loop on by itself this often. */
    goalLoopTickMs?: number
  } = {},
): readonly FakeRoute[] {
  const signIns = new FakeProviderSignIns()
  const attachments = new FakeChatAttachments()
  const images = new FakeCliImages(socket)
  const goalLoops = new FakeGoalLoops({
    ...(goalLoopScene ? { scene: goalLoopScene } : {}),
    ...(goalLoopTickMs === undefined ? {} : { tickMs: goalLoopTickMs }),
    emit: (event, data) => socket.emit(event, data),
  })
  const browsers = new FakeRemoteBrowsers(socket, attachments)
  const projects = new FakeProjects()
  return [
    ...READS,
    ...projectRoutes(projects, new FakeBranchCleanUps(projects)),
    ...projectsGroupRoutes(new FakeProjectsGroups()),
    ...goalLoopRoutes(goalLoops),
    ...cliImageRoutes(images),
    ...runThroughReviewRoutes(new FakeRunThroughReview(), goalLoops),
    ...ticketRoutes(new FakeTicketInbox(), signIns),
    ...providerSignInRoutes(signIns),
    ...deploymentRoutes(
      new FakeDeployments({
        awsSignInEndsAt: () =>
          signIns.connections().find((c) => c.provider === 'aws')?.signInEndsAt ?? undefined,
      }),
    ),
    ...groupRunRoutes(new FakeGroupRuns()),
    ...remoteBrowserRoutes(browsers),
    ...testSessionRoutes(new FakeTestSessions(socket, browsers)),
    ...workQueueRoutes(new FakeWorkQueues()),
    ...supervisorRoutes(new FakeSupervisors()),
    ...scopeMemoryRoutes(new FakeScopeMemories()),
    ...chatAttachmentRoutes(attachments),
    ...providerBillingRoutes(new FakeProviderBillingKeys(socket)),
    ...cliSignInRoutes(),
  ]
}
