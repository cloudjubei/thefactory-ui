import type { ShortcutsConfig } from '../types/settings'

/** Each customisable shortcut's label, as Settings, the command menu and the shortcuts help show it. */
export const SHORTCUT_LABELS: Readonly<Record<keyof ShortcutsConfig, string>> = {
  commandMenu: 'Command Menu',
  newStory: 'New Story',
  help: 'Help Menu',
  reportIssue: 'Report an issue',
}

/** The shortcuts in the order Settings lists them. */
export const SHORTCUT_KEYS: readonly (keyof ShortcutsConfig)[] = [
  'commandMenu',
  'newStory',
  'help',
  'reportIssue',
]

/** Marks a field taking a new combo in Settings: no shortcut fires while it has the focus. */
export const SHORTCUT_CAPTURE_ATTRIBUTE = 'data-shortcut-capture'
