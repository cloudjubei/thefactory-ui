import type { SignOffOutputActions, SignOffOutputSectionView } from './groupSignOffTypes'
import type { VideoSource } from './videoPlaybackTypes'

/** What a sign-off's attached file is shown as, once its filed item is read. */
export type SignOffAttachmentMedia =
  | { kind: 'loading' }
  | { kind: 'image'; url: string }
  | { kind: 'video'; source: VideoSource }
  | { kind: 'file' }

/** The message with one attachment taken out, and each line that still speaks of it. */
export type SignOffAttachmentRemoval = {
  text: string
  flagged: string[]
}

/** A removed attachment whose lines still speak of it: the edit stays open on them. */
export type SignOffAttachmentFlag = {
  name: string
  lines: string[]
}

/** The document a Slack preview posts, and what edits it: removing an attachment is an edit of it. */
export type SignOffAttachmentEditTarget = {
  section: SignOffOutputSectionView
  actions: SignOffOutputActions
}
