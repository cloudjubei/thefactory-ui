import { ALL_MEMBERS, MEMBER_SWITCH_ALL_LABEL } from './memberTabConstants'
import type { MemberOption, MemberTabKey, ProjectTabPlace } from './memberTabTypes'

const MEMBER_TAB_KEYS: readonly MemberTabKey[] = ['files', 'git', 'knowledge']

/**
 * Where a project's tab lives, the same on every client: `/projects/<id>/<tab>` on its own, or
 * `/groups/<group>/<tab>/<id>` when a group opens it for one of its members — the group's shell
 * stays around it. A tab's own pages (a file, a branch) hang under this.
 */
export function projectTabBase(tab: MemberTabKey, place: ProjectTabPlace): string {
  const project = encodeURIComponent(place.projectId)
  return place.groupId
    ? `/groups/${encodeURIComponent(place.groupId)}/${tab}/${project}`
    : `/projects/${project}/${tab}`
}

/** The tab, when it is one a group opens for each of its members; undefined otherwise. */
export function memberTabKey(tab: string | undefined): MemberTabKey | undefined {
  return MEMBER_TAB_KEYS.find((key) => key === tab)
}

/**
 * A group's member switch: every member first, then each member by its title in the group's
 * order, each with its count and why it could not be read when those are known.
 */
export function memberOptions(
  members: readonly { projectId: string; count?: number; error?: string }[],
  titleOf: (projectId: string) => string,
  allCount?: number,
): MemberOption[] {
  return [
    {
      value: ALL_MEMBERS,
      label: MEMBER_SWITCH_ALL_LABEL,
      ...(allCount !== undefined ? { count: allCount } : {}),
    },
    ...members.map(({ projectId, count, error }) => ({
      value: projectId,
      label: titleOf(projectId),
      ...(count !== undefined ? { count } : {}),
      ...(error !== undefined ? { error } : {}),
    })),
  ]
}
