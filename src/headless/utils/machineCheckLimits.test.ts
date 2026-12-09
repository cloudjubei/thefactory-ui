import { describe, expect, it } from 'vitest'

import {
  machineCheckLimitsAfterReset,
  machineCheckLimitsAfterSave,
  machineCheckLimitSourceText,
  machineCheckLimitsView,
  machineCheckLimitText,
  machineCheckLimitValueText,
  parseMachineCheckLimit,
} from './machineCheckLimits'
import {
  MACHINE_CHECK_LIMIT_KEYS,
  MACHINE_CHECK_LIMIT_MINUTE_MS,
  MACHINE_CHECK_LIMITS_COPY,
} from './machineCheckLimitsConstants'
import type { MachineCheckLimits, MachineCheckLimitsState } from './machineCheckLimitsTypes'

const DEFAULTS: MachineCheckLimits = {
  heavyAtOnce: { value: 2, default: 2, source: 'default' },
  testMemoryMb: { value: 6144, default: 6144, source: 'default' },
  loadPerCore: { value: 1.5, default: 1.5, source: 'default' },
  loadWaitMaxMs: { value: 600_000, default: 600_000, source: 'default' },
  timeLimitFactor: { value: 1, default: 1, source: 'default' },
  learnedLimitCapFactor: { value: 3, default: 3, source: 'default' },
}

const MIXED: MachineCheckLimits = {
  ...DEFAULTS,
  heavyAtOnce: { value: 4, default: 2, source: 'saved' },
  loadWaitMaxMs: { value: 90_000, default: 600_000, source: 'env' },
  timeLimitFactor: { value: 1.25, default: 1, source: 'saved' },
}

const state = (patch: Partial<MachineCheckLimitsState> = {}): MachineCheckLimitsState => ({
  limits: DEFAULTS,
  loading: false,
  readError: null,
  saveError: null,
  drafts: {},
  saving: {},
  ...patch,
})

describe('machineCheckLimitText', () => {
  it('shows a count or a factor as it is, at most two decimals', () => {
    expect(machineCheckLimitText('heavyAtOnce', 3)).toBe('3')
    expect(machineCheckLimitText('loadPerCore', 1.333333)).toBe('1.33')
  })

  it('shows the longest wait in minutes', () => {
    expect(machineCheckLimitText('loadWaitMaxMs', 90_000)).toBe('1.5')
    expect(machineCheckLimitText('loadWaitMaxMs', 0)).toBe('0')
  })
})

describe('machineCheckLimitValueText', () => {
  it('adds each limit’s unit', () => {
    expect(machineCheckLimitValueText('heavyAtOnce', 2)).toBe('2')
    expect(machineCheckLimitValueText('testMemoryMb', 4096)).toBe('4096 MB')
    expect(machineCheckLimitValueText('loadPerCore', 1.5)).toBe('1.5 × cores')
    expect(machineCheckLimitValueText('loadWaitMaxMs', 600_000)).toBe('10 min')
    expect(machineCheckLimitValueText('timeLimitFactor', 2)).toBe('2×')
    expect(machineCheckLimitValueText('learnedLimitCapFactor', 3)).toBe('3×')
  })
})

describe('machineCheckLimitSourceText', () => {
  it('says a default value is the default, without repeating it', () => {
    expect(machineCheckLimitSourceText('heavyAtOnce', DEFAULTS)).toBe('Default')
  })

  it('names a saved or environment value and the default it replaces', () => {
    expect(machineCheckLimitSourceText('heavyAtOnce', MIXED)).toBe('Yours · default 2')
    expect(machineCheckLimitSourceText('loadWaitMaxMs', MIXED)).toBe(
      'From the server’s environment · default 10 min',
    )
  })
})

