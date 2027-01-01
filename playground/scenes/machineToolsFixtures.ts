import type { MachineToolRow, MachineToolUpdate } from 'thefactory-tools/types'
import { MACHINE_TOOLS_SETTINGS } from 'thefactory-ui/headless'

/** Xcode as Apple's ITMS-90725 warning left it: 26.2 here, Xcode 27 required from April 2027. */
export const XCODE_REQUIRED: MachineToolRow = {
  toolId: 'xcode',
  name: 'Xcode',
  why: 'Builds and uploads to App Store Connect',
  usedBy: ['cotterly-ios'],
  have: '26.2',
  needed: '27',
  state: 'required-by-store',
  requiredBy: 'Apple',
  requiredFrom: 'April 2027',
  updateKind: 'app-store',
}

export const RUNTIME_COMES_WITH: MachineToolRow = {
  toolId: 'iosSimulatorRuntime',
  name: 'iOS Simulator runtime',
  why: 'Runs tests and recordings on a simulator',
  usedBy: ['cotterly-ios'],
  have: '26.2',
  needed: '27',
  state: 'comes-with',
  comesWith: 'Xcode',
}

export const PLATFORM_COMMAND =
  '~/Library/Android/sdk/cmdline-tools/latest/bin/sdkmanager --install "platforms;android-36"'

export const PLATFORM_OUT_OF_DATE: MachineToolRow = {
  toolId: 'androidSdkPlatform',
  name: 'Android SDK platform',
  why: 'Builds the APKs',
  usedBy: ['cotterly-android'],
  have: '35',
  needed: '36',
  state: 'out-of-date',
  updateKind: 'command',
  command: PLATFORM_COMMAND,
  downloadBytes: 65_878_410,
  freeBytes: 120 * 1024 ** 3,
}

/** The same platform update on a Mac with too little free space: held until more is freed. */
export const PLATFORM_DISK_SHORT: MachineToolRow = {
  ...PLATFORM_OUT_OF_DATE,
  freeBytes: 80 * 1024 ** 2,
  spaceShortBytes: 65_878_410 * 3 - 80 * 1024 ** 2,
}

export const JDK_UP_TO_DATE: MachineToolRow = {
  toolId: 'jdk',
  name: 'JDK',
  why: 'Runs Gradle',
  usedBy: ['cotterly-android'],
  have: '21.0.6',
  state: 'up-to-date',
}

export const XCODE_UP_TO_DATE: MachineToolRow = {
  ...XCODE_REQUIRED,
  have: '27.0',
  needed: undefined,
  state: 'up-to-date',
  requiredBy: undefined,
  requiredFrom: undefined,
  updateKind: undefined,
}

export const RUNTIME_UP_TO_DATE: MachineToolRow = {
  ...RUNTIME_COMES_WITH,
  have: '27.0',
  needed: undefined,
  state: 'up-to-date',
  comesWith: undefined,
}

export const PLATFORM_UP_TO_DATE: MachineToolRow = {
  ...PLATFORM_OUT_OF_DATE,
  have: '36',
  needed: undefined,
  state: 'up-to-date',
  updateKind: undefined,
  command: undefined,
  downloadBytes: undefined,
  freeBytes: undefined,
}

export const XCODE_NOT_INSTALLED: MachineToolRow = {
  toolId: 'xcode',
  name: 'Xcode',
  why: 'Builds and tests the app',
  usedBy: ['cotterly-ios'],
  state: 'not-installed',
  updateKind: 'app-store',
}

export const PLATFORM_NOT_INSTALLED: MachineToolRow = {
  ...PLATFORM_OUT_OF_DATE,
  have: undefined,
  state: 'not-installed',
}

export const JDK_NOT_INSTALLED: MachineToolRow = {
  toolId: 'jdk',
  name: 'JDK',
  why: 'Runs Gradle',
  usedBy: ['cotterly-android'],
  state: 'not-installed',
  hint: 'Install Android Studio, or a JDK (e.g. brew install --cask temurin).',
}

