import type { AppNoteToolName } from './appNoteToolRowsTypes'

/** What each pointing tool's row says it did: one label per tool, whatever it was called with. */
export const APP_NOTE_TOOL_LABELS: Readonly<Record<AppNoteToolName, string>> = {
  appNoteOpenPage: 'Open the page',
  appNoteOpenAttachment: 'Open a file',
  appNotePick: 'Pick an element',
  appNoteMark: 'Mark an area',
  appNoteCapture: 'Take a picture',
  appNoteScroll: 'Scroll the page',
  appNoteLook: 'Look',
  appNoteList: 'List the notes',
  appNoteUpdate: 'Change a note',
  appNoteRemove: 'Remove a note',
  appNoteShow: 'Show a note',
  appNoteRecordStart: 'Record the page',
  appNoteRecordStop: 'Stop recording',
}

/** The call's argument names a file is given under, at the top or in `options`. */
export const APP_NOTE_TOOL_FILE_ARGS: readonly string[] = [
  'file',
  'path',
  'filePath',
  'attachment',
  'attachmentPath',
  'attachmentFile',
]

export const APP_NOTE_TOOL_ROW_TEXT = {
  noteAt: (number: number, place: string) =>
    place ? `note ${number} · ${place}` : `note ${number}`,
} as const
