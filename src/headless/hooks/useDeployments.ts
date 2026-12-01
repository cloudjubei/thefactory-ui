import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { DeploymentOutputEvent, DeploymentStep } from 'thefactory-tools/types'
import { isDeploymentRunActive } from 'thefactory-tools/utils'
import { useApi } from '../api/ApiContext'
import { useAuth } from '../api/AuthContext'
import { useProjects } from '../contexts/ProjectsContext'
import { useProjectsGroups } from '../contexts/ProjectsGroupsContext'
import {
  deploymentAgentFields,
  deploymentLogKey,
  deploymentRunView,
  deploymentValidSkips,
  toggleDeploymentSkip,
} from '../utils/deployment'
import {
  DEPLOYMENT_GROUP_RUN_UPDATE_EVENT,
  DEPLOYMENT_OUTPUT_EVENT,
  DEPLOYMENT_RUN_UPDATE_EVENT,
} from '../utils/deploymentConstants'
import {
  deploymentGroupPageView,
  deploymentGroupRunStacks,
  deploymentProjectPageView,
  toggleDeploymentPick,
  toggleDeploymentPickSkip,
} from '../utils/deploymentPage'
import type {
  DeploymentGroupPageView,
  DeploymentGroupStackView,
  DeploymentProjectPageView,
  DeploymentStartPicks,
} from '../utils/deploymentPageTypes'
import type {
  DeploymentGroupRunUpdate,
  DeploymentOwner,
  DeploymentRunRecord,
  DeploymentRunView,
  DeploymentState,
} from '../utils/deploymentTypes'
import type { LaunchModelChipSlot } from '../utils/launchAgentPickTypes'
import { DeploymentStore } from './deploymentStore'
import { useLaunchAgentPick } from './useLaunchAgentPick'

const TICK_MS = 1000

const ownerKey = (owner: DeploymentOwner): string =>
  owner.kind === 'project'
    ? `project:${owner.projectId}`
    : `group:${owner.groupId}:${owner.projectIds.join(',')}`

/** The decisions every deployment page offers on a run, the same on every client. */
export type DeploymentRunActions = {
  confirm: (runId: string, stepId: string) => Promise<boolean>
  retry: (runId: string, stepId: string) => Promise<boolean>
  askCarryOn: (runId: string, stepId: string) => Promise<boolean>
  carryOn: (runId: string, stepId: string) => Promise<boolean>
  requestStop: (runId: string) => void
  cancelStop: () => void
  confirmStop: (runId: string) => Promise<boolean>
  /** A step opened: its output is read, then streamed. */
  openStep: (runId: string, stepId: string, attempt: number) => void
  logOf: (runId: string, stepId: string, attempt: number) => string | undefined
  /** A decision on its way on this run. */
  acting: (runId: string) => boolean
  dismissError: () => void
}

type Shared = {
  store: DeploymentStore
  state: DeploymentState
  runs: DeploymentRunRecord[]
  now: number
  actions: DeploymentRunActions
}

/** The store of one owner's deployments, kept live from the socket, and a clock while one runs. */
function useDeploymentStore(owner: DeploymentOwner): Shared {
  const { token } = useAuth()
  const { ws, client } = useApi()
  const decidedVia = useRef(client)
  decidedVia.current = client
  const key = ownerKey(owner)
  const store = useMemo(
    () => new DeploymentStore(owner, () => decidedVia.current),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  )
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)
  const runs = useMemo(() => store.shownRuns(), [store, state])
  const anyActive = runs.some((r) => isDeploymentRunActive(r.status))
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    setNow(Date.now())
    if (!anyActive) return
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [anyActive, state])

  useEffect(() => {
    if (token) void store.refresh()
  }, [token, store])

  useEffect(() => {
    if (!token) return
    const offRun = ws.on<{ run: DeploymentRunRecord }>(DEPLOYMENT_RUN_UPDATE_EVENT, (data) => {
      if (data?.run) store.onRun(data.run)
    })
    const offOutput = ws.on<DeploymentOutputEvent>(DEPLOYMENT_OUTPUT_EVENT, (data) => {
      if (data) store.onOutput(data)
    })
    const offGroup = ws.on<DeploymentGroupRunUpdate>(DEPLOYMENT_GROUP_RUN_UPDATE_EVENT, (data) => {
      if (data?.groupRun) store.onGroupRun(data.groupRun)
    })
    const offReconnect = ws.onReconnect(() => void store.refresh())
    return () => {
      offRun()
      offOutput()
      offGroup()
      offReconnect()
    }
  }, [ws, token, store])

  const actions = useMemo<DeploymentRunActions>(
    () => ({
      confirm: store.confirm,
      retry: store.retry,
      askCarryOn: store.askCarryOn,
      carryOn: store.carryOn,
      requestStop: store.requestStop,
      cancelStop: store.cancelStop,
      confirmStop: store.confirmStop,
      openStep: (runId, stepId, attempt) => {
        if (store.getState().logs[deploymentLogKey(runId, stepId, attempt)] === undefined) {
          void store.readLog(runId, stepId, attempt)
        }
      },
      logOf: (runId, stepId, attempt) =>
        store.getState().logs[deploymentLogKey(runId, stepId, attempt)]?.text,
      acting: (runId) => store.getState().pending.some((a) => a.runId === runId),
      dismissError: store.dismissError,
    }),
    [store],
  )

  return { store, state, runs, now, actions }
}

