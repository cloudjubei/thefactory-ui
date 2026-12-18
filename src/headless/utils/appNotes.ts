import {
  appNoteKindLabel,
  appNoteSourceLabel,
  appNoteTargetLabel,
  chatAppNoteOfAttachment,
  chatAppNoteOfPage,
} from 'thefactory-tools/utils'
import type { ChatAppNoteTarget } from 'thefactory-tools/types'
import { validateChatAppNote } from 'thefactory-tools/validations'
import {
  APP_NOTE_ID_PREFIX,
  APP_NOTE_LABEL_MAX_CHARS,
  APP_NOTE_PICTURE_FIT_OF_SOURCE,
  APP_NOTE_TEXT,
  APP_POINTING_MODES,
  APP_POINTING_TEXT,
} from './appNotesConstants'
import type { AppDeepLink } from './appDeepLink'
import type {
  AppElementPick,
  AppNote,
  AppNoteAreaTarget,
  AppNoteBox,
  AppNoteElementTarget,
  AppNoteInput,
  AppNotePictureKind,
  AppNoteRow,
  AppNoteShowPage,
  AppPageFound,
  AppPointingChoices,
  AppPointingProject,
  AppNoteSource,
  AppNoteTarget,
  AppPageMark,
  AppPointingMode,
} from './appNotesTypes'
import type { ChatMessageLike } from './chatTypes'
import { recordingPageName } from './recordingPages'
import { keptAttachmentPath } from './screenshotAnnotation'
import type { ScreenshotAnnotationPhase } from './screenshotAnnotationTypes'

const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

/** Ignore malformed notifications rather than forwarding app-controlled HTML to a renderer. */
export function parseAppElementPick(raw: unknown): AppElementPick | null {
  if (!raw || typeof raw !== 'object') return null
  const value = raw as Record<string, unknown>
  if (
    typeof value.selector !== 'string' ||
    !value.selector.trim() ||
    value.selector.length > 4096 ||
    typeof value.outerHtml !== 'string' ||
    !value.outerHtml.trim()
  )
    return null
  const pick: AppElementPick = {
    selector: value.selector,
    outerHtml: value.outerHtml.slice(0, 20_000),
  }
  if (value.rect && typeof value.rect === 'object') {
    const r = value.rect as Record<string, unknown>
    if (
      finite(r.x) &&
      finite(r.y) &&
      finite(r.width) &&
      r.width > 0 &&
      finite(r.height) &&
      r.height > 0
    )
      pick.rect = { x: r.x, y: r.y, width: r.width, height: r.height }
  }
  return pick
}

let appNoteSequence = 0

/**
 * A note id no other note has: not one on this composer, nor one on a note sent before, nor one
 * made while a send is still out. Chips edit and remove by id, so a new note that reused one would
 * change or drop the other.
 */
export function nextAppNoteId(taken: Iterable<string>): string {
  const used = new Set(taken)
  const stamp = Date.now().toString(36)
  let id = ''
  do {
    appNoteSequence += 1
    id = `${APP_NOTE_ID_PREFIX}${stamp}-${appNoteSequence.toString(36)}`
  } while (used.has(id))
  return id
}

/** A picked element as a note's target, in the app viewport it was picked in. */
export function appNoteTargetOfPick(pick: AppElementPick): AppNoteElementTarget {
  return {
    kind: 'element',
    selector: pick.selector,
    outerHtml: pick.outerHtml,
    ...(pick.rect ? { rect: { ...pick.rect, space: 'app-viewport' as const } } : {}),
  }
}

/** A marked area as a note's target, in the app viewport it was marked in. */
export function appNoteTargetOfArea(rect: {
  x: number
  y: number
  width: number
  height: number
}): AppNoteAreaTarget {
  return {
    kind: 'area',
    rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height, space: 'app-viewport' },
  }
}

/**
 * The shared pick-to-note step every host uses: the notes with one more, made from a pick or a
 * mark and its note, under a new id, carrying the page it was made on and who made it. An app page
 * the host leaves unnamed takes its view's name, else the name the view found.
 */
