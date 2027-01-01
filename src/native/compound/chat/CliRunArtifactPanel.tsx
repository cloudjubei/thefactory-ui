import PlanWindowChip from '../chips/PlanWindowChip'
import { planWindowChip } from '../../../headless/utils/planWindowUsage'
import { gitDiffChangeFile } from '../../../headless/utils/processRunChanges'
import RichText from '../files/RichText'
import ReferenceTextarea from '../files/ReferenceTextarea'
import { useCanonicalizeReferences } from '../../../headless/contexts/ReferenceRenderingContext'
import { useBranchCommits } from '../../../headless/hooks/useBranchCommits'
import { viewedFilesProgress } from '../../../headless/utils/runReview'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import type { FilesEmittedFilePreview } from '../../../headless/api'
import { answerFeatureQuestion } from '../../../headless/api'
import {
  aggregateTestCounts,
  approveActionDescriptors,
  approveActionRequest,
  mergeWhenGreenNotice,
  MERGE_SHAPE_CHOICES,
  PROCESS_INTEGRATION_SHADOW,
  censusFeatures,
  capabilitySetupHandler,
  checkMethodRows,
  earnedApproveActions,
  formatChangeRequestMessage,
  groupEvidence,
  isSupersededFiling,
  partitionFilings,
  handoffRequest,
  incompleteStoryReason,
  alreadyOnBaseView,
  isReviewReasonValid,
  commitReceiptFiles,
  landFailureSummary,
  mergeNotice,
  openFeatureQuestions,
  reviewActionMode,
  reviewChangeCounts,
  reviewTabOrder,
  reviewTabs,
  runReports,
  runThroughReport,
  tryItView,
  withoutRunThroughFilings,
  runReviewFacts,
  screenPairFileStem,
  screenPairs,
  signoffVerdict,
  useCliRunArtifact,
  useReviewEvidence,
  useRunChatDraft,
  useStories,
  verdictSummary,
  mergeAfterApprovalOf,
  ranReviewChecks,
  reviewCheckGroups,
  type ApproveActionDescriptor,
  checkRunWorkingLabel,
  runningCheckMethod,
  type CheckMethodId,
  type CheckActionHost,
  type CheckMethodRow,
  type HandoffPurpose,
  type HandoffRequest,
  type ReviewTabId,
  processStepFinishedView,
  chatChangesNotice,
  heldChatChangesNote,
  CHAT_CHANGES_COPY,
  chatChangesHeader,
  discardedEditPaths,
  openChangesNoticeView,
  reviewOnBaseOfferView,
  useChatOpenChanges,
  useReviewOnBase,
  withDiscardNotes,
  withDiscardWarnings,
} from '../../../headless'
import { nativeAlpha, nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'
import { Modal } from '../../primitives/Modal'
import Tooltip from '../../primitives/Tooltip'
import CostChip from '../chips/CostChip'
import RefChip from '../chips/RefChip'
import { AlreadyOnBaseLine } from './AlreadyOnBaseLine'
import SupersededFilings from '../process/SupersededFilings'
import { OpenChangesNotice } from './OpenChangesNotice'
import { ReviewOnBaseOffer } from './ReviewOnBaseOffer'
import {
  ChangesTab,
  CheckChipRow,
  ChecksTab,
  ComparisonOverlay,
  DecisionBar,
  DurationPill,
  ReportTab,
  ReviewTabBar,
  RunModelChip,
  ScreensTab,
  VerdictBadge,
  RunThroughTab,
  TryItTab,
  WalkthroughTab,
  WorkBar,
  toneChip,
  toneText,
  type ChangeFile,
  type SaveFileHandler,
} from './signoff'

export type CliRunArtifactPanelProps = {
  /** The CLI run whose workspace diff to surface (from the message's `cliRunId`). */
  runId: string
  /** Project whose checkout the diff previews against + applies onto. */
  projectId: string
  /** Reference time in epoch milliseconds for the plan window; defaults to the current time. */
  planWindowNow?: number
  /**
   * Sends a message into the chat this panel sits in.
   *
   * Wired so "Request changes" and every hand-off reach the AGENT and not just
   * the run record: the notes are the whole point of the action, and a verdict
   * nobody is told about cannot produce the change the user asked for.
   */
  onSendMessage?: (text: string) => void | Promise<void>
  /**
   * Puts a message in this chat's composer for the person to edit and send —
   * how a missing check is offered to the agent to set up. A process-owned run
   * drafts into its run's chat instead, when the pipeline provides one.
   */
  onDraftMessage?: (text: string) => void
  /** Opens the run's review branch in the app's Git view, when the host has one. */
  onOpenGit?: () => void
  /**
   * Returns to the pipeline this run is a step of — a process-owned run decides
   * nothing here, so this is the way back to where its outcome and the next
   * stages live. Only meaningful (and only shown) when the run is process-owned.
   */
  onBackToPipeline?: (processRunId: string) => void
  /**
   * Puts a file where the user can reach it. Omitted when the host has no way
   * to — every save affordance then stays hidden rather than failing on press.
   */
  onSaveFile?: SaveFileHandler
  /**
   * Drawn as a card of its own, with its head (the default) — or bare, filling
   * the review screen it is opened in, whose own head says what it is: then it
   * scrolls itself, with its decision pinned at the bottom.
   */
  framed?: boolean
}

const TEST_METHODS: readonly CheckMethodId[] = ['tests']
const BUILD_METHODS: readonly CheckMethodId[] = ['types', 'lint', 'format', 'build', 'uitests']

function previewToChangeFile(file: FilesEmittedFilePreview, applied: boolean): ChangeFile {
  const status: ChangeFile['status'] =
    file.status === 'added' ? 'A' : file.status === 'deleted' ? 'D' : 'M'
  const note = file.unsafePath
    ? 'Unsafe path — will not be applied.'
    : file.contentUnavailable
      ? 'Binary or oversized content — cannot be applied from the artifact.'
      : file.unchanged
        ? 'No changes — already applied.'
        : undefined
  return {
    path: file.path,
    status,
    ...(file.patch ? { patch: file.patch } : {}),
    ...(note ? { note } : {}),
    ...(file.conflict && !applied
      ? { warning: 'conflict — this file changed in the project after the agent ran' }
      : {}),
  }
}

function timeLabel(epochMs: number | undefined): string | undefined {
  if (!epochMs) return undefined
  return new Date(epochMs).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

/**
 * The sign-off surface for a landed run: a verdict line, the nine-method
 * "what was checked" row, the evidence in tabs that exist only when that proof
 * was filed, and a decision bar whose primary action is earned by the evidence.
 * Everything it derives comes from headless, so it renders the same facts the
 * same way as the web panel.
 */
export default function CliRunArtifactPanel({
  runId,
  projectId,
  planWindowNow,
  onSendMessage,
  onDraftMessage,
  onOpenGit,
  onBackToPipeline,
  onSaveFile,
  framed = true,
}: CliRunArtifactPanelProps) {
  const { theme, status } = useNativeTheme()
  const {
    artifact,
    review,
    verification,
    verdict,
    diffReview,
    reviewInProgress,
    storyId,
    chatContextId,
    processRunId,
    processRole,
    landFailure,
    runModel,
    planUsage,
    cancelWork,
    startedAtMs,
    cost,
    durationMs,
    loading,
    preview,
    previewLoading,
    loadPreview,
    reload,
    apply,
    applying,
    applyResult,
    discard,
    discarding,
    reviewDiff,
    reviewLoading,
    loadReviewDiff,
    viewedFiles,
    setFileViewed,
    merging,
    mergeResult,
    verify,
    verifying,
    verifyingCheckIds,
    verifyStartedAtMs,
    verificationApproaches,
    projectChecks,
    verificationPlatform,
    loadVerificationPlan,
    planLoading,
    requestReview,
    requestingReview,
    approve,
    approving,
    approveResult,
    destinationBranch,
    reject,
    rejecting,
    requestChanges,
    requestingChanges,
    error,
  } = useCliRunArtifact(runId, projectId)

  // A run OWNED by a process: evidence is shown read-only, but the verdict and
  // sign-off belong to the pipeline — no decision bar, no story gate, no verdict
  // headline, and viewing the diff files no "proof". Mirrors the web peer.
  const reportOnly = processRunId !== undefined
  const runChatDraft = useRunChatDraft()
  const onSetUp = capabilitySetupHandler(reportOnly ? runChatDraft : onDraftMessage, {
    ...(projectChecks ? { projectChecks } : {}),
    ...(verificationPlatform ? { platform: verificationPlatform } : {}),
    approaches: verificationApproaches,
    inRun: reportOnly,
  })

  const [reasonFor, setReasonFor] = useState<'rejected' | 'changes-requested' | undefined>()
  const [reason, setReason] = useState('')
  const canonicalize = useCanonicalizeReferences()
  // Every hook stays ABOVE the early returns below — React counts hooks per
  // render, and a hook after `if (loading) return null` is the "rendered more
  // hooks than during the previous render" crash.
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [answering, setAnswering] = useState<string | undefined>()
  const [pendingApprove, setPendingApprove] = useState<ApproveActionDescriptor | undefined>()
  const [approveNote, setApproveNote] = useState('')
  const [approveMessage, setApproveMessage] = useState('')
  const [mergeAs, setMergeAs] = useState('')
  const openApprove = (action: ApproveActionDescriptor) => {
    setApproveNote('')
    setApproveMessage('')
    setMergeAs('')
    setPendingApprove(action)
  }
  const approveRequest = pendingApprove
    ? approveActionRequest(pendingApprove, {
        note: approveNote,
        message: approveMessage,
        mergeAs,
        ...(destinationBranch ? { expectedTargetBranch: destinationBranch } : {}),
      })
    : undefined
  const [pendingHandoff, setPendingHandoff] = useState<
    { row: CheckMethodRow; request: HandoffRequest } | undefined
  >()
  const [sentHandoff, setSentHandoff] = useState<string | undefined>()
  const [activeTab, setActiveTab] = useState<ReviewTabId | undefined>()
  const [openPairKey, setOpenPairKey] = useState<string | undefined>()
  const [cancelling, setCancelling] = useState(false)
  const { getStory } = useStories()
  // Only a run with something to sign off loads its proof. Most of a chat's
  // turns change nothing, and each one fetching its evidence and the
  // verification plan — again on every chat update — held up the turns' own
  // transcripts behind a queue of requests whose answer was never shown.
  // Changes a later turn captured again, or the person discarded, have no review
  // left: their sign-off says so and loads nothing.
  const settledNotice = chatChangesNotice(artifact)
  // A change its base already holds has nothing left to review: one line says
  // so, and nothing of a review loads behind it.
  const alreadyOnBase = alreadyOnBaseView(landFailure)
  const reviewable =
    settledNotice === undefined &&
    alreadyOnBase === undefined &&
    (artifact !== undefined || landFailure !== undefined || reportOnly)
  const evidence = useReviewEvidence(reviewable ? projectId : undefined, {
    runId,
    ...(storyId ? { storyId } : {}),
  })
  const openChanges = useChatOpenChanges(
    !reportOnly && settledNotice === undefined && artifact !== undefined && chatContextId
      ? { projectId, chatContextId }
      : undefined,
  )
  const onBase = useReviewOnBase(
    !reportOnly &&
      settledNotice === undefined &&
      review &&
      !review.shadow &&
      review.landedAt !== undefined &&
      review.mergedAt == null &&
      review.rejectedAt == null
      ? { runId, projectId }
      : undefined,
  )

  useEffect(() => {
    if (error || settledNotice !== undefined || alreadyOnBase !== undefined) return
    // Load eagerly (not gated on a tab) so the decision bar reflects the real diff
    // state from the start. `error` gates the retry so a failing load cannot
    // refire forever.
    if (review) {
      // Report-only (process-owned) loads the diff for VIEWING but never records
      // it as reviewed — the pipeline owns this run's verdict.
      if (!reviewDiff && !reviewLoading) void loadReviewDiff()
    } else if (artifact && !preview && !previewLoading) {
      void loadPreview()
    }
  }, [
    review,
    reviewDiff,
    reviewLoading,
    loadReviewDiff,
    artifact,
    preview,
    previewLoading,
    error,
    loadPreview,
    reportOnly,
    settledNotice,
    alreadyOnBase,
  ])

  // The verification plan is what tells "not run" apart from "not set up", so
  // it loads with the panel rather than behind a link.
  useEffect(() => {
    if (reviewable && verificationApproaches.length === 0 && !planLoading)
      void loadVerificationPlan()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewable])

  const census = storyId ? censusFeatures(getStory(storyId)?.features ?? []) : undefined
  const storyIncomplete = census ? incompleteStoryReason(census) : undefined
  const openQuestions = storyId ? openFeatureQuestions(getStory(storyId)?.features ?? []) : []

  const { current: currentFilings, superseded: supersededFilings } = useMemo(
    () => partitionFilings(evidence.tiles),
    [evidence.tiles],
  )
  const currentRefs = useMemo(
    () => evidence.refs.filter((ref) => !isSupersededFiling(ref)),
    [evidence.refs],
  )
  const methodRows = useMemo(
    () =>
      checkMethodRows({
        verification,
        approaches: verificationApproaches,
        evidence: currentRefs,
        ...(verdict?.by ? { verdictBy: verdict.by } : {}),
        // Whether the change was actually READ, from its OWN record — the
        // `judge` step writes it, and so does opening the Changes tab. It was
        // once keyed off the verdict, which nothing ever set to
        // `reviewer-agent`, so `diff` could never pass and the headline could
        // never reach `proven` in any client however much evidence a run made.
        ...(diffReview ? { diffReview } : {}),
        ...(projectChecks ? { projectChecks, now: Date.now() } : {}),
      }),
    [verification, verificationApproaches, currentRefs, verdict?.by, diffReview, projectChecks],
  )
  const headline = useMemo(
    () =>
      signoffVerdict({
        rows: methodRows,
        verified: verification !== undefined,
        ...(storyIncomplete ? { storyIncomplete } : {}),
      }),
    [methodRows, verification, storyIncomplete],
  )
  const shownFilings = useMemo(() => withoutRunThroughFilings(currentFilings), [currentFilings])
  const runThrough = useMemo(
    () => runThroughReport(currentFilings, currentFilings),
    [currentFilings],
  )
  const tryIt = useMemo(() => tryItView(currentFilings), [currentFilings])
  const evidenceGroups = useMemo(
    () => groupEvidence(shownFilings, { baseSha: review?.baseSha }),
    [shownFilings, review?.baseSha],
  )
  const pairs = useMemo(() => screenPairs(evidenceGroups), [evidenceGroups])
  const recordings = shownFilings.filter(
    (t) => t.ref.kind === 'recording' || t.ref.kind === 'trace',
  )
  const reports = runReports(shownFilings)
  const { tests: testChecks, build: buildChecks } = reviewCheckGroups(verification)
  // The Tests badge counts TESTS, not layers.
  const testTotals = aggregateTestCounts(testChecks)
  const dangerText = toneText('danger', theme)

  // The completion moment: the evidence changes underneath the reader. Say so in
  // a line at the top rather than yanking them anywhere — the chips above may
  // have moved while they were reading. ABOVE the early returns: a hook that
  // runs on only some renders is the "rendered more hooks" crash.
  // The branch's own commits, for the Changes header; without them the header
  // has no count and the diff still shows.
  const commits = useBranchCommits(projectId, review)

  const isWorking = reviewInProgress || verifying || requestingReview !== undefined
  const wasWorking = useRef(false)
  useEffect(() => {
    if (isWorking) {
      wasWorking.current = true
      return
    }
    if (!wasWorking.current) return
    wasWorking.current = false
    setSentHandoff(
      `The work finished and the evidence was re-filed at ${new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })} — the chips above may have changed while you were reading.`,
    )
  }, [isWorking])

  // Plan usage belongs to the run, not to its change card. Keep it visible
  // when the normal review header is absent or replaced by a notice.
  const planChip = planUsage ? (
    <PlanWindowChip view={planWindowChip(planUsage, planWindowNow ?? Date.now())} />
  ) : null
  const planOnlyHeader = planChip ? (
    <View
      style={{ marginTop: 8, alignItems: 'flex-start', paddingHorizontal: 12, paddingVertical: 8 }}
    >
      {planChip}
    </View>
  ) : null

  if (loading) return planOnlyHeader
  if (!artifact && error) {
    return (
      <>
        {planOnlyHeader}
        <Text style={{ marginTop: 8, fontSize: 12, color: dangerText }}>
          Failed to load agent changes: {error}{' '}
          <Text style={{ textDecorationLine: 'underline' }} onPress={reload}>
            Retry
          </Text>
        </Text>
      </>
    )
  }
  // A verifier / judge / capture run changes no files, so it has no emitted
  // artifact — but it DID produce a verdict, checks and evidence. Report-only
  // (process-owned) runs must still render that review surface, or opening one
  // falls back to the raw transcript instead of the agreed report view.
  const hasReviewContent =
    verification !== undefined ||
    testChecks.length + buildChecks.length > 0 ||
    evidence.refs.length > 0
  if (!artifact && !landFailure && !(reportOnly && hasReviewContent)) return planOnlyHeader
  if (settledNotice) {
    return (
      <>
        {planOnlyHeader}
        <Text style={{ marginTop: 8, fontSize: 12, color: theme.text.secondary }}>
          {settledNotice}
        </Text>
      </>
    )
  }

  if (alreadyOnBase) {
    return (
      <>
        {planOnlyHeader}
        <AlreadyOnBaseLine
          text={alreadyOnBase.text}
          {...(alreadyOnBase.sha
            ? {
                change: {
                  files: commitReceiptFiles(artifact?.payload.files ?? []),
                  ...(alreadyOnBase.subject ? { message: alreadyOnBase.subject } : {}),
                },
              }
            : {})}
        />
      </>
    )
  }

  const files = artifact?.payload.files ?? []
  const counts = reviewChangeCounts(files)
  const changesHeader = chatChangesHeader({
    fileCount: counts.total,
    ...(review ? { branch: review.branch, shadow: review.shadow === true } : {}),
  })
  const noticeView = openChangesNoticeView({ runId, ...openChanges }, Date.now())
  // A process step that emitted files is the developer/editing step: its terminal
  // view is a hand-off + its diff, not the verifier's review surface (see the web
  // peer for the full rationale).
  const finishedView = processStepFinishedView({
    changedFiles: artifact !== undefined,
    ...(processRole ? { role: processRole } : {}),
  })
  const isHandoffRun = reportOnly && finishedView.kind === 'handoff'
  const applyResultData = applyResult?.kind === 'files-emitted' ? applyResult : undefined
  const appliedOk =
    !!applyResultData &&
    applyResultData.errors.length === 0 &&
    applyResultData.added.length +
      applyResultData.modified.length +
      applyResultData.deleted.length >
      0
  const isApplied = appliedOk || artifact?.appliedAt != null
  const isMerged = mergeResult?.ok === true || review?.mergedAt != null
  const conflictCount = preview?.files.filter((f) => f.conflict).length ?? 0

  const discarded = discardedEditPaths(artifact)
  const changeFiles: ChangeFile[] = withDiscardWarnings(
    review
      ? (reviewDiff?.files ?? []).map(gitDiffChangeFile)
      : (preview?.files ?? []).map((f) => previewToChangeFile(f, isApplied)),
    discarded,
  )
  const { files: shownFiles, loose: looseNotes } = withDiscardNotes(
    changeFiles,
    openChanges.openChanges?.runId === runId ? openChanges.openChanges.discardNotes : undefined,
  )
  const changesKnown = review ? reviewDiff !== undefined : preview !== undefined
  // GitHub's "Viewed": the user marks each file read; the change is read once all are.
  const viewedChanges =
    review?.headSha && reviewDiff
      ? {
          progress: viewedFilesProgress(
            changeFiles.map((f) => f.path),
            viewedFiles,
            review.headSha,
          ),
          onToggle: (path: string, viewed: boolean) => void setFileViewed(path, viewed),
        }
      : undefined
  const tabs = reviewTabs({
    screens: pairs.length,
    walkthroughs: recordings.length,
    reports: reports.length,
    testCount: testTotals?.total ?? 0,
    testChecks: ranReviewChecks(testChecks).length,
    buildChecks: ranReviewChecks(buildChecks).length,
    changedFiles: changesKnown ? changeFiles.length : files.length > 0 ? files.length : undefined,
    ...(runThrough ? { runThrough: runThrough.state } : {}),
    ...(tryIt ? { tryIt: tryIt.state } : {}),
  })
  const currentTab: ReviewTabId =
    activeTab && tabs.some((t) => t.id === activeTab) ? activeTab : (tabs[0]?.id ?? 'changes')

  const approveOptions = approveActionDescriptors({
    shadow: review?.shadow === true,
    branch: review?.branch ?? 'the review branch',
    baseBranch: destinationBranch ?? 'the working branch',
    hasRemote: true,
    fileCount: counts.total,
  })
  const confirming =
    pendingApprove &&
    (approveOptions.find((option) => option.action === pendingApprove.action) ?? pendingApprove)
  const earned = earnedApproveActions(approveOptions, headline.key)
  const facts = runReviewFacts({ cost, durationMs })
  const notice = mergeNotice(mergeResult, { shadow: review?.shadow === true })
  const armedNotice = mergeWhenGreenNotice(review)
  const decided = verdict ? verdictSummary(verdict) : undefined
  const landing = landFailure ? landFailureSummary(landFailure) : undefined
  const actionMode = reviewActionMode({
    verdict,
    hasReviewBranch: !!review,
    partOfStoryRun: storyId !== undefined,
    ...(landFailure ? { landFailureReason: landFailure.reason } : {}),
  })
  const mergeAfterApproval =
    actionMode === 'actions' && !reportOnly
      ? mergeAfterApprovalOf(verdict, review, approveOptions)
      : undefined
  const busy = merging || approving || rejecting || requestingChanges
  const onBaseView =
    actionMode === 'actions' && !isMerged && !decided ? reviewOnBaseOfferView(onBase) : undefined
  const reasonValid = isReviewReasonValid(reason)
  const capturedLabel = timeLabel(
    currentRefs.length > 0 ? Math.min(...currentRefs.map((r) => r.createdAt)) : undefined,
  )
  const busyMethod: CheckMethodId | undefined = verifying
    ? runningCheckMethod(methodRows, verifyingCheckIds)
    : requestingReview
      ? methodRows.find(
          (r) => r.action.kind === 'request' && r.action.approachId === requestingReview,
        )?.id
      : undefined
  const working = reviewInProgress
    ? 'Verifying the change on a device'
    : verifying
      ? checkRunWorkingLabel(verifyingCheckIds, [...testChecks, ...buildChecks])
      : requestingReview
        ? `Capturing ${methodRows.find((r) => r.id === busyMethod)?.noun ?? 'evidence'}`
        : undefined

  const approveDisabledReason =
    storyIncomplete ?? (!reviewDiff && review ? 'Loading the diff…' : undefined)

  const danger = toneChip('danger', theme, status)
  const landingTone = landing ? toneChip(landing.tone, theme, status) : undefined
  // A process-owned run is a STAGE, not a sign-off — a verdict-coloured marker
  // would imply a decision this surface does not make. Neutral for report-only.
  const headMarker = reportOnly
    ? { bg: theme.surface.raised, fg: theme.text.muted }
    : headline.key === 'proven'
      ? status.done
      : headline.key === 'failed'
        ? status.stuck
        : status.review

  const censusLook = census
    ? toneChip(census.signOffReady ? 'positive' : 'warning', theme, status)
    : undefined
  const done = status.done

  // Only ever called for a row whose action is `run` — both call sites gate on
  // it — so every path here is the project's own verification pass.
  // Every capture in the set, each named by its walkthrough position so the
  // saved folder reads in the order the reviewer walked it.
  const savePair = async (pair: (typeof pairs)[number]) => {
    if (!onSaveFile) return
    const stem = screenPairFileStem(pair)
    // Fetch bytes at save time so a screen never scrolled to still saves.
    if (pair.before) {
      const uri = await evidence.loadImage(pair.before.ref.id, pair.before.ref.mediaType)
      if (uri) void onSaveFile({ name: `${stem}-before.png`, dataUri: uri })
    }
    if (pair.after) {
      const uri = await evidence.loadImage(pair.after.ref.id, pair.after.ref.mediaType)
      if (uri) void onSaveFile({ name: `${stem}-after.png`, dataUri: uri })
    }
  }
  const saveAllScreens = async () => {
    if (!onSaveFile) return
    for (const pair of pairs) await savePair(pair)
  }

  const cancelReview = () => {
    setCancelling(true)
    void cancelWork().finally(() => setCancelling(false))
  }

  const runMethod = () => {
    void verify()
  }

  const runChecks = reportOnly ? undefined : (checkIds: readonly string[]) => void verify(checkIds)

  // EVERY hand-off confirms, capture included: it spends an agent run, and the
  // button's own ellipsis promises a step before anything happens.
  const requestMethod = (row: CheckMethodRow, purpose: HandoffPurpose) => {
    setPendingHandoff({ row, request: handoffRequest(row, purpose, { branch: review?.branch }) })
  }

  const checkActions: CheckActionHost = {
    canRequest: onSendMessage !== undefined,
    onRun: runMethod,
    onRequest: requestMethod,
  }

  const confirmHandoff = () => {
    if (!pendingHandoff) return
    const { row, request } = pendingHandoff
    setPendingHandoff(undefined)
    const approachId = row.action.kind === 'request' ? row.action.approachId : undefined
    if (request.purpose === 'capture' && approachId) void requestReview(approachId, row.label)
    else if (onSendMessage) void onSendMessage(request.message)
    setSentHandoff(`Asked the agent — ${request.buttonLabel.replace(/^Ask the agent to /, '')}.`)
  }

  const submitAnswer = async (q: { questionId: string; featureId: string }) => {
    const answer = canonicalize((answers[q.questionId] ?? '').trim())
    if (!projectId || !storyId || answer.length === 0) return
    setAnswering(q.questionId)
    try {
      await answerFeatureQuestion({
        path: { projectId, storyId, featureId: q.featureId },
        body: { questionId: q.questionId, answer },
        throwOnError: true,
      })
      setAnswers((prev) => ({ ...prev, [q.questionId]: '' }))
    } finally {
      setAnswering(undefined)
    }
  }

  const openReason = (decision: 'rejected' | 'changes-requested') => {
    setReasonFor(decision)
    setReason('')
  }

  const submitReason = () => {
    if (!reasonFor || !reasonValid) return
    const decision = reasonFor
    const text = canonicalize(reason)
    setReasonFor(undefined)
    setReason('')
    if (decision === 'rejected') {
      void reject(text)
      return
    }
    void (async () => {
      await requestChanges(text)
      const message = formatChangeRequestMessage(text)
      if (message !== undefined) await onSendMessage?.(message)
    })()
  }

  return (
    <View
      style={
        framed
          ? {
              marginTop: 8,
              borderRadius: nativeRadii[2],
              borderWidth: 1,
              borderColor: theme.border.default,
              backgroundColor: theme.surface.raised,
              overflow: 'hidden',
            }
          : { flex: 1 }
      }
    >
      {/* Head — the run as a tool row: what, where, how long. */}
      {framed ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderBottomWidth: 1,
            borderBottomColor: theme.border.subtle,
          }}
        >
          {/* The head carries the verdict's colour too, so the run's state is
            readable before the eye reaches the verdict line below. */}
          <View
            style={{
              width: 16,
              height: 16,
              borderRadius: nativeRadii.round,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: headMarker.bg,
            }}
          >
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: nativeRadii.round,
                backgroundColor: headMarker.fg,
              }}
            />
          </View>
          <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
            {reportOnly
              ? 'Stage output'
              : artifact
                ? changesHeader.title
                : 'Agent changes were not committed'}
          </Text>
          {!reportOnly && artifact ? (
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>{changesHeader.meta}</Text>
          ) : null}
          {review && !review.shadow ? (
            <Tooltip
              content={
                <Text style={{ fontSize: 12, color: theme.text.primary, maxWidth: 260 }}>
                  Its own branch — every commit this agent made lives here. Your own branch is
                  untouched until you approve.
                </Text>
              }
            >
              <RefChip kind="branch" value={review.branch} />
            </Tooltip>
          ) : null}
          <RunModelChip model={runModel} />
          {planChip}
          <View style={{ flex: 1 }} />
          {/* Time and money together at the top right — see the web peer. The
            cost sat on the LEFT of the spacer, reading as a footnote to the
            model chip rather than as what the run cost. */}
          {facts.durationLabel || facts.costLabel ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {facts.durationLabel ? <DurationPill label={facts.durationLabel} /> : null}
              {facts.costLabel ? (
                <CostChip
                  label={facts.costLabel}
                  cost={facts.cost}
                  title="This run"
                  appearance="text"
                  textStyle={{ fontSize: 11, fontWeight: '600', color: theme.text.primary }}
                />
              ) : null}
            </View>
          ) : null}
        </View>
      ) : (
        planOnlyHeader
      )}

      <ReviewBody scrolls={!framed}>
        {noticeView ? (
          <OpenChangesNotice
            view={noticeView}
            onDiscard={() => void openChanges.discard()}
            onRebuild={() => void openChanges.rebuild()}
          />
        ) : null}
        {sentHandoff ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              borderRadius: nativeRadii[2],
              borderWidth: 1,
              borderColor: done.softBorder,
              backgroundColor: done.softBg,
              paddingHorizontal: 10,
              paddingVertical: 6,
            }}
          >
            <Text style={{ flex: 1, fontSize: 12, color: done.softFg }}>{sentHandoff}</Text>
            <Pressable accessibilityRole="button" onPress={() => setSentHandoff(undefined)}>
              <Text style={{ fontSize: 11, textDecorationLine: 'underline', color: done.softFg }}>
                Dismiss
              </Text>
            </Pressable>
          </View>
        ) : null}

        {openQuestions.length > 0 ? (
          <>
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>
              Sign-off is a final decision, so it waits until the agent has nothing left to settle.
              Answer this and the review opens.
            </Text>
            <View
              style={{
                gap: 8,
                padding: 8,
                borderRadius: nativeRadii[2],
                borderWidth: 1,
                borderColor: nativeAlpha(theme.accent.primary, 0.25),
                backgroundColor: nativeAlpha(theme.accent.primary, 0.05),
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '500', color: theme.text.secondary }}>
                {openQuestions.length === 1
                  ? 'The agent has a question'
                  : `The agent has ${openQuestions.length} questions`}
              </Text>
              {openQuestions.map((q) => (
                <View key={q.questionId} style={{ gap: 4 }}>
                  <RichText text={q.question} textColor={theme.text.primary} />
                  <Text style={{ fontSize: 11, color: theme.text.secondary }}>
                    {`on ${q.featureTitle}`}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ flex: 1 }}>
                      <ReferenceTextarea
                        rows={1}
                        value={answers[q.questionId] ?? ''}
                        placeholder="Your answer — this unblocks the feature"
                        onChangeText={(text) =>
                          setAnswers((prev) => ({ ...prev, [q.questionId]: text }))
                        }
                        onSubmit={() => void submitAnswer(q)}
                      />
                    </View>
                    <Button
                      size="sm"
                      disabled={
                        answering === q.questionId ||
                        (answers[q.questionId] ?? '').trim().length === 0
                      }
                      onPress={() => void submitAnswer(q)}
                    >
                      {answering === q.questionId ? 'Sending…' : 'Answer'}
                    </Button>
                  </View>
                </View>
              ))}
            </View>
          </>
        ) : (
          <>
            {reportOnly ? (
              // A process step reports; it never decides — the verdict + sign-off
              // happen in the pipeline. Show only what the step did and changed,
              // plus the way back to the pipeline to carry on to the next stage.
              <View
                style={{
                  gap: 8,
                  borderRadius: nativeRadii[2],
                  borderWidth: 1,
                  borderColor: theme.accent.softBorder,
                  backgroundColor: theme.accent.softBg,
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                }}
              >
                <View style={{ gap: 3 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: '600', color: theme.accent.softFg }}>
                    {finishedView.title}
                  </Text>
                  <Text style={{ fontSize: 12, color: theme.accent.softFg }}>
                    {finishedView.detail}
                  </Text>
                </View>
                {onBackToPipeline && processRunId ? (
                  <View style={{ flexDirection: 'row' }}>
                    <Button
                      size="sm"
                      variant="secondary"
                      onPress={() => onBackToPipeline(processRunId)}
                    >
                      Back to pipeline →
                    </Button>
                  </View>
                ) : null}
              </View>
            ) : (
              /* Verdict — the chip and the sentence say the same thing. */
              <View style={{ gap: 4 }}>
                <View
                  style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}
                >
                  <VerdictBadge verdict={headline} />
                  <Text
                    style={{
                      flexShrink: 1,
                      fontSize: 14,
                      fontWeight: '600',
                      color: theme.text.primary,
                    }}
                  >
                    {headline.title}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, color: theme.text.secondary }}>{headline.detail}</Text>
              </View>
            )}

            {!reportOnly && census && censusLook ? (
              <View
                style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}
              >
                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    borderRadius: nativeRadii.round,
                    borderWidth: 1,
                    borderColor: censusLook.border,
                    backgroundColor: censusLook.bg,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '500', color: censusLook.fg }}>
                    {census.label}
                  </Text>
                </View>
                {storyIncomplete ? (
                  <Text style={{ flexShrink: 1, fontSize: 11, color: theme.text.secondary }}>
                    {storyIncomplete}
                  </Text>
                ) : null}
              </View>
            ) : null}

            {/* What was checked — hidden on a hand-off (developer) run: those
              checks + screens are the VERIFIER's, filed against this run's id. */}
            {!isHandoffRun ? (
              <View style={{ gap: 6 }}>
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '600',
                    letterSpacing: 0.8,
                    textTransform: 'uppercase',
                    color: theme.text.muted,
                  }}
                >
                  What was checked
                </Text>
                <CheckChipRow
                  tabOrder={reviewTabOrder()}
                  rows={methodRows}
                  branch={review?.branch}
                  busyId={busyMethod}
                  // Report-only: the evidence index stays readable, but running or
                  // requesting a check from here is not offered — verification is
                  // the process's own step.
                  onOpenProof={setActiveTab}
                  actions={reportOnly ? undefined : checkActions}
                  {...(onSetUp ? { onSetUp } : {})}
                />
              </View>
            ) : null}

            {isHandoffRun ? (
              <ChangesTab
                projectId={projectId}
                {...(viewedChanges ? { viewed: viewedChanges } : {})}
                review={review}
                files={shownFiles}
                discardNotes={{
                  loose: looseNotes,
                  error: openChanges.noteError,
                  onAct: (id) => void openChanges.chooseAtNote(id),
                }}
                commits={commits}
                loading={review ? reviewLoading : previewLoading}
                error={error}
                onRetry={
                  review && !reviewDiff && !reviewLoading
                    ? () => void loadReviewDiff()
                    : !review && !preview && !previewLoading
                      ? () => void loadPreview()
                      : undefined
                }
                onOpenGit={review?.shadow ? undefined : onOpenGit}
              />
            ) : tabs.length > 0 ? (
              <View style={{ gap: 10 }}>
                <ReviewTabBar tabs={tabs} active={currentTab} onChange={setActiveTab} />
                {currentTab === 'screens' ? (
                  <ScreensTab
                    pairs={pairs}
                    onOpen={setOpenPairKey}
                    capturedLabel={capturedLabel}
                    onSaveAll={
                      onSaveFile && pairs.length > 0 ? () => void saveAllScreens() : undefined
                    }
                    onSavePair={onSaveFile ? (pair) => void savePair(pair) : undefined}
                    onRequestImage={evidence.requestImage}
                    capturing={working !== undefined}
                  />
                ) : currentTab === 'walkthrough' ? (
                  <WalkthroughTab
                    projectId={projectId}
                    recordings={recordings}
                    {...(onSaveFile ? { onSaveFile } : {})}
                  />
                ) : currentTab === 'try-it' && tryIt ? (
                  <TryItTab projectId={projectId} view={tryIt} />
                ) : currentTab === 'runthrough' && runThrough ? (
                  <RunThroughTab projectId={projectId} view={runThrough} />
                ) : currentTab === 'tests' ? (
                  <ChecksTab
                    methods={methodRows.filter((r) => TEST_METHODS.includes(r.id))}
                    checks={testChecks}
                    branch={review?.branch}
                    busyId={busyMethod}
                    actions={checkActions}
                    {...(onSetUp ? { onSetUp } : {})}
                    {...(runChecks ? { onRunChecks: runChecks } : {})}
                    {...(verifyingCheckIds ? { runningCheckIds: verifyingCheckIds } : {})}
                    emptyState={{
                      title: 'This project has no tests at all.',
                      body: 'Nothing here can be proven by running anything. Adding a suite is a code change, so it is work for the agent — and the one request from this panel that changes what every future run can prove.',
                    }}
                  />
                ) : currentTab === 'build' ? (
                  <ChecksTab
                    methods={methodRows.filter((r) => BUILD_METHODS.includes(r.id))}
                    checks={buildChecks}
                    branch={review?.branch}
                    busyId={busyMethod}
                    actions={checkActions}
                    {...(onSetUp ? { onSetUp } : {})}
                    {...(runChecks ? { onRunChecks: runChecks } : {})}
                    {...(verifyingCheckIds ? { runningCheckIds: verifyingCheckIds } : {})}
                  />
                ) : currentTab === 'report' ? (
                  <ReportTab reports={reports} onSaveFile={onSaveFile} />
                ) : (
                  <ChangesTab
                    projectId={projectId}
                    {...(viewedChanges ? { viewed: viewedChanges } : {})}
                    review={review}
                    files={shownFiles}
                    discardNotes={{
                      loose: looseNotes,
                      error: openChanges.noteError,
                      onAct: (id) => void openChanges.chooseAtNote(id),
                    }}
                    commits={commits}
                    loading={review ? reviewLoading : previewLoading}
                    error={error}
                    onRetry={
                      review && !reviewDiff && !reviewLoading
                        ? () => void loadReviewDiff()
                        : !review && !preview && !previewLoading
                          ? () => void loadPreview()
                          : undefined
                    }
                    onOpenGit={review?.shadow ? undefined : onOpenGit}
                  />
                )}
              </View>
            ) : null}
            {!isHandoffRun && supersededFilings.length > 0 ? (
              <SupersededFilings filings={supersededFilings} />
            ) : null}

            {discarded.size > 0 ? (
              <View
                style={{
                  borderRadius: nativeRadii[2],
                  borderWidth: 1,
                  borderColor: danger.border,
                  backgroundColor: danger.bg,
                  paddingHorizontal: 8,
                  paddingVertical: 6,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '500', color: danger.fg }}>
                  {CHAT_CHANGES_COPY.discardsUncommittedEditsCount(discarded.size)}
                </Text>
              </View>
            ) : null}

            {landing && landingTone ? (
              <View
                style={{
                  gap: 2,
                  borderRadius: nativeRadii[2],
                  borderWidth: 1,
                  borderColor: landingTone.border,
                  backgroundColor: landingTone.bg,
                  paddingHorizontal: 8,
                  paddingVertical: 6,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '500', color: landingTone.fg }}>
                  {landing.title}
                </Text>
                <Text style={{ fontSize: 12, color: landingTone.fg }}>{landing.message}</Text>
              </View>
            ) : null}
          </>
        )}
      </ReviewBody>

      {/* Foot — the decision, or the work in flight that has replaced it.
          Filling a screen of its own, it stays pinned under the scrolling review. */}
      {openQuestions.length === 0 ? (
        <View
          style={{
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderTopWidth: 1,
            borderTopColor: theme.border.subtle,
            ...(framed ? {} : { paddingBottom: 12, backgroundColor: theme.surface.base }),
          }}
        >
          {decided ? (
            <View style={{ gap: 2 }}>
              <Text
                style={{ fontSize: 12, fontWeight: '500', color: toneText(decided.tone, theme) }}
              >
                {`${decided.label} by ${decided.byLabel}`}
              </Text>
              {decided.notes ? (
                <RichText text={decided.notes} typedReferences textColor={theme.text.secondary} />
              ) : null}
              {mergeAfterApproval ? (
                <View style={{ marginTop: 6, gap: 6 }}>
                  <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                    {mergeAfterApproval.hint}
                  </Text>
                  <Button size="sm" disabled={busy} onPress={() => openApprove(mergeAfterApproval)}>
                    {mergeAfterApproval.label}
                  </Button>
                </View>
              ) : null}
            </View>
          ) : working ? (
            <WorkBar
              label={working}
              startedAtMs={verifying ? verifyStartedAtMs : startedAtMs}
              onCancel={reviewInProgress ? cancelReview : undefined}
              cancelling={cancelling}
            />
          ) : (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <View style={{ flexShrink: 1, minWidth: 0 }}>
                {notice ? (
                  <Text style={{ fontSize: 12, color: toneText(notice.tone, theme) }}>
                    {notice.message}
                  </Text>
                ) : armedNotice ? (
                  <Text style={{ fontSize: 12, color: toneText(armedNotice.tone, theme) }}>
                    {armedNotice.message}
                  </Text>
                ) : actionMode === 'actions' && isMerged ? (
                  <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                    {review?.shadow ? PROCESS_INTEGRATION_SHADOW.done : 'Merged into your branch'}
                  </Text>
                ) : applyResultData ? (
                  <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                    {`${applyResultData.added.length} added, ${applyResultData.modified.length} modified, ${applyResultData.deleted.length} deleted${
                      applyResultData.errors.length > 0
                        ? `, ${applyResultData.errors.length} failed`
                        : ''
                    }`}
                  </Text>
                ) : conflictCount > 0 && !isApplied ? (
                  <Text style={{ fontSize: 12, color: dangerText }}>
                    {`${conflictCount} conflict${conflictCount === 1 ? '' : 's'} — applying overwrites local edits`}
                  </Text>
                ) : heldChatChangesNote(artifact) ? (
                  <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                    {heldChatChangesNote(artifact)}
                  </Text>
                ) : isApplied ? (
                  <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                    Applied to project
                  </Text>
                ) : null}
              </View>

              {/* A process-owned run makes no standalone decision here — the pipeline signs the story off. */}
              {reportOnly ? null : actionMode === 'actions' ? (
                <DecisionBar
                  earned={earned}
                  approveDisabledReason={approveDisabledReason}
                  busy={busy}
                  isMerged={isMerged}
                  requestingChanges={requestingChanges}
                  rejecting={rejecting}
                  onApprove={openApprove}
                  onRequestChanges={() => openReason('changes-requested')}
                  onReject={() => openReason('rejected')}
                />
              ) : actionMode === 'apply' && artifact ? (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {isApplied ? null : (
                    <Button
                      size="sm"
                      variant="secondary"
                      onPress={() => void discard()}
                      disabled={discarding || applying}
                      accessibilityHint={CHAT_CHANGES_COPY.discardDetail}
                    >
                      {discarding ? CHAT_CHANGES_COPY.discarding : CHAT_CHANGES_COPY.discard}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    onPress={() => void apply()}
                    disabled={applying || discarding || isApplied || !preview}
                  >
                    {applying ? 'Applying…' : isApplied ? 'Applied' : 'Apply to project'}
                  </Button>
                </View>
              ) : null}
            </View>
          )}

          {onBaseView && !working ? (
            <ReviewOnBaseOffer view={onBaseView} onClose={(force) => void onBase.close(force)} />
          ) : null}

          {reasonFor ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <ReferenceTextarea
                  rows={1}
                  autoFocus
                  value={reason}
                  placeholder={
                    reasonFor === 'rejected' ? 'Why is this rejected?' : 'What needs to change?'
                  }
                  onChangeText={setReason}
                  onSubmit={submitReason}
                />
              </View>
              <Button size="sm" onPress={submitReason} disabled={!reasonValid || busy}>
                {reasonFor === 'rejected' ? 'Reject' : 'Send'}
              </Button>
              <Button size="sm" variant="secondary" onPress={() => setReasonFor(undefined)}>
                Cancel
              </Button>
            </View>
          ) : null}
        </View>
      ) : null}

      {applyResultData && applyResultData.errors.length > 0 ? (
        <View
          style={{
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderTopWidth: 1,
            borderTopColor: theme.border.subtle,
          }}
        >
          {applyResultData.errors.map((e) => (
            <Text key={e.path} style={{ fontSize: 12, color: dangerText }}>
              {`${e.path}: ${e.reason}`}
            </Text>
          ))}
        </View>
      ) : null}

      {confirming ? (
        <Modal
          isOpen
          onClose={() => setPendingApprove(undefined)}
          title={confirming.title}
          size="sm"
        >
          <View style={{ gap: 12 }}>
            <View style={{ gap: 6 }}>
              {confirming.effects.map((effect) => (
                <View key={effect} style={{ flexDirection: 'row', gap: 8 }}>
                  <Text style={{ fontSize: 13, color: theme.text.secondary }}>—</Text>
                  <Text style={{ flex: 1, fontSize: 13, color: theme.text.secondary }}>
                    {effect}
                  </Text>
                </View>
              ))}
            </View>
            {confirming.needsMessage ? (
              <View style={{ gap: 4 }}>
                <Text style={{ fontSize: 12, color: theme.text.secondary }}>Commit message</Text>
                <Input
                  size="sm"
                  autoFocus
                  value={approveMessage}
                  placeholder="The one commit this squash will carry"
                  onChangeText={setApproveMessage}
                />
              </View>
            ) : null}
            {confirming.needsMergeShape ? (
              <View style={{ gap: 4 }}>
                <Text style={{ fontSize: 12, color: theme.text.secondary }}>Merge as</Text>
                <Select value={mergeAs} onValueChange={setMergeAs}>
                  <SelectTrigger size="sm">
                    <SelectValue placeholder="Choose how to merge" />
                  </SelectTrigger>
                  <SelectContent>
                    {MERGE_SHAPE_CHOICES.map((choice) => (
                      <SelectItem key={choice.value} value={choice.value}>
                        {choice.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </View>
            ) : null}
            <View style={{ gap: 4 }}>
              <Text style={{ fontSize: 12, color: theme.text.secondary }}>Note (optional)</Text>
              <Input
                size="sm"
                autoFocus={!confirming.needsMessage}
                value={approveNote}
                placeholder="Anything worth recording with this approval"
                onChangeText={setApproveNote}
              />
            </View>
            {approveRequest && !approveRequest.ok && confirming.needsDestination ? (
              <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                {approveRequest.reason}
              </Text>
            ) : null}
            {approveResult && !approveResult.approved && !approveResult.armed ? (
              <Alert variant="error">
                {approveResult.blockedReason ?? 'The approval was refused.'}
              </Alert>
            ) : null}
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
              <Button
                variant="ghost"
                size="sm"
                onPress={() => setPendingApprove(undefined)}
                disabled={approving}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={approving || !approveRequest?.ok}
                onPress={() => {
                  if (!approveRequest?.ok) return
                  const {
                    action,
                    reason,
                    message,
                    mergeAs: shape,
                    expectedTargetBranch,
                  } = approveRequest.body
                  void approve(action, reason, {
                    ...(message ? { message } : {}),
                    ...(shape ? { mergeAs: shape } : {}),
                    ...(expectedTargetBranch ? { expectedTargetBranch } : {}),
                  }).then((result) => {
                    if (result && !result.approved && !result.armed) return
                    setPendingApprove(undefined)
                    setApproveNote('')
                    setApproveMessage('')
                    setMergeAs('')
                  })
                }}
              >
                {approving ? 'Working…' : confirming.confirmLabel}
              </Button>
            </View>
          </View>
        </Modal>
      ) : null}

      {pendingHandoff ? (
        <Modal
          isOpen
          onClose={() => setPendingHandoff(undefined)}
          title={pendingHandoff.request.title}
          size="sm"
        >
          <View style={{ gap: 12 }}>
            <View style={{ gap: 4 }}>
              {pendingHandoff.request.facts.map((fact) => (
                <View key={fact.label} style={{ flexDirection: 'row', gap: 12 }}>
                  <Text style={{ width: 84, fontSize: 12, color: theme.text.muted }}>
                    {fact.label}
                  </Text>
                  <Text style={{ flex: 1, fontSize: 12, color: theme.text.secondary }}>
                    {fact.value}
                  </Text>
                </View>
              ))}
            </View>
            <Text style={{ fontSize: 12, color: theme.text.muted }}>
              {pendingHandoff.request.caveat}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 11, color: theme.text.muted }}>
                no “always allow”
              </Text>
              <Button variant="ghost" size="sm" onPress={() => setPendingHandoff(undefined)}>
                Not now
              </Button>
              <Button
                size="sm"
                onPress={confirmHandoff}
                disabled={pendingHandoff.request.purpose !== 'capture' && !onSendMessage}
              >
                Start
              </Button>
            </View>
          </View>
        </Modal>
      ) : null}

      <ComparisonOverlay
        pairs={pairs}
        openKey={openPairKey}
        onClose={() => setOpenPairKey(undefined)}
        baseSha={review?.baseSha}
        headSha={review?.headSha}
        onSaveFile={onSaveFile}
        onRequestImage={evidence.requestImage}
        projectId={projectId}
      />
    </View>
  )
}

/**
 * The review's body. Filling a screen of its own it scrolls, so the decision
 * under it stays pinned at the bottom; as a card in the chat it is laid out in
 * place.
 */
function ReviewBody({ scrolls, children }: { scrolls: boolean; children: ReactNode }) {
  const layout = { gap: 12, paddingHorizontal: 12, paddingVertical: 12 }
  if (!scrolls) return <View style={layout}>{children}</View>
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ ...layout, paddingBottom: 24 }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  )
}
