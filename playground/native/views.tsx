import { useRef, useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import {
  CliConfigsProvider,
  FilesProvider,
  SIGN_IN_SESSION_TEXT,
  SIGN_OFF_OUTPUT_COPY,
  TICKET_TRANSITION_STANDING,
  groupTicketsView,
  requestProofChoices,
  signOffOutputSettingViews,
  ticketPostView,
  ticketTransitionStatuses,
  signOffTemplateChoices,
  type GroupConstellationLayout,
  type GroupTicketsLayout,
  type ProcessProofChangeOffer,
  type ProofChangeKeptLook,
  type ProviderOAuthActions,
  type TicketStatusList,
  type TicketTransitionStanding,
} from 'thefactory-ui/headless'
import GroupHomeConnected from '../../src/native/compound/GroupHomeConnected'
import GroupTicketsList from '../../src/native/compound/groupStories/GroupTicketsList'
import ProjectDefaultCapsField from '../../src/native/compound/projects/ProjectDefaultCapsField'
import TicketTransitionField from '../../src/native/compound/projects/TicketTransitionField'
import TicketPostNote from '../../src/native/compound/process/signoff/TicketPostNote'
import ParkNoteComposer from '../../src/native/compound/process/ParkNoteComposer'
import ProofChangeComposer from '../../src/native/compound/process/ProofChangeComposer'
import FeatureSplitComposer from '../../src/native/compound/process/FeatureSplitComposer'
import { SPLIT_STATES } from '../scenes/featureSplitFixtures'
import ProviderConnectionsForm from '../../src/native/compound/settings/ProviderConnectionsForm'
import SignOffOutputSettingsPanel from '../../src/native/compound/settings/SignOffOutputSettingsPanel'
import CaptureCardShell from '../../src/native/compound/chat/CaptureCardShell'
import { MediaHostProvider } from '../../src/native/compound/chat/signoff/MediaHostContext'
import WalkthroughTab from '../../src/native/compound/chat/signoff/WalkthroughTab'
import CredentialCaptureCard from '../../src/native/compound/chat/CredentialCaptureCard'
import McpServerSignInStep from '../../src/native/compound/chat/McpServerSignInStep'
import type { CredentialCapture } from '../../src/headless/utils/credentialCaptureTypes'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { IconSave } from '../../src/native/icons'
import { Button } from '../../src/native/primitives/Button'
import Field from '../../src/native/primitives/Field'
import { Input } from '../../src/native/primitives/Input'
import { FAKE_GROUP_ID, MEMBERS } from '../../src/fakeBackend/fixtures/projects'
import {
  BEATS_TILE,
  RECORDING_ROUTES,
  TRACE_TILE,
  VIDEO_COUNTED,
  VIDEO_NEW_SCREEN,
  VIDEO_NOT_COUNTED,
  VIDEO_PROJECT,
  VIDEO_REQUESTED,
  videoPairViews,
} from '../scenes/beforeAfterVideoFixtures'
import {
  AZURE_MINE,
  AZURE_NEXT,
  AZURE_OTHERS,
  listOf,
  read,
  ticketsState,
} from '../scenes/groupTicketsFixtures'
import { OnFixtures, type FixtureRoutes } from '../scenes/onFixtures'
import {
  KEPT_LOOKS,
  VISIBLE_CHANGE_OFFER,
  VISIBLE_VIDEO_CHANGE_OFFER,
  VISIBLE_VIDEO_STAYS_OFFER,
} from '../scenes/proofChangeFixtures'
import { DEPLOYMENT_VIEWS } from './deploymentViews'
import { FAKE_DATA_VIEWS } from './fakeDataViews'
import { LIVE_CHECK_VIEWS } from './liveCheckViews'
import { DECISION_NOTE_VIEWS } from './decisionNotesViews'
import { DISCARD_NOTES_VIEWS } from './discardNotesViews'
import { LIVE_BACKEND_VIEWS } from './liveBackendViews'
import { PR_FIRST_DELIVERY_VIEWS } from './prFirstDeliveryViews'
import { GOAL_LOOP_VIEWS } from './goalLoopViews'
import { GROUP_LEG_PUBLISH_VIEWS } from './groupLegPublishViews'
import { GROUP_LEG_SETTINGS_VIEWS } from './groupLegSettingsViews'
import { GROUP_STOP_HELD_VIEWS } from './groupStopHeldViews'
import { RUN_ANSWERS_VIEWS } from './runAnswersViews'
import { GROUP_STOP_NOTE_VIEWS } from './groupStopNoteViews'
import { TICKET_FEEDBACK_VIEWS } from './ticketFeedbackViews'
import { GROUP_REVIEW_HANDOFF_VIEWS } from './groupReviewHandoffViews'
import { GROUP_SIGN_OFF_VIEWS } from './groupSignOffViews'
import { GROUP_SIGN_OFF_DEPLOY_VIEWS } from './groupSignOffDeployViews'
import { SIGN_OFF_RECORDING_SETTING_VIEWS } from './signOffRecordingSettingViews'
import { SIGN_OFF_EVIDENCE_VIEWS } from './signOffEvidenceViews'
import { REPO_UNCHANGED_SIGN_OFF_VIEWS } from './repoUnchangedSignOffViews'
import { GROUP_SIGN_OFF_DEMO_VIEWS } from './groupSignOffDemoViews'
import { GROUP_RUN_HEADER_VIEWS } from './groupRunHeaderViews'
import { RUN_SLOTS_VIEWS } from './runSlotsViews'
import { TICKET_UPDATE_VIEWS } from './ticketUpdateViews'
import { NAMED_LANDING_VIEWS } from './namedLandingViews'
import { GROUP_ADD_REPO_VIEWS } from './groupAddRepoViews'
import { SETTLE_RUN_PROPOSAL_VIEWS } from './settleRunProposalViews'
import { COMMITTED_NOTHING_VIEWS } from './committedNothingViews'
import { GROUP_PACKAGE_PUBLISH_VIEWS } from './groupPackagePublishViews'
import { FILE_PREVIEW_VIEWS } from './filePreviewViews'
import { GIT_CREDENTIAL_VIEWS } from './gitCredentialViews'
import { GIT_CREDENTIAL_TOKEN_VIEWS } from './gitCredentialTokenViews'
import { IN_APP_SIGN_IN_VIEWS } from './inAppSignInViews'
import { FILE_TREE_VIEWS } from './fileTreeViews'
import { SCRIPT_STEP_VIEWS } from './scriptStepViews'
import { ONE_SHOT_START_VIEWS } from './oneShotStartViews'
import { TEMPLATE_VIEW_VIEWS } from './templateViewViews'
import { PROCESS_STEP_RULES_VIEWS } from './processStepRulesViews'
import { PROJECT_SERVE_SETTINGS_VIEWS } from './projectServeSettingsViews'
import { GROUP_REFERENCE_ONLY_VIEWS } from './groupReferenceOnlyViews'
import { BUILD_LIMIT_AFTER_SAVE_VIEWS } from './buildLimitAfterSaveViews'
import { PROJECT_CHECK_SETTINGS_VIEWS } from './projectCheckSettingsViews'
import { RETRY_DEFINITIONS_VIEWS } from './retryDefinitionsViews'
import { SIGNOFF_CHIP_VIEWS } from './signoffChipsViews'
import { RUN_SIGN_OFF_OUTPUT_VIEWS } from './runSignOffOutputViews'
import { WAITING_RETRY_NOTE_VIEWS } from './waitingRetryNoteViews'
import { HOST_CHECK_CONSENT_VIEWS } from './hostCheckConsentViews'
import { MACHINE_TOOLS_VIEWS } from './machineToolsViews'
import { SUPERSEDED_FILINGS_VIEWS } from './supersededFilingsViews'
import { PROOF_SCOPE_VIEWS } from './proofScopeViews'
import { SIGNOFF_READING_VIEWS } from './signoffReadingViews'
import { CODE_REVIEW_LEFT_OPEN_VIEWS } from './codeReviewLeftOpenViews'
import { AGENT_DEFERRED_NEEDS_YOU_VIEWS } from './agentDeferredNeedsYouViews'
import { HOST_PROOF_VIEWS } from './hostProofViews'
import { SPEND_LIMIT_VIEWS } from './spendLimitViews'
import { MERGE_RECOVERY_VIEWS } from './mergeRecoveriesViews'
import { MERGE_BASE_STOP_VIEWS } from './mergeBaseStopViews'
import { SIGN_OFF_PROOF_BASE_VIEWS } from './signOffProofBaseViews'
import { SIGN_OFF_ACTIONS_VIEWS } from './signOffActionsViews'
import { SIGN_OFF_DETAILS_VIEWS } from './signOffDetailsViews'
import { FILE_PANE_INCOMING_VIEW } from './filePaneIncomingView'
import { SHOWN_FILE_VIEWS } from './shownFileViews'
import { USAGE_SOURCE_VIEWS } from './usageSourceViews'
import { USAGE_PAGE_VIEWS } from './usagePageViews'
import { PLAN_WINDOW_VIEWS } from './planWindowViews'
import { CLI_AGENT_CARDS_VIEWS } from './cliAgentCardsViews'
import { CLI_PLAN_READ_VIEWS } from './cliPlanReadViews'
import { SEND_TO_DEVELOPER_VIEWS } from './sendToDeveloperViews'
import { RETRY_NOTE_DETAIL_VIEWS } from './retryNoteDetailViews'
import { RETRY_OPTIONAL_NOTE_VIEWS } from './retryOptionalNoteViews'
import { READY_ANSWER_VIEWS } from './readyAnswerViews'
import { HAND_FINISH_VIEWS } from './handFinishViews'
import { NOTE_CAP_VIEWS } from './noteCapViews'
import { LEG_WAITING_ON_YOU_VIEWS } from './legWaitingOnYouViews'
import { PLANNING_RUN_BUILD_VIEWS } from './planningRunBuildViews'
import { ACCEPT_REQUEST_STOP_VIEWS } from './acceptRequestStopViews'
import { STOP_CAUSE_VIEWS } from './stopCauseViews'
import { MANAGER_PICK_VIEWS } from './managerPickViews'
import { BACKGROUND_JOB_VIEWS } from './backgroundJobViews'
import { COLLEAGUE_REVIEW_VIEWS } from './colleagueReviewViews'
import { SLACK_REVIEW_VIEWS } from './slackReviewViews'
import { MCP_SERVER_CLIENT_VIEWS } from './mcpServerClientViews'
import { REVIEW_MERGE_CHECKS_VIEWS } from './reviewMergeChecksViews'
import { RECORDING_SITES_VIEWS } from './recordingSitesViews'
import { SIGN_IN_SESSION_VIEWS } from './signInSessionViews'
import { CLI_SIGN_IN_VIEWS } from './cliSignInViews'
import { CLI_IMAGE_UPDATE_VIEWS } from './cliImageUpdateViews'
import { BILLING_KEY_CAPTURE_VIEWS } from './billingKeyCaptureViews'
import { AWS_SIGN_IN_VIEWS } from './awsSignInViews'
import { CONNECTION_SCOPE_VIEWS } from './connectionScopeViews'
import { CONNECTION_KINDS_VIEWS } from './connectionKindsViews'
import { REVIEW_CLOSE_VIEWS } from './reviewCloseViews'
import { REVIEW_RUN_ROUNDS_VIEWS } from './reviewRunRoundsViews'
import { REVIEW_RUN_PAGE_VIEWS } from './reviewRunPageViews'
import { RUN_WAITS_FOR_VIEWS } from './runWaitsForViews'
import { TICKET_TAB_VIEWS } from './ticketTabsViews'
import { TAKE_TOGETHER_VIEWS } from './takeTogetherViews'
import { REVIEW_CHAT_SLOT_VIEWS } from './reviewChatSlotViews'
import { REVIEW_GAP_VIEWS } from './reviewGapViews'
import { STOP_CHANGED_VIEWS } from './stopChangedViews'
import { SIGN_OFF_DECISIONS_VIEWS } from './signOffDecisionsViews'
import { TICKET_VIEWS } from './ticketViews'
import { CHAT_MADE_LINKS_VIEWS } from './chatMadeLinksViews'
import { TICKET_RUN_VIEWS } from './ticketRunViews'
import { TEST_WITH_ME_VIEWS } from './testWithMeViews'
import { TRY_ON_PHONE_VIEWS } from './tryOnPhoneViews'
import { VARIANT_VIEWS } from './variantViews'
import { GROUP_PROCESS_LAUNCH_VIEWS } from './groupProcessLaunchViews'
import { APP_NOTE_VIEWS } from './appNotesViews'
import { ATTACHMENT_POINTING_VIEWS } from './attachmentPointingViews'
import { POINTING_VIEWS } from './pointingViews'
import { GROUP_SEARCH_VIEWS } from './groupSearchViews'
import { SCREENSHOT_ANNOTATION_VIEWS } from './screenshotAnnotationViews'
import { REMOTE_BROWSER_VIEWS } from './remoteBrowserViews'
import { BROWSER_RECORDING_VIEWS } from './browserRecordingViews'
import { ALREADY_HANDLED_VIEWS } from './alreadyHandledViews'
import { GROUP_RUN_ADD_LEG_VIEWS } from './groupRunAddLegViews'
import { GROUP_STORY_VIEWS } from './groupStoryViews'
import { OWNER_TOOLS_VIEWS } from './ownerToolsViews'
import { NEW_PACKAGE_VIEWS } from './newPackageViews'
import { PLAN_APPROVED_VIEWS } from './planApprovedViews'
import { GROUP_PLAN_HOLD_VIEWS } from './groupPlanHoldViews'
import { STORY_PLAN_REVIEW_VIEWS } from './storyPlanReviewViews'
import { ALREADY_BUILT_VIEWS } from './alreadyBuiltViews'
import { CAUSE_ASK_VIEWS } from './causeAskViews'
import { CHAT_MESSAGING_VIEWS } from './chatMessagingViews'
import { VIDEO_TIMELINE_VIEWS } from './videoTimelineViews'
import { CHAT_RECORDING_VIEWS } from './chatRecordingViews'
import { RUN_THROUGH_PLAYER, RUN_THROUGH_VIEWS } from './runThroughViews'
import { TRY_IT_VIEWS } from './tryItViews'
import { CHECK_RUN_VIEWS } from './checkRunViews'
import { QUEUED_WORK_VIEWS } from './queuedWorkViews'
import { SUPERVISOR_QUEUE_VIEWS } from './supervisorQueueViews'
import { SCOPE_MEMORY_VIEWS } from './scopeMemoryViews'
import { MANAGER_FINDING_VIEWS } from './managerFindingsViews'
import { MANAGER_WAIT_VIEWS } from './managerWaitsViews'
import { LAUNCH_MANAGER_VIEWS } from './launchManagerViews'
import { FULL_AUTO_VIEWS } from './fullAutoViews'
import { MANAGER_CHIP_VIEWS } from './managerChipViews'
import { MANAGER_TAB_VIEWS } from './managerTabViews'
import { RUN_THROUGH_ISSUE_REVIEW_VIEWS } from './runThroughIssueReviewViews'
import { EVIDENCE_LINK_VIEWS } from './evidenceLinksViews'
import { AGENT_PAUSE_VIEWS } from './agentPauseViews'
import { APP_RUN_STRIP_VIEWS } from './appRunStripViews'
import { TRAINER_SUGGESTION_VIEWS } from './trainerSuggestionViews'
import { STORY_WRITE_CARD_VIEWS } from './storyWriteCardViews'
import { GIT_FILE_STATUS_ICON_VIEWS } from './gitFileStatusIconViews'
import { GIT_RENAMED_ROW_VIEWS } from './gitRenamedRowViews'
import { DOCKER_DISK_VIEWS } from './dockerDiskViews'
import { MACHINE_CHECK_LIMITS_VIEWS } from './machineCheckLimitsViews'
import { RUN_CHAT_QUIET_VIEWS } from './runChatQuietViews'
import { SHARED_RUN_VIEWS } from './sharedRunViews'

const noop = () => {}
const PROJECTS = MEMBERS.map(({ id, title }) => ({ id, title }))

const GROUP_MAP_PATH = '/api/v1/projects-groups/{id}/constellation'

/** `&map=reading` or `&map=unread`: the group's dependency map still reading, or not read. */
function groupMapRoutesAt(address: URLSearchParams): { routes?: FixtureRoutes } {
  const map = address.get('map')
  if (map === 'reading') return { routes: { [GROUP_MAP_PATH]: () => new Promise(noop) } }
  if (map === 'unread') {
    return {
      routes: {
        [GROUP_MAP_PATH]: () => {
          throw new Error('Not read.')
        },
      },
    }
  }
  return {}
}

/** A native panel at its address: `?view=<id>`, on the same fixtures as the showcase. */
export type NativeView = {
  id: string
  title: string
  render: (address: URLSearchParams) => ReactNode
}

function Line({ children, testID }: { children: ReactNode; testID: string }) {
  const { theme } = useNativeTheme()
  return (
    <Text testID={testID} style={{ fontSize: 12, padding: 8, color: theme.text.secondary }}>
      {children}
    </Text>
  )
}

/**
 * The project editor's limits with the rest of the form above them and Save below, in a band of
 * its own: mobile's `ProjectManagerModal`, blocking the way it is asked to.
 */
function ProjectLimits() {
  const { theme } = useNativeTheme()
  const [metadata, setMetadata] = useState<Record<string, unknown>>({
    icon: 'folder',
    processDefaultCaps: { spendUsdCap: 10, maxIterations: 2 },
  })
  const [capsError, setCapsError] = useState<string>()
  const [saved, setSaved] = useState('Nothing saved yet')
  const form = useRef<ScrollView>(null)
  const capsAt = useRef(0)
  const save = () => {
    if (capsError) {
      form.current?.scrollTo({ y: capsAt.current })
      return
    }
    setSaved(`Saved: ${JSON.stringify(metadata.processDefaultCaps ?? null)}`)
  }
  return (
    <View style={{ flex: 1 }}>
      <ScrollView ref={form} style={{ flex: 1 }}>
        <View style={{ gap: 16, padding: 16 }}>
          <Field label="Title">
            <Input value="TheFactory UI" onChangeText={noop} />
          </Field>
          <Field label="Description">
            <Input value="The shared UI package." onChangeText={noop} />
          </Field>
          <View style={{ height: 720, borderRadius: 8, backgroundColor: theme.surface.muted }} />
          <View onLayout={(event) => (capsAt.current = event.nativeEvent.layout.y)}>
            <ProjectDefaultCapsField
              metadata={metadata}
              onChange={setMetadata}
              onErrorChange={setCapsError}
            />
          </View>
          <View style={{ height: 720, borderRadius: 8, backgroundColor: theme.surface.muted }} />
        </View>
      </ScrollView>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 12,
          borderTopWidth: 1,
          borderTopColor: theme.border.subtle,
        }}
      >
        <Line testID="saved">{saved}</Line>
        <Button variant="secondary" size="icon" onPress={save} accessibilityLabel="Save">
          <IconSave size={18} />
        </Button>
      </View>
    </View>
  )
}

