import { useCallback, useEffect, useRef, useState } from 'react'
import {
  applyCliAgentArtifact,
  discardCliAgentArtifact,
  abortCliAgentRun,
  getCliAgentRun,
  getProcessRun,
  approveCliRunReview,
  requestCliRunReview,
  getCliRunVerificationPlan,
  getGitBranchDiffSummary,
  listGitBranches,
  setCliRunFileViewed,
  mergeCliRunReview,
  previewCliAgentArtifact,
  rejectCliRunReview,
  verifyCliRunReview,
  type ApplyCliAgentArtifactResult,
  type CliRun,
  type CliRunLandFailure,
  type CliRunReview,
  type CliRunStatus,
  type CliRunTranscriptEntry,
  type CliRunDiffReview,
  type CliRunVerdict,
  type FilesEmittedArtifact,
  type FilesEmittedPreview,
  type GitDiffSummary,
  type GitMergeResult,
  type ProjectChecksListing,
  type ProjectPlatform,
  type RunVerification,
  type CliRunApproveAction,
  type CliRunApproveResult,
  type VerificationApproachOption,
  type VerifyCliRunReviewData,
} from '../api/generated'
import {
  checkedOutBranchName,
  MERGE_WHEN_GREEN_NEEDS_TARGET,
  type ApproveMergeShape,
} from '../utils/approveActions'
import { verifyReviewBody } from '../utils/verifyReviewRequest'
import { useApi } from '../api/ApiContext'
import {
  appendCliRunTranscript,
  isCliRunWorking,
  mergeCliRunTranscript,
} from '../utils/cliRunActivity'
import { CLI_TRANSCRIPT_FLUSH_MS } from '../utils/cliRunActivityConstants'
import { cliRunTranscripts } from '../utils/cliRunTranscriptCache'
import { InflightRequests } from '../utils/inflightRequests'
import type { ViewedFile } from '../utils/runReviewTypes'
import { filesEmittedArtifactOf } from '../utils/cliRunner'
import { processStepAgentTypeOfRun } from '../utils/processView'
import type { MessageUsageLike } from '../utils/chatTypes'
import { cliRunCost, cliRunMessageUsage, cliRunSpendRecord } from '../utils/costDetails'
import type { CostSource } from '../utils/costDetailsTypes'
import { runModelOf, type RunModel } from '../utils/runModel'
import { subscriptionPlanUsage } from '../utils/planWindowUsage'
import type { CliPlanUsage } from '../utils/planWindowUsageTypes'
import { asRunVerification } from '../utils/runReview'
import { isReviewInProgress } from '../utils/reviewProgress'

// How long to keep retrying a 404 while a just-started run's record is still
// being written (≈ container auth/workspace prep before the first writeRun).
const CLI_RUN_NOT_READY_RETRY_MS = 800
const CLI_RUN_NOT_READY_MAX_RETRIES = 10

/**
 * A run's record, fetched once however many views of the run ask at the same
 * moment — a chat's turn and its review panel each read it as the chat opens.
 */
const runRecordRequests = new InflightRequests<CliRun>()
function fetchRunRecord(runId: string): Promise<CliRun> {
  return runRecordRequests.run(runId, async () => {
    const { data } = await getCliAgentRun({ path: { runId }, throwOnError: true })
    return data
  })
}

/**
 * Whether an API error is a 404 — i.e. the run record doesn't exist YET (a
 * fast-return run whose record hasn't been written to disk), as opposed to a
 * genuine failure. Handles the axios-shaped error the generated client throws
 * (`response.status` / `status`) plus a message fallback.
 */
function isNotReadyError(err: unknown): boolean {
  const e = err as { status?: number; response?: { status?: number }; message?: unknown }
  if (e?.response?.status === 404 || e?.status === 404) return true
  return typeof e?.message === 'string' && /\b404\b/.test(e.message)
}

