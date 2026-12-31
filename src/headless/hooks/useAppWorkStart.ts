import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import type { ProcessDefinition } from 'thefactory-tools/types'
import { makeAppWork } from '../api/appWorkStart'
import { getProcess } from '../api'
import { extractErrorMessage } from '../api/errorMessage'
import type { BridgeRequest } from '../utils/appBridge'
import {
  isWorkStartRequest,
  parseWorkStartPayload,
  workStartDeclined,
  workStartDraftError,
  workStartStarted,
} from '../utils/appWorkStart'
import {
  APP_WORK_START_CLOSED,
  APP_WORK_START_FAILED,
  APP_WORK_START_NO_PROJECT,
} from '../utils/appWorkStartConstants'
import { AppWorkStartStore } from '../utils/appWorkStartStore'
import type {
  AppWorkStartAsk,
  AppWorkStartDraft,
  AppWorkStartReply,
} from '../utils/appWorkStartTypes'
import { oneShotProcessOf } from '../utils/oneShotStart'
import type { OneShotProcess } from '../utils/oneShotStartTypes'
import type { StartWorkOutcome } from '../utils/workLaunchViewTypes'
import { useStartWork, type StartWorkState } from './useStartWork'
import { startStoryWorkRequest } from './useWorkLaunch'

export interface UseAppWorkStart {
  /** The ask the person is answering, or `null`. Draw it over the App view. */
  ask: AppWorkStartAsk | null
  /**
   * Takes an `overseer:work.start` request and returns its answer, settled when the person
   * answers — never on a timer. Any other request returns `null`.
   */
  handleBridgeMessage: (req: BridgeRequest) => Promise<AppWorkStartReply> | null
  edit: (draft: AppWorkStartDraft) => void
  /**
   * Make the story and its features, then open the choice of how they run; a failure stays on
   * the ask for another Start.
   */
  start: () => void
  /**
   * Start the ask's one-shot process at once: make its story and launch it with the agent
   * picked in the small window. A failure stays on the ask for another Start.
   */
  startOneShot: (agentPick: Record<string, unknown>) => void
  /** Decline the ask: nothing is made. */
  cancel: () => void
  /**
   * The made work's choice of a process run or the chat, and its launch card — every Run's
   * own. Draw it with `StartWorkDialog`; closing it goes back to the ask.
   */
  startWork: StartWorkState
}

/**
 * An embedded app's `work.start`: the person confirms (and may edit) the work over the App view
 * before anything is made, then chooses how it runs as at every Run. `mountKey` names the mounted
 * app; when it changes or the App view goes away, every open ask is declined with a reason, since
 * the app that asked is gone.
 */
