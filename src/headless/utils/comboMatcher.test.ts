import { describe, expect, it } from 'vitest'
import { comboMatches, comboOfKeyEvent, prettyCombo, shortcutMayFire } from './comboMatcher'

const ev = (over: Partial<KeyboardEvent>): KeyboardEvent =>
  ({
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    key: '',
    ...over,
  }) as KeyboardEvent

describe('comboMatches', () => {
  it('matches Mod+K with meta on darwin', () => {
    expect(comboMatches('Mod+K', ev({ metaKey: true, key: 'k' }), 'meta')).toBe(true)
  })

  it('matches Mod+K with ctrl on linux', () => {
    expect(comboMatches('Mod+K', ev({ ctrlKey: true, key: 'K' }), 'ctrl')).toBe(true)
  })

  it('rejects when modifier missing', () => {
    expect(comboMatches('Mod+K', ev({ key: 'k' }), 'meta')).toBe(false)
  })

  it('rejects extra modifier requirements not satisfied', () => {
    expect(comboMatches('Mod+Shift+F', ev({ metaKey: true, key: 'f' }), 'meta')).toBe(false)
    expect(
      comboMatches('Mod+Shift+F', ev({ metaKey: true, shiftKey: true, key: 'f' }), 'meta'),
    ).toBe(true)
  })

  it('matches single-key combos like /', () => {
    expect(comboMatches('Mod+/', ev({ metaKey: true, key: '/' }), 'meta')).toBe(true)
  })

  it('case-insensitive for single-letter base', () => {
    expect(comboMatches('Mod+N', ev({ metaKey: true, key: 'n' }), 'meta')).toBe(true)
    expect(comboMatches('Mod+N', ev({ metaKey: true, key: 'N' }), 'meta')).toBe(true)
  })
})

describe('comboMatches with Alt / Option', () => {
  it('matches the key by its place when Option on a Mac types another character', () => {
    expect(
      comboMatches(
        'Mod+Alt+Shift+F',
        ev({ metaKey: true, altKey: true, shiftKey: true, key: 'Ï', code: 'KeyF' }),
        'meta',
      ),
    ).toBe(true)
    expect(
      comboMatches(
        'Mod+Alt+7',
        ev({ ctrlKey: true, altKey: true, key: '¶', code: 'Digit7' }),
        'ctrl',
      ),
    ).toBe(true)
  })

  it('does not match another key in the same place', () => {
    expect(
      comboMatches(
        'Mod+Alt+Shift+F',
        ev({ metaKey: true, altKey: true, shiftKey: true, key: 'Ï', code: 'KeyG' }),
        'meta',
      ),
    ).toBe(false)
  })

  it('needs Alt held when the combo has it, and not held when it does not', () => {
    expect(
      comboMatches(
        'Mod+Alt+Shift+F',
        ev({ metaKey: true, shiftKey: true, key: 'f', code: 'KeyF' }),
        'meta',
      ),
    ).toBe(false)
    expect(
      comboMatches(
        'Mod+Shift+F',
        ev({ metaKey: true, altKey: true, shiftKey: true, key: 'Ï', code: 'KeyF' }),
        'meta',
      ),
    ).toBe(false)
  })
})

describe('comboOfKeyEvent', () => {
  it('writes a pressed combo as Settings stores it, Mod first', () => {
    expect(comboOfKeyEvent(ev({ metaKey: true, key: 'k', code: 'KeyK' }))).toBe('Mod+K')
    expect(comboOfKeyEvent(ev({ ctrlKey: true, shiftKey: true, key: '/', code: 'Slash' }))).toBe(
      'Mod+Shift+/',
    )
    expect(comboOfKeyEvent(ev({ key: 'Escape', code: 'Escape' }))).toBe('Escape')
  })

  it('names the key, not what Option typed, with Alt held', () => {
    expect(
      comboOfKeyEvent(ev({ metaKey: true, altKey: true, shiftKey: true, key: 'Ï', code: 'KeyF' })),
    ).toBe('Mod+Alt+Shift+F')
    expect(comboOfKeyEvent(ev({ altKey: true, key: '¡', code: 'Digit1' }))).toBe('Alt+1')
  })

  it('is empty while only modifiers are down', () => {
    expect(comboOfKeyEvent(ev({ metaKey: true, key: 'Meta', code: 'MetaLeft' }))).toBe('')
    expect(comboOfKeyEvent(ev({ key: 'Shift', code: 'ShiftLeft' }))).toBe('')
  })
})

describe('prettyCombo', () => {
  it('renders ⌘ on meta preference', () => {
    expect(prettyCombo('Mod+K', 'meta')).toBe('⌘+K')
    expect(prettyCombo('Mod+Shift+F', 'meta')).toBe('⌘+Shift+F')
  })

  it('renders Option as ⌥ on meta preference and Alt otherwise', () => {
    expect(prettyCombo('Mod+Alt+Shift+F', 'meta')).toBe('⌘+⌥+Shift+F')
    expect(prettyCombo('Mod+Alt+Shift+F', 'ctrl')).toBe('Ctrl+Alt+Shift+F')
  })

  it('renders Ctrl on ctrl preference', () => {
    expect(prettyCombo('Mod+K', 'ctrl')).toBe('Ctrl+K')
  })

  it('renders empty for empty input', () => {
    expect(prettyCombo('', 'meta')).toBe('')
  })
})

describe('shortcutMayFire', () => {
  const where = (over: Partial<Parameters<typeof shortcutMayFire>[0]> = {}) => ({
    editable: false,
    capturing: false,
    modified: false,
    firesInEditable: false,
    ...over,
  })

  it('fires anywhere outside a text field', () => {
    expect(shortcutMayFire(where())).toBe(true)
  })

  it('in a text field, fires only with a modifier held', () => {
    expect(shortcutMayFire(where({ editable: true }))).toBe(false)
    expect(shortcutMayFire(where({ editable: true, modified: true }))).toBe(true)
  })

  it('fires in a text field without a modifier when the shortcut says so', () => {
    expect(shortcutMayFire(where({ editable: true, firesInEditable: true }))).toBe(true)
  })

  it('never fires while Settings takes a new combo', () => {
    expect(shortcutMayFire(where({ capturing: true, modified: true, firesInEditable: true }))).toBe(
      false,
    )
  })
})
