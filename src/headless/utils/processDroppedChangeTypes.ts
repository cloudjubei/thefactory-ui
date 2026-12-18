/** One file of an accepted merge, and the side it kept. */
export type ProcessDroppedChangeFile = {
  path: string
  /** "kept dev" / "kept the work". */
  kept: string
}

/** One merge into a run's work branch accepted dropping changes, as the sign-off shows it. */
export type ProcessDroppedChangeGroup = {
  key: string
  /** The project the merge commit is in, for its chip. */
  projectId?: string
  mergeSha: string
  /** "Merge 109308f: 14 files dropped on purpose (6 of the work’s, 8 of dev’s)". */
  summary: string
  /** Why dropping them was right, said once; who accepted it when it was not the person. */
  reason: string
  files: ProcessDroppedChangeFile[]
}
