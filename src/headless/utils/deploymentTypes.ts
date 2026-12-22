import type {
  DeploymentGroupRun,
  DeploymentRecipe,
  DeploymentRun,
  DeploymentSignInAskKind,
  DeploymentSignInNeed,
  DeploymentStep,
  DeploymentStepKind,
  DeploymentVersionPick,
  ProcessDecisionClient,
} from 'thefactory-tools/types'
import type { ProcessStatusTone } from './processView'

/** Whose deployments a page shows: one project's, or every project of a group. */
export type DeploymentOwner =
  | { kind: 'project'; projectId: string }
  | { kind: 'group'; groupId: string; projectIds: readonly string[] }

/** The agent a start asks to fix failures with, named as the backend's launch fields. */
export interface DeploymentAgentFields {
  runner?: 'api' | 'cli'
  cliTool?: string
  model?: string
  cliCredentialId?: string
  effort?: string
}

/** The agent a run was started with, when one was picked. */
export type DeploymentRunAgent = DeploymentAgentFields

/** A run as the backend sends it, with the agent picked at its start. */
export type DeploymentRunRecord = DeploymentRun & { agent?: DeploymentRunAgent }

export interface DeploymentStartBody extends DeploymentAgentFields {
  skipStepIds?: string[]
  decidedVia: ProcessDecisionClient
  /** A group deployment the project starts again in. */
  groupRunId?: string
  /** The version a recipe's publish step moves the package to: a bump or an exact version. */
  version?: string
  /** Rehearse the publish: list the files, publish nothing. */
  dryRun?: boolean
}

/** How a start picks the version a publish moves to: a bump, or an exact version typed. */
export type DeploymentReleaseBump = 'patch' | 'minor' | 'major' | 'exact'

/** The version and dry run picked for a start of a recipe that publishes. */
export interface DeploymentReleasePick {
  bump: DeploymentReleaseBump
  /** The exact version typed, used when `bump` is `exact`. */
  exact: string
  dryRun: boolean
}

/** The package a project's publish step puts out, as its package.json holds it now. */
export interface DeploymentPackageVersion {
  name: string
  version: string
  source: 'clone' | 'checkout'
}

/** What a start of a recipe that publishes sends with it. */
export interface DeploymentReleaseInput {
  version: string
  dryRun: boolean
}

/** The version and dry run on the start form's publish step. */
export interface DeploymentReleaseStartView {
  stepId: string
  bump: DeploymentReleaseBump
  exact: string
  dryRun: boolean
  /** The version the package moves from, when a run before read it. */
  from?: string
  /** The version it moves to, when known. */
  to?: string
  /** Why Start cannot go with this pick. */
  problem?: string
}

/** One file a publish puts on npm, its size in words. */
export interface DeploymentPackFileView {
  path: string
  size: string
}

/** A publish waiting to be confirmed: the dist-tag and the files npm pack listed. */
export interface DeploymentPublishConfirmView {
  tag: string
  files: DeploymentPackFileView[]
  filesSummary: string
}

/** One project a bump moves to the published version. */
export interface DeploymentBumpView {
  projectId: string
  title: string
  from: string
  to: string
}

/** What a publish step put out: the package and version, its tag and where to see it. */
export interface DeploymentReleaseCardView {
  title: string
  tag: string
  url?: string
  urlLabel?: string
  line: string
}

/** npm's page a publish waits on the person to approve it on, under its step. */
export interface DeploymentPublishApprovalView {
  title: string
  line: string
  url: string
  action: string
}

export interface DeploymentGroupStartProject {
  projectId: string
  skipStepIds?: string[]
}

export interface DeploymentGroupStartBody extends DeploymentAgentFields {
  projects: DeploymentGroupStartProject[]
  decidedVia: ProcessDecisionClient
}

/** A project a group start could not start, and why. */
export interface DeploymentNotStarted {
  projectId: string
  reason: string
}