const BASE_UPDATE: MachineToolUpdate = {
  id: 'update-xcode',
  toolId: 'xcode',
  name: 'Xcode',
  owner: { kind: 'project', projectId: 'cotterly-ios' },
  projectIds: ['cotterly-ios'],
  kind: 'app-store',
  from: '26.2',
  to: '27',
  storeUrl: 'macappstore://apps.apple.com/app/id497799835',
  storeName: 'App Store',
  status: 'waiting-for-you',
  askedBy: 'person',
  startedAt: 1_797_900_000_000,
  updatedAt: 1_797_900_000_000,
}

export const XCODE_WAITING: MachineToolUpdate = BASE_UPDATE

export const XCODE_CHECKING: MachineToolUpdate = {
  ...BASE_UPDATE,
  status: 'checking',
  found: '27.0',
}

export const XCODE_DONE: MachineToolUpdate = {
  ...BASE_UPDATE,
  status: 'done',
  found: '27.0',
  endedAt: 1_797_900_900_000,
  checks: [
    {
      projectId: 'cotterly-ios',
      check: 'build',
      label: 'Build',
      status: 'passed',
      summary: 'Build passed',
    },
    {
      projectId: 'cotterly-ios',
      check: 'test',
      label: 'Unit tests',
      status: 'passed',
      summary: '214 passed',
    },
  ],
}

export const XCODE_DONE_NO_CHECKS: MachineToolUpdate = { ...XCODE_DONE, checks: [] }

export const PLATFORM_UPDATING: MachineToolUpdate = {
  ...BASE_UPDATE,
  id: 'update-platform',
  toolId: 'androidSdkPlatform',
  name: 'Android SDK platform',
  owner: { kind: 'project', projectId: 'cotterly-android' },
  projectIds: ['cotterly-android'],
  kind: 'command',
  from: '35',
  to: '36',
  storeUrl: undefined,
  storeName: undefined,
  command: PLATFORM_COMMAND,
  status: 'updating',
  percent: 42,
  lastLine: '[=========                ] 42% Downloading platform-36_r01.zip...',
}

export const PLATFORM_FAILED: MachineToolUpdate = {
  ...PLATFORM_UPDATING,
  status: 'failed',
  percent: undefined,
  lastLine: undefined,
  error:
    'Warning: License for package Android SDK Platform 36 not accepted.\nAccept it in Android Studio (Settings → Android SDK), then try again.',
}

/** One state of the Tools tab, the same on web and native. */
export interface MachineToolsTabState {
  id: string
  title: string
  description: string
  rows: MachineToolRow[] | undefined
  updates?: Record<string, MachineToolUpdate>
  owner?: 'project' | 'group'
  loadError?: string
}

/** One step of an update's dialog, the same on web and native. */
export interface MachineToolUpdateState {
  id: string
  title: string
  description: string
  row: MachineToolRow
  update?: MachineToolUpdate
}

const ALL_STATES: MachineToolRow[] = [
  XCODE_REQUIRED,
  RUNTIME_COMES_WITH,
  PLATFORM_OUT_OF_DATE,
  JDK_UP_TO_DATE,
]

