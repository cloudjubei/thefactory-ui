import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type {
  DeploymentOutputEvent,
  DeploymentStep,
  DeploymentVersionPick,
} from 'thefactory-tools/types'
import { isDeploymentRunActive } from 'thefactory-tools/utils'
import { useApi } from '../api/ApiContext'
import { useAuth } from '../api/AuthContext'
import { useProjects } from '../contexts/ProjectsContext'
import { useProjectsGroups } from '../contexts/ProjectsGroupsContext'
import { useOptionalProviderConnections } from '../contexts/ProviderConnectionsContext'
import {
  deploymentAgentFields,
  deploymentLogKey,
  deploymentRestartSkips,
  deploymentRevealKey,
  deploymentRunView,
  deploymentSignInMet,
  deploymentValidSkips,
  toggleDeploymentSkip,
} from '../utils/deployment'
import {
  DEPLOYMENT_GROUP_RUN_UPDATE_EVENT,
  DEPLOYMENT_OUTPUT_EVENT,
  DEPLOYMENT_RELEASE_DEFAULT_PICK,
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
  DeploymentRestartPicks,
  DeploymentStartPicks,
} from '../utils/deploymentPageTypes'
import type {
  DeploymentGroupRunUpdate,
  DeploymentOwner,
  DeploymentReleaseInput,
  DeploymentReleasePick,
  DeploymentRevealState,
  DeploymentRunRecord,
  DeploymentRunView,
  DeploymentState,
} from '../utils/deploymentTypes'
import type { LaunchModelChipSlot } from '../utils/launchAgentPickTypes'
import { deploymentReleaseInput, deploymentRestartRelease } from '../utils/deploymentNpm'
import { DeploymentStore } from './deploymentStore'
import { useLaunchAgentPick } from './useLaunchAgentPick'

const TICK_MS = 1000

const releaseOf = (
  recipe: Parameters<typeof deploymentReleaseInput>[0],
  pick: DeploymentReleasePick,
): { release?: DeploymentReleaseInput } => {
  const release = deploymentReleaseInput(recipe, pick)
  return release ? { release } : {}
}

const restartReleaseOf = (
  run: DeploymentRunRecord,
  recipe: Parameters<typeof deploymentRestartRelease>[1],
): { release?: DeploymentReleaseInput } => {
  const release = deploymentRestartRelease(run, recipe)
  return release ? { release } : {}
}

const ownerKey = (owner: DeploymentOwner): string =>
  owner.kind === 'project'
    ? `project:${owner.projectId}`
    : `group:${owner.groupId}:${owner.projectIds.join(',')}`

/** The decisions every deployment page offers on a run, the same on every client. */
export type DeploymentRunActions = {
  confirm: (runId: string, stepId: string) => Promise<boolean>
  retry: (runId: string, stepId: string) => Promise<boolean>
  /** Answer a version ask: bump to `versions`, or with none build the current ones again. */
  answerVersion: (
    runId: string,
    stepId: string,
    versions?: DeploymentVersionPick[],
  ) => Promise<boolean>
  askCarryOn: (runId: string, stepId: string) => Promise<boolean>
  carryOn: (runId: string, stepId: string) => Promise<boolean>
  requestStop: (runId: string) => void
  cancelStop: () => void
  confirmStop: (runId: string) => Promise<boolean>
  /** A step opened: its output is read, then streamed. */
  openStep: (runId: string, stepId: string, attempt: number) => void
  logOf: (runId: string, stepId: string, attempt: number) => string | undefined
  /** Show a file a step built in Finder on the host Mac. */
  revealOutput: (runId: string, stepId: string, path: string) => Promise<boolean>
  /** Whether a built file was shown in Finder, or why it could not be. */
  revealOf: (runId: string, stepId: string, path: string) => DeploymentRevealState | undefined
  /** A decision on its way on this run. */
  acting: (runId: string) => boolean
  dismissError: () => void
  /** An optional step turned off for a project's start again, or back on. */
  toggleRestartSkip: (projectId: string, stepId: string) => void
  /** Start a stopped or failed run's project again, in its group deployment when it was in one. */
  restart: (runId: string) => Promise<boolean>
  /** Leave the start waiting for a sign-in. */
  dismissSignInAsk: () => void
}

