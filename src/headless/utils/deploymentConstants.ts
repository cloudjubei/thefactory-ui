import type { DeploymentRunStatus, DeploymentStepKind } from 'thefactory-tools/types'
import type {
  DeploymentReleaseBump,
  DeploymentReleasePick,
  DeploymentStepFieldKey,
  DeploymentStepState,
} from './deploymentTypes'
import type { ProcessStatusTone } from './processView'

export const DEPLOYMENT_RUN_UPDATE_EVENT = 'deployment:run-update'
export const DEPLOYMENT_OUTPUT_EVENT = 'deployment:output'
export const DEPLOYMENT_GROUP_RUN_UPDATE_EVENT = 'deployment:group-run-update'

/** A run's status, in the run words and tones. */
export const DEPLOYMENT_RUN_STATUS_VIEW: Record<
  DeploymentRunStatus,
  { label: string; tone: ProcessStatusTone }
> = {
  running: { label: 'Running', tone: 'running' },
  'awaiting-confirmation': { label: 'Needs you', tone: 'on_hold' },
  failed: { label: 'Failed', tone: 'stuck' },
  succeeded: { label: 'Done', tone: 'done' },
  stopped: { label: 'Cancelled', tone: 'empty' },
}

export const DEPLOYMENT_STEP_STATE_LABEL: Record<DeploymentStepState, string> = {
  queued: 'Queued',
  running: 'Running',
  checks: 'Waiting for checks',
  needs: 'Needs you',
  done: 'Done',
  failed: 'Failed',
  stopped: 'Stopped',
  skipped: 'Skipped',
  carried: 'Carried on',
}

export const DEPLOYMENT_KIND_LABEL: Record<DeploymentStepKind, string> = {
  checkout: 'Check out',
  command: 'Command',
  commit: 'Commit',
  push: 'Push',
  'wait-ci': 'Wait for checks',
  'wait-deploy': 'Deploy on Amplify',
  merge: 'Merge',
  'publish-npm': 'Publish to npm',
  'bump-dependents': 'Bump dependents',
  'bump-version': 'Bump version',
}

export const DEPLOYMENT_TAG_AGENT = 'Agent'
export const DEPLOYMENT_TAG_CHECKS = 'Checks'
export const DEPLOYMENT_TAG_DEPLOY = 'Amplify'
export const DEPLOYMENT_TAG_SLACK = 'Slack'
export const DEPLOYMENT_TAG_CONFIRM = 'You confirm'
export const DEPLOYMENT_TAG_OPTIONAL = 'Optional'

/** The fields each kind takes in the editor, in order. */
export const DEPLOYMENT_KIND_FIELDS: Record<DeploymentStepKind, readonly DeploymentStepFieldKey[]> =
  {
    checkout: ['branch'],
    command: ['command', 'folder', 'timeoutMinutes'],
    commit: ['message'],
    push: ['branch'],
    'wait-ci': ['branch', 'timeoutMinutes', 'slackChannel'],
    'wait-deploy': ['app', 'region', 'branch', 'timeoutMinutes', 'slackChannel'],
    merge: ['from', 'branch'],
    'publish-npm': ['folder', 'timeoutMinutes'],
    'bump-dependents': ['branch', 'timeoutMinutes'],
    'bump-version': ['branch'],
  }

export const DEPLOYMENT_KIND_TAKES_FIX: readonly DeploymentStepKind[] = ['command']
export const DEPLOYMENT_KIND_TAKES_CONFIRM: readonly DeploymentStepKind[] = ['push', 'merge']
export const DEPLOYMENT_KIND_TAKES_NEEDS_RUNNING: readonly DeploymentStepKind[] = ['command']
/** The kinds a person always confirms before they change anything outside the clone. */
export const DEPLOYMENT_KIND_ALWAYS_CONFIRMS: readonly DeploymentStepKind[] = [
  'publish-npm',
  'bump-dependents',
  'bump-version',
]

export const DEPLOYMENT_FIELD_COPY: Record<
  DeploymentStepFieldKey,
  { label: string; placeholder: string; mono: boolean }