describe('parseMachineCheckLimit', () => {
  it('asks for a value when nothing is typed', () => {
    expect(parseMachineCheckLimit('testMemoryMb', '  ')).toEqual({
      error: MACHINE_CHECK_LIMITS_COPY.empty,
    })
  })

  it('asks for a number when the text is not one', () => {
    expect(parseMachineCheckLimit('loadPerCore', 'lots')).toEqual({
      error: MACHINE_CHECK_LIMITS_COPY.notANumber,
    })
  })

  it('takes whole counts of at least one only', () => {
    expect(parseMachineCheckLimit('heavyAtOnce', '3')).toEqual({ value: 3 })
    expect(parseMachineCheckLimit('heavyAtOnce', '1')).toEqual({ value: 1 })
    expect(parseMachineCheckLimit('heavyAtOnce', '0')).toEqual({
      error: 'Enter a whole number of 1 or more.',
    })
    expect(parseMachineCheckLimit('testMemoryMb', '1.5')).toEqual({
      error: 'Enter a whole number of 1 or more.',
    })
  })

  it('reads a comma in a whole number as a thousands separator only', () => {
    expect(parseMachineCheckLimit('testMemoryMb', '16,000')).toEqual({ value: 16000 })
    expect(parseMachineCheckLimit('testMemoryMb', ' 1,048,576 ')).toEqual({ value: 1048576 })
    expect(parseMachineCheckLimit('heavyAtOnce', '1,000')).toEqual({ value: 1000 })
    expect(parseMachineCheckLimit('testMemoryMb', '6,5')).toEqual({
      error: MACHINE_CHECK_LIMITS_COPY.notANumber,
    })
    expect(parseMachineCheckLimit('testMemoryMb', '16,00')).toEqual({
      error: MACHINE_CHECK_LIMITS_COPY.notANumber,
    })
    expect(parseMachineCheckLimit('heavyAtOnce', ',')).toEqual({
      error: MACHINE_CHECK_LIMITS_COPY.notANumber,
    })
  })

  it('takes a load or a time scale above zero, fractions and a decimal comma included', () => {
    expect(parseMachineCheckLimit('loadPerCore', '0,75')).toEqual({ value: 0.75 })
    expect(parseMachineCheckLimit('timeLimitFactor', ' 1,5 ')).toEqual({ value: 1.5 })
    expect(parseMachineCheckLimit('loadWaitMaxMs', '1,5')).toEqual({
      value: 1.5 * MACHINE_CHECK_LIMIT_MINUTE_MS,
    })
    expect(parseMachineCheckLimit('timeLimitFactor', '0')).toEqual({
      error: 'Enter a number above 0.',
    })
  })

  it('takes a learned limit cap of one or more', () => {
    expect(parseMachineCheckLimit('learnedLimitCapFactor', '1')).toEqual({ value: 1 })
    expect(parseMachineCheckLimit('learnedLimitCapFactor', '0.9')).toEqual({
      error: 'Enter a number of 1 or more.',
    })
  })

  it('reads the longest wait in minutes and saves whole milliseconds, zero allowed', () => {
    expect(parseMachineCheckLimit('loadWaitMaxMs', '2.5')).toEqual({
      value: 2.5 * MACHINE_CHECK_LIMIT_MINUTE_MS,
    })
    expect(parseMachineCheckLimit('loadWaitMaxMs', '0.00001')).toEqual({ value: 1 })
    expect(parseMachineCheckLimit('loadWaitMaxMs', '0')).toEqual({ value: 0 })
    expect(parseMachineCheckLimit('loadWaitMaxMs', '-1')).toEqual({
      error: 'Enter a number of 0 or more.',
    })
  })
})

describe('machineCheckLimitsAfterSave / machineCheckLimitsAfterReset', () => {
  it('shows a saved value as yours at once, leaving the other limits be', () => {
    const next = machineCheckLimitsAfterSave(DEFAULTS, 'testMemoryMb', 8192)
    expect(next.testMemoryMb).toEqual({ value: 8192, default: 6144, source: 'saved' })
    expect(next.heavyAtOnce).toBe(DEFAULTS.heavyAtOnce)
  })

  it('shows a dropped value as the default at once', () => {
    const next = machineCheckLimitsAfterReset(MIXED, 'timeLimitFactor')
    expect(next.timeLimitFactor).toEqual({ value: 1, default: 1, source: 'default' })
    expect(next.heavyAtOnce).toBe(MIXED.heavyAtOnce)
  })
})

describe('machineCheckLimitsView', () => {
  it('has no rows until the limits are read', () => {
    expect(
      machineCheckLimitsView(state({ limits: null, loading: true, readError: 'down' })),
    ).toEqual({ rows: [], loading: true, readError: 'down', saveError: null })
  })

  it('lists every limit in order, as it stands, with nothing to save', () => {
    const { rows } = machineCheckLimitsView(state())
    expect(rows.map((row) => row.key)).toEqual(MACHINE_CHECK_LIMIT_KEYS)
    expect(rows[3]).toEqual({
      key: 'loadWaitMaxMs',
      label: 'Longest wait',
      fieldLabel: 'Longest wait (minutes)',
      what: 'How long a check waits for a busy machine before it runs anyway. 0 never waits.',
      text: '10',
      valueText: '10 min',
      source: 'default',
      sourceText: 'Default',
      dirty: false,
      saving: false,
      canSave: false,
      canReset: false,
    })
    expect(rows[0]?.fieldLabel).toBe('Heavy checks at once')
  })

  it('offers the default back for a saved value only', () => {
    const { rows } = machineCheckLimitsView(state({ limits: MIXED }))
    expect(rows.filter((row) => row.canReset).map((row) => row.key)).toEqual([
      'heavyAtOnce',
      'timeLimitFactor',
    ])
  })

  it('lets a typed, different, valid value be saved', () => {
    const { rows } = machineCheckLimitsView(state({ drafts: { testMemoryMb: '8192' } }))
    expect(rows[1]).toMatchObject({ text: '8192', dirty: true, canSave: true })
    expect(rows[1]).not.toHaveProperty('error')
  })

  it('says why a typed value cannot be saved', () => {
    const { rows } = machineCheckLimitsView(state({ drafts: { heavyAtOnce: '0' } }))
    expect(rows[0]).toMatchObject({
      text: '0',
      error: 'Enter a whole number of 1 or more.',
      dirty: false,
      canSave: false,
    })
  })

  it('has nothing to save when the typed value is the one in effect', () => {
    const { rows } = machineCheckLimitsView(state({ drafts: { loadWaitMaxMs: '10.0' } }))
    expect(rows[3]).toMatchObject({ text: '10.0', dirty: false, canSave: false })
  })

  it('holds a limit while it saves: no second save, no reset', () => {
    const { rows } = machineCheckLimitsView(
      state({
        limits: MIXED,
        saving: { heavyAtOnce: true },
        drafts: { heavyAtOnce: '6' },
        saveError: 'refused',
      }),
    )
    expect(rows[0]).toMatchObject({ saving: true, dirty: true, canSave: false, canReset: false })
    expect(machineCheckLimitsView(state({ saveError: 'refused' })).saveError).toBe('refused')
  })
})
