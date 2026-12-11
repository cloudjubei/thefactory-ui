import { appNoteLinesOfText } from 'thefactory-tools/utils'
import type { MarkdownBlock, MarkdownBlockKind, MarkdownOutlineEntry } from './markdownBlocksTypes'

const FENCE = /^\s{0,3}(```|~~~)/
const HEADING = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/
const RULE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/
const TABLE_ROW = /^\s*\|.*\|?\s*$/
const TABLE_DIVIDER = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/
const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+/
const QUOTE = /^\s{0,3}>/

const words = (text: string) => text.replace(/\s+/g, ' ').trim()

function plainOf(kind: MarkdownBlockKind, lines: readonly string[]): string {
  const text = lines
    .map((line) => {
      if (kind === 'listItem') return line.replace(LIST_ITEM, '')
      if (kind === 'quote') return line.replace(/^\s{0,3}>\s?/, '')
      if (kind === 'tableRow')
        return line
          .replace(/^\s*\|/, '')
          .replace(/\|\s*$/, '')
          .replace(/\|/g, ' ')
      return line
    })
    .join(' ')
  return words(text.replace(/[*_`~]/g, ''))
}

function startsBlock(line: string): boolean {
  return (
    FENCE.test(line) ||
    HEADING.test(line) ||
    RULE.test(line) ||
    TABLE_ROW.test(line) ||
    LIST_ITEM.test(line) ||
    QUOTE.test(line)
  )
}

/**
 * A Markdown file as the blocks a person picks, each with the lines it spans: headings, paragraphs,
 * list items, table rows (not their divider), fenced code, quotes and rules. Blank lines part
 * blocks. Pure.
 */
export function markdownBlocksOf(text: string): MarkdownBlock[] {
  const lines = appNoteLinesOfText(text)
  const blocks: MarkdownBlock[] = []
  const push = (
    kind: MarkdownBlockKind,
    start: number,
    end: number,
    extra: Partial<MarkdownBlock> = {},
  ) =>
    blocks.push({
      kind,
      startLine: start + 1,
      endLine: end + 1,
      text: plainOf(kind, lines.slice(start, end + 1)),
      ...extra,
    })
  let at = 0
  while (at < lines.length) {
    const line = lines[at]!
    if (!line.trim()) {
      at += 1
      continue
    }
    const fence = FENCE.exec(line)
    if (fence) {
      let end = at + 1
      while (end < lines.length && !lines[end]!.trim().startsWith(fence[1]!)) end += 1
      const last = Math.min(end, lines.length - 1)
      blocks.push({
        kind: 'code',
        startLine: at + 1,
        endLine: last + 1,
        text: words(lines.slice(at + 1, end).join(' ')),
      })
      at = last + 1
      continue
    }
    const heading = HEADING.exec(line)
    if (heading) {
      blocks.push({
        kind: 'heading',
        startLine: at + 1,
        endLine: at + 1,
        text: words(heading[2]!),
        level: heading[1]!.length,
      })
      at += 1
      continue
    }
    if (RULE.test(line)) {
      push('rule', at, at)
      at += 1
      continue
    }
    if (TABLE_ROW.test(line)) {
      if (!TABLE_DIVIDER.test(line)) push('tableRow', at, at)
      at += 1
      continue
    }
    const kind: MarkdownBlockKind = LIST_ITEM.test(line)
      ? 'listItem'
      : QUOTE.test(line)
        ? 'quote'
        : 'paragraph'
    let end = at
    while (end + 1 < lines.length) {
      const next = lines[end + 1]!
      if (!next.trim()) break
      if (kind === 'quote' ? !QUOTE.test(next) : startsBlock(next)) break
      end += 1
    }
    push(kind, at, end)
    at = end + 1
  }
  return blocks
}

/** A Markdown file's headings, for its Outline sidebar. Pure. */
export function markdownOutlineOf(blocks: readonly MarkdownBlock[]): MarkdownOutlineEntry[] {
  return blocks.flatMap((block) =>
    block.kind === 'heading'
      ? [{ text: block.text, level: block.level ?? 1, line: block.startLine }]
      : [],
  )
}

/** The block a line is in, if any: what a Pick on that line takes. Pure. */
export function markdownBlockAt(
  blocks: readonly MarkdownBlock[],
  line: number,
): MarkdownBlock | undefined {
  return blocks.find((block) => block.startLine <= line && line <= block.endLine)
}

/** The heading a line falls under, for the bar's where line (`Markdown · Plans`). Pure. */
export function markdownHeadingAt(
  blocks: readonly MarkdownBlock[],
  line: number,
): string | undefined {
  let heading: string | undefined
  for (const block of blocks) {
    if (block.startLine > line) break
    if (block.kind === 'heading') heading = block.text
  }
  return heading
}