/** A group deployment, with the projects it could not start. */
export type DeploymentGroupRunRecord = DeploymentGroupRun & { notStarted?: DeploymentNotStarted[] }

export interface DeploymentGroupStarted {
  groupRun: DeploymentGroupRunRecord
  runs: DeploymentRunRecord[]
  notStarted?: DeploymentNotStarted[]
}

/** One read of a step attempt's output. */
export interface DeploymentStepLog {
  attempt: number
  from: number
  size: number
  text: string
}

/** The output of one step attempt held so far, and where the log reads on from. */
export interface DeploymentLogState {
  text: string
  size: number
}

/** What a `deployment:group-run-update` carries. */
export interface DeploymentGroupRunUpdate {
  groupRun: DeploymentGroupRunRecord
}

/** What a step shows, on the recipe or in a run. */
export type DeploymentStepState =
  | 'queued'
  | 'running'
  | 'checks'
  | 'needs'
  | 'done'
  | 'failed'
  | 'stopped'
  | 'skipped'
  | 'carried'

/** A divider before a step: the branch the steps under it work on. */
export interface DeploymentStageView {
  label: string
}

/**
 * A line under a step of a run: the deploy job it watches, or the release's
 * Slack message. Linked when there is somewhere to see it.
 */
export interface DeploymentStepLineView {
  kind: 'deploy' | 'slack' | 'version'
  text: string
  url?: string
  /** Still looking, or nothing to show: drawn quieter. */
  quiet: boolean
}

/** A file a build step built, as its line shows it: its name, size, and path to show it by. */
export interface DeploymentOutputFileView {
  /** Its path in the clone, as recorded: what showing it in Finder names. */
  path: string
  name: string
  size: string
}

/** A built file pressed to show in Finder: shown at once, or why the host could not. */
export type DeploymentRevealState = { shown: true } | { error: string }

export interface DeploymentStepRowView {
  id: string
  number: number
  title: string
  /** The command it runs, or the branch it works on, in mono. */
  detail?: string
  tags: string[]
  state: DeploymentStepState
  stateLabel: string
  /** The time its last attempt took. */
  duration?: string
  /** The divider drawn above it, when its stage starts here. */
  stage?: DeploymentStageView
  optional: boolean
  /** The step the run is at. */
  current: boolean
  /** It has output to show. */
  hasOutput: boolean
  /** Its last attempt's number, from 1; 0 before it ran. */
  attempt: number
  /** What its last attempt saw of the deploy and the Slack message. */
  lines: DeploymentStepLineView[]
  /** The files it built, once done. */
  outputs: DeploymentOutputFileView[]
  /** The agent fixing it right now. */
  fixing?: DeploymentFixingView
  /** A project Overseer is starting for it right now. */
  starting?: DeploymentStartingView
  /** It holds for a sign-in. */
  heldForSignIn?: DeploymentSignInView
  /** What its publish put out, or would have on a dry run. */
  release?: DeploymentReleaseCardView
  approval?: DeploymentPublishApprovalView
}

/** The agent fixing a step: its round, and its run once it has one. */
export interface DeploymentFixingView {
  round: number
  agentRunId?: string
  label: string
}

/** A project being started for a step. */
export interface DeploymentStartingView {
  projectId: string
  url: string
  label: string
}

/** A sign-in a run asks for while it goes on: what it says, and the provider to sign in to. */
export interface DeploymentRunSignInView {
  provider: string
  kind: DeploymentSignInAskKind
  title: string
  line: string
  region?: string
}

/** A start that waits on a sign-in first: what it says, and the provider to sign in to. */
export interface DeploymentStartSignInView {
  provider: string
  title: string
  line: string
  note: string
  region?: string
}

/** Start again of a stopped or failed run: its optional steps, picked as that run had them. */
export interface DeploymentRestartView {
  projectId: string
  runId: string
  groupRunId?: string
  optionalSteps: DeploymentStepRowView[]
  runCount: number
  label: string
  canStart: boolean
}

