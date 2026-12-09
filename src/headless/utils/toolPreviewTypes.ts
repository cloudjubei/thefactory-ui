import type { StoryStatus } from './status'

/** A feature as a plain card draws it, from what a story write answered. */
export interface PlainFeatureCardData {
  id: string
  title: string
  description?: string
  status: StoryStatus
}

/** One file's lines a `grepFiles` query found: matches (`12:text`), lines around them (`11-text`) and `--` between groups. */
export interface GrepFileMatches {
  path: string
  matches: number
  lines: string[]
}

/** A line of a `grepFiles` answer read as part of one file: the file, the line without the file's path, and whether it matched. */
export interface GrepLineAt {
  path: string
  text: string
  match: boolean
}

/** What one `grepFiles` query answered: its error, or the files it matched in and any notices that came with them. */
export type GrepQueryView =
  | { kind: 'error'; error: string }
  | {
      kind: 'found'
      files: GrepFileMatches[]
      matches: number
      /** All the matches there were, when the query's limit or the call's room cut them short. */
      totalMatches?: number
      notes: string[]
    }