> = {
  branch: { label: 'Branch', placeholder: 'dev', mono: true },
  from: { label: 'From', placeholder: 'dev', mono: true },
  command: { label: 'Command', placeholder: 'npm run release:prepare', mono: true },
  folder: { label: 'Folder', placeholder: 'In the clone', mono: true },
  message: { label: 'Message', placeholder: 'Release v{file:VERSION}', mono: false },
  timeoutMinutes: { label: 'Time limit (min)', placeholder: '', mono: false },
  app: { label: 'Amplify app', placeholder: 'd1a2b3c4d5e6f7', mono: true },
  region: { label: 'Region', placeholder: 'eu-west-2', mono: true },
  slackChannel: { label: 'Slack channel', placeholder: '#deploys', mono: false },
}

/** The deploy service a new deploy step watches. */
export const DEPLOYMENT_DEFAULT_DEPLOY_SERVICE = 'amplify'

/** A deploy step's state while it waits, in place of the checks' words. */
export const DEPLOYMENT_DEPLOYING = 'Deploying'

export const DEPLOYMENT_JOB_STATUS: Record<string, string> = {
  PENDING: 'Queued',
  PROVISIONING: 'Starting',
  RUNNING: 'Running',
  CANCELLING: 'Cancelling',
  SUCCEED: 'Deployed',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
}
export const DEPLOYMENT_JOB_LINE = (jobId: string, status: string): string =>
  `Amplify job ${jobId} · ${DEPLOYMENT_JOB_STATUS[status] ?? status}`
export const DEPLOYMENT_JOB_WAITING = 'Waiting for the Amplify job'
export const DEPLOYMENT_SLACK_LOOKING = (channel: string): string => `Looking in ${channel}`
export const DEPLOYMENT_SLACK_NOT_FOUND = (channel: string): string => `No message in ${channel}`
export const DEPLOYMENT_SLACK_NO_CONNECTION = 'No Slack connection'

export const DEPLOYMENT_TITLE = 'Deployment'
export const DEPLOYMENT_RECIPE_HEADING = 'Recipe'
export const DEPLOYMENT_RECIPE_INTRO =
  'Runs top to bottom in a clone Overseer keeps. Turn optional steps on or off for this deployment.'
export const DEPLOYMENT_CURRENT_HEADING = 'Current deployment'
export const DEPLOYMENT_PAST_HEADING = 'Past deployments'
export const DEPLOYMENT_PAST_EMPTY = 'No deployments yet.'
export const DEPLOYMENT_EMPTY_RECIPE = 'No recipe yet. Add the steps a deployment runs.'
export const DEPLOYMENT_ADD_STEP = 'Add step'
export const DEPLOYMENT_EDIT_RECIPE = 'Edit'
export const DEPLOYMENT_SAVE_RECIPE = 'Save'
export const DEPLOYMENT_CANCEL_EDIT = 'Cancel'
export const DEPLOYMENT_REMOVE_STEP = 'Remove'
export const DEPLOYMENT_MOVE_UP = 'Move up'
export const DEPLOYMENT_MOVE_DOWN = 'Move down'
export const DEPLOYMENT_STEP_LABEL_FIELD = 'Name'
export const DEPLOYMENT_STEP_KIND_FIELD = 'Kind'
export const DEPLOYMENT_FLAG_OPTIONAL = 'Optional'
export const DEPLOYMENT_FLAG_FIX = 'Agent fixes failures'
export const DEPLOYMENT_FLAG_CONFIRM = 'You confirm'
export const DEPLOYMENT_ONE_AT_A_TIME = 'One deployment at a time'
export const DEPLOYMENT_NO_RECIPE_BLOCK = 'Add a recipe first'
export const DEPLOYMENT_START = (count: number): string =>
  `Start · ${count} step${count === 1 ? '' : 's'}`
export const DEPLOYMENT_GROUP_START = (count: number): string =>
  count === 1 ? 'Start 1 deployment' : `Start ${count} deployments`
export const DEPLOYMENT_GROUP_INTRO =
  'They run at the same time, each on its own. You confirm each project’s steps.'