/** A start held for a sign-in, to go once the person is signed in. */
export type DeploymentPendingStart =
  | {
      kind: 'project'
      projectId: string
      title: string
      skipStepIds: string[]
      agent: DeploymentAgentFields
      groupRunId?: string
      release?: DeploymentReleaseInput
    }
  | {
      kind: 'group'
      projects: Array<DeploymentGroupStartProject & { title: string }>
      agent: DeploymentAgentFields
    }

/** A start that asked for a sign-in first, waiting for it. */
export interface DeploymentSignInAsk {
  need: DeploymentSignInNeed
  start: DeploymentPendingStart
}

/** The OS notification of a run that asks for a sign-in. */
export interface DeploymentSignInNotification {
  title: string
  tag: string
  body: string
}

export interface DeploymentConfirmView {
  stepId: string
  question: string
  what: string
  branch: string
  sha: string
  shortSha: string
  commits: Array<{ sha: string; shortSha: string; subject: string }>
  button: string
  /** What confirming means, beyond what it does. */
  note?: string
  /** A publish to npm: its tag and files. */
  publish?: DeploymentPublishConfirmView
  /** A bump of the projects that use the package: each and its change. */
  bumps?: DeploymentBumpView[]
}

export interface DeploymentCarryOnAskView {
  question: string
  error: string
  next: string
}

/** A sign-in a failed step waits on: the provider, and the region the step works in. */
export interface DeploymentSignInView {
  provider: string
  region?: string
}

export interface DeploymentFailureView {
  stepId: string
  reason: string
  /** It failed on something outside the code: the person sees to it, then retries. */
  environment: boolean
  /** The person has to sign in before Retry can work. */
  signIn?: DeploymentSignInView
  /** Only a failed optional step can be carried on past. */
  canCarryOn: boolean
  /** The ask after the first Carry on, waiting for the second. */
  ask?: DeploymentCarryOnAskView
  hint: string
}

/** One target of a version ask: its version now, the one offered, and its build going up. */
export interface DeploymentVersionAskTargetView {
  label: string
  current: string
  proposed: string
  /** The build number as it goes: "115 → 116". */
  build: string
}

/** A bump-version step asking which version this build is. */
export interface DeploymentVersionAskView {
  stepId: string
  question: string
  targets: DeploymentVersionAskTargetView[]
  stop: string
}

/** The answer the versions typed make: the buttons' words, why a version cannot go, and what a bump sends. */
export interface DeploymentVersionAnswerView {
  bump: string
  keep: string
  /** Why each target's version typed cannot be bumped to, by its label. */
  problems: Readonly<Record<string, string>>
  /** What a bump sends; absent while a version cannot go. */
  versions?: DeploymentVersionPick[]
}

export interface DeploymentRunView {
  id: string
  projectId: string
  title: string
  statusLabel: string
  tone: ProcessStatusTone
  /** When it started, in words. */
  started: string
  /** How long it ran or has run. */
  duration?: string
  doneCount: number
  total: number
  /** The step it is at, or that it ended. */
  progress: string
  /** It still runs or waits: one more cannot start. */
  active: boolean
  needsYou: boolean
  canStop: boolean
  steps: DeploymentStepRowView[]
  confirm?: DeploymentConfirmView
  versionAsk?: DeploymentVersionAskView
  failure?: DeploymentFailureView
  /** Why a stopped run ended, where it stopped. */
  stoppedAt?: string
  /** The step to open first: the one it is at. */
  currentStepId?: string
  /** A sign-in it asks for ahead of its deploy check. */
  signIn?: DeploymentRunSignInView
}

/** A row of the past deployments. */
export interface DeploymentPastRowView {
  id: string
  when: string
  summary: string
  duration?: string
  statusLabel: string
  tone: ProcessStatusTone
  /** A group deployment's result per project. */
  perProject?: Array<{ projectId: string; title: string; state: DeploymentStepState }>
}

