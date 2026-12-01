/** A tool call as its row shows it: a catalogue call (`useTool`) as the tool it called, with that tool's arguments. */
export type DisplayToolCall = {
  name: string
  arguments: unknown
  /** The model reached the tool through the catalogue rather than calling it directly. */
  viaCatalogue: boolean
}

/** What a `findTools` row reads: what was looked up, and the tools found once the lookup finished. */
export type FindToolsRowView = {
  label: string
  query?: string
  /** The tools the lookup returned, by name; absent while it runs or when it failed. */
  names?: string[]
  /** The one line under the row naming what was found. */
  foundLine?: string
}
