import { CHAT_APP_NOTE_QUOTE_MAX } from 'thefactory-tools/constants'
import type {
  ChatAppNoteRect,
  ChatAppNoteTarget,
  ChatRecordingPageChange,
} from 'thefactory-tools/types'
import {
  appNoteLinesQuote,
  appNoteSourceLabel,
  appNoteTargetLabel,
  chatAppNoteMediaOf,
  filePreviewFormOf,
  filePreviewKindOf,
} from 'thefactory-tools/utils'
import { appNoteRowsUnderHead } from './appNotes'
import { extFromTypeOrName, formatBytes, splitPath } from './path'
import { APP_POINTING_MODES } from './appNotesConstants'
import type {
  AppNote,
  AppNoteAttachmentSource,
  AppNoteLinesTarget,
  AppNoteRow,
  AppNoteSource,
  AppPointingMode,
  AppPointingPage,
  AttachmentPlace,
} from './appNotesTypes'
import {
  ATTACHMENT_CODE_KIND_NAME,
  ATTACHMENT_KIND_NAMES,
  ATTACHMENT_PLAIN_TEXT_EXTENSIONS,
  ATTACHMENT_MOMENT_STEPS_PER_SEC,
  ATTACHMENT_POINTING_FIRST_MODE,
  ATTACHMENT_POINTING_HINTS,
  ATTACHMENT_POINTING_MODES_OF,
  ATTACHMENT_POINTING_TEXT,
  ATTACHMENT_VIEWER_OF_FORM,
} from './attachmentPointingConstants'
import type {
  AttachmentFile,
  AttachmentFileNotes,
  AttachmentNoteTick,
  AttachmentPageNoteCount,
  AttachmentPointingAdapter,
  AttachmentPointingModeEntry,
  AttachmentPointingPlace,
  AttachmentVideoFlag,
  AttachmentViewerKind,
  AttachmentWhereInput,
  PageRotation,
  ShownMedia,
  ViewBox,
} from './attachmentPointingTypes'

/**
 * A chat's file as a viewer and its notes name it, or undefined for one no viewer shows (Office
 * files, archives): its note media, its title, which viewer shows it and what the Files preview
 * takes it for. Reads only the preview form, so a kind that gains a preview gains pointing.
 */
export function attachmentFileOf(file: string, title?: string): AttachmentFile | undefined {
  const media = chatAppNoteMediaOf(file)
  const form = filePreviewFormOf(file)
  if (!media || form === 'none') return undefined
  return {
    file,
    media,
    title: title?.trim() || appNoteSourceLabel({ kind: 'attachment', file, media }),
    viewer: ATTACHMENT_VIEWER_OF_FORM[form],
    preview: filePreviewKindOf(file),
  }
}

/**
 * A file with the pages its recording visited, as the backend answered them for a sent recording;
 * pages it already has (a recording made here) are kept. Pure.
 */
export function attachmentWithPagesVisited(
  attachment: AttachmentFile,
  pagesVisited: readonly ChatRecordingPageChange[] | undefined,
): AttachmentFile {
  return pagesVisited?.length && !attachment.pagesVisited
    ? { ...attachment, pagesVisited: [...pagesVisited] }
    : attachment
}

/** A file as a note's source. */
export function attachmentNoteSource(attachment: AttachmentFile): AppNoteAttachmentSource {
  return {
    kind: 'attachment',
    file: attachment.file,
    media: attachment.media,
    title: attachment.title,
  }
}

function modesKey(attachment: AttachmentFile): AttachmentViewerKind | 'markdown' {
  return attachment.preview === 'markdown' ? 'markdown' : attachment.viewer
}

/**
 * The modes the pointing bar offers on a file, each with its label and its hint for that file.
 * Once an HTML file's page left the file (`onFile` false) Pick is not offered: the page there has
 * nothing to answer it.
 */
export function attachmentPointingModes(
  attachment: AttachmentFile,
  onFile = true,
): AttachmentPointingModeEntry[] {
  const key = modesKey(attachment)
  const hints = ATTACHMENT_POINTING_HINTS[key]
  const offered = onFile
    ? ATTACHMENT_POINTING_MODES_OF[key]
    : ATTACHMENT_POINTING_MODES_OF[key].filter((mode) => mode !== 'pick')
  return offered.map((value) => ({
    value,
    label: APP_POINTING_MODES.find((mode) => mode.value === value)?.label ?? value,
    hint: hints[value] ?? '',
  }))
}