export function useAppWorkStart(
  projectId: string | undefined,
  mountKey: string,
  /** The agent work started in a chat runs on — `useProjectWorkLaunch().chatAgent`. */
  chatAgent?: Record<string, unknown>,
): UseAppWorkStart {
  const [store] = useState(() => new AppWorkStartStore())
  const current = useSyncExternalStore(
    useCallback((listener: () => void) => store.subscribe(listener), [store]),
    () => store.current(),
    () => store.current(),
  )
  const askId = current?.id
  const askProcessId = current?.draft.processId
  const [read, setRead] = useState<{ askId: number; oneShot?: OneShotProcess }>()
  useEffect(() => {
    if (askId === undefined || !askProcessId || !projectId) return
    let live = true
    getProcess({
      path: { processId: askProcessId },
      query: { projectId },
      throwOnError: true,
    })
      .then(({ data }) => oneShotProcessOf(data as ProcessDefinition))
      .catch(() => undefined)
      .then((oneShot) => {
        if (live) setRead({ askId, ...(oneShot ? { oneShot } : {}) })
      })
    return () => {
      live = false
    }
  }, [askId, askProcessId, projectId])
  const ask = useMemo<AppWorkStartAsk | null>(() => {
    if (!current?.draft.processId || !projectId) return current
    if (read?.askId !== current.id) return { ...current, checking: true }
    return read.oneShot ? { ...current, oneShot: read.oneShot } : current
  }, [current, projectId, read])

  const onStarted = useCallback(
    (outcome: StartWorkOutcome) => {
      const current = store.current()
      const storyId = current?.progress.storyId
      if (!current?.launching || !storyId) return
      const runId = outcome.mode === 'process' ? outcome.processRunId : undefined
      store.settle(current.id, workStartStarted(storyId, runId))
    },
    [store],
  )
  const work = useStartWork(onStarted, chatAgent)
  const { open: openWork, close: closeWork } = work

  useEffect(
    () => () => {
      closeWork()
      store.declineAll(APP_WORK_START_CLOSED)
    },
    [closeWork, store, mountKey],
  )

  const handleBridgeMessage = useCallback(
    (req: BridgeRequest) => {
      if (!isWorkStartRequest(req)) return null
      if (!projectId) return Promise.reject(new Error(APP_WORK_START_NO_PROJECT))
      const draft = parseWorkStartPayload(req.payload)
      if ('error' in draft) return Promise.reject(new Error(draft.error))
      return store.enqueue(draft)
    },
    [projectId, store],
  )

  const edit = useCallback(
    (draft: AppWorkStartDraft) => {
      const current = store.current()
      if (current) store.edit(current.id, draft)
    },
    [store],
  )

  const start = useCallback(() => {
    const current = store.current()
    if (!current || current.busy || current.launching) return
    if (!projectId) {
      store.fail(current.id, APP_WORK_START_NO_PROJECT)
      return
    }
    const invalid = workStartDraftError(current.draft)
    if (invalid) {
      store.fail(current.id, invalid)
      return
    }
    store.setBusy(current.id, true)
    makeAppWork(projectId, current.draft, current.progress, (progress) =>
      store.setProgress(current.id, progress),
    )
      .then(({ storyId, featureIds }) => {
        store.setLaunching(current.id, true)
        const { processId } = current.draft
        if (processId) openWork({ projectId, storyId, featureIds, processId }, 'process')
        else openWork({ projectId, storyId, featureIds })
      })
      .catch((err: unknown) =>
        store.fail(current.id, err instanceof Error ? err.message : APP_WORK_START_FAILED),
      )
  }, [openWork, projectId, store])

  const startOneShot = useCallback(
    (agentPick: Record<string, unknown>) => {
      const current = store.current()
      const processId = current?.draft.processId
      if (!current || !processId || !projectId || current.busy || current.launching) return
      store.setBusy(current.id, true)
      makeAppWork(projectId, current.draft, current.progress, (progress) =>
        store.setProgress(current.id, progress),
      )
        .then(async ({ storyId, featureIds }) => {
          const started = await startStoryWorkRequest({
            projectId,
            storyId,
            featureIds,
            choice: {
              mode: 'process',
              decision: { ...chatAgent, ...agentPick, mode: 'process', processId },
            },
          })
          store.settle(
            current.id,
            workStartStarted(
              storyId,
              started.mode === 'process' ? started.processRunId : undefined,
            ),
          )
        })
        .catch((err: unknown) =>
          store.fail(current.id, extractErrorMessage(err, APP_WORK_START_FAILED)),
        )
    },
    [chatAgent, projectId, store],
  )

  const cancel = useCallback(() => {
    const current = store.current()
    if (current && !current.busy && !current.launching)
      store.settle(current.id, workStartDeclined())
  }, [store])

  const startWork = useMemo<StartWorkState>(
    () => ({
      ...work,
      close: () => {
        closeWork()
        const current = store.current()
        if (current?.launching) store.setLaunching(current.id, false)
      },
    }),
    [closeWork, store, work],
  )

  return { ask, handleBridgeMessage, edit, start, startOneShot, cancel, startWork }
}
