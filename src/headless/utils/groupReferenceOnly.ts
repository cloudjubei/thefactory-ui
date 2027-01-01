import type { GroupReferenceOnlyRow } from './groupReferenceOnlyTypes'

type ReferenceOnlyGroupLike = { referenceOnlyProjects?: readonly string[] }
type ProjectLike = { id: string; title: string; overrides?: { title?: string } | null }

/** Whether agents may read the project but never change it in the group. Pure. */
export function isReferenceOnly(
  group: ReferenceOnlyGroupLike | undefined,
  projectId: string,
): boolean {
  return group?.referenceOnlyProjects?.includes(projectId) === true
}

/** The group's reference-only projects with one switched on or off: each once, in order. Pure. */
export function withReferenceOnly(
  listed: readonly string[] | undefined,
  projectId: string,
  referenceOnly: boolean,
): string[] {
  const kept = (listed ?? []).filter((id) => id !== projectId)
  if (!referenceOnly) return kept
  return (listed ?? []).includes(projectId) ? [...(listed ?? [])] : [...kept, projectId]
}

/**
 * The group's projects as its settings list them, in the group's order: each
 * by its shown title and whether it is reference only, a switch the person
 * just flipped shown over what the group holds. Pure.
 */
export function groupReferenceOnlyRows(
  group: (ReferenceOnlyGroupLike & { projects: readonly string[] }) | undefined,
  projects: readonly ProjectLike[],
  flipped: Readonly<Record<string, boolean>>,
): GroupReferenceOnlyRow[] {
  return (group?.projects ?? []).map((projectId) => {
    const project = projects.find((one) => one.id === projectId)
    return {
      projectId,
      title: project ? (project.overrides?.title ?? project.title) : projectId,
      referenceOnly: flipped[projectId] ?? isReferenceOnly(group, projectId),
    }
  })
}
