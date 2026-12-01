/** The catalogue tool that calls a tool kept out of the chat's core list, by name. */
export const USE_TOOL_NAME = 'useTool'

/** The catalogue tool that looks up tools kept out of the chat's core list. */
export const FIND_TOOLS_NAME = 'findTools'

export const FIND_TOOLS_COPY = {
  label: 'Looked up tools',
  noneFound: 'No tools found',
} as const
