import type { ProjectPublishing } from 'thefactory-tools/types'

/** One project's chip on the group plan's order strip. */
export type GroupPlanOrderChip = {
  legId: string
  projectId: string
  projectName: string
  /** A project the plan creates. */
  isNew: boolean
}

/** One of a new project's publishing choices: its repository's visibility, its licence or its npm access. */
export type GroupPlanPublishingField = keyof ProjectPublishing

/** A value a publishing chip may be changed to. */
export type GroupPlanPublishingOption = {
  value: string
  label: string
  /** Not offered with the project's other choices: public npm for an unlicensed project. */
  disabled?: true
}

/** One publishing choice of a new project, as a chip the person may change before approving. */
export type GroupPlanPublishingChip = {
  field: GroupPlanPublishingField
  label: string
  value: string
  options: GroupPlanPublishingOption[]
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
  /** Its repository visibility, licence and npm access, as chips. */
  publishing: GroupPlanPublishingChip[]
  /** Whether the person may still change its publishing at the gate. */
  editable: boolean
  /** Why creating it failed the last time, while it is still not created. */
  error?: string
}

/** The order a group plan's legs run in, and the projects it creates. */
export type GroupPlanOrderView = {
  /** Each step's chips; a step starts once the steps before it are done. */
  steps: GroupPlanOrderChip[][]
  newProjects: GroupPlanNewProjectView[]
}
