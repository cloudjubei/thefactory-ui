import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { isReflectedPark, processRunParkChoices } from 'thefactory-tools/utils'
import type { ProcessParkChoice } from 'thefactory-tools/types'

import { useProjectsOptional } from '../contexts/ProjectsContext'
import { APP_RUN_STRIP_REFUSED } from '../utils/appRunStripConstants'
import { appRunStripPressed, appRunStripRun, appRunStripView } from '../utils/appRunStrip'
import type {
  AppRunStripAnswer,
  AppRunStripPress,
  AppRunStripView,
} from '../utils/appRunStripTypes'
import { optimisticMirrorRun } from '../utils/processRunAnswer'
import { isProcessRunActive } from '../utils/processRunCurrent'
import { processRetryAnswerPick, processRetryPickStart } from '../utils/processTurnLimitView'
import { APP_RUN_STRIP_DISMISSED_STORAGE_PREFIX } from '../utils/projectStorageKeysConstants'
import { useAppRunStripActivity } from './useAppRunStripActivity'
import { useProcessRun, type UseProcessRun } from './useProcessRun'
import { useProcessRuns } from './useProcessRuns'
import { useProjectViews } from './useProjectViews'
import type { SyncKVStorage } from './useStorageBackedState'

export type UseAppRunStrip = {
  /** What the strip shows; nothing without a run to show, or once its end was dismissed. */
  view: AppRunStripView | undefined
  /** The steps and the feed are shown. */
  open: boolean
  setOpen: (open: boolean) => void
  /** Press one of the view's answers. */
  press: (answer: AppRunStripAnswer) => void
  /** Send the person's own words as the answer. */
  reply: (words: string) => void
  /** End the run — the caller has asked the person first. */
  stop: () => void
  /** Put a finished run's strip away, for this run on this device. */
  dismiss: () => void
  /** The last press was refused, in plain words. */
  error: string | undefined
}

function read(storage: SyncKVStorage, key: string): string | null {
  try {
    return storage.get(key)
  } catch {
    return null
  }
}

function useDismissedRun(storage: SyncKVStorage, projectId: string) {
  const key = `${APP_RUN_STRIP_DISMISSED_STORAGE_PREFIX}${projectId}`
  const [put, setPut] = useState<{ key: string; runId: string }>()
  const dismiss = useCallback(
    (runId: string) => {
      setPut({ key, runId })
      try {
        storage.set(key, runId)
      } catch {
        return
      }
    },
    [storage, key],
  )
  return { dismissedRunId: put?.key === key ? put.runId : read(storage, key), dismiss }
}

function retry(on: UseProcessRun, offer: ProcessParkChoice): Promise<boolean> {
  const pick = processRetryAnswerPick(offer, processRetryPickStart(offer))
  return on.resume('retry', undefined, undefined, undefined, pick)
}

/**
 * The strip above a project's app: the project's run {@link appRunStripRun} picks, live
 * from the same store as the run list and its page. Its answers go the run
 * page's own way ({@link useProcessRun}) and only ever from a press; each
 * shows at once and comes back with a word when it was refused. One press is
 * sent for one stop, however often it is pressed.
 */