/**
 * The modes the pointing bar offers on whatever is open beside the chat: on a page (the app, a
 * website), Browse, Pick, Mark and Capture; on a file, those its kind allows.
 */
export function appPointingModesOf(page: AppPointingPage): AttachmentPointingModeEntry[] {
  const attachment =
    page.kind === 'attachment' ? attachmentFileOf(page.file, page.title) : undefined
  return attachment ? attachmentPointingModes(attachment) : [...APP_POINTING_MODES]
}

/** The mode pointing at a file starts in. */
export function attachmentPointingFirstMode(attachment: AttachmentFile): AppPointingMode {
  return ATTACHMENT_POINTING_FIRST_MODE[modesKey(attachment)]
}

/** A moment as notes name it: `0:13`, `1:02:05`. */
export function momentClock(timeSec: number): string {
  return appNoteTargetLabel({ kind: 'moment', timeSec })
}

function kindNameOf(attachment: AttachmentFile): string {
  if (attachment.preview !== 'text') return ATTACHMENT_KIND_NAMES[attachment.preview]
  const extension = extFromTypeOrName(undefined, splitPath(attachment.file).name)
  return extension === null || ATTACHMENT_PLAIN_TEXT_EXTENSIONS.has(extension)
    ? ATTACHMENT_KIND_NAMES.text
    : ATTACHMENT_CODE_KIND_NAME
}

/**
 * The bar's where line: `Image · 1280 × 800`, `PDF · page 2 of 4`, `Code · lines 1–30 of 31`,
 * `Video · paused at 0:13`. Plain text (and CSV) reads `Text`; other text documents `Code`.
 */
export function attachmentWhere(attachment: AttachmentFile, at: AttachmentWhereInput): string {
  const kind = kindNameOf(attachment)
  const text = ATTACHMENT_POINTING_TEXT
  if (at.video) {
    const time = momentClock(at.video.timeSec)
    return at.video.paused ? text.wherePaused(kind, time) : text.wherePlaying(kind, time)
  }
  if (at.page) return text.wherePage(kind, at.page.at, at.page.of)
  if (at.heading) return text.whereHeading(kind, at.heading)
  if (at.lines) return text.whereLines(kind, at.lines.from, at.lines.to, at.lines.of)
  if (at.size) return text.whereSize(kind, at.size.width, at.size.height)
  return kind
}

/**
 * What pointing at a file points at now, from what a note made now is on: the file, or, once an
 * HTML file's page left it, that website, with the header's caption, the bar's where line and the
 * way back to the file. Pure.
 */
export function attachmentPointingPlace(
  attachment: AttachmentFile,
  source: AppNoteSource,
): AttachmentPointingPlace {
  const text = ATTACHMENT_POINTING_TEXT
  if (source.kind === 'attachment') return { title: text.pointingAt(attachment.title), left: null }
  const address = appNoteSourceLabel(source)
  return {
    title: text.pointingAt(address || text.anotherPage),
    left: {
      address,
      caption: address ? text.leftTheFileNow(address) : text.leftTheFile,
      phoneCaption: address ? text.leftTheFileAt(address) : text.leftTheFile,
      where: text.whereLeft(attachment.title),
      back: text.backToTheFile,
      openHere:
        source.kind === 'website' && source.url ? { label: text.openHere, url: source.url } : null,
    },
  }
}

/** A player's time as a moment is kept: to a tenth of a second, never below 0. */
export function momentTimeOf(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds <= 0) return 0
  return Math.round(seconds * ATTACHMENT_MOMENT_STEPS_PER_SEC) / ATTACHMENT_MOMENT_STEPS_PER_SEC
}

const isQuarterSide = (rotation: PageRotation) => rotation === 90 || rotation === 270

function drawScale(shown: ShownMedia): number {
  const across = isQuarterSide(shown.rotation ?? 0) ? shown.naturalHeight : shown.naturalWidth
  return across > 0 ? shown.drawnWidth / across : 0
}

type Point = { x: number; y: number }

function unturn(point: Point, shown: ShownMedia): Point {
  const width = shown.naturalWidth
  const height = shown.naturalHeight
  switch (shown.rotation ?? 0) {
    case 90:
      return { x: point.y, y: height - point.x }
    case 180:
      return { x: width - point.x, y: height - point.y }
    case 270:
      return { x: width - point.y, y: point.x }
    default:
      return point
  }
}

