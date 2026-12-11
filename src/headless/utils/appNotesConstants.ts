import type {
  AppNote,
  AppNotePictureFit,
  AppNoteSource,
  AppPointingMode,
  AppPointingOptions,
  LiveAgentAppNotes,
} from './appNotesTypes'

export const APP_NOTE_ID_PREFIX = 'app-note-'

/** The `code` a send answers with when the backend refuses one of its notes. */
export const APP_NOTE_REFUSED_CODE = 'APP_NOTE_REFUSED'

/** The socket event for a note the chat's agent made, changed, removed or showed. */
export const APP_NOTE_CHANGED_EVENT = 'chats:app-note'

export const APP_NOTE_CHANGE_ACTIONS: readonly string[] = ['added', 'updated', 'removed', 'shown']

export const NO_APP_NOTES: readonly AppNote[] = []

export const NO_AGENT_REPLIES: readonly (readonly AppNote[])[] = []

/** No note changed since the chat's messages were read. */
export const APP_NOTE_NO_LIVE_CHANGES: LiveAgentAppNotes = {
  changed: new Map(),
  removed: new Set(),
}

/** A label's quoted text is cut to this many characters. */
export const APP_NOTE_LABEL_MAX_CHARS = 40

/** How long a note shown on the page flashes. */
export const APP_NOTE_FLASH_MS = 1600

/** Narrower than this, a page and its chat never sit side by side: the page takes the screen. */
export const PAGE_BESIDE_CHAT_MIN_WIDTH_PX = 720

/** Narrower than this, a note row puts its note box on a line of its own. */
export const APP_NOTE_ROW_NARROW_PX = 420

/** After a page is resized, its notes are placed again once it has kept its size this long. */
export const APP_PAGE_RELOCATE_SETTLE_MS = 150

/** A drag shorter than this, either way, is a press, not an area. */
export const APP_NOTE_MIN_MARK_PX = 6

export const APP_POINTING_DEFAULT_OPTIONS: AppPointingOptions = {
  keepPicking: true,
  pictures: true,
  numbers: true,
}

export const APP_POINTING_MODES: readonly {
  value: AppPointingMode
  label: string
  hint: string
}[] = [
  { value: 'browse', label: 'Browse', hint: 'Browse: use the page as normal' },
  { value: 'pick', label: 'Pick', hint: 'Pick: click anything to add a note' },
  { value: 'mark', label: 'Mark', hint: 'Mark: drag across an area' },
  { value: 'capture', label: 'Capture', hint: 'Capture: take a picture of the page and crop it' },
]

export const APP_POINTING_OPTIONS: readonly { key: keyof AppPointingOptions; label: string }[] = [
  { key: 'keepPicking', label: 'Keep picking after a note' },
  { key: 'pictures', label: 'Picture with each note' },
  { key: 'numbers', label: 'Numbers on the page' },
]

export const APP_NOTE_TEXT = {
  areaSize: (width: number, height: number) => `Area ${width} × ${height}`,
  where: (kind: string, page: string) => (page ? `${kind} · ${page}` : kind),
  count: (count: number) => (count === 1 ? '1 note' : `${count} notes`),
  forAgent: (count: string) => `${count} for the agent`,
  noteLabel: 'Note for the agent',
  notePlaceholder: 'Add a note for the agent…',
  showOnPage: 'Show it on the page',
  remove: (number: number) => `Remove note ${number}`,
  noteFor: (number: number) => `Note ${number} for the agent`,
  collapse: 'Collapse notes',
  moreBelow: 'More below',
  expand: 'Expand notes',
  agent: 'Agent',
  agentBadge: 'A',
  agentNote: (number: number) => `Agent note ${number}`,
  notesOnMessage: 'Notes',
  openNote: (number: number) => `Open note ${number}`,
  openAgentNote: (number: number) => `Open agent note ${number}`,
  group: (name: string, count: string) => `${name} · ${count}`,
  messagePlaceholder: 'Add a message (optional)…',
} as const

/** The note box a pick, mark or moment opens: its label and buttons. */
export const NOTE_FOR_AGENT_TEXT = {
  noteLabel: 'Note for the agent (optional)',
  cancel: 'Cancel',
  add: 'Add to message',
} as const

export const APP_POINTING_TEXT = {
  add: 'Add',
  attachFile: 'Attach a file',
  pointAtApp: 'Point at the app',
  pointAtAppHint: (name: string) => `${name}, beside this chat`,
  openWebsite: 'Open a website',
  openWebsiteHint: 'Any address, same tools',
  chooseProject: 'Which project?',
  chooseProjectHint: 'The page opens beside this chat.',
  appOf: (title: string) => `${title} app`,
  aProjectsApp: 'A project’s app',
  back: 'Back',
  pointingAt: (name: string) => `Pointing at ${name}`,
  appName: 'the app',
  websiteName: 'Website',
  modes: 'Mode',
  options: 'Options',
  close: 'Close',
  closeLabel: 'Stop pointing and close the page',
  chat: 'Chat',
  chatWithNotes: (count: string) => `Chat · ${count}`,
  pickTitle: (number: number) => `Pick ${number}`,
  markTitle: (number: number) => `Mark ${number}`,
  captureTitle: (number: number) => `Capture ${number}`,
  capturing: 'Taking a picture of the page…',
  cropHint: 'Drag across the picture to crop it',
  wholePicture: 'Whole picture',
  adding: 'Adding…',
  tryAgain: 'Try again',
  cancel: 'Cancel',
  capturePicture: 'Picture of the page',
  page: 'Page',
  markSurface: 'Drag across an area',
} as const

/**
 * A note's thumbnail never shrinks its picture below this many of the picture's pixels across: a
 * larger picture shows its top-left part, readable, instead of the whole squashed.
 */
export const APP_NOTE_PICTURE_READABLE_PX = 160

/** A note thumbnail's border, in pixels: its picture is laid out inside it. */
export const APP_NOTE_PICTURE_BORDER_PX = 1

/** How each source's pictures sit in a thumbnail; a note with no source reads as an app note. */
export const APP_NOTE_PICTURE_FIT_OF_SOURCE: Record<AppNoteSource['kind'], AppNotePictureFit> = {
  app: 'readable',
  website: 'readable',
  overseer: 'readable',
  attachment: 'whole',
}