/** The start form's recipe: what runs, and which optional steps are off. */
export interface DeploymentRecipeView {
  steps: DeploymentStepRowView[]
  stepCount: number
  /** How many steps run with the skips picked. */
  runCount: number
  startLabel: string
  canStart: boolean
  /** Why Start is off, when it is. */
  blocked?: string
  /** The version and dry run, when the recipe publishes to npm. */
  release?: DeploymentReleaseStartView
}

/** One step of the recipe as the editor holds it while typing. */
export type DeploymentStepDraft = DeploymentStep

/** The fields a step kind takes in the editor, beyond the ones every step has. */
export type DeploymentStepFieldKey = keyof Pick<
  DeploymentStep,
  | 'branch'
  | 'from'
  | 'command'
  | 'folder'
  | 'message'
  | 'timeoutMinutes'
  | 'app'
  | 'region'
  | 'slackChannel'
>

export interface DeploymentStepFieldView {
  key: DeploymentStepFieldKey
  label: string
  value: string
  placeholder: string
  mono: boolean
}

export interface DeploymentStepEditorView {
  id: string
  number: number
  kind: DeploymentStepKind
  label: string
  fields: DeploymentStepFieldView[]
  optional: boolean
  fixWithAgent: boolean
  confirm: boolean
  /** Which flags the kind takes. */
  takesFixWithAgent: boolean
  takesConfirm: boolean
  takesNeedsRunning: boolean
  /** The projects it needs running, as typed. */
  needsRunning: Array<{ projectId: string; url: string }>
  problems: string[]
}

/** A decision on a run while it is on its way: shown at once, undone when refused. */
export type DeploymentAction =
  | { kind: 'confirm'; runId: string; stepId: string }
  | { kind: 'retry'; runId: string; stepId: string }
  | { kind: 'ask-carry-on'; runId: string; stepId: string }
  | { kind: 'carry-on'; runId: string; stepId: string }
  | { kind: 'stop'; runId: string }
  | { kind: 'answer-version'; runId: string; stepId: string; bump: boolean }

export interface DeploymentState {
  /** Each project's recipe; null when it has none, absent until read. */
  recipes: Readonly<Record<string, DeploymentRecipe | null>>
  /** Each project's package its publish puts out; null when it has none, absent until read. */
  packages: Readonly<Record<string, DeploymentPackageVersion | null>>
  /** Every run read or heard, by id, as the backend last sent it. */
  runs: Readonly<Record<string, DeploymentRunRecord>>
  /** Starts on their way, shown at once. */
  starting: readonly DeploymentRunRecord[]
  groupRuns: readonly DeploymentGroupRunRecord[]
  /** The projects the last group start could not start. */
  notStarted: readonly DeploymentNotStarted[]
  /** Decisions on their way, shown at once. */
  pending: readonly DeploymentAction[]
  /** Output read so far, by `runId:stepId:attempt`. */
  logs: Readonly<Record<string, DeploymentLogState>>
  /** Built files pressed to show in Finder, by `runId:stepId:path`. */
  reveals: Readonly<Record<string, DeploymentRevealState>>
  /** The run whose Stop asks to be confirmed. */
  stopAsked?: string
  /** Runs seen going on here: they stay current once they end. */
  watched: readonly string[]
  /** The sign-in a start with the picks now would ask for: null when none, absent until checked. */
  signInNeed?: DeploymentSignInNeed | null
  /** A start waiting for the person to sign in. */
  signInAsk?: DeploymentSignInAsk
  loaded: boolean
  error: string | null
  /** Why the last recipe save was refused, problem by problem. */
  recipeProblems: readonly string[]
  savingRecipe: boolean
}

/** What opens under a step of a run. */
export type DeploymentStepBodyKind =
  | 'confirm'
  | 'version'
  | 'failure'
  | 'carry-on-ask'
  | 'stopped'
  | 'queued'
  | 'skipped'
  | 'carried'
  | 'confirmed'
  | 'output'
  | 'sign-in'
  | 'fixing'
  | 'starting'
