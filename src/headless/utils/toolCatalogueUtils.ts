import type { ChatMessageLike, ToolResultTypeLike } from './chatTypes'
import { FIND_TOOLS_COPY, FIND_TOOLS_NAME, USE_TOOL_NAME } from './toolCatalogueConstants'
import type { DisplayToolCall, FindToolsRowView } from './toolCatalogueTypes'

function bareToolName(name: string): string {
  return name.replace(/^mcp__.+?__/, '').replace(/^thefactory[-_]+/i, '')
}

function parsedJson(value: string): unknown {
  try {
    return JSON.parse(value)
  } catch {
    return undefined
  }
}

function recordOf(value: unknown): Record<string, unknown> | undefined {
  const v = typeof value === 'string' ? parsedJson(value) : value
  return v !== null && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : undefined
}

function innerArguments(value: unknown): unknown {
  if (value === undefined) return {}
  if (typeof value !== 'string') return value
  return recordOf(value) ?? value
}

/**
 * A tool call as its row shows it. A call through the catalogue (`useTool`)
 * reads as a direct call of the tool it named, with that tool's arguments, so
 * every row, card and ask keyed by tool name matches it; any other call, and
 * a catalogue call that names no tool yet, reads as it was made. Pure.
 */
export function displayToolCallOf(toolCall: {
  name: string
  arguments?: unknown
}): DisplayToolCall {
  const direct = { name: toolCall.name, arguments: toolCall.arguments, viaCatalogue: false }
  if (bareToolName(toolCall.name) !== USE_TOOL_NAME) return direct
  const args = recordOf(toolCall.arguments)
  const name = typeof args?.name === 'string' ? bareToolName(args.name.trim()) : ''
  if (!args || name === '') return direct
  return { name, arguments: innerArguments(args.arguments), viaCatalogue: true }
}

/**
 * A chat message as the chat shows it: its call, and its subagent's calls,
 * through {@link displayToolCallOf}. The same message when nothing changes. Pure.
 */
export function displayToolMessageOf(message: ChatMessageLike): ChatMessageLike {
  const call = message.toolCall
  const shown = call ? displayToolCallOf(call) : undefined
  const subagent = message.subagentMessages
  const shownSubagent = subagent ? displayToolMessagesOf(subagent) : undefined
  const callChanged = call !== undefined && shown?.viaCatalogue === true
  if (!callChanged && shownSubagent === subagent) return message
  return {
    ...message,
    ...(callChanged ? { toolCall: { ...call, name: shown.name, arguments: shown.arguments } } : {}),
    ...(shownSubagent !== subagent ? { subagentMessages: shownSubagent } : {}),
  }
}

/** {@link displayToolMessageOf} over a list; the same list when nothing changes. Pure. */
export function displayToolMessagesOf<T extends readonly ChatMessageLike[]>(messages: T): T {
  const shown = messages.map(displayToolMessageOf)
  return shown.every((m, i) => m === messages[i]) ? messages : (shown as unknown as T)
}

function foundItems(result: unknown): unknown[] {
  const value = typeof result === 'string' ? parsedJson(result) : result
  if (Array.isArray(value)) {
    const texts = value.filter(
      (b): b is { type: 'text'; text: string } =>
        recordOf(b)?.type === 'text' && typeof (b as { text?: unknown }).text === 'string',
    )
    return texts.length > 0 ? foundItems(texts.map((b) => b.text).join('')) : value
  }
  const tools = recordOf(value)?.tools
  return Array.isArray(tools) ? tools : []
}

/**
 * What a `findTools` row reads: "Looked up tools", the query, and once the
 * lookup succeeded the names it returned. `undefined` for any other tool. Pure.
 */
export function findToolsRowView(
  toolCall: { name: string; arguments?: unknown },
  result: unknown,
  resultType: ToolResultTypeLike | undefined,
): FindToolsRowView | undefined {
  if (bareToolName(toolCall.name) !== FIND_TOOLS_NAME) return undefined
  const query = recordOf(toolCall.arguments)?.query
  const view: FindToolsRowView = {
    label: FIND_TOOLS_COPY.label,
    ...(typeof query === 'string' && query.trim() !== '' ? { query: query.trim() } : {}),
  }
  if (resultType !== 'success') return view
  const names = foundItems(result)
    .map((item) => recordOf(item)?.name)
    .filter((name): name is string => typeof name === 'string' && name !== '')
  return {
    ...view,
    names,
    foundLine: names.length > 0 ? names.join(', ') : FIND_TOOLS_COPY.noneFound,
  }
}