const SAMPLE_OUTPUTS = [
  { label: 'Release note', templateNoteId: 'release', perRepo: false },
  { label: 'PR Text', templateNoteId: 'gone', perRepo: true },
]
const SAMPLE_NOTES = [{ id: 'release', label: 'Release note template', kind: 'note' }]

function SignOffOutputs() {
  return (
    <View style={{ padding: 16 }}>
      <SignOffOutputSettingsPanel
        views={signOffOutputSettingViews({
          own: SAMPLE_OUTPUTS,
          ownNotes: SAMPLE_NOTES,
          mainGroup: {
            id: 'orb',
            title: 'ORB',
            type: 'MAIN',
            signOffOutputs: [{ label: 'Slack Message', templateNoteId: 'slack', perRepo: false }],
          },
          groupNotes: [{ id: 'slack', label: 'Slack post template', kind: 'note' }],
          notesRead: true,
        })}
        own={SAMPLE_OUTPUTS}
        choices={signOffTemplateChoices(SAMPLE_NOTES)}
        noNotes={SIGN_OFF_OUTPUT_COPY.noNotesProject}
        intro={SIGN_OFF_OUTPUT_COPY.projectIntro('ORB web')}
        canAdd
        error={null}
        busy={false}
        onSave={async () => true}
        onRemove={async () => true}
      />
    </View>
  )
}

