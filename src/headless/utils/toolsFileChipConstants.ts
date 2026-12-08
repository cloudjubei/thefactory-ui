import type { ToolsScope } from 'thefactory-tools/types'

/** Whose tools a tools file is in, when nothing names the owner. */
export const TOOLS_SCOPE_LABEL: Record<ToolsScope, string> = {
  project: 'Project tools',
  group: 'Group tools',
}

/** How many characters of a commit a tools file chip shows. */
export const TOOLS_FILE_CHIP_COMMIT_LENGTH = 7
