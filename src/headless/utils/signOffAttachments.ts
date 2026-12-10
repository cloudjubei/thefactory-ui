import { evidenceMediaUrl } from './evidenceReference'
import type { EvidenceReferenceState } from './evidenceReferenceTypes'
import type { SignOffOutputChipView, SignOffOutputSectionView } from './groupSignOffTypes'
import {
  SIGN_OFF_ATTACHMENT_PREVIEW_MAX_CHARS,
  SIGN_OFF_ATTACHMENT_BARE_LINE,
  SIGN_OFF_ATTACHMENT_SPACE_BEFORE_PUNCTUATION,
} from './signOffAttachmentsConstants'
import type { SignOffAttachmentMedia, SignOffAttachmentRemoval } from './signOffAttachmentsTypes'

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * The message with one attached file taken out: every citation of its filed
 * item (`&<projectId>/evidence/<id>`, at a moment too) and its file name in
 * backticks dropped, a line left with no words dropped too. Each line that
 * keeps words after losing it is flagged: those words may still speak of it. Pure.
 */
export function withoutAttachment(
  text: string,
  file: { evidenceId: string; name: string },
): SignOffAttachmentRemoval {
  const cited = new RegExp(
    `[ \\t]*\`&(?:[^\`\\s/]+/)?evidence/${escaped(file.evidenceId)}(?:@[\\d.]+)?\``,
    'g',
  )
  const named = new RegExp(`[ \\t]*\`${escaped(file.name)}\``, 'gi')
  const flagged: string[] = []
  const lines = text.split('\n').flatMap((line) => {
    const kept = line.replace(cited, '').replace(named, '')
    if (kept === line) return [line]
    if (SIGN_OFF_ATTACHMENT_BARE_LINE.test(kept)) return []
    const tidy = kept.replace(SIGN_OFF_ATTACHMENT_SPACE_BEFORE_PUNCTUATION, '$1').trimEnd()
    flagged.push(tidy)
    return [tidy]
  })
  return { text: lines.join('\n'), flagged }
}

/** What an attached file shows as, from its filed item as read: a picture, a recording, or a file. Pure. */
export function signOffAttachmentMedia(
  state: EvidenceReferenceState,
  apiBaseUrl?: string,
): SignOffAttachmentMedia {
  if (state.status === 'loading') return { kind: 'loading' }
  const media = state.status === 'ready' ? state.item.media : undefined
  if (!media) return { kind: 'file' }
  const url = evidenceMediaUrl(media.url, apiBaseUrl)
  return media.kind === 'image'
    ? { kind: 'image', url }
    : { kind: 'video', source: { url, expiresAt: media.expiresAt } }
}

/**
 * The one document of the shared output a Slack preview shows — the one
 * named, else the only shared one — while it can be edited. Pure.
 */
export function handoffOutputSection(
  outputs: readonly SignOffOutputChipView[],
  label: string | undefined,
): SignOffOutputSectionView | undefined {
  const shared = outputs.filter((output) => !output.panel.perRepo)
  const output =
    shared.find((o) => o.panel.label === label) ?? (shared.length === 1 ? shared[0] : undefined)
  const section = output?.panel.sections[0]
  return section?.editable ? section : undefined
}

/** The attached files still shown: those being removed are gone at once. Pure. */
export function shownAttachments<T extends { evidenceId: string }>(
  files: readonly T[],
  removing: ReadonlySet<string>,
): T[] {
  return files.filter((file) => !removing.has(file.evidenceId))
}

/** The files shown: those attached and those being attached, each once, none being removed. Pure. */
export function withAttaching<T extends { evidenceId: string }>(
  files: readonly T[],
  attaching: readonly T[],
  removing: ReadonlySet<string>,
): T[] {
  const shown = shownAttachments(files, removing)
  const known = new Set(shown.map((f) => f.evidenceId))
  return [
    ...shown,
    ...attaching.filter((f) => !known.has(f.evidenceId) && !removing.has(f.evidenceId)),
  ]
}

/** A file's words as its preview shows them: whole, or cut at `max` with a line saying more follows. Pure. */
export function attachmentPreviewText(
  text: string,
  max: number = SIGN_OFF_ATTACHMENT_PREVIEW_MAX_CHARS,
): string {
  return text.length > max ? `${text.slice(0, max)}\n…` : text
}