export function withAppNote(notes: readonly AppNote[], input: AppNoteInput): AppNote[] {
  const id = nextAppNoteId(notes.map((item) => item.id))
  if (input.source.kind === 'attachment') return [...notes, attachmentNote(id, input, input.source)]
  const note = chatAppNoteOfPage({
    id,
    projectId: input.projectId,
    comment: input.comment,
    target: input.target,
    page: namedAppPage(input, input.source),
    ...(input.author ? { author: input.author } : {}),
    ...(input.kind ? { kind: input.kind } : {}),
    ...(input.screenshotFile ? { screenshotFile: input.screenshotFile } : {}),
  })
  return [
    ...notes,
    input.deepLink ? { ...note, view: input.deepLink.view, params: input.deepLink.params } : note,
  ]
}

function attachmentNote(
  id: string,
  input: AppNoteInput,
  source: Extract<AppNoteSource, { kind: 'attachment' }>,
): AppNote {
  const kind = input.kind === 'pick' && input.target.kind !== 'element' ? 'mark' : input.kind
  return chatAppNoteOfAttachment({
    id,
    projectId: input.projectId,
    comment: input.comment,
    target: input.target,
    source,
    ...(input.author ? { author: input.author } : {}),
    ...(kind ? { kind } : {}),
    ...(input.screenshotFile ? { screenshotFile: input.screenshotFile } : {}),
  })
}

function namedAppPage(
  { deepLink, page }: AppNoteInput,
  source: Exclude<AppNoteSource, { kind: 'attachment' }>,
): Exclude<AppNoteSource, { kind: 'attachment' }> {
  if (source.kind !== 'app' || source.title?.trim()) return source
  const title = (deepLink ? appViewTitle(deepLink.view) : '') || page?.title?.trim() || ''
  return title ? { ...source, title } : source
}

/** A view or route name as people say it: `accountSettings`, `account-settings` → `Account settings`. */
export function appViewTitle(view: string): string {
  const words = view
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_\s]+/g, ' ')
    .trim()
    .toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** The app as a note's page: where it says it is, named as people say it. */
export function appPointingSource(deepLink: AppDeepLink | null | undefined): AppNoteSource {
  if (!deepLink) return { kind: 'app' }
  const query = new URLSearchParams(deepLink.params).toString()
  return {
    kind: 'app',
    url: `/${deepLink.view}${query ? `?${query}` : ''}`,
    title: appViewTitle(deepLink.view),
  }
}

const ID_SEGMENT = /^[0-9a-f-]{16,}$/i

/**
 * The page the app is on, as people name it: the last named part of its route inside the app
 * (past the address the app is served from, `servedUrl`), else its title.
 */
export function appPageTitle(found: AppPageFound, servedUrl?: string): string {
  const [beforeHash = '', hash = ''] = found.path.split('#', 2)
  const route = hash.startsWith('/')
    ? hash
    : withinServed(beforeHash.split('?')[0] ?? '', servedUrl)
  const named = route
    .split('?')[0]!
    .split('/')
    .filter((part) => /[a-z]/i.test(part) && !part.includes('.') && !ID_SEGMENT.test(part))
    .pop()
  return named ? appViewTitle(decodeSegment(named)) : found.title.trim()
}

function withinServed(path: string, servedUrl: string | undefined): string {
  if (!servedUrl) return path
  try {
    const base = new URL(servedUrl).pathname.replace(/[^/]*$/, '')
    return path.startsWith(base) ? path.slice(base.length) : path
  } catch {
    return path
  }
}

function decodeSegment(part: string): string {
  try {
    return decodeURIComponent(part)
  } catch {
    return part
  }
}

const TAG = /^\s*<\s*([a-zA-Z][\w-]*)/
const ATTRIBUTE = (name: string) => new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i')

function attributeOf(markup: string, name: string): string {
  const found = ATTRIBUTE(name).exec(markup)
  return (found?.[2] ?? found?.[3] ?? '').trim()
}