export const DEPLOYMENT_GROUP_START_HEADING = 'Start a deployment'
export const DEPLOYMENT_NEEDS_YOU = (count: number): string => `Needs you · ${count}`
export const DEPLOYMENT_NEEDS_YOU_TITLE = (count: number): string =>
  count === 1 ? '1 deployment needs you' : `${count} deployments need you`
export const DEPLOYMENT_NOT_STARTED = 'Not started'
export const DEPLOYMENT_PROJECT_NO_RECIPE = 'No recipe'
export const DEPLOYMENT_PROGRESS = (done: number, total: number): string =>
  `${done} of ${total} done`
export const DEPLOYMENT_ALL_DONE = 'All steps done'
export const DEPLOYMENT_SHOW_RECIPE = 'Show'
export const DEPLOYMENT_HIDE_RECIPE = 'Hide'
export const DEPLOYMENT_RECIPE_COUNT = (count: number): string =>
  `Recipe · ${count} step${count === 1 ? '' : 's'}`
export const DEPLOYMENT_BACK = 'Deployment'
export const DEPLOYMENT_EARLIER = (count: number): string =>
  `${count} earlier step${count === 1 ? '' : 's'} · show all`
export const DEPLOYMENT_LATER = (count: number): string =>
  `${count} more step${count === 1 ? '' : 's'} to go · show all`
export const DEPLOYMENT_STEP_NOT_STARTED = 'Not started yet.'
export const DEPLOYMENT_STEP_SKIPPED = 'Turned off for this deployment.'
export const DEPLOYMENT_STEP_CARRIED = 'Failed, and carried on past.'
export const DEPLOYMENT_STEP_NO_OUTPUT = 'No output.'
export const DEPLOYMENT_STEP_CONFIRMED = 'Confirmed.'
export const DEPLOYMENT_STARTED_BY = (when: string): string => `Started ${when}`

export const DEPLOYMENT_STOP = 'Stop'
export const DEPLOYMENT_STOP_DEPLOYMENT = 'Stop deployment'
export const DEPLOYMENT_STOP_TITLE = (title: string): string => `Stop ${title}’s deployment?`
export const DEPLOYMENT_STOP_BODY = (step: string): string =>
  `It stops at ${step}. Steps already done stay done; pushes are not undone.`
export const DEPLOYMENT_KEEP_GOING = 'Keep going'
export const DEPLOYMENT_STOPPED_AT = (step: string): string => `Stopped at ${step}`
export const DEPLOYMENT_STOPPED_NOTE = 'Steps already done stay done; nothing is undone.'

export const DEPLOYMENT_CONFIRM_PUSH_QUESTION = (branch: string): string =>
  `Push ${branch} to GitHub?`
export const DEPLOYMENT_CONFIRM_MERGE_QUESTION = (from: string, into: string): string =>
  `Merge ${from} into ${into}?`
export const DEPLOYMENT_CONFIRM_PUSH_BUTTON = (branch: string): string => `Push ${branch}`
export const DEPLOYMENT_CONFIRM_MERGE_BUTTON = 'Merge and push'
export const DEPLOYMENT_COMMITS = (count: number): string =>
  `${count} commit${count === 1 ? '' : 's'}`
export const DEPLOYMENT_AT_COMMIT = 'At commit'

export const DEPLOYMENT_RETRY = 'Retry'
export const DEPLOYMENT_CARRY_ON = 'Carry on'
export const DEPLOYMENT_CARRY_ON_QUESTION = 'Carry on anyway?'
export const DEPLOYMENT_CARRY_ON_NEXT = (next: string): string => `${next} runs next.`
export const DEPLOYMENT_CARRY_ON_LAST = 'Nothing runs after it: the deployment ends.'
export const DEPLOYMENT_FAIL_HINT_CARRY = (next: string): string =>
  `Retry runs it again. Carry on goes to ${next} with this step failed.`
export const DEPLOYMENT_FAIL_HINT_RETRY = 'Retry runs it again.'
export const DEPLOYMENT_FAILED_FALLBACK = 'The step failed.'

