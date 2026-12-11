import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import type {
  ProcessIntegrationDecision,
  ProcessResumeChoice,
  ProcessRun,
  ProcessTurnLimit,
  ProcessWaitAction,
  ProcessWaitingItemChoice,
  ProofKind,
} from 'thefactory-tools/types'
import {
  answerProcessRunWaitingRequest,
  attachProcessRunGroupStory,
  cancelProcessRun,
  chooseProcessRunNeedsYouOffer,
  continueProcessRunWaitNow,
  delegateProcessRunAsk,
  deleteProcessRun,
  finishProcessRunStepByHand,
  getProcessRun,
  listProcessRunBranches,
  askAgentAboutProcessRunPark,
  resolveProcessRunIntegrationConflict,
  resolveProcessRunNeedsYouItem,
  resumeProcessRun,
  resumeProcessRunAgentPause,
  retryProcessRunAgentPause,
  retryProcessRunIntegration,
  reviveProcessRun,
  sendProcessRunBackForChanges,
  setProcessRunManager,
  setProcessRunSupervisor,
  setProcessRunModel,
  setProcessRunTurnLimit,
  startProcessRunChanges,
  stopProcessRunAgentPause,
  stopProcessRunWaiting,
  waitProcessRunAgain,
  withdrawProcessRunChange,
} from '../api'
import { extractErrorMessage, useApi, useAuth, type ChatAttachmentFile } from '../api'
import type { ChatContext } from '../api'
import type { ResumeProcessRunData } from '../api/generated'
import { processRunChatContext } from 'thefactory-tools/utils'
import { loadProjectFilePaths } from '../contexts/FilesContext'
import { PROCESS_RUN_GROUP_STORY_COPY } from '../utils/processRunGroupStoryConstants'
import { NEEDS_YOU_OFFERS_COPY } from '../utils/runNeedsYouOffersConstants'
import { cachedProcessRun, processRunCache } from './processViewCache'
import { processRetryUseCurrentDefinitions } from '../utils/processRetryDefinitions'
import type { ProcessRetryPick } from '../utils/processTurnLimitViewTypes'
import type { ProofChangeDraft } from '../utils/processProofChangeViewTypes'
import { featureSplitResumeFields } from '../utils/processFeatureSplitView'
import type { FeatureSplitDraft } from '../utils/processFeatureSplitViewTypes'
import type { LaunchAgentPick } from '../utils/launchAgentPickTypes'
import { runModelChangeBody } from '../utils/runModelChange'
import { withRunSupervisor } from '../utils/runSupervisor'
import { RUN_SUPERVISOR_COPY } from '../utils/runSupervisorConstants'
import { reviewGateResumeBody } from '../utils/colleagueReviewDecision'
import { processWaitActionBody } from '../utils/processRunWait'
import type { ProcessWaitPending } from '../utils/processRunWaitTypes'
import type { ReviewGateAnswer } from '../utils/colleagueReviewDecisionTypes'
import { AGENT_PAUSE_COPY } from '../utils/processAgentPauseConstants'
import type { AgentPauseAction, ProcessRunWithPause } from '../utils/processAgentPauseTypes'
import { ProcessRunAnswersInFlight } from '../utils/ProcessRunAnswersInFlight'
import {
  processResumeAnswer,
  processRunAnswering,
  processRunRecordIsStale,
  processRunShownWhileAnswering,
} from '../utils/processRunAnswer'
import type { ProcessAnswerInFlight, ProcessRunAnswering } from '../utils/processRunAnswerTypes'
import { PROCESS_FINISH_BY_HAND } from '../utils/processRunAnswerConstants'
import { PROCESS_HAND_FINISH_COPY } from '../utils/processHandFinishViewConstants'
import type { ProcessHandFinishDraft } from '../utils/processHandFinishViewTypes'

/** A review branch a run tree owns — shown in the delete confirm's list. */
export type ProcessRunBranch = { projectId: string; branch: string }

/** The chat an ask was handed to. */
export type ProcessRunDelegation = { chatContextId: string; topicId: string }

/** A run's own chat, as opening it returns it. */
export type ProcessRunChatOpened = { chatContextId: string; context: ChatContext }

/** What a cascade delete removed. */
export type DeleteProcessRunResult = {
  deletedRuns: number
  deletedChats: number
  deletedCliRuns: number
  deletedBranches: string[]
}

