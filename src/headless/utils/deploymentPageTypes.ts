import type {
  DeploymentNotStarted,
  DeploymentPastRowView,
  DeploymentRecipeView,
  DeploymentRunView,
  DeploymentStepRowView,
} from './deploymentTypes'

export interface DeploymentProjectPageView {
  hasRecipe: boolean
  recipe: DeploymentRecipeView
  /** The run going on, failed, or seen going on here. */
  current?: DeploymentRunView
  past: DeploymentPastRowView[]
}

/** The group start's picks: projects left out, and each project's optional steps turned off. */
export interface DeploymentStartPicks {
  unpicked: readonly string[]
  skips: Readonly<Record<string, readonly string[]>>
}

export interface DeploymentGroupPickView {
  projectId: string
  title: string
  picked: boolean
  /** Why it cannot be picked. */
  blocked?: string
  optionalSteps: DeploymentStepRowView[]
  runCount: number
}

export interface DeploymentGroupStackView {
  projectId: string
  title: string
  run: DeploymentRunView
}

export interface DeploymentGroupPageView {
  needsYou: Array<{ projectId: string; title: string; step: string }>
  stacks: DeploymentGroupStackView[]
  notStarted: Array<DeploymentNotStarted & { title: string }>
  picks: DeploymentGroupPickView[]
  startLabel: string
  canStart: boolean
  /** No project of the group deploys: a group deployment can start. */
  showStart: boolean
  past: DeploymentPastRowView[]
}
