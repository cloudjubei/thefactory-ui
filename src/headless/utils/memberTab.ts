import { ALL_MEMBERS, MEMBER_SWITCH_ALL_LABEL } from './memberTabConstants'
import type { MemberOption } from './memberTabTypes'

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
