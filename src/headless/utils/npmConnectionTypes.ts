import type { NpmConnectionCheck } from 'thefactory-tools/types'

/** What the npm connection form holds while typing: the token and an optional registry. */
export interface NpmConnectionDraft {
  token: string
  registry: string
}

/** A check of an npm connection: on its way, what the registry said, or why it could not ask. */
export type NpmConnectionCheckState =
  | { state: 'checking' }
  | { state: 'done'; result: NpmConnectionCheck; at: number }
  | { state: 'failed'; error: string }

/** What an npm connection's row says under its name, and what went wrong when something did. */
export interface NpmConnectionRowLines {
  line: string
  error?: string
}
