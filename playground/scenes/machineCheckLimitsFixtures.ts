import type {
  MachineCheckLimits,
  MachineCheckLimitsState,
} from '../../src/headless/utils/machineCheckLimitsTypes'

const DEFAULTS: MachineCheckLimits = {
  heavyAtOnce: { value: 2, default: 2, source: 'default' },
  testMemoryMb: { value: 6144, default: 6144, source: 'default' },
  loadPerCore: { value: 1.5, default: 1.5, source: 'default' },
  loadWaitMaxMs: { value: 600_000, default: 600_000, source: 'default' },
  timeLimitFactor: { value: 1, default: 1, source: 'default' },
  learnedLimitCapFactor: { value: 3, default: 3, source: 'default' },
}

const SOME_SAVED: MachineCheckLimits = {
  ...DEFAULTS,
  heavyAtOnce: { value: 3, default: 2, source: 'saved' },
  testMemoryMb: { value: 4096, default: 6144, source: 'env' },
  timeLimitFactor: { value: 1.5, default: 1, source: 'saved' },
}

const READ: MachineCheckLimitsState = {
  limits: DEFAULTS,
  loading: false,
  readError: null,
  saveError: null,
  drafts: {},
  saving: {},
}

export type MachineCheckLimitsSceneState = {
  id: string
  title: string
  description: string
  state: MachineCheckLimitsState
}

export const MACHINE_CHECK_LIMITS_STATES: readonly MachineCheckLimitsSceneState[] = [
  {
    id: 'loading',
    title: 'Loading',
    description: 'Before the limits are read: one quiet line, no rows.',
    state: { ...READ, limits: null, loading: true },
  },
  {
    id: 'defaults',
    title: 'All defaults',
    description:
      'Every limit is this machine’s default: each row says Default, Save is off and there is nothing to go back to.',
    state: READ,
  },
  {
    id: 'some-saved',
    title: 'Some saved',
    description:
      'Two limits saved here say Yours with their default beside it and offer Clear mine; Test memory comes from the server’s environment, says so, and has no way back from here because nothing is saved for it.',
    state: { ...READ, limits: SOME_SAVED },
  },
  {
    id: 'typed',
    title: 'Typed',
    description:
      'A new value typed into Longest wait (in minutes): Save turns on. Enter saves too.',
    state: { ...READ, limits: SOME_SAVED, drafts: { loadWaitMaxMs: '5' } },
  },
  {
    id: 'saving',
    title: 'Saving',
    description:
      'Straight after Save: the row already shows the new value as yours while the server answers; only its Save button spins.',
    state: {
      ...READ,
      limits: {
        ...SOME_SAVED,
        loadWaitMaxMs: { value: 300_000, default: 600_000, source: 'saved' },
      },
      saving: { loadWaitMaxMs: true },
    },
  },
  {
    id: 'save-error',
    title: 'Save refused',
    description:
      'The server refused a save: the row is back to what the server holds and one line names the limit and the server’s reason.',
    state: {
      ...READ,
      limits: SOME_SAVED,
      saveError: 'Test memory: not saved. testMemoryMb must be a whole number of at least 1.',
    },
  },
  {
    id: 'invalid-input',
    title: 'Invalid input',
    description:
      'A value the limit cannot take is caught before sending: the field turns red, says what it takes in place of the hint, and Save stays off.',
    state: { ...READ, drafts: { heavyAtOnce: '0', loadPerCore: '-1' } },
  },
  {
    id: 'read-error',
    title: 'Cannot read',
    description: 'The limits could not be read: the reason, and no rows to edit.',
    state: {
      ...READ,
      limits: null,
      readError: 'Could not reach the backend. Check that it is running and reachable.',
    },
  },
]