const TICKET_STATUSES: Record<string, TicketStatusList> = {
  ready: { kind: 'ready', statuses: ['Done', 'In Progress', 'In Review', 'To Do'] },
  reading: { kind: 'reading' },
  failed: {
    kind: 'failed',
    reason: 'This token cannot read Jira statuses. It needs the read:jira-work scope.',
  },
  github: { kind: 'ready', statuses: ['open', 'closed'] },
  azure: ticketTransitionStatuses('azure-devops', { kind: 'reading' }),
}

function TicketTransition({
  standing,
  list,
}: {
  standing: TicketTransitionStanding
  list: string | null
}) {
  const [value, setValue] = useState(list === 'github' ? 'closed' : 'Done')
  return (
    <View style={{ padding: 16 }}>
      <TicketTransitionField
        value={value}
        onChange={setValue}
        statuses={TICKET_STATUSES[list ?? 'ready'] ?? TICKET_STATUSES.ready!}
        standing={standing}
        {...(list === 'github' ? { provider: 'github' } : {})}
      />
    </View>
  )
}

const POST_VIEW = ticketPostView({
  connectionBound: true,
  tickets: [{ provider: 'jira', externalId: 'ENG-214', posts: true }],
  comment: 'Signed off: Renewal date on the plan page.\n\n- Show it on the plan page',
  transition: 'Done',
})
const HELD_VIEW = ticketPostView({
  connectionBound: true,
  tickets: [
    {
      provider: 'jira',
      externalId: 'ENG-214',
      posts: false,
      why: 'Connector write-back is off, so nothing is posted',
    },
  ],
})

