/** One project's chip on the group plan's order strip. */
export type GroupPlanOrderChip = {
  legId: string
  projectId: string
  projectName: string
  /** A project the plan creates. */
  isNew: boolean
}

/** One line of a planned new project's setup, opened. */
export type GroupPlanNewProjectLine = {
  label: string
  value: string
  mono?: true
}

/** A project the group plan creates, folded to one line that opens to its setup and order. */
export type GroupPlanNewProjectView = {
  projectId: string
  title: string
  /** Folded: its folder, the project its setup copies and its remote. */
  line: string
  lines: GroupPlanNewProjectLine[]
  /** Why creating it failed the last time, while it is still not created. */
  error?: string
}

/** The order a group plan's legs run in, and the projects it creates. */
export type GroupPlanOrderView = {
  /** Each step's chips; a step starts once the steps before it are done. */
  steps: GroupPlanOrderChip[][]
  newProjects: GroupPlanNewProjectView[]
}
