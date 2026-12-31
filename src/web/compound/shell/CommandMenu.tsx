import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  projectShowsShellTab,
  SHORTCUT_LABELS,
  useAppSettings,
  useActiveProject,
  useProjectViews,
  type ProjectViewFlags,
  type ShellTabKey,
} from '../../../headless'
import { useShortcuts } from '../shortcuts/ShortcutsContext'
import { CommandPalette, type CommandPaletteItem } from '../CommandPalette'

/**
 * App-side command menu: wires shortcut registration, routing, and the active
 * project to the library's `<CommandPalette>`. The palette itself knows nothing
 * about React Router or our shortcut format.
 */
export type CommandMenuProps = {
  /** Offers "Report an issue" with its shortcut; called inside the click or key press that chose it. */
  onReportIssue?: () => void
}

const GO_TO_TABS: readonly ShellTabKey[] = [
  'stories',
  'chat',
  'files',
  'git',
  'tests',
  'tools',
  'timeline',
  'settings',
]

export default function CommandMenu({ onReportIssue }: CommandMenuProps = {}) {
  const { register, prettyCombo } = useShortcuts()
  const { settings } = useAppSettings()
  const { projectId, project } = useActiveProject()
  const { viewOf } = useProjectViews()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const combos = settings.userPreferences.shortcuts

  useEffect(() => {
    return register({
      id: 'commandMenu',
      comboKeys: combos.commandMenu,
      handler: () => setOpen(true),
      description: 'Open command menu',
    })
  }, [register, combos.commandMenu])

  const commands = useMemo<CommandPaletteItem[]>(() => {
    const close = () => setOpen(false)
    const goto = (path: string) => () => {
      close()
      navigate(path)
    }
    const projectPrefix = projectId ? `/projects/${projectId}` : null
    const list: CommandPaletteItem[] = []
    const view = viewOf(project)
    const shows = (tab: ShellTabKey) =>
      view === 'dev' || projectShowsShellTab(tab, project?.metadata as ProjectViewFlags, view)
    if (projectPrefix) {
      for (const tab of GO_TO_TABS) {
        if (!shows(tab)) continue
        list.push({ id: `go-${tab}`, label: `Go to ${tab}`, run: goto(`${projectPrefix}/${tab}`) })
      }
    }
    if (shows('stories')) {
      list.push({
        id: 'new-story',
        label: 'New story',
        shortcut: combos.newStory,
        run: () => {
          close()
          if (projectPrefix) navigate(`${projectPrefix}/stories?new=1`)
        },
      })
    }
    if (onReportIssue) {
      list.push({
        id: 'report-issue',
        label: SHORTCUT_LABELS.reportIssue,
        shortcut: combos.reportIssue,
        run: () => {
          close()
          onReportIssue()
        },
      })
    }
    return list
  }, [navigate, projectId, project, viewOf, combos.newStory, combos.reportIssue, onReportIssue])

  return (
    <CommandPalette
      open={open}
      onClose={() => setOpen(false)}
      commands={commands}
      prettyShortcut={prettyCombo}
      initialFocusRef={inputRef}
    />
  )
}
