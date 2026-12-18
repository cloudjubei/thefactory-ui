import type {
  ChatAppNoteMedia,
  ChatAppNoteRectSpace,
  ChatAppNoteTarget,
  ChatRecordingPageChange,
  FilePreviewKind,
} from 'thefactory-tools/types'
import type { AppNote, AppNoteRow, AppPointingMode, AttachmentPlace } from './appNotesTypes'

/** A box in CSS pixels over the media as it is drawn (the viewer's own coordinates). */
export type ViewBox = { x: number; y: number; width: number; height: number }

/** A quarter turn the viewer shows a document page in. */
export type PageRotation = 0 | 90 | 180 | 270

/**
 * The media as the viewer draws it: the size it is drawn at, and its own size in its note space
 * (natural pixels of an image or frame, or the points of a document page as it is stored, before
 * any turn).
 */
export type ShownMedia = {
  drawnWidth: number
  drawnHeight: number
  naturalWidth: number
  naturalHeight: number
  /** The turn a document page is shown in; none for images and videos. */
  rotation?: PageRotation
}

/** How the viewer shows a file, from its preview form: the one switch every viewer reads. */
export type AttachmentViewerKind = 'image' | 'video' | 'pages' | 'lines' | 'webPage'

/** A file attached in the chat, as a viewer and a note name it. */
export type AttachmentFile = {
  file: string
  media: ChatAppNoteMedia
  title: string
  viewer: AttachmentViewerKind
  /** What the Files preview takes it for: `markdown`, `text`, `pdf`… (its icon and where line). */
  preview: FilePreviewKind
  /** A recording of the in-app browser: the pages it visited, each at its second. */
  pagesVisited?: ChatRecordingPageChange[]
}

/** Turns a box drawn over the shown media into a note target at the current place, and back. */
export interface AttachmentPointingAdapter {
  space: ChatAppNoteRectSpace
  /** The viewer's box (CSS px over the shown media) → a note target at the current place. */
  targetOf(box: ViewBox, place: AttachmentPlace, shown: ShownMedia): ChatAppNoteTarget
  /** A target → the box to draw over the shown media, or undefined when it is not at the current place. */
  boxOf(target: ChatAppNoteTarget, place: AttachmentPlace, shown: ShownMedia): ViewBox | undefined
}

/** One mode the pointing bar offers on a file, with its hint. */
export type AttachmentPointingModeEntry = {
  value: AppPointingMode
  label: string
  hint: string
}

/** What the bar's second line says about where the viewer is: `PDF · page 2 of 4`. */
export type AttachmentWhereInput = {
  /** Natural size of an image. */
  size?: { width: number; height: number }
  /** A paged document's page shown, and how many it has. */
  page?: { at: number; of: number }
  /** A text document's lines in view, and how many it has. */
  lines?: { from: number; to: number; of: number }
  /** A Markdown document's heading in view. */
  heading?: string
  /** A video's time, and whether it is paused. */
  video?: { timeSec: number; paused: boolean }
}

/** A tick by the scrollbar for a note: where it sits along the document (0 at the top, 1 at the end). */
export type AttachmentNoteTick = {
  noteId: string
  at: number
  agent: boolean
}

/** A note waiting for its comment in the viewer's note box. */
export type AttachmentNoteDraft = {
  target: ChatAppNoteTarget
  /** `Mark 3`, `Pick 2`, `Capture 1`. */
  title: string
}

/** The notes the chat already sent on a file, shown faded and read only while pointing at it again. */
export type AttachmentEarlierNotes = {
  /** Numbered as their messages number them, each saying whose message and when. */
  rows: AppNoteRow[]
  /** Drawn dimmed on the file. */
  drawn: AppNote[]
}

/** A file's notes, split for the viewer and its notes panel. */
export type AttachmentFileNotes = {
  /** The composer's notes on this file, numbered as the composer's rows are. */
  mine: AppNoteRow[]
  /** The agent's notes on this file, each numbered by its place in its own reply. */
  agent: AppNoteRow[]
  /** The notes drawn on the file, the composer's and the agent's. */
  drawn: AppNote[]
  /** How many of the composer's notes are on other files. */
  elsewhere: number
  /** While pointing again from a sent note: the notes already sent on the file. */
  earlier?: AttachmentEarlierNotes
}

/**
 * The one switch a host gives a tile or a viewer for pointing: given, Point at it shows (in the
 * tile's hover callout and in the viewer's buttons); left out (sign-off, Try it, comparisons),
 * there is no Point at it anywhere.
 */
export type AttachmentTilePointing = {
  /** Point at it from a tile's callout: the host opens the file beside the chat, pointing. */
  onPointAt: (attachment: AttachmentFile) => void
}

/** An attachment as the one standard tile (chat, composer and sign-off) and its hover callout show it. */
export type AttachmentTile = {
  path: string
  name: string
  /** For its icon and its preview: what the Files preview takes it for. */
  preview: FilePreviewKind
  /** Set when a viewer opens it (and it can be pointed at). */
  attachment?: AttachmentFile
  /** Point at it, before Full screen: only with pointing on and a file a viewer shows. */
  point?: { label: string; title: string }
  fullScreen: { label: string }
  /** Remove: only where the host lets it go (the composer, sign-off). */
  remove?: { label: string }
  /** A video or a sound plays in its callout, a press there playing or pausing it. */
  plays?: AttachmentTilePlays
}

/**
 * How a tile's callout plays its file: a video or a sound, its press's label either way, and its
 * corner button's (it starts muted).
 */
export type AttachmentTilePlays = {
  kind: 'video' | 'audio'
  play: string
  pause: string
  mute: string
  unmute: string
}

/** A flag on a video's scrubber for the notes at one second: where along it, its badge and whose. */
export type AttachmentVideoFlag = {
  /** The first note at that second: the one the flag shows first. */
  noteId: string
  /** Every note at that second, in the order drawn: pressing again shows the next. */
  noteIds: string[]
  /** How many notes share the flag. */
  count: number
  timeSec: number
  /** 0 at the start, 1 at the end. */
  at: number
  /**
   * The first note's number, with the others counted: `1`, `1 +2`; while one of several is shown,
   * its number and turn: `2 · 2/3`.
   */
  badge: string
  /** Every note on it is the agent's, or the one shown now is. */
  agent: boolean
  /** `Note 1 at 0:13`, `Agent note 1 at 0:20`, `3 notes at 0:13`, `Note 2 at 0:13 · 2 of 3`. */
  label: string
}

/** An HTML file's page that left the file, as the viewer's header and the pointing bar say it. */
export type AttachmentLeftFile = {
  /** `acme.com/pricing`, or empty when the page gave none. */
  address: string
  /** Under the header's name: `Left the file · now acme.com/pricing`. */
  caption: string
  /** The phone's shorter caption: `Left the file · acme.com/pricing`. */
  phoneCaption: string
  /** The bar's where line: `Website · left welcome-v2.html`. */
  where: string
  /** The button that loads the file again. */
  back: string
  /**
   * Beside it: the page's address opened in the in-app browser, where Pick works; none when the
   * page gave no address.
   */
  openHere: { label: string; url: string } | null
}

/** What pointing at a file points at now: the file, or the page an HTML file went to. */
export type AttachmentPointingPlace = {
  /** `Pointing at welcome-v2.html`, or `Pointing at acme.com/pricing` once it left. */
  title: string
  /** Set once an HTML file's page left the file: notes made then are on that website. */
  left: AttachmentLeftFile | null
}

/** How many of the person's notes and the agent's are on one page, for its thumbnail. */
export type AttachmentPageNoteCount = { page: number; mine: number; agent: number }