function turn(point: Point, shown: ShownMedia): Point {
  const width = shown.naturalWidth
  const height = shown.naturalHeight
  switch (shown.rotation ?? 0) {
    case 90:
      return { x: height - point.y, y: point.x }
    case 180:
      return { x: width - point.x, y: height - point.y }
    case 270:
      return { x: point.y, y: width - point.x }
    default:
      return point
  }
}

function boxOfCorners(a: Point, b: Point): ViewBox {
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  return { x, y, width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) }
}

function clamp(value: number, max: number): number {
  return Math.min(Math.max(value, 0), max)
}

function naturalRect(
  box: ViewBox,
  shown: ShownMedia,
  space: ChatAppNoteRect['space'],
): ChatAppNoteRect {
  const scale = drawScale(shown)
  const at = (x: number, y: number) =>
    unturn({ x: scale > 0 ? x / scale : 0, y: scale > 0 ? y / scale : 0 }, shown)
  const corners = boxOfCorners(at(box.x, box.y), at(box.x + box.width, box.y + box.height))
  const x = clamp(corners.x, shown.naturalWidth)
  const y = clamp(corners.y, shown.naturalHeight)
  return {
    x,
    y,
    width: Math.max(clamp(corners.x + corners.width, shown.naturalWidth) - x, 1),
    height: Math.max(clamp(corners.y + corners.height, shown.naturalHeight) - y, 1),
    space,
  }
}

function drawnBox(rect: ChatAppNoteRect, shown: ShownMedia): ViewBox {
  const scale = drawScale(shown)
  const a = turn({ x: rect.x, y: rect.y }, shown)
  const b = turn({ x: rect.x + rect.width, y: rect.y + rect.height }, shown)
  const box = boxOfCorners(a, b)
  return {
    x: box.x * scale,
    y: box.y * scale,
    width: box.width * scale,
    height: box.height * scale,
  }
}

const IMAGE_ADAPTER: AttachmentPointingAdapter = {
  space: 'media-px',
  targetOf: (box, _place, shown) => ({ kind: 'area', rect: naturalRect(box, shown, 'media-px') }),
  boxOf: (target, _place, shown) =>
    target.kind === 'area' && target.page === undefined ? drawnBox(target.rect, shown) : undefined,
}

const VIDEO_ADAPTER: AttachmentPointingAdapter = {
  space: 'media-px',
  targetOf: (box, place, shown) => ({
    kind: 'moment',
    timeSec: momentTimeOf(place.timeSec ?? 0),
    ...(box.width > 0 && box.height > 0 ? { rect: naturalRect(box, shown, 'media-px') } : {}),
  }),
  boxOf: (target, place, shown) =>
    target.kind === 'moment' &&
    target.rect &&
    momentTimeOf(place.timeSec ?? 0) === momentTimeOf(target.timeSec)
      ? drawnBox(target.rect, shown)
      : undefined,
}

const PAGES_ADAPTER: AttachmentPointingAdapter = {
  space: 'page-pt',
  targetOf: (box, place, shown) => ({
    kind: 'area',
    page: place.page ?? 1,
    rect: naturalRect(box, shown, 'page-pt'),
  }),
  boxOf: (target, place, shown) =>
    target.kind === 'area' && target.page !== undefined && target.page === (place.page ?? 1)
      ? drawnBox(target.rect, shown)
      : undefined,
}

/**
 * How a viewer turns a drag into a note target and draws a note back, for the kinds that point
 * with boxes: an image in its pixels, a video's paused frame at its moment, a document page in
 * points (turned with the page). Lines and HTML pages point otherwise and have none.
 */
export function attachmentPointingAdapter(
  viewer: AttachmentViewerKind,
): AttachmentPointingAdapter | undefined {
  if (viewer === 'image') return IMAGE_ADAPTER
  if (viewer === 'video') return VIDEO_ADAPTER
  if (viewer === 'pages') return PAGES_ADAPTER
  return undefined
}

/** A whole page, or a whole frame at a moment, as Capture's target with no crop. */
export function attachmentWholeTarget(
  viewer: AttachmentViewerKind,
  place: AttachmentPlace,
  shown: ShownMedia,
): ChatAppNoteTarget | undefined {
  const whole: ChatAppNoteRect = {
    x: 0,
    y: 0,
    width: shown.naturalWidth,
    height: shown.naturalHeight,
    space: viewer === 'pages' ? 'page-pt' : 'media-px',
  }
  if (viewer === 'image') return { kind: 'area', rect: whole }
  if (viewer === 'video') return { kind: 'moment', timeSec: momentTimeOf(place.timeSec ?? 0) }
  if (viewer === 'pages') return { kind: 'area', page: place.page ?? 1, rect: whole }
  return undefined
}

