import type { APP_NOTE_TOOL_NAMES } from 'thefactory-tools/constants'

/** One of the agent's pointing tools, by its bare name. */
export type AppNoteToolName = (typeof APP_NOTE_TOOL_NAMES)[number]

/** A pointing tool's row in the thread: what it did in words, and where (`note 1 · pricing-spec.pdf`). */
export type AppNoteToolRow = {
  label: string
  /** The short argument the row shows instead of the call's raw arguments; empty for none. */
  arg: string
}
