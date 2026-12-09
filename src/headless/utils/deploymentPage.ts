import type { DeploymentRecipe } from 'thefactory-tools/types'
import { isDeploymentRunActive } from 'thefactory-tools/utils'
import {
  deploymentGroupPastRows,
  deploymentPastRows,
  deploymentRecipeView,
  deploymentRestartView,
  deploymentRunView,
  deploymentSignInRegion,
  deploymentStartSignInView,
  isStartingDeploymentRun,
  sortDeploymentRuns,
} from './deployment'
import { deploymentStartFromVersion } from './deploymentNpm'
import {
  DEPLOYMENT_GROUP_START,
  DEPLOYMENT_ONE_AT_A_TIME,
  DEPLOYMENT_PROJECT_NO_RECIPE,
} from './deploymentConstants'
import type {
  DeploymentGroupPageView,
  DeploymentGroupPickView,
  DeploymentGroupStackView,
  DeploymentProjectPageView,
  DeploymentRestartPicks,
  DeploymentStartPicks,
} from './deploymentPageTypes'
import type {
  DeploymentGroupRunRecord,
  DeploymentNotStarted,
  DeploymentPackageVersion,
  DeploymentReleasePick,
  DeploymentRunRecord,
  DeploymentSignInAsk,
} from './deploymentTypes'

function releaseOf(
  pick: DeploymentReleasePick,
  runs: readonly DeploymentRunRecord[],
  pkg: DeploymentPackageVersion | null | undefined,
): { pick: DeploymentReleasePick; from?: string } {
  const from = deploymentStartFromVersion(pkg, runs)
  return from ? { pick, from } : { pick }
}

/** A project's page: its recipe and start form, the newest run as it is or ended, and the ones before. Pure. */
export function deploymentProjectPageView(input: {
  recipe: DeploymentRecipe | null | undefined
  runs: readonly DeploymentRunRecord[]
  skips: readonly string[]
  restartSkips?: readonly string[]
  signInAsk?: DeploymentSignInAsk
  titles?: Readonly<Record<string, string>>
  now: number
  /** The version and dry run picked, for a recipe that publishes. */
  release?: DeploymentReleasePick
  /** The package its publish puts out: null when it has none, absent until read. */
  package?: DeploymentPackageVersion | null
}): DeploymentProjectPageView {
  const current = sortDeploymentRuns(input.runs)[0]
  const active = input.runs.some((r) => isDeploymentRunActive(r.status))
  const restart = current
    ? deploymentRestartView(current, input.recipe, input.restartSkips, {
        busy: active,
        now: input.now,
      })
    : undefined
  const ask = input.signInAsk?.start.kind === 'project' ? input.signInAsk : undefined
  return {
    hasRecipe: (input.recipe?.steps.length ?? 0) > 0,
    recipe: deploymentRecipeView(input.recipe, input.skips, {
      active,
      now: input.now,
      ...(input.release ? { release: releaseOf(input.release, input.runs, input.package) } : {}),
    }),
    ...(current ? { current: deploymentRunView(current, input.now, input.titles) } : {}),
    ...(restart ? { restart } : {}),
    ...(ask
      ? { signInAsk: deploymentStartSignInView(ask.need, deploymentSignInRegion([input.recipe])) }
      : {}),
    recipeFolded: !!current && (isDeploymentRunActive(current.status) || !!restart),
    past: deploymentPastRows(
      input.runs.filter((r) => r.id !== current?.id),
      input.now,
    ),
  }
}

const NO_SKIPS: readonly string[] = []

function pickOf(
  project: { id: string; title: string },
  recipe: DeploymentRecipe | null | undefined,
  picks: DeploymentStartPicks,
  busy: boolean,
  now: number,
): DeploymentGroupPickView {
  const skips = picks.skips[project.id] ?? NO_SKIPS
  const view = deploymentRecipeView(recipe, skips, { active: busy, now })
  const blocked =
    !recipe || recipe.steps.length === 0
      ? DEPLOYMENT_PROJECT_NO_RECIPE
      : busy
        ? DEPLOYMENT_ONE_AT_A_TIME
        : undefined
  return {
    projectId: project.id,
    title: project.title,
    picked: blocked === undefined && !picks.unpicked.includes(project.id),
    ...(blocked ? { blocked } : {}),
    optionalSteps: view.steps.filter((s) => s.optional),
    runCount: view.runCount,
  }
}

/**
 * The group deployments a group page shows as going on: each with a member
 * still going, failed or seen going on here, or a start again on its way in
 * it — newest first. Pure.
 */
export function liveDeploymentGroupRuns(
  groupRuns: readonly DeploymentGroupRunRecord[],
  runs: readonly DeploymentRunRecord[],
  watched: readonly string[],
): DeploymentGroupRunRecord[] {
  const byId = new Map(runs.map((r) => [r.id, r]))
  return [...groupRuns]
    .sort((a, b) => b.createdAt - a.createdAt)
    .filter(
      (group) =>
        runs.some((r) => isStartingDeploymentRun(r) && r.groupRunId === group.id) ||
        group.runIds.some((id) => {
          const run = byId.get(id)
          return (
            !!run &&
            (isDeploymentRunActive(run.status) || run.status === 'failed' || watched.includes(id))
          )
        }),
    )
}

/**
 * A group's page: what waits on the person, every project of each group
 * deployment going on — each with its own steps and its real status, one
 * that stopped or failed offering Start again, the runs it took the place of
 * a press away — the projects it could not start and why, the start of the
 * projects outside them, and the group deployments before. Pure.
 */
