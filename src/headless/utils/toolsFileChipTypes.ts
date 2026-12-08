import type { ToolsScope } from 'thefactory-tools/types'

/** A tools file as a chip shows it: whose tools, its path, and the commit it was read at once a run read it. */
export type ToolsFileChipView = {
  path: string
  scope: ToolsScope
  /** The tools project it was read from, once a run read it. */
  toolsProjectId?: string
  /** Whose tools, when the place showing it knows them by name. */
  ownerLabel?: string
  /** The commit it was read at, short. */
  commit?: string
}
