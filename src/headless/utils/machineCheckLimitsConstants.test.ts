import { describe, expect, it } from 'vitest'

import {
  MACHINE_CHECK_LIMIT_KEYS,
  MACHINE_CHECK_LIMIT_RULES,
  MACHINE_CHECK_LIMIT_SOURCE_TEXT,
  MACHINE_CHECK_LIMITS_COPY,
} from './machineCheckLimitsConstants'

const everyText = (): string[] => [
  ...Object.values(MACHINE_CHECK_LIMIT_RULES).flatMap((rule) => [rule.label, rule.what]),
  ...Object.values(MACHINE_CHECK_LIMIT_SOURCE_TEXT),
  ...Object.values(MACHINE_CHECK_LIMITS_COPY).map((copy) =>
    typeof copy === 'function' ? copy('x', 'y') : copy,
  ),
]

describe('machine check limits copy', () => {
  it('lists each of the six limits once, each with a rule', () => {
    expect(new Set(MACHINE_CHECK_LIMIT_KEYS).size).toBe(6)
    expect(Object.keys(MACHINE_CHECK_LIMIT_RULES).sort()).toEqual(
      [...MACHINE_CHECK_LIMIT_KEYS].sort(),
    )
  })

  it('keeps labels short', () => {
    for (const rule of Object.values(MACHINE_CHECK_LIMIT_RULES)) {
      expect(rule.label.split(' ').length).toBeLessThanOrEqual(4)
    }
  })

  it('stays in plain words', () => {
    for (const text of everyText()) {
      expect(text).not.toMatch(/\bland(ed|ing|s)?\b/i)
      expect(text).not.toMatch(/\bslot/i)
    }
  })

  it('names what failed and why when a save is refused', () => {
    expect(MACHINE_CHECK_LIMITS_COPY.saveFailed('Test memory', 'too big')).toBe(
      'Test memory: not saved. too big',
    )
    expect(MACHINE_CHECK_LIMITS_COPY.defaultIs('2')).toBe('default 2')
  })
})
