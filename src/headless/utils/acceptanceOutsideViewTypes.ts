/** One point of a feature's acceptance other projects own, as its warning row shows it. */
export type AcceptanceOutsideRow = {
  key: string
  /** The point as written. */
  line: string
  /** The projects that own it, by id, in the order they were named. */
  owners: string[]
  /** "Belongs to …", naming each owner by its title. */
  label: string
  /** Why it is a warning, for the row's marker. */
  hint: string
}

/** A feature's criteria with the warning each is marked with, and the warnings no criterion matches. */
export type AcceptanceOutsideByCriterion = {
  /** Per criterion, in order: its warning, or `undefined` when it is the feature's own. */
  marks: (AcceptanceOutsideRow | undefined)[]
  rest: AcceptanceOutsideRow[]
}
