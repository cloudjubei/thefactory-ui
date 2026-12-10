import { parseReferenceToken } from 'thefactory-tools/utils'

import {
  SIGN_OFF_MESSAGE_CITATION_LINE,
  SIGN_OFF_MESSAGE_CODE_SPAN,
} from './signOffMessageConstants'
import type { SignOffCitation, SignOffFiledItem, SignOffMessageParts } from './signOffMessageTypes'
import { ticketUpdateCardFile } from './ticketUpdateFile'
import type { TicketUpdateCardFile } from './ticketUpdateTypes'

/** The filed items a text cites in backticks, each once, in the order first cited. Pure. */
function citationsIn(text: string): SignOffCitation[] {
  const seen = new Map<string, SignOffCitation>()
  for (const [, span] of text.matchAll(SIGN_OFF_MESSAGE_CODE_SPAN)) {
    const parsed = parseReferenceToken(span!)
    if (parsed?.type !== 'reference' || parsed.reference.kind !== 'evidence') continue
    const { evidenceId, projectId } = parsed.reference
    if (seen.has(evidenceId)) continue
    seen.set(evidenceId, {
      raw: span!.trim().replace(/@[\d.]+$/, ''),
      evidenceId,
      ...(projectId ? { projectId } : {}),
    })
  }
  return [...seen.values()]
}

/** Whether a line holds citations of filed items and nothing else. */
function isCitationLine(line: string): boolean {
  return SIGN_OFF_MESSAGE_CITATION_LINE.test(line) && citationsIn(line).length > 0
}

/**
 * A Slack message read apart: its words — everything above the trailing block
 * of lines that only cite filed items — and every item it cites, in the words
 * or the block, once each. Pure.
 */
export function splitSignOffMessage(text: string): SignOffMessageParts {
  const lines = text.split('\n')
  let end = lines.length
  while (end > 0 && (lines[end - 1]!.trim() === '' || isCitationLine(lines[end - 1]!))) end -= 1
  const words = lines.slice(0, end).join('\n').trimEnd()
  return {
    words,
    citations: citationsIn(text),
    citedInWords: new Set(citationsIn(words).map((c) => c.evidenceId)),
  }
}

/** A message from its words and the items it attaches, each on its own line after them. Pure. */
export function joinSignOffMessage(words: string, citations: readonly SignOffCitation[]): string {
  const block = citations.map((c) => `\`${c.raw}\``).join('\n')
  const kept = words.trimEnd()
  if (!block) return kept
  return kept ? `${kept}\n\n${block}` : block
}

/**
 * The message with new words: every item it attached stays attached, whatever
 * the words still cite, and an item the new words cite is attached too. Pure.
 */
export function withSignOffWords(text: string, words: string): string {
  const kept = splitSignOffMessage(text).citations
  const known = new Set(kept.map((c) => c.evidenceId))
  const added = citationsIn(words).filter((c) => !known.has(c.evidenceId))
  return joinSignOffMessage(words, [...kept, ...added])
}

/** The message with one more item attached, after those it attaches, as words and a block. Pure. */
export function withAttachmentCited(text: string, citation: SignOffCitation): string {
  const { words, citations } = splitSignOffMessage(text)
  const known = citations.some((c) => c.evidenceId === citation.evidenceId)
  return joinSignOffMessage(words, known ? citations : [...citations, citation])
}

/** How a filed item is cited. Pure. */
export function attachmentCitation(item: {
  projectId: string
  evidenceId: string
}): SignOffCitation {
  return {
    raw: `&${item.projectId}/evidence/${item.evidenceId}`,
    evidenceId: item.evidenceId,
    projectId: item.projectId,
  }
}

/**
 * The attached items the message's words neither cite nor name in backticks:
 * still attached and posted, but nothing in the words speaks of them. Pure.
 */
export function uncitedAttachments(
  text: string,
  files: readonly { evidenceId: string; name: string }[],
): Set<string> {
  const { words, citedInWords } = splitSignOffMessage(text)
  const named = new Set(
    [...words.matchAll(SIGN_OFF_MESSAGE_CODE_SPAN)].map(([, span]) => span!.trim().toLowerCase()),
  )
  return new Set(
    files
      .filter((f) => !citedInWords.has(f.evidenceId) && !named.has(f.name.toLowerCase()))
      .map((f) => f.evidenceId),
  )
}

/** The filed items that can still be attached, as their tiles: each with bytes, not attached yet. Pure. */
export function addableAttachments(
  filed: readonly SignOffFiledItem[],
  attached: readonly { evidenceId: string }[],
): TicketUpdateCardFile[] {
  const taken = new Set(attached.map((a) => a.evidenceId))
  return filed.flatMap((item) =>
    item.downloadPath && !taken.has(item.evidenceId)
      ? [
          ticketUpdateCardFile({
            name: item.name,
            projectId: item.projectId,
            evidenceId: item.evidenceId,
            downloadPath: item.downloadPath,
            ...(item.mediaType ? { mediaType: item.mediaType } : {}),
          }),
        ]
      : [],
  )
}