/**
 * Lines of a text document as a note target: 1-based and inclusive, in order, inside the file,
 * with the lines as they read now (cut as tools cut a quote) and the exact words selected, if any.
 */
export function attachmentLinesTarget(
  lines: readonly string[],
  startLine: number,
  endLine: number,
  selection?: string,
): AppNoteLinesTarget {
  const last = Math.max(lines.length, 1)
  const start = clamp(Math.min(startLine, endLine), last) || 1
  const end = Math.max(clamp(Math.max(startLine, endLine), last), start)
  const picked = selection?.trim() ? selection.slice(0, CHAT_APP_NOTE_QUOTE_MAX) : ''
  return {
    kind: 'lines',
    startLine: start,
    endLine: end,
    quote: appNoteLinesQuote(lines, start, end),
    ...(picked ? { selection: picked } : {}),
  }
}

function onFile(note: AppNote, file: string): boolean {
  return note.source?.kind === 'attachment' && note.source.file === file
}

/**
 * The notes on one file: the composer's, numbered as the composer numbers them (in the order made,
 * whatever file), and the agent's, each numbered by its place in its own reply (as its tool row and
 * the thread say); and how many of the composer's are on other files.
 */
export function attachmentFileNotes(
  composer: readonly AppNote[],
  agentReplies: readonly (readonly AppNote[])[],
  file: string,
): AttachmentFileNotes {
  const mine = appNoteRowsUnderHead(composer).filter((row) => row.file === file)
  const agent = agentReplies.flatMap((reply) =>
    appNoteRowsUnderHead(reply).filter((row) => row.agent && row.file === file),
  )
  return {
    mine,
    agent,
    drawn: [
      ...composer.filter((note) => onFile(note, file)),
      ...agentReplies.flatMap((reply) =>
        reply.filter((note) => note.author === 'agent' && onFile(note, file)),
      ),
    ],
    elsewhere: composer.length - mine.length,
  }
}

/**
 * Where each note on a document sits along it, for the ticks by the scrollbar: its page among the
 * pages' heights, or its first line among the lines.
 */
export function attachmentNoteTicks(
  notes: readonly AppNote[],
  extent: { pageHeights?: readonly number[]; lineCount?: number },
): AttachmentNoteTick[] {
  const heights = extent.pageHeights ?? []
  const total = heights.reduce((sum, height) => sum + height, 0)
  const lineCount = extent.lineCount ?? 0
  return notes.flatMap((note) => {
    const first = note.targets[0]
    const agent = note.author === 'agent'
    if (first?.kind === 'lines' && lineCount > 0)
      return [{ noteId: note.id, at: (first.startLine - 1) / lineCount, agent }]
    if (first?.kind === 'area' && first.page !== undefined && total > 0) {
      const before = heights.slice(0, first.page - 1).reduce((sum, height) => sum + height, 0)
      return [{ noteId: note.id, at: (before + first.rect.y) / total, agent }]
    }
    return []
  })
}

/** Where a note opens a file: its moment, its page or its first line. */
export function attachmentPlaceOf(target: ChatAppNoteTarget | undefined): AttachmentPlace {
  if (target?.kind === 'moment') return { timeSec: target.timeSec }
  if (target?.kind === 'area' && target.page !== undefined) return { page: target.page }
  if (target?.kind === 'lines') return { line: target.startLine }
  return {}
}

/**
 * The flags on a video's scrubber: one per second the file's notes have a moment at (a note on two
 * seconds has two), where along the video it sits, its first note's badge and whose. Notes at the
 * same second share one flag with their count (`1 +2`), every one of them kept on it in turn. Pure.
 */
