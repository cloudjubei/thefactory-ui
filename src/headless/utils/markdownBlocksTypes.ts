/** A block of a Markdown file a person can pick: what it is and the lines it spans. */
export type MarkdownBlockKind =
  | 'heading'
  | 'paragraph'
  | 'listItem'
  | 'tableRow'
  | 'code'
  | 'quote'
  | 'rule'

export type MarkdownBlock = {
  kind: MarkdownBlockKind
  /** 1-based, inclusive. */
  startLine: number
  endLine: number
  /** Its words on one line, without the Markdown marks. */
  text: string
  /** A heading's level, 1 to 6. */
  level?: number
}

/** One heading of a Markdown file's outline. */
export type MarkdownOutlineEntry = { text: string; level: number; line: number }
