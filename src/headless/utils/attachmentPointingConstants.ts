import type { FilePreviewForm, FilePreviewKind } from 'thefactory-tools/types'
import type { AppPointingMode } from './appNotesTypes'
import type { AttachmentViewerKind } from './attachmentPointingTypes'

/** Which viewer shows each preview form; `none` has no viewer and no notes. */
export const ATTACHMENT_VIEWER_OF_FORM: Readonly<
  Record<Exclude<FilePreviewForm, 'none'>, AttachmentViewerKind>
> = {
  picture: 'image',
  video: 'video',
  pages: 'pages',
  lines: 'lines',
  webPage: 'webPage',
}

/**
 * The pointing modes each kind of file offers, in the bar's order. Pick needs something to click
 * (a page's elements, a document's blocks or lines); Mark drags a box (or across words in
 * Markdown); code and text take their lines by Pick alone.
 */
export const ATTACHMENT_POINTING_MODES_OF: Readonly<
  Record<AttachmentViewerKind | 'markdown', readonly AppPointingMode[]>
> = {
  image: ['browse', 'mark', 'capture'],
  video: ['browse', 'mark', 'capture'],
  pages: ['browse', 'mark', 'capture'],
  markdown: ['browse', 'pick', 'mark', 'capture'],
  lines: ['browse', 'pick', 'capture'],
  webPage: ['browse', 'pick', 'mark', 'capture'],
}

/** The mode pointing starts in on each kind of file. */
export const ATTACHMENT_POINTING_FIRST_MODE: Readonly<
  Record<AttachmentViewerKind | 'markdown', AppPointingMode>
> = {
  image: 'mark',
  video: 'mark',
  pages: 'mark',
  markdown: 'pick',
  lines: 'pick',
  webPage: 'pick',
}

/** A moment is kept to a tenth of a second: a player's time is finer than a person can point. */
export const ATTACHMENT_MOMENT_STEPS_PER_SEC = 10

/** What each kind of file is called on the bar's where line. */
export const ATTACHMENT_KIND_NAMES: Readonly<Record<FilePreviewKind, string>> = {
  image: 'Image',
  video: 'Video',
  pdf: 'PDF',
  markdown: 'Markdown',
  text: 'Text',
  html: 'HTML file',
  binary: 'File',
}

/**
 * The text documents the where line calls `Text`, by extension (a file with none, too): plain words
 * and tables. Every other text document is code, config or data and reads `Code`.
 */
export const ATTACHMENT_PLAIN_TEXT_EXTENSIONS: ReadonlySet<string> = new Set([
  'txt',
  'log',
  'csv',
  'tsv',
])

/** How long before a PDF tile's signed page address runs out that it is asked for again. */
export const CHAT_PDF_PAGE_RENEW_MS = 60_000

/**
 * The least time a PDF's signed address is held from its answer, however the device's clock reads
 * its end: a clock running ahead of the backend's would count every answer as run out.
 */
export const CHAT_PDF_PAGE_HOLD_MIN_MS = 5 * 60_000

/** What a text document that is not plain text is called on the where line. */
export const ATTACHMENT_CODE_KIND_NAME = 'Code'

export const ATTACHMENT_POINTING_TEXT = {
  pointingAt: (name: string) => `Pointing at ${name}`,
  pointAtIt: 'Point at it',
  pointAt: (name: string) => `Point at ${name}`,
  fullScreen: 'Full screen',
  besideChat: 'Beside the chat',
  fileFullScreen: (name: string) => `${name} full screen`,
  close: 'Close',
  remove: (name: string) => `Remove ${name}`,
  pages: 'Pages',
  outline: 'Outline',
  sideBar: (label: string) => `Show or hide ${label}`,
  fileSize: (size: string) => `· ${size}`,
  pictureOf: (number: number) => `Picture of note ${number}`,
  whereSize: (kind: string, width: number, height: number) => `${kind} · ${width} × ${height}`,
  wherePage: (kind: string, at: number, of: number) => `${kind} · page ${at} of ${of}`,
  whereLines: (kind: string, from: number, to: number, of: number) =>
    `${kind} · lines ${from}–${to} of ${of}`,
  whereHeading: (kind: string, heading: string) => `${kind} · ${heading}`,
  wherePaused: (kind: string, time: string) => `${kind} · paused at ${time}`,
  wherePlaying: (kind: string, time: string) => `${kind} · at ${time}`,
  leftTheFile: 'Left the file',
  leftTheFileNow: (address: string) => `Left the file · now ${address}`,
  leftTheFileAt: (address: string) => `Left the file · ${address}`,
  anotherPage: 'another page',
  whereLeft: (name: string) => `Website · left ${name}`,
  backToTheFile: 'Back to the file',
  openHere: 'Open here in the in-app browser',
  earlierId: (messageId: string, noteId: string) => `earlier:${messageId}:${noteId}`,
  yourMessageAt: (time: string) => (time ? `your message ${time}` : 'your message'),
  agentMessageAt: (time: string) => (time ? `agent’s message ${time}` : 'agent’s message'),
  play: 'Play',
  pause: 'Pause',
  playFile: (name: string) => `Play ${name}`,
  pauseFile: (name: string) => `Pause ${name}`,
  muteFile: (name: string) => `Mute ${name}`,
  unmuteFile: (name: string) => `Unmute ${name}`,
  seek: 'Seek',
  clock: (at: string, of: string) => `${at} / ${of}`,
  loading: 'Opening the file…',
  noteAt: (number: number, time: string) => `Note ${number} at ${time}`,
  agentNoteAt: (number: number, time: string) => `Agent note ${number} at ${time}`,
  notesAt: (count: number, time: string) => `${count} notes at ${time}`,
  flagBadge: (number: number, count: number) => `${number} +${count - 1}`,
  flagShownBadge: (number: number, turn: number, count: number) => `${number} · ${turn}/${count}`,
  flagShown: (note: string, turn: number, count: number) => `${note} · ${turn} of ${count}`,
  showNote: (number: number) => `Show note ${number}`,
  showAgentNote: (number: number) => `Show agent note ${number}`,
  showFile: 'Show file',
  printOrShare: 'Print or share',
} as const

/** The bar's hint for each mode on each kind of file. */
export const ATTACHMENT_POINTING_HINTS: Readonly<
  Record<AttachmentViewerKind | 'markdown', Partial<Record<AppPointingMode, string>>>
> = {
  image: {
    browse: 'Browse: zoom and look around',
    mark: 'Mark: drag across an area',
    capture: 'Capture: drag across the image to crop it',
  },
  video: {
    browse: 'Browse: play and look around',
    mark: 'Mark: pause, then drag across the frame or press for the whole moment',
    capture: 'Capture: pause, then crop the frame',
  },
  pages: {
    browse: 'Browse: read, find and select text',
    mark: 'Mark: drag across an area of a page',
    capture: 'Capture: crop a page, or press for the whole page',
  },
  markdown: {
    browse: 'Browse: read the file as normal',
    pick: 'Pick: click a heading, paragraph, row or list item',
    mark: 'Mark: drag across words',
    capture: 'Capture: the lines in view',
  },
  lines: {
    browse: 'Browse: read the file as normal',
    pick: 'Pick: click a line number, or drag across lines or words',
    capture: 'Capture: the lines in view',
  },
  webPage: {
    browse: 'Browse: use the page as normal',
    pick: 'Pick: click anything to add a note',
    mark: 'Mark: drag across an area',
    capture: 'Capture: take a picture of the page and crop it',
  },
}
