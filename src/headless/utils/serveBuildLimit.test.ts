import { describe, expect, it } from 'vitest'

import {
  SERVE_BUILD_LIMIT_COPY,
  SERVE_BUILD_LIMIT_DEFAULT_MS,
  SERVE_BUILD_LIMIT_MINUTE_MS,
} from './serveBuildLimitConstants'
import {
  readServeBuildLimitInherited,
  readServeBuildTimeoutMs,
  serveBuildLimitField,
  serveBuildLimitMinutesText,
  serveBuildTimeoutMsToSave,
} from './serveBuildLimit'

const FORTY_FIVE_MS = 45 * SERVE_BUILD_LIMIT_MINUTE_MS

describe('readServeBuildTimeoutMs', () => {
  it('reads the limit the serve settings hold, a positive whole number of milliseconds', () => {
    expect(readServeBuildTimeoutMs({ buildTimeoutMs: FORTY_FIVE_MS })).toBe(FORTY_FIVE_MS)
  })

  it('treats no settings, no limit or an unusable one as unset, so the default applies', () => {
    expect(readServeBuildTimeoutMs(undefined)).toBeUndefined()
    expect(readServeBuildTimeoutMs({ buildTimeoutMs: null })).toBeUndefined()
    for (const value of ['45', 0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(readServeBuildTimeoutMs({ buildTimeoutMs: value })).toBeUndefined()
    }
  })
})

describe('serveBuildLimitField', () => {
  it('shows an empty field and the default when the project sets nothing', () => {
    const field = serveBuildLimitField(undefined, undefined)
    expect(field.text).toBe('')
    expect(field.placeholder).toBe('30')
    expect(field.hint).toBe(SERVE_BUILD_LIMIT_COPY.hint('30'))
    expect(field.error).toBeUndefined()
    expect(field.dirty).toBe(false)
    expect(SERVE_BUILD_LIMIT_DEFAULT_MS).toBe(30 * SERVE_BUILD_LIMIT_MINUTE_MS)
  })

  it('shows a stored limit in minutes, and a save of the same number changes nothing', () => {
    expect(serveBuildLimitMinutesText(FORTY_FIVE_MS)).toBe('45')
    expect(serveBuildLimitMinutesText(90_000)).toBe('1.5')
    const shown = serveBuildLimitField(FORTY_FIVE_MS, undefined)
    expect(shown.text).toBe('45')
    expect(shown.dirty).toBe(false)
    expect(serveBuildLimitField(FORTY_FIVE_MS, '45.0').dirty).toBe(false)
  })

  it('marks a different limit ready to save, and refuses one that is not above 0', () => {
    const edited = serveBuildLimitField(FORTY_FIVE_MS, '60')
    expect(edited.dirty).toBe(true)
    expect(edited.error).toBeUndefined()
    const cleared = serveBuildLimitField(FORTY_FIVE_MS, '')
    expect(cleared.dirty).toBe(true)
    expect(cleared.error).toBeUndefined()
    for (const text of ['0', '-2', 'no', '  ']) {
      const field = serveBuildLimitField(undefined, text === '  ' ? '  ' : text)
      if (text.trim() === '') {
        expect(field.error).toBeUndefined()
        expect(field.dirty).toBe(false)
      } else {
        expect(field.error).toBe(SERVE_BUILD_LIMIT_COPY.invalid)
        expect(field.dirty).toBe(false)
      }
    }
  })
})

describe('readServeBuildLimitInherited', () => {
  it('reads what a blank field gives and where it comes from', () => {
    expect(
      readServeBuildLimitInherited({
        buildTimeoutMs: null,
        inherited: { buildTimeoutMs: FORTY_FIVE_MS, source: 'serveStack' },
      }),
    ).toEqual({ ms: FORTY_FIVE_MS, source: 'serveStack' })
    expect(
      readServeBuildLimitInherited({
        inherited: { buildTimeoutMs: FORTY_FIVE_MS, source: 'mainGroup', groupId: 'g1' },
      }),
    ).toEqual({ ms: FORTY_FIVE_MS, source: 'mainGroup', groupId: 'g1' })
  })

  it("keeps a group id only for a main group's limit", () => {
    expect(
      readServeBuildLimitInherited({
        inherited: { buildTimeoutMs: FORTY_FIVE_MS, source: 'default', groupId: 'g1' },
      }),
    ).toEqual({ ms: FORTY_FIVE_MS, source: 'default' })
  })

  it('reads nothing from an answer without a usable one', () => {
    expect(readServeBuildLimitInherited(undefined)).toBeUndefined()
    expect(readServeBuildLimitInherited({ buildTimeoutMs: FORTY_FIVE_MS })).toBeUndefined()
    expect(
      readServeBuildLimitInherited({ inherited: { buildTimeoutMs: 0, source: 'default' } }),
    ).toBeUndefined()
    expect(
      readServeBuildLimitInherited({
        inherited: { buildTimeoutMs: FORTY_FIVE_MS, source: 'project' },
      }),
    ).toBeUndefined()
  })
})

describe('serveBuildLimitField with an inherited limit', () => {
  it("shows the project's serve stack limit while the field is blank", () => {
    const field = serveBuildLimitField(undefined, undefined, {
      ms: 20 * SERVE_BUILD_LIMIT_MINUTE_MS,
      source: 'serveStack',
    })
    expect(field.placeholder).toBe('20')
    expect(field.hint).toBe(SERVE_BUILD_LIMIT_COPY.hintServeStack('20'))
  })

  it('names the main group whose serve stack sets it, and says main group when it is not known', () => {
    const inherited = { ms: 20 * SERVE_BUILD_LIMIT_MINUTE_MS, source: 'mainGroup' as const }
    expect(
      serveBuildLimitField(undefined, undefined, { ...inherited, groupTitle: 'Shop' }).hint,
    ).toBe("Blank uses 20 minutes, from the Shop group's serve stack.")
    expect(serveBuildLimitField(FORTY_FIVE_MS, undefined, inherited).hint).toBe(
      "Blank uses 20 minutes, from its main group's serve stack.",
    )
  })

  it('shows the default copy for the default', () => {
    const field = serveBuildLimitField(undefined, undefined, {
      ms: SERVE_BUILD_LIMIT_DEFAULT_MS,
      source: 'default',
    })
    expect(field.placeholder).toBe('30')
    expect(field.hint).toBe(SERVE_BUILD_LIMIT_COPY.hint('30'))
  })
})

describe('serveBuildTimeoutMsToSave', () => {
  it('saves minutes as milliseconds', () => {
    expect(serveBuildTimeoutMsToSave('45')).toBe(FORTY_FIVE_MS)
  })

  it('saves no limit for a blank field, so the default applies', () => {
    expect(serveBuildTimeoutMsToSave('  ')).toBeNull()
  })

  it('has nothing to save for text that is not a limit', () => {
    expect(serveBuildTimeoutMsToSave('0')).toBeUndefined()
    expect(serveBuildTimeoutMsToSave('no')).toBeUndefined()
  })
})
