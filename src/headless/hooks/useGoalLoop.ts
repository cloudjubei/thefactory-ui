import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { GoalLoopAnswer } from 'thefactory-tools/types'
import { goalAgentProblems } from 'thefactory-tools/utils'
import { useApi } from '../api/ApiContext'
import { useAuth } from '../api/AuthContext'
import { useCliConfigs } from '../contexts/CliConfigsContext'
import { useLLMConfigs } from '../contexts/LLMConfigsContext'
import { cliLoginOf } from '../utils/cliRunner'
import {
  goalAgentDraftsOf,
  goalAgentsCountFrom,
  goalAgentsFoot,
  goalAgentsLine,
  isSameGoalAgentList,
  ownGoalAgent,
} from '../utils/goalLoopAgents'
import { goalBudgetOf } from '../utils/goalLoopFormat'
import {
  goalLoopCanStop,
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
  GOAL_LOOP_COPY,
  GOAL_LOOP_LOOK_AFTER_MS,
  GOAL_LOOP_TICK_MS,
  GOAL_LOOP_UPDATE_EVENT,
} from '../utils/goalLoopViewConstants'
import type {
  GoalAgentsFoot,
  GoalAgentsLine,
  GoalLoopDashboard,
  GoalLoopDiffRef,
  GoalLoopDiffState,
  GoalLoopPanelRef,
  GoalLoopStartView,
  GoalRoundPanel,
  GoalRoundRows,
  GoalSignOffPanel,
} from '../utils/goalLoopViewTypes'
import { goalLoopStoreFor } from './goalLoopStore'
import { useGoalAgentList, type UseGoalAgentList } from './useGoalAgentList'
import { useGoalAgentModelName } from './useGoalAgentModelName'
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
  /** The start card: no loop yet, or a new one after one that is over. */
  start: GoalLoopStartView & {
    choose: (goalId: string) => void
    /** The budget as typed; Start is off for anything that is no amount of money. */
    budget: string
    setBudget: (text: string) => void
    /** What is wrong with it: it is no amount above nothing. */
    budgetHint?: string
    /** The agents the loop starts on: the person's own until they change that. */
    agents: UseGoalAgentList
    canStart: boolean
    go: () => Promise<boolean>
    /** Back to the loop that is over; absent when the start stands there for want of a loop. */
    back?: () => void
  }
  chooseNew: () => void

  rounds: GoalRoundRows & {
    only: 'all' | 'kept'
    setOnly: (only: 'all' | 'kept') => void
    toggleAll: () => void
  }

  /** The loop's agents; absent while the start card stands there, and once the target is reached. */
  agents:
    | {
        /** Their order in one line of the header; it opens the list. */
        line: GoalAgentsLine
        isOpen: boolean
        open: () => void
        /** Changes that are not saved are kept. */
        close: () => void
        /** The list with the person's changes. */
        list: UseGoalAgentList
        /** What stands under it; absent with nothing to say. */
        foot?: GoalAgentsFoot
        /** Why something asked of the agents was refused that is about none of them now. */
        notice?: string
        /** Shown at once, the changes back with why when refused. */
        save: () => Promise<boolean>
        /** Put the changes away. */
        undo: () => void
      }
    | undefined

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
      goalLoopStoreFor(
        ws,
        projectId,
        () => clientRef.current,
        () => clockRef.current(),
      ),
    [ws, projectId],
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
    void store.enter()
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
  const { chatAgent } = useWorkLaunchAgent()
  const { activeAgentRunConfig } = useLLMConfigs()
  const { activeCli, activeCliCredentialId, cachesByCli } = useCliConfigs()
  const { goalId: chosen, budget, agents: startAgents } = state.startForm
  const agentsAtStart = startAgents ?? [
    ownGoalAgent(chatAgent, activeAgentRunConfig ?? undefined, (cli) =>
      cliLoginOf(cli, { activeCli, activeCliCredentialId, cachesByCli }),
    ),
  ]

  useEffect(() => {
    setOpen(undefined)
    setAll(false)
    setOnly('all')
  }, [projectId])

  const { look, stopAsked, starting, choosing, agentsDraft, agentsRefusal, agentsSaved } = state
  const agents = useMemo(
    () => agentsDraft?.rows ?? goalAgentDraftsOf(loop?.agents ?? []),
    [agentsDraft, loop],
  )
  const everyAgent = useMemo(
    () => [
      ...agents,
      ...(loop?.rounds ?? []).flatMap(({ agent, earlier = [] }) =>
        earlier.length > 0 ? [agent, ...earlier.map((share) => share.agent)] : [],
      ),
    ],
    [agents, loop],
  )
  const modelName = useGoalAgentModelName(loop && !choosing ? everyAgent : agentsAtStart)
  const dashboard = useMemo(
    () =>
      loop && !choosing ? goalLoopDashboard(loop, { now, look, stopAsked, modelName }) : undefined,
    [loop, choosing, now, look, stopAsked, modelName],
  )
  const rows = useMemo(
    () => (loop ? goalRoundRows(loop, { now, look, only, all }) : NO_ROUNDS),
    [loop, now, look, only, all],
  )
  const signOff = useMemo(
    () => (loop ? goalSignOffPanel(loop, modelName) : undefined),
    [loop, modelName],
  )
  const panel = useMemo(() => {
    if (!loop || choosing || !open || open.kind === 'agents') return undefined
    return open.kind === 'round' ? goalRoundPanel(loop, open.n, modelName) : signOff
  }, [loop, choosing, open, signOff, modelName])

  const line = useMemo(
    () =>
      loop &&
      !choosing &&
      goalAgentsLine(loop, { now, isUnsaved: agentsDraft !== undefined, modelName }),
    [loop, choosing, now, agentsDraft, modelName],
  )
  const isShown = open?.kind === 'agents' ? !!line : panel !== undefined
  const gone = open !== undefined && loop !== undefined && !isShown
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
  const goal = startCard.goals.find(({ chosen }) => chosen)
  const spendCapUsd = goalBudgetOf(budget)
  const isNoAmount = budget.trim() !== '' && spendCapUsd === undefined
  const startList = useGoalAgentList({
    agents: agentsAtStart,
    change: (make) =>
      store.fillStart({ agents: make(store.getState().startForm.agents ?? agentsAtStart) }),
    now,
    modelName,
    refusal: agentsRefusal?.of === 'start' ? agentsRefusal : undefined,
  })
  const canStart =
    !!goal &&
    spendCapUsd !== undefined &&
    !starting &&
    !startList.number?.isBad &&
    !startList.rows.some(({ trouble }) => trouble)

  const ownRefusal = agentsRefusal?.of === 'start' ? undefined : agentsRefusal
  const isOver = !!loop && !goalLoopCanStop(loop)
  const { foot: footCopy } = GOAL_LOOP_COPY.agents
  const list = useGoalAgentList({
    agents,
    change: store.editAgents,
    tryAgain: (id) => void store.tryAgentAgain(id),
    loop,
    now,
    modelName,
    refusal: ownRefusal,
    note: loop && !isOver ? footCopy.counts(goalAgentsCountFrom(loop)) : footCopy.onceStarted,
  })
  const foot =
    loop &&
    goalAgentsFoot(loop, {
      rows: agents,
      now,
      isChanged: agentsDraft !== undefined,
      isMoved:
        !!agentsDraft && !isSameGoalAgentList(agentsDraft.from, goalAgentDraftsOf(loop.agents)),
      isBadNumber: list.number?.isBad === true,
      savedFrom: agentsSaved,
      refusal: ownRefusal,
      modelName,
    })
  const notice =
    ownRefusal?.of === 'try-again' && ownRefusal.id === undefined ? ownRefusal.text : undefined

  const go = (): Promise<boolean> => {
    const settled = canStart && startList.settle()
    if (!settled || goalAgentProblems(settled).length > 0) return Promise.resolve(false)
    return store.start({ goalId: goal.id, spendCapUsd, agents: settled })
  }

  const close = useCallback(() => setOpen(undefined), [])
  return {
    loaded: state.loaded,
    error: state.error,
    dismissError: store.dismissError,
    readAgain: () => void store.readAgain(),
    dashboard,
    start: {
      ...startCard,
      choose: (goalId) => store.fillStart({ goalId }),
      budget,
      setBudget: (text) => store.fillStart({ budget: text }),
      ...(isNoAmount ? { budgetHint: GOAL_LOOP_COPY.start.budgetTooLow } : {}),
      agents: startList,
      canStart,
      go,
      ...(loop && choosing ? { back: store.leaveNew } : {}),
    },
    chooseNew: store.chooseNew,
    rounds: { ...rows, only, setOnly, toggleAll: () => setAll((v) => !v) },
    agents: line
      ? {
          line,
          isOpen: open?.kind === 'agents',
          open: () => setOpen({ kind: 'agents' }),
          close: () => {
            close()
            store.leaveAgents()
          },
          list,
          ...(foot ? { foot } : {}),
          ...(notice ? { notice } : {}),
          save: () => (list.settle() ? store.saveAgents() : Promise.resolve(false)),
          undo: store.undoAgents,
        }
      : undefined,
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