export type UseCliRunArtifact = {
  /** The run's files-emitted artifact (the agent's workspace diff), once loaded. */
  artifact: FilesEmittedArtifact | undefined
  /**
   * The run's full step-by-step transcript (assistant text, tool calls, tool
   * results, protocol events) for inspecting exactly what the agent did between
   * the prompt and the final diff. Empty until the run record loads.
   */
  transcript: CliRunTranscriptEntry[]
  /**
   * The run's lifecycle status, kept live off `statusChanged` events. Drives the
   * transcript's "streaming" affordances (current step expanded + running timer)
   * while the run works — see `isCliRunWorking`; a `paused` run does not.
   */
  status: CliRunStatus | undefined
  /**
   * Why the run ended early, from its record — e.g. a login that could not be
   * refreshed. What a failed run's turn shows when the agent never spoke, and a
   * run its failure policy paused keeps it the same way.
   */
  abortReason: string | undefined
  /**
   * Branch-landing state when the run was committed to a per-run branch (git
   * projects). When present the panel is in PR-review mode (review the branch
   * diff + Sign off & merge); when absent it's the no-git direct-apply path.
   */
  review: CliRunReview | undefined
  /**
   * The run's verification evidence (compile / tests / command checks) stamped
   * by the backend, once it has run. `undefined` means "not verified yet" — the
   * panel offers a Re-run checks affordance either way.
   */
  verification: RunVerification | undefined
  /**
   * The recorded review decision. Present ⇒ the review is over; the panel shows
   * the verdict instead of the approve / request-changes / reject row.
   */
  verdict: CliRunVerdict | undefined
  /**
   * That somebody READ this change — the `judge` step, or the human who opened
   * the Changes tab. What satisfies the `diff` review method.
   *
   * Deliberately not the verdict: reading a diff decides nothing, and the
   * sign-off is the user's.
   */
  diffReview: CliRunDiffReview | undefined
  /**
   * True while the landed work's auto-review verifier (`review.reviewRunId`) is
   * still running — the panel shows "Verifying…" and withholds approval. Releases
   * when the verifier reaches a terminal status, evidence or not, so a verifier
   * that fails can never hang the run in "Verifying…" forever.
   */
  reviewInProgress: boolean
  /** The story this run executes a FEATURE of, when it is a story sub-run. */
  storyId: string | undefined
  /** The chat whose turn this run is (`getChatContextKey`), when a chat started it. */
  chatContextId: string | undefined
  /**
   * The owning `ProcessRun.id` when this CLI run is a process STEP. Its presence
   * makes the sign-off surface report-only — evidence is shown, but the verdict
   * and sign-off belong to the pipeline. `undefined` for standalone runs.
   */
  processRunId: string | undefined
  /**
   * The agent role of the process step this run is (`developer`,
   * `developer-verifier`, `verifier`…), read from the owning process run.
   * `undefined` for a standalone run, or until the process run is read.
   */
  processRole: string | undefined
  /**
   * Set when the run produced changes that could NOT be landed on a review
   * branch (no git repo, detached HEAD, failed commit). The changes exist but
   * are not reviewable — the panel warns explicitly.
   */
  landFailure: CliRunLandFailure | undefined
  /** Stops the in-flight verifier; a no-op when nothing is running. */
  cancelWork: () => Promise<void>
  /** Which agent and model carried the run out — a fact, not a picker. */
  runModel: RunModel | undefined
  /** This run's own captured plan window, absent on records without a subscription. */
  planUsage: CliPlanUsage | undefined
  /**
   * Epoch ms the run record was created, once loaded. The live view measures
   * elapsed time from here rather than from mount, so a page opened mid-run
   * reports how long the agent has ACTUALLY been going.
   */
  startedAtMs: number | undefined
  /**
   * What the run cost — its charge (`$0` on a subscription) and, per model, its
   * tokens, billing and list value — for the cost chip and its details. A
   * landed review record's is the run it mirrors (`cliRunSpendRecord`).
   */
  cost: CostSource | undefined
  /**
   * The same, as a chat message's usage: what lets the run's first message show
   * its `$` chip and details even when the charge is $0.
   */
  usage: MessageUsageLike | undefined
  /** The run's wall-clock duration, when the runner reported one — like `cost`, a mirror's is its run's. */
  durationMs: number | undefined
  /** True while the run record is being fetched. */
  loading: boolean
  /**
   * True when the run record doesn't exist on disk yet — a just-started run
   * still booting its sandbox (the record is written after auth/workspace prep).
   * The run view shows a "Preparing…" indicator while this holds, so the long
   * container spin-up isn't a blank gap before any status exists.
   */
  notReady: boolean
  /** Per-file diff preview against the project's current checkout (no-git path), once loaded. */
  preview: FilesEmittedPreview | undefined
  /** True while the preview is being computed server-side. */
  previewLoading: boolean
  /** Fetch (or refresh) the diff preview. Clears a prior error, enabling retry. */
  loadPreview: () => Promise<void>
  /** Re-fetch the run record (retry after a failed load). */
  reload: () => void
  /** Apply the artifact onto the project checkout (no-git path). */
  apply: () => Promise<void>
  /** True while an apply is in flight. */
  applying: boolean
  /** Result of the last apply (added/modified/deleted/errors), once applied. */
  applyResult: ApplyCliAgentArtifactResult | undefined
  /** Discard the captured changes: never applied, nor carried into the chat's next turn. */
  discard: () => Promise<void>
  /** True while a discard is in flight. */
  discarding: boolean
  /** The run branch's diff vs its base (review mode), once loaded. */
  reviewDiff: GitDiffSummary | undefined
  /** True while the branch diff is being fetched. */
  reviewLoading: boolean
  /** Fetch (or refresh) the run-branch diff. Viewing it records nothing. */
  loadReviewDiff: () => Promise<void>
  /** The files of the diff the user marked as viewed, each at the commit it was read at. */
  viewedFiles: ViewedFile[]
  /**
   * Mark one changed file viewed, or unmark it — GitHub's "Viewed". The change
   * is read once every file is viewed at the run's head.
   */
  setFileViewed: (path: string, viewed: boolean) => Promise<void>
  /**
   * Approve & merge: merge the run branch into the current working branch. The
   * optional note is recorded with the approval. When the project's
   * verification policy is `require` and checks have not passed, the backend
   * refuses and answers `{ ok: false, aborted: true, message }` — surfaced via
   * `mergeResult`, not thrown.
   */
  merge: (note?: string) => Promise<void>
  /** True while a merge is in flight. */
  merging: boolean
  /** Result of the last merge (ok / conflicts / mergeCommit), once attempted. */
  mergeResult: GitMergeResult | undefined
  /**
   * Re-run verification against the run's changes. With `checkIds`, only those
   * checks; without, the whole pass.
   */
  verify: (checkIds?: readonly string[]) => Promise<void>
  /** True while verification is running. */
  verifying: boolean
  /**
   * The check ids the in-flight verify was asked for. Empty while a whole pass
   * runs; absent when nothing is.
   */
  verifyingCheckIds: readonly string[] | undefined
  /** When the in-flight verify started, so its elapsed time counts from the press, not the run. */
  verifyStartedAtMs: number | undefined
  /**
   * Approve the run: keep the branch, open a pull request, merge, merge once
   * verification passes, reword, or merge in a chosen shape. A refusal lands in
   * {@link approveResult} with a reason rather than throwing. An armed
   * merge-when-green is not a refusal: the review is reloaded so the wait shows.
   * Returns the result, or `undefined` when it could not be asked.
   */
  /**
   * The checked-out short branch a merge-when-green approval names as its
   * destination — the approval plan's target. Absent until the branch list is
   * read, and on a project with no git of its own.
   */
  destinationBranch: string | undefined
  approve: (
    action: CliRunApproveAction,
    notes?: string,
    extra?: { message?: string; mergeAs?: ApproveMergeShape; expectedTargetBranch?: string },
  ) => Promise<CliRunApproveResult | undefined>
  /** True while an approval is in flight. */
  approving: boolean
  /** The last approval's outcome — including a refusal and why. */
  approveResult: CliRunApproveResult | undefined
  /**
   * Every verification approach for this project with its availability on the
   * host — what COULD be proven, not just what is configured. Empty until
   * {@link loadVerificationPlan} has run.
   */
  verificationApproaches: VerificationApproachOption[]
  /**
   * What a scan of the project found it can check — build, lint, type check,
   * format, unit tests — loaded with {@link verificationApproaches}. Undefined
   * until then, and from a backend that does not scan.
   */
  projectChecks: ProjectChecksListing | undefined
  /** The project's platform as the verification plan read it; undefined until it loads. */
  verificationPlatform: ProjectPlatform | undefined
  /** Fetch {@link verificationApproaches}. Idempotent; safe to call on click. */
  loadVerificationPlan: () => Promise<void>
  /** True while the plan is loading. */
  planLoading: boolean
  /**
   * Ask for proof using one approach. Starts a host-side verifier run that
   * captures the evidence and files it against THIS run.
   */
  requestReview: (approach: string, approachLabel: string) => Promise<void>
  /** The approach id currently being requested, or `undefined`. */
  requestingReview: string | undefined
  /** Reject the run outright, recording the (required) reason. */
  reject: (reason: string) => Promise<void>
  /** True while a rejection is in flight. */
  rejecting: boolean
  /** Send the run back for changes, recording the (required) reason. */
  requestChanges: (reason: string) => Promise<void>
  /** True while a change request is in flight. */
  requestingChanges: boolean
  /** Last fetch/preview/apply/merge/verify/decision failure, for inline display. */
  error: string | undefined
}

