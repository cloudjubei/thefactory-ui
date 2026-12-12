import type { EvidenceLink } from './evidenceReferenceTypes'
import type { SignOffTextSegment } from './groupSignOffTypes'
import type { ProcessDeliveryLink } from './processDeliveryTypes'

/** Where a ticket update goes: the group's watched channel, or the thread it watches. */
export interface TicketUpdateChannel {
  kind: 'channel' | 'thread'
  /** The channel's name, once Slack named it. */
  name?: string
  permalink: string
}

/** A ticket update once it was posted. */
export interface TicketUpdatePosted {
  channel: string
  ts: string
  permalink: string
  postedAt: string
  /** What came of moving each of its tickets to the group's in-review status, in the order linked; absent when none was tried. */
  inReviewMoves?: TicketUpdateInReviewMove[]
}

/** Moving one of a posted update's tickets to the group's in-review status. */
export interface TicketUpdateInReviewMove {
  ticketKey: string
  /** When the move was last tried. */
  at: string
  move: {
    moved: boolean
    /** The status it was to move to. */
    status: string
    /** The status it left, when it moved. */
    from?: string
    /** Moved, or there already, in a line. */
    detail?: string
    /** Why it was not moved. */
    error?: string
  }
  /** The ticket tracker refused the move: trying it again is offered. */
  canRetry: boolean
}

/** What posting an update will do to its tickets, as the backend says before it is posted. */
export interface TicketUpdateInReviewPlan {
  /** Every ticket the work takes, each of which posting moves. */
  ticketKeys: string[]
  /** The group's in-review status: what posting moves the tickets to, unless `warning` says why not. */
  status?: string
  /** Why posting will not move the ticket, and how to have it moved, in a sentence. */
  warning?: string
}

/** A line under a posted update about one ticket's move to in review, with its "Try again". */
export interface TicketUpdateInReviewView {
  /** Where the ticket moved, why it did not, or that it is moving now. */
  line: string
  /** The ticket did not move. */
  failed: boolean
  canRetry: boolean
  retrying: boolean
  button: string
  /** Why the last "Try again" failed. */
  error?: string
}

/** A file that goes with a ticket update: its name, and what its bytes are read by. */
export interface TicketUpdateAttachment {
  name: string
  mediaType?: string
  /** The store it is filed in. */
  projectId: string
  evidenceId: string
  /** Where its bytes are downloaded, relative to `/api/v1`. */
  downloadPath: string
}

/** What an attached file is shown as. */
export type TicketUpdateFileKind = 'image' | 'video' | 'audio' | 'pdf' | 'text' | 'file'

/** One file on the ticket update card. */
export interface TicketUpdateCardFile {
  key: string
  name: string
  projectId: string
  evidenceId: string
  /** The filed item it is, to open as its evidence chip does: a picture large, a recording playing. */
  link: EvidenceLink
  /** What it is shown as: a picture, a recording, a sound, a PDF, words, or any other file. */
  kind: TicketUpdateFileKind
  /** Its media type, as filed: what its file-type icon is drawn from. */
  mediaType?: string
  /** A picture, drawn small beside its name. */
  thumbnail?: { mediaType: string }
}

/** The ticket update a sign-off offers, as `GET …/ticket-update` answers it. */
export interface TicketUpdateData {
  /** The sign-off shows it: offered now, or posted already. */
  offered: boolean
  /** The shared output's label, e.g. "Slack Message". */
  label?: string
  /** The post, word for word, as it goes out. */
  text?: string
  channel?: TicketUpdateChannel
  /** Why it cannot be posted now; empty when it can, or once it was. */
  problems: string[]
  /** The files that go with the post — those its text names in backticks — before it is posted and after. */
  attachments?: TicketUpdateAttachment[]
  posted?: TicketUpdatePosted
  /** A person may post their own words now: where they start from. */
  edit?: TicketUpdateEdit
  /** Not posted yet, for work with a ticket: what posting will do to it. */
  inReviewPlan?: TicketUpdateInReviewPlan
}

/** The note a ticket update is written from: a group's note, or a project's. */
export interface TicketUpdateTemplate {
  label: string
  noteId: string
  groupId?: string
  projectId?: string
}

/** What a person's own post starts from: the written output, else its template filled in so far. */
export interface TicketUpdateEdit {
  text: string
  draft: boolean
  template?: TicketUpdateTemplate
}

/** One work's ticket update, as `TicketUpdateStore` keeps it. */
export interface TicketUpdateState {
  data: TicketUpdateData | undefined
  readError: string | null
  /** The post is on its way. */
  posting: boolean
  /** Why the last post failed. */
  error: string | null
  /** The person's own words, once they typed any. */
  draft?: string
  /** The tickets' refused moves to in review are being tried again. */
  retryingMove?: boolean
  /** Why the last "Try again" of those moves failed. */
  moveError?: string | null
}

/** The ticket update a person writes and posts themselves, before the sign-off. */
export interface TicketUpdateDraftView {
  title: string
  label: string
  /** The words to post: what the person typed, else where they start from. */
  text: string
  /** Where the words start from, in a line. */
  from?: string
  templateLink?: { label: string; path: string }
  where: string
  channelLink?: ProcessDeliveryLink
  canPost: boolean
  posting: boolean
  button: string
  postedLine?: string
  postedLink?: ProcessDeliveryLink
  /** Each ticket's move to in review once posted, in the order linked, when any was tried. */
  inReviewMoves?: TicketUpdateInReviewView[]
  /** Before posting, for work with a ticket: where posting moves it, or why it will not. */
  inReviewPlan?: TicketUpdateInReviewView
  error?: string
  confirm: { title: string; body: string; confirm: string; cancel: string }
}

/** Where the card stands: ready to post, held back, on its way, or posted. */
export type TicketUpdatePhase = 'ready' | 'blocked' | 'posting' | 'posted'

/** The ticket update card on a sign-off. */
export interface TicketUpdateCardView {
  phase: TicketUpdatePhase
  title: string
  label: string
  /** The post, word for word; absent until it is written. */
  text?: string
  /** The post split so each placeholder left stands out. */
  segments: SignOffTextSegment[]
  /** Where it goes, in a line. */
  where: string
  channelLink?: ProcessDeliveryLink
  /** The files attached to the post, when any are: before posting and after. */
  attachments?: { label: string; files: TicketUpdateCardFile[] }
  /** How a file is attached — named in the words in backticks — until the post goes. */
  attachHint?: string
  problems: string[]
  canPost: boolean
  button: string
  postedLine?: string
  postedLink?: ProcessDeliveryLink
  /** Each ticket's move to in review once posted, in the order linked, when any was tried. */
  inReviewMoves?: TicketUpdateInReviewView[]
  /** Before posting, for work with a ticket: where posting moves it, or why it will not. */
  inReviewPlan?: TicketUpdateInReviewView
  error?: string
  confirm: { title: string; body: string; confirm: string; cancel: string }
}