type Shared = {
  store: DeploymentStore
  state: DeploymentState
  runs: DeploymentRunRecord[]
  now: number
  actions: DeploymentRunActions
  restartPicks: DeploymentRestartPicks
  titles: Readonly<Record<string, string>>
}

const NO_CONNECTIONS: readonly never[] = []

/**
 * The store of one owner's deployments, kept live from the socket, and a
 * clock while one runs; a start that waits for a sign-in goes by itself once
 * the person's sign-in lasts as long as it needs.
 */
function useDeploymentStore(
  owner: DeploymentOwner,
  agent: () => ReturnType<typeof deploymentAgentFields>,
): Shared {
  const { projects } = useProjects()
  const titles = useMemo(
    () => Object.fromEntries(projects.map((p) => [p.id, p.overrides?.title ?? p.title ?? p.id])),
    [projects],
  )
  const connections = useOptionalProviderConnections()?.connections ?? NO_CONNECTIONS
  const [restartPicks, setRestartPicks] = useState<DeploymentRestartPicks>({})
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
  const titlesRef = useRef(titles)
  titlesRef.current = titles
  const restartPicksRef = useRef(restartPicks)
  restartPicksRef.current = restartPicks
  const agentRef = useRef(agent)
  agentRef.current = agent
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

  const ask = state.signInAsk
  useEffect(() => {
    if (ask && deploymentSignInMet(connections, ask.need)) void store.resumeStart()
  }, [ask, connections, store])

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
      answerVersion: store.answerVersion,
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
      revealOutput: store.revealOutput,
      revealOf: (runId, stepId, path) =>
        store.getState().reveals[deploymentRevealKey(runId, stepId, path)],
      acting: (runId) => store.getState().pending.some((a) => a.runId === runId),
      dismissError: store.dismissError,
      dismissSignInAsk: store.dismissSignInAsk,
      toggleRestartSkip: (projectId, stepId) =>
        setRestartPicks((picks) => {
          const run = store.shownRuns().find((r) => r.projectId === projectId)
          const recipe = store.getState().recipes[projectId]
          const current = run
            ? deploymentRestartSkips(run, recipe, picks[projectId])
            : [...(picks[projectId] ?? [])]
          return { ...picks, [projectId]: toggleDeploymentSkip(current, stepId) }
        }),
      restart: async (runId) => {
        const run = store.getState().runs[runId]
        if (!run) return false
        const recipe = store.getState().recipes[run.projectId]
        const started = await store.start(run.projectId, {
          title: titlesRef.current[run.projectId] ?? run.projectId,
          skipStepIds: deploymentRestartSkips(run, recipe, restartPicksRef.current[run.projectId]),
          agent: agentRef.current(),
          ...(run.groupRunId ? { groupRunId: run.groupRunId } : {}),
          ...restartReleaseOf(run, recipe),
        })
        if (started) setRestartPicks(({ [run.projectId]: _gone, ...rest }) => rest)
        return started !== undefined
      },
    }),
    [store],
  )

  return { store, state, runs, now, actions, restartPicks, titles }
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
  /** Pick the version a publish moves to, or the dry run, for the next start. */
  setRelease: (patch: Partial<DeploymentReleasePick>) => void
  /** The shared launch chip's slot: the agent that fixes failures. */
  modelChip: LaunchModelChipSlot
  start: () => Promise<boolean>
  /** The run whose Stop asks to be confirmed. */
  stopAsked: DeploymentRunView | undefined
  /** One run, as its own page shows it. */
  runView: (runId: string) => DeploymentRunView | undefined
  /** The other projects of the project's groups, which a command step can need running. */
  neededProjects: Array<{ id: string; title: string }>
}

