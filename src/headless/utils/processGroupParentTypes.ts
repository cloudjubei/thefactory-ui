/** The link from a group run back to the group's run whose step it carries out. */
export interface ProcessGroupParentLink {
  runId: string
  groupId: string
  label: string
}
