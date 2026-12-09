import type { TicketRecording } from '../api/generated'
import type {
  GroupSignOffData,
  GroupSignOffPhase,
  GroupSignOffRecordingView,
  SignOffOutputDraft,
} from './groupSignOffTypes'

const LOOM_OPEN = '<!-- loom -->'
const LOOM_CLOSE = '<!-- /loom -->'

/** A new RegExp each fill: a global one remembers where it left off and skips. */
function loomPlaceholder(): RegExp {
  return new RegExp('\\{\\{\\s*loom\\s*\\}\\}', 'g')
}

/**
 * The lines a group sign-off's loom block is filled with: the primary link,
 * then each extra in saved order. A non-empty label is `label url`; no label
 * is the url. Undefined when there is no primary, even if extras or videos
 * exist. A video never appears. Never empty. Pure.
 */
export function groupRecordingLoomText(
  recording: Pick<TicketRecording, 'primary' | 'extras'>,
): string | undefined {
  if (!recording.primary) return undefined
  const lines = recording.extras.map((extra) =>
    extra.label ? `${extra.label} ${extra.url}` : extra.url,
  )
  return [recording.primary, ...lines].join('\n')
}

interface LoomSpan {
  start: number
  end: number
}

function completeLoomSpans(text: string): LoomSpan[] {
  const spans: LoomSpan[] = []
  let from = 0
  while (from < text.length) {
    const start = text.indexOf(LOOM_OPEN, from)
    if (start === -1) break
    const close = text.indexOf(LOOM_CLOSE, start + LOOM_OPEN.length)
    if (close === -1) break
    const end = close + LOOM_CLOSE.length
    spans.push({ start, end })
    from = end
  }
  return spans
}

function loomPlaceholdersOutside(text: string, spans: readonly LoomSpan[]): LoomSpan[] {
  const found: LoomSpan[] = []
  for (const match of text.matchAll(loomPlaceholder())) {
    const start = match.index
    const inside = spans.some((span) => start >= span.start && start < span.end)
    if (!inside) found.push({ start, end: start + match[0].length })
  }
  return found
}

/**
 * `text` with every complete loom span, then every remaining `{{loom}}`,
 * replaced by `loomText` inside those delimiters — each delimiter on its own
 * line. Text just inserted is not scanned. An opener with no closer stays as
 * characters. Undefined `loomText`, or neither a complete span nor a loom
 * placeholder, returns `text` itself. Pure.
 */
export function fillManagedRecordingBlock(text: string, loomText: string | undefined): string {
  if (loomText === undefined) return text
  const spans = completeLoomSpans(text)
  const ranges = [...spans, ...loomPlaceholdersOutside(text, spans)].sort(
    (a, b) => a.start - b.start,
  )
  if (ranges.length === 0) return text
  const block = `${LOOM_OPEN}\n${loomText}\n${LOOM_CLOSE}`
  let out = ''
  let cursor = 0
  for (const range of ranges) {
    out += text.slice(cursor, range.start) + block
    cursor = range.end
  }
  return out + text.slice(cursor)
}

/**
 * Each unsaved draft with only its managed loom block replaced. Surrounding
 * text, including a link pasted outside the block, stays. Drafts are unchanged
 * when the recording has no primary. Pure.
 */
export function draftsWithRecordingLink(
  drafts: Readonly<Record<string, SignOffOutputDraft>>,
  recording: Pick<TicketRecording, 'primary' | 'extras'>,
): Readonly<Record<string, SignOffOutputDraft>> {
  const loomText = groupRecordingLoomText(recording)
  if (loomText === undefined) return drafts
  let changed = false
  const next: Record<string, SignOffOutputDraft> = {}
  for (const [key, draft] of Object.entries(drafts)) {
    const text = fillManagedRecordingBlock(draft.text, loomText)
    if (text === draft.text) {
      next[key] = draft
    } else {
      changed = true
      next[key] = { ...draft, text }
    }
  }
  return changed ? next : drafts
}

/**
 * A link save may rewrite an unsaved Slack draft only while the sign-off is
 * still open and the group records its work. After sign-off the save writes
 * the report recording alone.
 */
export function recordingSaveRewritesDrafts(data: GroupSignOffData): boolean {
  return data.recordingRequired && data.canDecide && data.canEditOutputs
}

type NameOf = (projectId: string) => string

/**
 * The ticket recording as the group sign-off's one area shows it. Undefined
 * when the group does not record its work: no area, and no Loom link asked
 * for, whatever was saved before. Pure.
 */
export function groupSignOffRecording(
  data: GroupSignOffData,
  phase: GroupSignOffPhase,
  nameOf: NameOf,
): GroupSignOffRecordingView | undefined {
  if (!data.recordingRequired) return undefined
  const { recording } = data
  const flag = (recording as { editable?: unknown }).editable
  return {
    script: recording.script.flatMap((leg) =>
      leg.items.length === 0
        ? []
        : [
            {
              projectId: leg.projectId,
              name: nameOf(leg.projectId),
              items: leg.items.map((item) => ({
                id: item.id,
                title: item.title,
                steps: [...item.steps],
                open: item.open,
                mustShow: [...item.mustShow],
              })),
            },
          ],
    ),
    ...(recording.primary ? { primary: recording.primary } : {}),
    extras: recording.extras.map((extra) => ({
      id: extra.id,
      url: extra.url,
      ...(extra.label ? { label: extra.label } : {}),
    })),
    videos: recording.videos.map((video) => ({ id: video.id, name: video.name })),
    needsLoomForSlack: phase === 'deciding' && !recording.primary,
    reportOnly: phase === 'submitted',
    editable: data.canEditOutputs || flag === true,
  }
}
