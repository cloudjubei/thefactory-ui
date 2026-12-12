import type { SignOffOutputActions, SignOffOutputSectionView } from './groupSignOffTypes'
import type { VideoSource } from './videoPlaybackTypes'

/** What a sign-off's attached file is shown as, once its filed item is read. */
export type SignOffAttachmentMedia =
  | { kind: 'loading' }
  | { kind: 'image'; url: string }
  | { kind: 'video'; source: VideoSource }
  | { kind: 'file' }

/** A file left out of the sign-off whose lines still speak of it: flagged, for the person to reword. */
export type SignOffAttachmentFlag = {
  name: string
  lines: string[]
}

/** The document a Slack preview posts, and what edits it: attaching a filed item is an edit of it. */
export type SignOffAttachmentEditTarget = {
  section: SignOffOutputSectionView
  actions: SignOffOutputActions
}
