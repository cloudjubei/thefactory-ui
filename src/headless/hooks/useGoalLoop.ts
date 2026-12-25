import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { GoalLoopAnswer } from 'thefactory-tools/types'
import { useApi } from '../api/ApiContext'
import { useAuth } from '../api/AuthContext'
import { useLLMConfigs } from '../contexts/LLMConfigsContext'
import {
  goalBudgetOf,
  goalLoopDashboard,
  goalLoopDiffKey,
  goalLoopStartView,
  goalRoundPanel,
  goalRoundRows,
  goalSignOffPanel,
  goalSignOffReady,
  goalSignOffTooLarge,
} from '../utils/goalLoopView'
import {
  GOAL_LOOP_AWAY_MS,
  GOAL_LOOP_LOOK_AFTER_MS,
  GOAL_LOOP_TICK_MS,
  GOAL_LOOP_UPDATE_EVENT,
} from '../utils/goalLoopViewConstants'
import type {
  GoalLoopDashboard,
  GoalLoopDiffRef,
  GoalLoopDiffState,
  GoalLoopPanelRef,
  GoalLoopStart,
  GoalLoopStartView,
  GoalRoundPanel,
  GoalRoundRows,
  GoalSignOffPanel,
} from '../utils/goalLoopViewTypes'
import {
  launchAgentPickMetadata,
  launchAgentPickOf,
  launchAgentPickRunner,
} from '../utils/launchAgentPick'
import type { LaunchModelChipSlot } from '../utils/launchAgentPickTypes'
import { GoalLoopStore } from './goalLoopStore'
import { useLaunchAgentPick } from './useLaunchAgentPick'
import { useWorkLaunchAgent } from './useWorkLaunch'

export type UseGoalLoopOptions = {
  /** The clock every time is counted against. */
  now?: () => number
  /** Whether the page can be seen; a phone's cannot while its app is in the background. */
  inFront?: boolean
}

export type UseGoalLoop = {
  loaded: boolean
  /** Why the loop could not be read, or an action was taken back. */
  error: string | null
  dismissError: () => void
  /** Try a first read that failed again. */
  readAgain: () => void
  /** The loop's page; absent while the start card stands there. */
  dashboard: GoalLoopDashboard | undefined
  /** The start card: no loop yet, or a new one after a reached target. */
  start: GoalLoopStartView & {
    choose: (goalId: string) => void
    /** The budget as typed; Start is off for anything that is no amount of money. */
    budget: string
    setBudget: (text: string) => void
    /** The shared launch chip's slot: the agent the loop starts on, the person's own until they pick another. */
    modelChip: LaunchModelChipSlot
    canStart: boolean
    go: () => Promise<boolean>
    /** Back to the loop that reached its target; absent when the start stands there for want of a loop. */
    back?: () => void
  }
  chooseNew: () => void

  rounds: GoalRoundRows & {
    only: 'all' | 'kept'
    setOnly: (only: 'all' | 'kept') => void
    toggleAll: () => void
  }

  panel: GoalRoundPanel | GoalSignOffPanel | undefined
  openRound: (n: number) => void
  openSignOff: () => void
  closePanel: () => void
  /** A change of the open panel; reading while it is on its way. */
  diffOf: (ref: GoalLoopDiffRef) => GoalLoopDiffState
  /** Read a change that failed again. */
  readDiff: (ref: GoalLoopDiffRef) => void
  /** Off until every change of the sign-off has been read. */
  canApprove: boolean
  /** What the sign-off's changes leave out because it is too large. */
  tooLarge: string | undefined
  /** Shown at once and the panel closed; back with an error when refused. */
  approve: () => Promise<boolean>
  reject: (note: string) => Promise<boolean>

  requestStop: () => void
  cancelStop: () => void
  confirmStop: () => Promise<boolean>
  startAgain: () => Promise<boolean>
  goOn: () => Promise<boolean>
  raiseBudget: (byUsd: number) => Promise<boolean>
}

const NO_ROUNDS: GoalRoundRows = { rows: [], meta: '' }
const READING: GoalLoopDiffState = { state: 'reading' }

/**
 * A project's Loop tab: its goal loop, kept live from the socket, with the
 * person's actions on it, its start card and the panel that is open. The page
 * notes the person's look once it has been open for a moment, and again when
 * it closes or goes out of sight; what it shows as new stays as it was on
 * opening, and coming back to it after a while is a new opening.
 */
