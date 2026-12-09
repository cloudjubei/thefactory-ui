/**
 * Pure helpers for parsing keyboard shortcut combos like `"Mod+Shift+K"` into
 * either a predicate against a `KeyboardEvent` or a pretty-printed string.
 *
 * `Mod` resolves to either `meta` (⌘) or `ctrl` based on the
 * `ShortcutsModifier` setting the consumer passes in, so the same combo
 * string works on macOS and Windows/Linux.
 */

import type { ShortcutsModifier } from '../types/settings'

type ComboParts = {
  mod: boolean
  ctrl: boolean
  meta: boolean
  shift: boolean
  alt: boolean
  base: string | null
}

function parseCombo(combo: string): ComboParts {
  const out: ComboParts = {
    mod: false,
    ctrl: false,
    meta: false,
    shift: false,
    alt: false,
    base: null,
  }
  const parts = combo
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean)

  for (const p of parts) {
    const up = p.toLowerCase()
    if (up === 'mod') out.mod = true
    else if (up === 'ctrl' || up === 'control') out.ctrl = true
    else if (up === 'meta' || up === 'cmd' || up === 'command') out.meta = true
    else if (up === 'shift') out.shift = true
    else if (up === 'alt' || up === 'option') out.alt = true
    else out.base = p
  }

  if (!parts.length && combo) out.base = combo
  return out
}

/** What a combo is matched against: a keyboard event's modifiers, key, and the key's place. */
export type ComboKeyEvent = {
  metaKey: boolean
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
  key: string
  code?: string
}

const MODIFIER_KEYS = new Set(['Shift', 'Meta', 'Control', 'Alt', 'AltGraph', 'OS'])

/** The letter or digit a key's place names (`KeyF` → `F`, `Digit7` → `7`), or none. */
function placeCharacter(code: string | undefined): string | null {
  const match = /^(?:Key([A-Z])|Digit([0-9]))$/.exec(code ?? '')
  return match ? (match[1] ?? match[2]) : null
}

export function comboMatches(
  combo: string,
  e: ComboKeyEvent,
  modifier: ShortcutsModifier,
): boolean {
  const need = parseCombo(combo)
  const isMod = modifier === 'meta' ? e.metaKey : e.ctrlKey

  if (need.mod && !isMod) return false
  if (need.ctrl && !e.ctrlKey) return false
  if (need.meta && !e.metaKey) return false
  if (need.shift && !e.shiftKey) return false
  if (need.alt !== e.altKey) return false

  if (!need.base) return false
  if (need.base.length === 1) {
    const base = need.base.toLowerCase()
    if (e.key.toLowerCase() === base) return true
    return e.altKey && placeCharacter(e.code)?.toLowerCase() === base
  }
  return e.key === need.base
}

/**
 * A pressed combo as Settings stores it — `Mod+Alt+Shift+F` — or `''` while
 * only modifiers are down. With Alt (Option) held the key is named by its
 * place, as Option on a Mac types another character.
 */
export function comboOfKeyEvent(e: ComboKeyEvent): string {
  if (MODIFIER_KEYS.has(e.key)) return ''
  const parts: string[] = []
  if (e.metaKey || e.ctrlKey) parts.push('Mod')
  if (e.altKey) parts.push('Alt')
  if (e.shiftKey) parts.push('Shift')
  const place = e.altKey ? placeCharacter(e.code) : null
  if (place) parts.push(place)
  else parts.push(e.key.length === 1 ? e.key.toUpperCase() : e.key)
  return parts.join('+')
}

export function prettyCombo(combo: string, modifier: ShortcutsModifier): string {
  if (!combo) return ''
  const isMacPref = modifier === 'meta'
  const parts = combo
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean)
  return parts
    .map((p) => {
      const up = p.toLowerCase()
      if (up === 'mod') return isMacPref ? '⌘' : 'Ctrl'
      if (up === 'cmd' || up === 'meta' || up === 'command') return '⌘'
      if (up === 'ctrl' || up === 'control') return 'Ctrl'
      if (up === 'shift') return 'Shift'
      if (up === 'alt' || up === 'option') return isMacPref ? '⌥' : 'Alt'
      return p.toUpperCase()
    })
    .join('+')
}

/** Where a key was pressed, for {@link shortcutMayFire}. */
export type ShortcutTarget = {
  /** A text field, text area, select or editable element has the focus. */
  editable: boolean
  /** The focus is on a field taking a new combo in Settings. */
  capturing: boolean
  /** Mod, Ctrl, Alt or Shift is held. */
  modified: boolean
  /** The shortcut fires inside text fields too, modifier or not. */
  firesInEditable: boolean
}

/**
 * Whether a shortcut may fire where the key was pressed: never in a field
 * taking a new combo; in a text field only with a modifier held, unless the
 * shortcut fires there anyway. Pure.
 */
export function shortcutMayFire(target: ShortcutTarget): boolean {
  if (target.capturing) return false
  if (!target.editable) return true
  return target.modified || target.firesInEditable
}
