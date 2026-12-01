import type { DeploymentRecipe } from 'thefactory-tools/types'
import { isDeploymentRunActive } from 'thefactory-tools/utils'
import {
  currentDeploymentRun,
  deploymentGroupPastRows,
  deploymentPastRows,
  deploymentRecipeView,
  deploymentRunView,
  isStartingDeploymentRun,
  sortDeploymentRuns,
} from './deployment'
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
  DeploymentStartPicks,
} from './deploymentPageTypes'
import type {
  DeploymentGroupRunRecord,
  DeploymentNotStarted,
  DeploymentRunRecord,
} from './deploymentTypes'

/** A project's page: its recipe and start form, the run going on, and the ones before. Pure. */
export function deploymentProjectPageView(input: {
  recipe: DeploymentRecipe | null | undefined
  runs: readonly DeploymentRunRecord[]
  watched: readonly string[]
  skips: readonly string[]
  now: number
}): DeploymentProjectPageView {
  const current = currentDeploymentRun(input.runs, input.watched)
  const active = input.runs.some((r) => isDeploymentRunActive(r.status))
  return {
    hasRecipe: (input.recipe?.steps.length ?? 0) > 0,
    recipe: deploymentRecipeView(input.recipe, input.skips, { active, now: input.now }),
    ...(current ? { current: deploymentRunView(current, input.now) } : {}),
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
 * A group's page: what waits on the person, each project of the group
 * deployment going on with its own steps, the projects it could not start and
 * why, the start form, and the group deployments before. Pure.
 */
export function deploymentGroupPageView(input: {
  projects: ReadonlyArray<{ id: string; title: string }>
  recipes: Readonly<Record<string, DeploymentRecipe | null>>
  runs: readonly DeploymentRunRecord[]
  groupRuns: readonly DeploymentGroupRunRecord[]
  notStarted: readonly DeploymentNotStarted[]
  watched: readonly string[]
  picks: DeploymentStartPicks
  now: number
}): DeploymentGroupPageView {
  const titles = Object.fromEntries(input.projects.map((p) => [p.id, p.title]))
  const byId = Object.fromEntries(input.runs.map((r) => [r.id, r]))
  const newestGroup = [...input.groupRuns].sort((a, b) => b.createdAt - a.createdAt)[0]
  const groupMembers = newestGroup
    ? newestGroup.runIds.flatMap((id) => (byId[id] ? [byId[id]] : []))
    : []
  const starting = input.runs.filter((r) => isStartingDeploymentRun(r))
  const live = [
    ...starting,
    ...groupMembers.filter(
      (r) =>
        isDeploymentRunActive(r.status) || r.status === 'failed' || input.watched.includes(r.id),
    ),
  ]
  const liveGroup = live.length > 0 ? newestGroup : undefined
  const stacks: DeploymentGroupStackView[] = live.map((run) => ({
    projectId: run.projectId,
    title: titles[run.projectId] ?? run.projectId,
    run: deploymentRunView(run, input.now),
  }))
  const notStarted = (
    input.notStarted.length > 0 ? input.notStarted : (liveGroup?.notStarted ?? [])
  ).map((n) => ({ ...n, title: titles[n.projectId] ?? n.projectId }))
  const busy = new Set(
    input.runs.filter((r) => isDeploymentRunActive(r.status)).map((r) => r.projectId),
  )
  const picks = input.projects.map((p) =>
    pickOf(p, input.recipes[p.id], input.picks, busy.has(p.id), input.now),
  )
  const pickedCount = picks.filter((p) => p.picked).length
  const liveIds = new Set(live.map((r) => r.id))
  const pastGroups = input.groupRuns.filter((g) => g.id !== liveGroup?.id)
  return {
    needsYou: stacks
      .filter((s) => s.run.needsYou)
      .map((s) => ({ projectId: s.projectId, title: s.title, step: s.run.progress })),
    stacks,
    notStarted,
    picks,
    startLabel: DEPLOYMENT_GROUP_START(pickedCount),
    canStart: pickedCount > 0,
    showStart: busy.size === 0,
    past: deploymentGroupPastRows(
      pastGroups,
      Object.fromEntries(input.runs.filter((r) => !liveIds.has(r.id)).map((r) => [r.id, r])),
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
      run: deploymentRunView(run, input.now),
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