export type UseProcessRun = {
  isLoaded: boolean
  loadError: Error | null
  /** Why the last answer or stop was refused — shown on the run, cleared by the next one. */
  actionError: string | null
  /**
   * The run as its run view gives it, with its paused agent when one is. While
   * an answer to its stop is on its way it reads as going on already, where
   * the answer lets that be assumed; the host's reply replaces it.
   */
  run: ProcessRunWithPause | undefined
  /**
   * The answer to the run's stop that is sent and not answered yet, with the
   * run as it stands at that stop — for the stop's card to show it being
   * carried out. Shared by every view of the run.
   */
  answering: ProcessRunAnswering<ProcessRunWithPause> | undefined
  refresh: () => Promise<void>
  /**
   * Answer the park this run is sitting on — an approval of a work branch says
   * how it lands (the way, who it is made as, its words), and a request for
   * changes the proof its fix must show. Shown carried out at once and taken
   * back when refused: resolves `false` then, the server's reason in
   * `actionError`. While one answer for the run is on its way another sends
   * nothing and resolves `false`.
   */
  resume: (
    choice: ProcessResumeChoice,
    note?: string,
    integration?: ProcessIntegrationDecision,
    requestedProof?: readonly ProofKind[],
    retry?: ProcessRetryPick,
    files?: readonly string[],
    /** With retry at a failed step's stop: the way on it offered that the person chose. */
    recovery?: string,
  ) => Promise<boolean>
  /**
   * Answer the run's actions gate — only a person decides there: the action
   * chosen with its edited text, sending it back with a note, or stopping.
   * Resolves `false` when refused, the server's reason in `actionError`.
   */
  answerGate: (answer: ReviewGateAnswer) => Promise<boolean>
  /**
   * Say the person finished the stopped step themselves: the work is at the
   * commit, and the run moves on from the later step chosen. Shown going on
   * from there at once and taken back when refused: resolves `false` then, the
   * server's reason in `actionError`. Shares the one-answer-at-a-time slot.
   */
  finishByHand: (draft: ProcessHandFinishDraft) => Promise<boolean>
  /**
   * Upload a file to hand the run's waiting agent with an answer — kept with the
   * run's chat attachments — resolving the project path the answer names it by.
   */
  uploadAnswerFile: (file: ChatAttachmentFile) => Promise<string>
  /** The run's project files, to pick ones to hand the waiting agent with an answer. */
  loadAnswerProjectFiles: () => Promise<string[]>
  /**
   * Change what proves the stopped feature for the rest of the run — the
   * stop's "Change what proves it" — saving it onto the feature when asked.
   */
  changeProof: (draft: ProofChangeDraft) => Promise<boolean>
  /**
   * Move picked points of the stopped feature's acceptance into a new
   * follow-up on its story — the stop's "Move to a follow-up" — changing what
   * proves it too when asked.
   */
  splitFollowUp: (draft: FeatureSplitDraft) => Promise<boolean>
  /**
   * Decide ONE of several requests the waiting agent left open; the run carries
   * on once the last is decided. Resolves `false` when it was refused; the
   * reason is in `actionError`.
   */
  answerWaitingRequest: (actionId: string, choice: ProcessWaitingItemChoice) => Promise<boolean>
  /**
   * Hold every step agent of the run to `limit` from its next step on.
   * Resolves `false` when it was refused; the reason is in `actionError`.
   */
  setTurnLimit: (limit: ProcessTurnLimit) => Promise<boolean>
  /**
   * Attach one of the group's group stories to a group's run that has none: a
   * run stopped on its legs step for want of one tries it again. Resolves
   * `false` when it was refused; the reason is in `actionError`.
   */
  attachGroupStory: (groupStoryId: string) => Promise<boolean>
  /**
   * Switch the run's agent manager on or off. Resolves `false` when it was
   * refused; the reason is in `actionError`.
   */
  setManager: (enabled: boolean) => Promise<boolean>
  /**
   * Switch the scope's supervisor on or off for the run — shown at once, put
   * back if the host refuses it. Resolves `false` when it was refused; the
   * reason is in `actionError`.
   */
  setSupervisor: (enabled: boolean) => Promise<boolean>
  /**
   * Run the run's step agents — its nested runs' too — on `pick` from their
   * next step: an agent at work finishes its step first. Resolves `false` when
   * it was refused; the reason is in `actionError`.
   */
  setModel: (pick: LaunchAgentPick) => Promise<boolean>
  /**
   * Try again to bring in approved work that did not land, the same way or
   * another. Resolves `false` when it was refused; the reason is in `actionError`.
   */
  retryIntegration: (integration: ProcessIntegrationDecision) => Promise<boolean>
  /**
   * Send approved work that conflicts with its base branch to an agent to
   * resolve; the run comes back for the person to confirm how it lands.
   * Resolves `false` when it was refused; the reason is in `actionError`.
   */
  resolveIntegrationConflict: () => Promise<boolean>
  /**
   * Send a run that ended on a request for changes back for them: it is
   * reopened into the fix with that note and comes back to the same sign-off.
   */
  sendBack: () => Promise<void>
  /**
   * Take a stopped run back up where it was: the step it was on waits to be
   * tried again, or the sign-off it was at waits for a decision.
   */
  revive: () => Promise<void>
  /**
   * Hand what the waiting agent asked for to another agent — a chat opened with
   * the whole ask, with the person's brief when given. The run keeps waiting.
   * Resolves to the chat's topic, or `undefined` when it was refused (the
   * reason is in `actionError`).
   */
  delegate: (note?: string) => Promise<ProcessRunDelegation | undefined>
  cancel: () => Promise<void>
  /**
   * Ask an agent about the step the run stopped at, in the run's own chat: its
   * turn starts with a message naming the step and what it said last. Resolves
   * to the chat, or `undefined` when it was refused (the reason is in `actionError`).
   */
  askAgent: () => Promise<ProcessRunChatOpened | undefined>
  /**
   * Settle one of the final report's "Needs you" items — fine as it is unless
   * `kind` says it is left for later; covered by the filed proof `evidenceIds`
   * cites. Resolves `false` when it was refused.
   */
  resolveNeedsYou: (
    itemId: string,
    kind?: 'resolved' | 'deferred',
    summary?: string,
    evidenceIds?: readonly string[],
  ) => Promise<boolean>
  /**
   * Choose a placement a "Needs you" item offers, by its index: its feature is
   * added to the story and waits on the run, settling the item. Resolves to why
   * it was refused, or `undefined` once done.
   */
  chooseNeedsYouOffer: (itemId: string, offer: number) => Promise<string | undefined>
  /**
   * Start the changes waiting on the run — exactly those shown — in one pass.
   * Resolves `false` when it was refused; the reason is in `actionError`.
   */
  startChanges: (changeIds: readonly string[]) => Promise<boolean>
  /** Take one waiting change off the run; the story keeps its edit. */
  withdrawChange: (changeId: string) => Promise<boolean>
  /** The review branches this run tree owns — for the delete confirm's list. */
  listBranches: () => Promise<ProcessRunBranch[]>
  /** Delete this run and everything it owns (chats, CLI runs, records, opt. branches). */
  deleteRun: (opts?: { deleteBranches?: boolean }) => Promise<DeleteProcessRunResult | undefined>
  /** A person's action on the run's wait for other work, sent and not answered yet. */
  waitPending: ProcessWaitPending | undefined
  /**
   * Continue now, stop waiting, or wait again, with the person's note: shown
   * done at once and taken back when refused, the driver's reason in
   * `actionError`. A second press while one is on its way does nothing.
   */
  decideWait: (action: ProcessWaitAction, note?: string) => Promise<boolean>
  /**
   * Answer a step's paused agent: resume its session, retry the step with a new
   * agent, or stop the run. Resolves `false` when it was refused; the reason is
   * in `actionError`.
   */
  decideAgentPause: (action: AgentPauseAction, note?: string) => Promise<boolean>
}