export const DEPLOYMENT_READ_FAILED = 'Could not read the deployments.'
export const DEPLOYMENT_SAVE_FAILED = 'The recipe was not saved.'
export const DEPLOYMENT_START_FAILED = 'The deployment did not start.'
export const DEPLOYMENT_DECISION_FAILED = 'That did not go through.'
export const DEPLOYMENT_LOG_FAILED = 'Could not read the output.'

export const DEPLOYMENT_REVEAL_FAILED = 'Could not show it in Finder.'

export const DEPLOYMENT_VERSION_QUESTION = 'Which version is this build?'
export const DEPLOYMENT_VERSION_STOP = 'Stop the deployment'
export const DEPLOYMENT_VERSION_BUILD = (from: number, to: number): string => `${from} → ${to}`
export const DEPLOYMENT_VERSION_BUMP = (versions: readonly string[]): string =>
  `Bump to ${versions.join(' and ')} and build`
export const DEPLOYMENT_VERSION_KEEP = (versions: readonly string[]): string =>
  `Build ${versions.join(' and ')} again`
export const DEPLOYMENT_VERSION_LINE = (from: string, to: string, build: number): string =>
  `${from} → ${to} (code ${build})`
export const DEPLOYMENT_VERSION_KEPT_LINE = (version: string, build: number): string =>
  `${version} built again (code ${build})`
export const DEPLOYMENT_VERSION_NOTE = (current: string, build: string): string =>
  `now ${current} · code ${build}`

export const DEPLOYMENT_SHOW_IN_FINDER = 'Show in Finder'

/** How a new step starts in the editor. */
export const DEPLOYMENT_NEW_STEP_KIND: DeploymentStepKind = 'command'

/** Starts shown before the backend answers carry ids with this prefix. */
export const DEPLOYMENT_STARTING_ID_PREFIX = 'starting-'

/** The group page shows the step before the current one, it, and the next. */
export const DEPLOYMENT_FOLD_AROUND = 1

export const DEPLOYMENT_SHORT_SHA_LENGTH = 7

export const DEPLOYMENT_SIGN_IN_TO_START = (name: string): string => `Sign in to ${name} to start`
export const DEPLOYMENT_SIGN_IN_GOES_ON = 'It starts by itself once you are signed in.'
export const DEPLOYMENT_SIGN_IN_ENDING = (name: string): string => `${name} sign-in ends soon`
export const DEPLOYMENT_SIGN_IN_ENDED = (name: string): string => `${name} sign-in ended`
export const DEPLOYMENT_SIGN_IN_MISSING = (name: string): string => `Not signed in to ${name}`
export const DEPLOYMENT_SIGN_IN_ENDS_AT = (clock: string): string => `Ends ${clock}.`
export const DEPLOYMENT_WAITING_SIGN_IN = (name: string): string => `Waiting for ${name} sign-in`
export const DEPLOYMENT_SIGN_IN_HOLD_NOTE =
  'The deploy check carries on by itself once you are signed in.'
export const DEPLOYMENT_SIGN_IN_NOTIFICATION_TITLE = (name: string): string =>
  `${name} sign-in needed`
export const DEPLOYMENT_SIGN_IN_NOTIFICATION_TAG = 'deployment-sign-in'
export const DEPLOYMENT_NOT_NOW = 'Not now'

export const DEPLOYMENT_START_AGAIN = 'Start again'
export const DEPLOYMENT_EARLIER_RUNS = (count: number): string =>
  count === 1 ? 'Earlier run' : `${count} earlier runs`
export const DEPLOYMENT_HIDE_EARLIER_RUNS = 'Hide earlier'

export const DEPLOYMENT_FIXING = (round: number): string =>
  `An agent is fixing this · round ${round}`
export const DEPLOYMENT_FIXING_STATE = 'Agent fixing'
export const DEPLOYMENT_FIXER_STARTING = 'The agent is starting…'

export const DEPLOYMENT_STARTING_PROJECT = (title: string): string => `Starting ${title}…`

export const DEPLOYMENT_NEEDS_RUNNING = 'Needs running'
export const DEPLOYMENT_NEEDS_RUNNING_ADD = 'Add project'
export const DEPLOYMENT_NEEDS_RUNNING_PROJECT = 'Project'
export const DEPLOYMENT_NEEDS_RUNNING_URL = 'Url'
export const DEPLOYMENT_NEEDS_RUNNING_URL_PLACEHOLDER = 'http://127.0.0.1:3000'
export const DEPLOYMENT_NEEDS_RUNNING_PICK = 'Pick a project'
export const DEPLOYMENT_TAG_NEEDS_RUNNING = 'Needs running'

