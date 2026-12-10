/** A filed item a Slack message cites, as `&<projectId>/evidence/<evidenceId>` in backticks. */
export type SignOffCitation = {
  /** The citation as written, without its backticks. */
  raw: string
  evidenceId: string
  projectId?: string
}

/** A Slack message read apart: its words, and the items it attaches. */
export type SignOffMessageParts = {
  /** The words, as the person edits them: everything above the trailing block of citations. */
  words: string
  /** Each item the message cites, in the words or the block, once, in the order first cited. */
  citations: SignOffCitation[]
  /** The items the words cite themselves. */
  citedInWords: ReadonlySet<string>
}

/** A filed item a sign-off could attach, as the sign-off lists it. */
export type SignOffFiledItem = {
  evidenceId: string
  projectId: string
  name: string
  mediaType?: string
  /** Where its bytes are downloaded; an item without (a link) cannot be attached. */
  downloadPath?: string
}