const AGENT_PAUSE_ROUTES = {
  resume: resumeProcessRunAgentPause,
  retry: retryProcessRunAgentPause,
  stop: stopProcessRunAgentPause,
} as const

const WAIT_ROUTES = {
  'continue-now': continueProcessRunWaitNow,
  'stop-waiting': stopProcessRunWaiting,
  'wait-again': waitProcessRunAgain,
} as const

/** A decision as the resume and integrate routes take it: the way, and who and what it lands as. */
function integrationBody({ mode, ...landing }: ProcessIntegrationDecision) {
  return { integration: mode, ...(Object.keys(landing).length > 0 ? { landing } : {}) }
}

/** The answers to stops on their way, by run: one at a time, read by every view of the run. */
export const processRunAnswersInFlight = new ProcessRunAnswersInFlight()

/** The run this instance holds, for the id it was read for. */
type HeldRun = { runId: string | undefined; run: ProcessRunWithPause | undefined; settled: boolean }

/** Reads of a run under way, by id: every card and chip showing one run shares a single request. */
const readsInFlight = new Map<string, Promise<ProcessRunWithPause>>()

function readProcessRunShared(runId: string): Promise<ProcessRunWithPause> {
  const inFlight = readsInFlight.get(runId)
  if (inFlight) return inFlight
  const read = getProcessRun({ path: { runId }, throwOnError: true })
    .then(({ data }) => data as ProcessRunWithPause)
    .finally(() => readsInFlight.delete(runId))
  readsInFlight.set(runId, read)
  return read
}