export type UseProjectDeployment = DeploymentRunActions & {
  loaded: boolean
  error: string | null
  page: DeploymentProjectPageView
  /** The recipe's steps as saved, for the editor. */
  steps: DeploymentStep[]
  recipeProblems: readonly string[]
  savingRecipe: boolean
  saveRecipe: (steps: DeploymentStep[]) => Promise<boolean>
  clearRecipeProblems: () => void
  toggleSkip: (stepId: string) => void
  /** The shared launch chip's slot: the agent that fixes failures. */
  modelChip: LaunchModelChipSlot
  start: () => Promise<boolean>
  /** The run whose Stop asks to be confirmed. */
  stopAsked: DeploymentRunView | undefined
  /** One run, as its own page shows it. */
  runView: (runId: string) => DeploymentRunView | undefined
}

/** A project's Deployment page: recipe, start form, the run going on and the ones before. */
export function useProjectDeployment(projectId: string): UseProjectDeployment {
  const { projects } = useProjects()
  const owner = useMemo<DeploymentOwner>(() => ({ kind: 'project', projectId }), [projectId])
  const { store, state, runs, now, actions } = useDeploymentStore(owner)
  const { pick, slot } = useLaunchAgentPick()
  const [skipsPicked, setSkips] = useState<string[]>([])
  const recipe = state.recipes[projectId]
  const skips = useMemo(() => deploymentValidSkips(recipe, skipsPicked), [recipe, skipsPicked])
  const project = projects.find((p) => p.id === projectId)
  const title = project?.overrides?.title ?? project?.title ?? projectId
  const page = useMemo(
    () => deploymentProjectPageView({ recipe, runs, watched: state.watched, skips, now }),
    [recipe, runs, state.watched, skips, now],
  )
  const runView = useCallback(
    (runId: string) => {
      const run = runs.find((r) => r.id === runId)
      return run ? deploymentRunView(run, now) : undefined
    },
    [runs, now],
  )
  const stopRun = state.stopAsked ? runs.find((r) => r.id === state.stopAsked) : undefined
  return {
    ...actions,
    loaded: state.loaded,
    error: state.error,
    page,
    steps: recipe?.steps ?? [],
    recipeProblems: state.recipeProblems,
    savingRecipe: state.savingRecipe,
    saveRecipe: (steps) => store.saveRecipe(projectId, steps),
    clearRecipeProblems: store.clearRecipeProblems,
    toggleSkip: (stepId) => setSkips((s) => toggleDeploymentSkip(s, stepId)),
    modelChip: slot,
    start: async () =>
      (await store.start(projectId, {
        title,
        skipStepIds: skips,
        agent: deploymentAgentFields(pick),
      })) !== undefined,
    stopAsked: stopRun ? deploymentRunView(stopRun, now) : undefined,
    runView,
  }
}

export type UseGroupDeployment = DeploymentRunActions & {
  loaded: boolean
  error: string | null
  page: DeploymentGroupPageView
  togglePick: (projectId: string) => void
  togglePickSkip: (projectId: string, stepId: string) => void
  modelChip: LaunchModelChipSlot
  start: () => Promise<boolean>
  stopAsked: { title: string; run: DeploymentRunView } | undefined
  /** One group deployment opened from the past list. */
  groupRunStacks: (groupRunId: string) => DeploymentGroupStackView[]
}

const NO_PICKS: DeploymentStartPicks = { unpicked: [], skips: {} }

/** A group's Deployment page: each project's steps with its own confirmations, and the start. */
export function useGroupDeployment(groupId: string): UseGroupDeployment {
  const { groups } = useProjectsGroups()
  const { projects } = useProjects()
  const group = groups.find((g) => g.id === groupId)
  const memberIds = group?.projects ?? []
  const memberKey = memberIds.join(',')
  const owner = useMemo<DeploymentOwner>(
    () => ({ kind: 'group', groupId, projectIds: memberKey ? memberKey.split(',') : [] }),
    [groupId, memberKey],
  )
  const members = useMemo(
    () =>
      (memberKey ? memberKey.split(',') : []).map((id) => {
        const project = projects.find((p) => p.id === id)
        return { id, title: project?.overrides?.title ?? project?.title ?? id }
      }),
    [memberKey, projects],
  )
  const { store, state, runs, now, actions } = useDeploymentStore(owner)
  const { pick, slot } = useLaunchAgentPick()
  const [picks, setPicks] = useState<DeploymentStartPicks>(NO_PICKS)
  const page = useMemo(
    () =>
      deploymentGroupPageView({
        projects: members,
        recipes: state.recipes,
        runs,
        groupRuns: state.groupRuns,
        notStarted: state.notStarted,
        watched: state.watched,
        picks,
        now,
      }),
    [members, state.recipes, runs, state.groupRuns, state.notStarted, state.watched, picks, now],
  )
  const stopRun = state.stopAsked ? runs.find((r) => r.id === state.stopAsked) : undefined
  return {
    ...actions,
    loaded: state.loaded,
    error: state.error,
    page,
    togglePick: (projectId) => setPicks((p) => toggleDeploymentPick(p, projectId)),
    togglePickSkip: (projectId, stepId) =>
      setPicks((p) => toggleDeploymentPickSkip(p, projectId, stepId)),
    modelChip: slot,
    start: () =>
      store.startGroup({
        projects: page.picks
          .filter((p) => p.picked)
          .map((p) => ({
            projectId: p.projectId,
            title: p.title,
            skipStepIds: deploymentValidSkips(
              state.recipes[p.projectId],
              picks.skips[p.projectId] ?? [],
            ),
          })),
        agent: deploymentAgentFields(pick),
      }),
    stopAsked: stopRun
      ? {
          title: members.find((m) => m.id === stopRun.projectId)?.title ?? stopRun.projectId,
          run: deploymentRunView(stopRun, now),
        }
      : undefined,
    groupRunStacks: (groupRunId) => {
      const groupRun = state.groupRuns.find((g) => g.id === groupRunId)
      return groupRun ? deploymentGroupRunStacks({ groupRun, runs, projects: members, now }) : []
    },
  }
}
