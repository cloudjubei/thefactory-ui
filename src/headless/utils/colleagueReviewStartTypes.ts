import type { ColleagueReview, WorkScope } from 'thefactory-tools/types'
import type { ChatContext } from '../api'
import type { ChatAttachmentFile } from '../api/chatAttachmentUploadTypes'
import type { TicketPlanBody } from './groupTicketTypes'

/** How a round is reviewed: in the ticket's review chat, or as a run whose approval the person decides at. */
export type ColleagueReviewMode = 'inline' | 'process'

/**
 * What starting a round sends: the pasted update and its files' paths in the
 * review's chat, or an update the watched Slack thread brought, by its id, with
 * the person's edit of its text.
 */
export interface ColleagueReviewStartBody extends TicketPlanBody {
  text?: string
  offerId?: string
  attachments?: string[]
  /** Start though some of the update's files are no longer in Slack: those are left out. */
  withoutMissingFiles?: boolean
  /** How the round is reviewed; the group's default when left out. */
  mode?: ColleagueReviewMode
}

interface ColleagueReviewRoundStarted {
  /** The round just started. */
  round: number
  review: ColleagueReview
}

/** A round started inline: a turn of the ticket's review chat. */
export interface ColleagueReviewStartedInline extends ColleagueReviewRoundStarted {
  mode: 'inline'
  context: ChatContext
  chatContextId: string
  /** The review chat was there already: this round carries on in it. */
  alreadyOpen: boolean
  /** Whether its agent is now working. */
  turnStarted: boolean
}

/** A round started as a run: everything about it is in the run, and no chat was opened for it. */
export interface ColleagueReviewStartedInRun extends ColleagueReviewRoundStarted {
  mode: 'process'
  /** The run the round is reviewed in. */
  runId: string
  /** Who the run is for — the group — where the run is opened. */
  scope: WorkScope
}

/** A round started, the way it is reviewed. */
export type ColleagueReviewStarted = ColleagueReviewStartedInline | ColleagueReviewStartedInRun

/** Where a started round opens: the run it is reviewed in, under its group, or its review chat. */
export type ReviewStartedDestination =
  | { kind: 'chat'; context: ChatContext }
  | { kind: 'run'; scope: WorkScope; runId: string }

/** One of an update's files from Slack as the paste box lists it. */
export interface ReviewBoxSlackFile {
  name: string
  /** A start found it no longer in Slack. */
  missing: boolean
}

/** A file the person attached to an update; `path` once it is uploaded, so a retry sends it once. */
export interface ReviewDraftFile {
  file: ChatAttachmentFile
  path?: string
}

/** An update as the paste box holds it. */
export interface ReviewDraft {
  text: string
  files: ReviewDraftFile[]
}

/** Where starting a round is: its files going up, then the round itself. */
export type ReviewStartPhase =
  | { step: 'uploading'; done: number; total: number }
  | { step: 'starting' }

/** What came of starting a round: the round, or why not with the draft to try again from. */
export type ReviewStartOutcome =
  | { ok: true; started: ColleagueReviewStarted }
  | { ok: false; error: string; draft: ReviewDraft; missingFiles?: string[] }

/** An update the watched Slack thread brought, as the paste box starts from it. */
export interface ReviewBoxOffer {
  id: string
  author: string
  postedAt: string
  /** Only an https link. */
  permalink?: string
  /** The names of the files it came with: the backend fetches them from Slack itself. */
  files: string[]
  /** Its text as Slack had it; absent while it is read. */
  text?: string
  /** Its files a start found no longer in Slack: the next start goes without them. */
  missing?: string[]
}

/** The paste box, open on one ticket. */
export interface ReviewPasteBox {
  ticketKey: string
  /** The ticket has a review: this starts its next round. */
  nextRound: boolean
  draft: ReviewDraft
  /** The Slack update it starts from, when it does. */
  offer?: ReviewBoxOffer
  /** Why the last start did not go through. */
  error?: string
  /** How the person picked to review it; the group's default until they pick. */
  mode?: ColleagueReviewMode
}

/** Sends one file into the review's chat; resolves to its path there. */
export type ReviewFileUpload = (context: ChatContext, file: ChatAttachmentFile) => Promise<string>