export function useGoalLoop(
  projectId: string,
  { now: clock = Date.now, inFront = true }: UseGoalLoopOptions = {},
): UseGoalLoop {
  const { token } = useAuth()
  const { ws, client } = useApi()
  const clientRef = useRef(client)
  clientRef.current = client
  const clockRef = useRef(clock)
  clockRef.current = clock
  const store = useMemo(
    () =>
      new GoalLoopStore(
        projectId,
        () => clientRef.current,
        () => clockRef.current(),
      ),
    [projectId],
  )
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)
  const loop = useMemo(() => store.shownLoop(), [store, state])
  const [now, setNow] = useState(() => clock())

  useEffect(() => {
    setNow(clockRef.current())
    const timer = setInterval(() => setNow(clockRef.current()), GOAL_LOOP_TICK_MS)
    return () => clearInterval(timer)
  }, [state])

  useEffect(() => {
    if (!token) return
    void store.refresh()
    const offUpdate = ws.on<GoalLoopAnswer>(GOAL_LOOP_UPDATE_EVENT, (answer) => {
      if (answer) store.onAnswer(answer)
    })
    const offReconnect = ws.onReconnect(() => void store.refresh())
    return () => {
      offUpdate()
      offReconnect()
    }
  }, [ws, token, store])

  const leftAt = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (!inFront) {
      leftAt.current = clockRef.current()
      return
    }
    const left = leftAt.current
    leftAt.current = undefined
    if (left !== undefined && clockRef.current() - left >= GOAL_LOOP_AWAY_MS) void store.openAgain()
  }, [store, inFront])

  const loopId = state.answer?.loop?.id
  useEffect(() => {
    if (!loopId || !inFront) return
    let looked = false
    const timer = setTimeout(() => {
      looked = true
      void store.noteLooked()
    }, GOAL_LOOP_LOOK_AFTER_MS)
    return () => {
      clearTimeout(timer)
      if (looked) void store.noteLooked()
    }
  }, [store, loopId, inFront])

  const [only, setOnly] = useState<'all' | 'kept'>('all')
  const [all, setAll] = useState(false)
  const [open, setOpen] = useState<GoalLoopPanelRef>()
  const [chosen, setChosen] = useState<string>()
  const [budget, setBudgetText] = useState('')
  const { chatAgent } = useWorkLaunchAgent()
  const { activeAgentRunConfig } = useLLMConfigs()
  const { pick, slot } = useLaunchAgentPick(launchAgentPickOf(chatAgent))
  const agent: GoalLoopStart['agent'] = {
    runner: launchAgentPickRunner(pick, 'cli'),
    ...launchAgentPickMetadata(pick),
    ...(pick.api && activeAgentRunConfig ? { llmConfigId: activeAgentRunConfig.id } : {}),
  }

  useEffect(() => {
    setOpen(undefined)
    setAll(false)
    setOnly('all')
    setChosen(undefined)
    setBudgetText('')
  }, [projectId])

  const { look, stopAsked, starting, choosing } = state
  const dashboard = useMemo(
    () => (loop && !choosing ? goalLoopDashboard(loop, { now, look, stopAsked }) : undefined),
    [loop, choosing, now, look, stopAsked],
  )
  const rows = useMemo(
    () => (loop ? goalRoundRows(loop, { now, look, only, all }) : NO_ROUNDS),
    [loop, now, look, only, all],
  )
  const signOff = useMemo(() => (loop ? goalSignOffPanel(loop) : undefined), [loop])
  const panel = useMemo(() => {
    if (!loop || choosing || !open) return undefined
    return open.kind === 'round' ? goalRoundPanel(loop, open.n) : signOff
  }, [loop, choosing, open, signOff])

  const gone = open !== undefined && loop !== undefined && panel === undefined
  useEffect(() => {
    if (gone) setOpen(undefined)
  }, [gone])

  const wanted =
    panel?.kind === 'sign-off'
      ? panel.diffs
      : panel?.kind === 'round' && panel.diff
        ? [panel.diff]
        : []
  const wantedKey = wanted.map(goalLoopDiffKey).join('\n')
  const wantedRef = useRef(wanted)
  wantedRef.current = wanted
  useEffect(() => {
    if (wantedKey) for (const ref of wantedRef.current) void store.readDiff(ref)
  }, [store, wantedKey])

  const goals = state.answer?.goals
  const startCard = useMemo(
    () => goalLoopStartView(goals ?? [], { chosen, busy: starting }),
    [goals, chosen, starting],
  )
  const goalId = startCard.goals.find((goal) => goal.chosen)?.id
  const spendCapUsd = goalBudgetOf(budget)

  const close = useCallback(() => setOpen(undefined), [])
  return {
    loaded: state.loaded,
    error: state.error,
    dismissError: store.dismissError,
    readAgain: () => void store.readAgain(),
    dashboard,
    start: {
      ...startCard,
      choose: setChosen,
      budget,
      setBudget: setBudgetText,
      modelChip: slot,
      canStart: !!goalId && spendCapUsd !== undefined && !starting,
      go: () =>
        goalId && spendCapUsd !== undefined
          ? store.start({ goalId, spendCapUsd, agent })
          : Promise.resolve(false),
      ...(loop && choosing ? { back: store.leaveNew } : {}),
    },
    chooseNew: store.chooseNew,
    rounds: { ...rows, only, setOnly, toggleAll: () => setAll((v) => !v) },
    panel,
    openRound: (n) => setOpen({ kind: 'round', n }),
    openSignOff: () => setOpen({ kind: 'sign-off' }),
    closePanel: close,
    diffOf: (ref) => state.diffs[goalLoopDiffKey(ref)] ?? READING,
    readDiff: (ref) => void store.readDiff(ref),
    canApprove: signOff !== undefined && goalSignOffReady(signOff, state.diffs),
    tooLarge: signOff && goalSignOffTooLarge(signOff, state.diffs),
    approve: () => {
      const sent = store.approve()
      if (store.shownLoop()?.waits?.kind !== 'sign-off') close()
      return sent
    },
    reject: (note) => {
      close()
      return store.reject(note)
    },
    requestStop: store.requestStop,
    cancelStop: store.cancelStop,
    confirmStop: store.confirmStop,
    startAgain: store.revive,
    goOn: store.goOn,
    raiseBudget: store.raiseBudget,
  }
}
