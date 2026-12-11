import { APP_NOTE_TOOL_NAMES } from 'thefactory-tools/constants'
import { appNoteSourceLabel } from 'thefactory-tools/utils'
import type { AppNote } from './appNotesTypes'
import {
  APP_NOTE_TOOL_FILE_ARGS,
  APP_NOTE_TOOL_LABELS,
  APP_NOTE_TOOL_ROW_TEXT,
} from './appNoteToolRowsConstants'
import type { AppNoteToolName, AppNoteToolRow } from './appNoteToolRowsTypes'
import { cleanCliToolName } from './cliRunner'

const TOOL_NAMES: ReadonlySet<string> = new Set(APP_NOTE_TOOL_NAMES)

const record = (value: unknown): Record<string, unknown> | undefined => {
  if (typeof value === 'string') {
    try {
      return record(JSON.parse(value))
    } catch {
      return undefined
    }
  }
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined
}

function fileIn(args: Record<string, unknown> | undefined): string | undefined {
  for (const where of [args, record(args?.options)]) {
    for (const name of APP_NOTE_TOOL_FILE_ARGS) {
      const value = where?.[name]
      if (typeof value === 'string' && value.trim()) return value.trim()
    }
  }
  return undefined
}

function placeOfArgs(args: Record<string, unknown> | undefined, pageNow: string): string {
  const file = fileIn(args)
  if (file) return appNoteSourceLabel({ kind: 'attachment', file, media: 'document' })
  const url = args?.url
  return typeof url === 'string' && url.trim()
    ? appNoteSourceLabel({ kind: 'website', url: url.trim() })
    : pageNow
}

function openedPage(result: unknown): string | undefined {
  const page = record(result)
  const url = page?.url
  if (typeof url !== 'string' || !url.trim() || typeof page?.sessionId !== 'string')
    return undefined
  const file = page.kind === 'attachment' ? page.file : undefined
  return typeof file === 'string' && file.trim()
    ? appNoteSourceLabel({ kind: 'attachment', file: file.trim(), media: 'html' })
    : appNoteSourceLabel({ kind: 'website', url: url.trim() })
}

function madeNote(result: unknown): { note: AppNote; number: number } | undefined {
  const made = record(result)
  const note = record(made?.note)
  const number = record(made?.listed)?.number
  return note && typeof number === 'number' ? { note: note as AppNote, number } : undefined
}

/**
 * A pointing tool's row as the thread shows it: the tool's one label (`Mark an area`) and, in place
 * of the raw arguments, the note it made and where (`note 1 · pricing-spec.pdf`), the page it
 * opened (`acme.dev/signup`), or only where while it waits or makes no note. A call that names no
 * file or address is on the page the agent has open beside the chat: `pageNow` is that page's
 * place as notes name it (`localhost:5173/projects/…/app`). The comment is never on the row: the
 * note shows it once, under the reply. Null for any other tool. Pure.
 */
export function appNoteToolRow(
  toolName: string,
  args: unknown,
  result?: unknown,
  pageNow = '',
): AppNoteToolRow | null {
  const name = cleanCliToolName(toolName)
  if (!TOOL_NAMES.has(name)) return null
  const label = APP_NOTE_TOOL_LABELS[name as AppNoteToolName]
  const made = madeNote(result)
  if (made)
    return {
      label,
      arg: APP_NOTE_TOOL_ROW_TEXT.noteAt(made.number, appNoteSourceLabel(made.note.source)),
    }
  return { label, arg: openedPage(result) ?? placeOfArgs(record(args), pageNow) }
}