export const MACHINE_TOOLS_TAB_STATES: readonly MachineToolsTabState[] = [
  {
    id: 'required-by-apple',
    title: 'Required by Apple',
    description:
      'Apple’s ITMS-90725 warning in the last upload asked for Xcode 27 from April 2027: Xcode is “Required by Apple” with Update Xcode, its simulator runtime “Comes with Xcode”, an Android platform is out of date, the JDK is fine.',
    rows: ALL_STATES,
  },
  {
    id: 'up-to-date',
    title: 'Everything up to date',
    description: 'Just what this Mac has; no buttons.',
    rows: [XCODE_UP_TO_DATE, RUNTIME_UP_TO_DATE, PLATFORM_UP_TO_DATE, JDK_UP_TO_DATE],
  },
  {
    id: 'not-installed',
    title: 'Not installed',
    description:
      'Xcode installs from the App Store; the Android platform the build compiles against installs with sdkmanager; a missing JDK says what to do instead of a button.',
    rows: [XCODE_NOT_INSTALLED, PLATFORM_NOT_INSTALLED, JDK_NOT_INSTALLED],
  },
  {
    id: 'group',
    title: 'On a group',
    description: 'Every member project’s tools on one list, each with the projects that use it.',
    rows: ALL_STATES,
    owner: 'group',
  },
  {
    id: 'updating',
    title: 'Updates going',
    description:
      'An update going shows on its row: Waiting for you (App Store), Updating with how far, Checking while the checks run again. Open shows its dialog.',
    rows: ALL_STATES,
    updates: { xcode: XCODE_WAITING, androidSdkPlatform: PLATFORM_UPDATING },
  },
  {
    id: 'checking',
    title: 'Checks running again',
    description: 'The new Xcode was found; the checks that use it run again.',
    rows: [XCODE_REQUIRED, RUNTIME_COMES_WITH],
    updates: { xcode: XCODE_CHECKING },
  },
  {
    id: 'failed',
    title: 'Update failed',
    description: 'The row says so until it is tried again from its button.',
    rows: [PLATFORM_OUT_OF_DATE],
    updates: { androidSdkPlatform: PLATFORM_FAILED },
  },
  {
    id: 'loading',
    title: 'Checking this Mac',
    description: 'Before the probes answer.',
    rows: undefined,
  },
  {
    id: 'load-failed',
    title: 'Could not read',
    description: 'With Try again.',
    rows: undefined,
    loadError: MACHINE_TOOLS_SETTINGS.loadFailed,
  },
  {
    id: 'empty',
    title: 'Nothing needed',
    description: 'A project whose checks and deployments need no tool Overseer checks.',
    rows: [],
  },
]

export const MACHINE_TOOL_UPDATE_STATES: readonly MachineToolUpdateState[] = [
  {
    id: 'confirm-app-store',
    title: '1 · Confirm (App Store)',
    description: 'Cancel / Open the App Store. No download size: the App Store shows it.',
    row: XCODE_REQUIRED,
  },
  {
    id: 'confirm-command',
    title: '1 · Confirm (sdkmanager)',
    description: `The exact command, ${PLATFORM_COMMAND}, and the download against the free disk.`,
    row: PLATFORM_OUT_OF_DATE,
  },
  {
    id: 'confirm-disk-short',
    title: '1 · Confirm, too little disk',
    description:
      'The download unpacks into more than this Mac has free: Install is held, with how much more to free.',
    row: PLATFORM_DISK_SHORT,
  },
  {
    id: 'waiting',
    title: '2 · Waiting for you',
    description: 'The App Store page is open; Overseer watches for the new version.',
    row: XCODE_REQUIRED,
    update: XCODE_WAITING,
  },
  {
    id: 'updating',
    title: '2 · Installing',
    description: 'An sdkmanager install with how far it is and its last line.',
    row: PLATFORM_OUT_OF_DATE,
    update: PLATFORM_UPDATING,
  },
  {
    id: 'checking',
    title: '2 · Checks running again',
    description: 'Xcode 27.0 found.',
    row: XCODE_REQUIRED,
    update: XCODE_CHECKING,
  },
  {
    id: 'done',
    title: '3 · Done',
    description: 'The new version and the checks that ran again with their result.',
    row: XCODE_UP_TO_DATE,
    update: XCODE_DONE,
  },
  {
    id: 'done-no-checks',
    title: '3 · Done, no checks',
    description: 'No check of the project uses the tool.',
    row: XCODE_UP_TO_DATE,
    update: XCODE_DONE_NO_CHECKS,
  },
  {
    id: 'failed',
    title: 'Failed',
    description: 'Why, with Try again.',
    row: PLATFORM_OUT_OF_DATE,
    update: PLATFORM_FAILED,
  },
]
