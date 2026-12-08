import type {
  DeploymentNotStarted,
  DeploymentRestartView,
  DeploymentStartSignInView,
  DeploymentPastRowView,
  DeploymentRecipeView,
  DeploymentRunView,
  DeploymentStepRowView,
} from './deploymentTypes'

export interface DeploymentProjectPageView {
  hasRecipe: boolean
  recipe: DeploymentRecipeView
  /** The newest run, as it is or as it ended. */
  current?: DeploymentRunView
  /** Start again, when the current run stopped or failed. */
  restart?: DeploymentRestartView
  /** A start waiting for a sign-in. */
  signInAsk?: DeploymentStartSignInView
  /** The recipe folds under the current run: it still goes on, or offers Start again. */
  recipeFolded: boolean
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
  groupRunId?: string
  /** Start again, when its run stopped or failed. */
  restart?: DeploymentRestartView
  /** The runs a start again took the place of, newest first. */
  earlier: DeploymentRunView[]
}

export interface DeploymentGroupPageView {
  needsYou: Array<{ projectId: string; title: string; step: string }>
  stacks: DeploymentGroupStackView[]
  notStarted: Array<DeploymentNotStarted & { title: string }>
  picks: DeploymentGroupPickView[]
  startLabel: string
  canStart: boolean
  /** A project of the group with a recipe is outside every group deployment shown: it can start. */
  showStart: boolean
  /** A start waiting for a sign-in. */
  signInAsk?: DeploymentStartSignInView
  past: DeploymentPastRowView[]
}

/** Each project's optional steps turned off for its start again, by project. */
export type DeploymentRestartPicks = Readonly<Record<string, readonly string[]>>