function TicketPost({ held, open }: { held: boolean; open: boolean }) {
  const view = held ? HELD_VIEW : POST_VIEW
  return (
    <View style={{ padding: 16 }}>
      {view ? <TicketPostNote view={view} startOpen={open} /> : null}
    </View>
  )
}

function SwitchTokenForm() {
  return (
    <View style={{ padding: 16 }}>
      <ProviderConnectionsForm
        mode={{
          kind: 'edit',
          onSubmit: async () => undefined,
          connection: {
            id: 'c1',
            name: 'Acme Jira',
            provider: 'jira',
            username: 'kevin@example.com',
            baseUrl: 'https://acme.atlassian.net',
            hasToken: true,
            hasRefreshToken: false,
            config: {
              jiraApiTokenMode: 'scoped',
              cloudId: '11111111-2222-4333-8444-555555555555',
            },
            createdAt: '2026-11-01T00:00:00.000Z',
            updatedAt: '2026-11-01T00:00:00.000Z',
          },
        }}
        onCancel={noop}
        fixedCloudIdStatus="idle"
      />
    </View>
  )
}

const OAUTH: ProviderOAuthActions = {
  setup: { github: true, jira: true },
  reserve: () => noop,
  start: async () => ({
    signInId: 'sign-in-1',
    session: {
      id: 'sign-in-jira',
      kind: 'provider-connection',
      subject: 'jira',
      title: 'Sign in to Jira',
      status: 'open',
      surface: { kind: 'browser' },
      startedAt: '2026-11-27T12:00:00.000Z',
      expiresAt: '2026-11-27T12:15:00.000Z',
    },
  }),
  read: async () => ({ signInId: 'sign-in-1', status: 'waiting' }),
  show: noop,
  onReport: () => noop,
  onEnded: () => noop,
  onReconnect: () => noop,
}