function wordsOf(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

function textOfMarkup(markup: string): string {
  return wordsOf(markup.replace(/<[^>]*>/g, ' '))
}

function clipped(text: string): string {
  return text.length > APP_NOTE_LABEL_MAX_CHARS
    ? `${text.slice(0, APP_NOTE_LABEL_MAX_CHARS - 1).trimEnd()}…`
    : text
}

function tagOf(target: AppNoteElementTarget): string {
  return (target.details?.tag ?? TAG.exec(target.outerHtml)?.[1] ?? '').toLowerCase()
}

function roleOf(target: AppNoteElementTarget, tag: string): string {
  const role = attributeOf(target.outerHtml, 'role').toLowerCase()
  if (tag === 'button' || role === 'button') return 'button'
  if (tag === 'a' || role === 'link') return 'link'
  if (/^h[1-6]$/.test(tag) || role === 'heading') return 'heading'
  if (tag === 'img') return 'image'
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return 'field'
  return tag ? 'element' : 'text'
}

/** The words an element shows, cut short: what its picture and label quote. */
export function appNoteTargetText(target: AppNoteTarget): string {
  if (target.kind === 'lines')
    return clipped(wordsOf(target.selection ?? '') || wordsOf(target.quote?.split('\n')[0] ?? ''))
  if (target.kind !== 'element') return ''
  const tag = tagOf(target)
  const role = roleOf(target, tag)
  const text =
    role === 'image'
      ? attributeOf(target.outerHtml, 'alt')
      : role === 'field'
        ? attributeOf(target.outerHtml, 'aria-label') ||
          attributeOf(target.outerHtml, 'placeholder') ||
          attributeOf(target.outerHtml, 'name')
        : wordsOf(target.details?.text ?? '') || textOfMarkup(target.outerHtml)
  return clipped(text)
}

/** A note's line: each target as people name it, in order. */
export function appNoteLabel(note: AppNote): string {
  return note.targets.map((target) => appNoteTargetLabel(target, note.source)).join(', ')
}

/** The captured markup of a note's elements, shown as text only. */
export function appNoteMarkup(note: AppNote): string {
  return note.targets
    .flatMap((target) => (target.kind === 'element' ? [target.outerHtml] : []))
    .join('\n')
}

/** The page a note was made on, as `appNoteSourceLabel` names it, else its app view. */
export function appNotePage(note: AppNote): string {
  return appNoteSourceLabel(note.source) || (note.view ?? '')
}

/** How and where a note was made: `Pick · Billing`, `Mark · acme.dev/pricing`, `Capture · Billing`. */
export function appNoteWhere(note: AppNote): string {
  return APP_NOTE_TEXT.where(appNoteKindLabel(note), appNotePage(note))
}

/** What a press on the page does in a mode, and in Capture where it is at. */
export function appPointingHint(mode: AppPointingMode, phase?: ScreenshotAnnotationPhase): string {
  if (mode === 'capture' && phase === 'capturing') return APP_POINTING_TEXT.capturing
  if (mode === 'capture' && (phase === 'preview' || phase === 'failed'))
    return APP_POINTING_TEXT.cropHint
  if (mode === 'capture' && phase === 'uploading') return APP_POINTING_TEXT.adding
  return APP_POINTING_MODES.find((entry) => entry.value === mode)?.hint ?? ''
}

/** The pointing bar's modes: Browse, Pick and Mark, and Capture when the host can take a picture. */
export function appPointingModes(canCapture: boolean): typeof APP_POINTING_MODES {
  return canCapture
    ? APP_POINTING_MODES
    : APP_POINTING_MODES.filter((mode) => mode.value !== 'capture')
}

/**
 * The page beside the chat that shows a note: its project's website for a website note, else its
 * project's app; none for a note made on Overseer itself, whatever project it names, nor for a
 * website note no project holds (one made after an attached HTML file left it).
 */
export function appNoteShowPage(note: AppNote): AppNoteShowPage | null {
  if (note.source?.kind === 'overseer') return null
  if (note.source?.kind === 'attachment') {
    const first = note.targets[0]
    return {
      kind: 'attachment',
      ...(note.projectId ? { projectId: note.projectId } : {}),
      file: note.source.file,
      media: note.source.media,
      title: appNoteSourceLabel(note.source),
      ...(first?.kind === 'moment' ? { timeSec: first.timeSec } : {}),
      ...(first?.kind === 'area' && first.page !== undefined ? { page: first.page } : {}),
      ...(first?.kind === 'lines' ? { line: first.startLine } : {}),
    }
  }
  if (!note.projectId) return null
  return { kind: note.source?.kind === 'website' ? 'website' : 'app', projectId: note.projectId }
}

/**
 * Whether opening a note opens its kept picture: a note with no page to open and no file (on
 * Overseer itself, or a website no project holds), that has a picture. Pure.
 */
export function appNoteOpensPicture(note: AppNote): boolean {
  return (
    !!note.screenshotFile && note.source?.kind !== 'attachment' && appNoteShowPage(note) === null
  )
}

/** A website as a note's page: the address and title it shows. Pure. */
export function websitePointingSource(
  url: string | undefined,
  title: string | undefined,
): AppNoteSource {
  return { kind: 'website', ...(url ? { url } : {}), ...(title ? { title } : {}) }
}

/** What a note's picture shows when it has none, by its first target. */
export function appNotePictureKind(target: AppNoteTarget | undefined): AppNotePictureKind {
  if (!target || target.kind === 'element') return 'element'
  if (target.kind === 'area') return target.page !== undefined ? 'page' : 'area'
  return target.kind
}

/** Notes as their rows and badges show them, numbered in order. */
export function appNoteRows(notes: readonly AppNote[]): AppNoteRow[] {
  return notes.map((note, index) => {
    const first = note.targets[0]
    return {
      id: note.id,
      number: index + 1,
      label: appNoteLabel(note),
      where: appNoteWhere(note),
      comment: note.comment,
      agent: note.author === 'agent',
      pictureText: first ? appNoteTargetText(first) : '',
      pictureKind: appNotePictureKind(first),
      pictureFit: APP_NOTE_PICTURE_FIT_OF_SOURCE[note.source?.kind ?? 'app'],
      ...(note.source?.kind === 'attachment' ? { file: note.source.file } : {}),
      showable: appNoteShowPage(note) !== null || appNoteOpensPicture(note),
      ...(note.screenshotFile ? { screenshotFile: note.screenshotFile } : {}),
    }
  })
}

/**
 * Notes as rows under a head that already names their file or page (a group, one file's panel):
 * each says only how it was made (`Mark`, `Pick`), numbered in order.
 */
export function appNoteRowsUnderHead(notes: readonly AppNote[]): AppNoteRow[] {
  return appNoteRows(notes).map((row, index) => ({
    ...row,
    where: kindWithPage(notes[index]!),
  }))
}

function kindWithPage(note: AppNote): string {
  const first: ChatAppNoteTarget | undefined = note.targets[0]
  const kind = appNoteKindLabel(note)
  return first?.kind === 'moment' && first.page
    ? APP_NOTE_TEXT.where(kind, recordingPageName(first.page))
    : kind
}

/** Every note on one line, for a collapsed list. */
export function appNotesSummary(rows: readonly AppNoteRow[]): string {
  return rows.map((row) => `${row.number}. ${row.label}`).join('  ·  ')
}

/** A target's box in its own space, or null for one with none (lines, a whole moment). */
export function appNoteTargetBox(target: AppNoteTarget): AppNoteBox | null {
  if (target.kind === 'lines' || !target.rect) return null
  const { x, y, width, height } = target.rect
  return { x, y, width, height }
}

/** Where a note sits: its first target with a box, in that target's space. */
export function appNoteRect(note: AppNote): AppNoteBox | null {
  for (const target of note.targets) {
    const box = appNoteTargetBox(target)
    if (box) return box
  }
  return null
}

/** The address of the page a note's source is, or nothing for Overseer, the app with none, or a file. */
export function appNoteSourceAddress(source: AppNoteSource | undefined): string {
  return source && 'url' in source ? (source.url ?? '') : ''
}

/**
 * Notes as the page draws them where they sit: the person's numbered as their composer rows, the
 * agent's as A1, A2, counted over every note given. A note `boxOf` cannot place (or one made on
 * another page) is left off the page and keeps its number.
 */
export function appPageMarks(
  notes: readonly AppNote[],
  boxOf: (note: AppNote) => AppPageMark['box'] | null,
): AppPageMark[] {
  let person = 0
  let agent = 0
  const marks: AppPageMark[] = []
  for (const note of notes) {
    const byAgent = note.author === 'agent'
    const badge = byAgent ? `${APP_NOTE_TEXT.agentBadge}${++agent}` : String(++person)
    const box = boxOf(note)
    if (!box) continue
    marks.push({
      id: note.id,
      badge,
      agent: byAgent,
      kind: note.targets[0]?.kind === 'area' ? 'area' : 'element',
      box,
    })
  }
  return marks
}

/** Every note a chat's messages carry, the person's and the agents', in order. */
export function chatAppNotesOf(messages: readonly ChatMessageLike[]): AppNote[] {
  return messages.flatMap((message) => message.appNotes ?? [])
}

/** The notes agents made in a chat, from every message in order. */
export function agentAppNotesOf(messages: readonly ChatMessageLike[]): AppNote[] {
  return messages.flatMap((message) =>
    (message.appNotes ?? []).filter((note) => note.author === 'agent'),
  )
}

/**
 * Each agent reply's notes, apart and whole, in order: a note's number is its place in its own
 * message (as its tool row and the thread say), never its place among every agent note. Replies
 * with no agent note are left out.
 */
export function agentAppNoteReplies(messages: readonly ChatMessageLike[]): AppNote[][] {
  return messages.flatMap((message) => {
    const notes = message.appNotes ?? []
    return notes.some((note) => note.author === 'agent') ? [notes] : []
  })
}

function appNoteOfStored(value: unknown): AppNote | null {
  if (!validateChatAppNote(value as AppNote).valid) return null
  const note = value as AppNote
  if (note.screenshotFile === undefined) return note
  const kept = keptAttachmentPath(note.screenshotFile)
  return kept ? { ...note, screenshotFile: kept } : null
}

/** Notes read back from a stored draft. A note that is not one is dropped, and so is a data URL. */
export function appNotesOf(value: unknown): AppNote[] {
  if (!Array.isArray(value)) return []
  const notes: AppNote[] = []
  for (const entry of value) {
    const note = appNoteOfStored(entry)
    if (note) notes.push(note)
  }
  return notes
}

/**
 * Notes as a message carries them. A screenshot that is not a kept attachment path is left off
 * the note, so a local URI or a data URL never rides on the send.
 */
export function appNotesToSend(notes: readonly AppNote[]): AppNote[] {
  return notes.map((note) => {
    if (!note.screenshotFile || keptAttachmentPath(note.screenshotFile)) return note
    const rest = { ...note }
    delete rest.screenshotFile
    return rest
  })
}

/** Two lists of notes as one: the first's, then notes of the second whose ids it does not hold. */
export function mergeAppNotes(
  first: readonly AppNote[] | undefined,
  second: readonly AppNote[] | undefined,
): AppNote[] {
  const kept = [...(first ?? [])]
  const ids = new Set(kept.map((note) => note.id))
  for (const note of second ?? []) {
    if (!ids.has(note.id)) kept.push(note)
  }
  return kept
}

/**
 * What the composer's + menu offers to point at. A project's chat points at its own app, named as
 * the host names it; a group or Overseer chat chooses among its projects, those with an app for
 * Point at the app and any for a website; with none, a website opens among the chat's own pages.
 */
export function appPointingChoices(
  projects: readonly AppPointingProject[] | undefined,
  appName: string | undefined,
): AppPointingChoices {
  if (!projects) {
    const name = appName ?? APP_POINTING_TEXT.appName
    return { appName: name.charAt(0).toUpperCase() + name.slice(1) }
  }
  const app = projects.filter((project) => project.hasApp)
  const only = app.length === 1 ? app[0] : undefined
  return {
    app,
    ...(projects.length ? { website: projects } : {}),
    appName: only ? APP_POINTING_TEXT.appOf(only.title) : APP_POINTING_TEXT.aProjectsApp,
  }
}
