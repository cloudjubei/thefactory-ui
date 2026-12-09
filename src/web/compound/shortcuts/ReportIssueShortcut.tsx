import { useEffect, useRef } from 'react'
import { SHORTCUT_LABELS, useAppSettings } from '../../../headless'
import { useShortcuts } from './ShortcutsContext'

export type ReportIssueShortcutProps = {
  /**
   * Called inside the key handler, so the browser still counts the key press as
   * the person's gesture: ask for the screen here, synchronously.
   */
  onReport: (e: KeyboardEvent) => void
}

/**
 * Registers "Report an issue" on the person's combo (Settings › Shortcuts,
 * `Mod+Alt+Shift+F` by default). It fires inside text fields too, and is
 * listed in the shortcuts help. Renders nothing.
 */
export function ReportIssueShortcut({ onReport }: ReportIssueShortcutProps) {
  const { register } = useShortcuts()
  const { settings } = useAppSettings()
  const combo = settings.userPreferences.shortcuts.reportIssue
  const onReportRef = useRef(onReport)
  onReportRef.current = onReport

  useEffect(
    () =>
      register({
        id: 'reportIssue',
        comboKeys: combo,
        handler: (e) => onReportRef.current(e),
        description: SHORTCUT_LABELS.reportIssue,
        firesInEditable: true,
      }),
    [register, combo],
  )
  return null
}