const KEPT_OFFERS: Record<string, ProcessProofChangeOffer> = {
  video: VISIBLE_VIDEO_CHANGE_OFFER,
  'video-stays': VISIBLE_VIDEO_STAYS_OFFER,
}

/**
 * The proof editor of a change that shows on screen, its screens held in the look `?look=`
 * names — or, with `?offer=video`, proven by screens and a video one of which can go, and with
 * `?offer=video-stays` its screens off and its video held.
 */
function KeptScreens({ look, offer }: { look: string | null; offer: string | null }) {
  const kept: ProofChangeKeptLook = KEPT_LOOKS.find((l) => l.id === look)?.id ?? 'reason'
  return (
    <View style={{ padding: 16, width: 390, maxWidth: '100%' }}>
      <ProofChangeComposer
        offer={(offer && KEPT_OFFERS[offer]) || VISIBLE_CHANGE_OFFER}
        onSend={noop}
        onCancel={noop}
        keptLook={kept}
      />
    </View>
  )
}

/**
 * Moving acceptance points into a follow-up, in the state `?state=` names (start, picked, proof,
 * every-point, unchecked) and the point look `?look=row` switches to.
 */
function FeatureSplit({ state, look }: { state: string | null; look: string | null }) {
  const shown = (state && SPLIT_STATES[state]) || SPLIT_STATES.picked!
  return (
    <View style={{ padding: 16, width: 390, maxWidth: '100%' }}>
      <FeatureSplitComposer
        key={`${state}-${look}`}
        offer={shown.offer}
        initial={shown.draft}
        pointLook={look === 'row' ? 'row' : 'switch'}
        onSend={noop}
        onCancel={noop}
      />
    </View>
  )
}

/** The host's player, as the app hands it to the review surfaces: here, the browser's own. */
const PLAYER = {
  renderVideo: (dataUri: string) => (
    <video
      src={dataUri}
      controls
      playsInline
      style={{ width: '100%', height: '100%', backgroundColor: '#000000' }}
    />
  ),
}

/** Explicit save exercise: the first byte request fails; retry reads the bundled recording. */
function RecordingSaveRetry() {
  const [receipt, setReceipt] = useState('No bytes handed to the fixture host yet.')
  const [routes] = useState(() => {
    let attempts = 0
    const content = '/api/v1/projects/{projectId}/review-evidence/{evidenceId}/content'
    return {
      ...RECORDING_ROUTES,
      [content]: (...args: Parameters<NonNullable<(typeof RECORDING_ROUTES)[string]>>) => {
        if (++attempts === 1) throw new Error('Synthetic first-save byte fetch failure')
        return RECORDING_ROUTES[content]!(...args)
      },
    }
  })
  return (
    <OnFixtures routes={routes}>
      <MediaHostProvider value={PLAYER}>
        <View style={{ padding: 16, width: 390, maxWidth: '100%', gap: 8 }}>
          <Text>Save retry exercise: first fetch fails; second loads bundled bytes.</Text>
          <WalkthroughTab
            projectId={VIDEO_PROJECT}
            recordings={[]}
            videoPairs={videoPairViews([VIDEO_NEW_SCREEN])}
            onSaveFile={({ name }) =>
              setReceipt(`Fixture host received ${name}; no disk save performed.`)
            }
          />
          <Text>{receipt}</Text>
        </View>
      </MediaHostProvider>
    </OnFixtures>
  )
}

/** The proof's recording pairs by `?state=`: counted, not-counted or new-screen. */
const VIDEO_PAIR_STATES = {
  counted: [VIDEO_COUNTED],
  'not-counted': [VIDEO_NOT_COUNTED, VIDEO_COUNTED],
  'new-screen': [VIDEO_NEW_SCREEN],
}

