import type {
  ProcessGroupLeg,
  ProcessGroupNewProject,
  ProcessGroupRun,
} from 'thefactory-tools/types'

import { GROUP_PLAN_NEW_PROJECT_COPY as COPY } from './groupPlanOrderConstants'
import type {
  GroupPlanNewProjectView,
  GroupPlanOrderChip,
  GroupPlanOrderView,
} from './groupPlanOrderTypes'

type OrderLeg = Pick<ProcessGroupLeg, 'id' | 'projectId' | 'dependsOn'>

function andList(names: readonly string[]): string {
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

function legSteps(legs: readonly OrderLeg[]): Map<string, number> {
  const byId = new Map(legs.map((l) => [l.id, l]))
  const steps = new Map<string, number>()
  const visiting = new Set<string>()
  const stepOf = (leg: OrderLeg): number => {
    const known = steps.get(leg.id)
    if (known !== undefined) return known
    if (visiting.has(leg.id)) return 0
    visiting.add(leg.id)
    const waits = leg.dependsOn.flatMap((id) => {
      const dep = byId.get(id)
      return dep ? [stepOf(dep) + 1] : []
    })
    visiting.delete(leg.id)
    const step = Math.max(0, ...waits)
    steps.set(leg.id, step)
    return step
  }
  for (const leg of legs) stepOf(leg)
  return steps
}

function newProjectView(
  project: ProcessGroupNewProject,
  legs: readonly OrderLeg[],
  steps: ReadonlyMap<string, number>,
  nameOf: (projectId: string) => string,
): GroupPlanNewProjectView {
  const own = legs.filter((l) => l.projectId === project.projectId)
  const ownIds = new Set(own.map((l) => l.id))
  const projectsOf = (picked: readonly OrderLeg[]) => [
    ...new Set(
      picked.filter((l) => l.projectId !== project.projectId).map((l) => nameOf(l.projectId)),
    ),
  ]
  const after = projectsOf(legs.filter((l) => own.some((o) => o.dependsOn.includes(l.id))))
  const waiting = projectsOf(legs.filter((l) => l.dependsOn.some((id) => ownIds.has(id))))
  const step = Math.min(...own.map((l) => steps.get(l.id) ?? 0))
  const order =
    own.length === 0
      ? COPY.noLeg
      : [
          step === 0 ? COPY.first : COPY.step(step + 1),
          ...(after.length > 0 ? [COPY.after(andList(after))] : []),
          ...(waiting.length > 0 ? [COPY.waitsFor(andList(waiting), waiting.length > 1)] : []),
        ].join(' · ')
  const scaffold = nameOf(project.scaffoldFrom)
  return {
    projectId: project.projectId,
    title: project.title,
    line: [project.path, COPY.from(scaffold), COPY.remoteShort[project.remote]].join(' · '),
    lines: [
      { label: COPY.labels.project, value: project.projectId, mono: true },
      { label: COPY.labels.title, value: project.title },
      { label: COPY.labels.folder, value: project.path, mono: true },
      { label: COPY.labels.setupFrom, value: scaffold },
      { label: COPY.labels.remote, value: COPY.remote[project.remote] },
      { label: COPY.labels.order, value: order },
    ],
    ...(project.error && project.createdAt === undefined ? { error: project.error } : {}),
  }
}

/**
 * The order a group plan's legs run in, as a strip of steps — each leg after
 * the latest leg it waits for, one chip per project in a step, a project the
 * plan creates marked new — and each new project folded to one line (folder,
 * the project its setup copies, its remote) that opens to its setup and place
 * in the order. Nothing for a single leg that creates no project. Pure.
 */
export function groupPlanOrderView(
  group: { legs: readonly OrderLeg[] } & Pick<ProcessGroupRun, 'newProjects'>,
  projectNames: Readonly<Record<string, string>>,
): GroupPlanOrderView | undefined {
  const newProjects = group.newProjects ?? []
  if (group.legs.length < 2 && newProjects.length === 0) return undefined
  const isNew = new Set(newProjects.map((p) => p.projectId))
  const newTitles = new Map(newProjects.map((p) => [p.projectId, p.title]))
  const nameOf = (projectId: string) =>
    projectNames[projectId] ?? newTitles.get(projectId) ?? projectId
  const steps = legSteps(group.legs)
  const strip: GroupPlanOrderChip[][] = []
  for (const leg of group.legs) {
    const at = steps.get(leg.id) ?? 0
    while (strip.length <= at) strip.push([])
    if (strip[at].some((c) => c.projectId === leg.projectId)) continue
    strip[at].push({
      legId: leg.id,
      projectId: leg.projectId,
      projectName: nameOf(leg.projectId),
      isNew: isNew.has(leg.projectId),
    })
  }
  return {
    steps: strip.filter((s) => s.length > 0),
    newProjects: newProjects.map((p) => newProjectView(p, group.legs, steps, nameOf)),
  }
}

/**
 * A group run as approving its plan would start it, for its order: the new
 * projects its leg planners planned on its group story added to its own, and
 * its legs in the order the plan view reads — the run's own when the view has
 * none. The run as it is when they planned none. Pure.
 */
export function groupPlanRunAsPlanned(
  run: { legs: readonly OrderLeg[] } & Pick<ProcessGroupRun, 'newProjects'>,
  view:
    | { newProjects?: readonly ProcessGroupNewProject[]; order?: readonly OrderLeg[] }
    | undefined,
): { legs: readonly OrderLeg[] } & Pick<ProcessGroupRun, 'newProjects'> {
  if (!view?.newProjects?.length) return run
  return {
    legs: view.order ?? run.legs,
    newProjects: [...(run.newProjects ?? []), ...view.newProjects],
  }
}