export function deploymentGroupPageView(input: {
  projects: ReadonlyArray<{ id: string; title: string }>
  recipes: Readonly<Record<string, DeploymentRecipe | null>>
  runs: readonly DeploymentRunRecord[]
  groupRuns: readonly DeploymentGroupRunRecord[]
  notStarted: readonly DeploymentNotStarted[]
  watched: readonly string[]
  picks: DeploymentStartPicks
  restartPicks?: DeploymentRestartPicks
  signInAsk?: DeploymentSignInAsk
  now: number
}): DeploymentGroupPageView {
  const titles = Object.fromEntries(input.projects.map((p) => [p.id, p.title]))
  const byId = Object.fromEntries(input.runs.map((r) => [r.id, r]))
  const starting = input.runs.filter((r) => isStartingDeploymentRun(r))
  const busy = new Set(
    input.runs.filter((r) => isDeploymentRunActive(r.status)).map((r) => r.projectId),
  )
  const liveGroups = liveDeploymentGroupRuns(input.groupRuns, input.runs, input.watched)
  const stackOf = (
    run: DeploymentRunRecord,
    group: DeploymentGroupRunRecord | undefined,
  ): DeploymentGroupStackView => {
    const restart = deploymentRestartView(
      run,
      input.recipes[run.projectId],
      input.restartPicks?.[run.projectId],
      { busy: busy.has(run.projectId), now: input.now },
    )
    const earlier = (group?.earlierRunIds ?? [])
      .flatMap((id) => (byId[id]?.projectId === run.projectId ? [byId[id]] : []))
      .reverse()
    return {
      projectId: run.projectId,
      title: titles[run.projectId] ?? run.projectId,
      run: deploymentRunView(run, input.now, titles),
      ...(group ? { groupRunId: group.id } : {}),
      ...(restart ? { restart } : {}),
      earlier: earlier.map((r) => deploymentRunView(r, input.now, titles)),
    }
  }
  const stacks: DeploymentGroupStackView[] = [
    ...starting.filter((r) => !r.groupRunId).map((r) => stackOf(r, undefined)),
    ...liveGroups.flatMap((group) =>
      group.runIds.flatMap((id) => {
        const member = byId[id]
        if (!member) return []
        const again = starting.find(
          (r) => r.groupRunId === group.id && r.projectId === member.projectId,
        )
        return [stackOf(again ?? member, group)]
      }),
    ),
  ]
  const inLive = new Set(stacks.map((s) => s.projectId))
  const notStarted = (
    input.notStarted.length > 0 ? input.notStarted : liveGroups.flatMap((g) => g.notStarted ?? [])
  )
    .filter((n) => !inLive.has(n.projectId))
    .map((n) => ({ ...n, title: titles[n.projectId] ?? n.projectId }))
  const picks = input.projects
    .filter((p) => !inLive.has(p.id))
    .map((p) => pickOf(p, input.recipes[p.id], input.picks, busy.has(p.id), input.now))
  const pickedCount = picks.filter((p) => p.picked).length
  const shownIds = new Set(stacks.flatMap((s) => [s.run.id, ...s.earlier.map((r) => r.id)]))
  const liveIds = new Set(liveGroups.map((g) => g.id))
  const pastGroups = input.groupRuns.filter((g) => !liveIds.has(g.id))
  const ask = input.signInAsk
  return {
    needsYou: stacks
      .filter((s) => s.run.needsYou)
      .map((s) => ({ projectId: s.projectId, title: s.title, step: s.run.progress })),
    stacks,
    notStarted,
    picks,
    startLabel: DEPLOYMENT_GROUP_START(pickedCount),
    canStart: pickedCount > 0,
    showStart: picks.some((p) => p.blocked !== DEPLOYMENT_PROJECT_NO_RECIPE),
    ...(ask
      ? {
          signInAsk: deploymentStartSignInView(
            ask.need,
            deploymentSignInRegion(Object.values(input.recipes)),
          ),
        }
      : {}),
    past: deploymentGroupPastRows(
      pastGroups,
      Object.fromEntries(input.runs.filter((r) => !shownIds.has(r.id)).map((r) => [r.id, r])),
      titles,
      input.now,
    ),
  }
}

/** One group deployment opened from the past list: each project's run. Pure. */
export function deploymentGroupRunStacks(input: {
  groupRun: DeploymentGroupRunRecord
  runs: readonly DeploymentRunRecord[]
  projects: ReadonlyArray<{ id: string; title: string }>
  now: number
}): DeploymentGroupStackView[] {
  const titles = Object.fromEntries(input.projects.map((p) => [p.id, p.title]))
  return sortDeploymentRuns(input.runs.filter((r) => input.groupRun.runIds.includes(r.id))).map(
    (run) => ({
      projectId: run.projectId,
      title: titles[run.projectId] ?? run.projectId,
      run: deploymentRunView(run, input.now, titles),
      groupRunId: input.groupRun.id,
      earlier: [],
    }),
  )
}

/** A project ticked in or out of the group start. Pure. */
export function toggleDeploymentPick(
  picks: DeploymentStartPicks,
  projectId: string,
): DeploymentStartPicks {
  const unpicked = picks.unpicked.includes(projectId)
    ? picks.unpicked.filter((id) => id !== projectId)
    : [...picks.unpicked, projectId]
  return { ...picks, unpicked }
}

/** An optional step of one project turned off for the next start, or back on. Pure. */
export function toggleDeploymentPickSkip(
  picks: DeploymentStartPicks,
  projectId: string,
  stepId: string,
): DeploymentStartPicks {
  const skips = picks.skips[projectId] ?? []
  return {
    ...picks,
    skips: {
      ...picks.skips,
      [projectId]: skips.includes(stepId)
        ? skips.filter((id) => id !== stepId)
        : [...skips, stepId],
    },
  }
}