/** The same path, with the moments it was filed with marked on the scrubber. */
function BeatRecording() {
  return (
    <OnFixtures routes={RECORDING_ROUTES}>
      <MediaHostProvider value={RUN_THROUGH_PLAYER}>
        <ScrollView>
          <View style={{ padding: 16, width: 390, maxWidth: '100%' }}>
            <WalkthroughTab projectId={VIDEO_PROJECT} recordings={[BEATS_TILE]} />
          </View>
        </ScrollView>
      </MediaHostProvider>
    </OnFixtures>
  )
}

function VideoPairs({ state }: { state: string | null }) {
  const pairs =
    VIDEO_PAIR_STATES[(state ?? 'counted') as keyof typeof VIDEO_PAIR_STATES] ??
    VIDEO_PAIR_STATES.counted
  return (
    <OnFixtures routes={RECORDING_ROUTES}>
      <MediaHostProvider value={PLAYER}>
        <ScrollView>
          <View style={{ padding: 16, width: 390, maxWidth: '100%' }}>
            <WalkthroughTab
              projectId={VIDEO_PROJECT}
              recordings={[TRACE_TILE]}
              videoPairs={videoPairViews(pairs)}
            />
          </View>
        </ScrollView>
      </MediaHostProvider>
    </OnFixtures>
  )
}

function RequestVideo() {
  return (
    <OnFixtures>
      <FilesProvider>
        <View style={{ padding: 16, width: 390, maxWidth: '100%' }}>
          <ParkNoteComposer
            proofChoices={requestProofChoices()}
            proofPreset={VIDEO_REQUESTED}
            onSend={noop}
            onCancel={noop}
          />
        </View>
      </FilesProvider>
    </OnFixtures>
  )
}

function ConnectionForm() {
  return (
    <View style={{ padding: 16 }}>
      <ProviderConnectionsForm
        mode={{ kind: 'create', onSubmit: async () => undefined }}
        onCancel={noop}
        oauth={OAUTH}
      />
    </View>
  )
}

function SignedInForm() {
  return (
    <View style={{ padding: 16 }}>
      <ProviderConnectionsForm
        mode={{
          kind: 'edit',
          onSubmit: async () => undefined,
          connection: {
            id: 'c1',
            name: 'Acme Jira',
            provider: 'jira',
            tokenSource: 'oauth',
            baseUrl: 'https://acme.atlassian.net',
            hasToken: true,
            hasRefreshToken: true,
            createdAt: '2026-11-01T00:00:00.000Z',
            updatedAt: '2026-11-01T00:00:00.000Z',
          },
        }}
        onCancel={noop}
        oauth={OAUTH}
        fixedCloudIdStatus="idle"
      />
    </View>
  )
}

const LINEAR = { name: 'Linear', url: 'https://mcp.linear.app/mcp', scope: 'project' as const }

const SERVER_CARD: CredentialCapture = {
  id: 'cap-server',
  purpose: 'Read the tickets for this story',
  provider: 'mcp-server',
  projectId: 'orb-web',
  groupId: 'orb',
  status: 'requested',
  requestedAt: '2026-11-06T09:00:00.000Z',
  mcpServer: LINEAR,
}

const idle = () => new Promise<void>(noop)

