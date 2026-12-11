import { filePreviewKindOf } from 'thefactory-tools/utils'
import { appNotePage, appNoteRowsUnderHead } from './appNotes'
import { APP_NOTE_TEXT } from './appNotesConstants'
import type { AppNote } from './appNotesTypes'
import type { AppNoteGroup, AppNoteGroupIcon } from './appNoteGroupsTypes'

function groupOf(note: AppNote): Pick<AppNoteGroup, 'key' | 'name' | 'icon' | 'file'> {
  const source = note.source
  if (source?.kind === 'attachment')
    return {
      key: `file:${source.file}`,
      name: appNotePage(note),
      icon: filePreviewKindOf(source.file),
      file: source.file,
    }
  const icon: AppNoteGroupIcon = source?.kind ?? 'app'
  const name = appNotePage(note)
  return { key: `${icon}:${name}`, name, icon }
}

/**
 * Notes grouped by the file or page they are on, groups in the order each was first pointed at.
 * Every note keeps the number it was made with (the composer's, a sent message's, or the agent's
 * among its own), so a note never renumbers and a group may read 1, 4. No file switcher: each row
 * opens its own note.
 */
export function appNoteGroups(notes: readonly AppNote[]): AppNoteGroup[] {
  const groups = new Map<string, AppNoteGroup>()
  appNoteRowsUnderHead(notes).forEach((row, index) => {
    const head = groupOf(notes[index]!)
    const group = groups.get(head.key) ?? { ...head, count: '', rows: [] }
    group.rows.push(row)
    groups.set(head.key, group)
  })
  return [...groups.values()].map((group) => ({
    ...group,
    count: APP_NOTE_TEXT.count(group.rows.length),
  }))
}
