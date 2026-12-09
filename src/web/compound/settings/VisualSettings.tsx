import {
  useAppSettings,
  AVAILABLE_THEMES,
  CODE_BLOCK_THEMES,
  DEFAULT_APP_SETTINGS,
  type CodeBlockTheme,
  type ShortcutsConfig,
  type ShortcutsModifier,
  type Theme,
} from '../../../headless'
import BadgeSettings from './BadgeSettings'
import ShortcutsSettings from './ShortcutsSettings'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'

const THEME_LABEL: Record<Theme, string> = {
  light: 'Light',
  dark: 'Dark',
  system: 'System',
}

const CODE_BLOCK_THEME_LABEL: Record<CodeBlockTheme, string> = {
  light: 'Light',
  dark: 'Dark',
}

export type VisualSettingsProps = {
  /** Opens Settings › Notifications — the Badges section links there for the channel colours. */
  onOpenNotifications?: () => void
}

export default function VisualSettings({ onOpenNotifications }: VisualSettingsProps = {}) {
  const { settings, setTheme, setUserPreferences } = useAppSettings()

  const onShortcutChange = (keyName: keyof ShortcutsConfig, combo: string) => {
    setUserPreferences({
      shortcuts: { ...settings.userPreferences.shortcuts, [keyName]: combo },
    })
  }

  const resetShortcutsToDefault = () => {
    setUserPreferences({ shortcuts: DEFAULT_APP_SETTINGS.userPreferences.shortcuts })
  }

  return (
    <div className="max-w-3xl">
      <h2 className="text-xl font-semibold mb-3">Appearance</h2>
      <div className="space-y-2">
        <label htmlFor="theme" className="block text-sm font-medium">
          Theme
        </label>
        <Select value={settings.theme} onValueChange={(v) => setTheme(v as Theme)}>
          <SelectTrigger id="theme" className="w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {AVAILABLE_THEMES.map((t) => (
              <SelectItem key={t} value={t}>
                {THEME_LABEL[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2 mt-6">
        <label htmlFor="code-block-theme" className="block text-sm font-medium">
          Code block theme
        </label>
        <Select
          value={settings.userPreferences.codeBlockTheme}
          onValueChange={(v) => setUserPreferences({ codeBlockTheme: v as CodeBlockTheme })}
        >
          <SelectTrigger id="code-block-theme" className="w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CODE_BLOCK_THEMES.map((t) => (
              <SelectItem key={t} value={t}>
                {CODE_BLOCK_THEME_LABEL[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="text-[12px] text-(--text-secondary)">
          Syntax-highlight palette used for tool-call arguments, results, and other inline code
          blocks. Independent of the overall app theme.
        </div>
      </div>

      <div className="space-y-2 mt-6">
        <label htmlFor="shortcuts-mod" className="block text-sm font-medium">
          Shortcuts modifier key
        </label>
        <Select
          value={settings.userPreferences.shortcutsModifier}
          onValueChange={(v) => setUserPreferences({ shortcutsModifier: v as ShortcutsModifier })}
        >
          <SelectTrigger id="shortcuts-mod" className="w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="meta">Cmd (⌘) / Meta</SelectItem>
            <SelectItem value="ctrl">Ctrl</SelectItem>
          </SelectContent>
        </Select>
        <div className="text-[12px] text-(--text-secondary)">
          This controls which key acts as the modifier for app shortcuts like Cmd/Ctrl+K and +N.
        </div>
      </div>

      <BadgeSettings onOpenNotifications={onOpenNotifications} />

      <ShortcutsSettings
        shortcuts={settings.userPreferences.shortcuts}
        onChange={onShortcutChange}
        onReset={resetShortcutsToDefault}
      />
    </div>
  )
}