export const NATIVE_VIEWS: readonly NativeView[] = [
  {
    id: 'group-home',
    title: 'Group home',
    render: (address) => (
      <OnFixtures {...groupMapRoutesAt(address)}>
        <GroupHomeConnected
          groupId={FAKE_GROUP_ID}
          title="Overseer"
          typeTag="MAIN"
          projects={address.get('empty') === '1' ? [] : PROJECTS}
          constellationLayout={(address.get('deps') ?? 'layers') as GroupConstellationLayout}
          onSelectProject={noop}
        />
      </OnFixtures>
    ),
  },
  {
    id: 'project-limits',
    title: 'Project default limits',
    render: () => <ProjectLimits />,
  },
  {
    id: 'server-card',
    title: 'Connect a server card',
    render: (address) => (
      <OnFixtures>
        <CliConfigsProvider>
          <View style={{ padding: 16 }}>
            <CredentialCaptureCard
              capture={SERVER_CARD}
              onSubmit={idle}
              onCancel={idle}
              initialValues={{ authType: address.get('auth') ?? 'oauth' }}
            />
          </View>
        </CliConfigsProvider>
      </OnFixtures>
    ),
  },
  {
    id: 'server-card-sign-in',
    title: 'Connect a server card: Sign in',
    render: (address) => (
      <View style={{ padding: 16 }}>
        <CaptureCardShell
          capture={{ ...SERVER_CARD, mcpServer: { ...LINEAR, serverId: 'linear' } }}
        >
          <McpServerSignInStep
            url={LINEAR.url}
            starting={address.get('state') === 'starting'}
            cancelling={false}
            error={address.get('state') === 'timed-out' ? SIGN_IN_SESSION_TEXT.timedOut : null}
            onSignIn={noop}
            onCancel={noop}
          />
        </CaptureCardShell>
      </View>
    ),
  },
  {
    id: 'sign-off-outputs',
    title: 'Sign-off outputs',
    render: () => <SignOffOutputs />,
  },
  {
    id: 'ticket-post',
    title: 'What sign-off will post',
    render: (address) => (
      <TicketPost held={address.get('held') === '1'} open={address.get('open') === '1'} />
    ),
  },
  {
    id: 'jira-token-form',
    title: 'A Jira token with scopes',
    render: () => <SwitchTokenForm />,
  },
  {
    id: 'signed-in-connection',
    title: 'A signed-in connection, with Reconnect',
    render: () => <SignedInForm />,
  },
  {
    id: 'ticket-transition',
    title: 'Sign-off status',
    render: (address) => (
      <TicketTransition
        list={address.get('list')}
        standing={
          address.get('standing') === 'moves'
            ? TICKET_TRANSITION_STANDING.moves
            : address.get('standing') === 'azure-moves'
              ? TICKET_TRANSITION_STANDING.azureMoves
              : TICKET_TRANSITION_STANDING.off
        }
      />
    ),
  },
  {
    id: 'group-tickets',
    title: 'Tickets tab',
    render: (address) => (
      <ScrollView>
        <GroupTicketsList
          view={groupTicketsView(
            ticketsState(
              address.get('state') === 'azure-devops'
                ? {
                    mine: read(
                      listOf(AZURE_MINE, {
                        provider: 'azure-devops',
                        nextTicketKey: AZURE_NEXT.key,
                      }),
                    ),
                    sprint: read(listOf(AZURE_OTHERS, { provider: 'azure-devops' })),
                  }
                : address.get('state') === 'no-connection'
                  ? {
                      mine: read(listOf([], { connected: false })),
                      sprint: read(listOf([], { connected: false })),
                    }
                  : {},
            ),
          )}
          query=""
          onQueryChange={noop}
          onDiscuss={noop}
          onPlan={noop}
          onOpen={noop}
          onPickTab={noop}
          onOpenStory={noop}
          onOpenSettings={noop}
          onRetry={noop}
          onLoadMore={noop}
          layout={(address.get('layout') ?? 'sections') as GroupTicketsLayout}
        />
      </ScrollView>
    ),
  },
  {
    id: 'connection-form',
    title: 'Ticket connection form',
    render: () => <ConnectionForm />,
  },
  {
    id: 'proof-change-keeps-screens',
    title: 'Screens stay on a visible change',
    render: (address) => <KeptScreens look={address.get('look')} offer={address.get('offer')} />,
  },
  {
    id: 'feature-split',
    title: 'Move to a follow-up',
    render: (address) => <FeatureSplit state={address.get('state')} look={address.get('look')} />,
  },
  {
    id: 'before-after-video',
    title: 'Before/after video',
    render: (address) =>
      address.get('state') === 'save-retry' ? (
        <RecordingSaveRetry />
      ) : address.get('state') === 'beats' ? (
        <BeatRecording />
      ) : (
        <VideoPairs state={address.get('state')} />
      ),
  },
  {
    id: 'request-video',
    title: 'Request changes: Require a before/after video',
    render: () => <RequestVideo />,
  },
  ...VARIANT_VIEWS,
  ...GROUP_PROCESS_LAUNCH_VIEWS,
  ...TRY_ON_PHONE_VIEWS,
  ...TEST_WITH_ME_VIEWS,
  ...SCRIPT_STEP_VIEWS,
  ...PROCESS_STEP_RULES_VIEWS,
  ...ONE_SHOT_START_VIEWS,
  ...TEMPLATE_VIEW_VIEWS,
  ...SPEND_LIMIT_VIEWS,
  ...DEPLOYMENT_VIEWS,
  ...MERGE_RECOVERY_VIEWS,
  ...MERGE_BASE_STOP_VIEWS,
  ...SIGN_OFF_PROOF_BASE_VIEWS,
  ...SIGN_OFF_ACTIONS_VIEWS,
  ...SIGN_OFF_DETAILS_VIEWS,
  ...PROJECT_SERVE_SETTINGS_VIEWS,
  ...GROUP_REFERENCE_ONLY_VIEWS,
  ...BUILD_LIMIT_AFTER_SAVE_VIEWS,
  ...PROJECT_CHECK_SETTINGS_VIEWS,
  ...RETRY_DEFINITIONS_VIEWS,
  ...WAITING_RETRY_NOTE_VIEWS,
  ...HOST_CHECK_CONSENT_VIEWS,
  ...MACHINE_TOOLS_VIEWS,
  ...SIGNOFF_CHIP_VIEWS,
  ...RUN_SIGN_OFF_OUTPUT_VIEWS,
  ...SUPERSEDED_FILINGS_VIEWS,
  ...PROOF_SCOPE_VIEWS,
  ...SIGNOFF_READING_VIEWS,
  ...CODE_REVIEW_LEFT_OPEN_VIEWS,
  ...AGENT_DEFERRED_NEEDS_YOU_VIEWS,
  ...HOST_PROOF_VIEWS,
  ...PLAN_WINDOW_VIEWS,
  ...CLI_PLAN_READ_VIEWS,
  ...CLI_AGENT_CARDS_VIEWS,
  ...FAKE_DATA_VIEWS,
  ...LIVE_CHECK_VIEWS,
  ...DECISION_NOTE_VIEWS,
  ...DISCARD_NOTES_VIEWS,
  ...LIVE_BACKEND_VIEWS,
  ...PR_FIRST_DELIVERY_VIEWS,
  ...GROUP_LEG_PUBLISH_VIEWS,
  ...GROUP_LEG_SETTINGS_VIEWS,
  ...GROUP_STOP_HELD_VIEWS,
  ...GROUP_STOP_NOTE_VIEWS,
  ...RUN_ANSWERS_VIEWS,
  ...TICKET_UPDATE_VIEWS,
  ...GROUP_REVIEW_HANDOFF_VIEWS,
  ...GROUP_SIGN_OFF_VIEWS,
  ...GROUP_SIGN_OFF_DEPLOY_VIEWS,
  ...REPO_UNCHANGED_SIGN_OFF_VIEWS,
  ...SIGN_OFF_RECORDING_SETTING_VIEWS,
  ...SIGN_OFF_EVIDENCE_VIEWS,
  ...GROUP_SIGN_OFF_DEMO_VIEWS,
  ...GROUP_RUN_HEADER_VIEWS,
  ...RUN_SLOTS_VIEWS,
  ...TICKET_FEEDBACK_VIEWS,
  ...NAMED_LANDING_VIEWS,
  ...GROUP_ADD_REPO_VIEWS,
  ...SETTLE_RUN_PROPOSAL_VIEWS,
  ...COMMITTED_NOTHING_VIEWS,
  ...GROUP_PACKAGE_PUBLISH_VIEWS,
  ...FILE_PREVIEW_VIEWS,
  ...GIT_CREDENTIAL_VIEWS,
  ...GIT_CREDENTIAL_TOKEN_VIEWS,
  ...FILE_TREE_VIEWS,
  ...SHOWN_FILE_VIEWS,
  ...USAGE_SOURCE_VIEWS,
  ...USAGE_PAGE_VIEWS,
  FILE_PANE_INCOMING_VIEW,
  ...TICKET_VIEWS,
  ...CHAT_MADE_LINKS_VIEWS,
  ...SEND_TO_DEVELOPER_VIEWS,
  ...RETRY_NOTE_DETAIL_VIEWS,
  ...RETRY_OPTIONAL_NOTE_VIEWS,
  ...READY_ANSWER_VIEWS,
  ...HAND_FINISH_VIEWS,
  ...NOTE_CAP_VIEWS,
  ...LEG_WAITING_ON_YOU_VIEWS,
  ...PLANNING_RUN_BUILD_VIEWS,
  ...ACCEPT_REQUEST_STOP_VIEWS,
  ...STOP_CAUSE_VIEWS,
  ...MANAGER_PICK_VIEWS,
  ...BACKGROUND_JOB_VIEWS,
  ...COLLEAGUE_REVIEW_VIEWS,
  ...SLACK_REVIEW_VIEWS,
  ...MCP_SERVER_CLIENT_VIEWS,
  ...REVIEW_MERGE_CHECKS_VIEWS,
  ...RECORDING_SITES_VIEWS,
  ...SIGN_IN_SESSION_VIEWS,
  ...CLI_SIGN_IN_VIEWS,
  ...CLI_IMAGE_UPDATE_VIEWS,
  ...BILLING_KEY_CAPTURE_VIEWS,
  ...AWS_SIGN_IN_VIEWS,
  ...CONNECTION_SCOPE_VIEWS,
  ...CONNECTION_KINDS_VIEWS,
  ...IN_APP_SIGN_IN_VIEWS,
  ...REVIEW_RUN_ROUNDS_VIEWS,
  ...REVIEW_CLOSE_VIEWS,
  ...REVIEW_RUN_PAGE_VIEWS,
  ...RUN_WAITS_FOR_VIEWS,
  ...TICKET_TAB_VIEWS,
  ...TAKE_TOGETHER_VIEWS,
  ...TICKET_RUN_VIEWS,
  ...REVIEW_CHAT_SLOT_VIEWS,
  ...REVIEW_GAP_VIEWS,
  ...STOP_CHANGED_VIEWS,
  ...SIGN_OFF_DECISIONS_VIEWS,
  ...ALREADY_HANDLED_VIEWS,
  ...GROUP_RUN_ADD_LEG_VIEWS,
  ...GROUP_STORY_VIEWS,
  ...OWNER_TOOLS_VIEWS,
  ...PLAN_APPROVED_VIEWS,
  ...GROUP_PLAN_HOLD_VIEWS,
  ...NEW_PACKAGE_VIEWS,
  ...STORY_PLAN_REVIEW_VIEWS,
  ...ALREADY_BUILT_VIEWS,
  ...CAUSE_ASK_VIEWS,
  ...RUN_THROUGH_VIEWS,
  ...TRY_IT_VIEWS,
  ...CHECK_RUN_VIEWS,
  ...QUEUED_WORK_VIEWS,
  ...SUPERVISOR_QUEUE_VIEWS,
  ...SCOPE_MEMORY_VIEWS,
  ...MANAGER_FINDING_VIEWS,
  ...MANAGER_WAIT_VIEWS,
  ...LAUNCH_MANAGER_VIEWS,
  ...FULL_AUTO_VIEWS,
  ...MANAGER_CHIP_VIEWS,
  ...MANAGER_TAB_VIEWS,
  ...RUN_THROUGH_ISSUE_REVIEW_VIEWS,
  ...EVIDENCE_LINK_VIEWS,
  ...AGENT_PAUSE_VIEWS,
  ...APP_RUN_STRIP_VIEWS,
  ...APP_NOTE_VIEWS,
  ...ATTACHMENT_POINTING_VIEWS,
  ...POINTING_VIEWS,
  ...GROUP_SEARCH_VIEWS,
  ...SCREENSHOT_ANNOTATION_VIEWS,
  ...REMOTE_BROWSER_VIEWS,
  ...BROWSER_RECORDING_VIEWS,
  ...CHAT_MESSAGING_VIEWS,
  ...VIDEO_TIMELINE_VIEWS,
  ...CHAT_RECORDING_VIEWS,
  ...TRAINER_SUGGESTION_VIEWS,
  ...STORY_WRITE_CARD_VIEWS,
  ...GIT_FILE_STATUS_ICON_VIEWS,
  ...GIT_RENAMED_ROW_VIEWS,
  ...DOCKER_DISK_VIEWS,
  ...MACHINE_CHECK_LIMITS_VIEWS,
  ...SHARED_RUN_VIEWS,
  ...RUN_CHAT_QUIET_VIEWS,
  ...GOAL_LOOP_VIEWS,
]
