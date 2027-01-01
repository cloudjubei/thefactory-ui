import type { MachineToolState, MachineToolUpdateStatus } from 'thefactory-tools/types'
import type { ProcessStatusTone } from './processView'

/** The Tools tab's copy. */
export const MACHINE_TOOLS_SETTINGS = {
  tab: 'Tools',
  title: 'Tools on this Mac',
  leadProject: "What this project's checks and deployments need, and what this Mac has.",
  leadGroup:
    "What this group's projects need for their checks and deployments, and what this Mac has.",
  empty: 'None of the checks or deployments here need a tool Overseer can check.',
  loading: 'Checking this Mac…',
  loadFailed: 'Could not read the tools on this Mac.',
  startFailed: 'Could not start the update.',
  openFailed: 'Could not open the App Store.',
  retry: 'Try again',
  usedBy: 'Used by',
  open: 'Open',
  update: 'Update',
  install: 'Install',
} as const

/** What each state's chip says, the store or tool filled in where it names one. */
export const MACHINE_TOOL_STATE_LABEL: Record<MachineToolState, string> = {
  'up-to-date': 'Up to date',
  'out-of-date': 'Out of date',
  'required-by-store': 'Required by',
  'comes-with': 'Comes with',
  'not-installed': 'Not installed',
}

export const MACHINE_TOOL_STATE_TONE: Record<MachineToolState, ProcessStatusTone> = {
  'up-to-date': 'done',
  'out-of-date': 'on_hold',
  'required-by-store': 'on_hold',
  'comes-with': 'on_hold',
  'not-installed': 'stuck',
}

/** What a row's chip says while its tool updates. */
export const MACHINE_TOOL_UPDATE_CHIP: Record<MachineToolUpdateStatus, string> = {
  'waiting-for-you': 'Waiting for you',
  updating: 'Updating',
  checking: 'Checking',
  done: 'Done',
  failed: 'Update failed',
}

/** The short noun an update button names, where the tool's name is too long for a button. */
export const MACHINE_TOOL_BUTTON_NOUN: Record<string, string> = {
  xcode: 'Xcode',
  androidSdkPlatform: 'platform',
}

/** The update dialog's copy. */
export const MACHINE_TOOL_FLOW = {
  update: 'Update',
  install: 'Install',
  appStoreLines: (name: string) => [
    'The App Store opens on this Mac. Press Update there.',
    'Overseer never asks for your Apple ID or password.',
    `Runs and deployments that need ${name} wait until it finishes.`,
    'The checks run again after.',
  ],
  commandLines: (name: string) => [
    'Overseer runs this on this Mac.',
    `Runs and deployments that need ${name} wait until it finishes.`,
    'The checks run again after.',
  ],
  openStore: 'Open the App Store',
  openStoreAgain: 'Open the App Store again',
  installButton: 'Install',
  cancel: 'Cancel',
  close: 'Close',
  tryAgain: 'Try again',
  waitingChip: 'Waiting for you',
  waitingStatus: 'Press Update in the App Store',
  waitingLine: (name: string, to: string | undefined) =>
    `Overseer watches for ${to ? `${name} ${to}` : `a new ${name}`} and carries on by itself. You can close this.`,
  installing: (name: string, to: string | undefined) => `Installing ${name}${to ? ` ${to}` : ''}`,
  checkingChip: 'Checking',
  checking: (name: string, found: string | undefined) =>
    `${name}${found ? ` ${found}` : ''} found. Running the checks again…`,
  doneChip: 'Done',
  done: (name: string, found: string | undefined) =>
    `${name}${found ? ` ${found}` : ''} is installed`,
  checksRan: (projects: string) => `${projects} checks ran again:`,
  noChecks: 'No checks use it, so none ran again.',
  checksFailed: (error: string) => `The checks could not run again: ${error}`,
  failedChip: 'Failed',
  download: (size: string) => `Download ${size}`,
  free: (size: string) => `${size} free on this Mac`,
  diskSeparator: ' · ',
  diskShort: (size: string) => `Free ${size} more on this Mac to install it.`,
} as const