/** How many of a fixer's last messages its step shows. */
export const DEPLOYMENT_FIXER_LINES = 6

/** The chat event a fixer's transcript is read again on. */
export const DEPLOYMENT_CHATS_UPDATED_EVENT = 'chats:updated'

export const DEPLOYMENT_RELEASE_BUMPS: ReadonlyArray<{
  value: DeploymentReleaseBump
  label: string
}> = [
  { value: 'patch', label: 'Patch' },
  { value: 'minor', label: 'Minor' },
  { value: 'major', label: 'Major' },
  { value: 'exact', label: 'Exact' },
]

/** A start that publishes moves a patch, for real, until the person picks otherwise. */
export const DEPLOYMENT_RELEASE_DEFAULT_PICK: DeploymentReleasePick = {
  bump: 'patch',
  exact: '',
  dryRun: false,
}

/** The dist-tag a release is published under. */
export const DEPLOYMENT_DEFAULT_DIST_TAG = 'latest'

export const DEPLOYMENT_VERSION_LABEL = 'Version'
export const DEPLOYMENT_EXACT_VERSION_LABEL = 'Exact version'
export const DEPLOYMENT_EXACT_VERSION_PLACEHOLDER = '1.4.0'
export const DEPLOYMENT_EXACT_VERSION_EMPTY = 'Type the exact version, such as 1.4.0.'
export const DEPLOYMENT_VERSION_FROM_PACKAGE = 'from the version in its package.json'
export const DEPLOYMENT_DRY_RUN_LABEL = 'Dry run'
export const DEPLOYMENT_DRY_RUN_NOTE =
  'A dry run builds and lists the files, and publishes nothing.'
export const DEPLOYMENT_START_DRY_RUN = (count: number): string =>
  `Dry run · ${count} step${count === 1 ? '' : 's'}`

export const DEPLOYMENT_PUBLISH_QUESTION = (name: string, version: string): string =>
  `Publish ${name}@${version} to npm?`
export const DEPLOYMENT_PUBLISH_NOTE =
  'Anyone can install it once it is published. A version can never be published twice.'
export const DEPLOYMENT_PUBLISH_BUTTON = (version: string): string => `Publish ${version}`
export const DEPLOYMENT_TAG_WORD = 'Tag'
export const DEPLOYMENT_PACK_FILES = (count: number, size: string): string =>
  `${count} file${count === 1 ? '' : 's'} · ${size}`

export const DEPLOYMENT_BUMP_QUESTION = (count: number, version: string): string =>
  `Move ${count} project${count === 1 ? '' : 's'} to ${version}?`
export const DEPLOYMENT_BUMP_NOTE = (branch: string): string =>
  `Each gets a commit on ${branch} that moves it in package.json and its lockfile.`
export const DEPLOYMENT_BUMP_BUTTON = (count: number): string =>
  `Bump ${count} project${count === 1 ? '' : 's'}`

export const DEPLOYMENT_PUBLISH_APPROVAL_TITLE = (packageVersion: string): string =>
  `npm asks you to approve publishing ${packageVersion}`

export const DEPLOYMENT_PUBLISH_APPROVAL_LINE =
  'Your npm account signs in with two-factor authentication. Approve on npm’s page; the publish carries on by itself.'

export const DEPLOYMENT_PUBLISH_APPROVAL_ACTION = 'Approve on npm'

export const DEPLOYMENT_RELEASE_ALREADY = 'It was on the registry already: nothing was published.'
export const DEPLOYMENT_RELEASE_DRY_RUN_TAG = 'Dry run'
export const DEPLOYMENT_RELEASE_DRY_RUN_LINE = (files: string): string =>
  `Would publish ${files}. Nothing was published.`
export const DEPLOYMENT_RELEASE_AT_COMMIT = (sha: string): string => `commit ${sha}`
