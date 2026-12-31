import type { ChatMessageLike } from './chatTypes'
import { cleanCliToolName } from './cliRunner'
import {
  PAGE_READING_TOOLS,
  PLAIN_ACTIVITY_COPY,
  PLAIN_CAMEL_WORDS,
  PLAIN_LINE_MAX,
  TECHNICAL_PATTERNS,
  WEB_SEARCH_TOOLS,
} from './plainActivityConstants'
import { clipLine, firstSentence, plainMarkdownLine } from './textLine'

const LINK = /https?:\/\/[^\s)\]>"'’”]+/g
const PUBLIC_HOST = /^(?!\d+(\.\d+)*$)([a-z0-9-]+\.)+[a-z][a-z0-9-]*$/i
const CAMEL = /\b[a-z]+[A-Z]\w*\b/g

/** The public site a link is on, without `www.`; none for a local or numeric address. Pure. */
export function publicSiteOf(url: unknown): string | undefined {
  if (typeof url !== 'string') return undefined
  try {
    const { protocol, hostname } = new URL(url)
    if (protocol !== 'https:' && protocol !== 'http:') return undefined
    if (!PUBLIC_HOST.test(hostname) || /\.(local|internal|invalid)$/i.test(hostname)) {
      return undefined
    }
    return hostname.replace(/^www\./, '')
  } catch {
    return undefined
  }
}

/** Whether words read as code, a file, an id or a command rather than plain language. Pure. */
export function isTechnicalText(text: string): boolean {
  if (TECHNICAL_PATTERNS.some((pattern) => pattern.test(text))) return true
  return (text.match(CAMEL) ?? []).some((word) => !PLAIN_CAMEL_WORDS.has(word))
}

function withoutLinks(text: string): string {
  return text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(LINK, (link) => {
    const [end = ''] = /[.,;:!?]*$/.exec(link) ?? []
    return `${publicSiteOf(link.slice(0, link.length - end.length)) ?? ''}${end}`
  })
}

function firstProseLine(text: string): string | undefined {
  return text
    .replace(/```[\s\S]*?(```|$)/g, '')
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line !== '' && !/^([#|>]|[-*_]{3,}$)/.test(line))
}

/**
 * The first sentence of what an agent wrote, as a line for a person who does
 * not read code: links as their site, no markdown. `undefined` when it cannot
 * be said plainly — it names a tool, a file, an id or a command. Pure.
 */
export function plainLine(text: string | undefined, max = PLAIN_LINE_MAX): string | undefined {
  const prose = text ? firstProseLine(text) : undefined
  if (!prose) return undefined
  const shown = withoutLinks(prose.replace(/^([-*•]|\d+[.)])\s+/, ''))
  if (isTechnicalText(shown.replace(/\*\*|__/g, ''))) return undefined
  const line = clipLine(firstSentence(plainMarkdownLine(shown)).replace(/[:\s]+$/, ''), max)
  return line.split(' ').length > 1 ? line : undefined
}

function argsOf(value: unknown): Record<string, unknown> {
  if (typeof value === 'string') {
    try {
      return argsOf(JSON.parse(value))
    } catch {
      return {}
    }
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {}
  const args = value as Record<string, unknown>
  const inner = args.params
  return typeof inner === 'object' && inner !== null && !Array.isArray(inner)
    ? { ...args, ...(inner as Record<string, unknown>) }
    : args
}

const NOT_DONE = new Set(['not_allowed', 'require_confirmation', 'pending', 'aborted', 'errored'])

function toolLines(message: ChatMessageLike): string[] {
  const call = message.toolCall
  if (!call || NOT_DONE.has(message.toolResult?.type ?? '')) return []
  const name = cleanCliToolName(call.name).toLowerCase()
  const args = argsOf(call.arguments)
  if (WEB_SEARCH_TOOLS.some((tool) => name.startsWith(tool))) {
    const query = typeof args.query === 'string' ? clipLine(args.query, PLAIN_LINE_MAX) : ''
    return query && !isTechnicalText(query) ? [PLAIN_ACTIVITY_COPY.lookingUp(query)] : []
  }
  if (!PAGE_READING_TOOLS.some((tool) => name.startsWith(tool))) return []
  const urls = Array.isArray(args.urls) ? args.urls : [args.url]
  const sites = urls.map(publicSiteOf).filter((site): site is string => site !== undefined)
  return [...new Set(sites)].map(PLAIN_ACTIVITY_COPY.reading)
}

/**
 * What an agent's message says it did, in plain words: the first sentence of
 * what it wrote, a page it read as its site, a search as its words. Nothing
 * for its thinking, any other tool, and whatever cannot be said plainly. Pure.
 */
export function plainActivityLines(message: ChatMessageLike): string[] {
  if (message.role === 'tool') return toolLines(message)
  if (message.role !== 'assistant' || message.thinking) return []
  const line = plainLine(message.content)
  return line ? [line] : []
}
