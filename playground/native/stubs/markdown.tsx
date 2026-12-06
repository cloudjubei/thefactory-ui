import type { ReactNode } from 'react'
import { Text } from 'react-native'

type CodeInlineRule = (
  node: { key: string; content: string },
  children: ReactNode[],
  parent: unknown[],
  styles: Record<string, unknown>,
) => ReactNode

type StubProps = {
  children?: string
  style?: Record<string, unknown>
  rules?: { code_inline?: CodeInlineRule }
}

const CODE_SPAN = /`([^`]+)`/g

/**
 * Markdown as its plain text, each inline code span through the caller's
 * `code_inline` rule, so a reference shows as the chip the app draws. The
 * package ships JSX in `.js`, which a web build cannot read.
 */
export default function Markdown({ children, style = {}, rules }: StubProps) {
  const text = children ?? ''
  const codeInline = rules?.code_inline
  if (!codeInline) return <Text>{text}</Text>
  const parts: ReactNode[] = []
  let at = 0
  for (const match of text.matchAll(CODE_SPAN)) {
    const start = match.index ?? 0
    if (start > at) parts.push(text.slice(at, start))
    parts.push(codeInline({ key: `code-${start}`, content: match[1] ?? '' }, [], [], style))
    at = start + match[0].length
  }
  if (at < text.length) parts.push(text.slice(at))
  return <Text>{parts}</Text>
}

export class MarkdownIt {}