/** A project's Deployment page: recipe, start form, the run going on and the ones before. */
export function useProjectDeployment(projectId: string): UseProjectDeployment {
  const { projects } = useProjects()
  const { groups } = useProjectsGroups()
  const owner = useMemo<DeploymentOwner>(() => ({ kind: 'project', projectId }), [projectId])
  const { pick, slot } = useLaunchAgentPick()
  const pickRef = useRef(pick)
  pickRef.current = pick
  const { store, state, runs, now, actions, restartPicks, titles } = useDeploymentStore(owner, () =>
    deploymentAgentFields(pickRef.current),
  )
  const [skipsPicked, setSkips] = useState<string[]>([])
  const [releasePick, setReleasePick] = useState<DeploymentReleasePick>(
    DEPLOYMENT_RELEASE_DEFAULT_PICK,
  )
  const recipe = state.recipes[projectId]
  const skips = useMemo(() => deploymentValidSkips(recipe, skipsPicked), [recipe, skipsPicked])
  const project = projects.find((p) => p.id === projectId)
  const title = project?.overrides?.title ?? project?.title ?? projectId
  const connections = useOptionalProviderConnections()?.connections
  const skipsKey = skips.join(',')
  useEffect(() => {
    if (recipe)
      void store.checkSignIn([{ projectId, skipStepIds: skipsKey ? skipsKey.split(',') : [] }])
  }, [store, projectId, recipe, skipsKey, connections])
  const activeRun = runs.some((r) => isDeploymentRunActive(r.status))
  const publishes = !!recipe?.steps.some((s) => s.kind === 'publish-npm')
  useEffect(() => {
    if (publishes && !activeRun) void store.readPackage(projectId)
  }, [store, projectId, publishes, activeRun])
  const pkg = state.packages[projectId]
  const page = useMemo(
    () =>
      deploymentProjectPageView({
        recipe,
        runs,
        skips,
        restartSkips: restartPicks[projectId],
        ...(state.signInAsk ? { signInAsk: state.signInAsk } : {}),
        titles,
        now,
        release: releasePick,
        ...(pkg !== undefined ? { package: pkg } : {}),
      }),
    [recipe, runs, skips, restartPicks, projectId, state.signInAsk, titles, now, releasePick, pkg],
  )
  const neededProjects = useMemo(() => {
    const ids = new Set(
      groups.filter((g) => g.projects.includes(projectId)).flatMap((g) => g.projects),
    )
    ids.delete(projectId)
    return [...ids].map((id) => ({ id, title: titles[id] ?? id }))
  }, [groups, projectId, titles])
  const runView = useCallback(
    (runId: string) => {
      const run = runs.find((r) => r.id === runId)
      return run ? deploymentRunView(run, now, titles) : undefined
    },
    [runs, now, titles],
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
    setRelease: (patch) => setReleasePick((current) => ({ ...current, ...patch })),
    modelChip: slot,
    start: async () =>
      (await store.start(projectId, {
        title,
        skipStepIds: skips,
        agent: deploymentAgentFields(pick),
        ...releaseOf(recipe, releasePick),
      })) !== undefined,
    stopAsked: stopRun ? deploymentRunView(stopRun, now, titles) : undefined,
    runView,
    neededProjects,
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
  const { pick, slot } = useLaunchAgentPick()
  const pickRef = useRef(pick)
  pickRef.current = pick
  const { store, state, runs, now, actions, restartPicks } = useDeploymentStore(owner, () =>
    deploymentAgentFields(pickRef.current),
  )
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
        restartPicks,
        ...(state.signInAsk ? { signInAsk: state.signInAsk } : {}),
        now,
      }),
    [
      members,
      state.recipes,
      runs,
      state.groupRuns,
      state.notStarted,
      state.watched,
      picks,
      restartPicks,
      state.signInAsk,
      now,
    ],
  )
  const connections = useOptionalProviderConnections()?.connections
  const startKey = JSON.stringify(
    page.picks
      .filter((p) => p.picked)
      .map((p) => [
        p.projectId,
        deploymentValidSkips(state.recipes[p.projectId], picks.skips[p.projectId] ?? []),
      ]),
  )
  useEffect(() => {
    const chosen = JSON.parse(startKey) as Array<[string, string[]]>
    void store.checkSignIn(chosen.map(([projectId, skipStepIds]) => ({ projectId, skipStepIds })))
  }, [store, startKey, connections])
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
