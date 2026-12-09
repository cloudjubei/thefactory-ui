import {
  SHORTCUT_CAPTURE_ATTRIBUTE,
  SHORTCUT_KEYS,
  SHORTCUT_LABELS,
  comboOfKeyEvent,
  type ShortcutsConfig,
} from '../../../headless'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'

export type ShortcutsSettingsProps = {
  shortcuts: ShortcutsConfig
  onChange: (key: keyof ShortcutsConfig, combo: string) => void
  onReset: () => void
}

/**
 * Settings › Keyboard Shortcuts: one field per shortcut that takes the combo
 * pressed in it (no shortcut fires while it has the focus), and a reset.
 */
export default function ShortcutsSettings({
  shortcuts,
  onChange,
  onReset,
}: ShortcutsSettingsProps) {
  return (
    <div className="space-y-2 mt-8">
      <h3 className="text-lg font-semibold">Keyboard Shortcuts</h3>
      <p className="text-[12px] text-(--text-secondary)">
        Click a field and press the desired key combination. Mod maps to your selected modifier (Cmd
        on macOS, Ctrl on Windows/Linux).
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
        {SHORTCUT_KEYS.map((key) => (
          <div key={key}>
            <label htmlFor={`shortcut-${key}`} className="block text-sm font-medium mb-1">
              {SHORTCUT_LABELS[key]}
            </label>
            <Input
              id={`shortcut-${key}`}
              {...{ [SHORTCUT_CAPTURE_ATTRIBUTE]: '' }}
              value={shortcuts[key]}
              onChange={() => {}}
              onKeyDown={(e) => {
                e.preventDefault()
                const combo = comboOfKeyEvent(e)
                if (combo) onChange(key, combo)
              }}
              placeholder="Press keys..."
            />
          </div>
        ))}
      </div>
      <div className="mt-2">
        <Button onClick={onReset} variant="outline">
          Reset to defaults
        </Button>
      </div>
    </div>
  )
}