/**
 * The chat-side surface for a CLI run's changes. Two modes off the loaded run:
 * - **Review (git projects):** the run was landed on a per-run branch
 *   (`run.review`); render the branch-vs-base diff and Sign off & merge.
 * - **Direct apply (no-git fallback):** no branch; render the files-emitted
 *   artifact preview and Apply onto the working tree.
 * Platform-agnostic — the web + native panels are thin renderings of this state.
 */
export function useCliRunArtifact(
  runId: string | undefined,
  projectId: string | undefined,
): UseCliRunArtifact {
  const [artifact, setArtifact] = useState<FilesEmittedArtifact | undefined>(undefined)
  const [transcript, setTranscript] = useState<CliRunTranscriptEntry[]>([])
  const [status, setStatus] = useState<CliRunStatus | undefined>(undefined)
  const [abortReason, setAbortReason] = useState<string | undefined>(undefined)
  const [review, setReview] = useState<CliRunReview | undefined>(undefined)
  const [verification, setVerification] = useState<RunVerification | undefined>(undefined)
  const [verdict, setVerdict] = useState<CliRunVerdict | undefined>(undefined)
  const [diffReview, setDiffReview] = useState<CliRunDiffReview | undefined>(undefined)
  const [viewedFiles, setViewedFiles] = useState<ViewedFile[]>([])
  // The story this run executes a FEATURE of, when it is a story sub-run. Drives the
  // suppression of the direct-apply path — see `reviewActionMode`.
  const [storyId, setStoryId] = useState<string | undefined>(undefined)
  // The owning process run, when this CLI run is a process STEP. Its presence
  // switches the sign-off surface to report-only: a process-owned run's evidence
  // is shown, but the verdict + sign-off belong to the pipeline, never to a
  // second free-standing decision here.
  const [processRunId, setProcessRunId] = useState<string | undefined>(undefined)
  const [processRole, setProcessRole] = useState<string | undefined>(undefined)
  const [chatContextId, setChatContextId] = useState<string | undefined>(undefined)
  const [landFailure, setLandFailure] = useState<CliRunLandFailure | undefined>(undefined)
  const [runModel, setRunModel] = useState<RunModel | undefined>(undefined)
  const [planUsage, setPlanUsage] = useState<CliPlanUsage | undefined>(undefined)
  const [startedAtMs, setStartedAtMs] = useState<number | undefined>(undefined)
  const [cost, setCost] = useState<CostSource | undefined>(undefined)
  const [usage, setUsage] = useState<MessageUsageLike | undefined>(undefined)
  const [durationMs, setDurationMs] = useState<number | undefined>(undefined)
  const [loading, setLoading] = useState(false)
  const [preview, setPreview] = useState<FilesEmittedPreview | undefined>(undefined)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [applying, setApplying] = useState(false)
  const [applyResult, setApplyResult] = useState<ApplyCliAgentArtifactResult | undefined>(undefined)
  const [discarding, setDiscarding] = useState(false)
  const [reviewDiff, setReviewDiff] = useState<GitDiffSummary | undefined>(undefined)
  const [reviewLoading, setReviewLoading] = useState(false)
  const [merging, setMerging] = useState(false)
  const [mergeResult, setMergeResult] = useState<GitMergeResult | undefined>(undefined)
  const [verifying, setVerifying] = useState(false)
  const [verifyingCheckIds, setVerifyingCheckIds] = useState<readonly string[] | undefined>(
    undefined,
  )
  const [verifyStartedAtMs, setVerifyStartedAtMs] = useState<number | undefined>(undefined)
  /** One verify at a time — a second click while one is in flight is ignored. */
  const verifyingRef = useRef(false)
  const [verificationApproaches, setVerificationApproaches] = useState<
    VerificationApproachOption[]
  >([])
  const [projectChecks, setProjectChecks] = useState<ProjectChecksListing | undefined>(undefined)
  const [verificationPlatform, setVerificationPlatform] = useState<ProjectPlatform | undefined>(
    undefined,
  )
  const [planLoading, setPlanLoading] = useState(false)
  const [requestingReview, setRequestingReview] = useState<string | undefined>(undefined)
  const [approving, setApproving] = useState(false)
  const [approveResult, setApproveResult] = useState<CliRunApproveResult | undefined>(undefined)
  /** The checkout's short name, read once a git review is on screen. */
  const [destinationBranch, setDestinationBranch] = useState<string | undefined>(undefined)
  const [rejecting, setRejecting] = useState(false)
  const [requestingChanges, setRequestingChanges] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)
  // True while the run record doesn't exist on disk yet (a just-started run
  // whose record is being written): the run is booting. Distinct from a loaded
  // `running` status and from a terminal status — lets the run view show
  // "Preparing…" during the container spin-up window before any status exists.
  const [notReady, setNotReady] = useState(false)
  const [fetchNonce, setFetchNonce] = useState(0)
  // Terminal-ness of the auto-review verifier linked in `review.reviewRunId`.
  // `false` = still running (hold "Verifying…"); `true`/`undefined` = done or none
  // (show the review result). Driven off the verifier's OWN status, NOT whether it
  // filed evidence — a verifier that finishes with nothing must still un-stick.
  const [reviewRunTerminal, setReviewRunTerminal] = useState<boolean | undefined>(undefined)
  const { ws } = useApi()
  // Bumped whenever the target run changes; in-flight responses from a prior
  // epoch are discarded so a remounted-in-place panel never shows another run's
  // diff or result.
  const epochRef = useRef(0)
  /** Guards a repeat plan fetch — the host toolchain does not change per click. */
  const planRef = useRef(false)
  // Mirror of the rendered transcript, so the record fetch and the live stream
  // can both reconcile against the CURRENT value without reading through a
  // setState updater (which StrictMode double-invokes).
  const transcriptRef = useRef<CliRunTranscriptEntry[]>([])
  // Entries received since the last commit. A verbose turn streams far faster
  // than anyone can read; committing per entry re-derives the whole message list
  // each time, so they are batched onto one tick.
  const pendingEntriesRef = useRef<CliRunTranscriptEntry[]>([])
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  // A just-started run returns its runId (fast-return 202) BEFORE the run record
  // is written to disk, so the first `getCliAgentRun` can 404. That's "not ready
  // yet", not a failure — retry a few times instead of surfacing an error. The
  // live transcript still streams over the WS in the meantime.
  const notReadyRetriesRef = useRef(0)
  // The run a landed review record mirrors, once fetched, and the id of the one
  // fetched or being fetched — so a record re-read on every review update does
  // not refetch a spend that cannot change.
  const mirroredRunRef = useRef<CliRun | undefined>(undefined)
  const mirroredRunIdRef = useRef<string | undefined>(undefined)

  const commitTranscript = useCallback(
    (next: CliRunTranscriptEntry[]) => {
      if (next === transcriptRef.current) return
      transcriptRef.current = next
      // Remember it against the run id: this view is remounted on the
      // live→persisted handoff and on every navigation away and back, and the
      // record alone cannot restore a mid-run transcript.
      if (runId) cliRunTranscripts.set(runId, next)
      setTranscript(next)
    },
    [runId],
  )

  const flushPendingEntries = useCallback(() => {
    // Cancel the scheduled tick too: the terminal handler flushes early, and a
    // leftover timer would schedule a second flush against an empty buffer.
    if (flushTimerRef.current !== undefined) {
      clearTimeout(flushTimerRef.current)
      flushTimerRef.current = undefined
    }
    const batch = pendingEntriesRef.current
    if (batch.length === 0) return
    pendingEntriesRef.current = []
    commitTranscript(appendCliRunTranscript(transcriptRef.current, batch))
  }, [commitTranscript])

  /**
   * The cost, usage and duration the panel shows, read off the record that
   * carries the run's spend — none while that record is not at hand.
   */
  const applySpend = useCallback((record: CliRun | undefined) => {
    setCost(record ? cliRunCost(record) : undefined)
    setUsage(record ? cliRunMessageUsage(record) : undefined)
    setDurationMs(record?.durationMs ?? undefined)
  }, [])

  /**
   * A landed review record carries no spend of its own: it mirrors the run
   * whose work it lands (`mirrorOf`), and a process step's chat opens on it. Its
   * spend is read off that run, fetched once — a settled run's spend does not
   * change — and retried on the next record read if the fetch failed.
   */
  const applyRunSpend = useCallback(
    (run: CliRun) => {
      const mirrored = mirroredRunRef.current
      applySpend(cliRunSpendRecord(run, mirrored ? [mirrored] : []))
      const sourceId = run.mirrorOf
      if (sourceId === undefined || mirroredRunIdRef.current === sourceId) return
      mirroredRunIdRef.current = sourceId
      const epoch = epochRef.current
      void getCliAgentRun({ path: { runId: sourceId }, throwOnError: true })
        .then(({ data: source }) => {
          if (epoch !== epochRef.current) return
          mirroredRunRef.current = source
          applySpend(cliRunSpendRecord(run, [source]))
        })
        .catch(() => {
          if (epoch === epochRef.current) mirroredRunIdRef.current = undefined
        })
    },
    [applySpend],
  )

  const applyRunRecord = useCallback(
    (run: CliRun) => {
      setArtifact(filesEmittedArtifactOf(run.artifacts))
      // The record can legitimately hold FEWER entries than the live stream has
      // already delivered — the resident runner persists its transcript only at
      // the terminal write — so the record must never be allowed to shrink what
      // the user is watching.
      commitTranscript(mergeCliRunTranscript(transcriptRef.current, run.transcript ?? []))
      setStatus(run.status)
      setAbortReason(run.abortReason ?? undefined)
      setReview(run.review ?? undefined)
      setVerification(run.verification ?? undefined)
      setVerdict(run.verdict ?? undefined)
      setDiffReview(run.diffReview ?? undefined)
      setViewedFiles(run.viewedFiles ?? [])
      setStoryId(run.storyId ?? undefined)
      setProcessRunId(run.processRunId ?? undefined)
      setChatContextId(run.chatContextId ?? undefined)
      setRunModel(runModelOf(run))
      setPlanUsage(subscriptionPlanUsage(run.cli?.tool ?? 'CLI', run.subscription))
      setLandFailure(run.landFailure ?? undefined)
      setStartedAtMs(run.createdAt)
      applyRunSpend(run)
    },
    [commitTranscript, applyRunSpend],
  )

  // Reset on a CHANGE OF RUN only. A refetch (`fetchNonce`) must not wipe the
  // live transcript: while the record is still being written the retry fires
  // every 800ms, and resetting there threw away every entry streamed in between.
  useEffect(() => {
    epochRef.current += 1
    notReadyRetriesRef.current = 0
    pendingEntriesRef.current = []
    mirroredRunRef.current = undefined
    mirroredRunIdRef.current = undefined
    // Rehydrate from what an earlier mount of this same run streamed. The live
    // block hands over to the persisted row mid-turn and a navigation tears the
    // view down entirely; the record cannot restore a mid-run transcript, so
    // without this every step already watched would disappear.
    const remembered = runId ? cliRunTranscripts.get(runId) : undefined
    transcriptRef.current = remembered ?? []
    setArtifact(undefined)
    setTranscript(remembered ?? [])
    setStatus(undefined)
    setAbortReason(undefined)
    setReview(undefined)
    setDestinationBranch(undefined)
    setVerification(undefined)
    setVerdict(undefined)
    setDiffReview(undefined)
    setViewedFiles([])
    // Cleared on a change of run so a process-owned run's report-only flag never
    // leaks onto the next (standalone) run before its record has loaded.
    setProcessRunId(undefined)
    setLandFailure(undefined)
    setRunModel(undefined)
    setPlanUsage(undefined)
    setStartedAtMs(undefined)
    setCost(undefined)
    setUsage(undefined)
    setDurationMs(undefined)
    setPreview(undefined)
    setApplyResult(undefined)
    setReviewDiff(undefined)
    setMergeResult(undefined)
    setError(undefined)
    setNotReady(false)
    setLoading(false)
    // An in-flight verify belongs to the run that started it. Leaving it set
    // makes the next run look busy and drops its Run press until the old
    // request ends.
    verifyingRef.current = false
    setVerifying(false)
    setVerifyingCheckIds(undefined)
    setVerifyStartedAtMs(undefined)
  }, [runId])

  useEffect(() => {
    if (!runId) return
    const epoch = epochRef.current
    setLoading(true)
    let retryTimer: ReturnType<typeof setTimeout> | undefined
    void fetchRunRecord(runId)
      .then((data) => {
        if (epoch !== epochRef.current) return
        setNotReady(false)
        applyRunRecord(data)
      })
      .catch((err: unknown) => {
        if (epoch !== epochRef.current) return
        // The run record may not be on disk yet (fast-return start race). Treat
        // a 404 as transient and retry quietly; only surface other failures.
        if (isNotReadyError(err) && notReadyRetriesRef.current < CLI_RUN_NOT_READY_MAX_RETRIES) {
          notReadyRetriesRef.current += 1
          setNotReady(true)
          retryTimer = setTimeout(() => setFetchNonce((n) => n + 1), CLI_RUN_NOT_READY_RETRY_MS)
          return
        }
        setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => {
        if (epoch === epochRef.current) setLoading(false)
      })
    return () => {
      if (retryTimer) clearTimeout(retryTimer)
    }
  }, [runId, fetchNonce, applyRunRecord])

  // Live transcript: buffer entries as the run streams them and commit them on
  // one short tick, so a burst of tool calls costs one render, not twenty.
  // Filtered by runId (the effect re-subscribes when runId changes) and
  // monotonic on `at` to drop load-race re-sends. On terminal, refetch once to
  // reconcile to the canonical record (and surface the final artifact + review).
  useEffect(() => {
    if (!runId) return
    const off = ws.on('cli:run-update', (data: unknown) => {
      const d = data as {
        runId?: string
        type?: string
        event?: { entry?: CliRunTranscriptEntry; to?: CliRunStatus }
      }
      if (d.runId !== runId) return
      if (d.type === 'transcriptAppend' && d.event?.entry) {
        pendingEntriesRef.current.push(d.event.entry)
        if (flushTimerRef.current === undefined) {
          flushTimerRef.current = setTimeout(flushPendingEntries, CLI_TRANSCRIPT_FLUSH_MS)
        }
      } else if (d.type === 'statusChanged' && d.event?.to) {
        setStatus(d.event.to)
      } else if (d.type === 'reviewUpdated') {
        // Verification stamped, a verdict recorded, or a landing failure
        // surfaced — the run record is the source of truth for all three.
        setFetchNonce((n) => n + 1)
      } else if (d.type === 'finished' || d.type === 'error') {
        // Land whatever is still buffered before the canonical record arrives,
        // so the final reconcile compares against everything that streamed.
        flushPendingEntries()
        const epoch = epochRef.current
        void fetchRunRecord(runId)
          .then((run) => {
            if (epoch !== epochRef.current) return
            applyRunRecord(run)
          })
          .catch(() => {})
      }
    })
    return () => {
      off()
      if (flushTimerRef.current !== undefined) {
        clearTimeout(flushTimerRef.current)
        flushTimerRef.current = undefined
      }
    }
  }, [runId, ws, applyRunRecord, flushPendingEntries])

  const working = isCliRunWorking(status)
  useEffect(() => {
    if (!runId || !working) return
    return ws.onReconnect(() => setFetchNonce((n) => n + 1))
  }, [runId, working, ws])

  const reload = useCallback(() => setFetchNonce((n) => n + 1), [])

  const loadPreview = useCallback(async () => {
    if (!runId || !projectId || !artifact) return
    const epoch = epochRef.current
    setPreviewLoading(true)
    setError(undefined)
    try {
      const { data } = await previewCliAgentArtifact({
        path: { runId, artifactId: artifact.id },
        body: { projectId },
        throwOnError: true,
      })
      if (epoch === epochRef.current) setPreview(data)
    } catch (err: unknown) {
      if (epoch === epochRef.current) setError(err instanceof Error ? err.message : String(err))
    } finally {
      setPreviewLoading(false)
    }
  }, [runId, projectId, artifact])

  const apply = useCallback(async () => {
    if (!runId || !projectId || !artifact) return
    const epoch = epochRef.current
    setApplying(true)
    setError(undefined)
    try {
      const { data } = await applyCliAgentArtifact({
        path: { runId, artifactId: artifact.id },
        body: { projectId },
        throwOnError: true,
      })
      if (epoch === epochRef.current) setApplyResult(data)
    } catch (err: unknown) {
      if (epoch === epochRef.current) setError(err instanceof Error ? err.message : String(err))
    } finally {
      setApplying(false)
    }
  }, [runId, projectId, artifact])

  const discard = useCallback(async () => {
    if (!runId || !projectId || !artifact) return
    const epoch = epochRef.current
    setDiscarding(true)
    setError(undefined)
    try {
      const { data } = await discardCliAgentArtifact({
        path: { runId, artifactId: artifact.id },
        body: { projectId },
        throwOnError: true,
      })
      if (epoch === epochRef.current) setArtifact(filesEmittedArtifactOf(data.artifacts))
    } catch (err: unknown) {
      if (epoch === epochRef.current) setError(err instanceof Error ? err.message : String(err))
    } finally {
      setDiscarding(false)
    }
  }, [runId, projectId, artifact])

  const loadReviewDiff = useCallback(async () => {
    if (!projectId || !review) return
    const epoch = epochRef.current
    setReviewLoading(true)
    setError(undefined)
    try {
      const { data } = await getGitBranchDiffSummary({
        path: { projectId },
        body: {
          baseRef: review.baseSha,
          headRef: review.headSha ?? review.branch,
          includePatch: true,
        },
        throwOnError: true,
      })
      if (epoch === epochRef.current) setReviewDiff(data)
    } catch (err: unknown) {
      if (epoch === epochRef.current) setError(err instanceof Error ? err.message : String(err))
    } finally {
      setReviewLoading(false)
    }
  }, [projectId, review])

  const setFileViewed = useCallback(
    async (path: string, viewed: boolean) => {
      if (!runId) return
      const epoch = epochRef.current
      try {
        const { data } = await setCliRunFileViewed({
          path: { runId },
          body: { path, viewed },
          throwOnError: true,
        })
        if (epoch !== epochRef.current) return
        setViewedFiles(data.viewedFiles)
        setDiffReview(data.diffReview ?? undefined)
      } catch (err: unknown) {
        if (epoch === epochRef.current) setError(err instanceof Error ? err.message : String(err))
      }
    },
    [runId],
  )

  const merge = useCallback(
    async (note?: string) => {
      if (!runId || !projectId || !review) return
      const epoch = epochRef.current
      setMerging(true)
      setError(undefined)
      try {
        // Dedicated route: merges the run branch into the working branch, stamps
        // review.mergedAt durably, and broadcasts a git+files refresh. A policy
        // refusal answers `{ ok: false, aborted: true }` rather than throwing.
        const { data } = await mergeCliRunReview({
          path: { runId },
          body: { projectId, reason: note },
          throwOnError: true,
        })
        if (epoch === epochRef.current) setMergeResult(data)
      } catch (err: unknown) {
        if (epoch === epochRef.current) setError(err instanceof Error ? err.message : String(err))
      } finally {
        setMerging(false)
      }
    },
    [runId, projectId, review],
  )

  /**
   * What COULD be proven about this run, loaded on demand.
   *
   * Kept lazy rather than fetched with the run: it only matters once a reader is
   * looking at an unchecked result and asking "so what can I do about it", and
   * fetching it for every run would probe the host toolchain on every render.
   */
  const loadVerificationPlan = useCallback(async () => {
    if (!runId || planRef.current) return
    const epoch = epochRef.current
    setPlanLoading(true)
    try {
      const { data } = await getCliRunVerificationPlan({ path: { runId }, throwOnError: true })
      if (epoch === epochRef.current && data) {
        planRef.current = true
        setVerificationApproaches(data.approaches ?? [])
        setProjectChecks(data.projectChecks)
        setVerificationPlatform(data.platform)
      }
    } catch {
      // A plan we could not load must not break the review surface: the chip and
      // the diff are still the point. Leaving the approaches empty simply omits
      // the "what else is possible" line.
    } finally {
      setPlanLoading(false)
    }
  }, [runId])

  // The branch a merge-when-green approval must name: the checkout's short
  // name, which is the approval plan's target. A shadow project has no git.
  useEffect(() => {
    if (!projectId || !review || review.shadow) {
      setDestinationBranch(undefined)
      return
    }
    let alive = true
    void listGitBranches({ path: { projectId }, throwOnError: true })
      .then(({ data }) => {
        if (alive) setDestinationBranch(checkedOutBranchName(data.branches))
      })
      .catch(() => {
        if (alive) setDestinationBranch(undefined)
      })
    return () => {
      alive = false
    }
  }, [projectId, review])

  /**
   * Approve the run. A refused approval (policy gate, missing remote, failed
   * merge, a reword with no message the caller still sent, merge-when-green
   * with no destination) comes back as a RESULT rather than an error — it is
   * a normal answer the surface has to show, not a fault. Arming a
   * merge-when-green reloads like an approval, so the review shows that it is
   * waiting. That action names the checked-out branch as expectedTargetBranch.
   */
  const approve = useCallback(
    async (
      action: CliRunApproveAction,
      notes?: string,
      extra?: { message?: string; mergeAs?: ApproveMergeShape; expectedTargetBranch?: string },
    ): Promise<CliRunApproveResult | undefined> => {
      if (!runId || !projectId) return undefined
      const named = extra?.expectedTargetBranch?.trim() || undefined
      const destination = action === 'merge-when-green' ? named || destinationBranch : undefined
      if (action === 'merge-when-green' && !destination) {
        const refused: CliRunApproveResult = {
          action,
          approved: false,
          blockedReason: MERGE_WHEN_GREEN_NEEDS_TARGET,
        }
        setApproveResult(refused)
        return refused
      }
      const epoch = epochRef.current
      setApproving(true)
      setError(undefined)
      try {
        const { data } = await approveCliRunReview({
          path: { runId },
          body: {
            projectId,
            action,
            ...(notes ? { reason: notes } : {}),
            ...(extra?.message ? { message: extra.message } : {}),
            ...(extra?.mergeAs ? { mergeAs: extra.mergeAs } : {}),
            ...(destination ? { expectedTargetBranch: destination } : {}),
          },
          throwOnError: true,
        })
        if (epoch !== epochRef.current) return data
        setApproveResult(data)
        if (data?.approved || data?.armed) await reload()
        return data
      } catch (err: unknown) {
        if (epoch === epochRef.current) setError(err instanceof Error ? err.message : String(err))
        return undefined
      } finally {
        setApproving(false)
      }
    },
    [runId, projectId, reload, destinationBranch],
  )

  /**
   * Ask for proof using one approach. Launches a host-side verifier run — the
   * only place device capture can happen — and returns its error, if any.
   */
  const requestReview = useCallback(
    async (approach: string, approachLabel: string) => {
      if (!runId || !projectId) return
      setRequestingReview(approach)
      setError(undefined)
      try {
        const { data } = await requestCliRunReview({
          path: { runId },
          body: { projectId, approach, approachLabel },
          throwOnError: true,
        })
        if (data && data.started === false && data.error) setError(data.error)
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : String(err))
      } finally {
        setRequestingReview(undefined)
      }
    },
    [runId, projectId],
  )

  const verify = useCallback(
    async (checkIds?: readonly string[]) => {
      if (!runId || !projectId || verifyingRef.current) return
      const body = verifyReviewBody(projectId, checkIds)
      const epoch = epochRef.current
      verifyingRef.current = true
      setVerifying(true)
      setVerifyingCheckIds(body.checkIds ?? [])
      setVerifyStartedAtMs(Date.now())
      setError(undefined)
      try {
        const { data } = await verifyCliRunReview({
          path: { runId },
          body: body as VerifyCliRunReviewData['body'],
          throwOnError: true,
        })
        if (epoch === epochRef.current) setVerification(asRunVerification(data))
      } catch (err: unknown) {
        if (epoch === epochRef.current) setError(err instanceof Error ? err.message : String(err))
      } finally {
        // A run change already released this verify. Clearing here would
        // cancel a verify the next run has since started.
        if (epoch === epochRef.current) {
          verifyingRef.current = false
          setVerifying(false)
          setVerifyingCheckIds(undefined)
          setVerifyStartedAtMs(undefined)
        }
      }
    },
    [runId, projectId],
  )

  const decide = useCallback(
    async (decision: 'rejected' | 'changes-requested', reason: string) => {
      if (!runId || !projectId) return
      const setBusy = decision === 'rejected' ? setRejecting : setRequestingChanges
      const epoch = epochRef.current
      setBusy(true)
      setError(undefined)
      try {
        const { data } = await rejectCliRunReview({
          path: { runId },
          body: { projectId, reason, decision },
          throwOnError: true,
        })
        if (epoch === epochRef.current) {
          setVerdict(data.verdict ?? undefined)
          setReview(data.review ?? undefined)
          setVerification(data.verification ?? undefined)
          setLandFailure(data.landFailure ?? undefined)
        }
      } catch (err: unknown) {
        if (epoch === epochRef.current) setError(err instanceof Error ? err.message : String(err))
      } finally {
        setBusy(false)
      }
    },
    [runId, projectId],
  )

  const reject = useCallback((reason: string) => decide('rejected', reason), [decide])
  const requestChanges = useCallback(
    (reason: string) => decide('changes-requested', reason),
    [decide],
  )

  // Track the linked verifier run's terminal status so the panel can hold
  // "Verifying…" only while it is actually running, and release it the moment it
  // ends — evidence or not. Re-checks on any run-update for that verifier id.
  const reviewRunId = review?.reviewRunId
  useEffect(() => {
    if (!reviewRunId || verdict) {
      setReviewRunTerminal(undefined)
      return
    }
    let cancelled = false
    const check = async () => {
      try {
        const { data } = await getCliAgentRun({ path: { runId: reviewRunId }, throwOnError: true })
        if (!cancelled) setReviewRunTerminal(!!data?.status && !isCliRunWorking(data.status))
      } catch {
        // A verifier record that cannot be read yet (404 in the moment between
        // launch and its first write) is not terminal — hold "Verifying…" until an
        // update says otherwise, so a freshly-launched auto-review does not flicker
        // to "not verifying". The reported STUCK case (a process step's own run
        // showing "Verifying…" forever) is handled upstream by `isReviewInProgress`
        // returning false for any process-owned run, not by this catch.
        if (!cancelled) setReviewRunTerminal(false)
      }
    }
    void check()
    const off = ws.on('cli:run-update', (data: unknown) => {
      if ((data as { runId?: string })?.runId === reviewRunId) void check()
    })
    return () => {
      cancelled = true
      off()
    }
  }, [reviewRunId, verdict, ws])

  /**
   * The work has landed and its auto-review verifier is still running — hold the
   * panel in "Verifying…" rather than offering approval. Releases when the
   * verifier reaches a terminal status (regardless of evidence), when its record
   * is unreadable, or when this run is process-owned (the pipeline verifies).
   */
  // Which role ran this step decides what its finished view says: a developer
  // hands its change on, a developer-verifier proved its own.
  useEffect(() => {
    if (!processRunId || !runId) {
      setProcessRole(undefined)
      return
    }
    const agentRunId = runId
    let live = true
    getProcessRun({ path: { runId: processRunId } })
      .then(({ data }) => {
        if (!live || !data) return
        setProcessRole(
          processStepAgentTypeOfRun(data, {
            runId: agentRunId,
            ...(chatContextId ? { chatContextId } : {}),
          }),
        )
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [processRunId, runId, chatContextId])

  const reviewInProgress = isReviewInProgress({
    processRunId,
    reviewRunId,
    verdict,
    reviewRunTerminal,
  })

  // Stop the verifier that is still producing evidence. The RUN itself is
  // untouched — its commits stay on the branch; only the work that had not
  // finished is cut short.
  const cancelWork = useCallback(async () => {
    const id = review?.reviewRunId
    if (!id) return
    await abortCliAgentRun({
      path: { runId: id },
      body: { reason: 'Cancelled from the sign-off panel' },
      throwOnError: true,
    })
  }, [review?.reviewRunId])

  return {
    diffReview,
    artifact,
    cancelWork,
    transcript,
    status,
    abortReason,
    review,
    verification,
    verdict,
    reviewInProgress,
    storyId,
    chatContextId,
    processRunId,
    processRole,
    landFailure,
    runModel,
    planUsage,
    startedAtMs,
    cost,
    usage,
    durationMs,
    loading,
    notReady,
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
    merge,
    merging,
    mergeResult,
    approve,
    approving,
    destinationBranch,
    approveResult,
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
    reject,
    rejecting,
    requestChanges,
    requestingChanges,
    error,
  }
}