function cachedHeldRun(runId: string | undefined): HeldRun {
  const run = cachedProcessRun(runId)
  return { runId, run, settled: runId === undefined || run !== undefined }
}

/**
 * One process run, kept live.
 *
 * The server pushes the WHOLE record on every step change, so the pipeline
 * moves without re-fetching — a pipeline that re-fetched per step would flicker
 * through a loading state on every node, which is most of what the user is
 * watching.
 *
 * Opening a run it has read before — or one a Processes list holds — paints
 * that record at once from `processViewCache`, and re-reads it behind.
 */
export function useProcessRun(runId: string | undefined): UseProcessRun {
  const { token } = useAuth()
  const { ws, client, uploadChatFile } = useApi()
  const [held, setHeld] = useState<HeldRun>(() => cachedHeldRun(runId))
  const [loadError, setLoadError] = useState<Error | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [waitPending, setWaitPending] = useState<ProcessWaitPending | undefined>()
  const current = held.runId === runId ? held : cachedHeldRun(runId)
  const heldRun = current.run
  const isLoaded = current.settled
  const inFlight = useSyncExternalStore(
    processRunAnswersInFlight.subscribe,
    () => (runId ? processRunAnswersInFlight.get(runId) : undefined),
    () => undefined,
  )
  const answering = useMemo(() => processRunAnswering(heldRun, inFlight), [heldRun, inFlight])
  const run = useMemo(() => processRunShownWhileAnswering(heldRun, answering), [heldRun, answering])
  const parkedAt = heldRun?.park?.parkedAt

  const setRun = useCallback(
    (next: ProcessRunWithPause) =>
      setHeld((prev) => {
        const now = prev.runId === runId ? prev : cachedHeldRun(runId)
        if (!processRunRecordIsStale(now.run, next)) return { runId, run: next, settled: true }
        return now === prev && prev.settled ? prev : { ...now, settled: true }
      }),
    [runId],
  )

  const sendInFlight = useCallback(
    async (
      answer: Omit<ProcessAnswerInFlight, 'parkedAt'>,
      send: (runId: string, stop: { parkedAt?: number }) => Promise<ProcessRun>,
      refused: string,
    ) => {
      if (!runId) return false
      const stop = parkedAt !== undefined ? { parkedAt } : {}
      if (!processRunAnswersInFlight.begin(runId, { ...answer, ...stop })) return false
      setActionError(null)
      try {
        setRun(await send(runId, stop))
        return true
      } catch (err) {
        setActionError(extractErrorMessage(err, refused))
        return false
      } finally {
        processRunAnswersInFlight.end(runId)
      }
    },
    [runId, parkedAt, setRun],
  )

  const sendAnswer = useCallback(
    (
      answer: { choice: ProcessResumeChoice; recovery?: string; wayless?: true },
      fields: Omit<ResumeProcessRunData['body'], 'choice' | 'decidedVia'>,
      refused: string,
    ) =>
      sendInFlight(
        answer,
        async (id, stop) => {
          const { data } = await resumeProcessRun({
            path: { runId: id },
            body: { choice: answer.choice, ...fields, decidedVia: client, ...stop },
            throwOnError: true,
          })
          return data as ProcessRun
        },
        refused,
      ),
    [sendInFlight, client],
  )

  const finishByHand = useCallback(
    (draft: ProcessHandFinishDraft) =>
      sendInFlight(
        { choice: PROCESS_FINISH_BY_HAND, toStepId: draft.toStepId },
        async (id, stop) => {
          if (stop.parkedAt === undefined) throw new Error(PROCESS_HAND_FINISH_COPY.refused)
          const { data } = await finishProcessRunStepByHand({
            path: { runId: id },
            body: {
              commit: draft.commit,
              toStepId: draft.toStepId,
              ...(draft.note ? { note: draft.note } : {}),
              parkedAt: stop.parkedAt,
              decidedVia: client,
            },
            throwOnError: true,
          })
          return data as ProcessRun
        },
        PROCESS_HAND_FINISH_COPY.refused,
      ),
    [sendInFlight, client],
  )

  useEffect(() => {
    if (held.runId && held.run) processRunCache.set(held.runId, held.run)
  }, [held])

  useEffect(() => setActionError(null), [runId])

  const refresh = useCallback(async () => {
    if (!runId) {
      setHeld({ runId, run: undefined, settled: true })
      return
    }
    try {
      setRun(await readProcessRunShared(runId))
      setLoadError(null)
    } catch (err) {
      setLoadError(err instanceof Error ? err : new Error(String(err)))
      setHeld((prev) =>
        prev.runId === runId
          ? { ...prev, settled: true }
          : { ...cachedHeldRun(runId), settled: true },
      )
    }
  }, [runId, setRun])

  useEffect(() => {
    if (!token) return
    void refresh()
  }, [token, refresh])

  useEffect(() => {
    if (!runId) return
    const offUpdate = ws.on('process:run-update', (data: unknown) => {
      const update = data as { runId?: string; run?: ProcessRunWithPause; deleted?: boolean }
      if (update?.runId !== runId) return
      if (update.run) {
        setRun(update.run)
        return
      }
      if (update.deleted) {
        processRunCache.delete(runId)
        setHeld({ runId, run: undefined, settled: true })
      }
    })
    const offReconnect = ws.onReconnect(() => void refresh())
    return () => {
      offUpdate()
      offReconnect()
    }
  }, [ws, runId, setRun, refresh])

  const resume = useCallback(
    (
      choice: ProcessResumeChoice,
      note?: string,
      integration?: ProcessIntegrationDecision,
      requestedProof?: readonly ProofKind[],
      retry?: ProcessRetryPick,
      files?: readonly string[],
      recovery?: string,
    ) =>
      sendAnswer(
        processResumeAnswer(choice, recovery, integration),
        {
          ...(recovery ? { recovery } : {}),
          ...(note ? { note } : {}),
          ...(integration ? integrationBody(integration) : {}),
          ...(requestedProof && requestedProof.length > 0
            ? { requestedProof: [...requestedProof] }
            : {}),
          ...(retry?.retryMode ? { retryMode: retry.retryMode } : {}),
          ...(retry?.turnLimit ? { turnLimit: retry.turnLimit } : {}),
          ...(retry?.spendUsd !== undefined ? { attemptSpendUsd: retry.spendUsd } : {}),
          ...(processRetryUseCurrentDefinitions(retry) ? { useCurrentDefinitions: true } : {}),
          ...(files && files.length > 0 ? { files: [...files] } : {}),
        },
        'The run could not be answered.',
      ),
    [sendAnswer],
  )

  const answerGate = useCallback(
    (answer: ReviewGateAnswer) => {
      const { choice, ...fields } = reviewGateResumeBody(answer)
      return sendAnswer({ choice }, fields, 'The run could not be answered.')
    },
    [sendAnswer],
  )

  const projectId = run?.projectId
  const runScope = run?.scope
  const uploadAnswerFile = useCallback(
    async (file: ChatAttachmentFile) => {
      if (!runId || !runScope) throw new Error('The run is not loaded yet.')
      return uploadChatFile(processRunChatContext({ id: runId, scope: runScope }), file)
    },
    [runId, runScope, uploadChatFile],
  )

  const loadAnswerProjectFiles = useCallback(
    async () => (projectId ? loadProjectFilePaths(projectId) : []),
    [projectId],
  )

  const changeProof = useCallback(
    (draft: ProofChangeDraft) => {
      const note = draft.note.trim()
      return sendAnswer(
        { choice: 'change-proof' },
        {
          ...(note ? { note } : {}),
          proofPlan: { kinds: [...draft.kinds] },
          ...(draft.save ? { saveProofPlan: true } : {}),
        },
        'The proof could not be changed.',
      )
    },
    [sendAnswer],
  )

  const splitFollowUp = useCallback(
    (draft: FeatureSplitDraft) =>
      sendAnswer(
        { choice: 'split-follow-up' },
        featureSplitResumeFields(draft),
        'The points could not be moved.',
      ),
    [sendAnswer],
  )

  const answerWaitingRequest = useCallback(
    async (actionId: string, choice: ProcessWaitingItemChoice) => {
      if (!runId) return false
      setActionError(null)
      try {
        const { data } = await answerProcessRunWaitingRequest({
          path: { runId, actionId },
          body: { choice, decidedVia: client },
          throwOnError: true,
        })
        setRun(data as ProcessRun)
        return true
      } catch (err) {
        setActionError(extractErrorMessage(err, 'The request could not be answered.'))
        return false
      }
    },
    [runId, client, setRun],
  )

  const retryIntegration = useCallback(
    async (integration: ProcessIntegrationDecision) => {
      if (!runId) return false
      setActionError(null)
      try {
        const { data } = await retryProcessRunIntegration({
          path: { runId },
          body: integrationBody(integration),
          throwOnError: true,
        })
        setRun(data as ProcessRun)
        return true
      } catch (err) {
        setActionError(extractErrorMessage(err, 'The work could not be brought in.'))
        return false
      }
    },
    [runId, setRun],
  )

  const resolveIntegrationConflict = useCallback(async () => {
    if (!runId) return false
    setActionError(null)
    try {
      const { data } = await resolveProcessRunIntegrationConflict({
        path: { runId },
        throwOnError: true,
      })
      setRun(data as ProcessRun)
      return true
    } catch (err) {
      setActionError(extractErrorMessage(err, 'The conflict could not be sent to an agent.'))
      return false
    }
  }, [runId, setRun])

  const sendBack = useCallback(async () => {
    if (!runId) return
    setActionError(null)
    try {
      const { data } = await sendProcessRunBackForChanges({ path: { runId }, throwOnError: true })
      setRun(data as ProcessRun)
    } catch (err) {
      setActionError(extractErrorMessage(err, 'The run could not be sent back.'))
    }
  }, [runId, setRun])

  const revive = useCallback(async () => {
    if (!runId) return
    setActionError(null)
    try {
      const { data } = await reviveProcessRun({ path: { runId }, throwOnError: true })
      setRun(data as ProcessRun)
    } catch (err) {
      setActionError(extractErrorMessage(err, 'The run could not be resumed.'))
    }
  }, [runId, setRun])

  const delegate = useCallback(
    async (note?: string): Promise<ProcessRunDelegation | undefined> => {
      if (!runId) return undefined
      setActionError(null)
      try {
        const { data } = await delegateProcessRunAsk({
          path: { runId },
          body: note?.trim() ? { note: note.trim() } : {},
          throwOnError: true,
        })
        const result = data as { run: ProcessRun } & ProcessRunDelegation
        setRun(result.run)
        return { chatContextId: result.chatContextId, topicId: result.topicId }
      } catch (err) {
        setActionError(extractErrorMessage(err, 'The ask could not be handed on.'))
        return undefined
      }
    },
    [runId, setRun],
  )

  const setTurnLimit = useCallback(
    async (limit: ProcessTurnLimit) => {
      if (!runId) return false
      setActionError(null)
      try {
        const { data } = await setProcessRunTurnLimit({
          path: { runId },
          body: { turnLimit: limit },
          throwOnError: true,
        })
        setRun(data as ProcessRun)
        return true
      } catch (err) {
        setActionError(extractErrorMessage(err, 'The turn limit could not be changed.'))
        return false
      }
    },
    [runId, setRun],
  )

  const attachGroupStory = useCallback(
    async (groupStoryId: string) => {
      if (!runId) return false
      setActionError(null)
      try {
        const { data } = await attachProcessRunGroupStory({
          path: { runId },
          body: { groupStoryId, decidedVia: client },
          throwOnError: true,
        })
        setRun(data as ProcessRun)
        return true
      } catch (err) {
        setActionError(extractErrorMessage(err, PROCESS_RUN_GROUP_STORY_COPY.failed))
        return false
      }
    },
    [runId, client, setRun],
  )

  const setManager = useCallback(
    async (enabled: boolean) => {
      if (!runId) return false
      setActionError(null)
      try {
        const { data } = await setProcessRunManager({
          path: { runId },
          body: { enabled },
          throwOnError: true,
        })
        setRun(data as ProcessRun)
        return true
      } catch (err) {
        setActionError(extractErrorMessage(err, 'The run’s manager could not be switched.'))
        return false
      }
    },
    [runId, setRun],
  )

  const setSupervisor = useCallback(
    async (enabled: boolean) => {
      if (!runId || !heldRun) return false
      const before = heldRun
      setActionError(null)
      setRun(withRunSupervisor(before, enabled, Date.now()))
      try {
        const { data } = await setProcessRunSupervisor({
          path: { runId },
          body: { enabled },
          throwOnError: true,
        })
        setRun(data as ProcessRun)
        return true
      } catch (err) {
        setRun(before)
        setActionError(extractErrorMessage(err, RUN_SUPERVISOR_COPY.failed))
        return false
      }
    },
    [runId, heldRun, setRun],
  )

  const setModel = useCallback(
    async (pick: LaunchAgentPick) => {
      if (!runId) return false
      setActionError(null)
      try {
        const { data } = await setProcessRunModel({
          path: { runId },
          body: { ...runModelChangeBody(pick), decidedVia: client },
          throwOnError: true,
        })
        setRun(data as ProcessRun)
        return true
      } catch (err) {
        setActionError(extractErrorMessage(err, 'The run’s model could not be changed.'))
        return false
      }
    },
    [runId, client, setRun],
  )

  const cancel = useCallback(async () => {
    if (!runId) return
    setActionError(null)
    try {
      const { data } = await cancelProcessRun({ path: { runId }, throwOnError: true })
      setRun(data as ProcessRun)
    } catch (err) {
      setActionError(extractErrorMessage(err, 'The run could not be stopped.'))
    }
  }, [runId, setRun])

  const askAgent = useCallback(async (): Promise<ProcessRunChatOpened | undefined> => {
    if (!runId) return undefined
    setActionError(null)
    try {
      const { data } = await askAgentAboutProcessRunPark({ path: { runId }, throwOnError: true })
      return data as ProcessRunChatOpened
    } catch (err) {
      setActionError(extractErrorMessage(err, 'An agent could not be asked about this step.'))
      return undefined
    }
  }, [runId])

  const resolveNeedsYou = useCallback(
    async (
      itemId: string,
      kind?: 'resolved' | 'deferred',
      summary?: string,
      evidenceIds?: readonly string[],
    ) => {
      if (!runId) return false
      setActionError(null)
      try {
        const { data } = await resolveProcessRunNeedsYouItem({
          path: { runId },
          body: {
            itemId,
            ...(kind ? { kind } : {}),
            ...(summary ? { summary } : {}),
            ...(evidenceIds?.length ? { evidenceIds: [...evidenceIds] } : {}),
          },
          throwOnError: true,
        })
        setRun(data as ProcessRun)
        return true
      } catch (err) {
        setActionError(extractErrorMessage(err, 'Your decision could not be recorded.'))
        return false
      }
    },
    [runId, setRun],
  )

  const chooseNeedsYouOffer = useCallback(
    async (itemId: string, offer: number): Promise<string | undefined> => {
      if (!runId) return NEEDS_YOU_OFFERS_COPY.failed
      try {
        const { data } = await chooseProcessRunNeedsYouOffer({
          path: { runId, itemId },
          body: { offer },
          throwOnError: true,
        })
        setRun(data as ProcessRun)
        return undefined
      } catch (err) {
        return extractErrorMessage(err, NEEDS_YOU_OFFERS_COPY.failed)
      }
    },
    [runId, setRun],
  )

  const startChanges = useCallback(
    async (changeIds: readonly string[]) => {
      if (!runId) return false
      setActionError(null)
      try {
        const { data } = await startProcessRunChanges({
          path: { runId },
          body: { changeIds: [...changeIds], decidedVia: client },
          throwOnError: true,
        })
        setRun(data as ProcessRun)
        return true
      } catch (err) {
        setActionError(extractErrorMessage(err, 'The changes could not be started.'))
        return false
      }
    },
    [runId, client, setRun],
  )

  const withdrawChange = useCallback(
    async (changeId: string) => {
      if (!runId) return false
      setActionError(null)
      try {
        const { data } = await withdrawProcessRunChange({
          path: { runId, changeId },
          throwOnError: true,
        })
        setRun(data as ProcessRun)
        return true
      } catch (err) {
        setActionError(extractErrorMessage(err, 'The change could not be removed.'))
        return false
      }
    },
    [runId, setRun],
  )

  const listBranches = useCallback(async (): Promise<ProcessRunBranch[]> => {
    if (!runId) return []
    const { data } = await listProcessRunBranches({ path: { runId }, throwOnError: true })
    return (data as ProcessRunBranch[] | undefined) ?? []
  }, [runId])

  const decideWait = useCallback(
    async (action: ProcessWaitAction, note?: string) => {
      if (!runId || waitPending) return false
      setActionError(null)
      setWaitPending({ action, at: Date.now() })
      try {
        const { data } = await WAIT_ROUTES[action]({
          path: { runId },
          body: processWaitActionBody(client, note),
          throwOnError: true,
        })
        setRun(data as ProcessRun)
        return true
      } catch (err) {
        setActionError(extractErrorMessage(err, 'The wait could not be changed.'))
        return false
      } finally {
        setWaitPending(undefined)
      }
    },
    [runId, client, setRun, waitPending],
  )

  const decideAgentPause = useCallback(
    async (action: AgentPauseAction, note?: string) => {
      if (!runId) return false
      setActionError(null)
      try {
        const { data } = await AGENT_PAUSE_ROUTES[action]({
          path: { runId },
          body: { decidedVia: client, ...(note ? { note } : {}) },
          throwOnError: true,
        })
        setRun(data as ProcessRunWithPause)
        return true
      } catch (err) {
        setActionError(extractErrorMessage(err, AGENT_PAUSE_COPY.failed[action]))
        return false
      }
    },
    [runId, client, setRun],
  )

  const deleteRun = useCallback(
    async (opts?: { deleteBranches?: boolean }) => {
      if (!runId) return undefined
      const { data } = await deleteProcessRun({
        path: { runId },
        body: { ...(opts?.deleteBranches ? { deleteBranches: true } : {}) },
        throwOnError: true,
      })
      processRunCache.delete(runId)
      return data as DeleteProcessRunResult | undefined
    },
    [runId],
  )

  return useMemo<UseProcessRun>(
    () => ({
      isLoaded,
      loadError,
      actionError,
      run,
      answering,
      refresh,
      resume,
      answerGate,
      finishByHand,
      uploadAnswerFile,
      loadAnswerProjectFiles,
      changeProof,
      splitFollowUp,
      answerWaitingRequest,
      setTurnLimit,
      attachGroupStory,
      setManager,
      setSupervisor,
      setModel,
      retryIntegration,
      resolveIntegrationConflict,
      sendBack,
      revive,
      delegate,
      cancel,
      askAgent,
      resolveNeedsYou,
      chooseNeedsYouOffer,
      startChanges,
      withdrawChange,
      listBranches,
      deleteRun,
      waitPending,
      decideWait,
      decideAgentPause,
    }),
    [
      isLoaded,
      loadError,
      actionError,
      run,
      answering,
      refresh,
      resume,
      answerGate,
      finishByHand,
      uploadAnswerFile,
      loadAnswerProjectFiles,
      changeProof,
      splitFollowUp,
      answerWaitingRequest,
      setTurnLimit,
      attachGroupStory,
      setManager,
      setSupervisor,
      setModel,
      retryIntegration,
      resolveIntegrationConflict,
      sendBack,
      revive,
      delegate,
      cancel,
      askAgent,
      resolveNeedsYou,
      chooseNeedsYouOffer,
      startChanges,
      withdrawChange,
      listBranches,
      deleteRun,
      waitPending,
      decideWait,
      decideAgentPause,
    ],
  )
}
