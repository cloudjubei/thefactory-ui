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
  editMessage: 'Edit message',
  uncited: 'Not cited in the message',
  attached: 'Attached',
  add: 'Add',
  addOne: (name: string) => `Attach ${name}`,
  filed: 'Filed for this work',
  noneFiled: 'Everything filed is attached.',
  fromDisk: 'From your disk',
  close: 'Done',
} as const

/** How much of a file's words its preview shows. */
export const SIGN_OFF_ATTACHMENT_PREVIEW_MAX_CHARS = 20_000