export function attachmentVideoFlags(
  notes: AttachmentFileNotes,
  durationSec: number,
  shownNoteId?: string | null,
): AttachmentVideoFlag[] {
  const rows = new Map([...notes.mine, ...notes.agent].map((row) => [row.id, row]))
  const seconds = new Map<number, { timeSec: number; rows: AppNoteRow[] }>()
  for (const note of notes.drawn) {
    const row = rows.get(note.id)
    if (!row) continue
    for (const target of note.targets) {
      if (target.kind !== 'moment') continue
      const second = Math.floor(target.timeSec)
      const at = seconds.get(second) ?? { timeSec: target.timeSec, rows: [] }
      if (!at.rows.includes(row)) at.rows.push(row)
      seconds.set(second, at)
    }
  }
  return [...seconds.values()].map(({ timeSec, rows: here }) => {
    const first = here[0]!
    const time = momentClock(timeSec)
    const count = here.length
    const noteLabel = (row: AppNoteRow) =>
      row.agent
        ? ATTACHMENT_POINTING_TEXT.agentNoteAt(row.number, time)
        : ATTACHMENT_POINTING_TEXT.noteAt(row.number, time)
    const turn = count > 1 && shownNoteId ? here.findIndex((row) => row.id === shownNoteId) : -1
    const shown = here[turn]
    const flag = {
      noteId: first.id,
      noteIds: here.map((row) => row.id),
      count,
      timeSec,
      at: durationSec > 0 ? Math.min(timeSec / durationSec, 1) : 0,
    }
    if (shown)
      return {
        ...flag,
        badge: ATTACHMENT_POINTING_TEXT.flagShownBadge(shown.number, turn + 1, count),
        agent: shown.agent,
        label: ATTACHMENT_POINTING_TEXT.flagShown(noteLabel(shown), turn + 1, count),
      }
    return {
      ...flag,
      badge:
        count > 1 ? ATTACHMENT_POINTING_TEXT.flagBadge(first.number, count) : String(first.number),
      agent: here.every((row) => row.agent),
      label: count > 1 ? ATTACHMENT_POINTING_TEXT.notesAt(count, time) : noteLabel(first),
    }
  })
}

/**
 * The note a flag shows when pressed, given the one shown now: its first, then each of the others
 * in turn, so every note at that second stays reachable. Pure.
 */
export function attachmentVideoFlagNote(
  flag: Pick<AttachmentVideoFlag, 'noteIds'>,
  shownNoteId: string | null | undefined,
): string {
  const at = shownNoteId ? flag.noteIds.indexOf(shownNoteId) : -1
  return flag.noteIds[(at + 1) % flag.noteIds.length]!
}

/** How many of the person's notes and the agent's are on one page. Pure. */
export function attachmentPageNoteCount(
  notes: readonly AppNote[],
  page: number,
): AttachmentPageNoteCount {
  const on = notes.filter((note) =>
    note.targets.some((target) => target.kind === 'area' && target.page === page),
  )
  const agent = on.filter((note) => note.author === 'agent').length
  return { page, mine: on.length - agent, agent }
}

/** How many of the person's notes and the agent's are on each page. Pure. */
export function attachmentPageNoteCounts(
  notes: readonly AppNote[],
  pageCount: number,
): AttachmentPageNoteCount[] {
  return Array.from({ length: pageCount }, (_, index) => attachmentPageNoteCount(notes, index + 1))
}

/** The signed address of one page's picture: the file's own address with `page`. Pure. */
export function attachmentPageUri(url: string, page: number): string {
  const [base, hash] = url.split('#', 2)
  const joined = `${base}${base!.includes('?') ? '&' : '?'}page=${page}`
  return hash === undefined ? joined : `${joined}#${hash}`
}

const isRelativeToServer = (url: string): boolean => url.startsWith('/') && !url.startsWith('//')

const onBackend = (url: string, apiBaseUrl: string): string =>
  isRelativeToServer(url) ? `${apiBaseUrl.replace(/\/+$/, '')}${url}` : url

/**
 * A file's signed addresses (`POST /chat-attachments/media-url` answers them relative to the
 * server) on the backend the app talks to, so a page, picture or frame loads from any origin (the
 * phone, the desktop app); a full or fixed address, or none known, is left as it is. Pure.
 */
export function attachmentMediaOn<T extends { url: string; stillUrl?: string }>(
  media: T,
  apiBaseUrl: string | null,
): T {
  if (!apiBaseUrl) return media
  return {
    ...media,
    url: onBackend(media.url, apiBaseUrl),
    ...(media.stillUrl ? { stillUrl: onBackend(media.stillUrl, apiBaseUrl) } : {}),
  }
}

/** The file's size as a viewer's header shows it after the name (`· 412 KB`), once the backend gave it. Pure. */
export function attachmentSizeLabel(
  media:
    | { status: 'loading' }
    | { status: 'failed'; error: string }
    | { status: 'ready'; media: { url: string; expiresAt: string; size?: number } },
): string | null {
  const size = media.status === 'ready' ? formatBytes(media.media.size) : null
  return size ? ATTACHMENT_POINTING_TEXT.fileSize(size) : null
}
