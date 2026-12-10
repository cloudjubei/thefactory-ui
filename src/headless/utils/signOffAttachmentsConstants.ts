import type { VideoAttachmentView } from './videoAttachmentTypes'

/** A line a removed citation leaves with no words: only a bullet, a dash or punctuation. */
export const SIGN_OFF_ATTACHMENT_BARE_LINE = /^[\s•*\-–—:;,.]*$/

/** Space left before punctuation once a citation is gone. */
export const SIGN_OFF_ATTACHMENT_SPACE_BEFORE_PUNCTUATION = /\s+([,.;:])/g

/** What the attachments on a sign-off's Slack preview say. */
export const SIGN_OFF_ATTACHMENTS_TEXT = {
  remove: (name: string) => `Remove ${name}`,
  open: (name: string) => `Open ${name}`,
  fullScreen: (name: string) => `${name} full screen`,
  edit: 'Edit',
  save: 'Save',
  saving: 'Saving…',
  cancel: 'Cancel',
  flagged: (name: string) => `Removed ${name}. The message still mentions it:`,
} as const

/** How the chat's video card shows a filed recording: ready to play, with no digest of its own. */
export const SIGN_OFF_ATTACHMENT_VIDEO_VIEW: VideoAttachmentView = {
  state: 'ready',
  canSetUp: false,
  steps: [],
}
