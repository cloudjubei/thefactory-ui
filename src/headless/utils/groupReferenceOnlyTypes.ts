/** One member project of a group, as its row in the group's settings shows it. */
export type GroupReferenceOnlyRow = {
  projectId: string
  title: string
  /** Agents read it but never change it in this group. */
  referenceOnly: boolean
}

/** What the person last switched, kept so a failed save can be tried again. */
export type GroupReferenceOnlyChange = {
  projectId: string
  referenceOnly: boolean
}