export function useAppRunStrip(
  projectId: string,
  storage: SyncKVStorage,
  onOpenRun: (runId: string) => void,
): UseAppRunStrip {
  const { runs } = useProcessRuns(projectId)
  const { dismissedRunId, dismiss: putAway } = useDismissedRun(storage, projectId)
  const projects = useProjectsOptional()?.projects
  const { viewOf } = useProjectViews()
  const projectView = viewOf(projects?.find((project) => project.id === projectId))
  const newest = useMemo(() => appRunStripRun(runs, projectView), [runs, projectView])
  const runId = newest && newest.id !== dismissedRunId ? newest.id : undefined
  const own = useProcessRun(runId)
  const park = own.run?.park
  const nested = useProcessRun(park && isReflectedPark(park) ? park.childRunId : undefined)
  const run = useMemo(
    () => own.run && optimisticMirrorRun(own.run, nested.answering ? nested.run : undefined),
    [own.run, nested.answering, nested.run],
  )

  const [openRunId, setOpenRunId] = useState<string>()
  const open = runId !== undefined && openRunId === runId
  const setOpen = useCallback((on: boolean) => setOpenRunId(on ? runId : undefined), [runId])
  const active = run !== undefined && isProcessRunActive(run)
  const activity = useAppRunStripActivity(active || open ? run : undefined, open)

  const [pending, setPending] = useState<AppRunStripPress>()
  const [last, setLast] = useState<AppRunStripPress>()
  const [revivingId, setRevivingId] = useState<string>()
  const sending = useRef<string | undefined>(undefined)
  useEffect(() => {
    sending.current = undefined
    setPending(undefined)
    setLast(undefined)
    setRevivingId(undefined)
  }, [runId])

  const settled = useMemo(
    () => run && appRunStripView({ run, activity, ...(nested.run ? { nested: nested.run } : {}) }),
    [run, activity, nested.run],
  )
  const reviving = revivingId !== undefined && revivingId === runId
  const view =
    settled &&
    appRunStripPressed(settled, reviving ? { kind: 'again', stopKey: settled.stopKey } : pending)

  const stopKey = settled?.stopKey
  const send = useCallback(
    (kind: AppRunStripPress['kind'], go: () => Promise<unknown>) => {
      if (stopKey === undefined || sending.current === stopKey) return
      const press = { kind, stopKey }
      sending.current = stopKey
      setPending(press)
      setLast(press)
      void go().finally(() => {
        if (sending.current === stopKey) sending.current = undefined
        setPending((now) => (now === press ? undefined : now))
      })
    },
    [stopKey],
  )

  const refused = own.actionError ?? nested.actionError
  const revivedRetry = useRef(own)
  revivedRetry.current = own
  useEffect(() => {
    if (!reviving) return
    if (own.actionError) return setRevivingId(undefined)
    if (own.run?.status === 'cancelled' || !own.run) return
    setRevivingId(undefined)
    const offer =
      own.run.park && own.run.park.reason !== 'gate'
        ? processRunParkChoices(own.run).find((choice) => choice.choice === 'retry')
        : undefined
    if (offer) send('again', () => retry(revivedRetry.current, offer))
  }, [reviving, own.actionError, own.run, send])

  const holder = nested.run?.park ? nested : own
  const press = useCallback(
    ({ action }: AppRunStripAnswer) => {
      if (!runId) return
      switch (action.kind) {
        case 'open':
          return onOpenRun(runId)
        case 'resume':
          return send('answer', () => holder.resume(action.choice, action.note))
        case 'request':
          return send('answer', () => holder.answerWaitingRequest(action.actionId, action.choice))
        case 'retry':
          return send('again', () => retry(holder, action.offer))
        case 'pause':
          return send('again', () => own.decideAgentPause(action.action))
        case 'revive':
          return send('again', () => {
            setRevivingId(runId)
            return own.revive()
          })
      }
    },
    [runId, onOpenRun, send, holder, own],
  )
  const replyChoice = settled?.reply?.choice
  const reply = useCallback(
    (words: string) => {
      const note = words.trim()
      if (note && replyChoice) send('answer', () => holder.resume(replyChoice, note))
    },
    [send, holder, replyChoice],
  )
  const stop = useCallback(() => send('stop', () => own.cancel()), [send, own])
  const dismiss = useCallback(() => {
    if (runId) putAway(runId)
  }, [runId, putAway])

  const error =
    refused && !pending && !reviving && last && last.stopKey === stopKey
      ? APP_RUN_STRIP_REFUSED[last.kind]
      : undefined
  return { view, open, setOpen, press, reply, stop, dismiss, error }
}
