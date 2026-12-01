import type { GroupTabKey, ShellTabKey } from './shellNav'

/** Where a project's tab opens: on its own, or — naming its group — as one of the group's members, inside the group. */
export type ProjectTabPlace = { projectId: string; groupId?: string }

/** The tabs a group opens for one of its members, inside the group. */
export type MemberTabKey = Extract<ShellTabKey & GroupTabKey, 'files' | 'git' | 'knowledge'>

/** One choice of a group's member switch: every member (`value` empty), or one of them. */
export type MemberOption = {
  value: string
  label: string
  /** How many of the shown results are its own, when the switch counts them. */
  count?: number
  /** Why it could not be read, when it could not. */
  error?: string
}
