/** One choice of a group's member switch: every member (`value` empty), or one of them. */
export type MemberOption = {
  value: string
  label: string
  /** How many of the shown results are its own, when the switch counts them. */
  count?: number
  /** Why it could not be read, when it could not. */
  error?: string
}
