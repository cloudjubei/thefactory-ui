import { DEFAULT_SHORTCUTS } from '../../src/headless/types/settings'
import ShortcutsSettings from '../../src/web/compound/settings/ShortcutsSettings'
import type { Scene } from '../showcase/types'

const noop = () => {}

export const SHORTCUTS_SETTINGS_SCENES: Scene[] = [
  {
    id: 'shortcuts-settings',
    title: 'Keyboard shortcuts',
    component: 'ShortcutsSettings',
    group: 'Settings',
    description:
      'Settings › Keyboard Shortcuts on web and desktop: one field per shortcut takes the combo pressed in it, and no shortcut fires while it has the focus. Report an issue is on Mod+Alt+Shift+F by default (⌘⌥⇧F on a Mac) and fires in text fields too; Option is read by the key’s place, so the combo is stored as F, not the character Option types.',
    states: [
      {
        id: 'defaults',
        title: 'Defaults',
        description: 'Every shortcut on its default, Report an issue on Mod+Alt+Shift+F.',
        render: () => (
          <ShortcutsSettings shortcuts={DEFAULT_SHORTCUTS} onChange={noop} onReset={noop} />
        ),
      },
      {
        id: 'rebound',
        title: 'Report an issue rebound',
        description: 'The person moved Report an issue to Mod+Shift+R.',
        render: () => (
          <ShortcutsSettings
            shortcuts={{ ...DEFAULT_SHORTCUTS, reportIssue: 'Mod+Shift+R' }}
            onChange={noop}
            onReset={noop}
          />
        ),
      },
    ],
  },
]
