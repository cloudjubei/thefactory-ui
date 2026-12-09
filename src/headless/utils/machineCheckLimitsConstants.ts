import type {
  MachineCheckLimitKey,
  MachineCheckLimitRule,
  MachineCheckLimitSource,
} from './machineCheckLimitsTypes'

/** One minute, in milliseconds. The longest wait is entered in minutes and stored in milliseconds. */
export const MACHINE_CHECK_LIMIT_MINUTE_MS = 60_000

/** The limits in the order the section lists them. */
export const MACHINE_CHECK_LIMIT_KEYS: readonly MachineCheckLimitKey[] = [
  'heavyAtOnce',
  'testMemoryMb',
  'loadPerCore',
  'loadWaitMaxMs',
  'timeLimitFactor',
  'learnedLimitCapFactor',
]

export const MACHINE_CHECK_LIMIT_RULES: Record<MachineCheckLimitKey, MachineCheckLimitRule> = {
  heavyAtOnce: {
    label: 'Heavy checks at once',
    unit: '',
    suffix: '',
    what: 'How many builds, type checks and whole test suites run at the same time, across all projects.',
    scale: 1,
    whole: true,
    min: 1,
    minAllowed: true,
  },
  testMemoryMb: {
    label: 'Test memory',
    unit: 'MB',
    suffix: ' MB',
    what: 'The memory all test runs on this machine share.',
    scale: 1,
    whole: true,
    min: 1,
    minAllowed: true,
  },
  loadPerCore: {
    label: 'Busy machine',
    unit: '× cores',
    suffix: ' × cores',
    what: 'Heavy checks wait while the machine’s load is at or above this many times its cores.',
    scale: 1,
    whole: false,
    min: 0,
    minAllowed: false,
  },
  loadWaitMaxMs: {
    label: 'Longest wait',
    unit: 'minutes',
    suffix: ' min',
    what: 'How long a check waits for a busy machine before it runs anyway. 0 never waits.',
    scale: MACHINE_CHECK_LIMIT_MINUTE_MS,
    whole: false,
    min: 0,
    minAllowed: true,
  },
  timeLimitFactor: {
    label: 'Time limits',
    unit: '×',
    suffix: '×',
    what: 'Every check’s time limit is multiplied by this, limits a project sets included.',
    scale: 1,
    whole: false,
    min: 0,
    minAllowed: false,
  },
  learnedLimitCapFactor: {
    label: 'Learned limits',
    unit: '×',
    suffix: '×',
    what: 'A time limit learned from past checks stays within this many times its kind’s default.',
    scale: 1,
    whole: false,
    min: 1,
    minAllowed: true,
  },
}

export const MACHINE_CHECK_LIMIT_SOURCE_TEXT: Record<MachineCheckLimitSource, string> = {
  saved: 'Yours',
  env: 'From the server’s environment',
  default: 'Default',
}

export const MACHINE_CHECK_LIMITS_COPY = {
  title: 'Checks on this machine',
  lead: 'How many checks run at once on this computer, how long they wait for it and how long they may take. These apply to every project.',
  loading: 'Loading…',
  save: 'Save',
  reset: 'Clear mine',
  defaultIs: (value: string) => `default ${value}`,
  empty: 'Enter a value, or use the default.',
  notANumber: 'Enter a number.',
  wholeAtLeast: (min: string) => `Enter a whole number of ${min} or more.`,
  atLeast: (min: string) => `Enter a number of ${min} or more.`,
  above: (min: string) => `Enter a number above ${min}.`,
  readFailed: 'Could not read the check limits.',
  saveFailed: (label: string, why: string) => `${label}: not saved. ${why}`,
  saveFailedWhy: 'Try again.',
} as const
