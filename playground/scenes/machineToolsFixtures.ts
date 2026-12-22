import type { MachineToolRow, MachineToolUpdate } from 'thefactory-tools/types'

/** Xcode as Apple's ITMS-90725 warning left it: 26.2 here, Xcode 27 required from April 2027. */
export const XCODE_REQUIRED: MachineToolRow = {
  toolId: 'xcode',
  name: 'Xcode',
  why: 'Builds and uploads to App Store Connect',
  usedBy: ['covision-ios'],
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
  usedBy: ['covision-ios'],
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
  usedBy: ['covision-android'],
  have: '35',
  needed: '36',
  state: 'out-of-date',
  updateKind: 'command',
  command: PLATFORM_COMMAND,
}

export const JDK_UP_TO_DATE: MachineToolRow = {
  toolId: 'jdk',
  name: 'JDK',
  why: 'Runs Gradle',
  usedBy: ['covision-android'],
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
}

export const XCODE_NOT_INSTALLED: MachineToolRow = {
  toolId: 'xcode',
  name: 'Xcode',
  why: 'Builds and tests the app',
  usedBy: ['covision-ios'],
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
  usedBy: ['covision-android'],
  state: 'not-installed',
  hint: 'Install Android Studio, or a JDK (e.g. brew install --cask temurin).',
}

const BASE_UPDATE: MachineToolUpdate = {
  id: 'update-xcode',
  toolId: 'xcode',
  name: 'Xcode',
  owner: { kind: 'project', projectId: 'covision-ios' },
  projectIds: ['covision-ios'],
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
      projectId: 'covision-ios',
      check: 'build',
      label: 'Build',
      status: 'passed',
      summary: 'Build passed',
    },
    {
      projectId: 'covision-ios',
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
  owner: { kind: 'project', projectId: 'covision-android' },
  projectIds: ['covision-android'],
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
